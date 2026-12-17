import type { Problem } from "../types";

const quick = `import { useEffect, useRef, useState } from "react";

export default function App() {
  const [elapsed, setElapsed] = useState(0); // ms
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);
  // Time comes from the clock, not from counting ticks: intervals run late in
  // background tabs or on a busy main thread, and the drift would add up.
  const startedAt = useRef(0);

  // The interval lives in an effect keyed on running, so clicking start twice
  // cannot create a second interval, and the cleanup runs on stop and unmount.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt.current), 100);
    return () => clearInterval(id);
  }, [running]);

  const time = (Math.floor(elapsed / 100) / 10).toFixed(1);

  function start() {
    if (running) return;
    // Resume from where it stopped.
    startedAt.current = Date.now() - elapsed;
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
  }

  return (
    <div>
      <p data-testid="time">{time}</p>
      <button onClick={start}>시작</button>
      <button onClick={() => setRunning(false)}>정지</button>
      <button onClick={() => setLaps((list) => [...list, time])}>랩</button>
      <button onClick={reset}>리셋</button>
      <ol>
        {laps.map((lap, index) => (
          <li key={index}>{lap}</li>
        ))}
      </ol>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

const format = (ms: number) => (Math.floor(ms / 100) / 10).toFixed(1);

export default function App() {
  const [elapsed, setElapsed] = useState(0); // ms, refreshed by the interval
  const [running, setRunning] = useState(false);
  // Laps keep raw ms; formatting is a display concern.
  const [laps, setLaps] = useState<number[]>([]);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt.current), 100);
    return () => clearInterval(id);
  }, [running]);

  // Reads the clock at the moment of the click. The last tick can be up to
  // 99ms old, and stopping or lapping on it would lose that time.
  function readClock() {
    return running ? Date.now() - startedAt.current : elapsed;
  }

  function start() {
    if (running) return;
    startedAt.current = Date.now() - elapsed;
    setRunning(true);
  }

  function stop() {
    if (!running) return;
    setElapsed(readClock());
    setRunning(false);
  }

  function lap() {
    // Read outside the updater: updaters must be pure.
    const at = readClock();
    setLaps((list) => [...list, at]);
  }

  function reset() {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
  }

  // Buttons are not disabled: disabling the button that has focus drops
  // keyboard focus to the body. The handlers ignore clicks that do nothing.
  return (
    <div>
      {/* role="timer" has an implicit aria-live="off": no announcement every 0.1s. */}
      <p data-testid="time" role="timer">
        {format(elapsed)}
      </p>
      <button type="button" onClick={start}>
        시작
      </button>
      <button type="button" onClick={stop}>
        정지
      </button>
      <button type="button" onClick={lap}>
        랩
      </button>
      <button type="button" onClick={reset}>
        리셋
      </button>
      <ol>
        {/* Index keys are safe: laps are only appended, or cleared all at once. */}
        {laps.map((lap, index) => (
          <li key={index}>{format(lap)}</li>
        ))}
      </ol>
    </div>
  );
}
`;

const scalable = `import { useEffect, useReducer } from "react";

type State = { running: boolean; startedAt: number; base: number; now: number; laps: number[] };
type Action = { type: "start" | "stop" | "tick" | "lap"; now: number } | { type: "reset" };

const initial: State = { running: false, startedAt: 0, base: 0, now: 0, laps: [] };

// base holds the time from earlier runs; the current run is added while running.
function elapsedAt(state: State, now: number) {
  return state.running ? state.base + (now - state.startedAt) : state.base;
}

// Pure: the caller reads the clock and passes it in, so any sequence of
// actions can be tested with made-up timestamps and no timers.
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "start":
      if (state.running) return state;
      return { ...state, running: true, startedAt: action.now, now: action.now };
    case "stop":
      if (!state.running) return state;
      return { ...state, running: false, base: elapsedAt(state, action.now) };
    case "tick":
      return { ...state, now: action.now };
    case "lap":
      return { ...state, laps: [...state.laps, elapsedAt(state, action.now)] };
    case "reset":
      return initial;
  }
}

// The hook owns the clock and the interval; screens only render numbers.
function useStopwatch(tickMs = 100) {
  const [state, dispatch] = useReducer(reducer, initial);

  useEffect(() => {
    if (!state.running) return;
    const id = setInterval(() => dispatch({ type: "tick", now: Date.now() }), tickMs);
    return () => clearInterval(id);
  }, [state.running, tickMs]);

  return {
    elapsed: elapsedAt(state, state.now),
    laps: state.laps,
    start: () => dispatch({ type: "start", now: Date.now() }),
    stop: () => dispatch({ type: "stop", now: Date.now() }),
    lap: () => dispatch({ type: "lap", now: Date.now() }),
    reset: () => dispatch({ type: "reset" }),
  };
}

const format = (ms: number) => (Math.floor(ms / 100) / 10).toFixed(1);

export default function App() {
  const { elapsed, laps, start, stop, lap, reset } = useStopwatch();

  return (
    <div>
      <p data-testid="time">{format(elapsed)}</p>
      <button onClick={start}>시작</button>
      <button onClick={stop}>정지</button>
      <button onClick={lap}>랩</button>
      <button onClick={reset}>리셋</button>
      <ol>
        {laps.map((ms, index) => (
          <li key={index}>{format(ms)}</li>
        ))}
      </ol>
    </div>
  );
}
`;

