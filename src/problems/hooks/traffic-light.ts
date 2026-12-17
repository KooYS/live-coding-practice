import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

const ORDER = ["빨강", "초록", "노랑"];
const DURATION: Record<string, number> = { 빨강: 3000, 초록: 2000, 노랑: 1000 };

export default function App() {
  const [index, setIndex] = useState(0);
  const color = ORDER[index];

  // 색이 바뀔 때마다 그 색의 시간만큼 타이머를 새로 건다.
  // 색마다 시간이 달라서 setInterval 하나로는 안 된다.
  useEffect(() => {
    const id = setTimeout(() => setIndex((i) => (i + 1) % ORDER.length), DURATION[color]);
    return () => clearTimeout(id);
  }, [color]);

  return (
    <div>
      <div data-testid="light">{color}</div>
    </div>
  );
}
`;

const practical = `import { useEffect, useState } from "react";

// 색과 시간을 한 목록에 둔다. 색을 추가해도 한 줄만 바뀐다.
const PHASES = [
  { color: "빨강", ms: 3000 },
  { color: "초록", ms: 2000 },
  { color: "노랑", ms: 1000 },
] as const;
const CYCLE = PHASES.reduce((sum, phase) => sum + phase.ms, 0);

// 시작한 뒤 지난 시간으로 지금 색과 그 색이 끝날 때까지 남은 시간을 구한다.
function phaseAt(elapsed: number) {
  let t = elapsed % CYCLE;
  for (let index = 0; index < PHASES.length; index++) {
    if (t < PHASES[index].ms) return { index, left: PHASES[index].ms - t };
    t -= PHASES[index].ms;
  }
  return { index: 0, left: PHASES[0].ms };
}

export default function App() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const start = Date.now();
    let id: ReturnType<typeof setTimeout>;
    // 타이머가 늦게 와도(백그라운드 탭, 바쁜 메인 스레드) 시계로 다시 계산하므로 늦어진 만큼 쌓이지 않는다.
    const tick = () => {
      const { index, left } = phaseAt(Date.now() - start);
      setIndex(index);
      id = setTimeout(tick, left);
    };
    id = setTimeout(tick, PHASES[0].ms);
    return () => clearTimeout(id);
  }, []);

  return (
    <div>
      <div data-testid="light">{PHASES[index].color}</div>
    </div>
  );
}
`;

const scalable = `import { useEffect, useReducer } from "react";

type Light = "빨강" | "초록" | "노랑";
type Signal = "TIMER" | "PEDESTRIAN";

// 상태마다 머무는 시간과 이벤트별 다음 상태를 표로 둔다. 표에 없는 이벤트는 무시된다.
const MACHINE: Record<Light, { after: number; on: Partial<Record<Signal, Light>> }> = {
  빨강: { after: 3000, on: { TIMER: "초록" } },
  // 초록에서 보행자 버튼을 누르면 바로 노랑으로 넘어간다.
  초록: { after: 2000, on: { TIMER: "노랑", PEDESTRIAN: "노랑" } },
  노랑: { after: 1000, on: { TIMER: "빨강" } },
};

function reducer(light: Light, signal: Signal): Light {
  return MACHINE[light].on[signal] ?? light;
}

