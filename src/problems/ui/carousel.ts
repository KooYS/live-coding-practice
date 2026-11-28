import type { Problem } from "../types";

export const carousel: Problem = {
  id: "carousel",
  title: "캐러셀",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "이전과 다음 버튼, 점 버튼으로 슬라이드를 넘기는 캐러셀을 만든다.",
  requirements: [
    'data-testid="slide" 요소에 현재 슬라이드의 글자를 보여 준다. 처음은 첫 번째다.',
    '"다음" 을 누르면 다음 슬라이드로, "이전" 을 누르면 이전 슬라이드로 간다.',
    "마지막에서 다음을 누르면 처음으로, 처음에서 이전을 누르면 마지막으로 간다.",
    '슬라이드마다 점 버튼이 있고 aria-label 은 "1번 슬라이드" 형식이다. 누르면 그 슬라이드로 간다.',
    '현재 슬라이드의 점 버튼만 aria-current 가 "true" 이고 나머지는 "false" 다.',
  ],
  starter: `const SLIDES = ["산", "바다", "숲", "사막"];

export default function App() {
  return (
    <div>
      <p data-testid="slide">{SLIDES[0]}</p>
      <button>이전</button>
      <button>다음</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const slide = () => screen.getByTestId("slide").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const current = () =>
  [1, 2, 3, 4].map((n) =>
    screen.getByRole("button", { name: n + "번 슬라이드" }).getAttribute("aria-current")
  );

test("처음에는 첫 번째 슬라이드다", () => {
  render(<App />);
  expect(slide()).toBe("산");
  expect(current()).toEqual(["true", "false", "false", "false"]);
});

test("다음과 이전으로 넘긴다", () => {
  render(<App />);
  click("다음");
  expect(slide()).toBe("바다");
  click("다음");
  expect(slide()).toBe("숲");
  click("이전");
  expect(slide()).toBe("바다");
});

test("처음에서 이전을 누르면 마지막으로 간다", () => {
  render(<App />);
  click("이전");
  expect(slide()).toBe("사막");
});

test("마지막에서 다음을 누르면 처음으로 간다", () => {
  render(<App />);
  click("다음");
  click("다음");
  click("다음");
  click("다음");
  expect(slide()).toBe("산");
});

test("점 버튼을 누르면 그 슬라이드로 간다", () => {
  render(<App />);
  click("3번 슬라이드");
  expect(slide()).toBe("숲");
  expect(current()).toEqual(["false", "false", "true", "false"]);
});
`,
  solution: `import { useState } from "react";

const SLIDES = ["산", "바다", "숲", "사막"];

export default function App() {
  const [index, setIndex] = useState(0);
  const move = (step: number) =>
    setIndex((current) => (current + step + SLIDES.length) % SLIDES.length);

  return (
    <div>
      <p data-testid="slide">{SLIDES[index]}</p>
      <button onClick={() => move(-1)}>이전</button>
      <button onClick={() => move(1)}>다음</button>
      <div>
        {SLIDES.map((label, i) => (
          <button
            key={label}
            aria-label={i + 1 + "번 슬라이드"}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            {i === index ? "●" : "○"}
          </button>
        ))}
      </div>
    </div>
  );
}
`,
};
