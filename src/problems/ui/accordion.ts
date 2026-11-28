import type { Problem } from "../types";

export const accordion: Problem = {
  id: "accordion",
  title: "아코디언",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "한 번에 하나만 펼쳐지는 아코디언을 만든다.",
  requirements: [
    "ITEMS 의 title 을 버튼으로 보여 준다. 처음에는 모두 접혀 있어 body 가 보이지 않는다.",
    "버튼을 누르면 그 항목의 body 가 보인다.",
    "다른 버튼을 누르면 앞서 펼친 항목은 접힌다. 한 번에 하나만 펼쳐진다.",
    "펼쳐진 항목의 버튼을 다시 누르면 접힌다.",
    "버튼의 aria-expanded 가 상태와 일치한다.",
  ],
  starter: `const ITEMS = [
  { title: "배송", body: "주문 후 2일 안에 도착합니다" },
  { title: "환불", body: "7일 안에 환불할 수 있습니다" },
  { title: "문의", body: "채팅으로 문의해 주세요" },
];

export default function App() {
  return (
    <div>
      {ITEMS.map((item) => (
        <div key={item.title}>
          <button>{item.title}</button>
        </div>
      ))}
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const BODIES = ["주문 후 2일 안에 도착합니다", "7일 안에 환불할 수 있습니다", "채팅으로 문의해 주세요"];
const header = (name: string) => screen.getByRole("button", { name });
const visible = () => BODIES.map((body) => screen.queryByText(body) !== null);
const expanded = () =>
  ["배송", "환불", "문의"].map((name) => header(name).getAttribute("aria-expanded"));

test("처음에는 모두 접혀 있다", () => {
  render(<App />);
  expect(visible()).toEqual([false, false, false]);
  expect(expanded()).toEqual(["false", "false", "false"]);
});

test("버튼을 누르면 그 내용이 보인다", () => {
  render(<App />);
  fireEvent.click(header("환불"));
  expect(visible()).toEqual([false, true, false]);
  expect(expanded()).toEqual(["false", "true", "false"]);
});

test("다른 버튼을 누르면 앞서 펼친 항목은 접힌다", () => {
  render(<App />);
  fireEvent.click(header("환불"));
  fireEvent.click(header("문의"));
  expect(visible()).toEqual([false, false, true]);
  expect(expanded()).toEqual(["false", "false", "true"]);
});

test("펼쳐진 버튼을 다시 누르면 접힌다", () => {
  render(<App />);
  fireEvent.click(header("배송"));
  fireEvent.click(header("배송"));
  expect(visible()).toEqual([false, false, false]);
});
`,
  solution: `import { useState } from "react";

const ITEMS = [
  { title: "배송", body: "주문 후 2일 안에 도착합니다" },
  { title: "환불", body: "7일 안에 환불할 수 있습니다" },
  { title: "문의", body: "채팅으로 문의해 주세요" },
];

export default function App() {
  const [openTitle, setOpenTitle] = useState<string | null>(null);

  return (
    <div>
      {ITEMS.map((item) => {
        const open = item.title === openTitle;
        return (
          <div key={item.title}>
            <button aria-expanded={open} onClick={() => setOpenTitle(open ? null : item.title)}>
              {item.title}
            </button>
            {open && <p>{item.body}</p>}
          </div>
        );
      })}
    </div>
  );
}
`,
};
