import type { Problem } from "./types";

const quick = `import { useState } from "react";

const TABS = [
  { id: "intro", label: "소개", content: "소개 내용입니다" },
  { id: "review", label: "리뷰", content: "리뷰 내용입니다" },
  { id: "qna", label: "문의", content: "문의 내용입니다" },
];

export default function App() {
  // Store the id, not the index: reordering TABS keeps the same tab selected.
  const [activeId, setActiveId] = useState(TABS[0].id);
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];

  return (
    <div>
      <div role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={tab.id === activeId}
            onClick={() => setActiveId(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{active.content}</div>
    </div>
  );
}
`;

const practical = `import { useRef, useState } from "react";

const TABS = [
  { id: "intro", label: "소개", content: "소개 내용입니다" },
  { id: "review", label: "리뷰", content: "리뷰 내용입니다" },
  { id: "qna", label: "문의", content: "문의 내용입니다" },
];

export default function App() {
  const [activeId, setActiveId] = useState(TABS[0].id);
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // WAI-ARIA tabs: arrows move between tabs, Home/End jump to the ends.
  // Only the selected tab is in the Tab order, so Tab goes straight to the panel.
  function onKeyDown(event: React.KeyboardEvent) {
    const index = TABS.findIndex((tab) => tab.id === activeId);
    const last = TABS.length - 1;
    let next: number;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    // Stops the page from scrolling on Home/End.
    event.preventDefault();
    setActiveId(TABS[next].id);
    buttons.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="상품 정보" onKeyDown={onKeyDown}>
        {TABS.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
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
      {/* tabIndex 0: the panel holds only text, so it must be focusable itself to be reached with Tab. */}
      <div role="tabpanel" id={"panel-" + active.id} aria-labelledby={"tab-" + active.id} tabIndex={0}>
        {active.content}
      </div>
    </div>
  );
}
`;

