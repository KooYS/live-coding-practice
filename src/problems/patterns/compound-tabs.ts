import type { Problem } from "../types";

const quick = `import { createContext, useContext, useId, useState } from "react";
import type { ReactNode } from "react";

type TabsContextValue = {
  selected: string;
  select: (value: string) => void;
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(component: string) {
  const context = useContext(TabsContext);
  // Fail loudly at the misuse instead of rendering a tab that silently does nothing.
  if (!context) throw new Error(component + " 은(는) <Tabs> 안에서만 쓸 수 있다.");
  return context;
}

// Tab and panel find each other by value, so the ids are derived, never passed in.
const tabId = (baseId: string, value: string) => baseId + "-tab-" + value;
const panelId = (baseId: string, value: string) => baseId + "-panel-" + value;

type TabsProps = {
  defaultValue: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

export function Tabs({ defaultValue, onValueChange, children }: TabsProps) {
  const [selected, setSelected] = useState(defaultValue);
  // useId keeps ids unique when two Tabs are on one page.
  const baseId = useId();

  function select(value: string) {
    setSelected(value);
    onValueChange?.(value);
  }

  // Tabs renders no markup of its own: layout is the caller's job.
  return <TabsContext value={{ selected, select, baseId }}>{children}</TabsContext>;
}

export function TabList({ children, ...rest }: { children: ReactNode; "aria-label"?: string }) {
  return (
    <div role="tablist" {...rest}>
      {children}
    </div>
  );
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { selected, select, baseId } = useTabsContext("Tab");
  return (
    <button
      type="button"
      role="tab"
      id={tabId(baseId, value)}
      aria-controls={panelId(baseId, value)}
      aria-selected={value === selected}
      onClick={() => select(value)}
    >
      {children}
    </button>
  );
}

export function TabPanel({ value, children }: { value: string; children: ReactNode }) {
  const { selected, baseId } = useTabsContext("TabPanel");
  if (value !== selected) return null;
  return (
    <div role="tabpanel" id={panelId(baseId, value)} aria-labelledby={tabId(baseId, value)}>
      {children}
    </div>
  );
}

export default function App() {
  return (
    <Tabs defaultValue="intro">
      <h2>상품 정보</h2>
      <TabList aria-label="상품 정보">
        <Tab value="intro">소개</Tab>
        <Tab value="review">
          리뷰 <small>(12)</small>
        </Tab>
        <Tab value="qna">문의</Tab>
      </TabList>
      <TabPanel value="intro">가볍고 오래 가는 노트북입니다.</TabPanel>
      <TabPanel value="review">리뷰 12개</TabPanel>
      <TabPanel value="qna">문의가 없습니다.</TabPanel>
    </Tabs>
  );
}
`;

