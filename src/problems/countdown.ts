import type { Problem } from "./types";

const quick = `import { useEffect, useState } from "react";

type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const done = left === 0;

  // One interval per running period. Pressing start twice keeps running true, so no second interval.
  useEffect(() => {
    if (!running || done) return;
    // Updater form: the interval callback is created once and would otherwise see a stale left.
    const id = setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [running, done]);

  function reset() {
    setRunning(false);
    setLeft(seconds);
  }

  return (
    <div>
      <span data-testid="time">{left}</span>
      {done && <p>끝</p>}
      <button onClick={() => setRunning(true)}>시작</button>
      <button onClick={() => setRunning(false)}>일시정지</button>
      <button onClick={reset}>리셋</button>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  // Whole seconds on screen.
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  // Time is derived from the clock, not from counting ticks: timers run late and
  // background tabs throttle them, but Date.now() is always right.
  const endAt = useRef(0);
  const remainingMs = useRef(seconds * 1000);
  const done = left === 0;

  useEffect(() => {
    if (!running) return;
    let id: ReturnType<typeof setTimeout>;
    // Wake up exactly when the shown second changes: 3400ms left means wait 400ms.
    // A late timer just shortens the next wait, so errors do not add up.
    const untilNextSecond = (ms: number) => ms % 1000 || 1000;
    const tick = () => {
      const ms = Math.max(0, endAt.current - Date.now());
      setLeft(Math.ceil(ms / 1000));
      if (ms === 0) {
        remainingMs.current = 0;
        setRunning(false);
        return;
      }
      id = setTimeout(tick, untilNextSecond(ms));
    };
    id = setTimeout(tick, untilNextSecond(remainingMs.current));
    return () => clearTimeout(id);
  }, [running]);

  function start() {
    if (running || remainingMs.current === 0) return;
    endAt.current = Date.now() + remainingMs.current;
    setRunning(true);
  }

  function pause() {
    if (!running) return;
    // Keep the part of the second already spent, so pause and resume do not add time.
    remainingMs.current = Math.max(0, endAt.current - Date.now());
    setRunning(false);
  }

  function reset() {
    remainingMs.current = seconds * 1000;
    setRunning(false);
    setLeft(seconds);
  }

  return (
    <div>
      <span data-testid="time" role="timer">
        {left}
      </span>
      {/* Always mounted, so screen readers announce the text when it appears. */}
      <p role="status">{done ? "끝" : ""}</p>
      <button type="button" onClick={start}>
        시작
      </button>
      <button type="button" onClick={pause}>
        일시정지
      </button>
      <button type="button" onClick={reset}>
        리셋
      </button>
    </div>
  );
}
`;

const scalable = `import { useEffect, useRef, useState } from "react";

type Status = "idle" | "running" | "paused" | "done";

// Reusable for any countdown on the page: OTP resend, sale end, quiz timer.
// One status value instead of two booleans, so "running and done" cannot happen.
function useCountdown(seconds: number) {
  const [status, setStatus] = useState<Status>("idle");
  const [left, setLeft] = useState(seconds);
  const endAt = useRef(0);
  const remainingMs = useRef(seconds * 1000);

  useEffect(() => {
    if (status !== "running") return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const ms = Math.max(0, endAt.current - Date.now());
      setLeft(Math.ceil(ms / 1000));
      if (ms === 0) {
        remainingMs.current = 0;
        setStatus("done");
        return;
      }
      id = setTimeout(tick, ms % 1000 || 1000);
    };
    id = setTimeout(tick, remainingMs.current % 1000 || 1000);
    return () => clearTimeout(id);
  }, [status]);

  return {
    left,
    status,
    start() {
      if (status === "running" || status === "done") return;
      endAt.current = Date.now() + remainingMs.current;
      setStatus("running");
    },
    pause() {
      if (status !== "running") return;
      remainingMs.current = Math.max(0, endAt.current - Date.now());
      setStatus("paused");
    },
    reset() {
      remainingMs.current = seconds * 1000;
      setStatus("idle");
      setLeft(seconds);
    },
  };
}

type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  const timer = useCountdown(seconds);

  return (
    <div>
      <span data-testid="time" role="timer">
        {timer.left}
      </span>
      <p role="status">{timer.status === "done" ? "끝" : ""}</p>
      <button type="button" onClick={timer.start}>
        시작
      </button>
      <button type="button" onClick={timer.pause}>
        일시정지
      </button>
      <button type="button" onClick={timer.reset}>
        리셋
      </button>
    </div>
  );
}
`;

