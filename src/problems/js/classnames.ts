import type { Problem } from "../types";

export const jsClassnames: Problem = {
  id: "js-classnames",
  title: "classNames 유틸",
  category: "JavaScript 구현",
  minutes: 10,
  summary: "여러 형태의 인자를 받아 className 문자열을 만드는 함수를 만든다.",
  requirements: [
    "classNames(...args) 를 export 한다. 결과는 공백 하나로 이어 붙인 문자열이다.",
    "문자열과 0 이 아닌 숫자는 그대로 넣는다.",
    "false, null, undefined, 0, 빈 문자열은 건너뛴다.",
    "객체는 값이 참인 key 만 넣는다.",
    "배열은 안의 값을 같은 규칙으로 처리한다. 배열 안에 배열이 있어도 된다.",
  ],
  reference: { label: "classnames (npm)", url: "https://www.npmjs.com/package/classnames" },
  starter: `export function classNames(...args: any[]): string {
  return "";
}

export default function App() {
  return <p>{classNames("btn", { active: true, disabled: false })}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { classNames } from "./App";

test("문자열을 공백으로 이어 붙인다", () => {
  expect(classNames("a", "b", "c")).toBe("a b c");
});

test("거짓 값은 건너뛴다", () => {
  expect(classNames("a", false, null, undefined, 0, "", "b")).toBe("a b");
});

test("0 이 아닌 숫자는 넣는다", () => {
  expect(classNames("a", 1, 2)).toBe("a 1 2");
});

test("객체는 값이 참인 key 만 넣는다", () => {
  expect(classNames({ a: true, b: false, c: 1, d: null })).toBe("a c");
});

test("배열과 중첩 배열을 처리한다", () => {
  expect(classNames("a", ["b", { c: true, d: false }, ["e", [null, "f"]]])).toBe("a b c e f");
});

test("인자가 없으면 빈 문자열이다", () => {
  expect(classNames()).toBe("");
  expect(classNames(false, null)).toBe("");
});
`,
  solution: `export function classNames(...args: any[]): string {
  const out: string[] = [];
  for (const arg of args) {
    if (!arg) continue;
    if (typeof arg === "string" || typeof arg === "number") out.push(String(arg));
    else if (Array.isArray(arg)) {
      const inner = classNames(...arg);
      if (inner) out.push(inner);
    } else if (typeof arg === "object") {
      for (const key of Object.keys(arg)) if (arg[key]) out.push(key);
    }
  }
  return out.join(" ");
}

export default function App() {
  return <p>{classNames("btn", { active: true, disabled: false })}</p>;
}
`,
};
