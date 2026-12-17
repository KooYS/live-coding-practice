import type { Problem } from "../types";

const quick = `import { useId, useState } from "react";

export function useDisclosure({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  // useId keeps ids unique when the hook is used more than once on a page.
  const id = useId();
  const buttonId = id + "-button";
  const panelId = id + "-panel";

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen((v) => !v),
    getButtonProps: (props: React.ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      // User props first, so the hook's wiring below cannot be overwritten by accident.
      ...props,
      type: "button" as const,
      id: buttonId,
      "aria-expanded": isOpen,
      "aria-controls": panelId,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        props.onClick?.(event);
        // preventDefault in the user's handler opts out of the default toggle.
        if (!event.defaultPrevented) setIsOpen((v) => !v);
      },
    }),
    getPanelProps: (props: React.HTMLAttributes<HTMLElement> = {}) => ({
      ...props,
      id: panelId,
      // Always rendered, only hidden: aria-controls must point at an element that exists.
      hidden: !isOpen,
    }),
  };
}

export default function App() {
  const shipping = useDisclosure();
  return (
    <div>
      <button {...shipping.getButtonProps()}>배송 안내</button>
      <div {...shipping.getPanelProps()}>배송은 2일 걸립니다</div>
    </div>
  );
}
`;

const practical = `import { useId, useState } from "react";

type Handler<E> = ((event: E) => void) | undefined;

// Same rule as Radix composeEventHandlers: the user's handler runs first and
// can cancel ours with preventDefault. Reusable for every getter in the kit.
function composeHandlers<E extends { defaultPrevented: boolean }>(user: Handler<E>, ours: (event: E) => void) {
  return (event: E) => {
    user?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}

type DisclosureOptions = {
  defaultOpen?: boolean;
  /** Fixed id prefix, e.g. to match server-rendered markup or an e2e selector. */
  id?: string;
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;
type PanelProps = React.HTMLAttributes<HTMLElement>;

// The return type is spelled out so the public API does not change by accident.
export type UseDisclosureReturn = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  getButtonProps: (props?: ButtonProps) => ButtonProps & { "aria-expanded": boolean; "aria-controls": string };
  getPanelProps: (props?: PanelProps) => PanelProps & { id: string; hidden: boolean };
};

export function useDisclosure({ defaultOpen = false, id }: DisclosureOptions = {}): UseDisclosureReturn {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const buttonId = baseId + "-button";
  const panelId = baseId + "-panel";
  const toggle = () => setIsOpen((v) => !v);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle,
    getButtonProps: (props = {}) => ({
      ...props,
      // A disclosure inside a form must not submit it; an explicit type still wins.
      type: props.type ?? "button",
      id: buttonId,
      "aria-expanded": isOpen,
      "aria-controls": panelId,
      onClick: composeHandlers(props.onClick, toggle),
    }),
    getPanelProps: (props = {}) => ({
      ...props,
      id: panelId,
      hidden: !isOpen,
    }),
  };
}

export default function App() {
  const shipping = useDisclosure();
  return (
    <div>
      <button {...shipping.getButtonProps()}>배송 안내</button>
      <div {...shipping.getPanelProps()}>배송은 2일 걸립니다</div>
    </div>
  );
}
`;