export const stopwatch: Problem = {
  id: "stopwatch",
  title: "스톱워치",
  category: "이펙트와 비동기",
  minutes: 20,
  summary: "0.1초 단위로 올라가고 랩 기록을 남기는 스톱워치를 만든다.",
  requirements: [
    'data-testid="time" 요소에 지난 시간을 초 단위, 소수 첫째 자리까지 보여 준다. 처음은 "0.0" 이다.',
    '"시작" 을 누르면 setInterval 로 0.1초마다 값이 올라간다. 여러 번 눌러도 빨라지지 않는다.',
    '"정지" 를 누르면 멈추고, "시작" 을 다시 누르면 이어서 올라간다.',
    '"랩" 을 누르면 그때의 시간을 li 로 목록 끝에 추가한다.',
    '"리셋" 을 누르면 멈추고, 시간은 "0.0" 으로, 랩 목록은 빈 목록으로 돌아간다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <p data-testid="time">0.0</p>
      <button>시작</button>
      <button>정지</button>
      <button>랩</button>
      <button>리셋</button>
      <ol></ol>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const time = () => screen.getByTestId("time").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const laps = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

// 가짜 시계를 0.1초씩 나눠 돌린다.
function pass(ms: number) {
  for (let i = 0; i < ms / 100; i++) act(() => advanceTimers(100));
}

test("처음에는 0.0 이고 저절로 올라가지 않는다", () => {
  useFakeTimers();
  render(<App />);
  expect(time()).toBe("0.0");
  pass(500);
  expect(time()).toBe("0.0");
});

test("시작하면 0.1초 단위로 올라간다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(300);
  expect(time()).toBe("0.3");
  pass(1200);
  expect(time()).toBe("1.5");
});

test("정지하면 멈추고 시작하면 이어서 올라간다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(1500);
  click("정지");
  pass(1000);
  expect(time()).toBe("1.5");
  click("시작");
  pass(500);
  expect(time()).toBe("2.0");
});

test("시작을 여러 번 눌러도 빨라지지 않는다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  click("시작");
  pass(1000);
  expect(time()).toBe("1.0");
});

test("랩을 누르면 그때의 시간을 차례로 기록한다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(1500);
  click("랩");
  pass(500);
  click("랩");
  expect(laps()).toEqual(["1.5", "2.0"]);
});