const scalable = `import { useId, useState } from "react";

const TABS = [
  { id: "intro", label: "소개", content: "소개 내용입니다" },
  { id: "review", label: "리뷰", content: "리뷰 내용입니다" },
  { id: "qna", label: "문의", content: "문의 내용입니다" },
];

// Headless: the hook owns selection, ARIA wiring and keyboard handling.
// The caller owns the markup and styles, so every screen can look different.
function useTabs(ids: string[]) {
  const [selectedId, setSelectedId] = useState(ids[0]);
  // useId keeps ids unique when two tab groups are on the same page.
  const base = useId();
  const tabId = (id: string) => base + "-tab-" + id;
  const panelId = (id: string) => base + "-panel-" + id;

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    const index = ids.indexOf(selectedId);
    const last = ids.length - 1;
    let next: number;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    setSelectedId(ids[next]);
    // Find the button at event time instead of asking the caller for a ref per tab.
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }

  return {
    selectedId,
    getTabListProps: () => ({ role: "tablist", onKeyDown }),
    getTabProps: (id: string) => ({
      role: "tab",
      id: tabId(id),
      "aria-controls": panelId(id),
      "aria-selected": id === selectedId,
      tabIndex: id === selectedId ? 0 : -1,
      onClick: () => setSelectedId(id),
    }),
    getPanelProps: (id: string) => ({
      role: "tabpanel",
      id: panelId(id),
      "aria-labelledby": tabId(id),
      tabIndex: 0,
    }),
  };
}

export default function App() {
  const { selectedId, getTabListProps, getTabProps, getPanelProps } = useTabs(TABS.map((tab) => tab.id));
  const active = TABS.find((tab) => tab.id === selectedId) ?? TABS[0];

  return (
    <div>
      <div {...getTabListProps()}>
        {TABS.map((tab) => (
          <button key={tab.id} type="button" {...getTabProps(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>
      <div {...getPanelProps(active.id)}>{active.content}</div>
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 요구사항을 통과시켜야 할 때. 키보드 동작은 말로 덧붙인다.",
      points: [
        "선택 상태는 탭 id 하나뿐이고, 보여 줄 내용은 렌더 중에 찾는다. 내용을 따로 state 로 두면 두 값을 맞춰야 한다.",
        "index 대신 id 를 저장한다. TABS 순서가 바뀌거나 탭이 추가돼도 같은 탭이 선택된 채로 남는다.",
        "button 을 쓰므로 Tab 으로 이동하고 Enter, Space 로 선택하는 것은 브라우저가 해 준다.",
        "빠진 것: 화살표 키 이동과 roving tabindex. 면접에서는 '시간 안에 동작부터 맞췄고, WAI-ARIA 탭 패턴대로 화살표 키와 tabIndex 를 붙이는 게 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 접근성이나 키보드 사용을 물을 때.",
      points: [
        "WAI-ARIA 탭 패턴을 따른다. 좌우 화살표로 탭을 옮기고 끝에서 반대쪽으로 돌며, Home/End 로 양 끝에 간다.",
        "선택된 탭만 tabIndex 0 이고 나머지는 -1 이다(roving tabindex). Tab 한 번에 탭 목록을 지나 패널로 간다.",
        "aria-controls 와 aria-labelledby 로 탭과 패널을 서로 연결해서, 스크린리더가 패널을 '리뷰 탭 패널'로 읽는다.",
        "패널 안에 포커스 가능한 요소가 없으므로 패널에 tabIndex 0 을 준다. 없으면 키보드 사용자가 내용으로 갈 수 없다.",
        "button 에 type=\"button\" 을 붙인다. form 안에 들어가도 탭을 누를 때 제출되지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "탭이 여러 화면에서 서로 다른 모양으로 쓰이고, 접근성 로직을 한 곳에서 관리해야 할 때.",
      points: [
        "useTabs 훅이 선택 상태, id 연결, 키보드 처리를 맡고, 화면은 prop getter 가 주는 속성을 펼치기만 한다.",
        "마크업과 스타일은 호출하는 쪽이 정한다. 상품 상세 탭과 설정 탭의 모양이 달라도 키보드 동작은 같다.",
        "id 는 useId 로 만든다. 한 페이지에 탭 묶음이 두 개 있어도 aria-controls 가 엉키지 않는다.",
        "지금 과한 이유: 탭 묶음이 하나뿐이면 훅과 prop getter 때문에 읽을 단계만 늘어난다.",
        "+ 로 바뀌는 조건: 같은 탭 동작이 두 화면 이상에서 필요하거나, 디자인 시스템 컴포넌트로 만들어야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "Tab 키로 탭 사이를 다니지 않고 화살표 키로 다니게 한 이유는?",
      answer:
        "WAI-ARIA 탭 패턴에서 탭 목록은 Tab 순서에서 한 칸만 차지한다. 탭이 열 개라면 Tab 으로 열 번 눌러야 패널에 닿기 때문이다. 그래서 선택된 탭만 tabIndex 0, 나머지는 -1 로 두고(roving tabindex) 목록 안에서는 화살표로 움직인다. 탭이 두세 개뿐인 사내 도구라면 시간 안에 답안처럼 버튼 기본 동작만으로도 쓸 수는 있다.",
    },
    {
      question: "선택된 패널만 그리지 말고, 모든 패널을 그린 뒤 hidden 으로 숨기면 안 되나요?",
      answer:
        "둘 다 맞는 방법이고 패널 내용에 따라 고른다. 지금처럼 선택된 패널만 그리면 탭을 바꿀 때 이전 패널이 언마운트되어 입력값, 스크롤 위치, 받아 온 데이터가 사라진다. hidden 으로 숨기면 상태는 남지만 모든 패널이 처음부터 렌더되고 이펙트와 요청도 함께 돈다. 패널이 무겁거나 데이터를 받아 오면 조건부 렌더, 패널 안에 작성 중인 폼이 있으면 hidden 을 쓴다.",
    },
    {
      question: "화살표를 누르면 바로 선택되는데, 포커스만 옮기고 Enter 로 선택하게 하면?",
      answer:
        "지금은 자동 활성화다. 패널을 바꾸는 비용이 작을 때 맞다. 탭을 바꿀 때마다 서버 요청이나 무거운 렌더가 생기면 수동 활성화가 낫다. 화살표는 포커스만 옮기고 Enter, Space 로 선택한다. 이때는 포커스된 탭과 선택된 탭이 달라질 수 있어서 focusedIndex 를 state 로 따로 둬야 한다.",
    },
    {
      question: "새로고침해도 선택한 탭을 유지하거나 링크로 공유하려면?",
      answer:
        "선택 상태를 URL 쿼리(?tab=review)로 옮기고 그것을 유일한 출처로 삼는다. 컴포넌트는 value 와 onChange 를 받는 제어 컴포넌트가 되고, 부모가 쿼리를 읽어 넘긴다. 탭 전환마다 기록이 쌓이지 않게 push 대신 replace 를 쓴다. 쿼리 값이 TABS 에 없을 때는 첫 탭으로 떨어지게 한다.",
    },
    {
      question: "useTabs 훅 대신 <Tabs><Tab /><TabPanel /></Tabs> 같은 compound component 로 만들면?",
      answer:
        "compound component 는 쓰는 쪽 코드가 마크업처럼 읽히고 Context 로 상태를 나눠 가져서, props 를 일일이 넘기지 않아도 된다. 대신 구조가 컴포넌트에 묶여서, 탭을 표의 행이나 드롭다운 안에 넣는 식의 자유는 줄어든다. 훅과 prop getter 는 마크업을 완전히 쓰는 쪽에 맡긴다. 보통 훅을 밑에 두고 그 위에 compound component 를 얹어서, 대부분은 컴포넌트를 쓰고 특이한 화면만 훅을 쓰게 한다.",
    },
  ],
};