const practical = `import { createContext, useContext, useId, useState } from "react";
import type { ReactNode } from "react";

type TabsContextValue = {
  selected: string;
  select: (value: string) => void;
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(component: string) {
  const context = useContext(TabsContext);
  if (!context) throw new Error(component + " 은(는) <Tabs> 안에서만 쓸 수 있다.");
  return context;
}

const tabId = (baseId: string, value: string) => baseId + "-tab-" + value;
const panelId = (baseId: string, value: string) => baseId + "-panel-" + value;

// WAI-ARIA tabs: arrows move and select, Home/End jump to the ends.
// Reads the tabs rendered in this tablist, so any markup between them keeps the order right.
function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
  const list = event.currentTarget.closest('[role="tablist"]');
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const index = tabs.indexOf(event.currentTarget);
  const last = tabs.length - 1;
  let next: number;
  if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
  else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  else return;
  event.preventDefault();
  tabs[next].focus();
  // Reuses Tab's own click handler, so selection logic stays in one place.
  tabs[next].click();
}

type TabsProps = {
  defaultValue: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

export function Tabs({ defaultValue, onValueChange, children }: TabsProps) {
  const [selected, setSelected] = useState(defaultValue);
  const baseId = useId();

  function select(value: string) {
    if (value === selected) return;
    setSelected(value);
    onValueChange?.(value);
  }

  return <TabsContext value={{ selected, select, baseId }}>{children}</TabsContext>;
}

type TabListProps = { children: ReactNode; "aria-label"?: string; className?: string };

export function TabList({ children, ...rest }: TabListProps) {
  // Only a guard: keyboard handling sits on each focusable Tab.
  useTabsContext("TabList");
  return (
    <div role="tablist" {...rest}>
      {children}
    </div>
  );
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { selected, select, baseId } = useTabsContext("Tab");
  const isSelected = value === selected;
  return (
    <button
      type="button"
      role="tab"
      id={tabId(baseId, value)}
      aria-controls={panelId(baseId, value)}
      aria-selected={isSelected}
      // Roving tabindex: only the selected tab is in the Tab order.
      tabIndex={isSelected ? 0 : -1}
      onClick={() => select(value)}
      onKeyDown={onTabKeyDown}
    >
      {children}
    </button>
  );
}

export function TabPanel({ value, children }: { value: string; children: ReactNode }) {
  const { selected, baseId } = useTabsContext("TabPanel");
  if (value !== selected) return null;
  return (
    // tabIndex 0: a text-only panel must be reachable with Tab.
    <div role="tabpanel" id={panelId(baseId, value)} aria-labelledby={tabId(baseId, value)} tabIndex={0}>
      {children}
    </div>
  );
}

export default function App() {
  return (
    <Tabs defaultValue="intro">
      <h2>상품 정보</h2>
      <TabList aria-label="상품 정보">
        <Tab value="intro">소개</Tab>
        <Tab value="review">
          리뷰 <small>(12)</small>
        </Tab>
        <Tab value="qna">문의</Tab>
      </TabList>
      <TabPanel value="intro">가볍고 오래 가는 노트북입니다.</TabPanel>
      <TabPanel value="review">리뷰 12개</TabPanel>
      <TabPanel value="qna">문의가 없습니다.</TabPanel>
    </Tabs>
  );
}
`;

const scalable = `import { createContext, useContext, useId, useState } from "react";
import type { ReactNode } from "react";

type TabsContextValue = {
  selected: string;
  select: (value: string) => void;
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(component: string) {
  const context = useContext(TabsContext);
  if (!context) throw new Error(component + " 은(는) <Tabs> 안에서만 쓸 수 있다.");
  return context;
}

const tabId = (baseId: string, value: string) => baseId + "-tab-" + value;
const panelId = (baseId: string, value: string) => baseId + "-panel-" + value;

// WAI-ARIA tabs: arrows move and select, Home/End jump to the ends.
// Reads the tabs rendered in this tablist, so any markup between them keeps the order right.
function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
  const list = event.currentTarget.closest('[role="tablist"]');
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const index = tabs.indexOf(event.currentTarget);
  const last = tabs.length - 1;
  let next: number;
  if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
  else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  else return;
  event.preventDefault();
  tabs[next].focus();
  // Reuses Tab's own click handler, so selection logic stays in one place.
  tabs[next].click();
}

type TabsProps = {
  /** Controlled: the parent owns the selection (URL, server, another widget). */
  value?: string;
  /** Uncontrolled: the first selection; Tabs owns it after that. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

export function Tabs({ value, defaultValue = "", onValueChange, children }: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const selected = isControlled ? value : inner;
  const baseId = useId();

  function select(next: string) {
    if (next === selected) return;
    if (!isControlled) setInner(next);
    onValueChange?.(next);
  }

  return <TabsContext value={{ selected, select, baseId }}>{children}</TabsContext>;
}

export function TabList({ children, ...rest }: { children: ReactNode; "aria-label"?: string }) {
  useTabsContext("TabList");
  return (
    <div role="tablist" {...rest}>
      {children}
    </div>
  );
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { selected, select, baseId } = useTabsContext("Tab");
  const isSelected = value === selected;
  return (
    <button
      type="button"
      role="tab"
      id={tabId(baseId, value)}
      aria-controls={panelId(baseId, value)}
      aria-selected={isSelected}
      tabIndex={isSelected ? 0 : -1}
      onClick={() => select(value)}
      onKeyDown={onTabKeyDown}
    >
      {children}
    </button>
  );
}

type TabPanelProps = {
  value: string;
  /** Keep the panel mounted while hidden, so a half-filled form inside survives a tab switch. */
  keepMounted?: boolean;
  children: ReactNode;
};

export function TabPanel({ value, keepMounted = false, children }: TabPanelProps) {
  const { selected, baseId } = useTabsContext("TabPanel");
  const isSelected = value === selected;
  if (!isSelected && !keepMounted) return null;
  return (
    <div
      role="tabpanel"
      id={panelId(baseId, value)}
      aria-labelledby={tabId(baseId, value)}
      tabIndex={0}
      hidden={!isSelected}
    >
      {children}
    </div>
  );
}

export default function App() {
  // Controlled from the outside, e.g. synced with ?tab= in a real app.
  const [tab, setTab] = useState("intro");

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <h2>상품 정보</h2>
      <TabList aria-label="상품 정보">
        <Tab value="intro">소개</Tab>
        <Tab value="review">
          리뷰 <small>(12)</small>
        </Tab>
        <Tab value="qna">문의</Tab>
      </TabList>
      <TabPanel value="intro">가볍고 오래 가는 노트북입니다.</TabPanel>
      <TabPanel value="review">리뷰 12개</TabPanel>
      <TabPanel value="qna" keepMounted>
        <label>
          문의 내용 <textarea />
        </label>
      </TabPanel>
      <p>{"선택된 탭: " + tab}</p>
    </Tabs>
  );
}
`;

