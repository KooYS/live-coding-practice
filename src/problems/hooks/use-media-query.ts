import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  // 값을 그 값의 query 와 함께 둔다. query 가 바뀐 첫 렌더부터 새 query 의 값을 돌려준다.
  const [state, setState] = useState(() => ({ query, matches: window.matchMedia(query).matches }));
  if (state.query !== query) setState({ query, matches: window.matchMedia(query).matches });

  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = (event: MediaQueryListEvent) => setState({ query, matches: event.matches });
    list.addEventListener("change", onChange);
    // 등록한 그 list 에서 같은 함수를 떼어야 구독이 풀린다.
    return () => list.removeEventListener("change", onChange);
  }, [query]);

  return state.matches;
}

export default function App() {
  const isMobile = useMediaQuery("(max-width: 600px)");
  return <p>{isMobile ? "모바일 화면" : "넓은 화면"}</p>;
}
`;

const practical = `import { useCallback, useSyncExternalStore } from "react";

// serverValue: 서버 렌더링과 하이드레이션 첫 렌더에 쓸 값이다. 서버는 화면 크기를 모른다.
export function useMediaQuery(query: string, serverValue = false): boolean {
  // query 가 같으면 같은 subscribe 를 넘겨야 렌더마다 다시 구독하지 않는다.
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onStoreChange);
      return () => list.removeEventListener("change", onStoreChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    // boolean 이라 매번 새로 읽어도 같은 값이면 다시 렌더하지 않는다.
    () => window.matchMedia(query).matches,
    () => serverValue
  );
}

export default function App() {
  const isMobile = useMediaQuery("(max-width: 600px)");
  return <p>{isMobile ? "모바일 화면" : "넓은 화면"}</p>;
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "useState 와 useEffect 로 구독하는 흐름을 보여 주면서 15분 안에 끝내야 할 때.",
      points: [
        "첫 값은 useState 의 지연 초기화에서 matchMedia 로 읽는다. 첫 렌더부터 맞는 값을 그려서 깜빡이지 않는다.",
        "값을 query 와 함께 저장하고, query 가 바뀐 렌더에서 바로 새 값을 읽는다. 이펙트에서 setState 하면 옛 값으로 한 번 그린 뒤 다시 그린다.",
        "이펙트는 query 마다 구독하고, 정리 함수가 등록한 그 list 에서 같은 함수를 뗀다.",
        "서버 렌더링은 뺐다. 면접에서는 '서버에는 window 가 없어서 첫 렌더에 터진다. 실무에서는 useSyncExternalStore 의 서버 스냅샷으로 푼다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "Next.js 처럼 서버 렌더링을 하거나, 브라우저 값을 구독하는 훅의 정석을 보여 주고 싶을 때. 실무에서는 이 답을 쓴다.",
      points: [
        "matchMedia 를 외부 store 로 보고 useSyncExternalStore 로 구독한다. 상태와 이펙트를 직접 맞추지 않아서 코드가 더 짧다.",
        "구독한 직후 React 가 스냅샷을 다시 읽어 비교한다. 첫 렌더와 구독 사이에 화면 크기가 바뀌어도 놓치지 않는다. 시간 안에 답안은 이 틈의 변경을 놓친다.",
        "getServerSnapshot 이 serverValue 를 돌려준다. 서버와 하이드레이션 첫 렌더는 같은 값으로 그리고, 그 뒤 실제 값으로 다시 그려서 하이드레이션 불일치가 없다.",
        "subscribe 를 useCallback 으로 고정한다. 렌더마다 새 함수를 넘기면 React 가 매번 구독을 풀고 다시 건다.",
        "확장 대비 답안은 두지 않았다. 이 훅은 이미 store 구독이라, 키울 부분은 훅이 아니라 쓰는 쪽(브레이크포인트 상수 모음)이다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "resize 이벤트로 window.innerWidth 를 읽으면 안 되나요?",
      answer:
        "resize 는 크기가 1px 바뀔 때마다 오고, 매번 setState 하면 그만큼 렌더한다. matchMedia 의 change 는 쿼리의 참/거짓이 뒤집힐 때만 온다. 또 CSS 미디어 쿼리와 같은 규칙(줌, 스크롤바 포함 여부, prefers-color-scheme 같은 크기 외 조건)으로 판단해서 CSS 와 JS 의 기준이 어긋나지 않는다.",
    },
    {
      question: "Next.js 에서 쓰면 어떤 문제가 생기나요?",
      answer:
        "서버에는 window 가 없어서 첫 렌더에 matchMedia 를 부르면 ReferenceError 가 난다. typeof window 로 막아도 서버는 false, 클라이언트 첫 렌더는 true 로 그려서 하이드레이션 불일치가 생긴다. useSyncExternalStore 의 getServerSnapshot 은 하이드레이션 중에도 서버 값을 써서 불일치를 막는다. 그래도 서버 값으로 그렸다가 바뀌며 한 번 깜빡이므로, 레이아웃만 다르다면 JS 가 아니라 CSS 미디어 쿼리로 숨기고 보이는 편이 낫다.",
    },
    {
      question: "useSyncExternalStore 를 쓰면 무엇이 좋아지나요?",
      answer:
        "세 가지다. 구독 직후 스냅샷을 다시 확인해서 첫 렌더와 구독 사이의 변경을 놓치지 않는다. 동시성 렌더링 중 값이 바뀌어도 한 화면 안에서 컴포넌트마다 다른 값을 보는 일(tearing)이 없다. 서버 스냅샷으로 하이드레이션을 맞춘다. 대가는 getSnapshot 이 매번 같은 입력에 같은 값을 돌려줘야 한다는 규칙이다. 여기서는 boolean 이라 문제가 없지만, 객체를 새로 만들어 돌려주면 무한 렌더가 된다.",
    },
    {
      question: "이펙트에서 바로 setMatches(list.matches) 를 하면 안 되나요?",
      answer:
        "동작은 하지만 query 가 바뀐 렌더는 옛 값으로 한 번 그려지고, 이펙트가 돈 뒤 다시 그려진다. React 공식 린트(set-state-in-effect)도 이펙트 본문의 동기 setState 를 경고한다. query 가 바뀐 렌더에서 바로 맞는 값을 내려면 렌더 중에 계산하거나(시간 안에 답안), useSyncExternalStore 로 읽는다.",
    },
    {
      question: "오래된 사파리에서는 동작하나요?",
      answer:
        "사파리 13 이하의 MediaQueryList 에는 addEventListener 가 없고 addListener / removeListener 만 있다. 그 브라우저를 지원해야 하면 addEventListener 가 있는지 확인하고 없으면 addListener 로 대신한다. 지금은 지원 범위에서 빠진 경우가 대부분이라 기본 답안에는 넣지 않았다.",
    },
  ],
};
