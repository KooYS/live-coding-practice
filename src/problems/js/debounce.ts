import type { Problem } from "../types";

const basic = `export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A regular function, so the this of the call reaches fn.
  const debounced = function (this: unknown, ...args: A) {
    clearTimeout(timer);
    // The arrow keeps the this and args of this call: the last call wins.
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

const log = debounce((text: string) => console.log(text), 300);

export default function App() {
  return <input placeholder="입력하면 0.3초 뒤 콘솔에 찍힌다" onChange={(e) => log(e.target.value)} />;
}
`;

const practical = `type DebounceOptions = { leading?: boolean; trailing?: boolean };

export function debounce<A extends unknown[], R>(
  fn: (...args: A) => R,
  wait: number,
  { leading = false, trailing = true }: DebounceOptions = {}
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The call waiting to run. Cleared once it runs, so it never runs twice.
  let pending: { self: unknown; args: A } | undefined;
  let result: R | undefined;

  const invoke = (self: unknown, args: A) => {
    pending = undefined;
    result = fn.apply(self, args);
  };

  // Ends the wait now: runs the pending call (trailing edge) and returns the latest result.
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (trailing && pending) invoke(pending.self, pending.args);
    pending = undefined;
    return result;
  };

  const debounced = function (this: unknown, ...args: A): R | undefined {
    const isIdle = timer === undefined;
    pending = { self: this, args };
    clearTimeout(timer);
    timer = setTimeout(flush, wait);
    // leading: the first call of a burst runs at once; later calls in the burst
    // only run on the trailing edge.
    if (leading && isIdle) invoke(this, args);
    // Like lodash, the value of the last run, since this call may not have run yet.
    return result;
  };

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    pending = undefined;
  };
  debounced.flush = flush;
  debounced.pending = () => timer !== undefined;
  return debounced;
}

const log = debounce((text: string) => console.log(text), 300);

export default function App() {
  return (
    <input
      placeholder="입력하면 0.3초 뒤 콘솔에 찍힌다"
      onChange={(e) => log(e.target.value)}
      // Leaving the field sends what was typed without waiting.
      onBlur={() => log.flush()}
    />
  );
}
`;

