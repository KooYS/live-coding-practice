import type { Problem } from "./types";

export const searchFilter: Problem = {
  id: "search-filter",
  title: "검색 필터",
  category: "상태와 리스트",
  minutes: 10,
  summary: "입력한 글자가 들어간 항목만 보여 주는 목록을 만든다.",
  requirements: [
    "처음에는 FRUITS 의 모든 항목을 li 로 보여 준다.",
    '입력창(placeholder "검색")에 쓴 글자가 들어간 항목만 남긴다.',
    "대소문자를 구분하지 않고, 검색어 앞뒤 공백은 무시한다.",
    '맞는 항목이 없으면 li 없이 "결과 없음" 문구를 보여 준다.',
  ],
  starter: `const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

export default function App() {
  return (
    <div>
      <input placeholder="검색" />
      <ul>
        {FRUITS.map((fruit) => (
          <li key={fruit}>{fruit}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const type = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("검색"), { target: { value } });

test("처음에는 7개를 모두 보여 준다", () => {
  render(<App />);
  expect(names()).toHaveLength(7);
});

test("글자가 들어간 항목만 남긴다", () => {
  render(<App />);
  type("an");
  expect(names()).toEqual(["Banana", "Mango", "Orange"]);
});

test("대소문자를 구분하지 않는다", () => {
  render(<App />);
  type("APP");
  expect(names()).toEqual(["Apple", "Pineapple"]);
});

test("검색어 앞뒤 공백은 무시한다", () => {
  render(<App />);
  type("  cherry ");
  expect(names()).toEqual(["Cherry"]);
});

test("맞는 항목이 없으면 결과 없음을 보여 준다", () => {
  render(<App />);
  type("zzz");
  expect(names()).toHaveLength(0);
  expect(screen.getByText("결과 없음")).toBeTruthy();
});

test("검색어를 지우면 전체가 다시 나온다", () => {
  render(<App />);
  type("zzz");
  type("");
  expect(names()).toHaveLength(7);
  expect(screen.queryByText("결과 없음")).toBeNull();
});
`,
  solution: `import { useState } from "react";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

export default function App() {
  const [query, setQuery] = useState("");
  const keyword = query.trim().toLowerCase();
  const matched = FRUITS.filter((fruit) => fruit.toLowerCase().includes(keyword));

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(e) => setQuery(e.target.value)} />
      {matched.length === 0 ? (
        <p>결과 없음</p>
      ) : (
        <ul>
          {matched.map((fruit) => (
            <li key={fruit}>{fruit}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
`,
};
