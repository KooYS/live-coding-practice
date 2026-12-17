import type { Problem } from "./types";

export const pagination: Problem = {
  id: "pagination",
  title: "페이지네이션",
  category: "상태와 리스트",
  minutes: 15,
  summary: "목록을 페이지 단위로 나눠 보여 준다.",
  requirements: [
    "App 은 items(문자열 배열)와 pageSize 를 props 로 받는다. 기본값은 ITEMS 와 5다.",
    "현재 페이지의 항목만 li 로 보여 준다.",
    '"이전"과 "다음" 버튼으로 페이지를 옮긴다.',
    '첫 페이지에서는 "이전"이, 마지막 페이지에서는 "다음"이 비활성화(disabled)된다.',
    'data-testid="page" 요소에 "현재 / 전체" 형식으로 표시한다. 예: "1 / 3"',
  ],
  starter: `const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button>이전</button>
      <span data-testid="page">1 / 1</span>
      <button>다음</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const ITEMS = Array.from({ length: 12 }, (_, i) => "항목 " + (i + 1));
const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const page = () => screen.getByTestId("page").textContent;
const prev = () => screen.getByRole("button", { name: "이전" }) as HTMLButtonElement;
const next = () => screen.getByRole("button", { name: "다음" }) as HTMLButtonElement;

test("첫 페이지에는 pageSize 개만 보인다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  expect(names()).toEqual(["항목 1", "항목 2", "항목 3", "항목 4", "항목 5"]);
  expect(page()).toBe("1 / 3");
});

test("첫 페이지에서는 이전 버튼이 비활성화된다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  expect(prev().disabled).toBe(true);
  expect(next().disabled).toBe(false);
});

test("다음 버튼으로 다음 페이지를 본다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  expect(names()).toEqual(["항목 6", "항목 7", "항목 8", "항목 9", "항목 10"]);
  expect(page()).toBe("2 / 3");
  expect(prev().disabled).toBe(false);
});

test("마지막 페이지는 남은 항목만 보이고 다음 버튼이 비활성화된다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  fireEvent.click(next());
  expect(names()).toEqual(["항목 11", "항목 12"]);
  expect(page()).toBe("3 / 3");
  expect(next().disabled).toBe(true);
});

test("이전 버튼으로 돌아간다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  fireEvent.click(prev());
  expect(names()[0]).toBe("항목 1");
  expect(page()).toBe("1 / 3");
});

test("pageSize 가 바뀌면 전체 페이지 수도 바뀐다", () => {
  render(<App items={ITEMS} pageSize={4} />);
  expect(names()).toHaveLength(4);
  expect(page()).toBe("1 / 3");
});
`,
  solution: `import { useState } from "react";

const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  const [page, setPage] = useState(1);
  const total = Math.max(1, Math.ceil(items.length / pageSize));
  // items or pageSize can shrink while on a later page; clamp in render, no effect needed.
  const current = Math.min(page, total);
  const start = (current - 1) * pageSize;
  const visible = items.slice(start, start + pageSize);

  return (
    <div>
      <ul>
        {visible.map((item, i) => (
          // Items may repeat; the position in the whole list is unique and never reorders.
          <li key={start + i}>{item}</li>
        ))}
      </ul>
      <button disabled={current === 1} onClick={() => setPage(current - 1)}>
        이전
      </button>
      <span data-testid="page">
        {current} / {total}
      </span>
      <button disabled={current === total} onClick={() => setPage(current + 1)}>
        다음
      </button>
    </div>
  );
}
`,
};
