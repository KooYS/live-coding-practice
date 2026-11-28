import type { Problem } from "../types";

export const charLimit: Problem = {
  id: "char-limit",
  title: "글자 수 제한 입력",
  category: "폼",
  minutes: 10,
  summary: "글자 수를 세고, 조건에 맞을 때만 보낼 수 있는 입력창을 만든다.",
  requirements: [
    'textarea(placeholder "메시지")에 쓴 글자 수를 data-testid="count" 요소에 "N / 20" 형식으로 보여 준다.',
    '"보내기" 버튼은 내용이 공백뿐이거나 20자를 넘으면 비활성화된다.',
    '20자를 넘으면 role="alert" 요소로 "20자를 넘었습니다" 를 보여 준다.',
    '"보내기" 를 누르면 data-testid="sent" 요소에 보낸 내용을 보여 주고 textarea 를 비운다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <textarea placeholder="메시지" />
      <p data-testid="count">0 / 20</p>
      <button>보내기</button>
      <p data-testid="sent"></p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = () => screen.getByPlaceholderText("메시지") as HTMLTextAreaElement;
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const count = () => screen.getByTestId("count").textContent;
const send = () => screen.getByRole("button", { name: "보내기" }) as HTMLButtonElement;

test("처음에는 0자이고 보낼 수 없다", () => {
  render(<App />);
  expect(count()).toBe("0 / 20");
  expect(send().disabled).toBe(true);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("쓴 글자 수를 보여 준다", () => {
  render(<App />);
  type("안녕하세요");
  expect(count()).toBe("5 / 20");
  expect(send().disabled).toBe(false);
});

test("공백뿐이면 보낼 수 없다", () => {
  render(<App />);
  type("    ");
  expect(count()).toBe("4 / 20");
  expect(send().disabled).toBe(true);
});

test("20자까지는 보낼 수 있고 넘으면 막는다", () => {
  render(<App />);
  type("12345678901234567890");
  expect(send().disabled).toBe(false);
  expect(screen.queryByRole("alert")).toBeNull();
  type("123456789012345678901");
  expect(count()).toBe("21 / 20");
  expect(send().disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe("20자를 넘었습니다");
});

test("보내면 내용을 보여 주고 입력창을 비운다", () => {
  render(<App />);
  type("점심 먹자");
  fireEvent.click(send());
  expect(screen.getByTestId("sent").textContent).toBe("점심 먹자");
  expect(box().value).toBe("");
  expect(count()).toBe("0 / 20");
  expect(send().disabled).toBe(true);
});
`,
  solution: `import { useState } from "react";

const LIMIT = 20;

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState("");

  const tooLong = text.length > LIMIT;
  const canSend = text.trim() !== "" && !tooLong;

  function send() {
    setSent(text);
    setText("");
  }

  return (
    <div>
      <textarea placeholder="메시지" value={text} onChange={(event) => setText(event.target.value)} />
      <p data-testid="count">
        {text.length} / {LIMIT}
      </p>
      {tooLong && <p role="alert">20자를 넘었습니다</p>}
      <button disabled={!canSend} onClick={send}>
        보내기
      </button>
      <p data-testid="sent">{sent}</p>
    </div>
  );
}
`,
};
