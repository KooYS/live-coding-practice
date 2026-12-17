import type { Problem } from "../types";

const basic = `export function deepEqual(a: unknown, b: unknown): boolean {
  // Object.is: NaN equals NaN. (It also tells +0 and -0 apart, unlike ===.)
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  if (keysA.length !== Object.keys(objB).length) return false;
  // Same count plus every key of a in b means the key sets are equal.
  return keysA.every((key) => Object.prototype.hasOwnProperty.call(objB, key) && deepEqual(objA[key], objB[key]));
}

export default function App() {
  return <p>{String(deepEqual({ a: [1, 2] }, { a: [1, 2] }))}</p>;
}
`;

const practical = `export function deepEqual(a: unknown, b: unknown): boolean {
  // Pairs on the current comparison path. Meeting one again means a cycle:
  // treat it as equal and let the rest of the structure decide.
  const comparing = new Map<object, Set<object>>();

  const equal = (x: unknown, y: unknown): boolean => {
    if (Object.is(x, y)) return true;
    if (typeof x !== "object" || typeof y !== "object" || x === null || y === null) return false;
    // Covers array vs object, and a class instance vs a plain object with the same fields.
    if (Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return false;
    if (x instanceof Date) return x.getTime() === (y as Date).getTime();
    if (x instanceof RegExp) return x.source === (y as RegExp).source && x.flags === (y as RegExp).flags;

    let partners = comparing.get(x);
    if (partners?.has(y)) return true;
    if (!partners) comparing.set(x, (partners = new Set()));
    partners.add(y);
    const result = equalContents(x, y);
    // Removed afterwards: a pair that turned out different must not count as equal later.
    partners.delete(y);
    return result;
  };

  const equalContents = (x: object, y: object): boolean => {
    if (x instanceof Map) {
      const other = y as Map<unknown, unknown>;
      if (x.size !== other.size) return false;
      // Keys are matched by identity, the way Map itself finds them.
      for (const [key, value] of x) {
        if (!other.has(key) || !equal(value, other.get(key))) return false;
      }
      return true;
    }
    if (x instanceof Set) {
      const other = y as Set<unknown>;
      if (x.size !== other.size) return false;
      // Each member of y may match only once, or { a } { a } would equal { a } { b }.
      const unmatched = Array.from(other);
      for (const item of x) {
        const index = unmatched.findIndex((candidate) => equal(item, candidate));
        if (index === -1) return false;
        unmatched.splice(index, 1);
      }
      return true;
    }
    const objX = x as Record<string, unknown>;
    const objY = y as Record<string, unknown>;
    const keys = Object.keys(objX);
    if (keys.length !== Object.keys(objY).length) return false;
    return keys.every((key) => Object.prototype.hasOwnProperty.call(objY, key) && equal(objX[key], objY[key]));
  };

  return equal(a, b);
}

type Tree = { name: string; parent?: Tree; children: Tree[] };
const makeTree = () => {
  const root: Tree = { name: "root", children: [] };
  root.children.push({ name: "child", parent: root, children: [] });
  return root;
};

export default function App() {
  return <p>{String(deepEqual(makeTree(), makeTree()))}</p>;
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항을 통과시켜야 할 때.",
      points: [
        "Object.is 로 먼저 비교해 같은 참조와 NaN 을 처리한다. 그다음 둘 중 하나라도 객체가 아니거나 null 이면 다르다.",
        "Date 는 getTime 으로 비교한다. Date 에는 자기 key 가 없어서 객체 비교로 넘기면 모든 Date 가 같다고 나온다.",
        "배열 여부가 다르면 다르다. 그 뒤로는 배열도 key(인덱스)로 비교해서 길이 비교가 key 개수 비교로 대신된다.",
        "key 개수가 같고 a 의 모든 key 가 b 의 자기 속성이면 key 집합이 같다. hasOwnProperty 가 없으면 { a: undefined } 와 { b: undefined } 가 같다고 나온다.",
        "순환 참조가 있으면 끝없이 재귀하고, Map 과 Set 은 key 가 없어 늘 같다고 나온다. 둘 다 요구사항 밖이라고 말로 짚는다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'순환 참조가 있으면요?', 'Map 이나 Set 은요?'라는 질문이 나올 때.",
      points: [
        "지금 비교 중인 (a, b) 쌍을 기록하고, 같은 쌍을 다시 만나면 순환으로 보고 같다고 가정한다. 다른 곳에 차이가 있으면 그쪽에서 false 가 난다.",
        "쌍은 비교가 끝나면 지운다. 다르다고 끝난 쌍이 남아 있으면 Set 비교처럼 후보를 여럿 시도할 때 나중에 '같다'로 잘못 쓰인다.",
        "프로토타입이 다르면 다르다. 배열과 객체, 클래스 인스턴스와 같은 필드의 일반 객체를 한 줄로 구분한다.",
        "Map 은 key 를 참조로 찾고 값만 깊게 비교한다. Set 은 원소를 한 번씩만 짝지어 비교해서 O(n²) 이 든다.",
        "RegExp 는 source 와 flags 로 비교한다. 심볼 key, 타입 배열, 다른 iframe 에서 온 배열(프로토타입이 다르다)은 다루지 않는다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "JSON.stringify 결과를 비교하면 안 되나요?",
      answer:
        "key 순서가 다르면 같은 객체도 다르게 나온다. undefined 속성은 빠져서 { a: undefined } 와 {} 가 같다고 나오고, NaN 과 null 이 둘 다 null 이 된다. Date 는 문자열로, Map 과 Set 은 {} 로 바뀌고, 순환 참조는 에러를 던진다. 모양이 정해진 단순한 데이터에만 쓸 수 있다.",
    },
    {
      question: "React 는 deps 나 props 를 비교할 때 깊은 비교를 하나요?",
      answer:
        "하지 않는다. useEffect 와 useMemo 의 deps, React.memo 의 기본 비교 모두 Object.is 로 얕게 비교한다. React.memo 는 props 객체의 각 값을 Object.is 로 비교한다. 깊은 비교는 데이터 크기에 비례해 비싸서 렌더마다 돌리면 아끼려던 비용보다 커질 수 있다. 참조를 유지하는 것(불변 업데이트, useMemo)이 기본 전략이다.",
    },
    {
      question: "+0 과 -0 은 같다고 보나요?",
      answer:
        "이 구현에서는 다르다. Object.is(+0, -0) 은 false 이고, === 는 true 다. 요구사항이 Object.is 를 쓰라고 했으므로 맞는 동작이다. lodash 의 isEqual 은 SameValueZero 방식이라 +0 과 -0 을 같다고 본다.",
    },
    {
      question: "시간 복잡도는?",
      answer:
        "두 구조의 값을 한 번씩 보므로 전체 원소 수 n 에 대해 O(n) 이다. 층마다 Object.keys 배열을 만드는 만큼 추가 메모리가 들고, 재귀 깊이는 중첩 깊이와 같다. 다르면 첫 차이에서 바로 멈춘다. 실무 옵션의 Set 비교는 객체 원소끼리 짝을 찾느라 원소 수 m 에 대해 최악 O(m²) 번 비교한다.",
    },
    {
      question: "순환을 만나면 '같다'고 가정해도 결과가 맞나요?",
      answer:
        "맞다. 다시 만난 쌍은 이미 위에서 비교가 진행 중이고, 그 비교가 끝나면 진짜 결과가 나온다. 순환 경로가 아닌 곳에 차이가 있으면 그쪽에서 false 가 나와 전체가 false 가 된다. 차이가 하나도 없다면 두 구조는 끝없이 펼쳐도 같은 모양이므로 같다고 보는 게 맞다.",
    },
  ],
};
