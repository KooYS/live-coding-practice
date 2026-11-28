import type { Problem } from "./types";

export const useDebounce: Problem = {
  id: "use-debounce",
  title: "useDebounce 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "값이 잠잠해진 뒤에만 바뀌는 디바운스 훅을 만들고 검색 입력에 붙인다.",
  requirements: [
    "useDebounce(value, delay) 를 export 한다. 처음에는 value 를 그대로 돌려준다.",
    "value 가 바뀐 뒤 delay 밀리초 동안 더 바뀌지 않으면 그때 새 값을 돌려준다.",
    "delay 안에 value 가 또 바뀌면 기다리는 시간이 처음부터 다시 시작된다.",
    'App 에는 입력창(placeholder "검색어")이 있고, 입력값을 300ms 디바운스한 결과를 data-testid="debounced" 요소에 보여 준다.',
  ],
  reference: {
    label: "MDN: Debounce",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/Debounce",
  },
  starter: `import { useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  return value;
}

export default function App() {
  const [text, setText] = useState("");
  const debounced = useDebounce(text, 300);

  return (
    <div>
      <input placeholder="검색어" value={text} onChange={(e) => setText(e.target.value)} />
      <p data-testid="debounced">{debounced}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App, { useDebounce } from "./App";

function Probe({ value }: { value: string }) {
  return <span data-testid="probe">{useDebounce(value, 200)}</span>;
}

const probe = () => screen.getByTestId("probe").textContent;
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음에는 받은 값을 그대로 돌려준다", () => {
  useFakeTimers();
  render(<Probe value="a" />);
  expect(probe()).toBe("a");
});

test("delay 가 지나기 전에는 이전 값을 돌려준다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(199);
  expect(probe()).toBe("a");
});

test("delay 가 지나면 새 값을 돌려준다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(200);
  expect(probe()).toBe("b");
});

test("delay 안에 값이 또 바뀌면 처음부터 다시 기다린다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(150);
  rerender(<Probe value="c" />);
  wait(150);
  expect(probe()).toBe("a");
  wait(50);
  expect(probe()).toBe("c");
});

test("App 은 입력값을 300ms 뒤에 보여 준다", () => {
  useFakeTimers();
  render(<App />);
  const input = screen.getByPlaceholderText("검색어");
  fireEvent.change(input, { target: { value: "re" } });
  wait(200);
  fireEvent.change(input, { target: { value: "react" } });
  wait(200);
  expect(screen.getByTestId("debounced").textContent).toBe("");
  wait(100);
  expect(screen.getByTestId("debounced").textContent).toBe("react");
});
`,
  solution: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

export default function App() {
  const [text, setText] = useState("");
  const debounced = useDebounce(text, 300);

  return (
    <div>
      <input placeholder="검색어" value={text} onChange={(e) => setText(e.target.value)} />
      <p data-testid="debounced">{debounced}</p>
    </div>
  );
}
`,
};