test("리셋하면 모두 처음으로 돌아가고 멈춘다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(700);
  click("랩");
  click("리셋");
  expect(time()).toBe("0.0");
  expect(laps()).toHaveLength(0);
  pass(500);
  expect(time()).toBe("0.0");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 시작, 정지, 랩, 리셋을 모두 통과시켜야 할 때. 면접 첫 답안으로 가장 무난하다.",
      points: [
        "시간은 틱 수를 세지 않고 Date.now() 와 시작 시각의 차이로 구한다. 인터벌이 늦게 와도 화면 값은 실제 시간과 맞는다.",
        "인터벌은 running 에 묶인 이펙트 안에 둔다. 시작을 두 번 눌러도 running 값이 같아서 인터벌이 하나만 생기고, 정지와 언마운트 때 cleanup 이 지운다.",
        "다시 시작할 때 시작 시각을 '지금 - 지난 시간'으로 되돌려서 이어서 센다.",
        "한계: 정지와 랩은 마지막 틱의 값을 쓴다. 틱 사이에 누르면 최대 0.1초 미만이 빠진다. 면접에서는 '누른 순간 시계를 다시 읽으면 된다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 '정지했다 다시 시작하면 정확한가요?'라고 물을 때.",
      points: [
        "정지와 랩은 누른 순간 시계를 다시 읽는다. 정지와 시작을 여러 번 반복해도 틱 사이의 시간이 사라지지 않는다.",
        "랩은 ms 숫자로 저장하고 보여 줄 때 포맷한다. 나중에 표시 형식을 바꾸거나 구간 차이를 계산해도 데이터는 그대로다.",
        "랩 시각은 업데이터 밖에서 읽는다. 업데이터는 순수해야 하고 StrictMode 에서는 두 번 호출된다.",
        "버튼을 disabled 로 끄지 않는다. 포커스가 있는 버튼을 끄면 키보드 포커스가 body 로 빠진다. 대신 핸들러에서 의미 없는 클릭을 무시한다.",
        "시간 표시에 role=\"timer\" 를 준다. 기본값이 aria-live=\"off\" 라서 0.1초마다 읽어 대지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "스톱워치를 여러 화면에서 쓰거나, 상태 전이(시작, 정지, 랩)를 화면 없이 테스트해야 할 때.",
      points: [
        "모든 변경을 reducer 하나에 모은다. 시계는 바깥에서 읽어 action 에 now 로 넘기므로 reducer 는 순수 함수다.",
        "지난 시간은 저장하지 않고 base, startedAt, now 로 계산한다. 이미 실행 중일 때의 start 같은 잘못된 전이는 reducer 가 그대로 돌려보낸다.",
        "useStopwatch 훅이 인터벌과 시계를 맡고 화면은 숫자만 그린다. 타이머, 운동 기록 같은 다른 화면도 같은 훅을 쓴다.",
        "지금 과한 이유: 버튼 네 개짜리 화면 하나라면 useState 버전이 더 짧고 바로 읽힌다.",
        "+ 로 바뀌는 조건: 스톱워치가 두 화면 이상에 생기거나, 새로고침 후 이어서 세기(상태 저장과 복원)처럼 상태 전이를 테스트로 묶어 둘 요구가 나올 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "인터벌마다 0.1 씩 더하지 않고 Date.now() 로 계산하는 이유는?",
      answer:
        "setInterval 은 '최소 100ms 뒤'를 보장할 뿐이다. 메인 스레드가 바쁘면 늦게 오고, 백그라운드 탭에서는 브라우저가 1초 이상으로 늦춘다. 틱을 세면 그 지연이 쌓여서 1분 뒤에는 몇 초씩 틀린다. 시작 시각과 현재 시각의 차이로 구하면 인터벌은 화면을 새로 그리는 신호일 뿐이라 늦게 와도 값은 맞다. 정확도가 상관없는 카운트다운 장식이라면 틱을 세도 된다.",
    },
    {
      question: "setInterval 대신 requestAnimationFrame 을 쓰면 어떤가요?",
      answer:
        "rAF 는 화면 주사율마다(보통 16ms) 불리고 백그라운드 탭에서는 멈춘다. 0.01초까지 부드럽게 보여 줘야 하면 rAF 가 맞다. 0.1초 단위 표시라면 프레임마다 렌더할 이유가 없어서 100ms 인터벌이 더 싸다. 어느 쪽이든 시간은 시계에서 계산하므로 정확도는 같고, 고르는 기준은 표시 단위와 렌더 비용이다.",
    },
    {
      question: "Date.now() 대신 performance.now() 를 써야 하지 않나요?",
      answer:
        "경과 시간 측정에는 performance.now() 가 더 맞다. 단조 증가 시계라서 사용자가 시스템 시간을 바꾸거나 NTP 동기화로 시계가 튀어도 영향이 없다. Date.now() 는 그때 음수나 큰 점프가 생길 수 있다. 이 문제의 테스트 시계는 Date.now() 를 움직이므로 그대로 두었고, 실서비스라면 performance.now() 로 바꾼다.",
    },
    {
      question: "정지했다가 다시 시작하기를 반복하면 시간이 조금씩 줄어드는 이유는?",
      answer:
        "시간 안에 답안은 정지할 때 마지막 틱의 값을 그대로 둔다. 1.55초에 정지하면 elapsed 는 1.5초에 멈춰 있고, 다시 시작할 때 그 값에서 이어 가서 0.05초가 사라진다. 반복할수록 쌓인다. 정지와 랩을 누른 순간 Date.now() 로 다시 읽어 정확한 값을 저장하면 해결된다. 실무 품질 답안의 readClock 이 그 역할이다.",
    },
    {
      question: "랩 목록의 key 로 index 를 써도 되나요?",
      answer:
        "여기서는 된다. 랩은 끝에 추가만 되고 지울 때는 리셋으로 한꺼번에 지워서, 같은 index 가 다른 랩을 가리키는 순간이 없다. 랩을 하나씩 지우거나 정렬하는 기능이 생기면 index 가 밀려서 상태가 엉뚱한 항목에 붙는다. 그때는 랩을 만들 때 id 를 붙인다.",
    },
  ],
};
