import type { Problem } from "../types";

export const jsMemoize: Problem = {
  id: "js-memoize",
  title: "메모이제이션 memoize",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "같은 인자로 다시 부르면 저장해 둔 결과를 돌려주는 memoize 를 만든다.",
  requirements: [
    "memoize(fn, resolver) 를 export 한다. 반환값은 fn 과 같은 인자를 받는 함수다.",
    "캐시 key 는 resolver 가 있으면 resolver(...args) 의 결과, 없으면 JSON.stringify(args) 다.",
    "같은 key 로 다시 부르면 fn 을 호출하지 않고 저장해 둔 결과를 돌려준다.",
    "결과가 0, false, undefined 같은 거짓 값이어도 캐시한다.",
    "memoize 를 따로 부른 함수끼리는 캐시를 공유하지 않는다.",
  ],
  reference: { label: "lodash: _.memoize", url: "https://lodash.com/docs/#memoize" },
  starter: `export function memoize<A extends any[], R>(fn: (...args: A) => R, resolver?: (...args: A) => unknown) {
  return (...args: A): R => fn(...args);
}

const slowSquare = memoize((n: number) => n * n);

export default function App() {
  return <p>{slowSquare(12)}</p>;
}
`,
  tests: `import { test, expect, fn } from "./lcp";
import { memoize } from "./App";

test("같은 인자로 다시 부르면 fn 을 호출하지 않는다", () => {
  const square = fn((n: number) => n * n);
  const memo = memoize(square);
  expect(memo(4)).toBe(16);
  expect(memo(4)).toBe(16);
  expect(square).toHaveBeenCalledTimes(1);
});

test("다른 인자는 새로 계산한다", () => {
  const square = fn((n: number) => n * n);
  const memo = memoize(square);
  expect(memo(2)).toBe(4);
  expect(memo(3)).toBe(9);
  expect(square).toHaveBeenCalledTimes(2);
});

test("인자 여러 개를 key 로 쓴다", () => {
  const join = fn((...parts: unknown[]) => parts.join("|"));
  const memo = memoize(join);
  expect(memo(1, 2)).toBe("1|2");
  expect(memo("1,2")).toBe("1,2");
  expect(memo(1, 2)).toBe("1|2");
  expect(join).toHaveBeenCalledTimes(2);
});

test("거짓 결과도 캐시한다", () => {
  const zero = fn(() => 0);
  const nothing = fn(() => undefined);
  const memoZero = memoize(zero);
  const memoNothing = memoize(nothing);
  memoZero();
  memoZero();
  memoNothing();
  memoNothing();
  expect(zero).toHaveBeenCalledTimes(1);
  expect(nothing).toHaveBeenCalledTimes(1);
});

test("resolver 가 있으면 그 결과를 key 로 쓴다", () => {
  const getName = fn((user: { id: number; name: string }) => user.name);
  const memo = memoize(getName, (user) => user.id);
  expect(memo({ id: 1, name: "kim" })).toBe("kim");
  expect(memo({ id: 1, name: "lee" })).toBe("kim");
  expect(memo({ id: 2, name: "lee" })).toBe("lee");
  expect(getName).toHaveBeenCalledTimes(2);
});

test("memoize 한 함수끼리는 캐시를 공유하지 않는다", () => {
  const a = memoize((n: number) => n + 1);
  const b = memoize((n: number) => n * 10);
  expect(a(1)).toBe(2);
  expect(b(1)).toBe(10);
});
`,
  solution: `export function memoize<A extends any[], R>(fn: (...args: A) => R, resolver?: (...args: A) => unknown) {
  const cache = new Map<unknown, R>();
  return (...args: A): R => {
    const key = resolver ? resolver(...args) : JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key) as R;
  };
}

const slowSquare = memoize((n: number) => n * n);

export default function App() {
  return <p>{slowSquare(12)}</p>;
}
`,
};
