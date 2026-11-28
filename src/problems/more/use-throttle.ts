import type { Problem } from "../types";

export const useThrottle: Problem = {
  id: "use-throttle",
  title: "useThrottle 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "정해진 시간에 한 번만 실행되게 하는 쓰로틀 훅을 만든다.",
  requirements: [
    "useThrottle(fn, ms) 를 export 한다. 반환값은 fn 과 같은 인자를 받는 함수다.",
    "반환된 함수를 처음 부르면 fn 을 곧바로, 받은 인자 그대로 실행한다.",
    "fn 을 실행한 뒤 ms 밀리초가 지나기 전의 호출은 무시한다.",
    "ms 밀리초가 지나면 다시 실행할 수 있다.",
    "컴포넌트가 다시 렌더링되어 fn 이 바뀌면, 그다음 실행부터는 새 fn 을 쓴다.",
    'App 에는 "클릭" 버튼이 있고, 1초에 한 번만 data-testid="count" 의 숫자가 1 오른다.',
  ],
  reference: {
    label: "MDN: Throttle",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/Throttle",
  },
  starter: `import { useState } from "react";

export function useThrottle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  return (...args: A) => fn(...args);
}

export default function App() {
  const [count, setCount] = useState(0);
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button onClick={() => increase()}>클릭</button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import App, { useThrottle } from "./App";

function Probe({ onFire }: { onFire: (value: string) => void }) {
  const throttled = useThrottle(onFire, 1000);
  return <button onClick={() => throttled("x")}>go</button>;
}

const go = () => fireEvent.click(screen.getByRole("button", { name: "go" }));
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음 호출은 받은 인자 그대로 곧바로 실행한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  expect(onFire).toHaveBeenCalledTimes(1);
  expect(onFire).toHaveBeenCalledWith("x");
});

test("ms 가 지나기 전의 호출은 무시한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  wait(500);
  go();
  wait(499);
  go();
  expect(onFire).toHaveBeenCalledTimes(1);
});

test("ms 가 지나면 다시 실행한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  wait(1000);
  go();
  expect(onFire).toHaveBeenCalledTimes(2);
  wait(1000);
  go();
  expect(onFire).toHaveBeenCalledTimes(3);
});

test("fn 이 바뀌면 그다음 실행부터 새 fn 을 쓴다", () => {
  useFakeTimers();
  const before = fn();
  const after = fn();
  const { rerender } = render(<Probe onFire={before} />);
  go();
  rerender(<Probe onFire={after} />);
  go();
  expect(after).toHaveBeenCalledTimes(0);
  wait(1000);
  go();
  expect(before).toHaveBeenCalledTimes(1);
  expect(after).toHaveBeenCalledTimes(1);
});

test("App 의 숫자는 1초에 한 번만 오른다", () => {
  useFakeTimers();
  render(<App />);
  const button = screen.getByRole("button", { name: "클릭" });
  const count = () => screen.getByTestId("count").textContent;
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.click(button);
  expect(count()).toBe("1");
  wait(1000);
  fireEvent.click(button);
  expect(count()).toBe("2");
});
`,
  solution: `import { useCallback, useEffect, useRef, useState } from "react";

export function useThrottle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  const latest = useRef(fn);
  const lastRun = useRef(-Infinity);

  // Keep the newest fn without changing the identity of the returned function.
  useEffect(() => {
    latest.current = fn;
  }, [fn]);

  return useCallback(
    (...args: A) => {
      const now = Date.now();
      if (now - lastRun.current < ms) return;
      lastRun.current = now;
      latest.current(...args);
    },
    [ms]
  );
}

export default function App() {
  const [count, setCount] = useState(0);
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button onClick={() => increase()}>클릭</button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`,
};
