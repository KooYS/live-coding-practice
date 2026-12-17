import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

type Result<T> = { data: T | null; loading: boolean; error: boolean };

// Module-level, so every component that uses the hook shares it.
const cache = new Map<string, unknown>();

export function useFetch<T>(key: string, fetcher: () => Promise<T>): Result<T> {
  // The settled result is stored with its key, so a result for an old key is never shown.
  const [settled, setSettled] = useState<{ key: string; data: T | null; error: boolean } | null>(null);

  useEffect(() => {
    if (cache.has(key)) return;
    let ignore = false;
    fetcher().then(
      (data) => {
        cache.set(key, data);
        if (!ignore) setSettled({ key, data, error: false });
      },
      // A failed key is not cached, so the next use tries again.
      () => {
        if (!ignore) setSettled({ key, data: null, error: true });
      }
    );
    // A late response for a key we already left must not overwrite the screen.
    return () => {
      ignore = true;
    };
    // The key identifies the request. An inline fetcher is a new function every render,
    // so listing it would refetch on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Read the cache during render, so a cached key shows its data on the first render.
  if (cache.has(key)) return { data: cache.get(key) as T, loading: false, error: false };
  if (settled && settled.key === key) return { data: settled.data, loading: false, error: settled.error };
  return { data: null, loading: true, error: false };
}

const fetchName = (id: number) =>
  new Promise<string>((resolve) => setTimeout(() => resolve("사용자 " + id), 500));

export default function App() {
  const [id, setId] = useState(1);
  const { data, loading, error } = useFetch("user-" + id, () => fetchName(id));

  return (
    <div>
      <button onClick={() => setId(1)}>사용자 1</button>
      <button onClick={() => setId(2)}>사용자 2</button>
      <p>{loading ? "불러오는 중..." : error ? "불러오기 실패" : data}</p>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

type Result<T> = { data: T | null; loading: boolean; error: boolean };

// Shared by every component that uses the hook.
const cache = new Map<string, unknown>();
// Requests in flight, so two components asking for the same key share one call.
const inflight = new Map<string, Promise<unknown>>();

function load<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  let request = inflight.get(key) as Promise<T> | undefined;
  if (!request) {
    request = fetcher()
      .then((data) => {
        cache.set(key, data);
        return data;
      })
      // A failed key is not cached, so the next use tries again.
      .finally(() => inflight.delete(key));
    inflight.set(key, request);
  }
  return request;
}

function fromCache<T>(key: string): Result<T> {
  return cache.has(key)
    ? { data: cache.get(key) as T, loading: false, error: false }
    : { data: null, loading: true, error: false };
}

export function useFetch<T>(key: string, fetcher: () => Promise<T>): Result<T> {
  // The result is stored with its key, so a result for an old key is never shown.
  const [settled, setSettled] = useState<{ key: string; result: Result<T> } | null>(null);
  // The key identifies the request; the latest fetcher is read from a ref so an
  // inline arrow function neither refetches every render nor goes stale.
  const latestFetcher = useRef(fetcher);
  useEffect(() => {
    latestFetcher.current = fetcher;
  });

  useEffect(() => {
    if (cache.has(key)) return;
    let ignore = false;
    load(key, () => latestFetcher.current())
      .then((data) => {
        if (!ignore) setSettled({ key, result: { data, loading: false, error: false } });
      })
      .catch(() => {
        if (!ignore) setSettled({ key, result: { data: null, loading: false, error: true } });
      });
    return () => {
      ignore = true;
    };
  }, [key]);

  if (cache.has(key)) return fromCache<T>(key);
  return settled && settled.key === key ? settled.result : fromCache<T>(key);
}

const fetchName = (id: number) =>
  new Promise<string>((resolve) => setTimeout(() => resolve("사용자 " + id), 500));

export default function App() {
  const [id, setId] = useState(1);
  const { data, loading, error } = useFetch("user-" + id, () => fetchName(id));

  return (
    <div>
      <button onClick={() => setId(1)}>사용자 1</button>
      <button onClick={() => setId(2)}>사용자 2</button>
      <p>{loading ? "불러오는 중..." : error ? "불러오기 실패" : data}</p>
    </div>
  );
}
`;

const scalable = `import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

type Result<T> = { data: T | null; loading: boolean; error: boolean };
type Entry = { data: unknown; loading: boolean; error: boolean };

// A tiny SWR-like store. The hook does not own the result; it subscribes to the
// entry for its key, so every component reading that key updates together.
const LOADING: Entry = { data: null, loading: true, error: false };
const entries = new Map<string, Entry>();
const inflight = new Set<string>();
const listeners = new Set<() => void>();

function setEntry(key: string, entry: Entry) {
  entries.set(key, entry);
  // Every subscriber is called, but only those whose snapshot changed re-render.
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function revalidate<T>(key: string, fetcher: () => Promise<T>) {
  // Components mounting with the same key share one request.
  if (inflight.has(key)) return;
  inflight.add(key);
  setEntry(key, LOADING);
  fetcher().then(
    (data) => {
      inflight.delete(key);
      setEntry(key, { data, loading: false, error: false });
    },
    // The error is shown to every reader, but no data is kept: the next mount retries.
    () => {
      inflight.delete(key);
      setEntry(key, { data: null, loading: false, error: true });
    }
  );
}

// Writes data for a key from outside, e.g. after a POST. Every reader updates.
export function mutate<T>(key: string, data: T) {
  setEntry(key, { data, loading: false, error: false });
}

export function useFetch<T>(key: string, fetcher: () => Promise<T>): Result<T> {
  // The snapshot is looked up by the current key, so an old key's response can
  // never show up here: no ignore flag is needed.
  const entry = useSyncExternalStore(
    subscribe,
    () => entries.get(key) ?? LOADING,
    () => LOADING
  );
  const latestFetcher = useRef(fetcher);
  // Also a layout effect, declared first, so the request below reads the new fetcher.
  useLayoutEffect(() => {
    latestFetcher.current = fetcher;
  });

  // A layout effect runs before paint, so a key whose last try failed switches to
  // loading before the old error can show; useEffect would flash it for a frame.
  useLayoutEffect(() => {
    const current = entries.get(key);
    // Nothing yet, or the last try failed. A loading entry already has a request.
    if (!current || current.error) revalidate(key, () => latestFetcher.current());
  }, [key]);

  return entry as Result<T>;
}

const fetchName = (id: number) =>
  new Promise<string>((resolve) => setTimeout(() => resolve("사용자 " + id), 500));

export default function App() {
  const [id, setId] = useState(1);
  const { data, loading, error } = useFetch("user-" + id, () => fetchName(id));

  return (
    <div>
      <button onClick={() => setId(1)}>사용자 1</button>
      <button onClick={() => setId(2)}>사용자 2</button>
      <p>{loading ? "불러오는 중..." : error ? "불러오기 실패" : data}</p>
    </div>
  );
}
`;

export const useFetch: Problem = {
  id: "use-fetch",
  title: "useFetch 훅과 캐싱",
  category: "커스텀 훅",
  minutes: 25,
  summary: "데이터를 불러오고, 같은 key 의 결과는 다시 요청하지 않는 훅을 만든다.",
  requirements: [
    "useFetch(key, fetcher) 를 export 한다. 반환값은 { data, loading, error } 다.",
    "처음 보는 key 면 fetcher 를 호출한다. 그동안 loading 은 true, data 는 null 이다.",
    "성공하면 data 에 결과가 담기고 loading 은 false 가 된다.",
    "실패하면 error 가 true, loading 은 false 가 된다. 실패한 결과는 캐시에 넣지 않는다.",
    "key 가 바뀌면 새 key 로 다시 불러온다. 불러오는 동안 이전 key 의 data 를 보여 주지 않는다.",
    "이미 성공한 key 를 다시 쓰면 fetcher 를 호출하지 않고 저장해 둔 data 를 곧바로 돌려준다.",
  ],
  starter: `import { useState } from "react";

type Result<T> = { data: T | null; loading: boolean; error: boolean };

export function useFetch<T>(key: string, fetcher: () => Promise<T>): Result<T> {
  return { data: null, loading: true, error: false };
}

// 서버 대신 쓰는 가짜 함수다. 0.5초 뒤에 이름을 돌려준다.
const fetchName = (id: number) =>
  new Promise<string>((resolve) => setTimeout(() => resolve("사용자 " + id), 500));

export default function App() {
  const [id, setId] = useState(1);
  const { data, loading, error } = useFetch("user-" + id, () => fetchName(id));

  return (
    <div>
      <button onClick={() => setId(1)}>사용자 1</button>
      <button onClick={() => setId(2)}>사용자 2</button>
      <p>{loading ? "불러오는 중..." : error ? "불러오기 실패" : data}</p>
    </div>
  );
}
`,
  tests: `import { render, screen } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import { useFetch } from "./App";

// 캐시는 테스트끼리 공유되므로 테스트마다 다른 key 를 쓴다.
let sequence = 0;
const newKey = () => "key-" + Date.now() + "-" + ++sequence;

function Probe({ k, fetcher }: { k: string; fetcher: () => Promise<string> }) {
  const { data, loading, error } = useFetch(k, fetcher);
  return <p data-testid="probe">{loading ? "loading" : error ? "error" : String(data)}</p>;
}

const probe = () => screen.getByTestId("probe").textContent;

test("처음 보는 key 는 불러오는 동안 loading 이다", () => {
  const fetcher = fn(() => new Promise<string>(() => {}));
  render(<Probe k={newKey()} fetcher={fetcher} />);
  expect(probe()).toBe("loading");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test("성공하면 data 를 돌려준다", async () => {
  render(<Probe k={newKey()} fetcher={() => Promise.resolve("hello")} />);
  await screen.findByText("hello");
});

test("실패하면 error 가 된다", async () => {
  render(<Probe k={newKey()} fetcher={() => Promise.reject(new Error("x"))} />);
  await screen.findByText("error");
});

test("key 가 바뀌면 새로 불러오고 그동안 이전 data 를 보여 주지 않는다", async () => {
  const first = fn(() => Promise.resolve("one"));
  const second = fn(() => new Promise<string>(() => {}));
  const { rerender } = render(<Probe k={newKey()} fetcher={first} />);
  await screen.findByText("one");
  rerender(<Probe k={newKey()} fetcher={second} />);
  expect(probe()).toBe("loading");
  expect(second).toHaveBeenCalledTimes(1);
});

test("성공한 key 를 다시 쓰면 fetcher 를 호출하지 않고 곧바로 data 를 돌려준다", async () => {
  const a = newKey();
  const b = newKey();
  const fetchA = fn(() => Promise.resolve("A"));
  const fetchB = fn(() => Promise.resolve("B"));
  const { rerender } = render(<Probe k={a} fetcher={fetchA} />);
  await screen.findByText("A");
  rerender(<Probe k={b} fetcher={fetchB} />);
  await screen.findByText("B");
  rerender(<Probe k={a} fetcher={fetchA} />);
  expect(probe()).toBe("A");
  expect(fetchA).toHaveBeenCalledTimes(1);
});

test("다른 컴포넌트가 같은 key 를 써도 캐시를 쓴다", async () => {
  const key = newKey();
  const fetcher = fn(() => Promise.resolve("shared"));
  const first = render(<Probe k={key} fetcher={fetcher} />);
  await screen.findByText("shared");
  first.unmount();
  render(<Probe k={key} fetcher={fetcher} />);
  expect(probe()).toBe("shared");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test("실패한 key 는 캐시하지 않아 다시 요청한다", async () => {
  const key = newKey();
  const failing = fn(() => Promise.reject<string>(new Error("x")));
  const first = render(<Probe k={key} fetcher={failing} />);
  await screen.findByText("error");
  first.unmount();
  const working = fn(() => Promise.resolve("recovered"));
  render(<Probe k={key} fetcher={working} />);
  await screen.findByText("recovered");
  expect(working).toHaveBeenCalledTimes(1);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 요구사항을 모두 통과시켜야 할 때. 캐시와 경쟁 상태까지 챙긴 가장 짧은 답이다.",
      points: [
        "캐시는 모듈 수준 Map 하나다. 컴포넌트가 언마운트되어도 남아서 다른 컴포넌트가 같은 key 를 쓰면 바로 꺼낸다.",
        "캐시는 렌더 중에 읽는다. 이펙트에서 읽으면 캐시된 key 도 첫 렌더는 loading 으로 깜빡인다.",
        "결과를 key 와 함께 state 에 두고, 이펙트 정리에서 ignore 를 켠다. key 를 빨리 바꿔도 늦게 온 이전 응답이 화면을 덮지 않는다.",
        "같은 key 를 동시에 요청하면 두 번 나간다. StrictMode 개발 모드에서도 두 번 보인다. 면접에서는 '진행 중인 요청을 Map 에 두면 합칠 수 있다'고 말로 짚는다.",
        "fetcher 는 deps 에서 뺐다. 인라인 함수라 넣으면 매 렌더 다시 요청한다. 이유를 주석으로 남겨 의도한 생략임을 보인다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '같은 key 를 여러 곳에서 동시에 쓰면요?'라는 질문이 나올 때.",
      points: [
        "진행 중인 요청을 inflight Map 에 둔다. 같은 key 로 동시에 마운트한 컴포넌트들이 요청 하나를 나눠 쓰고, StrictMode 의 이중 이펙트도 요청 하나로 끝난다.",
        "fetcher 는 ref 에 최신 값을 두고 읽는다. deps 는 key 하나라 인라인 함수를 넘겨도 다시 요청하지 않고, 오래된 fetcher 를 부르지도 않는다.",
        "실패하면 inflight 에서만 지우고 캐시에는 넣지 않는다. 다음에 같은 key 를 쓰면 다시 요청한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "목록에서 수정한 데이터를 상세 화면에도 바로 반영해야 하는 것처럼, 같은 key 를 읽는 컴포넌트들이 함께 바뀌어야 할 때.",
      points: [
        "결과를 컴포넌트 state 가 아니라 모듈 store 에 두고 useSyncExternalStore 로 구독한다. mutate(key, data) 한 번에 그 key 를 읽는 모든 화면이 바뀐다.",
        "스냅샷을 현재 key 로 찾기 때문에 이전 key 의 응답이 섞일 수 없다. ignore 플래그가 필요 없어진다.",
        "실패는 지금 보고 있는 화면들에 에러로 알리고, 데이터는 남기지 않는다. 다시 마운트하면 그리기 전에(useLayoutEffect) 다시 요청해서 지난 에러가 비치지 않는다.",
        "지금 과한 이유: 화면 하나가 key 하나를 읽는 요구사항이라 store, 구독, mutate 가 늘린 코드만큼 얻는 게 없다.",
        "+ 로 바뀌는 조건: 여러 화면이 같은 데이터를 읽고 수정 후 반영, 포커스 시 재검증, 캐시 만료가 필요해질 때. 그 단계면 직접 만들지 말고 TanStack Query 나 SWR 을 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "실무라면 이 훅을 직접 만들지 않고 TanStack Query 나 SWR 을 쓰지 않나요?",
      answer:
        "쓴다. 직접 만든 훅에는 캐시 만료, 포커스 시 재검증, 재시도, 수정 후 무효화, 메모리 정리가 없고, 이걸 다 만들면 결국 그 라이브러리를 다시 짜게 된다. 이 문제는 그 라이브러리가 안에서 무엇을 해 주는지(키 기반 캐시, 요청 합치기, 경쟁 상태 처리) 아는지를 보는 것이다. 화면 하나에서 한 번 불러오고 끝나는 정도라면 의존성 없이 이 정도 훅으로 충분하다.",
    },
    {
      question: "key 를 빠르게 바꾸면 늦게 도착한 이전 응답이 화면을 덮지 않나요?",
      answer:
        "덮지 않는다. 두 가지로 막는다. 이펙트 정리에서 ignore 를 켜서 떠난 key 의 응답은 setState 하지 않고, 결과를 key 와 함께 저장해서 렌더할 때 현재 key 와 다르면 쓰지 않는다. 응답 자체는 캐시에 넣어서 그 key 로 돌아오면 바로 보여 준다. 확장 대비 답안은 스냅샷을 현재 key 로 찾기 때문에 구조상 섞일 수 없다.",
    },
    {
      question: "AbortController 로 이전 요청을 취소하지 않는 이유는?",
      answer:
        "요청을 여러 컴포넌트가 나눠 쓰기 때문이다. 한 컴포넌트가 떠난다고 취소하면 같은 요청을 기다리던 다른 컴포넌트까지 실패한다. 게다가 떠난 key 의 응답도 캐시에 넣어 두면 쓸모가 있다. 검색어 자동완성처럼 요청을 한 곳만 쓰고 이전 결과가 쓸모없으면 취소가 맞고, 공유 요청이라면 구독자 수를 세다가 0 이 될 때 abort 한다.",
    },
    {
      question: "fetcher 를 useEffect deps 에 넣지 않은 이유는? useCallback 으로 감싸게 하면 되지 않나요?",
      answer:
        "부르는 쪽이 대부분 () => fetchName(id) 처럼 인라인으로 넘겨서, deps 에 넣으면 매 렌더 다시 요청한다. 사용하는 쪽에 useCallback 을 강요하면 하나만 빠뜨려도 무한 요청이 된다. 요청을 구분하는 건 key 이므로 deps 는 key 만 두고, fetcher 는 ref 로 최신 값을 읽는다. React 19.2 이상이면 useEffectEvent 가 같은 역할을 한다.",
    },
    {
      question: "캐시가 계속 쌓이기만 하는데 괜찮나요?",
      answer:
        "이 문제 범위에서는 괜찮지만 오래 켜 두는 앱에서는 문제다. 데이터가 바뀌어도 새로 받지 않고, 메모리도 계속 늘어난다. 항목마다 저장 시각을 두고 일정 시간이 지나면 다시 요청하거나(staleTime), 구독자가 없는 key 를 일정 시간 뒤 지운다(gcTime). 이 두 개가 필요해지면 TanStack Query 로 넘어갈 시점이다.",
    },
  ],
};
