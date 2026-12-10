import type { Problem } from "../types";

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
  solution: `export function throttle<A extends any[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { self: unknown; args: A } | null = null;

  const endWait = () => {
    if (pending) {
      const { self, args } = pending;
      pending = null;
      fn.apply(self, args);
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
`,
};
