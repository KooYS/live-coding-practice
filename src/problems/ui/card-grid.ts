import type { Problem } from "../types";

const quick = `const CARDS = ["하나", "둘", "셋", "넷", "다섯", "여섯"];

export default function App() {
  return (
    // gap spaces cards in both directions without margins to cancel at the edges.
    <div data-testid="grid" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {CARDS.map((card) => (
        <div
          key={card}
          data-testid="card"
          style={{
            // Start at 140px, wrap when it no longer fits, then grow to share the leftover space.
            flex: "1 1 140px",
            // 140px includes padding and border, as the requirement says.
            boxSizing: "border-box",
            padding: 12,
            border: "1px solid #ccc",
            borderRadius: 8,
          }}
        >
          {card}
        </div>
      ))}
    </div>
  );
}
`;

const practical = `const CARDS = ["하나", "둘", "셋", "넷", "다섯", "여섯"];

// The two numbers the layout depends on, named once.
const GAP = 8;
const MIN_CARD_WIDTH = 140;

export default function App() {
  return (
    // A list of cards is a list: screen readers announce "list, 6 items".
    <ul
      data-testid="grid"
      style={{ display: "flex", flexWrap: "wrap", gap: GAP, margin: 0, padding: 0, listStyle: "none" }}
    >
      {CARDS.map((card) => (
        <li
          key={card}
          data-testid="card"
          style={{
            flex: "1 1 " + MIN_CARD_WIDTH + "px",
            boxSizing: "border-box",
            // Flex items default to min-width: auto, so one long word would widen its card
            // and break the row. 0 plus wrapping keeps every card on the same basis.
            minWidth: 0,
            overflowWrap: "anywhere",
            padding: 12,
            border: "1px solid #ccc",
            borderRadius: 8,
          }}
        >
          {card}
        </li>
      ))}
    </ul>
  );
}
`;

