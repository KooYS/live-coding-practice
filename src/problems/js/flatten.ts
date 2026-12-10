import type { Problem } from "../types";

export const jsFlatten: Problem = {
  id: "js-flatten",
  title: "배열 평탄화 flatten",
  category: "JavaScript 구현",
  minutes: 10,
  summary: "Array.prototype.flat 을 쓰지 않고 중첩 배열을 depth 만큼 펼친다.",
  requirements: [
    "flatten(arr, depth) 를 export 한다. depth 를 생략하면 1 이다.",
    "depth 단계까지만 펼친다. depth 가 0 이면 얕은 복사본을 돌려준다.",
    "depth 가 Infinity 면 끝까지 펼친다.",
    "원본 배열은 바꾸지 않는다.",
    "Array.prototype.flat 과 flatMap 은 쓰지 않는다.",
  ],
  reference: { label: "MDN: Array.prototype.flat()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/flat" },
  starter: `export function flatten(arr: any[], depth = 1): any[] {
  return arr;
}

export default function App() {
  return <p>{JSON.stringify(flatten([1, [2, [3, [4]]]], 2))}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { flatten } from "./App";

// flat / flatMap 을 쓰면 실패하도록 잠시 막는다.
function noFlat(run: () => void) {
  const proto = Array.prototype as any;
  const flat = proto.flat;
  const flatMap = proto.flatMap;
  proto.flat = () => { throw new Error("flat 은 쓰지 않는다"); };
  proto.flatMap = () => { throw new Error("flatMap 은 쓰지 않는다"); };
  try {
    run();
  } finally {
    proto.flat = flat;
    proto.flatMap = flatMap;
  }
}

test("depth 를 생략하면 한 단계만 펼친다", () => {
  noFlat(() => expect(flatten([1, [2, [3]], 4])).toEqual([1, 2, [3], 4]));
});

test("depth 만큼 펼친다", () => {
  noFlat(() => expect(flatten([1, [2, [3, [4]]]], 2)).toEqual([1, 2, 3, [4]]));
});

test("Infinity 면 끝까지 펼친다", () => {
  noFlat(() => expect(flatten([[[[1]]], [2, [3, [4, [5]]]]], Infinity)).toEqual([1, 2, 3, 4, 5]));
});

test("depth 0 이면 펼치지 않은 새 배열을 돌려준다", () => {
  noFlat(() => {
    const arr = [1, [2]];
    const result = flatten(arr, 0);
    expect(result).toEqual([1, [2]]);
    expect(result === arr).toBe(false);
  });
});

test("원본 배열을 바꾸지 않는다", () => {
  noFlat(() => {
    const arr = [1, [2, [3]]];
    flatten(arr, Infinity);
    expect(arr).toEqual([1, [2, [3]]]);
  });
});
`,
  solution: `export function flatten(arr: any[], depth = 1): any[] {
  const out: any[] = [];
  for (const item of arr) {
    if (Array.isArray(item) && depth > 0) out.push(...flatten(item, depth - 1));
    else out.push(item);
  }
  return out;
}

export default function App() {
  return <p>{JSON.stringify(flatten([1, [2, [3, [4]]]], 2))}</p>;
}
`,
};
