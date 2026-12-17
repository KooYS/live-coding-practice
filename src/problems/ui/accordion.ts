import type { Problem } from "../types";

const quick = `import { useState } from "react";

const ITEMS = [
  { title: "배송", body: "주문 후 2일 안에 도착합니다" },
  { title: "환불", body: "7일 안에 환불할 수 있습니다" },
  { title: "문의", body: "채팅으로 문의해 주세요" },
];

export default function App() {
  // One value, not a boolean per item: "only one open" holds by construction.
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
`;

const practical = `import { useId, useState } from "react";

const ITEMS = [
  { title: "배송", body: "주문 후 2일 안에 도착합니다" },
  { title: "환불", body: "7일 안에 환불할 수 있습니다" },
  { title: "문의", body: "채팅으로 문의해 주세요" },
];

export default function App() {
  const [openTitle, setOpenTitle] = useState<string | null>(null);
  const baseId = useId();

  return (
    <div>
      {ITEMS.map((item, i) => {
        const open = item.title === openTitle;
        const buttonId = baseId + "-button-" + i;
        const panelId = baseId + "-panel-" + i;
        return (
          <div key={item.title}>
            {/* WAI-ARIA accordion: the button sits inside a heading, so heading navigation finds it. */}
            <h3 style={{ margin: 0 }}>
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenTitle(open ? null : item.title)}
              >
                {item.title}
              </button>
            </h3>
            {/* The region stays mounted so aria-controls always points at an element;
                only its content is rendered while open. */}
            <div role="region" id={panelId} aria-labelledby={buttonId} hidden={!open}>
              {open && <p>{item.body}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
`;

