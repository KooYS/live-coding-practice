import type { Problem } from "../types";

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
  solution: `const CARDS = ["하나", "둘", "셋", "넷", "다섯", "여섯"];

export default function App() {
  return (
    <div data-testid="grid" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {CARDS.map((card) => (
        <div
          key={card}
          data-testid="card"
          style={{
            flex: "1 1 140px",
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
`,
};
