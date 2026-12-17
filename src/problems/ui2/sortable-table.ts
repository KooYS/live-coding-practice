import type { Problem } from "../types";

const quick = `import { useState } from "react";

const USERS = [
  { name: "지영", age: 25 },
  { name: "가람", age: 100 },
  { name: "하늘", age: 9 },
  { name: "민수", age: 31 },
];

type Key = "name" | "age";
type Sort = { key: Key; dir: "ascending" | "descending" } | null;
const COLUMNS: { key: Key; label: string }[] = [
  { key: "name", label: "이름" },
  { key: "age", label: "나이" },
];

export default function App() {
  // Only the sort criteria is state; the sorted rows are computed from it on every render.
  const [sort, setSort] = useState<Sort>(null);

  // Copy before sorting: sort() mutates, and USERS must keep its original order.
  const rows = sort
    ? [...USERS].sort((a, b) => {
        const diff = sort.key === "age" ? a.age - b.age : a.name.localeCompare(b.name);
        return sort.dir === "ascending" ? diff : -diff;
      })
    : USERS;

  function onSort(key: Key) {
    setSort((prev) =>
      prev && prev.key === key && prev.dir === "ascending" ? { key, dir: "descending" } : { key, dir: "ascending" }
    );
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
`;

const practical = `import { useState } from "react";

const USERS = [
  { name: "지영", age: 25 },
  { name: "가람", age: 100 },
  { name: "하늘", age: 9 },
  { name: "민수", age: 31 },
];

// Names can repeat, so each row gets a key from its original position, once.
const ROWS = USERS.map((user, i) => ({ ...user, id: i }));

type Key = "name" | "age";
type Dir = "ascending" | "descending";
const COLUMNS: { key: Key; label: string }[] = [
  { key: "name", label: "이름" },
  { key: "age", label: "나이" },
];

// Built once and reused: localeCompare with a locale may set up the rules on every call.
const collator = new Intl.Collator("ko");

export default function App() {
  const [sort, setSort] = useState<{ key: Key; dir: Dir } | null>(null);

  // sort() is stable (ES2019), so equal values keep their original order. Negating the
  // result, instead of calling reverse(), keeps that true for descending as well.
  const rows =
    sort === null
      ? ROWS
      : [...ROWS].sort((a, b) => {
          const diff = sort.key === "age" ? a.age - b.age : collator.compare(a.name, b.name);
          return sort.dir === "ascending" ? diff : -diff;
        });

  function onSort(key: Key) {
    setSort((prev) => ({ key, dir: prev?.key === key && prev.dir === "ascending" ? "descending" : "ascending" }));
  }

  return (
    <table>
      <caption>사용자 목록</caption>
      <thead>
        <tr>
          {COLUMNS.map((column) => {
            const dir = sort?.key === column.key ? sort.dir : "none";
            return (
              <th key={column.key} scope="col" aria-sort={dir}>
                <button type="button" onClick={() => onSort(column.key)}>
                  {column.label}
                  {/* aria-sort already tells screen readers; the arrow is for sighted users. */}
                  <span aria-hidden="true">{dir === "ascending" ? " ▲" : dir === "descending" ? " ▼" : ""}</span>
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((user) => (
          <tr key={user.id}>
            <td>{user.name}</td>
            <td>{user.age}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
`;

