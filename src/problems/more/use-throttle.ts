import type { Problem } from "../types";

const quick = `import { useCallback, useEffect, useRef, useState } from "react";

export function useThrottle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  // Refs, not state: changing them must not re-render, and the returned function reads the latest value.
  const latest = useRef(fn);
  const lastRun = useRef(-Infinity);

  // Keep the newest fn without changing the identity of the returned function.
  useEffect(() => {
    latest.current = fn;
  }, [fn]);

  return useCallback(
    (...args: A) => {
      const now = Date.now();
      if (now - lastRun.current < ms) return;
      lastRun.current = now;
      latest.current(...args);
    },
    [ms]
  );
}

export default function App() {
  const [count, setCount] = useState(0);
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button onClick={() => increase()}>클릭</button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`;

const practical = `import { useCallback, useLayoutEffect, useRef, useState } from "react";

export function useThrottle<A extends unknown[]>(fn: (...args: A) => void, ms: number): (...args: A) => void {
  const latest = useRef(fn);
  // null = never run. -Infinity works too, but null says it out loud.
  const lastRun = useRef<number | null>(null);

  // Layout effect, not a passive effect: a passive effect can run after the browser paints,
  // and a click in that gap would call the previous fn. Refs are not written during render.
  useLayoutEffect(() => {
    latest.current = fn;
  }, [fn]);

  // Stable identity: safe to pass to memoized children or to an effect's dependency list.
  return useCallback(
    (...args: A) => {
      // Date.now(), not performance.now(): the checks fake Date.now. In an app either works for this.
      const now = Date.now();
      if (lastRun.current !== null && now - lastRun.current < ms) return;
      lastRun.current = now;
      latest.current(...args);
    },
    [ms]
  );
}

export default function App() {
  const [count, setCount] = useState(0);
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button type="button" onClick={() => increase()}>
        클릭
      </button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`;

const scalable = `import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type Options = {
  /** Run on the first call of a window. */
  leading?: boolean;
  /** Run once more at the end of the window with the newest arguments, if calls were dropped. */
  trailing?: boolean;
};

export function useThrottle<A extends unknown[]>(
  fn: (...args: A) => void,
  ms: number,
  { leading = true, trailing = false }: Options = {}
): (...args: A) => void {
  const latest = useRef(fn);
  const lastRun = useRef(-Infinity);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgs = useRef<A | null>(null);

  useLayoutEffect(() => {
    latest.current = fn;
  }, [fn]);

  const run = useCallback((args: A) => {
    lastRun.current = Date.now();
    pendingArgs.current = null;
    latest.current(...args);
  }, []);

  // Drops a scheduled trailing call.
  const cancel = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    pendingArgs.current = null;
  }, []);

  // A trailing call must not fire after unmount and update a component that is gone.
  useEffect(() => cancel, [cancel]);

  return useCallback(
    (...args: A) => {
      const now = Date.now();
      if (now - lastRun.current >= ms && timer.current === null) {
        if (leading) {
          run(args);
          return;
        }
        // Without a leading call the window starts at the first call.
        lastRun.current = now;
      }
      if (!trailing) return;
      // The newest arguments win: for scroll or resize, the last position is the one that matters.
      pendingArgs.current = args;
      if (timer.current === null) {
        timer.current = setTimeout(() => {
          timer.current = null;
          if (pendingArgs.current) run(pendingArgs.current);
        }, ms - (now - lastRun.current));
      }
    },
    [ms, leading, trailing, run]
  );
}

export default function App() {
  const [count, setCount] = useState(0);
  // Defaults (leading only) match the requirement: extra clicks inside the window are dropped.
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button type="button" onClick={() => increase()}>
        클릭
      </button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`;

