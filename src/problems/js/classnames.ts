import type { Problem } from "../types";

const basic = `type ClassDictionary = Record<string, unknown>;
type ClassValue = string | number | boolean | null | undefined | ClassDictionary | ClassValue[];

export function classNames(...args: ClassValue[]): string {
  const out: string[] = [];
  for (const arg of args) {
    // false, null, undefined, 0 and "" all stop here.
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
`;

const practical = `type ClassDictionary = Record<string, unknown>;
type ClassValue = string | number | boolean | null | undefined | ClassDictionary | ClassValue[];

// Like classnames/dedupe: each class appears once, and a later { name: false }
// removes a class added earlier. A Set keeps the order classes were first added.
export function classNames(...args: ClassValue[]): string {
  const classes = new Set<string>();

  const add = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string") {
      // "btn  btn-primary" is two classes, so split on whitespace before deduping.
      for (const name of value.split(/\\s+/)) if (name) classes.add(name);
    } else if (typeof value === "number") {
      classes.add(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(add);
    } else if (typeof value === "object") {
      for (const key of Object.keys(value)) {
        if (value[key]) classes.add(key);
        else classes.delete(key);
      }
    }
  };

  // One shared Set for the whole call, so nested arrays build no strings in between.
  args.forEach(add);
  return Array.from(classes).join(" ");
}

export default function App() {
  const isPrimary = false;
  // The prop turns off a class the base list turned on.
  return <p>{classNames("btn btn-primary", { "btn-primary": isPrimary, active: true })}</p>;
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "10분 안에 요구사항을 모두 통과시켜야 할 때. 면접 첫 답안으로 충분하다.",
      points: [
        "인자를 하나씩 보며 거짓 값, 문자열·숫자, 배열, 객체 순서로 나눈다. !arg 한 줄이 false, null, undefined, 0, 빈 문자열을 모두 거른다.",
        "배열은 classNames 를 재귀로 불러 같은 규칙을 그대로 적용한다. 중첩 깊이와 상관없이 동작한다.",
        "객체는 Object.keys 로 자기 key 만 본다. for...in 은 프로토타입에서 물려받은 열거 가능한 key 까지 돈다.",
        "ClassValue 를 재귀 타입으로 정의해 any 없이 인자를 받는다.",
        "같은 클래스가 두 번 들어오면 두 번 나온다. 면접에서는 '중복 제거는 요구사항에 없어서 뺐고, 필요하면 Set 으로 바꾼다'고 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "기본 클래스 목록을 props 의 조건부 클래스로 덮어써야 할 때, 또는 '중복은 어떻게 하나요?'라는 질문이 나올 때.",
      points: [
        "classnames/dedupe 와 같은 규칙이다. 클래스는 한 번만 나오고, 뒤에 오는 { name: false } 가 앞에서 넣은 클래스를 뺀다.",
        "Set 은 처음 넣은 순서를 지키므로 출력 순서가 예측 가능하다.",
        "문자열은 공백으로 나눠 넣는다. 'btn btn-primary' 를 한 덩어리로 넣으면 그중 하나만 뺄 수 없다.",
        "호출 하나에 Set 하나를 공유해서, 중첩 배열마다 문자열을 만들었다 합치는 일이 없다.",
        "대신 호출마다 split 과 Set 비용이 든다. classnames 도 그래서 dedupe 를 기본이 아닌 별도 진입점으로 둔다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "class 속성 안의 순서를 바꾸면 스타일 우선순위도 바뀌나요?",
      answer:
        "바뀌지 않는다. 어떤 규칙이 이기는지는 선택자 우선순위(specificity)와 스타일시트 안의 선언 순서로 정해지고, class 속성 안의 순서는 영향이 없다. 그래서 Tailwind 에서 p-2 와 p-4 를 함께 주면 무엇이 이길지는 생성된 CSS 순서에 달려 있다. 뒤에 쓴 쪽이 이기게 하려면 tailwind-merge 처럼 충돌하는 유틸리티를 골라 빼는 도구가 따로 필요하다.",
    },
    {
      question: "for...in 대신 Object.keys 를 쓴 이유는?",
      answer:
        "for...in 은 프로토타입 체인의 열거 가능한 속성까지 돈다. 어떤 코드가 Object.prototype 에 열거 가능한 속성을 추가했다면 그 이름이 클래스로 섞여 들어온다. Object.keys 는 자기 속성 중 열거 가능한 문자열 key 만 돌려준다. classnames 라이브러리는 for...in 에 hasOwnProperty 검사를 붙여 같은 효과를 낸다.",
    },
    {
      question: "0 은 왜 빠지나요? true 는요?",
      answer:
        "0 은 거짓 값이라 !arg 에서 걸린다. classnames 도 같다. 이 규칙 덕분에 count && \"has-items\" 처럼 써도 count 가 0 일 때 클래스 '0' 이 붙지 않는다. true 는 참이지만 문자열도 숫자도 배열도 객체도 아니어서 어느 분기에도 들어가지 않고 무시된다.",
    },
    {
      question: "React 에서 렌더마다 classNames 를 호출해도 괜찮나요?",
      answer:
        "괜찮다. 인자 몇 개를 도는 문자열 작업이라 렌더 비용에 비하면 무시할 수준이고, useMemo 로 감싸면 deps 비교와 코드만 늘어난다. 결과가 문자열이라 이전과 같으면 React 는 DOM 의 className 을 다시 쓰지 않는다.",
    },
    {
      question: "실무에서도 직접 만들어 쓰나요?",
      answer:
        "보통 clsx 나 classnames 를 쓴다. clsx 는 classnames 와 같은 인자 규칙을 받는 더 작은 대체품이다. 이 문제는 재귀와 타입별 분기를 정확히 쓰는지 보려는 것이고, 라이브러리가 하는 일이 이 정도라는 걸 알면 의존성을 넣을지 직접 쓸지 판단할 수 있다.",
    },
  ],
};