export const cardGrid: Problem = {
  id: "card-grid",
  title: "flex-wrap 카드 그리드",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "화면 너비에 따라 한 줄에 들어가는 카드 수가 바뀌는 그리드를 flex 로 만든다.",
  requirements: [
    'data-testid="grid" 요소는 display 가 flex 이고, 자리가 모자라면 다음 줄로 넘긴다.',
    "카드 사이 간격은 가로와 세로 모두 8px 이다.",
    "카드의 너비는 padding 과 border 를 포함해 최소 140px 이다.",
    "한 줄에 남는 공간은 그 줄의 카드들이 고르게 나눠 채운다.",
    "예: 그리드 너비가 320px 이면 한 줄에 2장, 640px 이면 4장이 들어간다.",
  ],
  reference: {
    label: "MDN: flex-wrap",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/flex-wrap",
  },
  starter: `const CARDS = ["하나", "둘", "셋", "넷", "다섯", "여섯"];

export default function App() {
  return (
    <div data-testid="grid">
      {CARDS.map((card) => (
        <div
          key={card}
          data-testid="card"
          style={{ padding: 12, border: "1px solid #ccc", borderRadius: 8 }}
        >
          {card}
        </div>
      ))}
    </div>
  );
}
`,
  tests: `import { render, screen } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const cards = () => screen.getAllByTestId("card");
const rows = () => new Set(cards().map((card) => card.offsetTop)).size;
const show = (width: number) =>
  render(
    <div style={{ width }}>
      <App />
    </div>
  );

test("grid 는 줄바꿈하는 flex 컨테이너다", () => {
  show(320);
  const style = getComputedStyle(screen.getByTestId("grid"));
  expect(style.display).toBe("flex");
  expect(style.flexWrap).toBe("wrap");
});

test("너비 320px 에서는 한 줄에 2장씩 3줄이다", () => {
  show(320);
  expect(rows()).toBe(3);
  expect(cards()[0].offsetTop).toBe(cards()[1].offsetTop);
});

test("너비 640px 에서는 한 줄에 4장씩 2줄이다", () => {
  show(640);
  expect(rows()).toBe(2);
  expect(cards()[3].offsetTop).toBe(cards()[0].offsetTop);
});

test("카드 사이 간격은 8px 이다", () => {
  show(320);
  const [first, second, third] = cards();
  expect(second.offsetLeft - (first.offsetLeft + first.offsetWidth)).toBe(8);
  expect(third.offsetTop - (first.offsetTop + first.offsetHeight)).toBe(8);
});

test("남는 공간은 카드들이 고르게 나눠 채운다", () => {
  show(320);
  const [first, second] = cards();
  expect(first.offsetWidth).toBe(156);
  expect(second.offsetWidth).toBe(156);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 flex 로 줄바꿈, 간격, 최소 너비, 남는 공간 채우기를 맞춰야 할 때.",
      points: [
        "flex: 1 1 140px 한 줄이 세 요구사항을 맡는다. 140px 에서 시작하고(basis), 안 들어가면 다음 줄로 넘어가고(wrap), 남는 공간은 나눠 갖는다(grow).",
        "box-sizing: border-box 로 140px 에 padding 과 border 를 포함한다. 없으면 실제 최소 너비가 166px 이 되어 320px 에서 한 줄에 1장만 들어간다.",
        "간격은 gap 하나로 가로세로 모두 준다. margin 으로 주면 줄 끝과 첫 줄에서 남는 여백을 따로 지워야 한다.",
        "검산: 320px 에서 (320 - 8) / 2 = 156px 씩 2장, 640px 에서 140 × 4 + 8 × 3 = 584 ≤ 640 이라 4장이다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "카드에 실제 데이터(긴 상품명, URL)가 들어가고, 목록 의미까지 챙겨야 할 때.",
      points: [
        "카드 묶음을 ul/li 로 만든다. 스크린리더가 '목록, 6개 항목'으로 읽어 개수와 위치를 알 수 있다. 기본 여백과 글머리표는 지운다. Safari VoiceOver 는 list-style: none 인 목록을 목록으로 읽지 않는 경우가 있어서, 그게 중요하면 role=\"list\" 를 명시한다.",
        "flex 항목의 기본 min-width 는 auto 라서, 띄어쓰기 없는 긴 단어가 있는 카드는 그 단어 너비 아래로 줄지 않고 줄바꿈 계산까지 바꾼다. minWidth: 0 과 overflowWrap: anywhere 로 모든 카드가 같은 기준을 쓴다.",
        "간격과 최소 너비를 GAP, MIN_CARD_WIDTH 상수로 이름 붙인다. 디자인이 바뀌면 숫자 하나만 고친다.",
        "알고 있는 한계: 마지막 줄 카드가 적으면 그 카드들이 줄 전체로 늘어난다(640px 에서 다섯, 여섯이 각각 약 316px). 요구사항이 '줄마다 나눠 채우기'라 그대로 두었고, 열을 맞추려면 grid 를 쓴다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "이 레이아웃은 CSS grid 가 더 맞지 않나요?",
      answer:
        "열을 맞추는 카드 목록이라면 grid 가 더 맞다. grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)) 한 줄로 같은 반응형이 되고, 마지막 줄 카드도 위 줄과 같은 너비로 열에 맞춰 선다. flex 는 줄마다 따로 공간을 나누므로 마지막 줄 카드가 늘어난다. 반대로 태그 목록처럼 항목마다 너비가 달라도 되는 경우는 flex 가 맞다. 이 문제는 flex 를 요구하므로 flex 로 했다.",
    },
    {
      question: "width: 140px 이 아니라 flex-basis 로 준 이유는?",
      answer:
        "width: 140px 이면 카드가 140px 로 고정되어 남는 공간이 오른쪽에 빈칸으로 남는다. flex-basis 는 '출발 크기'라서 줄바꿈 계산에는 140px 을 쓰고, 줄이 정해진 뒤 flex-grow 로 남는 공간을 나눠 가진다. min-width: 140px 과 flex: 1 을 같이 쓰는 방법도 있지만, flex: 1 의 basis 는 0 이라 줄바꿈 계산이 min-width 에 기대게 된다. 한 속성으로 의도를 표현하는 flex: 1 1 140px 이 읽기 쉽다.",
    },
    {
      question: "box-sizing: border-box 가 없으면 정확히 어떻게 되나요?",
      answer:
        "content-box 에서는 140px 이 내용 너비라서 padding 24px 과 border 2px 이 더해져 카드 한 장이 최소 166px 이 된다. 320px 그리드에서 166 × 2 + 8 = 340 으로 넘치니 한 줄에 1장만 들어가 6줄이 된다. 그래서 프로젝트 전체에 *, *::before, *::after { box-sizing: border-box } 를 기본으로 두는 경우가 많다.",
    },
    {
      question: "미디어 쿼리로 '320px 이면 2열, 640px 이면 4열'을 정하면 안 되나요?",
      answer:
        "미디어 쿼리는 화면(viewport) 너비를 본다. 같은 카드 목록이 사이드바 안에 들어가면 화면은 넓어도 그리드는 좁다. 이 방식은 그리드 자신의 너비로 열 수가 정해져서 어디에 놓여도 맞게 동작한다. 열 수가 아니라 카드 안의 배치를 바꿔야 할 때는 컨테이너 쿼리(@container)를 쓴다.",
    },
    {
      question: "gap 대신 margin 으로 간격을 주면 무엇이 불편한가요?",
      answer:
        "카드마다 margin-right 와 margin-bottom 을 주면 줄 끝 카드와 마지막 줄에도 여백이 붙어, 줄바꿈 위치가 화면 너비에 따라 바뀌는 한 :nth-child 로 지울 수 없다. 그래서 예전에는 부모에 음수 margin 을 주는 꼼수를 썼다. flex 의 gap 은 항목 사이에만 간격을 넣어서 이런 계산이 필요 없다. 지금 쓰는 주요 브라우저는 모두 flex gap 을 지원한다.",
    },
  ],
};
