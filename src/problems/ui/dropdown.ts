import type { Problem } from "../types";

export const dropdown: Problem = {
  id: "dropdown",
  title: "드롭다운 메뉴",
  category: "UI 컴포넌트",
  minutes: 15,
  summary: "버튼으로 여닫고, 항목을 고르거나 바깥을 누르면 닫히는 메뉴를 만든다.",
  requirements: [
    '"메뉴" 버튼을 누를 때마다 메뉴가 열리고 닫힌다. 버튼의 aria-expanded 가 상태와 일치한다.',
    '열리면 role="menu" 요소 안에 ITEMS 를 role="menuitem" 버튼으로 보여 준다.',
    '항목을 누르면 메뉴가 닫히고 data-testid="selected" 요소에 그 이름을 보여 준다. 처음에는 "선택 없음" 이다.',
    "메뉴 바깥을 누르면 닫힌다. 메뉴 안쪽을 누를 때는 닫히지 않는다.",
    "Esc 키를 누르면 닫힌다.",
  ],
  starter: `const ITEMS = ["프로필", "설정", "로그아웃"];

export default function App() {
  return (
    <div>
      <button>메뉴</button>
      <p data-testid="selected">선택 없음</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const trigger = () => screen.getByRole("button", { name: "메뉴" });
const menu = () => screen.queryByRole("menu");
const open = () => fireEvent.click(trigger());

function pressOutside() {
  fireEvent.pointerDown(document.body);
  fireEvent.mouseDown(document.body);
  fireEvent.mouseUp(document.body);
  fireEvent.click(document.body);
}

test("처음에는 닫혀 있다", () => {
  render(<App />);
  expect(menu()).toBeNull();
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(screen.getByTestId("selected").textContent).toBe("선택 없음");
});

test("버튼을 누르면 항목 3개가 보인다", () => {
  render(<App />);
  open();
  expect(menu()).toBeTruthy();
  expect(screen.getAllByRole("menuitem").map((el) => el.textContent)).toEqual(["프로필", "설정", "로그아웃"]);
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
});

test("버튼을 다시 누르면 닫힌다", () => {
  render(<App />);
  open();
  open();
  expect(menu()).toBeNull();
});

test("항목을 누르면 닫히고 선택한 이름을 보여 준다", () => {
  render(<App />);
  open();
  fireEvent.click(screen.getByRole("menuitem", { name: "설정" }));
  expect(menu()).toBeNull();
  expect(screen.getByTestId("selected").textContent).toBe("설정");
});

test("바깥을 누르면 닫힌다", () => {
  render(<App />);
  open();
  pressOutside();
  expect(menu()).toBeNull();
});

test("메뉴 안쪽을 누르면 닫히지 않는다", () => {
  render(<App />);
  open();
  fireEvent.pointerDown(menu()!);
  fireEvent.mouseDown(menu()!);
  expect(menu()).toBeTruthy();
});

test("Esc 키를 누르면 닫힌다", () => {
  render(<App />);
  open();
  fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
  expect(menu()).toBeNull();
});
`,
  solution: `import { useEffect, useRef, useState } from "react";

const ITEMS = ["프로필", "설정", "로그아웃"];

export default function App() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    // mousedown, not click: it fires before focus moves, and a drag that ends outside does not count.
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div>
      <div ref={wrapper} style={{ display: "inline-block", position: "relative" }}>
        <button
          ref={trigger}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          메뉴
        </button>
        {open && (
          <div role="menu" style={{ position: "absolute", border: "1px solid #ccc", background: "white" }}>
            {ITEMS.map((item) => (
              <button
                key={item}
                role="menuitem"
                style={{ display: "block", width: "100%" }}
                onClick={() => {
                  setSelected(item);
                  setOpen(false);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
      <p data-testid="selected">{selected ?? "선택 없음"}</p>
    </div>
  );
}
`,
};
