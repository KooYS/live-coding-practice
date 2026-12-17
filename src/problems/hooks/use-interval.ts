import type { Problem } from "../types";

const quick = `import { useEffect, useRef, useState } from "react";

export function useInterval(callback: () => void, delay: number | null) {
  // 최신 callback 을 ref 에 담아 두면 callback 이 바뀌어도 타이머를 다시 걸지 않아도 된다.
  const saved = useRef(callback);
  // ref 는 렌더 중이 아니라 커밋 뒤에 바꾼다. 버려진 렌더의 callback 이 들어가지 않는다.
  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export default function App() {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(true);
  useInterval(() => setCount(count + 1), running ? 1000 : null);

  return (
    <div>
      <p>{count}</p>
      <button onClick={() => setRunning(!running)}>{running ? "멈춤" : "재개"}</button>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

export function useInterval(callback: () => void, delay: number | null) {
  const saved = useRef(callback);
  // 타이머 콜백은 커밋 뒤에만 실행되므로 일반 이펙트에서 바꿔도 늘 최신이다.
  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    // NaN, 음수, Infinity 는 브라우저가 0 으로 바꿔 쉬지 않고 호출한다. 멈춤으로 본다.
    if (delay === null || !Number.isFinite(delay) || delay < 0) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export default function App() {
  const [count, setCount] = useState(0);
  const [paused, setPaused] = useState(false);
  // 함수형 업데이트라 훅이 어떤 callback 을 부르든 늘 직전 값에서 더한다.
  useInterval(() => setCount((c) => c + 1), paused ? null : 1000);

  return (
    <div>
      <p>{count}</p>
      {/* 이름은 그대로 두고 눌림 상태를 aria-pressed 로 알린다. 이름과 상태를 함께 바꾸면 스크린 리더가 헷갈린다. */}
      <button aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
        일시정지
      </button>
    </div>
  );
}
`;

