import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

const WORDS = ["react", "redux", "remix", "router", "rust", "ruby"];

const defaultSearch = (query: string): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 400)
  );

type Props = { search?: (query: string) => Promise<string[]> };

export default function App({ search = defaultSearch }: Props) {
  const [query, setQuery] = useState("");
  // Each response remembers which query it answers.
  const [result, setResult] = useState({ query: "", items: [] as string[] });

  useEffect(() => {
    if (query === "") return;
    // Typing again within 300ms runs the cleanup: the timer is cleared (debounce)
    // and a request already sent is marked stale, so its late response is ignored.
    let ignore = false;
    const id = setTimeout(() => {
      search(query).then((items) => {
        if (!ignore) setResult({ query, items });
      });
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [query, search]);

  // Derived, not set in the effect: an empty query (or one still waiting) shows nothing.
  const items = result.query === query ? result.items : [];

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const practical = `import { useEffect, useId, useState } from "react";

const WORDS = ["react", "redux", "remix", "router", "rust", "ruby"];

const defaultSearch = (query: string): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 400)
  );

const DEBOUNCE_MS = 300;

type Props = { search?: (query: string) => Promise<string[]> };
type Result = { query: string; items: string[]; failed: boolean };

export default function App({ search = defaultSearch }: Props) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const id = useId();

  // "re " and "re" are the same search: no new request for a trailing space.
  const term = query.trim();

  useEffect(() => {
    if (term === "") return;
    let ignore = false;
    const timer = setTimeout(() => {
      search(term).then(
        (items) => {
          if (!ignore) setResult({ query: term, items, failed: false });
        },
        // A rejected search would otherwise be an unhandled rejection and a list stuck on old data.
        () => {
          if (!ignore) setResult({ query: term, items: [], failed: true });
        }
      );
    }, DEBOUNCE_MS);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
    // search must be stable (module function or useCallback in the parent), or every render searches again.
  }, [term, search]);

  // All states are derived from term and the last result; none is set inside the effect.
  const current = term !== "" && result?.query === term ? result : null;
  const loading = term !== "" && current === null;

  let status = "";
  if (loading) status = "검색 중...";
  else if (current && !current.failed) {
    status = current.items.length === 0 ? "결과가 없습니다" : current.items.length + "개 결과";
  }

  return (
    <div>
      <label htmlFor={id + "-q"}>검색어</label>
      <input
        id={id + "-q"}
        type="search"
        placeholder="검색"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-describedby={id + "-status"}
      />
      {/* role="status" is polite: the count is read when the user pauses, focus stays in the input. */}
      <p id={id + "-status"} role="status">
        {status}
      </p>
      {current?.failed && <p role="alert">검색에 실패했습니다. 다시 입력해 주세요.</p>}
      <ul aria-busy={loading}>
        {current?.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const scalable = `import { useEffect, useId, useRef, useState } from "react";

const WORDS = ["react", "redux", "remix", "router", "rust", "ruby"];

const defaultSearch = (query: string): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 400)
  );

type Search = (query: string) => Promise<string[]>;
type Props = { search?: Search };

// Debounce on its own: any value, any delay, no knowledge of fetching.
function useDebouncedValue<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

type Result = { query: string; items: string[]; failed: boolean };

// Fetching on its own: one response per query, stale responses ignored, repeated queries
// served from a cache of promises (an in-flight request is shared, not sent twice).
function useSearch(query: string, search: Search): Result | null {
  const [result, setResult] = useState<Result | null>(null);
  // Only touched inside the effect. Reset when search changes: its answers may differ.
  const cache = useRef<{ search: Search; entries: Map<string, Promise<string[]>> } | null>(null);

  useEffect(() => {
    if (query === "") return;
    if (cache.current?.search !== search) cache.current = { search, entries: new Map() };
    const entries = cache.current.entries;

    let promise = entries.get(query);
    if (!promise) {
      promise = search(query);
      entries.set(query, promise);
      // Failures are not cached: the next time this query is asked, it is sent again.
      promise.catch(() => entries.delete(query));
    }

    let ignore = false;
    promise.then(
      (items) => {
        if (!ignore) setResult({ query, items, failed: false });
      },
      () => {
        if (!ignore) setResult({ query, items: [], failed: true });
      }
    );
    return () => {
      ignore = true;
    };
  }, [query, search]);

  return query !== "" && result?.query === query ? result : null;
}

export default function App({ search = defaultSearch }: Props) {
  const [query, setQuery] = useState("");
  const id = useId();

  const term = query.trim();
  const debounced = useDebouncedValue(term, 300);
  // Clearing the box clears the list at once; it does not wait for the debounce.
  const result = useSearch(term === "" ? "" : debounced, search);
  const loading = term !== "" && result?.query !== term;

  return (
    <div>
      <label htmlFor={id + "-q"}>검색어</label>
      <input
        id={id + "-q"}
        type="search"
        placeholder="검색"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status">{loading ? "검색 중..." : result && !result.failed ? result.items.length + "개 결과" : ""}</p>
      {result?.failed && <p role="alert">검색에 실패했습니다. 다시 입력해 주세요.</p>}
      {/* While a newer query is pending the previous results stay, dimmed, instead of flashing empty. */}
      <ul aria-busy={loading} style={{ opacity: loading ? 0.5 : 1 }}>
        {result?.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
`;

export const searchRace: Problem = {
  id: "search-race",
  title: "검색 API 연동",
  category: "이펙트와 비동기",
  minutes: 25,
  summary: "입력이 멈춘 뒤에만 검색을 요청하고, 늦게 온 옛 응답은 버린다.",
  requirements: [
    "App 은 search 함수를 props 로 받는다. search(검색어) 는 결과 문자열 배열의 Promise 를 돌려준다.",
    '입력창(placeholder "검색")의 입력이 300ms 동안 멈추면 그때의 검색어로 search 를 한 번 호출한다.',
    "응답이 오면 결과를 li 로 보여 준다.",
    "검색어가 비어 있으면 search 를 호출하지 않고 목록을 비운다.",
    "응답은 요청한 순서대로 오지 않을 수 있다. 가장 최근 검색어의 응답만 화면에 반영한다.",
  ],
  starter: `import { useState } from "react";

const WORDS = ["react", "redux", "remix", "router", "rust", "ruby"];

// 서버 대신 쓰는 가짜 함수다. 0.4초 뒤에 검색어로 시작하는 단어를 돌려준다.
const defaultSearch = (query: string): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 400)
  );

type Props = { search?: (query: string) => Promise<string[]> };

export default function App({ search = defaultSearch }: Props) {
  const [query, setQuery] = useState("");

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul></ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const type = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("검색"), { target: { value } });
const wait = (ms: number) => act(() => advanceTimers(ms));
const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

// 테스트가 원하는 때에 응답을 보낼 수 있는 Promise 다.
function deferred() {
  let resolve: (value: string[]) => void = () => {};
  const promise = new Promise<string[]>((r) => (resolve = r));
  return { promise, resolve };
}

// 응답을 보내고, 그에 따른 화면 갱신이 끝날 때까지 기다린다.
const respond = (target: { resolve: (value: string[]) => void }, value: string[]) =>
  act(async () => {
    target.resolve(value);
  });

test("입력이 300ms 멈춘 뒤에 한 번 호출한다", () => {
  useFakeTimers();
  const search = fn((query: string) => new Promise<string[]>(() => {}));
  render(<App search={search} />);
  type("re");
  wait(299);
  expect(search).toHaveBeenCalledTimes(0);
  wait(1);
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith("re");
});

test("빠르게 이어서 쓰면 마지막 검색어로만 호출한다", () => {
  useFakeTimers();
  const search = fn((query: string) => new Promise<string[]>(() => {}));
  render(<App search={search} />);
  type("r");
  wait(100);
  type("re");
  wait(100);
  type("rea");
  wait(300);
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith("rea");
});

test("응답이 오면 결과를 보여 준다", async () => {
  useFakeTimers();
  const pending = deferred();
  render(<App search={() => pending.promise} />);
  type("re");
  wait(300);
  await respond(pending, ["react", "redux"]);
  expect(names()).toEqual(["react", "redux"]);
});

test("늦게 온 옛 응답은 버린다", async () => {
  useFakeTimers();
  const first = deferred();
  const second = deferred();
  const search = fn((query: string) => (query === "r" ? first.promise : second.promise));
  render(<App search={search} />);
  type("r");
  wait(300);
  type("re");
  wait(300);
  await respond(second, ["react"]);
  await respond(first, ["react", "rust", "ruby"]);
  expect(names()).toEqual(["react"]);
});

test("검색어를 지우면 호출하지 않고 목록을 비운다", async () => {
  useFakeTimers();
  const pending = deferred();
  const search = fn((query: string) => pending.promise);
  render(<App search={search} />);
  type("re");
  wait(300);
  await respond(pending, ["react"]);
  type("");
  wait(300);
  expect(names()).toHaveLength(0);
  expect(search).toHaveBeenCalledTimes(1);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 디바운스와 경쟁 상태를 모두 통과시켜야 할 때. 면접 첫 답안으로 무난하다.",
      points: [
        "디바운스는 이펙트 안의 setTimeout 과 cleanup 의 clearTimeout 으로 한다. 300ms 안에 다시 치면 cleanup 이 타이머를 지워서 마지막 검색어만 요청된다.",
        "옛 응답은 cleanup 이 켜는 ignore 플래그로 버린다. 검색어가 바뀌어 이펙트가 다시 돌면 이전 요청의 결과는 setState 되지 않는다.",
        "결과에 어느 검색어의 응답인지 함께 저장하고, 현재 검색어와 같을 때만 보여 준다. 빈 검색어일 때 목록을 비우는 setState 를 이펙트에서 하지 않아도 된다.",
        "한계: 요청 실패 처리, 로딩 표시, 앞뒤 공백 처리가 없다. 면접에서는 '실패 상태와 trim 을 넣겠다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '요청이 실패하면요?'라는 질문이 나올 때.",
      points: [
        "검색어를 trim 해서 의존성으로 쓴다. 're' 뒤에 공백을 쳐도 새 요청이 나가지 않는다.",
        "then 의 두 번째 인자로 실패를 받는다. 처리하지 않으면 unhandled rejection 이 되고 화면은 아무 안내 없이 멈춘다. 실패는 role=\"alert\" 로 알린다.",
        "로딩, 결과 없음, 실패를 모두 현재 검색어와 마지막 응답에서 계산한다. 각각 state 로 두지 않아서 서로 어긋나지 않는다.",
        "결과 개수를 role=\"status\" 로 읽어 주고 목록에는 aria-busy 를 준다. 포커스는 입력창에 그대로 둔다.",
        "search 는 안정적인 함수여야 한다는 전제를 주석으로 남긴다. 부모가 렌더마다 새 함수를 넘기면 렌더마다 다시 검색한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "검색이 여러 화면에 생기거나, 같은 검색어를 오갈 때 다시 요청하지 않아야 할 때.",
      points: [
        "useDebouncedValue(언제 물을지)와 useSearch(어떻게 가져올지)로 나눈다. 디바운스는 검색 말고도 쓰이고, useSearch 는 디바운스 없이 테스트할 수 있다.",
        "검색어별 Promise 를 캐시한다. 're' 에서 'rea' 로 갔다가 돌아오면 다시 요청하지 않고, 진행 중인 같은 요청은 공유한다. 실패한 Promise 는 캐시에서 지운다.",
        "새 검색어를 기다리는 동안 이전 결과를 흐리게 남겨 둔다. 목록이 비었다 채워지며 깜빡이지 않는다. 검색어를 지우면 디바운스를 기다리지 않고 바로 비운다.",
        "지금 과한 이유: 캐시에는 만료와 크기 제한 문제가 따라오고, 화면 하나에는 시간 안에 답안으로 충분하다.",
        "+ 로 바뀌는 조건: 검색 결과를 다른 화면과 공유하거나 캐시 만료가 필요해질 때. 그때는 직접 짜지 말고 TanStack Query 의 useQuery 에 디바운스한 검색어를 queryKey 로 넘긴다. 캐시, 요청 공유, 재시도, signal 취소가 들어 있다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "디바운스를 했는데 왜 경쟁 상태 처리가 또 필요한가요?",
      answer:
        "디바운스는 요청 수를 줄일 뿐 응답 순서를 보장하지 않는다. 'r' 요청이 나가고 300ms 뒤 're' 요청이 나가면 두 요청이 동시에 떠 있다. 'r' 의 응답이 늦게 오면 화면의 're' 결과를 'r' 결과로 덮는다. 그래서 cleanup 에서 ignore 플래그를 켜서 옛 응답을 버린다.",
    },
    {
      question: "ignore 플래그 대신 AbortController 를 쓰면 무엇이 다른가요?",
      answer:
        "ignore 는 응답을 무시할 뿐 요청은 끝까지 간다. AbortController 는 fetch 자체를 취소해서 네트워크와 서버 자원을 아낀다. cleanup 에서 controller.abort() 를 부르고, 취소로 생긴 AbortError 는 오류로 보여 주지 않도록 걸러야 한다. 이 문제의 search 는 (query) 만 받아서 signal 을 넘길 수 없어 ignore 를 썼다. 실무에서는 둘을 함께 쓰는 경우가 많다. abort 는 자원을 아끼고, ignore 는 취소를 지원하지 않는 비동기 작업까지 막는다.",
    },
    {
      question: "요청 번호를 ref 에 저장해 비교하는 방법과는 무엇이 다른가요?",
      answer:
        "같은 문제를 푼다. 요청마다 번호를 올리고, 응답이 왔을 때 최신 번호와 같은지 비교한다. 이펙트가 아니라 이벤트 핸들러에서 요청을 보낼 때 쓰기 좋다. 이펙트 안이라면 cleanup 이 켜는 지역 변수 ignore 가 ref 없이 같은 일을 하고, 언마운트 뒤의 setState 까지 막는다.",
    },
    {
      question: "search 를 의존성 배열에 넣은 이유와 위험은?",
      answer:
        "이펙트가 search 를 쓰므로 빠뜨리면 search 가 바뀌어도 옛 함수로 검색한다. exhaustive-deps 규칙도 이것을 잡는다. 위험은 부모가 렌더마다 새 화살표 함수를 넘길 때다. 그러면 렌더마다 이펙트가 다시 돌아 디바운스가 처음부터 시작되고 요청이 반복된다. 부모에서 useCallback 이나 모듈 수준 함수로 고정하거나, 자식에서 search 를 ref 에 담아 의존성에서 뺀다.",
    },
    {
      question: "TanStack Query 를 쓰면 무엇이 달라지나요?",
      answer:
        "queryKey 별 캐시, 진행 중인 요청 공유, 실패 재시도, 만료와 재검증, signal 을 통한 취소가 기본으로 들어 있다. 화면은 현재 queryKey 의 결과만 보여 주므로 옛 응답이 덮어쓰는 문제도 없다. 디바운스는 직접 해야 한다. 디바운스한 검색어를 queryKey 에 넣고, enabled 로 빈 검색어를 막고, placeholderData: keepPreviousData 로 깜빡임을 없앤다. 라이브 코딩에서는 원리를 직접 보여 주고, 실무에서는 이걸 쓴다고 말한다.",
    },
  ],
};