export const compoundTabs: Problem = {
  id: "pattern-compound-tabs",
  title: "컴파운드 컴포넌트 탭",
  category: "디자인 패턴",
  minutes: 25,
  summary: "Tabs, TabList, Tab, TabPanel 이 Context 로 상태를 나눠 갖고, 마크업은 쓰는 쪽이 짜는 탭을 만든다.",
  requirements: [
    "Tabs, TabList, Tab, TabPanel 을 named export 로 만든다. 상태는 Context 로 나눠 가지고, 쓰는 쪽이 마크업과 순서를 자유롭게 짠다. Tab 이 다른 요소 안에 감싸여 있어도 동작해야 한다.",
    "Tabs 는 defaultValue: string 과 onValueChange?: (value: string) => void 를 받는다. 처음에는 value 가 defaultValue 와 같은 탭이 선택된다.",
    'TabList 는 role="tablist" 요소를 그리고 받은 aria-label 을 붙인다. Tab 은 value 를 받아 role="tab" 버튼을 그리고, 선택된 탭만 aria-selected 가 "true" 다.',
    'TabPanel 은 value 를 받아 role="tabpanel" 요소를 그린다. 선택된 탭의 패널만 보이고, 나머지는 그리지 않거나 hidden 으로 숨긴다.',
    "탭을 누르면 그 탭이 선택되고 onValueChange 를 그 value 로 부른다.",
    "탭의 aria-controls 는 짝 패널의 id 를, 패널의 aria-labelledby 는 짝 탭의 id 를 가리킨다. 한 페이지에 Tabs 가 여러 개여도 id 가 겹치지 않는다.",
    'Tabs 밖에서 Tab 을 쓰면 메시지에 "Tabs" 가 들어간 에러를 던진다.',
    "App 은 이 컴포넌트들로 탭 화면 하나를 만든다.",
  ],
  reference: {
    label: "react.dev: Context 로 데이터 깊이 전달하기",
    url: "https://react.dev/learn/passing-data-deeply-with-context",
  },
  starter: `import type { ReactNode } from "react";

type TabsProps = {
  defaultValue: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

export function Tabs({ children }: TabsProps) {
  return <div>{children}</div>;
}

export function TabList({ children }: { children: ReactNode; "aria-label"?: string }) {
  return <div>{children}</div>;
}

export function Tab({ children }: { value: string; children: ReactNode }) {
  return <button type="button">{children}</button>;
}

export function TabPanel({ children }: { value: string; children: ReactNode }) {
  return <div>{children}</div>;
}

export default function App() {
  return (
    <Tabs defaultValue="intro">
      <TabList aria-label="상품 정보">
        <Tab value="intro">소개</Tab>
        <Tab value="review">리뷰</Tab>
      </TabList>
      <TabPanel value="intro">소개 내용</TabPanel>
      <TabPanel value="review">리뷰 내용</TabPanel>
    </Tabs>
  );
}
`,
  tests: `import { Component } from "react";
import type { ReactNode } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import { Tabs, TabList, Tab, TabPanel } from "./App";

// The caller's own markup: extra elements, a wrapped Tab, panels in a section.
function Example({ onValueChange }: { onValueChange?: (value: string) => void }) {
  return (
    <Tabs defaultValue="review" onValueChange={onValueChange}>
      <h2>상품 정보</h2>
      <div className="toolbar">
        <TabList aria-label="상품 정보">
          <Tab value="intro">소개</Tab>
          <span className="badge-wrap">
            <Tab value="review">
              리뷰 <b>12</b>
            </Tab>
          </span>
          <Tab value="qna">문의</Tab>
        </TabList>
      </div>
      <section>
        <TabPanel value="intro">소개 내용</TabPanel>
        <TabPanel value="review">리뷰 내용</TabPanel>
        <TabPanel value="qna">문의 내용</TabPanel>
      </section>
    </Tabs>
  );
}

const selected = (root: HTMLElement = document.body) =>
  within(root).getAllByRole("tab").map((el) => el.getAttribute("aria-selected"));
const panels = () => screen.getAllByRole("tabpanel");

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <p role="alert">{this.state.error.message}</p> : this.props.children;
  }
}

test("쓰는 쪽이 짠 마크업과 순서 그대로 그린다", () => {
  render(<Example />);
  expect(screen.getByRole("heading", { name: "상품 정보" })).toBeTruthy();
  const list = screen.getByRole("tablist", { name: "상품 정보" });
  expect(within(list).getAllByRole("tab").map((el) => el.textContent)).toEqual(["소개", "리뷰 12", "문의"]);
});

test("defaultValue 의 탭이 선택되고 그 패널만 보인다", () => {
  render(<Example />);
  expect(selected()).toEqual(["false", "true", "false"]);
  expect(panels()).toHaveLength(1);
  expect(panels()[0].textContent).toBe("리뷰 내용");
});

test("다른 요소에 감싸인 탭도 누르면 선택된다", () => {
  render(<Example />);
  fireEvent.click(screen.getByRole("tab", { name: "문의" }));
  expect(selected()).toEqual(["false", "false", "true"]);
  expect(panels()[0].textContent).toBe("문의 내용");
  fireEvent.click(screen.getByRole("tab", { name: "리뷰 12" }));
  expect(selected()).toEqual(["false", "true", "false"]);
  expect(panels()[0].textContent).toBe("리뷰 내용");
});

test("탭을 누르면 onValueChange 를 그 value 로 부른다", () => {
  const onValueChange = fn();
  render(<Example onValueChange={onValueChange} />);
  fireEvent.click(screen.getByRole("tab", { name: "소개" }));
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange).toHaveBeenCalledWith("intro");
});

test("탭과 패널이 id 로 서로를 가리킨다", () => {
  render(<Example />);
  const tab = screen.getByRole("tab", { name: "리뷰 12" });
  const panel = panels()[0];
  expect(Boolean(tab.id) && Boolean(panel.id)).toBe(true);
  expect(tab.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
});

test("한 페이지의 두 Tabs 는 서로 독립이고 id 가 겹치지 않는다", () => {
  render(
    <div>
      <Example />
      <Example />
    </div>
  );
  const [first, second] = screen.getAllByRole("tablist");
  fireEvent.click(within(first).getByRole("tab", { name: "문의" }));
  expect(selected(first)).toEqual(["false", "false", "true"]);
  expect(selected(second)).toEqual(["false", "true", "false"]);
  const ids = screen.getAllByRole("tab").map((el) => el.id);
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
});

test("Tabs 밖에서 Tab 을 쓰면 알아보기 쉬운 에러를 던진다", () => {
  // The error is expected: keep React's error log out of the warning check.
  const original = console.error;
  console.error = () => {};
  try {
    render(
      <Boundary>
        <Tab value="a">가</Tab>
      </Boundary>,
      { onCaughtError: () => {} }
    );
  } finally {
    console.error = original;
  }
  expect(screen.getByRole("alert").textContent).toContain("Tabs");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 Context 로 상태를 나누는 구조와 ARIA 연결까지 끝낼 때. 키보드 이동은 말로 덧붙인다.",
      points: [
        "Tabs 가 선택값, select 함수, useId 로 만든 baseId 를 Context 로 내려 준다. Tab 과 TabPanel 은 위치와 상관없이 그것을 읽는다.",
        "Tab 과 TabPanel 은 value 로 짝을 찾는다. id 는 baseId 와 value 로 만들어서 쓰는 쪽이 id 를 넘길 필요가 없다.",
        "Context 기본값을 null 로 두고, 없으면 'Tab 은 <Tabs> 안에서만…' 에러를 던진다. 조용히 동작하지 않는 탭보다 찾기 쉽다.",
        "Tabs 는 자기 마크업이 없다. 레이아웃은 전부 쓰는 쪽이 정한다.",
        "빠진 것: 화살표 키 이동과 roving tabindex. '다음은 TabList 에 키보드 처리를 붙이는 것'이라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 화면에 쓰일 탭이라 키보드 사용과 스크린리더 동작까지 맞춰야 할 때.",
      points: [
        "각 Tab 이 좌우 화살표, Home, End 를 처리한다. 값 목록을 따로 받지 않고 같은 tablist 안에 그려진 role=\"tab\" 들을 읽으므로, 사이에 어떤 마크업이 끼어도 순서가 맞다.",
        "키 처리를 tablist 가 아니라 포커스를 받는 Tab 에 둔다. 이벤트가 실제로 포커스된 요소에서 시작하고, jsx-a11y 의 interactive-supports-focus 규칙도 지킨다.",
        "키로 옮길 때 그 탭의 click() 을 불러 선택 로직을 Tab 한 곳에만 둔다.",
        "선택된 탭만 tabIndex 0 이다(roving tabindex). Tab 키 한 번에 탭 목록을 지나 패널로 간다.",
        "이미 선택된 탭을 다시 누르면 onValueChange 를 부르지 않는다. 부모가 쓸데없이 요청을 보내지 않는다.",
        "TabList 도 Context 를 확인해서, Tabs 밖에서 쓰면 바로 에러가 난다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "선택 탭을 URL 과 맞추거나, 패널 안 입력값을 탭 전환 뒤에도 남겨야 할 때.",
      points: [
        "value 를 넘기면 제어, 안 넘기면 defaultValue 로 시작하는 비제어로 동작한다. ?tab=review 같은 URL 상태와 바로 묶을 수 있다.",
        "TabPanel 에 keepMounted 를 주면 숨긴 패널을 언마운트하지 않고 hidden 으로 둔다. 작성 중인 문의 내용이 남는다.",
        "지금 과한 이유: 탭 하나짜리 화면에서는 제어 모드와 keepMounted 를 쓰는 곳이 없어 분기만 늘어난다.",
        "+ 로 바뀌는 조건: 탭을 디자인 시스템에 넣거나, 새로고침·링크 공유 때 탭이 유지되어야 하거나, 패널에 폼이 들어갈 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "Context 대신 Children.map 과 cloneElement 로 자식에게 props 를 넣으면 안 되나요?",
      answer:
        "직접 자식만 볼 수 있어서, 이번 테스트처럼 Tab 을 span 으로 감싸거나 다른 컴포넌트 안에 넣으면 props 가 닿지 않는다. Fragment 나 조건부 렌더가 끼어도 깨진다. react.dev 도 cloneElement 를 흔하지 않은 API로 분류하고, 코드가 깨지기 쉬우니 render prop 이나 Context 를 대안으로 권한다. Context 는 트리 깊이와 상관없이 값이 전달되므로 쓰는 쪽이 마크업을 자유롭게 짤 수 있다.",
    },
    {
      question: "컴파운드 컴포넌트, items 배열 prop, 헤드리스 훅 중 무엇을 언제 고르나요?",
      answer:
        "items={[{ label, content }]} 처럼 배열 하나를 받는 방식은 쓰기 가장 쉽지만 탭 안에 배지를 넣거나 순서를 바꾸는 요구가 생길 때마다 prop 이 늘어난다. 컴파운드 컴포넌트는 마크업처럼 읽히고 그런 변형을 쓰는 쪽이 직접 한다. 헤드리스 훅(useTabs 가 getTabProps 를 돌려주는 방식)은 구조까지 쓰는 쪽에 맡겨서 가장 자유롭지만 쓰는 코드가 길다. 보통 훅을 밑에 두고 그 위에 컴파운드 컴포넌트를 얹어, 대부분은 컴포넌트를 쓰고 특이한 화면만 훅을 쓴다.",
    },
    {
      question: "선택이 바뀌면 Context 를 읽는 모든 Tab 과 TabPanel 이 다시 렌더되는데 괜찮나요?",
      answer:
        "탭은 많아야 열 개 안팎이라 문제가 되지 않는다. Context 값은 객체라서 Tabs 가 다른 이유로 다시 렌더돼도 새 객체가 되어 구독자가 전부 다시 그려진다. 필요하면 useMemo, useCallback 으로 값을 고정하거나 React Compiler 에 맡긴다. 옵션이 수백 개인 셀렉트나 표처럼 구독자가 많으면 바뀌지 않는 값과 자주 바뀌는 값을 다른 Context 로 나누거나, 외부 스토어와 useSyncExternalStore 로 '내가 선택됐는지'만 구독하게 한다.",
    },
    {
      question: "Radix 같은 라이브러리의 Tabs 는 어떻게 생겼나요?",
      answer:
        "Radix Tabs 는 Root, List, Trigger, Content 로 나뉜 컴파운드 컴포넌트다. Root 가 value, defaultValue, onValueChange 를 받아 제어와 비제어를 모두 지원하고, activationMode 로 화살표를 누를 때 바로 선택할지(automatic) 포커스만 옮길지(manual) 고른다. 키보드 이동은 공통 RovingFocusGroup 이 맡는다. 선택되지 않은 Content 는 기본적으로 그리지 않고, forceMount 로 계속 마운트할 수 있다. asChild 를 주면 기본 요소 대신 자식 요소에 props 를 합쳐 그려서 마크업도 바꿀 수 있다.",
    },
    {
      question: "Tabs.List, Tabs.Tab 처럼 점 표기로 내보내면 어떤가요?",
      answer:
        "Tabs.List = TabList 처럼 함수에 속성을 붙이면 import 하나로 다 쓸 수 있고 짝이 분명해 보인다. 대신 Tabs 를 쓰면 하위 컴포넌트가 모두 번들에 따라오고, Next.js App Router 의 서버 컴포넌트에서 클라이언트 컴포넌트 Tabs 를 가져와 Tabs.List 로 쓰면 'You cannot dot into a client module from a server component' 오류가 난다. Radix 는 Root, List 를 각각 named export 로 내보내고 import * as Tabs 로 쓰게 해서, 점 표기 모양은 유지하면서 이 문제를 피한다.",
    },
  ],
};