export default function App() {
  const [light, send] = useReducer(reducer, "빨강");

  // 상태가 바뀔 때마다 그 상태의 시간으로 타이머를 새로 건다. 이벤트로 바뀌어도 같다.
  useEffect(() => {
    const id = setTimeout(() => send("TIMER"), MACHINE[light].after);
    return () => clearTimeout(id);
  }, [light]);

  return (
    <div>
      <div data-testid="light">{light}</div>
      <button onClick={() => send("PEDESTRIAN")}>보행자 버튼</button>
    </div>
  );
}
`;

export const trafficLight: Problem = {
  id: "traffic-light",
  title: "신호등",
  category: "이펙트와 비동기",
  minutes: 10,
  summary: "색마다 머무는 시간이 다른 신호등을 setTimeout 으로 돌린다.",
  requirements: [
    'data-testid="light" 요소에 지금 색을 "빨강", "초록", "노랑" 중 하나로 표시한다.',
    "처음에는 빨강이다.",
    "빨강은 3초, 초록은 2초, 노랑은 1초 동안 머문 뒤 다음 색으로 바뀐다.",
    "순서는 빨강 → 초록 → 노랑 → 빨강 … 으로 끝없이 반복된다.",
    "화면에서 사라지면 타이머를 정리한다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <div data-testid="light">빨강</div>
    </div>
  );
}
`,
  tests: `import { render, screen, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const light = () => screen.getByTestId("light").textContent;
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음에는 빨강이다", () => {
  useFakeTimers();
  render(<App />);
  expect(light()).toBe("빨강");
});

test("빨강은 3초 뒤에 초록이 된다", () => {
  useFakeTimers();
  render(<App />);
  wait(2999);
  expect(light()).toBe("빨강");
  wait(1);
  expect(light()).toBe("초록");
});

test("초록은 2초, 노랑은 1초 머문다", () => {
  useFakeTimers();
  render(<App />);
  wait(3000);
  wait(1999);
  expect(light()).toBe("초록");
  wait(1);
  expect(light()).toBe("노랑");
  wait(999);
  expect(light()).toBe("노랑");
  wait(1);
  expect(light()).toBe("빨강");
});

test("끝없이 반복된다", () => {
  useFakeTimers();
  render(<App />);
  const seen: (string | null)[] = [];
  for (const ms of [3000, 2000, 1000, 3000, 2000, 1000]) {
    wait(ms);
    seen.push(light());
  }
  expect(seen).toEqual(["초록", "노랑", "빨강", "초록", "노랑", "빨강"]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 끝내야 할 때. 색이 바뀔 때마다 setTimeout 을 새로 거는 가장 짧은 답이다.",
      points: [
        "색마다 머무는 시간이 달라서 setInterval 하나로는 안 된다. 색이 바뀔 때마다 그 색의 시간으로 setTimeout 을 새로 건다.",
        "다음 색은 setIndex((i) => ...) 함수형 업데이트로 구한다. 타이머 콜백이 오래된 index 를 붙잡지 않는다.",
        "이펙트 정리에서 clearTimeout 한다. 언마운트하면 대기 중인 타이머가 사라진다.",
        "타이머가 늦게 오면 늦은 만큼 쌓인다. 면접에서는 '정확해야 하면 시작 시각에서 지난 시간으로 색을 계산한다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "오래 켜 두는 화면이라 시간이 조금씩 밀리면 안 될 때, 또는 '백그라운드 탭에 갔다 오면요?'라는 질문이 나올 때.",
      points: [
        "시작 시각을 기억하고 지금 색을 지난 시간으로 계산한다. 타이머는 다음 색이 시작되는 시각까지만 기다린다.",
        "타이머가 늦게 와도 다음 타이머는 원래 경계에 맞춰 걸린다. 시간 안에 답안은 늦은 만큼 이후 전체가 밀린다.",
        "백그라운드 탭에서 타이머가 1초 이상 늦어져도, 돌아오는 순간 그때 맞는 색을 보여 준다.",
        "색과 시간을 PHASES 한 목록에 둔다. ORDER 와 DURATION 두 곳을 함께 고칠 일이 없다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "보행자 버튼, 야간 점멸처럼 시간 말고 다른 이벤트로도 상태가 바뀌는 요구가 생길 때.",
      points: [
        "상태마다 머무는 시간과 이벤트별 다음 상태를 MACHINE 표에 둔다. 새 상태나 이벤트는 표에 한 줄 더하면 된다.",
        "reducer 는 표를 찾아보기만 한다. 표에 없는 이벤트(빨강에서 보행자 버튼)는 상태를 그대로 돌려서 무시된다.",
        "상태가 바뀔 때마다 이펙트가 그 상태의 타이머를 새로 건다. 버튼으로 바뀌어도 남은 타이머가 정리된다.",
        "지금 과한 이유: 세 색이 정해진 순서로 도는 요구사항이라 배열과 인덱스면 충분하고, 표는 읽는 사람에게 한 단계를 더한다.",
        "+ 로 바뀌는 조건: 상태가 이벤트에 따라 갈라지기 시작할 때. 중첩 상태나 병렬 상태(보행자 신호등 따로)까지 생기면 XState 같은 상태 기계 라이브러리를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "setInterval 로 1초마다 남은 시간을 세면 안 되나요?",
      answer:
        "동작은 하지만 1초마다 렌더하고, 남은 시간 state 와 색 state 를 함께 맞춰야 해서 코드가 늘어난다. 색이 바뀌는 순간에만 일이 생기므로 그 시각에 맞춘 setTimeout 하나가 더 싸고 단순하다. 남은 시간을 화면에 보여 줘야 한다면 그때 인터벌을 쓴다.",
    },
    {
      question: "useEffect 의 deps 를 [] 로 두고 setTimeout 을 재귀로 부르면 어떤가요?",
      answer:
        "가능하다. 이펙트 안에서 다음 타이머를 직접 예약하고 정리 때 마지막 id 를 지우면 된다. 실무 품질 답안이 그 방식이다. 주의할 점은 재귀 콜백 안에서 state 를 읽으면 첫 렌더의 값에 묶인다는 것이다. 그래서 다음 색을 state 가 아니라 시계로 계산하거나 함수형 업데이트로 구한다.",
    },
    {
      question: "정리 함수를 빼면 어떤 일이 생기나요?",
      answer:
        "언마운트 뒤에도 타이머가 남아 사라진 컴포넌트에 setState 한다. StrictMode 개발 모드에서는 마운트 때 이펙트가 두 번 실행되는데, 첫 타이머가 지워지지 않아 빨강 타이머 두 개가 함께 돈다. 둘 다 setIndex 를 불러 초록을 건너뛰고, 그 뒤로도 지워지지 않은 타이머들이 겹쳐 색이 제멋대로 빨리 바뀐다.",
    },
    {
      question: "색 문자열 대신 index 를 deps 로 써도 되나요?",
      answer:
        "여기서는 같다. 둘 다 색이 바뀔 때만 바뀐다. 다만 같은 색이 연달아 오는 단계가 생기면(초록을 '건너도 됨'과 '곧 끝남' 두 단계로 나누고 표시는 둘 다 초록) color 를 deps 로 둔 쪽은 두 번째 단계에서 color 가 그대로라 이펙트가 다시 돌지 않고 멈춘다. 그래서 순서 안의 위치(index)나 상태 기계의 상태처럼 '단계'를 deps 로 두는 편이 안전하다.",
    },
  ],
};
