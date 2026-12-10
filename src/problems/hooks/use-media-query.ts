import type { Problem } from "../types";

export const useMediaQueryProblem: Problem = {
  id: "use-media-query",
  title: "useMediaQuery 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "window.matchMedia 를 구독해 미디어 쿼리가 맞는지 돌려주는 훅을 만든다.",
  requirements: [
    "useMediaQuery(query) 를 named export 한다. 반환값은 boolean 이다.",
    "처음 렌더부터 window.matchMedia(query).matches 값을 돌려준다.",
    'matchMedia 가 돌려준 객체에 addEventListener("change", ...) 로 구독하고, 이벤트의 matches 로 값을 바꾼다.',
    "컴포넌트가 사라지면 removeEventListener 로 구독을 푼다.",
    "query 가 바뀌면 이전 구독을 풀고 새 query 로 다시 구독한다.",
  ],
  starter: `export function useMediaQuery(query: string): boolean {
  return false;
}

export default function App() {
  const isMobile = useMediaQuery("(max-width: 600px)");
  return <p>{isMobile ? "모바일 화면" : "넓은 화면"}</p>;
}
`,
  tests: `import { render, screen, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import { useMediaQuery } from "./App";

type Listener = (event: { matches: boolean }) => void;

// 가짜 matchMedia 를 설치한다. change(true) 로 화면 크기가 바뀐 것처럼 만든다.
function installMatchMedia(initial: boolean) {
  const state = { matches: initial };
  const listeners = new Set<Listener>();
  const matchMedia = fn((query: string) => ({
    media: query,
    get matches() {
      return state.matches;
    },
    addEventListener: (type: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (type: string, listener: Listener) => listeners.delete(listener),
  }));
  (window as any).matchMedia = (globalThis as any).matchMedia = matchMedia;
  const change = (matches: boolean) =>
    act(() => {
      state.matches = matches;
      listeners.forEach((listener) => listener({ matches }));
    });
  return { matchMedia, listeners, change };
}

function Probe({ query }: { query: string }) {
  return <p data-testid="probe">{String(useMediaQuery(query))}</p>;
}

const probe = () => screen.getByTestId("probe").textContent;

test("처음 렌더부터 matches 값을 돌려준다", () => {
  installMatchMedia(true);
  render(<Probe query="(max-width: 600px)" />);
  expect(probe()).toBe("true");
});

test("넘긴 query 로 matchMedia 를 호출한다", () => {
  const { matchMedia } = installMatchMedia(false);
  render(<Probe query="(max-width: 600px)" />);
  expect(probe()).toBe("false");
  expect(matchMedia).toHaveBeenCalledWith("(max-width: 600px)");
});

test("change 이벤트가 오면 값이 바뀐다", () => {
  const { change } = installMatchMedia(false);
  render(<Probe query="(max-width: 600px)" />);
  change(true);
  expect(probe()).toBe("true");
  change(false);
  expect(probe()).toBe("false");
});

test("사라지면 구독을 푼다", () => {
  const { listeners } = installMatchMedia(false);
  const { unmount } = render(<Probe query="(max-width: 600px)" />);
  expect(listeners.size).toBe(1);
  unmount();
  expect(listeners.size).toBe(0);
});

test("query 가 바뀌면 새 query 로 다시 구독한다", () => {
  const { matchMedia, listeners } = installMatchMedia(false);
  const { rerender } = render(<Probe query="(max-width: 600px)" />);
  rerender(<Probe query="(min-width: 1200px)" />);
  expect(matchMedia).toHaveBeenCalledWith("(min-width: 1200px)");
  expect(listeners.size).toBe(1);
});
`,
  solution: `import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    setMatches(list.matches);
    const onChange = (event: { matches: boolean }) => setMatches(event.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export default function App() {
  const isMobile = useMediaQuery("(max-width: 600px)");
  return <p>{isMobile ? "모바일 화면" : "넓은 화면"}</p>;
}
`,
};
