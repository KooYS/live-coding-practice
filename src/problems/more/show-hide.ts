import type { Problem } from "../types";

export const showHide: Problem = {
  id: "show-hide",
  title: "보이기와 숨기기",
  category: "상태와 리스트",
  minutes: 5,
  summary: "버튼으로 문단을 보였다 숨겼다 한다.",
  requirements: [
    '처음에는 "비밀 내용입니다" 문단이 화면에 없고, 버튼 글자는 "보이기" 다.',
    '버튼을 누르면 문단이 나타나고 버튼 글자가 "숨기기" 로 바뀐다.',
    "다시 누르면 문단이 사라지고 버튼 글자가 되돌아온다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <button>보이기</button>
      <p>비밀 내용입니다</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const button = () => screen.getByRole("button");
const secret = () => screen.queryByText("비밀 내용입니다");

test("처음에는 문단이 없다", () => {
  render(<App />);
  expect(secret()).toBeNull();
  expect(button().textContent).toBe("보이기");
});

test("누르면 문단이 나타나고 버튼 글자가 바뀐다", () => {
  render(<App />);
  fireEvent.click(button());
  expect(secret()).toBeTruthy();
  expect(button().textContent).toBe("숨기기");
});

test("다시 누르면 사라진다", () => {
  render(<App />);
  fireEvent.click(button());
  fireEvent.click(button());
  expect(secret()).toBeNull();
  expect(button().textContent).toBe("보이기");
});
`,
  solution: `import { useState } from "react";

export default function App() {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <button onClick={() => setVisible((value) => !value)}>{visible ? "숨기기" : "보이기"}</button>
      {visible && <p>비밀 내용입니다</p>}
    </div>
  );
}
`,
};
