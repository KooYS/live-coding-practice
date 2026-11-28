import type { Problem } from "../types";

export const virtualList: Problem = {
  id: "virtual-list",
  title: "가상 리스트",
  category: "UI 컴포넌트",
  minutes: 25,
  summary: "항목이 아주 많아도 화면에 보이는 행만 그리는 목록을 만든다.",
  requirements: [
    "App 은 items(문자열 배열), rowHeight, height 를 props 로 받는다. 기본값은 ITEMS, 30, 300 이다.",
    'data-testid="viewport" 요소는 높이가 height px 이고 세로로 스크롤된다.',
    "스크롤할 수 있는 전체 높이는 items.length × rowHeight px 이다.",
    "화면에 보이는 행과 위아래 여유분만 li 로 그린다. 한 번에 그리는 li 는 30개를 넘지 않는다.",
    "각 행의 높이는 rowHeight px 이고, 전체 목록에서의 제 위치에 놓인다.",
    "스크롤하면 그 위치의 행이 보인다.",
  ],
  starter: `const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  return (
    <div data-testid="viewport" style={{ height, overflowY: "auto" }}>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {items.map((item) => (
          <li key={item} style={{ height: rowHeight }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const ITEMS = Array.from({ length: 1000 }, (_, i) => "항목 " + (i + 1));
const viewport = () => screen.getByTestId("viewport");
const rowCount = () => screen.getAllByRole("listitem").length;

function scrollTo(top: number) {
  viewport().scrollTop = top;
  fireEvent.scroll(viewport());
}

test("viewport 높이는 height 이고 전체 스크롤 높이는 항목 수 × rowHeight 다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  expect(viewport().clientHeight).toBe(300);
  expect(viewport().scrollHeight).toBe(30000);
});

test("처음에는 앞쪽 행만 그린다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  expect(screen.getByText("항목 1")).toBeTruthy();
  expect(screen.getByText("항목 10")).toBeTruthy();
  expect(rowCount() <= 30).toBe(true);
  expect(screen.queryByText("항목 500")).toBeNull();
});

test("스크롤하면 그 위치의 행을 그린다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(15000);
  expect(screen.getByText("항목 501")).toBeTruthy();
  expect(screen.getByText("항목 510")).toBeTruthy();
  expect(screen.queryByText("항목 1")).toBeNull();
  expect(rowCount() <= 30).toBe(true);
});

test("행은 전체 목록에서의 제 위치에 놓인다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(15000);
  const row = screen.getByText("항목 501").closest("li")!;
  const offset = row.getBoundingClientRect().top - viewport().getBoundingClientRect().top;
  expect(Math.round(offset)).toBe(0);
  expect(row.offsetHeight).toBe(30);
});

test("맨 끝까지 스크롤하면 마지막 행이 보인다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(30000 - 300);
  expect(screen.getByText("항목 1000")).toBeTruthy();
});
`,
  solution: `import { useState } from "react";

const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));
const BUFFER = 3;

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  const [scrollTop, setScrollTop] = useState(0);

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - BUFFER);
  const last = Math.min(items.length, Math.ceil((scrollTop + height) / rowHeight) + BUFFER);

  return (
    <div
      data-testid="viewport"
      style={{ height, overflowY: "auto" }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <ul
        style={{
          position: "relative",
          height: items.length * rowHeight,
          margin: 0,
          padding: 0,
          listStyle: "none",
        }}
      >
        {items.slice(first, last).map((item, i) => (
          <li
            key={first + i}
            style={{
              position: "absolute",
              top: (first + i) * rowHeight,
              left: 0,
              right: 0,
              height: rowHeight,
            }}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
};
