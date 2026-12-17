import type { Problem } from "../types";

const basic = `export function get(obj: unknown, path: string | string[], defaultValue?: unknown): unknown {
  // "a.b[0].c" -> "a.b.0.c" -> ["a", "b", "0", "c"]. filter drops the empty
  // piece a leading "[0]" leaves behind.
  const keys = Array.isArray(path) ? path : path.replace(/\\[(\\w+)\\]/g, ".$1").split(".").filter(Boolean);
  let current = obj;
  for (const key of keys) {
    // == null catches both null and undefined; reading a key on them would throw.
    if (current == null) return defaultValue;
    current = (current as Record<string, unknown>)[key];
  }
  // Only undefined means missing. 0, false, null and "" are real values.
  return current === undefined ? defaultValue : current;
}

const data = { user: { tags: [{ name: "admin" }] } };

export default function App() {
  return <p>{String(get(data, "user.tags[0].name", "없음"))}</p>;
}
`;

const practical = `// One match per key:
//   a.b       -> "a", "b"
//   [0]       -> "0"
//   ["x.y"]   -> "x.y"   (quoted, so the dot is part of the key)
//   ['x y']   -> "x y"
const KEY = /[^.[\\]]+|\\[(?:(\\d+)|(["'])(.*?)\\2)\\]/g;

function toKeys(path: string): string[] {
  return Array.from(path.matchAll(KEY), (match) => match[1] ?? match[3] ?? match[0]);
}

export function get(obj: unknown, path: string | readonly PropertyKey[], defaultValue?: unknown): unknown {
  const keys = typeof path === "string" ? toKeys(path) : path;
  let current = obj;
  for (const key of keys) {
    if (current == null) return defaultValue;
    // Object() lets primitives be read too, e.g. get("abc", "length") is 3.
    current = (Object(current) as Record<PropertyKey, unknown>)[key];
  }
  return current === undefined ? defaultValue : current;
}

const data = { user: { tags: [{ name: "admin" }] }, labels: { "ko.title": "제목" } };

export default function App() {
  return (
    <p>
      {String(get(data, "user.tags[0].name", "없음"))} / {String(get(data, 'labels["ko.title"]'))}
    </p>
  );
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항(점, 대괄호 숫자, 배열 경로, 기본값)을 통과시켜야 할 때.",
      points: [
        "정규식 하나로 [0] 을 .0 으로 바꾼 뒤 점으로 자른다. filter(Boolean) 은 '[0].a' 처럼 대괄호로 시작할 때 생기는 빈 조각을 없앤다.",
        "한 단계씩 내려가다 null 이나 undefined 를 만나면 바로 기본값을 돌려준다. == null 하나로 둘 다 잡는다.",
        "마지막 값이 undefined 일 때만 기본값을 쓴다. ?? 와 달리 null 은 그대로 돌려준다.",
        "대괄호 안은 \\w+ 만 받아서 a[\"b.c\"] 처럼 따옴표 안에 점이 있는 key 는 처리하지 못한다. 면접에서는 이 한계를 먼저 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'key 에 점이 들어 있으면요?', 'a[\"b\"] 는요?'라는 질문이 나올 때. lodash get 이 받는 경로 문법에 가깝다.",
      points: [
        "정규식으로 key 를 하나씩 뽑는다. 점 사이의 이름, [숫자], 따옴표로 감싼 [\"x.y\"] 를 각각 key 하나로 본다.",
        "따옴표 안의 점과 공백은 key 의 일부라서 'ko.title' 같은 key 도 꺼낼 수 있다.",
        "배열 경로는 PropertyKey 를 받아 숫자와 심볼 key 도 그대로 쓴다.",
        "Object(current) 로 감싸 원시값의 속성도 읽는다. get(\"abc\", \"length\") 는 3 이다.",
        "따옴표 안에 같은 따옴표가 또 들어간 key 는 처리하지 않는다. 그런 key 는 배열 경로로 넘긴다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "옵셔널 체이닝(?.)이 있는데 get 이 필요한가요?",
      answer:
        "경로가 코드에 고정되어 있으면 obj?.a?.b 가 낫다. 타입 검사와 자동 완성을 받는다. get 은 경로가 런타임에 문자열로 정해질 때 쓴다. 폼 라이브러리의 'address.city' 같은 필드 이름, 테이블 컬럼 설정의 accessor 문자열이 그 예다. 기본값을 붙일 때 obj?.a ?? 기본값 은 null 도 기본값으로 바꾼다는 점이 get 과 다르다.",
    },
    {
      question: "기본값을 undefined 일 때만 쓰는 이유는?",
      answer:
        "null, 0, false, 빈 문자열은 실제 값일 수 있어서다. 서버가 일부러 null 을 보낸 필드를 기본값으로 덮으면 '값이 없음'과 '필드가 없음'을 구분할 수 없다. lodash get 도 결과가 undefined 일 때만 기본값을 쓴다.",
    },
    {
      question: "get 의 반대인 set 을 만든다면 무엇을 조심해야 하나요?",
      answer:
        "중간 경로가 없으면 만들어야 하는데, 다음 key 가 숫자면 배열을, 아니면 객체를 만든다. 그리고 '__proto__', 'constructor', 'prototype' key 를 막아야 한다. 사용자 입력이 경로로 들어오면 set(obj, \"__proto__.isAdmin\", true) 가 Object.prototype 을 오염시켜 모든 객체에 isAdmin 이 생긴다. get 은 읽기만 해서 이 위험이 없다.",
    },
    {
      question: "TypeScript 로 경로 문자열의 결과 타입을 추론할 수 있나요?",
      answer:
        "템플릿 리터럴 타입으로 경로를 점 단위로 쪼개고 재귀 조건부 타입으로 따라가면 된다. react-hook-form 의 Path, PathValue 타입이 그렇게 만든 예다. 타입이 길고 컴파일이 느려질 수 있어서 면접에서는 unknown 을 돌려주고 호출하는 쪽에서 좁히게 한다.",
    },
    {
      question: "같은 경로를 반복해서 읽으면 파싱 비용이 걱정되지 않나요?",
      answer:
        "테이블처럼 행마다 같은 accessor 로 읽으면 같은 문자열을 계속 파싱한다. 경로 문자열 → key 배열 결과를 Map 에 캐시하거나, 처음부터 key 배열로 바꿔 넘기면 된다. lodash 도 문자열 경로를 파싱한 결과를 캐시해 둔다.",
    },
  ],
};
