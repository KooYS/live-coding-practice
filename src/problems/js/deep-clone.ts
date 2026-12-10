import type { Problem } from "../types";

export const jsDeepClone: Problem = {
  id: "js-deep-clone",
  title: "깊은 복사 deepClone",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "중첩된 객체, 배열, Date 를 깊게 복사하는 함수를 만든다.",
  requirements: [
    "deepClone(value) 를 export 한다.",
    "원시값은 그대로 돌려준다.",
    "객체와 배열은 안쪽까지 새로 만든다. 복사본을 바꿔도 원본은 바뀌지 않는다.",
    "Date 는 같은 시각을 가진 새 Date 로 복사한다.",
    "순환 참조가 있어도 멈추지 않고, 복사본 안에서 같은 구조로 이어진다.",
    "structuredClone 과 JSON.parse(JSON.stringify()) 는 쓰지 않는다.",
  ],
  reference: { label: "MDN: structuredClone()", url: "https://developer.mozilla.org/ko/docs/Web/API/Window/structuredClone" },
  starter: `export function deepClone<T>(value: T): T {
  return value;
}

const original = { name: "kim", tags: ["a", "b"] };

export default function App() {
  const copy = deepClone(original);
  return <p>{copy === original ? "같은 객체" : "새 객체"}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { deepClone } from "./App";

// structuredClone 을 쓰면 실패하도록 잠시 막는다.
function noBuiltin(run: () => void) {
  const g = globalThis as any;
  const original = g.structuredClone;
  g.structuredClone = () => { throw new Error("structuredClone 은 쓰지 않는다"); };
  try {
    run();
  } finally {
    g.structuredClone = original;
  }
}

test("원시값은 그대로 돌려준다", () => {
  noBuiltin(() => {
    expect(deepClone(1)).toBe(1);
    expect(deepClone("a")).toBe("a");
    expect(deepClone(null)).toBeNull();
    expect(deepClone(undefined)).toBe(undefined);
  });
});

test("중첩 객체와 배열을 새로 만든다", () => {
  noBuiltin(() => {
    const original = { a: 1, b: { c: [1, { d: 2 }] } };
    const copy = deepClone(original);
    expect(copy).toEqual(original);
    expect(copy === original).toBe(false);
    expect(copy.b === original.b).toBe(false);
    expect(copy.b.c === original.b.c).toBe(false);
    expect(copy.b.c[1] === original.b.c[1]).toBe(false);
  });
});

test("복사본을 바꿔도 원본은 그대로다", () => {
  noBuiltin(() => {
    const original = { list: [1, 2], nested: { x: 1 } };
    const copy = deepClone(original);
    copy.list.push(3);
    copy.nested.x = 99;
    expect(original).toEqual({ list: [1, 2], nested: { x: 1 } });
  });
});

test("배열은 배열로 복사한다", () => {
  noBuiltin(() => {
    const copy = deepClone([[1], [2]]);
    expect(Array.isArray(copy)).toBe(true);
    expect(Array.isArray(copy[0])).toBe(true);
    expect(copy).toEqual([[1], [2]]);
  });
});

test("Date 는 같은 시각의 새 Date 가 된다", () => {
  noBuiltin(() => {
    const date = new Date(2024, 0, 15);
    const copy = deepClone({ when: date });
    expect(copy.when instanceof Date).toBe(true);
    expect(copy.when === date).toBe(false);
    expect(copy.when.getTime()).toBe(date.getTime());
  });
});

test("순환 참조를 처리한다", () => {
  noBuiltin(() => {
    const original: any = { name: "root", child: { name: "child" } };
    original.child.parent = original;
    original.self = original;
    const copy = deepClone(original);
    expect(copy === original).toBe(false);
    expect(copy.self === copy).toBe(true);
    expect(copy.child.parent === copy).toBe(true);
    expect(copy.child === original.child).toBe(false);
  });
});
`,
  solution: `export function deepClone<T>(value: T, seen = new WeakMap<object, any>()): T {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (seen.has(value)) return seen.get(value);

  const copy: any = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) {
    copy[key] = deepClone((value as any)[key], seen);
  }
  return copy;
}

const original = { name: "kim", tags: ["a", "b"] };

export default function App() {
  const copy = deepClone(original);
  return <p>{copy === original ? "같은 객체" : "새 객체"}</p>;
}
`,
};