export const jsDebounce: Problem = {
  id: "js-debounce",
  title: "debounce (cancel 포함)",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "마지막 호출 뒤 wait ms 동안 조용하면 한 번만 실행하는 debounce 를 만든다.",
  requirements: [
    "debounce(fn, wait) 를 export 한다. 반환값은 debounced 함수다.",
    "debounced 를 부르면 곧바로 실행하지 않고, 마지막 호출 뒤 wait ms 가 지나면 fn 을 한 번 실행한다.",
    "wait 안에 다시 부르면 타이머를 처음부터 다시 잰다.",
    "fn 은 마지막 호출의 인자와 this 로 실행한다.",
    "debounced.cancel() 을 부르면 기다리던 실행을 취소한다.",
  ],
  reference: { label: "lodash: _.debounce", url: "https://lodash.com/docs/#debounce" },
  starter: `export function debounce<A extends any[]>(fn: (...args: A) => void, wait: number) {
  const debounced = (...args: A) => {
    fn(...args);
  };
  debounced.cancel = () => {};
  return debounced;
}

const log = debounce((text: string) => console.log(text), 300);

export default function App() {
  return <input placeholder="입력하면 0.3초 뒤 콘솔에 찍힌다" onChange={(e) => log(e.target.value)} />;
}
`,
  tests: `import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import { debounce } from "./App";

test("곧바로 실행하지 않고 wait 뒤에 한 번 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const debounced = debounce(spy, 100);
  debounced();
  expect(spy).toHaveBeenCalledTimes(0);
  advanceTimers(99);
  expect(spy).toHaveBeenCalledTimes(0);
  advanceTimers(1);
  expect(spy).toHaveBeenCalledTimes(1);
});

test("연달아 부르면 마지막 인자로 한 번만 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const debounced = debounce(spy, 100);
  debounced("a");
  debounced("b");
  debounced("c");
  advanceTimers(100);
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith("c");
});

test("다시 부르면 타이머를 처음부터 잰다", () => {
  useFakeTimers();
  const spy = fn();
  const debounced = debounce(spy, 100);
  debounced(1);
  advanceTimers(80);
  debounced(2);
  advanceTimers(80);
  expect(spy).toHaveBeenCalledTimes(0);
  advanceTimers(20);
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith(2);
});

test("인자 여러 개와 this 를 그대로 넘긴다", () => {
  useFakeTimers();
  const seen: unknown[] = [];
  const counter = {
    name: "counter",
    log: debounce(function (this: any, a: number, b: number) {
      seen.push(this && this.name, a, b);
    }, 50),
  };
  counter.log(1, 2);
  advanceTimers(50);
  expect(seen).toEqual(["counter", 1, 2]);
});

test("cancel 하면 실행하지 않는다", () => {
  useFakeTimers();
  const spy = fn();
  const debounced = debounce(spy, 100);
  debounced();
  debounced.cancel();
  advanceTimers(200);
  expect(spy).toHaveBeenCalledTimes(0);
});

test("실행된 뒤에 다시 부르면 또 실행된다", () => {
  useFakeTimers();
  const spy = fn();
  const debounced = debounce(spy, 100);
  debounced("x");
  advanceTimers(100);
  debounced("y");
  advanceTimers(100);
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy).toHaveBeenCalledWith("y");
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항(마지막 호출, this, cancel)을 통과시켜야 할 때.",
      points: [
        "호출마다 이전 타이머를 지우고 새로 건다. 마지막 호출 뒤 wait 동안 조용해야만 실행된다.",
        "debounced 는 일반 function 이라 호출할 때의 this 를 받고, setTimeout 안의 화살표 함수가 그 this 와 args 를 fn 에 넘긴다.",
        "cancel 은 clearTimeout 한 줄이다. clearTimeout(undefined) 는 아무 일도 하지 않아 따로 검사하지 않는다.",
        "fn 의 반환값은 버린다. 실행이 나중에 일어나서 호출한 쪽에 돌려줄 수 없다. leading, flush, maxWait 은 요구사항 밖이라 뺐다고 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'첫 입력에 바로 반응하려면?', '화면을 떠날 때 남은 호출은?' 같은 질문이 나올 때. lodash debounce 의 주요 옵션을 담았다.",
      points: [
        "leading 을 켜면 쉬다가 처음 부른 호출을 곧바로 실행한다. 그 묶음의 뒤 호출들은 trailing 에서 한 번만 실행된다.",
        "flush 는 기다리지 않고 남은 호출을 지금 실행한다. 입력창을 떠나거나 페이지를 닫기 전에 저장할 때 쓴다.",
        "pending 은 타이머가 돌고 있는지 알려 준다. '저장 대기 중' 같은 표시에 쓴다.",
        "debounced 는 마지막으로 실행된 결과를 돌려준다. 이번 호출은 아직 실행 전일 수 있어서 lodash 도 같은 방식이다.",
        "maxWait(계속 입력해도 N ms 마다 한 번은 실행)은 넣지 않았다. 그게 필요하면 throttle 을 쓰는 편이 읽기 쉽다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "React 컴포넌트 안에서 debounce(fn, 300) 을 그냥 부르면 어떻게 되나요?",
      answer:
        "렌더마다 새 debounced 함수와 새 타이머 변수가 생긴다. 입력할 때마다 리렌더되니 호출이 매번 다른 debounced 로 흩어지고, 결국 입력마다 300ms 늦게 한 번씩 실행된다. useMemo 나 useRef 로 컴포넌트 수명 동안 한 번만 만들고, useEffect 정리 함수에서 cancel 을 불러 언마운트 뒤 실행을 막는다. fn 이 최신 props 를 읽어야 하면 fn 을 ref 에 두고 debounced 가 ref.current 를 부르게 한다.",
    },
    {
      question: "debounce 와 throttle 은 언제 각각 쓰나요?",
      answer:
        "debounce 는 입력이 멈춘 뒤 한 번 실행한다. 검색어 자동완성, 자동 저장, 창 크기 조절이 끝난 뒤 계산처럼 마지막 값만 의미 있을 때 쓴다. throttle 은 입력이 계속되는 동안에도 일정 간격으로 실행한다. 스크롤에 따른 UI 갱신, 드래그 중 위치 전송처럼 중간 값도 반영해야 할 때 쓴다.",
    },
    {
      question: "검색 요청에 debounce 를 걸면 응답 순서 문제도 해결되나요?",
      answer:
        "아니다. 요청 수만 줄어든다. 'ab' 요청이 'abc' 요청보다 늦게 도착하면 여전히 이전 결과가 화면을 덮는다. 응답이 올 때 현재 검색어와 같은지 확인하거나, AbortController 로 이전 요청을 취소하거나, 이펙트 정리 함수에서 ignore 플래그를 켜는 처리가 따로 필요하다.",
    },
    {
      question: "this 와 인자는 왜 마지막 호출의 것을 쓰나요?",
      answer:
        "실제로 실행되는 건 마지막 호출 하나이고 그 호출의 값이 가장 최신이기 때문이다. 검색창이라면 첫 호출 값을 쓰면 사용자가 마지막에 친 글자가 빠진다. this 는 setTimeout 콜백에서 잃기 쉬워서, debounced 를 일반 function 으로 만들고 화살표 함수로 붙잡거나 따로 저장해 apply 로 넘긴다.",
    },
    {
      question: "호출마다 clearTimeout 과 setTimeout 을 하는 게 비효율적이지 않나요?",
      answer:
        "호출이 아주 잦으면 그럴 수 있다. lodash 는 호출마다 마지막 호출 시각만 기록하고, 타이머가 끝났을 때 아직 wait 가 지나지 않았으면 남은 시간만큼 타이머를 다시 건다. 타이머 조작을 줄이는 최적화다. 면접에서는 짧고 정확한 clearTimeout 방식을 먼저 쓰고, 이 방식은 말로 덧붙인다.",
    },
  ],
};
