import type { Problem } from "../types";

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
  solution: `export function debounce<A extends any[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = function (this: unknown, ...args: A) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

const log = debounce((text: string) => console.log(text), 300);

export default function App() {
  return <input placeholder="입력하면 0.3초 뒤 콘솔에 찍힌다" onChange={(e) => log(e.target.value)} />;
}
`,
};
