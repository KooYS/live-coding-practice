import type { Problem } from "./types";

const quick = `import { useEffect, useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);

  // Listen on document only while open, so Esc works wherever focus is.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div>
      <button onClick={() => setOpen(true)}>열기</button>
      {open && (
        <div
          data-testid="backdrop"
          // Clicks inside the dialog bubble up here too; only a click on the backdrop itself closes.
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          style={{ position: "fixed", inset: 0, background: "rgba(0, 0, 0, 0.4)", display: "grid", placeItems: "center" }}
        >
          <div role="dialog" aria-modal="true" aria-label="모달" style={{ background: "white", padding: 24 }}>
            <p>모달 내용</p>
            <button autoFocus onClick={() => setOpen(false)}>
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
`;

const practical = `import { useCallback, useEffect, useId, useRef, useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  // Whether the last press started inside the dialog; see the backdrop handlers.
  const pressedInside = useRef(false);
  const titleId = useId();

  // Stable, so the Esc effect below does not resubscribe on every render.
  const close = useCallback(() => {
    setOpen(false);
    // Send keyboard users back to where they were, for all three ways of closing.
    opener.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    // Stop the page behind from scrolling, and restore whatever was there before.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, close]);

  return (
    <div>
      <button ref={opener} onClick={() => setOpen(true)}>
        열기
      </button>
      {open && (
        <div
          data-testid="backdrop"
          // Selecting text inside and releasing over the backdrop fires a click whose target
          // is the backdrop. Remember where the press started and ignore those clicks.
          onMouseDown={(event) => {
            pressedInside.current = event.target !== event.currentTarget;
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget && !pressedInside.current) close();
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
            aria-labelledby={titleId}
            style={{ background: "white", padding: 24, borderRadius: 8 }}
          >
            <h2 id={titleId}>알림</h2>
            <p>모달 내용</p>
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
`;

