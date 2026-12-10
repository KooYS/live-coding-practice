import type { Problem } from "../types";

export const jsGet: Problem = {
  id: "js-get",
  title: "경로로 값 꺼내기 get",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "lodash 의 get 처럼 \"a.b[0].c\" 경로로 중첩된 값을 안전하게 꺼낸다.",
  requirements: [
    "get(obj, path, defaultValue) 를 export 한다.",
    "path 는 \"a.b.c\" 나 \"a[0].b\" 같은 문자열이거나 [\"a\", \"0\", \"b\"] 같은 배열이다.",
    "중간에 null 이나 undefined 를 만나도 에러 없이 defaultValue 를 돌려준다.",
    "찾은 값이 undefined 일 때만 defaultValue 를 돌려준다. 0, false, null, 빈 문자열은 그대로 돌려준다.",
  ],
  reference: { label: "lodash: _.get", url: "https://lodash.com/docs/#get" },
  starter: `export function get(obj: any, path: string | string[], defaultValue?: any): any {
  return defaultValue;
}

const data = { user: { tags: [{ name: "admin" }] } };

export default function App() {
  return <p>{get(data, "user.tags[0].name", "없음")}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { get } from "./App";

const data = { a: { b: [{ c: 1 }, { c: 2 }] }, zero: 0, no: false, nothing: null, empty: "" };

test("점으로 구분한 경로를 따라간다", () => {
  expect(get({ a: { b: { c: "x" } } }, "a.b.c")).toBe("x");
});

test("대괄호 인덱스를 처리한다", () => {
  expect(get(data, "a.b[1].c")).toBe(2);
  expect(get({ list: [[1, 2], [3, 4]] }, "list[1][0]")).toBe(3);
});

test("배열 경로도 받는다", () => {
  expect(get(data, ["a", "b", "0", "c"])).toBe(1);
});

test("없는 경로는 defaultValue 를 돌려준다", () => {
  expect(get(data, "a.x.y", "기본")).toBe("기본");
  expect(get(data, "a.b[5].c", "기본")).toBe("기본");
});

test("중간에 null 을 만나도 에러 없이 defaultValue 를 돌려준다", () => {
  expect(get(data, "nothing.deep", "기본")).toBe("기본");
});

test("거짓 값은 defaultValue 로 바꾸지 않는다", () => {
  expect(get(data, "zero", 5)).toBe(0);
  expect(get(data, "no", true)).toBe(false);
  expect(get(data, "nothing", "기본")).toBeNull();
  expect(get(data, "empty", "기본")).toBe("");
});
`,
  solution: `export function get(obj: any, path: string | string[], defaultValue?: any): any {
  const keys = Array.isArray(path) ? path : path.replace(/\\[(\\w+)\\]/g, ".$1").split(".").filter(Boolean);
  let current = obj;
  for (const key of keys) {
    if (current == null) return defaultValue;
    current = current[key];
  }
  return current === undefined ? defaultValue : current;
}

const data = { user: { tags: [{ name: "admin" }] } };

export default function App() {
  return <p>{get(data, "user.tags[0].name", "없음")}</p>;
}
`,
};
