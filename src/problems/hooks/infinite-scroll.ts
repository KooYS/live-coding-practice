import type { Problem } from "../types";

const quick = `import { useEffect, useRef, useState } from "react";

type Props = { loadPage: (page: number) => Promise<string[]> };

export default function App({ loadPage }: Props) {
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  // observer 콜백은 이펙트가 돌 때 만든 함수를 계속 쓴다. state 는 그 시점 값에 멈춰 있으므로
  // 콜백이 읽어야 하는 값은 ref 에 둔다.
  const page = useRef(0);
  const busy = useRef(false);
  const finished = useRef(false);
  // 부모가 인라인 함수를 넘겨도 이펙트가 다시 돌지 않도록 최신 loadPage 를 ref 로 읽는다.
  const latestLoadPage = useRef(loadPage);
  useEffect(() => {
    latestLoadPage.current = loadPage;
  });

  useEffect(() => {
    async function loadNext() {
      if (busy.current || finished.current) return;
      busy.current = true;
      setLoading(true);
      try {
        const result = await latestLoadPage.current(page.current + 1);
        page.current += 1;
        if (result.length === 0) {
          finished.current = true;
          setDone(true);
        } else {
          setItems((prev) => [...prev, ...result]);
        }
      } catch {
        // 에러 화면은 생략했다. busy 를 풀어 두므로 다음에 보일 때 다시 시도한다.
      } finally {
        busy.current = false;
        setLoading(false);
      }
    }

    // 첫 페이지 요청을 시작하고, 같은 함수를 observer 에도 넘긴다.
    loadNext();
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadNext();
    });
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, []);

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
`;

const practical = `import { useCallback, useEffect, useRef, useState } from "react";

type Props = { loadPage: (page: number) => Promise<string[]> };

export default function App({ loadPage }: Props) {
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  // observer 콜백은 처음 만든 함수를 계속 쓰므로 바뀌는 값은 ref 에 둔다.
  const page = useRef(0);
  const busy = useRef(false);
  const finished = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const observer = useRef<IntersectionObserver | null>(null);
  // 부모가 loadPage 를 인라인 함수로 넘겨도 loadNext 가 바뀌지 않도록 최신 함수를 ref 에 둔다.
  // (loadNext 가 바뀌면 아래 이펙트가 다시 돌아 다음 페이지를 저절로 부른다.)
  const latestLoadPage = useRef(loadPage);
  useEffect(() => {
    latestLoadPage.current = loadPage;
  });

  const loadNext = useCallback(async () => {
    if (busy.current || finished.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const next = page.current + 1;
      const result = await latestLoadPage.current(next);
      // 성공했을 때만 페이지를 올린다. 실패하면 같은 페이지를 다시 요청한다.
      page.current = next;
      if (result.length === 0) {
        finished.current = true;
        setDone(true);
      } else {
        setItems((prev) => [...prev, ...result]);
      }
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setLoading(false);
      // observer 는 보이는 상태가 "바뀔 때만" 알린다. 한 페이지가 화면을 다 채우지 못해
      // sentinel 이 계속 보이면 다시 알리지 않으므로, 다시 감시를 걸어 지금 상태를 받는다.
      const el = sentinel.current;
      if (el && observer.current && !finished.current) {
        observer.current.unobserve(el);
        observer.current.observe(el);
      }
    }
  }, []);

  useEffect(() => {
    // 마운트 때 첫 페이지 요청을 시작한다. 여기서 켜는 loading 은 외부 요청의 시작이라
    // "이펙트 안 setState" 규칙의 예외에 해당한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNext();
  }, [loadNext]);

  useEffect(() => {
    const o = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadNext();
    });
    observer.current = o;
    if (sentinel.current) o.observe(sentinel.current);
    return () => o.disconnect();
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
      {failed && (
        <p role="alert">
          불러오지 못했습니다 <button onClick={loadNext}>다시 시도</button>
        </p>
      )}
      <div ref={sentinel} data-testid="sentinel" />
    </div>
  );
}
`;

