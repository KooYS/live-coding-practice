import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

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
  // The first page starts loading on mount, so loading starts as true.
  const [loading, setLoading] = useState(true);

  // page is the only trigger: the click handler bumps it and the effect fetches it.
  useEffect(() => {
    let ignore = false;
    fetchItems(page).then((result) => {
      if (ignore) return;
      setItems((prev) => [...prev, ...result.items]);
      setHasMore(result.hasMore);
      setLoading(false);
    });
    // StrictMode runs the effect twice in development; the first response is ignored.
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
        <button
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setPage((p) => p + 1);
          }}
        >
          더보기
        </button>
      ) : (
        <p>마지막 항목입니다</p>
      )}
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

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
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Bumped by "다시 시도" to run the effect again for the same page.
  const [retry, setRetry] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  // loading 과 failed 는 요청을 시작하는 클릭 핸들러에서 켜고, 이펙트는 요청만 보낸다.
  useEffect(() => {
    let ignore = false;
    fetchItems(page)
      .then((result) => {
        if (ignore) return;
        const firstNew = listRef.current ? listRef.current.children.length : 0;
        // Commit the new items now so the first one can be focused right below.
        flushSync(() => {
          setItems((prev) => [...prev, ...result.items]);
          setHasMore(result.hasMore);
          setLoading(false);
        });
        // The pressed button was disabled (or is gone after the last page), which drops focus.
        // Moving it to the first new item lets keyboard users read on from there.
        if (page > 1) (listRef.current?.children[firstNew] as HTMLElement | undefined)?.focus();
      })
      .catch(() => {
        if (ignore) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [page, retry]);

  return (
    <div>
      <ul ref={listRef} aria-busy={loading}>
        {items.map((item) => (
          // tabIndex -1: focusable from code, but not added to the Tab order.
          <li key={item} tabIndex={-1}>
            {item}
          </li>
        ))}
      </ul>
      {/* Always rendered: a live region inserted together with its text is often not announced. */}
      <p role="status">{loading ? "불러오는 중..." : hasMore ? "" : "마지막 항목입니다"}</p>
      {failed ? (
        <p role="alert">
          불러오지 못했습니다{" "}
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setLoading(true);
              setRetry((n) => n + 1);
            }}
          >
            다시 시도
          </button>
        </p>
      ) : (
        hasMore && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
          >
            더보기
          </button>
        )
      )}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 첫 로드, 이어 붙이기, 중복 클릭 방지를 통과시켜야 할 때. 실패 처리는 말로 덧붙인다.",
      points: [
        "요청의 계기는 page 하나다. 버튼은 page 를 올리기만 하고, 이펙트가 그 page 를 불러와 함수형 업데이트로 뒤에 붙인다.",
        "loading 은 클릭 핸들러에서 page 와 함께 켠다. 같은 렌더에서 버튼이 disabled 가 되어 두 번째 클릭은 무시된다. 첫 페이지는 초기값을 true 로 둔다.",
        "ignore 플래그로 정리된 이펙트의 응답을 버린다. StrictMode 개발 모드에서 이펙트가 두 번 돌아도 첫 페이지가 두 번 붙지 않는다.",
        "빠진 것: 요청 실패. 지금은 실패하면 '불러오는 중...'이 영원히 남는다. 면접에서는 'catch 에서 에러 상태를 켜고 다시 시도 버튼을 두는 게 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 네트워크 실패나 키보드 사용자를 물을 때.",
      points: [
        "실패하면 role=\"alert\" 로 알리고 '다시 시도'를 보여 준다. retry 카운터를 의존성에 넣어 같은 page 로 이펙트를 다시 돌린다.",
        "새 항목이 붙으면 첫 새 항목으로 포커스를 옮긴다. 누른 버튼이 disabled 가 되거나 마지막 페이지에서 사라지면 포커스가 body 로 빠지기 때문이다.",
        "포커스를 옮기기 전에 flushSync 로 새 항목을 DOM 에 반영한다. li 는 tabIndex -1 이라 코드로만 포커스되고 Tab 순서에는 끼지 않는다.",
        "'불러오는 중...'과 '마지막 항목입니다'는 항상 그려 두는 role=\"status\" 한 곳에 쓴다. 내용과 함께 새로 삽입된 live region 은 읽히지 않는 경우가 많다.",
        "목록에 aria-busy 를 걸어, 불러오는 동안 바뀌는 목록을 스크린리더가 중간에 읽지 않게 한다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "loading 을 이펙트 안에서 setLoading(true) 로 켜지 않고 클릭 핸들러에서 켜는 이유는?",
      answer:
        "이펙트 본문에서 바로 setState 하면 렌더가 두 번 일어나고, 첫 렌더는 page 는 바뀌었는데 버튼은 아직 활성인 어긋난 상태다. 요청을 시작하는 원인은 클릭이므로, 같은 핸들러에서 page 와 loading 을 함께 바꾸면 한 번의 렌더로 버튼이 disabled 가 된다. 첫 페이지는 useState(true) 로 시작해서 같은 효과를 낸다. React 린트 규칙(set-state-in-effect)도 이 패턴을 막는다.",
    },
    {
      question: "버튼을 disabled 로 만드는 것만으로 중복 요청이 막히나요?",
      answer:
        "사람이 누르는 클릭은 막힌다. 클릭은 discrete 이벤트라서 React 가 다음 이벤트가 오기 전에 렌더를 끝내고, disabled 버튼의 클릭은 전달되지 않는다. 하지만 IntersectionObserver 로 자동 로드하거나 다른 코드가 loadMore 를 직접 부르면 disabled 가 소용없다. 그때는 핸들러 첫 줄에서 loading 을 확인하거나, 진행 중 요청을 ref 에 두고 있으면 새 요청을 만들지 않는다.",
    },
    {
      question: "ignore 플래그 대신 AbortController 를 쓰면 안 되나요?",
      answer:
        "fetch 를 쓴다면 AbortController 가 더 낫다. ignore 는 응답을 버리기만 하고 요청은 끝까지 가지만, abort 는 네트워크 요청 자체를 끊는다. 이 문제의 fetchItems 는 signal 을 받지 않아서 끊을 방법이 없으므로 ignore 로 결과만 버린다. abort 를 쓸 때는 AbortError 를 실패로 보여 주지 않도록 catch 에서 걸러야 한다.",
    },
    {
      question: "TanStack Query 의 useInfiniteQuery 를 쓰지 않은 이유는?",
      answer:
        "라이브 코딩에서는 직접 구현하는 능력을 보려는 문제라서 쓰지 않았다. 실무에서 같은 목록을 여러 화면이 쓰거나, 뒤로 가기 했을 때 불러온 페이지를 그대로 보여 줘야 하면 useInfiniteQuery 를 쓴다. 페이지별 캐시, getNextPageParam 으로 다음 페이지 계산, isFetchingNextPage, 중복 요청 방지, 재시도가 들어 있다. 화면 하나에서만 쓰는 단순한 목록이면 지금 코드로 충분하다.",
    },
    {
      question: "page 번호 대신 커서로 다음 페이지를 받는 이유는 무엇인가요?",
      answer:
        "page 번호(offset) 방식은 사용자가 보는 사이에 앞쪽에 새 글이 추가되면 항목이 한 칸씩 밀려서, 다음 페이지 첫 항목이 이미 본 항목과 겹친다. 반대로 삭제되면 한 항목을 건너뛴다. 커서 방식은 '마지막으로 받은 항목 다음부터'를 요청해서 이런 어긋남이 없다. 어느 쪽이든 key 와 중복 제거는 화면 문자열이 아니라 서버 id 로 한다.",
    },
  ],
};