const scalable = `import { useId, useState } from "react";

const ITEMS = [
  { title: "배송", body: "주문 후 2일 안에 도착합니다" },
  { title: "환불", body: "7일 안에 환불할 수 있습니다" },
  { title: "문의", body: "채팅으로 문의해 주세요" },
];

// Headless: open state, ids and ARIA wiring live here; markup and styles stay with the caller.
// multiple switches between "one at a time" (FAQ) and "any number" (settings sections).
function useAccordion({ multiple = false }: { multiple?: boolean } = {}) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set());
  const base = useId();

  function toggle(id: string) {
    setOpenIds((current) => {
      // Single mode starts from an empty set, which closes whatever else was open.
      const next = new Set(multiple ? current : []);
      if (current.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return {
    isOpen: (id: string) => openIds.has(id),
    getButtonProps: (id: string) => ({
      type: "button" as const,
      id: base + "-button-" + id,
      "aria-expanded": openIds.has(id),
      "aria-controls": base + "-panel-" + id,
      onClick: () => toggle(id),
    }),
    getPanelProps: (id: string) => ({
      role: "region",
      id: base + "-panel-" + id,
      "aria-labelledby": base + "-button-" + id,
      hidden: !openIds.has(id),
    }),
  };
}

export default function App() {
  const { isOpen, getButtonProps, getPanelProps } = useAccordion();

  return (
    <div>
      {ITEMS.map((item) => (
        <div key={item.title}>
          <h3 style={{ margin: 0 }}>
            <button {...getButtonProps(item.title)}>{item.title}</button>
          </h3>
          <div {...getPanelProps(item.title)}>{isOpen(item.title) && <p>{item.body}</p>}</div>
        </div>
      ))}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 '한 번에 하나만 펼침'과 aria-expanded 를 통과시켜야 할 때.",
      points: [
        "펼친 항목의 title 하나만 state 로 둔다. 값이 하나뿐이라 '하나만 펼쳐진다'는 규칙이 구조로 보장되고, 다른 항목을 닫는 코드가 따로 없다.",
        "각 항목의 open 은 렌더 중에 openTitle 과 비교해서 계산한다.",
        "button 을 쓰므로 키보드 Tab, Enter, Space 와 '버튼' 안내는 브라우저가 해 준다.",
        "빠진 것: 제목 계층과 aria-controls. '실무에서는 버튼을 h3 안에 넣고 패널과 id 로 연결한다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "FAQ, 상품 상세처럼 실제 페이지에 놓일 때, 또는 접근성을 물을 때.",
      points: [
        "WAI-ARIA 아코디언 패턴대로 버튼을 h3 안에 넣는다. 스크린리더 사용자가 제목 단위로 건너뛰며 항목을 찾을 수 있다.",
        "aria-controls 와 aria-labelledby 로 버튼과 패널을 연결하고, 패널은 role=\"region\" 이라 '배송 영역'처럼 읽힌다. 항목이 많으면(6개 이상) region 이 랜드마크를 어지럽히므로 뺀다.",
        "패널 요소는 항상 두고 hidden 으로 숨긴다. aria-controls 가 언제나 있는 요소를 가리킨다. 내용은 펼쳤을 때만 그린다.",
        "id 는 useId 로 만든다. 같은 페이지에 아코디언이 두 개 있어도 겹치지 않는다.",
        "위아래 화살표로 제목 사이를 옮기는 키보드 지원은 패턴에서 선택 사항이라 넣지 않았다. 항목이 많으면 추가한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "아코디언이 FAQ(하나만)와 설정 화면(여러 개) 등 여러 곳에서 모양을 달리해 쓰일 때.",
      points: [
        "useAccordion 훅이 열림 상태, id, ARIA 연결을 맡고 prop getter 로 넘긴다. 마크업과 스타일은 쓰는 쪽이 정한다.",
        "열린 항목을 Set 으로 두고 multiple 옵션으로 '하나만'과 '여러 개'를 바꾼다. 하나만 모드는 빈 Set 에서 시작해서 나머지를 자동으로 닫는다.",
        "prop getter 를 펼치기만 하면 aria-expanded, aria-controls, hidden 이 빠짐없이 붙는다. 화면마다 ARIA 를 다시 쓰다 빠뜨리는 일이 없다.",
        "지금 과한 이유: 아코디언이 한 곳뿐이고 항상 하나만 펼치므로 Set 과 옵션은 쓰이지 않는 일반화다.",
        "+ 로 바뀌는 조건: 두 화면 이상에서 다른 모양으로 쓰일 때. 열기·닫기 애니메이션까지 필요하면 Radix Accordion 처럼 높이 측정과 접근성을 함께 해 주는 라이브러리를 먼저 본다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "제목(h3)에 onClick 을 달지 않고 h3 안에 button 을 넣은 이유는?",
      answer:
        "h3 에 onClick 을 달면 Tab 으로 갈 수 없고 Enter, Space 로 열리지 않으며, 스크린리더는 눌러지는 요소인지 모른다. 반대로 button 만 쓰고 h3 을 빼면 제목 단위 탐색에서 항목이 사라진다. h3 은 문서 구조를, button 은 동작을 맡게 둘 다 쓴다. button 은 heading 안에 들어갈 수 있지만 heading 을 button 안에 넣는 건 허용되지 않는다.",
    },
    {
      question: "<details> 와 <summary> 를 쓰면 안 되나요?",
      answer:
        "많은 경우 그게 더 낫다. 키보드, 펼침 상태 전달, Ctrl+F 로 찾은 내용 자동 펼치기를 브라우저가 해 준다. 같은 name 을 준 details 들은 하나만 열리는 배타적 아코디언이 된다(Chrome 120, Safari 17.2, Firefox 130 부터). 다만 펼침 상태가 DOM 에 있어서 React state 와 맞추려면 onToggle 을 다뤄야 하고, 이 문제의 검사는 button 과 aria-expanded 속성을 보므로 통과하지 못한다. 요구사항이 자유로운 새 화면이면 details 를 먼저 검토한다.",
    },
    {
      question: "펼친 항목을 index 로 저장하면 안 되나요?",
      answer:
        "ITEMS 가 고정이면 동작은 같다. 하지만 항목이 서버에서 오고 순서가 바뀌거나 앞에 하나가 추가되면, 같은 index 가 다른 항목을 가리켜서 엉뚱한 항목이 펼쳐진다. 항목을 식별하는 값(여기서는 title, 실데이터는 id)을 저장하면 목록이 바뀌어도 같은 항목이 펼쳐진 채로 남는다.",
    },
    {
      question: "닫힌 패널 내용을 그리지 않으면 Ctrl+F 로 못 찾지 않나요?",
      answer:
        "맞다. 그리지 않거나 hidden 으로 숨긴 내용은 페이지 내 찾기에 걸리지 않는다. 내용을 DOM 에 두고 hidden=\"until-found\" 를 주면 브라우저가 찾기 결과로 그 내용을 보여 주며 beforematch 이벤트를 보내고, 그때 state 를 펼침으로 바꾸면 된다. 비교적 새 기능이라 대상 브라우저 지원을 확인하고 쓴다. 대신 모든 패널 내용이 처음부터 렌더된다. FAQ 처럼 찾기가 중요한 페이지라면 그 비용을 치를 만하다.",
    },
    {
      question: "펼치고 접을 때 높이 애니메이션을 넣으려면?",
      answer:
        "height: auto 로는 transition 이 되지 않는 게 문제다. 패널을 display: grid 로 두고 grid-template-rows 를 0fr 에서 1fr 로 바꾸면 내용 높이를 몰라도 부드럽게 바뀐다. 최신 Chrome 은 interpolate-size: allow-keywords 로 height: auto 전환도 된다. 닫힐 때도 애니메이션하려면 닫는 순간 언마운트하면 안 되므로, 내용을 남겨 두고 transitionend 이후 정리하거나 hidden 을 늦게 붙인다.",
    },
  ],
};