const scalable = `import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = { title: string; onClose: () => void; children: ReactNode };

// Reusable: the caller decides when it is mounted and what is inside. Everything a modal
// owes the rest of the page (focus, scroll, Esc, stacking) is handled here once.
function Modal({ title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const pressedInside = useRef(false);
  const titleId = useId();

  // Runs once per open: remember who had focus, move focus in, lock scroll, undo on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? dialogRef.current)?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      // Works for any opener, not just one button the modal knows about.
      previous?.focus();
    };
  }, []);

  // Separate from the effect above: a new onClose from the parent only resubscribes the
  // listener, it does not move focus again.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      // Focus trap: aria-modal promises the page behind is inert, so Tab must not leave.
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Portal to body: no parent overflow: hidden or z-index stacking context can clip it.
  return createPortal(
    <div
      data-testid="backdrop"
      onMouseDown={(event) => {
        pressedInside.current = event.target !== event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !pressedInside.current) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.4)",
        display: "grid",
        placeItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ background: "white", padding: 24, borderRadius: 8 }}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
        <button onClick={onClose}>닫기</button>
      </div>
    </div>,
    document.body
  );
}

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setOpen(true)}>열기</button>
      {/* Unmounting on close runs the Modal's cleanup: focus returns, scroll unlocks. */}
      {open && (
        <Modal title="알림" onClose={() => setOpen(false)}>
          <p>모달 내용</p>
        </Modal>
      )}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 여는 방법 하나, 닫는 방법 세 가지를 모두 통과시켜야 할 때.",
      points: [
        "Esc 는 document 에 keydown 리스너를 건다. 모달 요소에 onKeyDown 을 달면 포커스가 모달 밖에 있을 때 동작하지 않는다.",
        "리스너는 열려 있을 때만 걸고 cleanup 에서 뗀다. 닫힌 뒤나 언마운트 뒤에 리스너가 남으면 누수다.",
        "배경 클릭은 event.target === event.currentTarget 으로 판단한다. 안쪽 클릭도 버블링되어 배경 핸들러까지 오기 때문이다.",
        "열리면 닫기 버튼에 autoFocus 를 준다. 키보드 사용자가 열자마자 Esc 나 Enter 로 닫을 수 있다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '키보드 사용자는 어떻게 되나요?'를 물을 때.",
      points: [
        "닫히면 포커스를 열기 버튼으로 돌려준다. 그렇지 않으면 포커스가 body 로 가서 키보드 사용자가 처음부터 다시 Tab 을 눌러야 한다.",
        "close 를 useCallback 으로 고정해 effect 의존성에 넣는다. 의존성을 빼서 lint 를 끄지 않고도 리스너가 매 렌더마다 다시 걸리지 않는다.",
        "열려 있는 동안 body 스크롤을 막고, 닫을 때 원래 값으로 돌려놓는다.",
        "안쪽에서 누르고 배경에서 뗀 클릭(글자 선택하다 밖으로 끌기)은 무시한다. 이 클릭의 target 은 배경이라 target 비교만으로는 모달이 닫힌다.",
        "aria-labelledby 로 제목을 이름으로 연결한다. 스크린리더가 '알림, 대화상자'처럼 무엇이 열렸는지 읽는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "모달이 여러 화면에서 쓰이거나, 부모에 overflow: hidden·z-index 가 걸린 레이아웃 안에서 열어야 할 때.",
      points: [
        "Modal 컴포넌트로 분리하고 createPortal 로 body 에 그린다. 부모의 overflow 나 stacking context 에 잘리지 않는다.",
        "열릴 때 document.activeElement 를 기억했다가 닫힐 때 돌려준다. 어떤 버튼이 열었는지 Modal 이 몰라도 된다.",
        "Tab 과 Shift+Tab 을 모달 안에서 돌게 하는 포커스 트랩을 둔다. aria-modal=\"true\" 는 뒤쪽이 비활성이라는 약속이라 포커스가 밖으로 나가면 안 된다.",
        "지금 과한 이유: 모달 하나에 버튼 하나라 트랩이 돌 요소가 없고, 포털과 분리된 effect 는 15분 안에 설명할 거리만 늘린다.",
        "+ 로 바뀌는 조건: 모달 안에 입력·버튼이 여럿이거나, 두 군데 이상에서 모달을 쓰거나, 레이아웃이 모달을 잘라 먹을 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "Esc 리스너를 모달 div 의 onKeyDown 이 아니라 document 에 건 이유는?",
      answer:
        "onKeyDown 은 포커스가 그 요소 안에 있을 때만 받는다. 사용자가 배경을 클릭했거나 포커스가 body 에 있으면 Esc 가 동작하지 않는다. document 에 걸면 포커스 위치와 관계없이 받는다. 대신 직접 붙였으니 cleanup 에서 꼭 떼야 하고, 모달이 겹쳐 열리면 Esc 한 번에 모두 닫히므로 그때는 가장 위 모달만 처리하도록 스택을 둔다.",
    },
    {
      question: "배경 클릭을 판단할 때 stopPropagation 을 쓰면 안 되나요?",
      answer:
        "안쪽 div 에 onClick={e => e.stopPropagation()} 을 달아도 동작은 한다. 하지만 모달 안에서 일어나는 클릭이 document 까지 올라가지 않아서, document 에서 바깥 클릭을 감지하는 드롭다운이나 분석 도구가 모달 안에서 깨진다. target === currentTarget 비교는 다른 코드에 영향을 주지 않는다.",
    },
    {
      question: "네이티브 <dialog> 요소를 쓰면 어떤가요?",
      answer:
        "showModal() 을 쓰면 브라우저가 Esc 닫기, 포커스 트랩, 뒤쪽 비활성(inert), 최상위 레이어 표시를 해 준다. 직접 짤 코드가 크게 준다. 다만 열고 닫기를 ref 로 명령형 호출해야 해서 React state 와 맞추는 코드가 필요하고, 배경 클릭 닫기는 여전히 직접 처리한다. 이 문제처럼 open 이 state 로 주어지고 배경이 data-testid 요소여야 하면 div 로 짜는 편이 요구사항에 맞는다. 새 프로젝트라면 <dialog> 를 먼저 검토한다.",
    },
    {
      question: "포커스 트랩이 왜 필요하고, 언제 생략해도 되나요?",
      answer:
        "aria-modal=\"true\" 는 '뒤쪽은 지금 쓸 수 없다'고 보조기술에 알린다. 그런데 Tab 으로 뒤쪽 버튼에 갈 수 있으면 보이지 않는 곳을 조작하게 된다. 모달 안에 포커스 가능한 요소가 하나뿐이고 Esc 로 닫힌다면 영향이 작아서 15분 답안에서는 생략할 수 있다. 입력 폼이 들어가면 필요하다. 실무에서는 직접 짜기보다 <dialog> 나 Radix, React Aria 같은 검증된 구현을 쓴다.",
    },
    {
      question: "모달을 열 때 Portal 은 언제 꼭 필요한가요?",
      answer:
        "position: fixed 는 보통 화면 기준이지만, 조상에 transform, filter, overflow: hidden, 낮은 z-index 의 stacking context 가 있으면 모달이 잘리거나 다른 요소 아래로 깔린다. Portal 로 body 에 그리면 DOM 위치만 바뀌고, React 트리는 그대로라 Context 와 이벤트 버블링은 부모 컴포넌트를 따라간다. 모달을 최상위 App 에서만 연다면 없어도 되지만, 카드나 표 안에서 연다면 필요하다.",
    },
  ],
};
