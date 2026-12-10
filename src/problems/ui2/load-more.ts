import type { Problem } from "../types";

export const loadMore: Problem = {
  id: "load-more",
  title: "더보기 목록",
  category: "상태와 리스트",
  minutes: 15,
  summary: "비동기로 한 페이지씩 불러와 이어 붙이는 더보기 목록을 만든다.",
  requirements: [
    "처음 렌더되면 fetchItems(1) 로 첫 페이지를 불러와 <li> 로 보여 준다. 불러오는 동안 \"불러오는 중...\" 을 보여 준다.",
    "\"더보기\" 버튼을 누르면 다음 페이지를 불러와 기존 목록 뒤에 이어 붙인다.",
    "불러오는 동안에는 \"더보기\" 버튼을 disabled 로 만든다. 빠르게 두 번 눌러도 같은 페이지를 두 번 붙이면 안 된다.",
    "hasMore 가 false 가 되면 \"더보기\" 버튼을 없애고 \"마지막 항목입니다\" 를 보여 준다.",
    "fetchItems 는 고치지 않는다.",
  ],
  starter: `const TOTAL = 12;
const PAGE_SIZE = 5;

// 서버 API 라고 생각하자. 고치지 않는다.
function fetchItems(page: number): Promise<{ items: string[]; hasMore: boolean }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const start = (page - 1) * PAGE_SIZE;
      const end = Math.min(start + PAGE_SIZE, TOTAL);
      const items = [];
      for (let i = start; i < end; i++) items.push("항목 " + (i + 1));
      resolve({ items, hasMore: end < TOTAL });
    }, 50);
  });
}

export default function App() {
  return (
    <div>
      <ul></ul>
      <button>더보기</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const items = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const more = () => screen.getByRole("button", { name: "더보기" }) as HTMLButtonElement;
const firstItem = () => screen.findByText("항목 1");

test("처음에 불러오는 중을 보여 주고, 첫 페이지 5개를 보여 준다", async () => {
  render(<App />);
  expect(screen.getByText("불러오는 중...")).toBeTruthy();
  await firstItem();
  expect(items()).toEqual(["항목 1", "항목 2", "항목 3", "항목 4", "항목 5"]);
  expect(screen.queryByText("불러오는 중...")).toBeNull();
});

test("더보기를 누르면 다음 페이지가 뒤에 붙는다", async () => {
  render(<App />);
  await firstItem();
  fireEvent.click(more());
  await screen.findByText("항목 10");
  expect(items()).toHaveLength(10);
  expect(items()[5]).toBe("항목 6");
});

test("불러오는 동안 버튼은 disabled 이고, 두 번 눌러도 한 번만 붙는다", async () => {
  render(<App />);
  await firstItem();
  fireEvent.click(more());
  expect(more().disabled).toBe(true);
  fireEvent.click(more());
  await screen.findByText("항목 10");
  await new Promise((resolve) => setTimeout(resolve, 150));
  expect(items()).toHaveLength(10);
  expect(more().disabled).toBe(false);
});

test("마지막 페이지를 불러오면 버튼이 사라진다", async () => {
  render(<App />);
  await firstItem();
  fireEvent.click(more());
  await screen.findByText("항목 10");
  fireEvent.click(more());
  await screen.findByText("마지막 항목입니다");
  expect(items()).toHaveLength(12);
  expect(items()[11]).toBe("항목 12");
  expect(screen.queryByRole("button", { name: "더보기" })).toBeNull();
});
`,
  solution: `import { useEffect, useState } from "react";

const TOTAL = 12;
const PAGE_SIZE = 5;

// 서버 API 라고 생각하자. 고치지 않는다.
function fetchItems(page: number): Promise<{ items: string[]; hasMore: boolean }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const start = (page - 1) * PAGE_SIZE;
      const end = Math.min(start + PAGE_SIZE, TOTAL);
      const items = [];
      for (let i = start; i < end; i++) items.push("항목 " + (i + 1));
      resolve({ items, hasMore: end < TOTAL });
    }, 50);
  });
}

export default function App() {
  const [items, setItems] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetchItems(page).then((result) => {
      if (ignore) return;
      setItems((prev) => [...prev, ...result.items]);
      setHasMore(result.hasMore);
      setLoading(false);
    });
    // StrictMode 에서 이펙트가 두 번 실행돼도 첫 페이지가 두 번 붙지 않게 한다.
    return () => {
      ignore = true;
    };
  }, [page]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {loading && <p>불러오는 중...</p>}
      {hasMore ? (
        <button disabled={loading} onClick={() => setPage((p) => p + 1)}>
          더보기
        </button>
      ) : (
        <p>마지막 항목입니다</p>
      )}
    </div>
  );
}
`,
};
