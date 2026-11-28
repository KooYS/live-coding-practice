import type { Problem } from "../types";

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
  solution: `import { useEffect, useState } from "react";

const WORDS = ["react", "redux", "remix", "router", "rust", "ruby"];

const defaultSearch = (query: string): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 400)
  );

type Props = { search?: (query: string) => Promise<string[]> };

export default function App({ search = defaultSearch }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    if (query === "") {
      setResults([]);
      return;
    }
    // Typing again within 300ms cancels the timer; a slow old response is ignored.
    let ignore = false;
    const id = setTimeout(() => {
      search(query).then((found) => {
        if (!ignore) setResults(found);
      });
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [query, search]);

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul>
        {results.map((result) => (
          <li key={result}>{result}</li>
        ))}
      </ul>
    </div>
  );
}
`,
};
