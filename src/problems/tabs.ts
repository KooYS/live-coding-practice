import type { Problem } from "./types";

export const tabs: Problem = {
  id: "tabs",
  title: "탭",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "탭을 누르면 해당 내용으로 바뀌는 컴포넌트를 만든다.",
  requirements: [
    'TABS 의 각 항목을 role="tab" 버튼으로, 그 묶음을 role="tablist" 요소로 만든다.',
    "처음에는 첫 번째 탭이 선택되어 있다.",
    '선택된 탭만 aria-selected 가 "true" 이고 나머지는 "false" 다.',
    '선택된 탭의 내용만 role="tabpanel" 요소에 보여 준다.',
  ],
  starter: `const TABS = [
  { id: "intro", label: "소개", content: "소개 내용입니다" },
  { id: "review", label: "리뷰", content: "리뷰 내용입니다" },
  { id: "qna", label: "문의", content: "문의 내용입니다" },
];

export default function App() {
  return (
    <div>
      <div>
        {TABS.map((tab) => (
          <button key={tab.id}>{tab.label}</button>
        ))}
      </div>
      <div>{TABS[0].content}</div>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const tab = (name: string) => screen.getByRole("tab", { name });
const selected = () =>
  screen.getAllByRole("tab").map((el) => el.getAttribute("aria-selected"));
const panels = () => screen.getAllByRole("tabpanel");

test("tablist 안에 탭 3개가 있다", () => {
  render(<App />);
  expect(screen.getByRole("tablist")).toBeTruthy();
  expect(screen.getAllByRole("tab").map((el) => el.textContent)).toEqual(["소개", "리뷰", "문의"]);
});

test("처음에는 첫 번째 탭이 선택되어 있다", () => {
  render(<App />);
  expect(selected()).toEqual(["true", "false", "false"]);
  expect(panels()).toHaveLength(1);
  expect(panels()[0].textContent).toBe("소개 내용입니다");
});

test("탭을 누르면 그 탭이 선택되고 내용이 바뀐다", () => {
  render(<App />);
  fireEvent.click(tab("리뷰"));
  expect(selected()).toEqual(["false", "true", "false"]);
  expect(panels()).toHaveLength(1);
  expect(panels()[0].textContent).toBe("리뷰 내용입니다");
});

test("다른 탭으로 옮겨 다닐 수 있다", () => {
  render(<App />);
  fireEvent.click(tab("문의"));
  fireEvent.click(tab("소개"));
  expect(selected()).toEqual(["true", "false", "false"]);
  expect(panels()[0].textContent).toBe("소개 내용입니다");
});
`,
  solution: `import { useRef, useState } from "react";

const TABS = [
  { id: "intro", label: "소개", content: "소개 내용입니다" },
  { id: "review", label: "리뷰", content: "리뷰 내용입니다" },
  { id: "qna", label: "문의", content: "문의 내용입니다" },
];

export default function App() {
  const [activeId, setActiveId] = useState(TABS[0].id);
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys move between tabs; only the selected tab is in the Tab order.
  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const index = TABS.findIndex((tab) => tab.id === activeId);
    const next = (index + step + TABS.length) % TABS.length;
    setActiveId(TABS[next].id);
    buttons.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" onKeyDown={onKeyDown}>
        {TABS.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            role="tab"
            id={"tab-" + tab.id}
            aria-controls={"panel-" + tab.id}
            aria-selected={tab.id === activeId}
            tabIndex={tab.id === activeId ? 0 : -1}
            onClick={() => setActiveId(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={"panel-" + active.id} aria-labelledby={"tab-" + active.id}>
        {active.content}
      </div>
    </div>
  );
}
`,
};
