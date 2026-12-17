import type { Problem } from "../types";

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
  solution: `import { useEffect, useRef, useState } from "react";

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
`,
};
