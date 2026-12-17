import type { Problem } from "../types";

const quick = `import { useEffect, useRef, useState } from "react";

const ITEMS = ["프로필", "설정", "로그아웃"];

export default function App() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  // Document listeners only while open, removed in cleanup.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      // The wrapper holds both the button and the menu, so one contains() covers "inside".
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
`;

const practical = `import { useEffect, useId, useRef, useState } from "react";

const ITEMS = ["프로필", "설정", "로그아웃"];

export default function App() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  // Which item gets focus once the menu is in the DOM; set by whatever opened it.
  const focusOnOpen = useRef<"first" | "last">("first");
  const id = useId();

  const menuItems = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  function openMenu(focus: "first" | "last") {
    focusOnOpen.current = focus;
    setOpen(true);
  }

  function close() {
    setOpen(false);
    // WAI-ARIA menu button: closing from inside sends focus back to the button.
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    (focusOnOpen.current === "last" ? items[items.length - 1] : items[0])?.focus();

    // pointerdown covers mouse, touch and pen. iOS Safari may skip mouse events on taps
    // over non-clickable elements, which would leave the menu open.
    const onPointerDown = (event: PointerEvent) => {
      // Outside press: close but leave focus where the user pressed.
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onTriggerKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(event.key === "ArrowDown" ? "first" : "last");
    }
  }

  function onItemKeyDown(event: React.KeyboardEvent) {
    const items = menuItems();
    const index = items.indexOf(event.currentTarget as HTMLElement);
    const last = items.length - 1;
    let next: number;
    if (event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Tab") {
      // Focus the button first, so the browser's own Tab moves on from there.
      close();
      return;
    } else return;
    event.preventDefault();
    items[next]?.focus();
  }

  return (
    <div>
      <div ref={wrapper} style={{ display: "inline-block", position: "relative" }}>
        <button
          ref={trigger}
          type="button"
          id={id + "-button"}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? id + "-menu" : undefined}
          onClick={() => (open ? close() : openMenu("first"))}
          onKeyDown={onTriggerKeyDown}
        >
          메뉴
        </button>
        {open && (
          <div
            ref={menu}
            id={id + "-menu"}
            role="menu"
            aria-labelledby={id + "-button"}
            style={{ position: "absolute", border: "1px solid #ccc", background: "white", zIndex: 1 }}
          >
            {ITEMS.map((item) => (
              <button
                key={item}
                type="button"
                role="menuitem"
                // Items are reached with arrows, not Tab: the menu is one stop in the Tab order.
                tabIndex={-1}
                style={{ display: "block", width: "100%" }}
                onKeyDown={onItemKeyDown}
                onClick={() => {
                  setSelected(item);
                  close();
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
`;

