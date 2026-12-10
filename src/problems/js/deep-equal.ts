import type { Problem } from "../types";

export const jsDeepEqual: Problem = {
  id: "js-deep-equal",
  title: "깊은 비교 deepEqual",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "두 값을 안쪽까지 비교해 같은지 알려 주는 함수를 만든다.",
  requirements: [
    "deepEqual(a, b) 를 export 한다. 결과는 true 또는 false 다.",
    "원시값은 Object.is 로 비교한다. NaN 과 NaN 은 같다.",
    "객체는 key 의 개수와 이름이 같고, 각 값이 deepEqual 이면 같다. key 순서는 상관없다.",
    "배열과 객체는 서로 다르다. 배열끼리는 길이와 각 원소를 비교한다.",
    "Date 는 시각이 같으면 같다.",
    "null 은 객체와 다르다.",
  ],
  reference: { label: "lodash: _.isEqual", url: "https://lodash.com/docs/#isEqual" },
  starter: `export function deepEqual(a: unknown, b: unknown): boolean {
  return a === b;
}

export default function App() {
  return <p>{String(deepEqual({ a: [1, 2] }, { a: [1, 2] }))}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { deepEqual } from "./App";

test("원시값을 비교한다", () => {
  expect(deepEqual(1, 1)).toBe(true);
  expect(deepEqual("a", "b")).toBe(false);
  expect(deepEqual(1, "1")).toBe(false);
  expect(deepEqual(NaN, NaN)).toBe(true);
});

test("중첩 객체를 비교한다", () => {
  expect(deepEqual({ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 2 }] } })).toBe(true);
  expect(deepEqual({ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 3 }] } })).toBe(false);
});

test("key 순서는 상관없다", () => {
  expect(deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
});

test("key 개수가 다르면 다르다", () => {
  expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  expect(deepEqual({ a: 1, b: 2 }, { a: 1 })).toBe(false);
  expect(deepEqual({ a: undefined }, { b: undefined })).toBe(false);
});

test("배열과 객체는 다르다", () => {
  expect(deepEqual([1, 2], { 0: 1, 1: 2 })).toBe(false);
  expect(deepEqual([1, 2], [1, 2, 3])).toBe(false);
  expect(deepEqual([], [])).toBe(true);
});

test("null 은 객체와 다르다", () => {
  expect(deepEqual(null, {})).toBe(false);
  expect(deepEqual({}, null)).toBe(false);
  expect(deepEqual(null, null)).toBe(true);
});

test("Date 는 시각으로 비교한다", () => {
  expect(deepEqual(new Date(2024, 0, 1), new Date(2024, 0, 1))).toBe(true);
  expect(deepEqual(new Date(2024, 0, 1), new Date(2024, 0, 2))).toBe(false);
});
`,
  solution: `export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(
    (key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual((a as any)[key], (b as any)[key])
  );
}

export default function App() {
  return <p>{String(deepEqual({ a: [1, 2] }, { a: [1, 2] }))}</p>;
}
`,
};
