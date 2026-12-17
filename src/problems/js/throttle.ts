import type { Problem } from "../types";

const basic = `export function throttle<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Only the last call made while waiting is kept.
  let pending: { self: unknown; args: A } | null = null;

  const endWait = () => {
    if (pending) {
      const { self, args } = pending;
      pending = null;
      fn.apply(self, args);
      // It just ran, so wait again before the next run.
      timer = setTimeout(endWait, wait);
    } else {
      timer = null;
    }
  };

  return function (this: unknown, ...args: A) {
    if (timer === null) {
      fn.apply(this, args);
      timer = setTimeout(endWait, wait);
    } else {
      pending = { self: this, args };
    }
  };
}

const onScroll = throttle(() => console.log("scroll", window.scrollY), 200);

export default function App() {
  return <div style={{ height: 120, overflow: "auto" }} onScroll={onScroll}><div style={{ height: 1000 }}>스크롤해 보세요</div></div>;
}
`;

const practical = `type ThrottleOptions = { leading?: boolean; trailing?: boolean };

export function throttle<A extends unknown[]>(
  fn: (...args: A) => void,
  wait: number,
  { leading = true, trailing = true }: ThrottleOptions = {}
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { self: unknown; args: A } | null = null;

  const endWait = () => {
    if (trailing && pending) {
      const { self, args } = pending;
      pending = null;
      fn.apply(self, args);
      timer = setTimeout(endWait, wait);
    } else {
      pending = null;
      timer = null;
    }
  };

  const throttled = function (this: unknown, ...args: A) {
    if (timer === null) {
      // leading: false skips the immediate run; the call waits for the end of the window.
      if (leading) fn.apply(this, args);
      else pending = { self: this, args };
      timer = setTimeout(endWait, wait);
    } else {
      pending = { self: this, args };
    }
  };

  // For unmount: drop the waiting call so fn never runs on a component that is gone.
  throttled.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    pending = null;
  };
  return throttled;
}

const onScroll = throttle(() => console.log("scroll", window.scrollY), 200);

export default function App() {
  return <div style={{ height: 120, overflow: "auto" }} onScroll={onScroll}><div style={{ height: 1000 }}>스크롤해 보세요</div></div>;
}
`;

