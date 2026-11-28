import type { Problem } from "./types";

export const counter: Problem = {
  id: "counter",
  title: "카운터",
  category: "상태와 리스트",
  minutes: 5,
  summary: "버튼으로 숫자를 올리고 내리는 카운터를 만든다.",
  requirements: [
    'data-testid="count" 요소에 현재 값을 표시한다. 시작 값은 0이다.',
    '"+" 버튼을 누르면 1 증가하고 "-" 버튼을 누르면 1 감소한다.',
    '"초기화" 버튼을 누르면 0으로 돌아간다.',
    "값은 0 아래로 내려가지 않는다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <span data-testid="count">0</span>
      <button>-</button>
      <button>+</button>
      <button>초기화</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const count = () => screen.getByTestId("count").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("시작 값은 0이다", () => {
  render(<App />);
  expect(count()).toBe("0");
});

test("+ 버튼은 1씩 올린다", () => {
  render(<App />);
  click("+");
  click("+");
  expect(count()).toBe("2");
});

test("- 버튼은 1씩 내리고 0 아래로 내려가지 않는다", () => {
  render(<App />);
  click("+");
  click("+");
  click("-");
  expect(count()).toBe("1");
  click("-");
  click("-");
  expect(count()).toBe("0");
});

test("초기화 버튼은 0으로 돌린다", () => {
  render(<App />);
  click("+");
  click("+");
  click("초기화");
  expect(count()).toBe("0");
});
`,
  solution: `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <span data-testid="count">{count}</span>
      <button onClick={() => setCount((c) => Math.max(0, c - 1))}>-</button>
      <button onClick={() => setCount((c) => c + 1)}>+</button>
      <button onClick={() => setCount(0)}>초기화</button>
    </div>
  );
}
`,
};
