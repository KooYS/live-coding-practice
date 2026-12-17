import type { Problem } from "./types";

export const modal: Problem = {
  id: "modal",
  title: "모달",
  category: "UI 컴포넌트",
  minutes: 15,
  summary: "버튼으로 열고 세 가지 방법으로 닫을 수 있는 모달을 만든다.",
  requirements: [
    '처음에는 모달이 없다. "열기" 버튼을 누르면 role="dialog" 요소가 나타난다.',
    '모달은 aria-modal="true" 이고, 안에 "닫기" 버튼이 있다.',
    '"닫기" 버튼을 누르면 닫힌다.',
    "Esc 키를 누르면 포커스 위치와 관계없이 닫힌다.",
    '모달 뒤 배경(data-testid="backdrop")을 누르면 닫힌다.',
    "모달 안쪽을 누를 때는 닫히지 않는다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <button>열기</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const dialog = () => screen.queryByRole("dialog");
const open = () => fireEvent.click(screen.getByRole("button", { name: "열기" }));

test("처음에는 모달이 없다", () => {
  render(<App />);
  expect(dialog()).toBeNull();
});

test("열기 버튼을 누르면 모달이 나타난다", () => {
  render(<App />);
  open();
  expect(dialog()).toBeTruthy();
  expect(dialog()!.getAttribute("aria-modal")).toBe("true");
});

test("닫기 버튼으로 닫는다", () => {
  render(<App />);
  open();
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  expect(dialog()).toBeNull();
});

test("Esc 키로 닫는다", () => {
  render(<App />);
  open();
  fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
  expect(dialog()).toBeNull();
});

test("배경을 누르면 닫는다", () => {
  render(<App />);
  open();
  fireEvent.click(screen.getByTestId("backdrop"));
  expect(dialog()).toBeNull();
});

test("모달 안쪽을 누르면 닫히지 않는다", () => {
  render(<App />);
  open();
  fireEvent.click(dialog()!);
  expect(dialog()).toBeTruthy();
});

test("닫은 뒤 다시 열 수 있다", () => {
  render(<App />);
  open();
  fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
  open();
  expect(dialog()).toBeTruthy();
});
`,
  solution: `import { useEffect, useRef, useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    // Send keyboard users back to where they were.
    opener.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div>
      <button ref={opener} onClick={() => setOpen(true)}>
        열기
      </button>
      {open && (
        <div
          data-testid="backdrop"
          // Only a click on the backdrop itself closes; clicks inside bubble up with another target.
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.4)",
            display: "grid",
            placeItems: "center",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            style={{ background: "white", padding: 24, borderRadius: 8 }}
          >
            <p id="modal-title">모달 내용</p>
            {/* Move focus into the dialog when it opens. */}
            <button autoFocus onClick={close}>
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
`,
};
