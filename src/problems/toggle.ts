import type { Problem } from "./types";

export const toggle: Problem = {
  id: "toggle",
  title: "토글 버튼",
  category: "상태와 리스트",
  minutes: 5,
  summary: "누를 때마다 켜짐과 꺼짐이 바뀌는 버튼을 만든다.",
  requirements: [
    '버튼은 하나이고, 처음 글자는 "꺼짐"이다.',
    '누를 때마다 "켜짐"과 "꺼짐"이 번갈아 나온다.',
    '버튼의 aria-pressed 속성이 상태와 일치한다. 켜짐이면 "true", 꺼짐이면 "false"다.',
  ],
  starter: `export default function App() {
  return <button>꺼짐</button>;
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const button = () => screen.getByRole("button");

test("처음에는 꺼짐이다", () => {
  render(<App />);
  expect(button().textContent).toBe("꺼짐");
  expect(button().getAttribute("aria-pressed")).toBe("false");
});

test("누르면 켜짐이 된다", () => {
  render(<App />);
  fireEvent.click(button());
  expect(button().textContent).toBe("켜짐");
  expect(button().getAttribute("aria-pressed")).toBe("true");
});

test("다시 누르면 꺼짐으로 돌아간다", () => {
  render(<App />);
  fireEvent.click(button());
  fireEvent.click(button());
  expect(button().textContent).toBe("꺼짐");
  expect(button().getAttribute("aria-pressed")).toBe("false");
});
`,
  solution: `import { useState } from "react";

export default function App() {
  const [on, setOn] = useState(false);
  return (
    <button aria-pressed={on} onClick={() => setOn((v) => !v)}>
      {on ? "켜짐" : "꺼짐"}
    </button>
  );
}
`,
};