const scalable = `import { useState } from "react";

const USERS = [
  { name: "지영", age: 25 },
  { name: "가람", age: 100 },
  { name: "하늘", age: 9 },
  { name: "민수", age: 31 },
];

type User = (typeof USERS)[number];
type Dir = "ascending" | "descending";

// Each column knows how to compare and how to show its value; the table knows neither.
type Column<T> = {
  id: string;
  label: string;
  compare: (a: T, b: T) => number;
  render: (row: T) => React.ReactNode;
};

const collator = new Intl.Collator("ko");

const USER_COLUMNS: Column<User>[] = [
  { id: "name", label: "이름", compare: (a, b) => collator.compare(a.name, b.name), render: (u) => u.name },
  { id: "age", label: "나이", compare: (a, b) => a.age - b.age, render: (u) => u.age },
];

function useSort<T>(rows: T[], columns: Column<T>[]) {
  const [sort, setSort] = useState<{ id: string; dir: Dir } | null>(null);
  const column = sort ? columns.find((c) => c.id === sort.id) : undefined;
  const sorted =
    sort && column
      ? [...rows].sort((a, b) => (sort.dir === "ascending" ? column.compare(a, b) : -column.compare(a, b)))
      : rows;
  return {
    rows: sorted,
    sortOf: (id: string): Dir | "none" => (sort && sort.id === id ? sort.dir : "none"),
    toggle: (id: string) =>
      setSort((prev) => ({ id, dir: prev?.id === id && prev.dir === "ascending" ? "descending" : "ascending" })),
  };
}

type TableProps<T> = { rows: T[]; columns: Column<T>[]; rowKey: (row: T) => React.Key };

function SortableTable<T>({ rows, columns, rowKey }: TableProps<T>) {
  const table = useSort(rows, columns);
  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.id} scope="col" aria-sort={table.sortOf(column.id)}>
              <button type="button" onClick={() => table.toggle(column.id)}>
                {column.label}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map((column) => (
              <td key={column.id}>{column.render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function App() {
  // The caller picks the key; with server data this would be the row id.
  return <SortableTable rows={USERS} columns={USER_COLUMNS} rowKey={(user) => user.name} />;
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 정렬 토글, aria-sort, 숫자 비교를 통과시켜야 할 때.",
      points: [
        "state 는 정렬 기준({ key, dir }) 하나다. 정렬된 행은 렌더 중에 계산해서, 원본이 바뀌어도 따로 맞출 일이 없다.",
        "정렬 전에 [...USERS] 로 복사한다. sort() 는 배열 자체를 바꿔서, 복사하지 않으면 처음 순서로 돌아갈 수 없다.",
        "나이는 a.age - b.age 로 숫자끼리 뺀다. 비교 함수 없이 sort() 하면 문자열로 비교해서 100 이 25 앞에 온다.",
        "열 목록을 배열로 두고 map 으로 그린다. 같은 열을 다시 누르면 방향만 바꾸고, 다른 열을 누르면 그 열의 오름차순이 된다.",
        "빠진 것: 이름이 key 라서 같은 이름이 생기면 key 가 겹친다. 면접에서는 '실제 데이터라면 서버 id 를 key 로 쓴다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 한국어 정렬, 같은 값의 순서, 스크린리더를 물을 때.",
      points: [
        "행마다 원래 위치로 id 를 한 번 붙여 key 로 쓴다. 이름이 같은 사람이 있어도 행이 섞이지 않는다.",
        "한국어 비교는 Intl.Collator(\"ko\") 를 모듈에서 한 번 만들어 쓴다. 정렬은 비교를 n log n 번 하는데, locale 을 넘긴 localeCompare 는 호출마다 비교 규칙을 새로 준비할 수 있어서 MDN 도 큰 배열에는 Collator 를 권한다.",
        "내림차순은 reverse() 가 아니라 비교 결과의 부호를 바꿔 만든다. sort() 는 안정 정렬이라 같은 값끼리는 원래 순서를 지키는데, reverse() 는 그 순서까지 뒤집는다.",
        "방향 화살표는 aria-hidden 으로 숨긴다. 방향은 aria-sort 가 이미 알려 주고, 버튼 이름은 '이름', '나이' 그대로 남는다.",
        "th 에 scope=\"col\", 표에 caption 을 달고, 버튼은 type=\"button\" 이다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "정렬되는 표가 여러 화면에 있고, 열마다 비교 방법과 표시 방법이 다를 때.",
      points: [
        "열 설정(Column<T>)이 비교 함수와 셀 렌더 함수를 갖는다. 표는 이름이나 나이를 모르고, 새 열은 설정 한 줄로 늘어난다.",
        "정렬 상태와 계산은 useSort 훅에 있다. 같은 훅으로 카드 목록이나 드롭다운 정렬도 할 수 있다.",
        "행의 key 는 rowKey 로 호출하는 쪽이 고른다. 표가 데이터 모양을 가정하지 않는다.",
        "지금 과한 이유: 열 두 개짜리 표 하나에 제네릭 컴포넌트와 훅을 만들면 읽을 단계만 늘어난다.",
        "+ 로 바뀌는 조건: 같은 표가 세 곳 이상 쓰이거나, 여러 열 정렬, 필터, 페이지, 열 숨기기가 붙을 때. 그 정도면 직접 키우기보다 TanStack Table 같은 headless 라이브러리를 쓰는 편이 낫다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "정렬된 배열을 state 로 저장하지 않고 렌더 중에 계산하는 이유는?",
      answer:
        "정렬된 행은 원본과 정렬 기준만 있으면 언제든 만들 수 있는 값이라서다. state 로 저장하면 원본이 바뀔 때(행 추가, 서버 갱신) 정렬된 사본도 함께 고쳐야 하고, 하나를 빠뜨리면 화면이 옛 데이터를 보여 준다. 행이 많아 정렬이 느리다고 측정되면 그때 useMemo 로 [rows, sort] 가 바뀔 때만 다시 정렬한다.",
    },
    {
      question: "내림차순을 오름차순 결과에 reverse() 해서 만들면 안 되나요?",
      answer:
        "값이 같은 행의 순서가 달라진다. Array.prototype.sort 는 ES2019 부터 안정 정렬이라, 오름차순에서 나이가 같은 두 사람은 원래 순서를 지킨다. reverse() 는 그 둘의 순서까지 뒤집어서, 내림차순으로 바꿀 때 같은 값끼리 자리가 바뀐다. 비교 결과의 부호를 바꾸면 같은 값은 0 이라 원래 순서가 유지된다.",
    },
    {
      question: "localeCompare 와 Intl.Collator 는 무엇이 다른가요?",
      answer:
        "같은 locale 과 옵션이면 결과는 같고 비용이 다르다. a.localeCompare(b, \"ko\") 는 호출할 때마다 locale 과 옵션을 해석해 비교 규칙을 준비할 수 있다. 정렬은 비교를 n log n 번 하므로, MDN 도 큰 배열을 정렬할 때는 new Intl.Collator(\"ko\") 를 한 번 만들어 compare 를 쓰라고 권한다. { numeric: true } 옵션을 주면 '항목 2' 가 '항목 10' 앞에 오는 자연 정렬도 된다.",
    },
    {
      question: "데이터가 서버에서 페이지 단위로 온다면 정렬은 어디서 하나요?",
      answer:
        "서버에서 한다. 화면에서 정렬하면 지금 받은 한 페이지 안에서만 순서가 바뀌어서, 전체에서 가장 나이 많은 사람이 첫 줄에 오지 않는다. 정렬 기준은 ?sort=age&order=desc 처럼 요청과 URL 에 넣고, 기준이 바뀌면 1페이지로 돌아간다. URL 에 두면 새로고침과 링크 공유에도 정렬이 유지된다.",
    },
    {
      question: "처음부터 TanStack Table 을 쓰지 않은 이유는?",
      answer:
        "열 두 개를 한 방향으로 정렬하는 데 라이브러리의 개념(column def, row model, getter 함수)을 들여오면 코드보다 설명이 길어진다. TanStack Table 은 마크업 없이 상태와 계산만 주는 headless 라이브러리라서, 여러 열 정렬, 필터, 페이지, 행 선택, 열 숨기기를 함께 써야 할 때 값어치가 있다. 그런 요구가 두세 개 겹치면 직접 만든 코드보다 라이브러리가 낫다.",
    },
  ],
};
