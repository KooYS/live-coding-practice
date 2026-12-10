import type { Problem } from "../types";

export const jsCurry: Problem = {
  id: "js-curry",
  title: "커링 curry",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "인자를 나눠서 받을 수 있는 커리 함수를 만든다.",
  requirements: [
    "curry(fn) 을 export 한다. 필요한 인자 수는 fn.length 로 정한다.",
    "인자가 다 모이면 fn 을 호출해 결과를 돌려준다. 모자라면 나머지를 받는 함수를 돌려준다.",
    "한 번에 여러 개를 넘겨도 된다. add(1)(2)(3), add(1, 2)(3), add(1)(2, 3), add(1, 2, 3) 모두 같다.",
    "중간 함수를 여러 번 재사용해도 서로 영향을 주지 않는다.",
  ],
  reference: { label: "javascript.info: 커링", url: "https://ko.javascript.info/currying-partials" },
  starter: `export function curry(fn: (...args: any[]) => any): any {
  return fn;
}

const add = curry((a: number, b: number, c: number) => a + b + c);

export default function App() {
  return <p>{String(add(1)(2)(3))}</p>;
}
`,
  tests: `import { test, expect, fn } from "./lcp";
import { curry } from "./App";

const sum3 = (a: number, b: number, c: number) => a + b + c;

test("하나씩 넘기면 마지막에 결과를 돌려준다", () => {
  expect(curry(sum3)(1)(2)(3)).toBe(6);
});

test("여러 개씩 나눠 넘겨도 된다", () => {
  const add = curry(sum3);
  expect(add(1, 2)(3)).toBe(6);
  expect(add(1)(2, 3)).toBe(6);
  expect(add(1, 2, 3)).toBe(6);
});

test("인자가 모자라면 함수를 돌려주고 fn 은 아직 호출하지 않는다", () => {
  const spy = fn();
  const mul = curry((a: number, b: number) => {
    spy(a, b);
    return a * b;
  });
  const partial = mul(3);
  expect(typeof partial).toBe("function");
  expect(spy).toHaveBeenCalledTimes(0);
  expect(partial(4)).toBe(12);
  expect(spy).toHaveBeenCalledWith(3, 4);
});

test("fn.length 로 필요한 인자 수를 정한다", () => {
  const join = curry((a: string, b: string, c: string, d: string) => a + b + c + d);
  expect(join("a")("b")("c")("d")).toBe("abcd");
});

test("중간 함수를 재사용해도 서로 영향을 주지 않는다", () => {
  const add = curry(sum3);
  const add1 = add(1);
  expect(add1(2)(3)).toBe(6);
  expect(add1(10)(20)).toBe(31);
  const add1and2 = add1(2);
  expect(add1and2(100)).toBe(103);
  expect(add1and2(0)).toBe(3);
});
`,
  solution: `export function curry(fn: (...args: any[]) => any): any {
  const curried = (...args: any[]): any =>
    args.length >= fn.length ? fn(...args) : (...more: any[]) => curried(...args, ...more);
  return curried;
}

const add = curry((a: number, b: number, c: number) => a + b + c);

export default function App() {
  return <p>{String(add(1)(2)(3))}</p>;
}
`,
};