export const useIntervalProblem: Problem = {
  id: "use-interval",
  title: "useInterval 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "delay 를 바꾸거나 null 로 멈출 수 있고, 항상 최신 콜백을 부르는 useInterval 을 만든다.",
  requirements: [
    "useInterval(callback, delay) 를 named export 한다. delay 는 number 또는 null 이다.",
    "delay ms 마다 callback 을 호출한다.",
    "delay 가 null 이면 호출하지 않는다(일시정지). 다시 숫자가 되면 이어서 호출한다.",
    "delay 가 바뀌면 새 delay 로 다시 시작한다.",
    "callback 만 바뀌면 타이머를 다시 시작하지 않고, 다음 호출 때 새 callback 을 부른다.",
    "컴포넌트가 사라지면 타이머를 정리한다.",
  ],
  starter: `import { useState } from "react";

export function useInterval(callback: () => void, delay: number | null) {
  // 여기를 구현한다.
}

export default function App() {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(true);
  useInterval(() => setCount(count + 1), running ? 1000 : null);

  return (
    <div>
      <p>{count}</p>
      <button onClick={() => setRunning(!running)}>{running ? "멈춤" : "재개"}</button>
    </div>
  );
}
`,
  tests: `import { render, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import { useInterval } from "./App";

function Probe({ onTick, delay }: { onTick: () => void; delay: number | null }) {
  useInterval(onTick, delay);
  return null;
}

const wait = (ms: number) => act(() => advanceTimers(ms));

test("delay 마다 callback 을 호출한다", () => {
  useFakeTimers();
  const tick = fn();
  render(<Probe onTick={tick} delay={1000} />);
  wait(999);
  expect(tick).toHaveBeenCalledTimes(0);
  wait(1);
  expect(tick).toHaveBeenCalledTimes(1);
  wait(2000);
  expect(tick).toHaveBeenCalledTimes(3);
});

test("delay 가 null 이면 호출하지 않는다", () => {
  useFakeTimers();
  const tick = fn();
  render(<Probe onTick={tick} delay={null} />);
  wait(5000);
  expect(tick).toHaveBeenCalledTimes(0);
});

test("null 로 멈췄다가 숫자로 바꾸면 다시 호출한다", () => {
  useFakeTimers();
  const tick = fn();
  const { rerender } = render(<Probe onTick={tick} delay={1000} />);
  wait(1000);
  rerender(<Probe onTick={tick} delay={null} />);
  wait(3000);
  expect(tick).toHaveBeenCalledTimes(1);
  rerender(<Probe onTick={tick} delay={1000} />);
  wait(1000);
  expect(tick).toHaveBeenCalledTimes(2);
});

test("delay 가 바뀌면 새 delay 로 호출한다", () => {
  useFakeTimers();
  const tick = fn();
  const { rerender } = render(<Probe onTick={tick} delay={1000} />);
  wait(1000);
  rerender(<Probe onTick={tick} delay={300} />);
  wait(900);
  expect(tick).toHaveBeenCalledTimes(4);
});

test("callback 만 바뀌면 타이머를 다시 시작하지 않고 새 callback 을 부른다", () => {
  useFakeTimers();
  const first = fn();
  const second = fn();
  const { rerender } = render(<Probe onTick={first} delay={1000} />);
  wait(600);
  rerender(<Probe onTick={second} delay={1000} />);
  wait(400);
  expect(first).toHaveBeenCalledTimes(0);
  expect(second).toHaveBeenCalledTimes(1);
});

test("사라지면 더 이상 호출하지 않는다", () => {
  useFakeTimers();
  const tick = fn();
  const { unmount } = render(<Probe onTick={tick} delay={1000} />);
  wait(1000);
  unmount();
  wait(3000);
  expect(tick).toHaveBeenCalledTimes(1);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 요구사항을 모두 통과시켜야 할 때. 이 형태가 그대로 실무에서 쓰는 useInterval 이다.",
      points: [
        "callback 은 ref 에 두고, 타이머 이펙트의 deps 는 delay 하나다. callback 이 렌더마다 바뀌어도 타이머가 다시 시작되지 않는다.",
        "타이머는 saved.current() 를 부르므로 늘 마지막 렌더의 callback 이 실행된다. App 의 setCount(count + 1) 도 오래된 count 에 묶이지 않는다.",
        "delay 가 null 이면 타이머를 걸지 않고, 바뀌면 정리 함수가 이전 타이머를 지운 뒤 새로 건다. 언마운트 때도 같은 정리가 돈다.",
        "ref 는 이펙트에서 바꾼다. 렌더 중에 바꾸면 동시성 렌더링에서 버려진 렌더의 callback 이 들어갈 수 있다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "훅을 팀 공용으로 내놓아 잘못된 값이 들어올 수 있을 때, 또는 화면 쪽 사용법(함수형 업데이트, 토글 버튼 접근성)까지 보여 줄 때.",
      points: [
        "NaN, 음수, Infinity 는 멈춤으로 본다. setInterval 은 이런 값을 0 으로 바꿔서, 계산이 잘못된 delay 하나가 4ms 마다 렌더하는 루프가 된다.",
        "App 은 setCount((c) => c + 1) 로 더한다. 훅의 ref 덕에 count + 1 도 맞지만, 함수형 업데이트는 어떤 훅 구현에서도 맞는다.",
        "멈춤 버튼은 이름을 고정하고 aria-pressed 로 상태를 알린다. 이름을 '멈춤/재개'로 바꾸면서 눌림 상태까지 주면 '재개, 눌림'처럼 거꾸로 읽힌다.",
        "확장 대비 답안은 두지 않았다. 더 키우면 정확한 시계(Date.now 차이로 계산)나 백그라운드 탭 처리가 되는데, 그건 이 훅이 아니라 쓰는 쪽의 문제다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "callback 을 deps 에 넣으면 안 되나요?",
      answer:
        "넣으면 App 처럼 인라인 함수를 넘기는 쪽에서 렌더마다 타이머가 지워지고 새로 걸린다. 1초 간격이라도 그 사이에 다른 이유로 렌더가 일어나면 타이머가 처음부터 다시 세서, 렌더가 자주 일어나면 콜백이 영영 안 불린다. 요구사항의 'callback 만 바뀌면 다시 시작하지 않는다'가 이 경우다.",
    },
    {
      question: "ref 를 useEffect 가 아니라 useLayoutEffect 에서 바꿔야 하지 않나요?",
      answer:
        "이 훅에서는 필요 없다. ref 를 읽는 곳이 타이머 콜백뿐이고, 타이머 콜백은 커밋과 이펙트가 끝난 뒤 다음 태스크에서 실행된다. 다른 이펙트나 레이아웃 이펙트 안에서 ref 를 읽는다면 문제가 된다. 레이아웃 이펙트는 모든 일반 이펙트보다 먼저 돌아서, 일반 이펙트에서 바꾼 ref 는 그 시점에 아직 옛 값이다.",
    },
    {
      question: "React 19.2 의 useEffectEvent 를 쓰면 어떻게 되나요?",
      answer:
        "const onTick = useEffectEvent(callback) 로 만들고 타이머에서 onTick() 을 부르면 ref 와 갱신 이펙트가 필요 없다. 최신 props 와 state 를 읽으면서도 deps 에 넣지 않아도 되는 함수라는 의도가 이름으로 드러난다. 다만 이펙트 안에서만 불러야 하고 19.2 이상이 필요해서, 버전을 모를 때는 ref 방식을 쓴다.",
    },
    {
      question: "setInterval 은 정확한가요?",
      answer:
        "정확하지 않다. '최소 delay 뒤'를 보장할 뿐 메인 스레드가 바쁘면 늦게 오고, 백그라운드 탭에서는 브라우저가 1초 이상(오래 숨겨 두면 1분)으로 늦춘다. 그래서 시간을 표시할 때는 틱 수를 세지 말고 시작 시각과 Date.now() 의 차이로 계산하고, 인터벌은 다시 그리는 신호로만 쓴다.",
    },
    {
      question: "delay 가 바뀌면 지난 시간은 어떻게 되나요?",
      answer:
        "버려진다. 1000ms 로 600ms 지났을 때 300ms 로 바꾸면 새 인터벌이 지금부터 300ms 를 센다. 대부분은 이게 기대한 동작이다. 이어서 세야 한다면 마지막 호출 시각을 ref 에 두고, 새 delay 에서 지난 시간을 뺀 만큼 setTimeout 으로 한 번 기다린 뒤 인터벌을 건다.",
    },
  ],
};
