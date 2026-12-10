import type { Problem } from "../types";

export const sortableTable: Problem = {
  id: "sortable-table",
  title: "정렬되는 표",
  category: "상태와 리스트",
  minutes: 15,
  summary: "헤더를 누르면 오름차순과 내림차순으로 번갈아 정렬되는 표를 만든다.",
  requirements: [
    "처음에는 USERS 를 주어진 순서대로 보여 준다. 모든 헤더(th)의 aria-sort 는 \"none\" 이다.",
    "각 th 안에는 열 이름(\"이름\", \"나이\")을 텍스트로 가진 버튼이 있다.",
    "헤더 버튼을 처음 누르면 그 열 기준 오름차순(aria-sort=\"ascending\"), 다시 누르면 내림차순(\"descending\"), 또 누르면 다시 오름차순이다.",
    "다른 열을 누르면 그 열의 오름차순이 되고, 앞서 정렬하던 열의 aria-sort 는 \"none\" 으로 돌아간다.",
    "나이는 숫자로 비교한다. (\"100\" 이 \"25\" 보다 앞에 오면 안 된다.) 원본 배열을 직접 바꾸지 않는다.",
  ],
  starter: `const USERS = [
  { name: "지영", age: 25 },
  { name: "가람", age: 100 },
  { name: "하늘", age: 9 },
  { name: "민수", age: 31 },
];

export default function App() {
  return (
    <table>
      <thead>
        <tr>
          <th aria-sort="none">
            <button>이름</button>
          </th>
          <th aria-sort="none">
            <button>나이</button>
          </th>
        </tr>
      </thead>
      <tbody>
        {USERS.map((user) => (
          <tr key={user.name}>
            <td>{user.name}</td>
            <td>{user.age}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const names = () =>
  screen.getAllByRole("row").slice(1).map((row) => (row as HTMLTableRowElement).cells[0].textContent);
const header = (name: string) => screen.getByRole("columnheader", { name });
const sortOf = (name: string) => header(name).getAttribute("aria-sort");
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("처음에는 주어진 순서이고 aria-sort 는 none 이다", () => {
  render(<App />);
  expect(names()).toEqual(["지영", "가람", "하늘", "민수"]);
  expect([sortOf("이름"), sortOf("나이")]).toEqual(["none", "none"]);
});

test("이름을 누르면 오름차순, 다시 누르면 내림차순", () => {
  render(<App />);
  click("이름");
  expect(names()).toEqual(["가람", "민수", "지영", "하늘"]);
  expect(sortOf("이름")).toBe("ascending");
  click("이름");
  expect(names()).toEqual(["하늘", "지영", "민수", "가람"]);
  expect(sortOf("이름")).toBe("descending");
  click("이름");
  expect(sortOf("이름")).toBe("ascending");
});

test("나이는 숫자로 비교한다", () => {
  render(<App />);
  click("나이");
  expect(names()).toEqual(["하늘", "지영", "민수", "가람"]);
  click("나이");
  expect(names()).toEqual(["가람", "민수", "지영", "하늘"]);
});

test("다른 열을 누르면 그 열의 오름차순이 되고 앞 열은 none 이 된다", () => {
  render(<App />);
  click("이름");
  click("이름");
  click("나이");
  expect(sortOf("나이")).toBe("ascending");
  expect(sortOf("이름")).toBe("none");
  expect(names()).toEqual(["하늘", "지영", "민수", "가람"]);
});
`,
  solution: `import { useState } from "react";

const USERS = [
  { name: "지영", age: 25 },
  { name: "가람", age: 100 },
  { name: "하늘", age: 9 },
  { name: "민수", age: 31 },
];

type Key = "name" | "age";
const COLUMNS: { key: Key; label: string }[] = [
  { key: "name", label: "이름" },
  { key: "age", label: "나이" },
];

export default function App() {
  const [sort, setSort] = useState<{ key: Key; dir: "ascending" | "descending" } | null>(null);

  const rows = sort
    ? [...USERS].sort((a, b) => {
        const diff = sort.key === "age" ? a.age - b.age : a.name.localeCompare(b.name);
        return sort.dir === "ascending" ? diff : -diff;
      })
    : USERS;

  function onSort(key: Key) {
    setSort(sort && sort.key === key && sort.dir === "ascending" ? { key, dir: "descending" } : { key, dir: "ascending" });
  }

  return (
    <table>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.key} aria-sort={sort && sort.key === column.key ? sort.dir : "none"}>
              <button onClick={() => onSort(column.key)}>{column.label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((user) => (
          <tr key={user.name}>
            <td>{user.name}</td>
            <td>{user.age}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
`,
};
