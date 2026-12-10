import type { Problem } from "../types";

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
  solution: `import { useEffect, useRef, useState } from "react";

export function useInterval(callback: () => void, delay: number | null) {
  // 최신 callback 을 ref 에 담아 두면 callback 이 바뀌어도 타이머를 다시 걸지 않아도 된다.
  const saved = useRef(callback);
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
`,
};
