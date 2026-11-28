import type { Problem } from "./types";

export const starRating: Problem = {
  id: "star-rating",
  title: "별점",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "별을 눌러 1점부터 5점까지 고르는 컴포넌트를 만든다.",
  requirements: [
    '별 버튼이 5개 있고, aria-label 은 차례로 "1점" 부터 "5점" 까지다.',
    '별을 누르면 그 점수가 선택된다. 선택한 점수 이하의 별은 aria-pressed 가 "true", 나머지는 "false" 다.',
    "선택된 점수의 별을 다시 누르면 0점으로 돌아간다.",
    'data-testid="score" 요소에 "N / 5" 형식으로 점수를 표시한다. 처음은 "0 / 5" 다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      {[1, 2, 3, 4, 5].map((value) => (
        <button key={value} aria-label={value + "점"}>
          ☆
        </button>
      ))}
      <p data-testid="score">0 / 5</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const star = (value: number) => screen.getByRole("button", { name: value + "점" });
const pressed = () =>
  [1, 2, 3, 4, 5].map((value) => star(value).getAttribute("aria-pressed"));
const score = () => screen.getByTestId("score").textContent;

test("처음에는 0점이다", () => {
  render(<App />);
  expect(score()).toBe("0 / 5");
  expect(pressed()).toEqual(["false", "false", "false", "false", "false"]);
});

test("별을 누르면 그 점수 이하의 별이 모두 켜진다", () => {
  render(<App />);
  fireEvent.click(star(3));
  expect(score()).toBe("3 / 5");
  expect(pressed()).toEqual(["true", "true", "true", "false", "false"]);
});

test("다른 별을 누르면 점수가 바뀐다", () => {
  render(<App />);
  fireEvent.click(star(5));
  fireEvent.click(star(2));
  expect(score()).toBe("2 / 5");
  expect(pressed()).toEqual(["true", "true", "false", "false", "false"]);
});

test("선택된 점수의 별을 다시 누르면 0점이 된다", () => {
  render(<App />);
  fireEvent.click(star(4));
  fireEvent.click(star(4));
  expect(score()).toBe("0 / 5");
  expect(pressed()).toEqual(["false", "false", "false", "false", "false"]);
});
`,
  solution: `import { useState } from "react";

export default function App() {
  const [score, setScore] = useState(0);

  return (
    <div>
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          aria-label={value + "점"}
          aria-pressed={value <= score}
          onClick={() => setScore((current) => (current === value ? 0 : value))}
        >
          {value <= score ? "★" : "☆"}
        </button>
      ))}
      <p data-testid="score">{score} / 5</p>
    </div>
  );
}
`,
};