export const jsThrottle: Problem = {
  id: "js-throttle",
  title: "throttle (leading + trailing)",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "wait ms 에 한 번만 실행하되, 처음 호출과 마지막 호출은 놓치지 않는 throttle 을 만든다.",
  requirements: [
    "throttle(fn, wait) 를 export 한다. 반환값은 throttled 함수다.",
    "쉬고 있을 때 부르면 곧바로 fn 을 실행하고 wait ms 동안 대기 상태가 된다.",
    "대기 중에 부른 호출은 곧바로 실행하지 않는다. 대기가 끝날 때 그중 마지막 호출의 인자로 한 번 실행한다.",
    "대기가 끝날 때 실행했다면 그때부터 다시 wait ms 동안 대기한다. 실행할 게 없었다면 쉬는 상태로 돌아간다.",
    "fn 은 그 호출의 인자와 this 로 실행한다.",
  ],
  reference: { label: "lodash: _.throttle", url: "https://lodash.com/docs/#throttle" },
  starter: `export function throttle<A extends any[]>(fn: (...args: A) => void, wait: number) {
  return (...args: A) => {};
}

const onScroll = throttle(() => console.log("scroll", window.scrollY), 200);

export default function App() {
  return <div style={{ height: 120, overflow: "auto" }} onScroll={onScroll}><div style={{ height: 1000 }}>스크롤해 보세요</div></div>;
}
`,
  tests: `import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import { throttle } from "./App";

test("처음 호출은 곧바로 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const throttled = throttle(spy, 100);
  throttled("a");
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith("a");
});

test("대기 중 호출은 대기가 끝날 때 마지막 인자로 한 번 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const throttled = throttle(spy, 100);
  throttled(1);
  throttled(2);
  throttled(3);
  expect(spy).toHaveBeenCalledTimes(1);
  advanceTimers(99);
  expect(spy).toHaveBeenCalledTimes(1);
  advanceTimers(1);
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy.calls[1]).toEqual([3]);
});

test("대기 중 호출이 없었으면 끝날 때 실행하지 않고, 다음 호출은 곧바로 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const throttled = throttle(spy, 100);
  throttled("a");
  advanceTimers(150);
  expect(spy).toHaveBeenCalledTimes(1);
  throttled("b");
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy.calls[1]).toEqual(["b"]);
});

test("끝날 때 실행했다면 다시 wait 동안 대기한다", () => {
  useFakeTimers();
  const spy = fn();
  const throttled = throttle(spy, 100);
  throttled(1);
  throttled(2);
  advanceTimers(100);
  expect(spy).toHaveBeenCalledTimes(2);
  throttled(3);
  expect(spy).toHaveBeenCalledTimes(2);
  advanceTimers(100);
  expect(spy).toHaveBeenCalledTimes(3);
  expect(spy.calls[2]).toEqual([3]);
});

test("계속 부르면 wait 마다 한 번씩 실행한다", () => {
  useFakeTimers();
  const spy = fn();
  const throttled = throttle(spy, 100);
  for (let t = 0; t < 500; t += 10) {
    throttled(t);
    advanceTimers(10);
  }
  expect(spy.calls.length >= 5 && spy.calls.length <= 6).toBe(true);
});

test("인자 여러 개와 this 를 그대로 넘긴다", () => {
  useFakeTimers();
  const seen: unknown[] = [];
  const obj = {
    name: "obj",
    run: throttle(function (this: any, a: number, b: number) {
      seen.push([this && this.name, a, b]);
    }, 100),
  };
  obj.run(1, 2);
  obj.run(3, 4);
  advanceTimers(100);
  expect(seen).toEqual([["obj", 1, 2], ["obj", 3, 4]]);
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "20분 안에 leading + trailing 요구사항을 통과시켜야 할 때.",
      points: [
        "상태는 timer(대기 중인지)와 pending(대기 중 마지막 호출) 두 개다. 쉬고 있으면 바로 실행하고, 대기 중이면 pending 만 덮어쓴다.",
        "대기가 끝날 때 pending 이 있으면 실행하고 다시 대기를 시작한다. 그래야 trailing 실행 직후 들어온 호출이 곧바로 또 실행되지 않는다.",
        "pending 에 this 와 args 를 함께 담아서, 나중에 실행해도 그 호출의 this 로 실행된다.",
        "cancel 과 옵션은 요구사항에 없어서 뺐다. 언마운트 뒤에 trailing 실행이 한 번 남을 수 있다는 점은 말로 짚는다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "스크롤이나 resize 핸들러를 컴포넌트에서 붙였다 뗄 때, 또는 '끝 호출이 필요 없으면요?'라는 질문이 나올 때.",
      points: [
        "cancel 로 기다리던 trailing 실행과 타이머를 지운다. 언마운트할 때 부르면 사라진 컴포넌트를 건드리는 실행이 남지 않는다.",
        "leading: false 면 첫 호출도 대기가 끝날 때 실행하고, trailing: false 면 대기 중 호출은 버린다. lodash throttle 의 옵션과 같은 뜻이다.",
        "두 옵션을 모두 끄면 아무것도 실행되지 않는다. 쓸 일이 없는 조합이라 막지 않았다.",
        "반환값과 flush 는 넣지 않았다. 스크롤 핸들러는 반환값을 쓰지 않는다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "trailing 실행 뒤에 왜 다시 대기를 시작하나요?",
      answer:
        "다시 대기하지 않으면 trailing 실행 직후의 호출이 쉬는 상태로 보고 곧바로 실행된다. 두 실행 사이가 0ms 가 되어 'wait 에 한 번'이 깨진다. 실행한 시점부터 다시 wait 를 재야 간격이 보장된다.",
    },
    {
      question: "setTimeout 대신 Date.now() 로 마지막 실행 시각을 비교하면 안 되나요?",
      answer:
        "leading 만 필요하면 그게 더 짧다. 하지만 시각 비교만으로는 호출이 멈춘 뒤 마지막 호출을 실행할 계기가 없다. trailing 을 지키려면 결국 타이머가 필요해서, 이 답은 타이머 하나로 둘 다 처리했다.",
    },
    {
      question: "스크롤에 맞춰 화면을 움직이는 작업이면 throttle 대신 무엇을 쓰나요?",
      answer:
        "화면을 그리는 작업은 requestAnimationFrame 으로 프레임마다 한 번만 실행하는 편이 맞다. 브라우저가 그리기 직전에 불러 주므로 throttle(fn, 16) 처럼 간격을 짐작할 필요가 없고, 백그라운드 탭에서는 멈춘다. 요소가 화면에 들어왔는지만 알면 되는 경우(무한 스크롤, 지연 로딩)는 IntersectionObserver 가 스크롤 이벤트 자체를 없애 준다.",
    },
    {
      question: "React 에서 throttle 한 핸들러는 어떻게 만들고 정리하나요?",
      answer:
        "렌더마다 새로 만들면 대기 상태가 매번 초기화되어 throttle 이 걸리지 않는다. useMemo 나 useRef 로 한 번만 만들고, addEventListener 로 붙였다면 정리 함수에서 removeEventListener 와 cancel 을 함께 부른다. 핸들러가 최신 state 를 읽어야 하면 state 를 ref 에 두고 읽는다.",
    },
    {
      question: "lodash 의 throttle 은 어떻게 구현되어 있나요?",
      answer:
        "debounce 에 maxWait 를 wait 와 같게 주고 leading 을 켠 것이다. debounce 는 호출이 이어지면 실행을 계속 미루는데, maxWait 가 '아무리 미뤄도 wait 마다 한 번은 실행'을 보장해서 throttle 이 된다. 두 함수가 같은 뿌리라는 걸 보여 주는 좋은 예다.",
    },
  ],
};