const scalable = `import { useId, useState } from "react";

type Handler<E> = ((event: E) => void) | undefined;

function composeHandlers<E extends { defaultPrevented: boolean }>(user: Handler<E>, ours: (event: E) => void) {
  return (event: E) => {
    user?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}

type DisclosureOptions = {
  /** Uncontrolled: the first value; the hook owns it after that. */
  defaultOpen?: boolean;
  /** Controlled: the parent owns the value (URL, store, "only one open" accordion). */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
};

// Radix-style API: open / defaultOpen / onOpenChange on the same hook.
export function useDisclosure({ defaultOpen = false, isOpen: controlled, onOpenChange }: DisclosureOptions = {}) {
  const [inner, setInner] = useState(defaultOpen);
  const isControlled = controlled !== undefined;
  const isOpen = isControlled ? controlled : inner;
  const id = useId();
  const buttonId = id + "-button";
  const panelId = id + "-panel";

  // Next value computed here, not in an updater: onOpenChange is a side effect.
  function setOpen(next: boolean) {
    if (next === isOpen) return;
    if (!isControlled) setInner(next);
    onOpenChange?.(next);
  }

  return {
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen),
    getButtonProps: (props: React.ButtonHTMLAttributes<HTMLButtonElement> = {}) => ({
      ...props,
      type: props.type ?? "button",
      id: buttonId,
      "aria-expanded": isOpen,
      "aria-controls": panelId,
      onClick: composeHandlers(props.onClick, () => setOpen(!isOpen)),
    }),
    getPanelProps: (props: React.HTMLAttributes<HTMLElement> = {}) => ({
      ...props,
      id: panelId,
      hidden: !isOpen,
    }),
  };
}

export default function App() {
  const shipping = useDisclosure();
  return (
    <div>
      <button {...shipping.getButtonProps()}>배송 안내</button>
      <div {...shipping.getPanelProps()}>배송은 2일 걸립니다</div>
    </div>
  );
}
`;