const scalable = `import { useCallback, useEffect, useReducer, useRef } from "react";

type Props = { loadPage: (page: number) => Promise<string[]> };

type Status = "loading" | "idle" | "error" | "done";
type State<T> = { items: T[]; page: number; status: Status };
type Action<T> = { type: "start" } | { type: "success"; items: T[] } | { type: "failure" };

// 상태 전이를 한 곳에 모은다. loading, done, error 가 하나의 status 라서
// "불러오는 중인데 끝남" 같은 조합이 생기지 않는다.
function reducer<T>(state: State<T>, action: Action<T>): State<T> {
  switch (action.type) {
    case "start":
      return { ...state, status: "loading" };
    case "success":
      return action.items.length === 0
        ? { ...state, status: "done" }
        : { items: [...state.items, ...action.items], page: state.page + 1, status: "idle" };
    case "failure":
      return { ...state, status: "error" };
  }
}

// 페이지 상태와 요청만 맡는다. 무엇이 다음 페이지를 부르는지(스크롤, 버튼)는 모른다.
function useInfiniteList<T>(loadPage: (page: number) => Promise<T[]>) {
  // 첫 요청은 마운트하자마자 나가므로 처음부터 loading 으로 둔다.
  // 그래서 마운트 이펙트 안에서 setState 할 필요가 없다.
  const initialState: State<T> = { items: [], page: 0, status: "loading" };
  const [state, dispatch] = useReducer(reducer, initialState);
  // dispatch 는 다음 렌더에야 반영되므로, 같은 순간에 두 번 불리는 것은 ref 로 막는다.
  const busy = useRef(false);
  const latestLoadPage = useRef(loadPage);
  useEffect(() => {
    latestLoadPage.current = loadPage;
  });

  const request = useCallback(async (page: number) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const items = await latestLoadPage.current(page);
      dispatch({ type: "success", items });
    } catch {
      dispatch({ type: "failure" });
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    request(1);
  }, [request]);

  const loadMore = () => {
    if (state.status !== "idle" || busy.current) return;
    dispatch({ type: "start" });
    request(state.page + 1);
  };
  const retry = () => {
    if (busy.current) return;
    dispatch({ type: "start" });
    request(state.page + 1);
  };

  return { items: state.items, status: state.status, loadMore, retry };
}

// 요소가 보이면 onVisible 을 부른다. 무한 스크롤 말고도 지연 로딩, 노출 로그에 그대로 쓴다.
// resetKey 가 바뀌면 observer 를 새로 만든다. 새 observer 는 지금 보이는지를 한 번 알려 주므로,
// 한 페이지가 화면을 다 못 채워 sentinel 이 계속 보여도 다음 페이지를 부른다.
function useIntersection(
  target: React.RefObject<Element | null>,
  onVisible: () => void,
  { enabled, resetKey }: { enabled: boolean; resetKey: unknown }
) {
  const latest = useRef(onVisible);
  useEffect(() => {
    latest.current = onVisible;
  });

  useEffect(() => {
    const el = target.current;
    if (!enabled || !el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) latest.current();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, enabled, resetKey]);
}

export default function App({ loadPage }: Props) {
  const { items, status, loadMore, retry } = useInfiniteList(loadPage);
  const sentinel = useRef<HTMLDivElement>(null);
  useIntersection(sentinel, loadMore, { enabled: status !== "done", resetKey: items.length });

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {status === "loading" && <p>불러오는 중...</p>}
      {status === "done" && <p>마지막입니다</p>}
      {status === "error" && (
        <p role="alert">
          불러오지 못했습니다 <button onClick={retry}>다시 시도</button>
        </p>
      )}
      <div ref={sentinel} data-testid="sentinel" />
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 요구사항을 모두 통과시켜야 할 때. 이펙트 하나에 첫 요청과 observer 를 함께 둔 가장 짧은 답이다.",
      points: [
        "page, busy, finished 는 ref 에 둔다. observer 콜백은 이펙트가 돌 때 만든 함수라 state 를 읽으면 처음 값에 멈춰 있다.",
        "busy ref 로 중복 요청을 막는다. setLoading(true) 는 다음 렌더에야 반영되어, 같은 순간에 두 번 보이면 state 로는 막지 못한다.",
        "loadPage 는 ref 로 읽고 이펙트 deps 는 비워 둔다. 부모가 인라인 함수를 넘겨도 observer 를 다시 만들거나 다음 페이지를 저절로 부르지 않는다.",
        "에러 화면과 '첫 페이지가 화면을 다 못 채우는 경우'는 뺐다. 면접에서는 '실패 시 다시 시도 버튼, 그리고 로드 후 sentinel 을 다시 감시해야 한다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '네트워크가 끊기면요?', '첫 페이지가 짧으면요?'라는 질문이 나올 때.",
      points: [
        "실패하면 role=\"alert\" 로 알리고 다시 시도 버튼을 둔다. 페이지 번호는 성공했을 때만 올려서 같은 페이지를 다시 부른다.",
        "로드가 끝나면 sentinel 을 unobserve 후 다시 observe 한다. observer 는 보이는 상태가 바뀔 때만 알려서, 첫 페이지가 짧아 sentinel 이 계속 보이면 거기서 멈추기 때문이다.",
        "loadNext 는 빈 deps 의 useCallback 으로 만들고 loadPage 는 ref 로 읽는다. loadNext 가 안정적이라 observer 이펙트가 다시 돌지 않는다.",
        "첫 요청 이펙트의 eslint-disable 은 이유를 주석으로 남겼다. 외부 요청을 시작하면서 loading 을 켜는 것은 규칙이 막으려는 '파생 값 동기화'가 아니다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "같은 무한 스크롤이 여러 화면에 있거나, 이미지 지연 로딩·노출 로그처럼 '보이면 무언가 한다'는 요구가 따로 있을 때.",
      points: [
        "페이지 상태는 useInfiniteList, 화면 감시는 useIntersection 으로 나눈다. 다음 페이지를 스크롤로 부를지 버튼으로 부를지 바꿔도 목록 훅은 그대로다.",
        "loading, done, error 를 status 하나로 둔 reducer 로 관리한다. 불가능한 조합이 생기지 않고, 마운트 시점부터 status 가 loading 이라 이펙트 안 setState 가 없다.",
        "페이지가 붙을 때마다 observer 를 새로 만든다. 새 observer 는 지금 보이는지 한 번 알려 주므로 unobserve/observe 트릭 없이 '짧은 첫 페이지' 문제가 풀린다.",
        "지금 과한 이유: 화면 하나짜리 요구사항에 훅 두 개, reducer, 제네릭이 들어가 코드가 두 배가 된다.",
        "+ 로 바뀌는 조건: 무한 스크롤 화면이 두 개 이상이 되거나 감시 로직을 다른 기능에서도 쓸 때. 서버 캐시, 새로고침 후 복원, 양방향 스크롤까지 필요하면 TanStack Query 의 useInfiniteQuery 를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "scroll 이벤트로 바닥을 계산하지 않고 IntersectionObserver 를 쓴 이유는?",
      answer:
        "scroll 이벤트는 스크롤하는 동안 계속 불리고, 매번 scrollTop 과 높이를 읽어 레이아웃 계산을 강제한다. 그래서 throttle 이 필요하고, 스크롤 컨테이너가 window 인지 div 인지에 따라 계산식도 바뀐다. IntersectionObserver 는 브라우저가 교차 여부를 계산해 상태가 바뀔 때만 알려 주고, rootMargin 으로 '바닥 200px 전'처럼 미리 불러오기도 쉽다. 아주 오래된 브라우저를 지원해야 할 때만 scroll 이벤트가 남는 선택지다.",
    },
    {
      question: "중복 요청을 loading state 가 아니라 ref 로 막는 이유는?",
      answer:
        "두 가지 이유다. observer 콜백은 이펙트가 돌 때 만든 함수라 그 안에서 읽는 state 는 그때 값에 멈춰 있다. 또 setLoading(true) 는 다음 렌더에야 반영되어, 같은 순간에 콜백이 두 번 오면 둘 다 false 를 본다. ref 는 즉시 바뀌고 어디서 읽어도 최신이다. 화면에 보여 줄 loading 은 state, 동작을 막는 잠금은 ref 로 역할을 나눈 것이다.",
    },
    {
      question: "첫 페이지가 10개뿐이라 화면을 다 채우지 못하면 어떻게 되나요?",
      answer:
        "sentinel 이 처음부터 계속 보이는 상태라 observer 가 다시 알려 주지 않고, 사용자는 스크롤할 수도 없어서 거기서 멈춘다. 실무 답안은 로드가 끝날 때 unobserve 후 다시 observe 해서 지금 상태를 다시 받고, 확장 대비 답안은 페이지가 붙을 때마다 observer 를 새로 만든다. 둘 다 '화면이 찰 때까지 이어서 부르는' 효과가 난다.",
    },
    {
      question: "항목이 수천 개로 늘어나면 무엇이 문제고 어떻게 하나요?",
      answer:
        "DOM 노드가 계속 늘어 스크롤과 렌더가 느려지고 메모리도 커진다. 화면에 보이는 항목만 그리는 가상화(react-window, TanStack Virtual)를 붙이고, 이때 sentinel 대신 '마지막 몇 개가 렌더되면 다음 페이지' 방식으로 바꾼다. 또 지금 key 가 항목 글자라서, offset 페이지네이션에서 중간에 글이 추가되면 같은 항목이 두 번 와서 key 가 겹친다. 실무에서는 서버 id 를 key 로 쓰고 커서 기반 페이지네이션으로 중복을 막는다.",
    },
    {
      question: "컴포넌트가 응답 전에 사라지면 정리할 것이 있나요?",
      answer:
        "observer 는 이펙트 정리에서 disconnect 한다. 응답이 늦게 와서 언마운트된 컴포넌트에 setState 하는 것은 React 18 부터 경고도 없고 무시된다. 요청 자체를 끊고 싶으면 loadPage 에 AbortSignal 을 넘기고 정리에서 abort 하면 되는데, 페이지 요청은 작고 결과를 버려도 해가 없어서 이 문제에서는 하지 않았다.",
    },
  ],
};
