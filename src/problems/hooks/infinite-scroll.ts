import type { Problem } from "../types";

export const infiniteScroll: Problem = {
  id: "infinite-scroll",
  title: "IntersectionObserver 무한 스크롤",
  category: "이펙트와 비동기",
  minutes: 25,
  summary: "목록 끝의 감시 요소가 보이면 다음 페이지를 불러오는 무한 스크롤을 만든다.",
  requirements: [
    "App 은 loadPage(page) 를 props 로 받는다. page 는 1부터 시작하고, 그 페이지의 항목(string[])으로 resolve 되는 Promise 를 돌려준다.",
    "화면에 나타나면 loadPage(1) 을 호출한다. 받은 항목은 각각 li 로 순서대로 보여 주고, 다음 페이지 항목은 뒤에 이어 붙인다.",
    '목록 아래에 data-testid="sentinel" 요소를 두고 IntersectionObserver 로 감시한다. 콜백의 entry.isIntersecting 이 true 면 다음 페이지를 불러온다.',
    '불러오는 동안에는 "불러오는 중..." 을 보여 주고, 그 사이에 다시 보여도 중복 요청하지 않는다.',
    '빈 배열이 오면 더 이상 불러오지 않고 "마지막입니다" 를 보여 준다.',
    "화면에서 사라지면 observer 를 disconnect 한다.",
  ],
  starter: `import { useState } from "react";

type Props = { loadPage: (page: number) => Promise<string[]> };

export default function App({ loadPage }: Props) {
  const [items] = useState<string[]>([]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div data-testid="sentinel" />
    </div>
  );
}
`,
  tests: `import { render, screen, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

type Callback = (entries: { isIntersecting: boolean; target: Element }[]) => void;

// 가짜 IntersectionObserver. 테스트가 scrollToBottom() 으로 감시 중인 요소가 보인 것처럼 만든다.
const observers: FakeObserver[] = [];
class FakeObserver {
  targets: Element[] = [];
  callback: Callback;
  constructor(callback: Callback) {
    this.callback = callback;
    observers.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  unobserve(target: Element) {
    this.targets = this.targets.filter((t) => t !== target);
  }
  disconnect() {
    this.targets = [];
  }
  takeRecords() {
    return [];
  }
}

function install() {
  observers.length = 0;
  (window as any).IntersectionObserver = (globalThis as any).IntersectionObserver = FakeObserver;
}

const scrollToBottom = () =>
  act(() => {
    observers.forEach((o) => {
      if (o.targets.length) o.callback(o.targets.map((target) => ({ isIntersecting: true, target })));
    });
  });

// 페이지 요청마다 테스트가 원하는 때에 답한다.
function server() {
  const pending: ((items: string[]) => void)[] = [];
  const loadPage = fn((page: number) => new Promise<string[]>((resolve) => pending.push(resolve)));
  const respond = (items: string[]) => act(async () => pending.shift()!(items));
  return { loadPage, respond };
}

const items = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

test("나타나면 1페이지를 불러와 보여 준다", async () => {
  install();
  const { loadPage, respond } = server();
  render(<App loadPage={loadPage} />);
  expect(loadPage).toHaveBeenCalledWith(1);
  expect(screen.getByText("불러오는 중...")).toBeTruthy();
  await respond(["a", "b"]);
  expect(items()).toEqual(["a", "b"]);
  expect(screen.queryByText("불러오는 중...")).toBeNull();
});

test("sentinel 요소를 감시한다", () => {
  install();
  const { loadPage } = server();
  render(<App loadPage={loadPage} />);
  const sentinel = screen.getByTestId("sentinel");
  expect(observers.some((o) => o.targets.includes(sentinel))).toBe(true);
});

test("sentinel 이 보이면 다음 페이지를 이어 붙인다", async () => {
  install();
  const { loadPage, respond } = server();
  render(<App loadPage={loadPage} />);
  await respond(["a", "b"]);
  scrollToBottom();
  expect(loadPage).toHaveBeenCalledWith(2);
  await respond(["c"]);
  expect(items()).toEqual(["a", "b", "c"]);
  scrollToBottom();
  expect(loadPage).toHaveBeenCalledWith(3);
});

test("불러오는 중에는 다시 보여도 중복 요청하지 않는다", async () => {
  install();
  const { loadPage, respond } = server();
  render(<App loadPage={loadPage} />);
  scrollToBottom();
  scrollToBottom();
  expect(loadPage).toHaveBeenCalledTimes(1);
  await respond(["a"]);
  scrollToBottom();
  scrollToBottom();
  expect(loadPage).toHaveBeenCalledTimes(2);
});

test("빈 배열이 오면 멈추고 마지막입니다를 보여 준다", async () => {
  install();
  const { loadPage, respond } = server();
  render(<App loadPage={loadPage} />);
  await respond(["a"]);
  scrollToBottom();
  await respond([]);
  expect(screen.getByText("마지막입니다")).toBeTruthy();
  scrollToBottom();
  expect(loadPage).toHaveBeenCalledTimes(2);
  expect(items()).toEqual(["a"]);
});

test("사라지면 observer 를 정리한다", async () => {
  install();
  const { loadPage, respond } = server();
  const { unmount } = render(<App loadPage={loadPage} />);
  await respond(["a"]);
  unmount();
  expect(observers.every((o) => o.targets.length === 0)).toBe(true);
});
`,
  solution: `import { useCallback, useEffect, useRef, useState } from "react";

type Props = { loadPage: (page: number) => Promise<string[]> };

export default function App({ loadPage }: Props) {
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  // observer 콜백은 처음 만든 함수를 계속 쓰므로 바뀌는 값은 ref 에 둔다.
  const page = useRef(0);
  const busy = useRef(false);
  const finished = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const loadNext = useCallback(async () => {
    if (busy.current || finished.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const next = page.current + 1;
      const result = await loadPage(next);
      page.current = next;
      if (result.length === 0) {
        finished.current = true;
        setDone(true);
      } else {
        setItems((prev) => [...prev, ...result]);
      }
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [loadPage]);

  useEffect(() => {
    loadNext();
  }, [loadNext]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadNext();
    });
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loadNext]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {loading && <p>불러오는 중...</p>}
      {done && <p>마지막입니다</p>}
      <div ref={sentinel} data-testid="sentinel" />
    </div>
  );
}
`,
};