export const headlessHook: Problem = {
  id: "pattern-headless-hook",
  title: "헤드리스 훅 (prop getter)",
  category: "디자인 패턴",
  minutes: 25,
  summary: "열고 닫는 상태와 접근성 연결만 가진 useDisclosure 훅을 만들고, 마크업은 쓰는 쪽이 정하게 한다.",
  requirements: [
    "useDisclosure 를 이름 있는 export 로 내보낸다. 인자는 선택인 { defaultOpen?: boolean } 이고, defaultOpen 이 true 면 열린 채로 시작한다.",
    "반환값은 { isOpen, open, close, toggle, getButtonProps, getPanelProps } 다. open, close, toggle 은 인자 없이 불러 상태를 바꾼다.",
    'getButtonProps(props?) 는 넘긴 props 를 그대로 포함하고, 여기에 type="button", id, aria-expanded(열림 여부), aria-controls(패널의 id) 를 더한 객체를 돌려준다. 이 객체를 button 에 펼치면 누를 때마다 열림과 닫힘이 바뀐다.',
    "getButtonProps 에 onClick 을 넘기면 그 onClick 도 실행된다. 그 onClick 안에서 event.preventDefault() 를 부르면 열림 상태는 바뀌지 않는다.",
    "getPanelProps(props?) 는 넘긴 props 를 그대로 포함하고, id 와 hidden(닫혀 있으면 true) 을 더한 객체를 돌려준다. 패널은 닫혀 있어도 DOM 에 남아 있다.",
    "같은 화면에서 훅을 여러 번 써도 id 가 겹치지 않는다.",
    'App(default export) 은 useDisclosure 로 버튼 "배송 안내" 와 패널 "배송은 2일 걸립니다" 를 그린다.',
  ],
  reference: { label: "WAI-ARIA APG: Disclosure 패턴", url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" },
  starter: `import { useState } from "react";

export function useDisclosure({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const [isOpen] = useState(defaultOpen);

  return {
    isOpen,
    open: () => {},
    close: () => {},
    toggle: () => {},
    // TODO: add id, type, aria-expanded, aria-controls and a merged onClick.
    getButtonProps: (props: React.ButtonHTMLAttributes<HTMLButtonElement> = {}) => props,
    // TODO: add id and hidden.
    getPanelProps: (props: React.HTMLAttributes<HTMLElement> = {}) => props,
  };
}

export default function App() {
  const shipping = useDisclosure();
  return (
    <div>
      <button {...shipping.getButtonProps()}>배송 안내</button>
      <div {...shipping.getPanelProps()}>배송은 2일 걸립니다</div>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App, { useDisclosure } from "./App";

// Two consumers with different markup, built from the same hook.
function Plain({ onTriggerClick }: { onTriggerClick?: (event: React.MouseEvent<HTMLButtonElement>) => void }) {
  const d = useDisclosure();
  return (
    <div>
      <button {...d.getButtonProps({ onClick: onTriggerClick })}>배송 안내</button>
      <div {...d.getPanelProps()}>배송은 2일 걸립니다</div>
    </div>
  );
}

function Fancy() {
  const d = useDisclosure({ defaultOpen: true });
  return (
    <article>
      <h3>
        <button {...d.getButtonProps({ className: "link" })}>환불 규정</button>
      </h3>
      <section {...d.getPanelProps({ "aria-label": "환불 규정 내용" })}>7일 안에 환불됩니다</section>
      <p>{d.isOpen ? "열림" : "닫힘"}</p>
      <button onClick={d.close}>모두 닫기</button>
    </article>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const panelOf = (el: HTMLElement) => document.getElementById(el.getAttribute("aria-controls") || "");

test("버튼과 패널이 aria-controls 로 연결되고, 누르면 열리고 닫힌다", () => {
  render(<Plain />);
  const b = button("배송 안내");
  const panel = panelOf(b);
  expect(panel === null).toBe(false);
  expect(panel!.textContent).toBe("배송은 2일 걸립니다");
  expect(b.getAttribute("aria-expanded")).toBe("false");
  expect(panel!.hidden).toBe(true);
  fireEvent.click(b);
  expect(b.getAttribute("aria-expanded")).toBe("true");
  expect(panel!.hidden).toBe(false);
  fireEvent.click(b);
  expect(b.getAttribute("aria-expanded")).toBe("false");
  expect(panel!.hidden).toBe(true);
});

test("버튼은 type=button 이라 form 을 제출하지 않는다", () => {
  const submit = fn();
  render(
    <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <Plain />
    </form>
  );
  expect(button("배송 안내").getAttribute("type")).toBe("button");
  fireEvent.click(button("배송 안내"));
  expect(submit).toHaveBeenCalledTimes(0);
});

test("다른 마크업에서도 같은 훅이 동작하고 defaultOpen 과 넘긴 props 를 따른다", () => {
  render(<Fancy />);
  const b = button("환불 규정");
  expect(b.getAttribute("aria-expanded")).toBe("true");
  expect(b.className).toBe("link");
  const region = screen.getByRole("region", { name: "환불 규정 내용" });
  expect(panelOf(b) === region).toBe(true);
  fireEvent.click(b);
  expect(b.getAttribute("aria-expanded")).toBe("false");
  expect(screen.getByText("닫힘")).toBeTruthy();
  expect(screen.queryByRole("region")).toBeNull();
});

test("두 번 써도 id 가 겹치지 않고 서로 따로 움직인다", () => {
  render(
    <div>
      <Plain />
      <Fancy />
    </div>
  );
  const a = button("배송 안내");
  const b = button("환불 규정");
  expect(a.id === b.id).toBe(false);
  expect(a.getAttribute("aria-controls") === b.getAttribute("aria-controls")).toBe(false);
  fireEvent.click(a);
  expect(a.getAttribute("aria-expanded")).toBe("true");
  expect(b.getAttribute("aria-expanded")).toBe("true");
  expect(panelOf(a)!.textContent).toBe("배송은 2일 걸립니다");
  expect(panelOf(b)!.textContent).toBe("7일 안에 환불됩니다");
});

test("getButtonProps 로 넘긴 onClick 도 실행되고 토글도 된다", () => {
  const onTriggerClick = fn();
  render(<Plain onTriggerClick={onTriggerClick} />);
  fireEvent.click(button("배송 안내"));
  expect(onTriggerClick).toHaveBeenCalledTimes(1);
  expect(button("배송 안내").getAttribute("aria-expanded")).toBe("true");
});

test("넘긴 onClick 에서 preventDefault 하면 열리지 않는다", () => {
  render(<Plain onTriggerClick={(event) => event.preventDefault()} />);
  fireEvent.click(button("배송 안내"));
  expect(button("배송 안내").getAttribute("aria-expanded")).toBe("false");
});

test("close 로 밖에서 닫을 수 있다", () => {
  render(<Fancy />);
  fireEvent.click(button("모두 닫기"));
  expect(button("환불 규정").getAttribute("aria-expanded")).toBe("false");
  expect(screen.getByText("닫힘")).toBeTruthy();
});

test("App 은 같은 훅으로 배송 안내를 그린다", () => {
  render(<App />);
  const b = button("배송 안내");
  expect(panelOf(b)!.hidden).toBe(true);
  fireEvent.click(b);
  expect(panelOf(b)!.hidden).toBe(false);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 훅 하나와 두 getter 를 정확히 만들어야 할 때. 핸들러 합치기는 인라인으로 끝낸다.",
      points: [
        "상태는 isOpen 하나다. aria-expanded 와 hidden 은 둘 다 그 값에서 계산해서 서로 어긋날 수 없다.",
        "getter 안에서 사용자 props 를 먼저 펼치고 훅의 id, aria-*, onClick 을 뒤에 둔다. 순서를 반대로 하면 사용자가 넘긴 값이 연결을 깨뜨린다.",
        "onClick 은 덮어쓰지 않고 합친다. 사용자 핸들러를 먼저 부르고, event.defaultPrevented 면 토글을 건너뛴다.",
        "id 는 useId 로 만든다. 같은 훅을 두 번 써도 aria-controls 가 다른 패널을 가리키지 않는다.",
        "패널은 조건부 렌더링 대신 hidden 으로 숨긴다. aria-controls 가 가리키는 요소가 항상 존재한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "디자인 시스템이나 여러 팀이 쓰는 훅일 때. 핸들러 합치기 규칙과 반환 타입을 명시한다.",
      points: [
        "composeHandlers 를 따로 뺀다. getter 가 늘어나도(onKeyDown, onFocus 등) 같은 규칙으로 합친다. Radix 의 composeEventHandlers 와 같은 규칙이다.",
        "type 은 사용자가 넘기면 그 값을 쓴다. 정말 submit 버튼으로 쓰려는 경우를 막지 않는다.",
        "id 옵션을 받는다. 서버 렌더링 결과나 e2e 선택자와 맞춰야 할 때 고정 id 를 줄 수 있다. downshift 도 id 옵션을 받는다.",
        "반환 타입 UseDisclosureReturn 을 적어 둔다. 내부를 바꾸다 공개 API 가 바뀌면 타입 에러로 먼저 드러난다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "부모가 열림 상태를 가져야 할 때. 하나만 열리는 아코디언, URL 에 열림 상태 저장 등.",
      points: [
        "isOpen 을 넘기면 제어, 안 넘기면 defaultOpen 으로 시작하는 비제어로 동작한다. Radix Collapsible 의 open / defaultOpen / onOpenChange 와 같은 모양이다.",
        "onOpenChange 는 상태 업데이터 밖에서 부른다. 업데이터는 순수해야 하고 StrictMode 에서 두 번 불릴 수 있다.",
        "지금 과한 이유: 화면 하나에서 혼자 열고 닫는 패널이라 제어 모드를 쓰는 곳이 없다. 분기만 늘어난다.",
        "+ 로 바뀌는 조건: 여러 패널 중 하나만 열려야 하거나, 열림 상태를 URL 이나 store 와 맞춰야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "헤드리스 훅, compound component, render props, HOC 는 어떻게 다른가요?",
      answer:
        "넷 다 로직을 재사용하면서 마크업은 쓰는 쪽에 맡기려는 방법이다. HOC 는 컴포넌트를 감싸 props 를 주입한다. 여러 개를 겹치면 props 이름이 부딪히고 값이 어디서 왔는지 알기 어렵다. render props 는 함수를 받아 그 결과를 그린다. 출처는 명확하지만 여러 개를 겹치면 중첩이 깊어진다. 훅이 나온 뒤(React 16.8) 로직 공유는 대부분 커스텀 훅으로 옮겨 갔다. 헤드리스 훅은 상태와 prop getter 만 주고 마크업은 완전히 쓰는 쪽이 정한다. 자유도가 가장 높은 대신, getter 를 빠뜨리면 접근성이 깨진다. compound component(<Tabs><Tabs.List/>...</Tabs>)는 context 로 상태를 나눠 가진다. 쓰는 쪽은 조각을 배치만 하면 되고 연결은 컴포넌트가 책임진다. 대신 구조가 어느 정도 정해진다.",
    },
    {
      question: "그냥 { id, 'aria-expanded', onClick } 객체를 돌려주지 않고 getter 함수로 만든 이유는?",
      answer:
        "사용자 props 와 합쳐야 하기 때문이다. 객체를 주면 쓰는 쪽이 <button {...buttonProps} onClick={mine}> 처럼 쓰는 순간 훅의 onClick 이 사라진다. getter 는 사용자 props 를 인자로 받아 핸들러는 둘 다 실행되게 합치고, id 나 aria 처럼 깨지면 안 되는 값은 훅 쪽이 이기게 한다. downshift 가 이 방식을 널리 알렸다(getToggleButtonProps, getMenuProps, getItemProps). React Aria 는 훅이 props 객체를 주고 mergeProps 유틸로 합치는 방식이라, 합치는 책임이 쓰는 쪽으로 간다.",
    },
    {
      question: "사용자 onClick 과 훅의 onClick 은 어떤 순서로, 어떤 규칙으로 합치나요?",
      answer:
        "사용자 것을 먼저 부르고, 사용자가 event.preventDefault() 를 했으면 훅의 기본 동작을 건너뛴다. Radix 의 composeEventHandlers 가 이 규칙이다(checkForDefaultPrevented 기본값 true). 이렇게 하면 '확인 다이얼로그를 띄우고 그때는 열지 마라' 같은 요구를 훅을 고치지 않고 처리한다. downshift 는 preventDefault 대신 event.preventDownshiftDefault 라는 별도 플래그를 쓴다. 브라우저 기본 동작까지 막지 않고 라이브러리 동작만 끄려는 것이다.",
    },
    {
      question: "Radix, Headless UI, TanStack Table 은 '헤드리스'를 각각 어떻게 구현하나요?",
      answer:
        "Radix Primitives 는 스타일 없는 compound component 다(Collapsible.Root, Trigger, Content). asChild 를 쓰면 자기 요소 대신 자식 요소에 props 와 핸들러, ref 를 합쳐 넘긴다. Headless UI(Tailwind Labs)도 compound component 이고, as 로 요소를 바꾸고 children 함수로 open 같은 상태를 넘긴다. TanStack Table v8 은 컴포넌트가 아니라 table 인스턴스를 주는 훅이다. 행 모델과 정렬, 필터 상태를 계산해 주고 table, tr, td 마크업은 전부 쓰는 쪽이 그린다. v7 에 있던 getTableProps 같은 prop getter 는 v8 에서 없어졌다.",
    },
    {
      question: "헤드리스로 만들지 말아야 할 때는 언제인가요?",
      answer:
        "디자인이 하나로 고정되어 있고 쓰는 곳도 한두 군데면 그냥 완성된 컴포넌트가 낫다. 헤드리스는 API 면적이 넓고, 쓰는 쪽이 getter 를 빠뜨리거나 엉뚱한 요소에 펼치면 접근성이 깨진다. 팀 안에서 일관된 디자인이 중요하면 헤드리스 훅이나 Radix 위에 스타일을 입힌 컴포넌트를 한 겹 두고, 화면 개발자는 그 완성 컴포넌트만 쓰게 하는 편이 흔하다. shadcn/ui 가 Radix 위에 이렇게 얹은 구조다.",
    },
  ],
};