export const countdown: Problem = {
  id: "countdown",
  title: "카운트다운 타이머",
  category: "이펙트와 비동기",
  minutes: 15,
  summary: "시작, 일시정지, 리셋이 되는 초 단위 카운트다운을 만든다.",
  requirements: [
    "App 은 seconds 를 props 로 받는다. 기본값은 10이다.",
    'data-testid="time" 요소에 남은 초를 숫자로 표시한다.',
    '"시작" 을 누르면 1초마다 1씩 줄어든다. 여러 번 눌러도 빨라지지 않는다.',
    '0이 되면 멈추고 "끝" 문구를 보여 준다. 0 아래로 내려가지 않는다.',
    '"일시정지" 를 누르면 멈추고, "시작" 을 다시 누르면 이어서 줄어든다.',
    '"리셋" 을 누르면 처음 값으로 돌아가고 멈춘다.',
  ],
  starter: `type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  return (
    <div>
      <span data-testid="time">{seconds}</span>
      <button>시작</button>
      <button>일시정지</button>
      <button>리셋</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const time = () => screen.getByTestId("time").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

// 가짜 시계를 1초씩 n번 돌린다.
function tick(times: number) {
  for (let i = 0; i < times; i++) act(() => advanceTimers(1000));
}

test("처음에는 seconds 값을 보여 주고 저절로 줄어들지 않는다", () => {
  useFakeTimers();
  render(<App seconds={3} />);
  expect(time()).toBe("3");
  tick(2);
  expect(time()).toBe("3");
});

test("시작하면 1초마다 1씩 줄어든다", () => {
  useFakeTimers();
  render(<App seconds={3} />);
  click("시작");
  tick(1);
  expect(time()).toBe("2");
  tick(1);
  expect(time()).toBe("1");
});

test("0이 되면 멈추고 끝 문구를 보여 준다", () => {
  useFakeTimers();
  render(<App seconds={2} />);
  click("시작");
  expect(screen.queryByText("끝")).toBeNull();
  tick(2);
  expect(time()).toBe("0");
  expect(screen.getByText("끝")).toBeTruthy();
  tick(3);
  expect(time()).toBe("0");
});

test("일시정지하면 멈추고 시작하면 이어서 줄어든다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  tick(1);
  click("일시정지");
  tick(2);
  expect(time()).toBe("4");
  click("시작");
  tick(1);
  expect(time()).toBe("3");
});

test("리셋하면 처음 값으로 돌아가고 멈춘다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  tick(2);
  click("리셋");
  expect(time()).toBe("5");
  tick(2);
  expect(time()).toBe("5");
});

test("시작을 여러 번 눌러도 빨라지지 않는다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  click("시작");
  tick(1);
  expect(time()).toBe("4");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 시작, 일시정지, 리셋, 0에서 멈춤을 모두 통과시켜야 할 때.",
      points: [
        "interval 은 click 핸들러가 아니라 running 에 묶인 useEffect 에서 만든다. 시작을 여러 번 눌러도 running 은 true 하나라 interval 이 겹치지 않는다.",
        "cleanup 에서 clearInterval 한다. 일시정지, 0 도달, 언마운트 모두 같은 cleanup 으로 멈춘다.",
        "setLeft(value => ...) 업데이터를 쓴다. interval 콜백은 처음 만들어질 때의 left 를 기억하므로, left - 1 로 쓰면 계속 같은 값이 된다.",
        "done 을 의존성에 넣어 0이 되면 effect 가 interval 을 정리한다. Math.max 는 마지막 안전장치다.",
        "빠진 것: 시간 정확도. '틱을 세는 방식이라 탭이 백그라운드로 가면 느려진다. 실무에서는 끝나는 시각을 저장하고 Date.now() 로 계산한다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "결제 제한 시간, 인증번호 유효 시간처럼 실제 시간과 맞아야 할 때, 또는 '탭을 오래 비우면요?'를 물을 때.",
      points: [
        "끝나는 시각(endAt)을 저장하고 매 틱마다 endAt - Date.now() 로 남은 시간을 계산한다. 틱이 늦거나 몇 번 빠져도 다음 틱에서 바로 맞는 값이 된다.",
        "일시정지할 때 남은 밀리초를 저장한다. 3.4초 남았을 때 멈췄다 다시 시작하면 4초가 아니라 3.4초부터 이어진다.",
        "고정 간격 interval 대신, 보이는 숫자가 바뀌는 순간(3.4초 남았으면 0.4초 뒤)에 맞춰 setTimeout 으로 깨운다. 타이머가 늦게 깨면 다음 대기가 그만큼 짧아져서 오차가 쌓이지 않고, 0도 정확한 시각에 보인다.",
        "endAt 과 남은 밀리초는 화면에 직접 안 보이므로 ref 에 둔다. 바뀔 때 렌더가 필요 없다.",
        "남은 시간에 role=\"timer\", '끝' 문구에 role=\"status\" 를 준다. status 요소는 처음부터 있어야 글자가 생길 때 스크린리더가 읽는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "인증번호 재전송, 세일 종료, 퀴즈 제한 시간처럼 같은 카운트다운이 여러 화면에 필요할 때.",
      points: [
        "useCountdown 훅으로 시간 계산과 타이머 관리를 빼고, 화면은 left 와 status 만 그린다.",
        "running, done 두 boolean 대신 idle/running/paused/done 하나의 status 로 둔다. '달리는 중이면서 끝남' 같은 불가능한 조합이 타입에서 사라진다.",
        "시작, 일시정지 가능 여부를 status 로 판단한다. 끝난 뒤 시작을 눌러도 아무 일도 없고, 리셋만 처음으로 돌린다.",
        "지금 과한 이유: 카운트다운이 한 곳뿐이면 훅을 꺼내도 파일 안에서 위치만 바뀐다.",
        "+ 로 바뀌는 조건: 같은 타이머가 두 화면 이상에 쓰이거나, 끝났을 때 콜백(재전송 버튼 활성화, 자동 제출)이 붙을 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "setInterval 을 시작 버튼의 onClick 안에서 바로 만들면 안 되나요?",
      answer:
        "만들 수는 있지만 interval id 를 ref 에 직접 들고 다녀야 하고, 두 번 누르면 interval 이 두 개가 되어 두 배로 빨라진다. 언마운트될 때 지우는 코드도 따로 써야 한다. useEffect 에 두면 'running 인 동안 interval 하나'라는 규칙이 의존성과 cleanup 으로 표현되고, 일시정지, 0 도달, 언마운트가 같은 cleanup 으로 정리된다.",
    },
    {
      question: "1초마다 1씩 빼는 방식은 왜 부정확한가요?",
      answer:
        "setInterval 의 1000ms 는 '정확히 1초마다'가 아니라 '1초쯤 지난 뒤 메인 스레드가 비면'이다. 무거운 작업이 끼면 틱이 밀리거나 빠진다. 더 크게는 브라우저가 백그라운드 탭의 타이머를 1초 이상, 오래 숨겨 두면 1분 단위까지 묶어 실행한다. 틱 수를 세면 탭을 다시 열었을 때 남은 시간이 실제보다 훨씬 많다. 끝나는 시각을 저장하고 Date.now() 와의 차이로 계산하면 틱이 늦어도 값은 맞는다.",
    },
    {
      question: "시작을 여러 번 누르는 걸 막으려고 실행 중에 시작 버튼을 disabled 로 만들면?",
      answer:
        "동작은 하지만 키보드 사용자가 시작 버튼에 포커스를 둔 채 Enter 를 누르면, 버튼이 disabled 가 되는 순간 포커스가 body 로 빠진다. 다음 Tab 이 페이지 처음부터 시작한다. 그래서 핸들러에서 running 이면 무시하는 쪽을 골랐다. 비활성으로 보여야 한다면 aria-disabled=\"true\" 를 주고 핸들러에서 막으면 포커스를 잃지 않는다.",
    },
    {
      question: "seconds props 가 바뀌면 타이머는 어떻게 되나요?",
      answer:
        "지금은 useState(seconds) 의 초기값이라 처음 값만 쓰고 이후 변경은 무시한다. 새 값으로 처음부터 시작하는 게 맞다면 부모에서 <App key={seconds} seconds={seconds} /> 처럼 key 를 바꿔 다시 마운트하는 게 가장 단순하다. useEffect 로 seconds 가 바뀔 때 setLeft 를 하면 한 번 옛 값으로 그린 뒤 다시 그리고, 리셋 로직이 두 군데로 나뉜다.",
    },
    {
      question: "0이 되는 순간 소리를 내거나 콜백을 부르려면 어디에 넣나요?",
      answer:
        "0에 닿은 걸 처음 알게 되는 곳, 즉 타이머 콜백 안에서 부른다. '끝났다'는 한 번 일어나는 사건이라서다. useEffect(() => { if (left === 0) onDone() }, [left]) 처럼 렌더 결과를 보고 부르면, 처음부터 0으로 마운트될 때도 불리고 StrictMode 개발 모드에서는 마운트 때 effect 가 두 번 돌아 두 번 불린다. 부모가 준 onDone 이 매 렌더 바뀌어도 타이머를 다시 만들지 않도록, 최신 콜백을 ref 에 담아 두고 부르거나 React 19.2 이상이면 useEffectEvent 로 감싼다.",
    },
  ],
};