export const useThrottle: Problem = {
  id: "use-throttle",
  title: "useThrottle 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "정해진 시간에 한 번만 실행되게 하는 쓰로틀 훅을 만든다.",
  requirements: [
    "useThrottle(fn, ms) 를 export 한다. 반환값은 fn 과 같은 인자를 받는 함수다.",
    "반환된 함수를 처음 부르면 fn 을 곧바로, 받은 인자 그대로 실행한다.",
    "fn 을 실행한 뒤 ms 밀리초가 지나기 전의 호출은 무시한다.",
    "ms 밀리초가 지나면 다시 실행할 수 있다.",
    "컴포넌트가 다시 렌더링되어 fn 이 바뀌면, 그다음 실행부터는 새 fn 을 쓴다.",
    'App 에는 "클릭" 버튼이 있고, 1초에 한 번만 data-testid="count" 의 숫자가 1 오른다.',
  ],
  reference: {
    label: "MDN: Throttle",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/Throttle",
  },
  starter: `import { useState } from "react";

export function useThrottle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  return (...args: A) => fn(...args);
}

export default function App() {
  const [count, setCount] = useState(0);
  const increase = useThrottle(() => setCount((value) => value + 1), 1000);

  return (
    <div>
      <button onClick={() => increase()}>클릭</button>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import App, { useThrottle } from "./App";

function Probe({ onFire }: { onFire: (value: string) => void }) {
  const throttled = useThrottle(onFire, 1000);
  return <button onClick={() => throttled("x")}>go</button>;
}

const go = () => fireEvent.click(screen.getByRole("button", { name: "go" }));
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음 호출은 받은 인자 그대로 곧바로 실행한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  expect(onFire).toHaveBeenCalledTimes(1);
  expect(onFire).toHaveBeenCalledWith("x");
});

test("ms 가 지나기 전의 호출은 무시한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  wait(500);
  go();
  wait(499);
  go();
  expect(onFire).toHaveBeenCalledTimes(1);
});

test("ms 가 지나면 다시 실행한다", () => {
  useFakeTimers();
  const onFire = fn();
  render(<Probe onFire={onFire} />);
  go();
  wait(1000);
  go();
  expect(onFire).toHaveBeenCalledTimes(2);
  wait(1000);
  go();
  expect(onFire).toHaveBeenCalledTimes(3);
});

test("fn 이 바뀌면 그다음 실행부터 새 fn 을 쓴다", () => {
  useFakeTimers();
  const before = fn();
  const after = fn();
  const { rerender } = render(<Probe onFire={before} />);
  go();
  rerender(<Probe onFire={after} />);
  go();
  expect(after).toHaveBeenCalledTimes(0);
  wait(1000);
  go();
  expect(before).toHaveBeenCalledTimes(1);
  expect(after).toHaveBeenCalledTimes(1);
});

test("App 의 숫자는 1초에 한 번만 오른다", () => {
  useFakeTimers();
  render(<App />);
  const button = screen.getByRole("button", { name: "클릭" });
  const count = () => screen.getByTestId("count").textContent;
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.click(button);
  expect(count()).toBe("1");
  wait(1000);
  fireEvent.click(button);
  expect(count()).toBe("2");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 다섯 가지 테스트를 통과시켜야 할 때. 면접 첫 답안으로 무난하다.",
      points: [
        "마지막 실행 시각은 ref 에 둔다. 바뀌어도 다시 렌더할 필요가 없고, 렌더 사이에 값이 유지되어야 한다.",
        "최신 fn 은 ref 에 담아 이펙트에서 갱신한다. 반환 함수는 useCallback 으로 고정되고, 호출할 때 latest.current 를 읽어서 fn 이 바뀌면 다음 실행부터 새 fn 을 쓴다.",
        "시간은 Date.now() 로 비교한다. 타이머를 쓰지 않아서 정리할 것이 없다.",
        "한계: useEffect 는 화면을 그린 뒤에 돌 수 있어서, 그 짧은 틈에 들어온 호출은 이전 fn 을 부른다. 면접에서는 'useLayoutEffect 로 바꾸면 틈이 없다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "시간이 남았을 때, 또는 '이 훅을 실제 핸들러에 그대로 써도 되나요?'라는 질문이 나올 때.",
      points: [
        "최신 fn 을 useLayoutEffect 에서 갱신한다. 화면을 그리기 전에 실행되어 이전 fn 이 불릴 틈이 없다. 렌더 중에는 ref 를 쓰지 않아 React 규칙도 지킨다.",
        "반환 함수는 ms 가 바뀔 때만 새로 만들어진다. memo 자식에 넘기거나 이펙트 의존성에 넣어도 쓸데없이 다시 돌지 않는다.",
        "'아직 실행한 적 없음'을 null 로 표현한다. -Infinity 도 동작하지만 의도가 바로 읽힌다.",
        "반환 타입을 적어서 훅을 쓰는 쪽이 시그니처만 보고 받는 함수의 모양을 안다. 버튼에는 type=\"button\" 을 적는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "스크롤, 리사이즈, 드래그처럼 마지막 값을 놓치면 안 되는 이벤트에도 같은 훅을 써야 할 때.",
      points: [
        "leading, trailing 옵션을 받는다. 기본값은 요구사항대로 leading 만이다. trailing 을 켜면 창 안에서 버린 호출 중 마지막 인자로 창이 끝날 때 한 번 더 실행한다.",
        "trailing 실행은 남은 시간(ms - 지난 시간)만큼만 기다린다. 창마다 실행이 한 번을 넘지 않는다.",
        "예약된 trailing 실행은 언마운트할 때 취소한다. 사라진 화면의 일을 뒤늦게 하지 않는다.",
        "지금 과한 이유: 요구사항은 '창 안의 호출은 버린다' 하나다. 타이머와 옵션 조합이 늘어 확인할 경우가 네 배가 된다.",
        "+ 로 바뀌는 조건: 스크롤 위치처럼 마지막 값이 중요한 곳에 쓸 때. 그때는 직접 짜기보다 lodash 나 es-toolkit 의 throttle 을 useMemo 로 한 번 만들고 최신 fn 은 ref 로 넘기는 편이 낫다. cancel, flush 까지 검증되어 있다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "throttle 과 debounce 는 어떻게 다르고 언제 무엇을 쓰나요?",
      answer:
        "throttle 은 정해진 간격마다 최대 한 번 실행한다. 호출이 계속되는 동안에도 주기적으로 실행된다. 스크롤에 따른 UI 갱신, 드래그, 연타 방지 버튼에 맞다. debounce 는 호출이 멈추고 정해진 시간이 지난 뒤 한 번 실행한다. 검색어 요청이나 입력이 끝난 뒤 저장처럼 마지막 값만 중요할 때 쓴다. 연타 방지 버튼에 기본(trailing) debounce 를 쓰면 첫 클릭이 바로 반응하지 않는다.",
    },
    {
      question: "fn 을 useCallback 의존성에 넣으면 안 되나요?",
      answer:
        "부모는 보통 렌더마다 새 화살표 함수를 넘기므로 반환 함수도 매번 새로 만들어진다. lastRun 이 ref 라서 쓰로틀 자체는 유지되지만, 반환 함수를 이펙트 의존성에 넣은 쪽은 매 렌더 이펙트가 다시 돌고 memo 자식은 매번 다시 렌더된다. 마지막 실행 시각을 useCallback 안의 클로저 변수로 두는 구현이라면 매 렌더 초기화되어 쓰로틀이 아예 깨진다. 최신 fn 은 ref 로 읽고 반환 함수는 고정하는 것이 이 패턴의 핵심이다.",
    },
    {
      question: "렌더 중에 latest.current = fn 을 바로 쓰면 더 간단하지 않나요?",
      answer:
        "대부분 동작은 하지만 React 규칙 위반이다. 렌더는 순수해야 하고, 동시 렌더링에서는 렌더 결과가 화면에 반영되지 않고 버려질 수 있다. 버려진 렌더의 fn 이 ref 에 남으면 커밋되지 않은 props 로 실행된다. 그래서 커밋 뒤에 도는 이펙트에서 쓴다. eslint-plugin-react-hooks 의 refs 규칙도 이것을 잡는다.",
    },
    {
      question: "React 19 의 useEffectEvent 를 쓰면 되지 않나요?",
      answer:
        "useEffectEvent 로 만든 함수는 이펙트 안에서만 부를 수 있고, 다른 컴포넌트나 훅에 넘기면 안 된다. 쓰로틀 함수는 클릭 핸들러에서 부르고 반환값으로 밖에 넘기므로 맞지 않는다. 그래서 'ref 에 최신 fn 을 담는' 패턴을 직접 쓴다.",
    },
    {
      question: "시각 비교 대신 setTimeout 으로 잠금 플래그를 풀어도 되나요?",
      answer:
        "된다. 실행할 때 플래그를 켜고 setTimeout(ms) 으로 끄는 방식이다. 다만 타이머를 쓰면 언마운트할 때 정리해야 하고, 백그라운드 탭에서는 타이머가 늦게 와서 잠금이 ms 보다 길어질 수 있다. 시각 비교는 정리할 것이 없고 간격이 정확하다. 타이머는 trailing 실행이 필요할 때만 쓴다.",
    },
  ],
};