const scalable = `import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

const ITEMS = ["프로필", "설정", "로그아웃"];

// Headless menu button: state, focus, outside press and keyboard live here,
// prop getters hand the wiring to whatever markup the caller draws.
function useMenuButton() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef<"first" | "last">("first");
  const id = useId();

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const list = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    (focusOnOpen.current === "last" ? list[list.length - 1] : list[0])?.focus();

    // Checks the trigger and the menu, not a shared wrapper, so the menu can be portalled.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onItemKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    const list = items();
    const index = list.indexOf(event.currentTarget);
    const last = list.length - 1;
    let next: number;
    if (event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Tab") {
      close();
      return;
    } else return;
    event.preventDefault();
    list[next]?.focus();
  }

  return {
    open,
    getTriggerProps: () => ({
      ref: triggerRef,
      type: "button" as const,
      id: id + "-button",
      "aria-haspopup": "menu" as const,
      "aria-expanded": open,
      "aria-controls": open ? id + "-menu" : undefined,
      onClick: () => {
        if (open) {
          close();
          return;
        }
        focusOnOpen.current = "first";
        setOpen(true);
      },
      onKeyDown: (event: ReactKeyboardEvent) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        focusOnOpen.current = event.key === "ArrowDown" ? "first" : "last";
        setOpen(true);
      },
    }),
    getMenuProps: () => ({
      ref: menuRef,
      id: id + "-menu",
      role: "menu",
      "aria-labelledby": id + "-button",
    }),
    getItemProps: (onSelect: () => void) => ({
      type: "button" as const,
      role: "menuitem",
      tabIndex: -1,
      onKeyDown: onItemKeyDown,
      onClick: () => {
        onSelect();
        close();
      },
    }),
  };
}

export default function App() {
  const [selected, setSelected] = useState<string | null>(null);
  const menu = useMenuButton();

  return (
    <div>
      <div style={{ display: "inline-block", position: "relative" }}>
        <button {...menu.getTriggerProps()}>메뉴</button>
        {menu.open && (
          <div {...menu.getMenuProps()} style={{ position: "absolute", border: "1px solid #ccc", background: "white" }}>
            {ITEMS.map((item) => (
              <button key={item} {...menu.getItemProps(() => setSelected(item))} style={{ display: "block", width: "100%" }}>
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
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 여닫기, 항목 선택, 바깥 클릭, Esc 를 모두 통과시켜야 할 때.",
      points: [
        "바깥 클릭과 Esc 는 document 리스너로 받고, 열려 있을 때만 걸었다가 cleanup 에서 뗀다.",
        "버튼과 메뉴를 감싼 wrapper 하나에 contains() 를 쓴다. 버튼을 눌러 닫는 클릭이 '바깥 클릭'으로 잡혀 닫혔다가 다시 열리는 일이 없다.",
        "click 이 아니라 mousedown 으로 바깥을 판단한다. 메뉴 안에서 누르고 밖에서 떼는 드래그를 바깥 클릭으로 치지 않는다.",
        "Esc 로 닫으면 포커스를 메뉴 버튼으로 돌려준다. 메뉴 안에 있던 포커스가 body 로 빠지지 않는다.",
        "빠진 것: 화살표 키 이동과 열릴 때 첫 항목 포커스. 'WAI-ARIA 메뉴 버튼 패턴의 키보드 동작이 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 헤더의 계정 메뉴처럼 키보드와 터치로도 쓰일 때, 또는 role=\"menu\" 를 쓴 이유를 물을 때.",
      points: [
        "WAI-ARIA 메뉴 버튼 패턴을 따른다. 열리면 첫 항목에 포커스가 가고, 위아래 화살표로 돌며, Home/End 로 양 끝에 간다. 버튼에서 ↓ 는 첫 항목, ↑ 는 마지막 항목으로 연다.",
        "항목은 tabIndex -1 이라 Tab 순서에 없다. 메뉴 안에서 Tab 을 누르면 메뉴를 닫고 버튼으로 포커스를 옮겨, 브라우저 Tab 이 그 다음 요소로 이어지게 한다.",
        "항목을 고르거나 Esc 를 누르면 포커스를 버튼으로 돌려준다. 바깥을 눌러 닫을 때는 돌려주지 않는다. 사용자가 누른 곳으로 포커스가 가야 하기 때문이다.",
        "바깥 판단을 pointerdown 으로 한다. 마우스, 터치, 펜을 모두 받고, iOS Safari 에서 일반 요소를 탭할 때 mousedown 이 오지 않는 경우를 피한다.",
        "열린 메뉴 요소는 커밋 뒤에야 생기므로 첫 항목 포커스는 effect 에서 한다. 어느 항목에 줄지는 연 이벤트가 ref 에 적어 둔다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "같은 메뉴 동작이 계정 메뉴, 행 더보기 메뉴, 툴바 등 여러 곳에 필요하고 모양은 제각각일 때.",
      points: [
        "useMenuButton 훅이 열림 상태, 포커스 이동, 바깥 클릭, 키보드를 맡고 getTriggerProps, getMenuProps, getItemProps 로 연결을 넘긴다.",
        "바깥 판단을 공통 wrapper 가 아니라 버튼과 메뉴 두 요소로 한다. 메뉴를 포털로 body 에 옮겨도 메뉴 안 클릭이 바깥으로 잡히지 않는다.",
        "항목 선택 후 닫기와 포커스 복귀를 getItemProps 가 처리하므로, 쓰는 쪽은 onSelect 에 할 일만 넘긴다.",
        "지금 과한 이유: 메뉴가 하나뿐이고 항목도 셋이라 prop getter 가 코드를 읽는 단계만 늘린다.",
        "+ 로 바뀌는 조건: 메뉴가 여러 곳에 생길 때. 화면 끝에서 위로 뒤집기, 하위 메뉴, 글자로 항목 찾기(typeahead)까지 필요하면 Radix DropdownMenu, React Aria 의 useMenu 와 Floating UI 같은 라이브러리가 맞다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "바깥 클릭을 click 이 아니라 mousedown(pointerdown)으로 판단한 이유는?",
      answer:
        "click 은 누른 곳과 뗀 곳이 같아야 생기고, 버블링이 끝난 뒤에야 document 에 닿는다. 그래서 메뉴 안에서 글자를 드래그하다 밖에서 떼면 click 의 target 이 바깥이 되어 메뉴가 닫힌다. mousedown 은 누르는 순간 한 번 판단해서 이런 경우가 없고, 포커스가 옮겨지기 전에 실행된다. 그중 pointerdown 은 터치와 펜까지 같은 코드로 받는다.",
    },
    {
      question: "메뉴 안쪽 클릭을 막으려고 stopPropagation 을 쓰면 안 되나요?",
      answer:
        "메뉴 div 에서 stopPropagation 을 하면 그 클릭이 document 에 닿지 않아 바깥 판단은 쉬워진다. 하지만 같은 페이지의 다른 드롭다운, 분석 도구, 모달처럼 document 에서 클릭을 보는 모든 코드가 메뉴 안 클릭을 못 보게 된다. contains() 로 판단하면 다른 코드에 영향을 주지 않는다.",
    },
    {
      question: "사이트 상단 내비게이션 링크 묶음에도 role=\"menu\" 를 쓰면 되나요?",
      answer:
        "쓰지 않는 게 맞다. role=\"menu\" 는 데스크톱 앱의 메뉴처럼 '동작'을 고르는 위젯이고, 스크린리더가 메뉴 모드로 바뀌어 화살표 키 조작을 기대하게 된다. 페이지 이동 링크 묶음은 버튼(aria-expanded)과 그 아래 일반 링크 목록인 disclosure 패턴이 맞다. 이 문제처럼 프로필, 설정, 로그아웃 같은 동작을 고르는 계정 메뉴는 menu 가 맞다.",
    },
    {
      question: "메뉴를 포털로 body 에 그리면 바깥 클릭 판정은 어떻게 되나요?",
      answer:
        "DOM 에서 메뉴가 wrapper 밖으로 나가므로 wrapper.contains(target) 가 메뉴 안 클릭도 false 로 본다. 그래서 버튼과 메뉴 요소를 각각 검사해야 한다. React 합성 이벤트는 포털을 지나 React 트리의 부모로 버블링되지만, document.addEventListener 로 건 네이티브 리스너는 실제 DOM 을 따라간다는 차이가 원인이다.",
    },
    {
      question: "메뉴가 화면 오른쪽 끝이나 아래쪽에서 잘리면?",
      answer:
        "position: absolute 만으로는 화면 경계를 모른다. 열릴 때 버튼과 메뉴의 getBoundingClientRect 를 재서 넘치면 위로 열거나 오른쪽 정렬로 바꾸고, 스크롤과 리사이즈 때 다시 계산해야 한다. 이 계산은 생각보다 경우가 많아서 Floating UI 의 flip, shift 를 쓰는 게 일반적이다. 부모의 overflow: hidden 에 잘린다면 포털로 body 에 그린다.",
    },
  ],
};
