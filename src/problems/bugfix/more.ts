import type { Problem } from "../types";

// More bug-fix problems: the starter runs but misbehaves. The task is to find and fix the cause.

const stringSumMinimal = `import { useState } from "react";

export default function App() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  // input.value is always a string, so "+" concatenated. Number("") is 0.
  const total = Number(a) + Number(b);

  return (
    <div>
      <input aria-label="첫 번째 수" type="number" value={a} onChange={(event) => setA(event.target.value)} />
      <input aria-label="두 번째 수" type="number" value={b} onChange={(event) => setB(event.target.value)} />
      <p data-testid="total">합계: {total}</p>
    </div>
  );
}
`;

const stringSumRoot = `import { useState } from "react";

// Inputs hand back strings, so convert once, at the point of use.
// Number("") is 0. The NaN guard keeps "NaN" off the screen if a non-numeric
// string ever arrives (for example if the input becomes type="text").
function toNumber(value: string) {
  const n = Number(value);
  return Number.isNaN(n) ? 0 : n;
}

export default function App() {
  // Kept as strings on purpose: storing Number(value) would turn an emptied field
  // into 0, and the input would show "0" again so it could never be cleared.
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const total: number = toNumber(a) + toNumber(b);

  return (
    <div>
      <input aria-label="첫 번째 수" type="number" value={a} onChange={(event) => setA(event.target.value)} />
      <input aria-label="두 번째 수" type="number" value={b} onChange={(event) => setB(event.target.value)} />
      <p data-testid="total">합계: {total}</p>
    </div>
  );
}
`;

const stringSum: Problem = {
  id: "bug-string-sum",
  title: "1 더하기 2가 12인 계산기",
  category: "버그 수정",
  minutes: 5,
  summary: "두 수를 입력하면 합계가 3이 아니라 12로 나온다. 원인을 찾아 고친다.",
  requirements: [
    "두 입력창의 숫자를 더한 값이 합계에 보인다. 1과 2를 넣으면 합계: 3 이다.",
    "비어 있는 입력창은 0으로 친다. 처음에는 합계: 0 이다.",
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const total = a + b;

  return (
    <div>
      <input aria-label="첫 번째 수" type="number" value={a} onChange={(event) => setA(event.target.value)} />
      <input aria-label="두 번째 수" type="number" value={b} onChange={(event) => setB(event.target.value)} />
      <p data-testid="total">합계: {total}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const total = () => screen.getByTestId("total").textContent;
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("처음에는 합계: 0 이다", () => {
  render(<App />);
  expect(total()).toBe("합계: 0");
});

test("1과 2를 넣으면 합계: 3 이다", () => {
  render(<App />);
  fill("첫 번째 수", "1");
  fill("두 번째 수", "2");
  expect(total()).toBe("합계: 3");
});

test("10과 5를 넣으면 합계: 15 이다", () => {
  render(<App />);
  fill("첫 번째 수", "10");
  fill("두 번째 수", "5");
  expect(total()).toBe("합계: 15");
});

test("한쪽만 넣으면 그 수가 합계다", () => {
  render(<App />);
  fill("두 번째 수", "7");
  expect(total()).toBe("합계: 7");
});
`,
  solution: stringSumMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "5분 안에 합계만 맞게 고쳐야 할 때.",
      points: [
        "a + b 를 Number(a) + Number(b) 로 바꿨다. 한 줄 수정이다.",
        "input 의 value 는 type=\"number\" 여도 항상 문자열이다. 문자열끼리 + 하면 덧셈이 아니라 연결이라 \"1\" + \"2\" 가 \"12\" 가 됐다.",
        "Number(\"\") 는 0 이라 빈 칸을 0 으로 치는 요구사항도 따로 처리하지 않아도 된다.",
      ],
      code: stringSumMinimal,
    },
    {
      label: "근본 수정",
      when: "같은 변환이 여러 곳에 필요하거나, '왜 state 를 숫자로 안 두었나요?'까지 답해야 할 때.",
      points: [
        "변환을 toNumber 함수 하나로 모았다. 문자열을 숫자로 바꾸는 규칙(빈 칸은 0, 숫자가 아니면 0)이 한곳에 있다.",
        "state 는 문자열로 둔다. 숫자로 저장하면 칸을 비울 때 0 이 되고, value 가 0 이라 입력창에 0 이 다시 나타나 지울 수 없다.",
        "total 에 number 타입을 적었다. 누가 다시 a + b 로 바꾸면 string 을 number 에 넣는다는 컴파일 에러가 난다.",
        "최소 수정으로 충분한 경우: 입력이 두 칸뿐이고 type=\"number\" 라 숫자가 아닌 문자열이 들어올 일이 없을 때.",
      ],
      code: stringSumRoot,
    },
  ],
  followUps: [
    {
      question: "Number, parseInt, 단항 + 중 무엇을 쓰나요?",
      answer:
        "Number(x) 와 +x 는 같은 변환이다. 문자열 전체가 숫자여야 하고, 빈 문자열은 0 이다. parseInt 는 앞에서부터 읽을 수 있는 만큼만 정수로 읽는다. parseInt(\"1.5\") 는 1, parseInt(\"12px\") 는 12, parseInt(\"\") 는 NaN 이다. 소수를 받아야 하고 빈 칸을 0 으로 쳐야 하므로 Number 가 맞다. parseInt 를 쓴다면 진법 인자(10)를 함께 넘긴다.",
    },
    {
      question: "state 를 처음부터 숫자로 저장하면 안 되나요?",
      answer:
        "setA(Number(event.target.value)) 로 저장하면 사용자가 칸을 비울 때 값이 0 이 되고, value={0} 이라 입력창에 0 이 다시 그려져 지울 수 없다. 처음에 빈 칸을 보여 줄 수도 없다. 입력창에는 사용자가 친 문자열을 그대로 두고 계산할 때 바꾸는 편이 단순하다. 숫자 state 가 꼭 필요하면 number | null 로 빈 상태를 따로 표현한다.",
    },
    {
      question: "event.target.valueAsNumber 를 쓰면 되지 않나요?",
      answer:
        "type=\"number\" 입력에서는 valueAsNumber 로 숫자를 바로 받을 수 있다. 다만 빈 칸이면 NaN 이라 0 으로 바꾸는 처리는 여전히 필요하고, state 를 숫자로 두면 위의 '지울 수 없는 0' 문제가 그대로 생긴다. 계산 시점에 변환하는 지금 방식과 비교해 얻는 게 크지 않다.",
    },
    {
      question: "TypeScript 를 쓰는데 왜 이 버그를 못 잡았나요?",
      answer:
        "a 와 b 는 string 이고 string + string 은 정상적인 문자열 연결이라 타입 에러가 아니다. total 에 마우스를 올리면 string 으로 추론된 게 보인다. 합계가 숫자여야 한다는 의도를 const total: number 처럼 타입으로 적어 두면 그 자리에서 에러가 난다.",
    },
    {
      question: "0.1 과 0.2 를 넣으면 합계가 어떻게 나오나요?",
      answer:
        "0.30000000000000004 가 나온다. JavaScript 숫자는 IEEE 754 배정밀도 부동소수점이라 0.1 을 정확히 표현하지 못한다. 화면에 보일 때 toFixed 나 Intl.NumberFormat 으로 자릿수를 정하고, 금액처럼 정확해야 하는 값은 원 단위 정수로 계산한다.",
    },
  ],
};

const propToStateMinimal = `import { useState } from "react";

function Greeting({ name }: { name: string }) {
  // useState only uses its argument on the first render, so the copy never followed the prop.
  // A value derived from props is just computed during render.
  const displayName = name.trim() || "익명";
  return <p data-testid="greeting">{displayName}님 안녕하세요</p>;
}

export default function App() {
  const [name, setName] = useState("");

  return (
    <div>
      <input aria-label="이름" value={name} onChange={(event) => setName(event.target.value)} />
      <Greeting name={name} />
    </div>
  );
}
`;

const propToStateRoot = `import { useState } from "react";

const ANONYMOUS = "익명";

// Pure function of the prop: the same name always gives the same text,
// and it can be tested without rendering anything.
function displayNameOf(name: string) {
  return name.trim() || ANONYMOUS;
}

// No state here at all. App's "name" is the only source of truth, so there is
// no second copy that can fall behind.
function Greeting({ name }: { name: string }) {
  return <p data-testid="greeting">{displayNameOf(name)}님 안녕하세요</p>;
}

export default function App() {
  const [name, setName] = useState("");

  return (
    <div>
      <input aria-label="이름" value={name} onChange={(event) => setName(event.target.value)} />
      <Greeting name={name} />
    </div>
  );
}
`;

const propToStateKey = `import { useState } from "react";

// Unchanged on purpose: imagine Greeting is shared code that takes only the first name.
function Greeting({ name }: { name: string }) {
  const [displayName] = useState(name.trim() || "익명");
  return <p data-testid="greeting">{displayName}님 안녕하세요</p>;
}

export default function App() {
  const [name, setName] = useState("");

  return (
    <div>
      <input aria-label="이름" value={name} onChange={(event) => setName(event.target.value)} />
      {/* A new key is a new component instance, so useState starts from the new name. */}
      <Greeting key={name} name={name} />
    </div>
  );
}
`;

const propToState: Problem = {
  id: "bug-prop-to-state",
  title: "이름을 바꿔도 그대로인 인사말",
  category: "버그 수정",
  minutes: 6,
  summary: "이름 입력창에 무엇을 써도 인사말은 처음 그대로다. 원인을 찾아 고친다.",
  requirements: [
    "이름이 비어 있으면 인사말은 익명님 안녕하세요 이다.",
    "이름을 쓰는 즉시 인사말이 철수님 안녕하세요 처럼 바뀐다.",
    "이름을 다시 지우면 익명님 안녕하세요 로 돌아간다.",
  ],
  starter: `import { useState } from "react";

function Greeting({ name }: { name: string }) {
  const [displayName] = useState(name.trim() || "익명");
  return <p data-testid="greeting">{displayName}님 안녕하세요</p>;
}

export default function App() {
  const [name, setName] = useState("");

  return (
    <div>
      <input aria-label="이름" value={name} onChange={(event) => setName(event.target.value)} />
      <Greeting name={name} />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const greeting = () => screen.getByTestId("greeting").textContent;
const type = (value: string) => fireEvent.change(screen.getByLabelText("이름"), { target: { value } });

test("처음에는 익명님이다", () => {
  render(<App />);
  expect(greeting()).toBe("익명님 안녕하세요");
});

test("이름을 쓰면 인사말이 바뀐다", () => {
  render(<App />);
  type("철수");
  expect(greeting()).toBe("철수님 안녕하세요");
});

test("이름을 여러 번 바꾸면 마지막 이름을 따른다", () => {
  render(<App />);
  type("철수");
  type("영희");
  expect(greeting()).toBe("영희님 안녕하세요");
});

test("이름을 지우면 익명님으로 돌아간다", () => {
  render(<App />);
  type("철수");
  type("");
  expect(greeting()).toBe("익명님 안녕하세요");
});
`,
  solution: propToStateRoot,
  answers: [
    {
      label: "최소 수정",
      when: "시간이 없을 때. useState 한 줄을 지우고 계산식으로 바꾸면 끝난다.",
      points: [
        "useState(name.trim() || \"익명\") 를 그냥 name.trim() || \"익명\" 계산으로 바꿨다.",
        "useState 의 인자는 컴포넌트가 처음 마운트될 때만 쓰인다. 이후 렌더에서는 무시되므로 state 는 첫 name 인 빈 문자열에서 만든 \"익명\" 에 머물렀다.",
        "props 에서 계산할 수 있는 값은 state 로 복사하지 않고 렌더 중에 계산한다. 값이 App 의 name 한 곳에만 있으니 어긋날 수 없다.",
      ],
      code: propToStateMinimal,
    },
    {
      label: "근본 수정",
      when: "같은 '익명' 규칙이 다른 화면에도 쓰이거나, 리뷰에서 왜 state 가 없어도 되는지 설명해야 할 때.",
      points: [
        "Greeting 에서 state 를 완전히 없앴다. 화면에 보이는 값의 출처가 App 의 name 하나다.",
        "표시 규칙을 displayNameOf 순수 함수로 뺐다. 같은 입력에 같은 출력이라 렌더 없이 단위 테스트할 수 있다.",
        "기본 이름을 ANONYMOUS 상수로 이름 붙여 어디서 바꾸면 되는지 드러냈다.",
        "최소 수정으로 충분한 경우: 규칙이 이 컴포넌트에서만 쓰이면 한 줄 계산이 더 읽기 쉽다. 동작은 둘이 같다.",
      ],
      code: propToStateRoot,
    },
    {
      label: "key 로 초기화",
      when: "Greeting 이 고칠 수 없는 공용 컴포넌트이거나, 첫 값만 받아 내부에서 편집하는 설계를 유지해야 할 때.",
      points: [
        "Greeting 은 그대로 두고 부모에서 key={name} 만 붙였다. key 가 바뀌면 React 는 기존 인스턴스를 버리고 새로 마운트하므로 useState 가 새 name 으로 다시 시작한다.",
        "React 문서가 'prop 이 바뀔 때 state 전체를 초기화하는 방법'으로 소개하는 패턴이다.",
        "지금 과한 이유: 인사말은 입력값에서 계산되는 값이라 state 가 필요 없다. 한 글자 칠 때마다 Greeting 의 DOM 과 state 를 통째로 다시 만든다.",
        "+ 로 바뀌는 조건: Greeting 이 사용자가 고칠 수 있는 자기 state(예: 별명 편집 초안)를 갖고, 다른 사람으로 바뀌면 그 편집을 버려야 할 때.",
      ],
      code: propToStateKey,
    },
  ],
  followUps: [
    {
      question: "useEffect 로 name 이 바뀔 때마다 setDisplayName 하면 안 되나요?",
      answer:
        "동작은 하지만 렌더가 두 번 일어난다. 옛 값으로 한 번 그리고, effect 에서 setState 해서 새 값으로 다시 그린다. 같은 값이 두 군데 있으니 어긋날 여지도 그대로 남는다. React 문서의 'You Might Not Need an Effect' 가 바로 이 경우를 다루고, eslint-plugin-react-hooks 의 set-state-in-effect 규칙도 effect 본문에서 바로 setState 하는 코드를 잡는다.",
    },
    {
      question: "useState(initial) 의 인자는 정확히 언제 쓰이나요?",
      answer:
        "컴포넌트가 마운트되는 첫 렌더에서만 쓰인다. 이후 렌더에서도 인자 식은 매번 평가되지만 결과는 버려진다. 그래서 초기값 계산이 비싸면 useState(() => compute()) 처럼 함수를 넘겨 첫 렌더에서만 실행되게 한다.",
    },
    {
      question: "그럼 props 로 state 를 초기화하는 건 항상 잘못인가요?",
      answer:
        "아니다. 첫 값만 받고 이후는 사용자가 고치는 초안이라면 맞는 패턴이다. 그때는 prop 이름을 initialName, defaultValue 처럼 지어 이후 변경을 따르지 않는다는 걸 드러낸다. 다른 대상으로 바뀔 때 초기화가 필요하면 부모에서 key 를 바꾼다.",
    },
    {
      question: "매 렌더마다 다시 계산해도 성능은 괜찮나요?",
      answer:
        "trim 한 번은 무시할 수 있는 비용이다. 큰 목록을 거르거나 정렬하는 계산이 측정해 보니 느리면 그때 useMemo(() => ..., [name]) 로 감싼다. React Compiler 를 켠 프로젝트라면 컴파일러가 알아서 메모이제이션한다.",
    },
    {
      question: "이 버그를 화면만 보고 어떻게 원인까지 찾나요?",
      answer:
        "React DevTools 의 Components 탭에서 Greeting 을 고르면 props 의 name 은 입력할 때마다 바뀌는데 hooks 의 State 는 \"익명\" 그대로인 게 보인다. 같은 정보가 props 와 state 두 군데 있고 서로 어긋났다는 신호라, useState 의 초기값 동작으로 바로 이어진다.",
    },
  ],
};

const objectDepsMinimal = `import { useEffect, useMemo, useState } from "react";

type Query = { page: number; size: number };
type Props = { fetchItems?: (query: Query) => Promise<string[]> };

const defaultFetchItems = (query: Query) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => {
      const start = (query.page - 1) * query.size;
      resolve(Array.from({ length: query.size }, (_, i) => "항목 " + (start + i + 1)));
    }, 300)
  );

export default function App({ fetchItems = defaultFetchItems }: Props) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<string[]>([]);
  // A new object on every render made the dependency change on every render.
  // useMemo hands back the same object until page changes.
  const query = useMemo(() => ({ page, size: 3 }), [page]);

  useEffect(() => {
    fetchItems(query).then(setItems);
  }, [query, fetchItems]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button onClick={() => setPage(page + 1)}>다음 페이지</button>
    </div>
  );
}
`;

const objectDepsRoot = `import { useEffect, useState } from "react";

type Query = { page: number; size: number };
type Props = { fetchItems?: (query: Query) => Promise<string[]> };

const defaultFetchItems = (query: Query) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => {
      const start = (query.page - 1) * query.size;
      resolve(Array.from({ length: query.size }, (_, i) => "항목 " + (start + i + 1)));
    }, 300)
  );

const PAGE_SIZE = 3;

export default function App({ fetchItems = defaultFetchItems }: Props) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<string[]>([]);

  // "query" was a new object on every render, so the dependency always changed:
  // fetch -> setItems -> render -> new query -> fetch again. Depend on the primitive instead.
  useEffect(() => {
    // A slow answer for an old page must not overwrite the current one.
    let ignore = false;
    fetchItems({ page, size: PAGE_SIZE }).then((next) => {
      if (!ignore) setItems(next);
    });
    return () => {
      ignore = true;
    };
  }, [page, fetchItems]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button onClick={() => setPage((p) => p + 1)}>다음 페이지</button>
    </div>
  );
}
`;

const objectDepsLoop: Problem = {
  id: "bug-object-deps-loop",
  title: "끝없이 다시 불러오는 목록",
  category: "버그 수정",
  minutes: 8,
  summary: "목록은 잘 보이는데, 네트워크 탭을 보면 같은 요청이 쉬지 않고 계속 나간다. 원인을 찾아 고친다.",
  requirements: [
    "처음 화면에 나타날 때 fetchItems 를 한 번만 호출하고 1페이지 항목을 보여 준다.",
    "다음 페이지 를 누르면 한 번 더 호출하고 2페이지 항목을 보여 준다.",
    "그 밖에는 다시 호출하지 않는다.",
  ],
  starter: `import { useEffect, useState } from "react";

type Query = { page: number; size: number };
type Props = { fetchItems?: (query: Query) => Promise<string[]> };

const defaultFetchItems = (query: Query) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => {
      const start = (query.page - 1) * query.size;
      resolve(Array.from({ length: query.size }, (_, i) => "항목 " + (start + i + 1)));
    }, 300)
  );

export default function App({ fetchItems = defaultFetchItems }: Props) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<string[]>([]);
  const query = { page, size: 3 };

  useEffect(() => {
    fetchItems(query).then(setItems);
  }, [query]);

  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button onClick={() => setPage(page + 1)}>다음 페이지</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

type Query = { page: number; size: number };
const fakeFetch = () =>
  fn((query: Query) => {
    const start = (query.page - 1) * query.size;
    return Promise.resolve(Array.from({ length: query.size }, (_, i) => "항목 " + (start + i + 1)));
  });
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));

test("1페이지 항목이 보인다", async () => {
  const fetchItems = fakeFetch();
  render(<App fetchItems={fetchItems} />);
  await screen.findByText("항목 1");
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
});

test("처음에는 한 번만 불러온다", async () => {
  const fetchItems = fakeFetch();
  render(<App fetchItems={fetchItems} />);
  await screen.findByText("항목 1");
  await settle();
  expect(fetchItems).toHaveBeenCalledTimes(1);
});

test("다음 페이지를 누르면 한 번 더 불러온다", async () => {
  const fetchItems = fakeFetch();
  render(<App fetchItems={fetchItems} />);
  await screen.findByText("항목 1");
  fireEvent.click(screen.getByRole("button", { name: "다음 페이지" }));
  await screen.findByText("항목 4");
  await settle();
  expect(fetchItems).toHaveBeenCalledTimes(2);
  expect(fetchItems).toHaveBeenCalledWith({ page: 2, size: 3 });
});
`,
  solution: objectDepsRoot,
  answers: [
    {
      label: "최소 수정",
      when: "구조를 건드리지 않고 무한 요청부터 멈춰야 할 때.",
      points: [
        "query 를 useMemo 로 감싸 page 가 바뀔 때만 새 객체가 되게 했다. deps 에 빠져 있던 fetchItems 도 넣었다.",
        "React 는 deps 를 Object.is 로 비교한다. 렌더마다 새로 만든 객체는 내용이 같아도 다른 값이라 effect 가 매 렌더 다시 돌았다.",
        "루프는 fetch → setItems(새 배열) → 렌더 → 새 query → effect → fetch 순서로 이어졌다. setItems 가 매번 새 배열이라 렌더가 멈추지 않았다.",
      ],
      code: objectDepsMinimal,
    },
    {
      label: "근본 수정",
      when: "면접관이 '페이지를 빠르게 넘기면요?'까지 물을 때. 데이터 요청 effect 의 기본형이다.",
      points: [
        "query 객체를 effect 안에서 만들고 deps 는 원시값 page 로 둔다. 비교 대상이 숫자라 의도가 바로 보이고, useMemo 의 캐시에 effect 실행 횟수를 맡기지 않는다.",
        "ignore 플래그로 경쟁 상태를 막는다. page 가 바뀌면 이전 effect 의 cleanup 이 ignore 를 true 로 만들어, 늦게 도착한 이전 페이지 응답이 현재 목록을 덮지 않는다.",
        "setPage((p) => p + 1) 로 직전 state 기준으로 올린다. 한 이벤트에서 여러 번 불려도 누락되지 않는다.",
        "최소 수정으로 충분한 경우: 응답이 순서대로 온다는 보장이 있거나 query 를 렌더에서도 같이 써야 할 때.",
      ],
      code: objectDepsRoot,
    },
  ],
  followUps: [
    {
      question: "이 버그를 코드를 돌리기 전에 찾을 수 있었나요?",
      answer:
        "eslint-plugin-react-hooks 의 exhaustive-deps 규칙이 잡는다. 이 코드에서는 먼저 fetchItems 가 deps 에 빠졌다고 경고하고, 그걸 채우면 \"The 'query' object makes the dependencies of useEffect Hook change on every render\" 라며 effect 안으로 옮기거나 useMemo 로 감싸라고 제안한다. 경고를 끄지 말고 읽으면 원인이 그대로 적혀 있다. 돌린 뒤라면 네트워크 탭에 같은 요청이 계속 쌓이는 것, React DevTools Profiler 에서 App 이 쉬지 않고 커밋되는 것으로 보인다.",
    },
    {
      question: "useMemo 와 effect 안으로 옮기기 중 무엇이 낫나요?",
      answer:
        "effect 안에서만 쓰는 객체라면 effect 안에서 만든다. deps 가 page 같은 원시값이 되어 이유가 분명하다. query 를 렌더에서도 쓰거나 다른 훅에 넘겨야 할 때 useMemo 로 참조를 고정한다. React 문서는 useMemo 를 성능 최적화로만 기대라고 한다. effect 가 몇 번 도는지 같은 정확성을 useMemo 에 맡기는 건 권하지 않는다.",
    },
    {
      question: "deps 에 JSON.stringify(query) 를 넣으면 어떤가요?",
      answer:
        "문자열이라 내용이 같으면 같다고 비교되어 루프는 멈춘다. 하지만 exhaustive-deps 가 'complex expression in the dependency array' 라고 경고하고, 키 순서가 달라지면 다른 값이 되며, 매 렌더 직렬화를 한다. 필드가 몇 개뿐이면 page, size 를 그대로 나열하는 편이 낫다.",
    },
    {
      question: "ignore 플래그 대신 AbortController 를 쓰면요?",
      answer:
        "AbortController 는 요청 자체를 취소해서 네트워크와 서버 자원도 아낀다. 대신 fetchItems 가 signal 을 받아 fetch 에 넘기도록 API 가 바뀌어야 한다. ignore 플래그는 요청은 끝까지 가게 두고 결과만 버린다. 이 문제처럼 fetchItems 시그니처를 바꿀 수 없으면 ignore 플래그, 직접 fetch 를 부르면 AbortController 를 쓴다.",
    },
    {
      question: "부모가 fetchItems 를 인라인 화살표 함수로 넘기면 어떻게 되나요?",
      answer:
        "부모가 렌더될 때마다 새 함수라 effect 가 다시 돈다. 부모 렌더가 자식 요청 결과와 무관하면 무한 루프까지는 아니지만 불필요한 요청이 생긴다. 부모에서 useCallback 으로 고정하거나, 자식에서 React 19.2 의 useEffectEvent 로 감싸 deps 에서 뺀다. 요청이 많아지면 TanStack Query 처럼 쿼리 키로 캐시와 중복 요청을 관리하는 라이브러리를 쓴다.",
    },
  ],
};

const timeoutStaleMinimal = `import { useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  // The timeout closed over "text" from the render where the button was clicked.
  // A ref is one box shared by every render, so the callback reads the newest value.
  const latestText = useRef(text);

  function change(value: string) {
    latestText.current = value;
    setText(value);
  }

  function sendLater() {
    setTimeout(() => setSent(latestText.current), 3000);
  }

  return (
    <div>
      <input aria-label="메시지" value={text} onChange={(event) => change(event.target.value)} />
      <button onClick={sendLater}>보내기</button>
      {sent !== null && <p data-testid="sent">전송됨: {sent}</p>}
    </div>
  );
}
`;

const timeoutStaleRoot = `import { useEffect, useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  // The timeout callback closed over "text" from the render where the button was clicked.
  // A ref is one shared box, so reading it later gives the newest value.
  // It is written in the event handler, not during render: render must stay pure.
  const latestText = useRef(text);
  const timer = useRef<number | undefined>(undefined);

  // Leaving the screen cancels a pending send.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function change(value: string) {
    latestText.current = value;
    setText(value);
  }

  function sendLater() {
    // A second click reschedules instead of sending twice.
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSent(latestText.current), 3000);
  }

  return (
    <div>
      <input aria-label="메시지" value={text} onChange={(event) => change(event.target.value)} />
      <button onClick={sendLater}>보내기</button>
      {sent !== null && <p data-testid="sent">전송됨: {sent}</p>}
    </div>
  );
}
`;

const timeoutStale: Problem = {
  id: "bug-timeout-stale",
  title: "예약 전송이 고치기 전 내용을 보낸다",
  category: "버그 수정",
  minutes: 8,
  summary: "보내기를 누르고 3초 안에 메시지를 고쳐도, 3초 뒤에는 고치기 전 내용이 전송된다. 원인을 찾아 고친다.",
  requirements: [
    "보내기를 누르면 3초 뒤에 전송된다. 그 전에는 전송됨 문구가 없다.",
    "3초 안에 입력창을 고치면, 전송되는 것은 3초가 되는 순간의 내용이다.",
    "전송되면 전송됨: 내용 이 보인다.",
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  function sendLater() {
    setTimeout(() => setSent(text), 3000);
  }

  return (
    <div>
      <input aria-label="메시지" value={text} onChange={(event) => setText(event.target.value)} />
      <button onClick={sendLater}>보내기</button>
      {sent !== null && <p data-testid="sent">전송됨: {sent}</p>}
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const type = (value: string) => fireEvent.change(screen.getByLabelText("메시지"), { target: { value } });
const send = () => fireEvent.click(screen.getByRole("button", { name: "보내기" }));
const sent = () => screen.queryByTestId("sent");

test("3초 전에는 전송되지 않는다", () => {
  useFakeTimers();
  render(<App />);
  type("안녕");
  send();
  act(() => advanceTimers(2900));
  expect(sent()).toBeNull();
});

test("고치지 않으면 쓴 내용이 전송된다", () => {
  useFakeTimers();
  render(<App />);
  type("안녕");
  send();
  act(() => advanceTimers(3000));
  expect(sent()!.textContent).toBe("전송됨: 안녕");
});

test("3초 안에 고치면 고친 내용이 전송된다", () => {
  useFakeTimers();
  render(<App />);
  type("안녕");
  send();
  act(() => advanceTimers(1000));
  type("안녕하세요");
  act(() => advanceTimers(2000));
  expect(sent()!.textContent).toBe("전송됨: 안녕하세요");
});
`,
  solution: timeoutStaleRoot,
  answers: [
    {
      label: "최소 수정",
      when: "시간 안에 '고친 내용이 전송된다'만 맞추면 될 때.",
      points: [
        "latestText ref 를 두고, onChange 에서 ref 와 state 를 함께 갱신한다. 타이머 콜백은 text 대신 latestText.current 를 읽는다.",
        "원인은 클로저다. text 는 렌더마다 새로 생기는 지역 상수이고, sendLater 는 클릭한 렌더의 text 를 잡아 둔다. 3초 뒤 콜백이 보는 건 그 렌더의 값이다.",
        "ref 는 모든 렌더가 같은 객체를 공유한다. 콜백이 실행되는 순간 .current 를 읽으므로 그때의 최신 값이 나온다.",
        "ref 는 렌더 중이 아니라 이벤트 핸들러에서 쓴다. 렌더 중 ref 쓰기는 React 문서가 금하는 패턴이다.",
      ],
      code: timeoutStaleMinimal,
    },
    {
      label: "근본 수정",
      when: "실제 예약 전송처럼 중복 전송과 화면 이탈까지 고려해야 할 때.",
      points: [
        "타이머 id 를 ref 에 저장해, 보내기를 다시 누르면 이전 예약을 지우고 새로 잡는다. 최소 수정은 두 번 누르면 두 번 전송된다.",
        "언마운트될 때 cleanup 에서 clearTimeout 한다. 사용자가 3초 안에 화면을 떠나면 전송하지 않는다.",
        "window.setTimeout 을 써서 반환 타입을 number 로 고정했다. Node 타입이 섞인 프로젝트에서 NodeJS.Timeout 과 충돌하지 않는다.",
        "최소 수정으로 충분한 경우: 버튼을 누른 뒤 비활성화하는 등 중복 예약이 구조적으로 불가능하고, 이탈 후 전송돼도 문제가 없을 때.",
      ],
      code: timeoutStaleRoot,
    },
  ],
  followUps: [
    {
      question: "setTimeout 안의 text 가 왜 옛날 값인가요?",
      answer:
        "함수 컴포넌트는 렌더마다 다시 호출되고, text 는 그 호출의 지역 상수다. 클릭한 렌더에서 만든 sendLater 와 그 안의 화살표 함수는 그 렌더의 text 를 클로저로 잡는다. 이후 입력으로 새 렌더가 생겨도 이미 예약된 콜백이 가리키는 변수는 바뀌지 않는다. 콜백 안에서 console.log(text) 를 찍어 보면 클릭 시점의 값이 나와 바로 확인된다.",
    },
    {
      question: "렌더 본문에서 latestText.current = text 로 갱신하면 더 간단하지 않나요?",
      answer:
        "React 문서는 초기화를 빼고는 렌더 중에 ref.current 를 읽거나 쓰지 말라고 한다. 렌더는 순수해야 하고, 동시성 렌더에서는 렌더 결과가 화면에 반영되지 않고 버려질 수 있어 커밋되지 않은 값이 ref 에 남을 수 있다. eslint-plugin-react-hooks 의 refs 규칙도 이 코드를 잡는다. 이벤트 핸들러에서 쓰거나 useEffect 에서 동기화한다.",
    },
    {
      question: "setText(prev => { setSent(prev); return prev; }) 로 최신 값을 꺼내면 안 되나요?",
      answer:
        "업데이터 함수는 순수해야 한다. 업데이터가 언제 실행될지는 React 가 정하고(보통 다음 렌더 중이다), StrictMode 개발 모드에서는 두 번 부른다. 그 안에서 setSent 같은 다른 업데이트를 일으키면 언제 몇 번 실행될지 기대할 수 없다. 최신 값을 읽기 위한 공유 상자가 필요하면 ref 가 맞는 도구다.",
    },
    {
      question: "3초 안에 보내기를 두 번 누르면 어떻게 되나요?",
      answer:
        "최소 수정은 타이머가 두 개 생겨 첫 클릭 3초 뒤와 두 번째 클릭 3초 뒤에 각각 전송된다. 근본 수정은 새로 예약하기 전에 이전 타이머를 지워 마지막 클릭 기준으로 한 번만 보낸다. 디바운스와 같은 동작이다. 반대로 첫 예약을 지키고 싶으면 예약 중일 때 버튼을 비활성화한다. 어느 쪽인지는 요구사항에 따라 정한다.",
    },
    {
      question: "useEffectEvent 로 최신 text 를 읽으면 안 되나요?",
      answer:
        "useEffectEvent 로 만든 함수는 effect 안에서만 호출하도록 정해져 있다. 여기서는 클릭 핸들러가 직접 setTimeout 을 거니 맞지 않는다. 예약 상태를 state 로 두고 effect 에서 타이머를 거는 구조로 바꾸면 그 effect 안에서 쓸 수 있지만, 이 문제에서는 ref 가 더 짧고 분명하다.",
    },
  ],
};

const sortMutationMinimal = `import { useState } from "react";

// 가입 순서
const MEMBERS = ["다현", "가윤", "나래", "라희"];

export default function App() {
  const [sorted, setSorted] = useState(false);
  // Array.prototype.sort sorts in place, so it rewrote MEMBERS itself. Sort a copy.
  const list = sorted ? [...MEMBERS].sort() : MEMBERS;

  return (
    <div>
      <label>
        <input type="checkbox" checked={sorted} onChange={(event) => setSorted(event.target.checked)} />
        이름순
      </label>
      <ol>
        {list.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
    </div>
  );
}
`;

const sortMutationRoot = `import { useState } from "react";

// 가입 순서. readonly: TypeScript now rejects sort(), push() and other in-place methods on it.
const MEMBERS: readonly string[] = ["다현", "가윤", "나래", "라희"];

// Compare as Korean text instead of by UTF-16 code units.
const byName = (a: string, b: string) => a.localeCompare(b, "ko");

export default function App() {
  const [sorted, setSorted] = useState(false);
  // Sort a copy; the source keeps its order for the next render.
  const list = sorted ? [...MEMBERS].sort(byName) : MEMBERS;

  return (
    <div>
      <label>
        <input type="checkbox" checked={sorted} onChange={(event) => setSorted(event.target.checked)} />
        이름순
      </label>
      <ol>
        {list.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
    </div>
  );
}
`;

const sortMutation: Problem = {
  id: "bug-sort-mutation",
  title: "정렬을 꺼도 돌아오지 않는 순서",
  category: "버그 수정",
  minutes: 6,
  summary: "이름순 을 켰다가 끄면 가입 순서로 돌아가야 하는데, 이름순 그대로 남는다. 원인을 찾아 고친다.",
  requirements: [
    "처음에는 가입 순서(다현, 가윤, 나래, 라희)로 보인다.",
    "이름순 을 체크하면 가나다순으로 보인다.",
    "다시 체크를 풀면 가입 순서로 돌아간다.",
  ],
  starter: `import { useState } from "react";

// 가입 순서
const MEMBERS = ["다현", "가윤", "나래", "라희"];

export default function App() {
  const [sorted, setSorted] = useState(false);
  const list = sorted ? MEMBERS.sort() : MEMBERS;

  return (
    <div>
      <label>
        <input type="checkbox" checked={sorted} onChange={(event) => setSorted(event.target.checked)} />
        이름순
      </label>
      <ol>
        {list.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const names = () => screen.getAllByRole("listitem").map((li) => li.textContent);
const toggle = () => fireEvent.click(screen.getByRole("checkbox"));

test("처음에는 가입 순서다", () => {
  render(<App />);
  expect(names()).toEqual(["다현", "가윤", "나래", "라희"]);
});

test("이름순을 켜면 가나다순이다", () => {
  render(<App />);
  toggle();
  expect(names()).toEqual(["가윤", "나래", "다현", "라희"]);
});

test("이름순을 끄면 가입 순서로 돌아간다", () => {
  render(<App />);
  toggle();
  toggle();
  expect(names()).toEqual(["다현", "가윤", "나래", "라희"]);
});
`,
  solution: sortMutationMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "6분 안에 순서 복원만 고치면 될 때.",
      points: [
        "MEMBERS.sort() 를 [...MEMBERS].sort() 로 바꿨다. 복사본을 정렬한다.",
        "sort 는 새 배열을 만들지 않고 원본을 그 자리에서 정렬한 뒤 같은 배열을 돌려준다.",
        "MEMBERS 는 모듈 상수라 렌더가 끝나도 남는다. 한 번 정렬되면 체크를 풀었을 때 보여 주는 MEMBERS 자체가 이미 가나다순이었다.",
      ],
      code: sortMutationMinimal,
    },
    {
      label: "근본 수정",
      when: "같은 실수가 다시 들어오지 않게 막고, 실제 이름 데이터처럼 정렬 규칙까지 챙겨야 할 때.",
      points: [
        "MEMBERS 를 readonly string[] 로 선언했다. 누가 다시 MEMBERS.sort() 를 쓰면 컴파일 에러가 난다.",
        "비교 함수로 localeCompare(b, \"ko\") 를 넘겼다. 기본 sort 는 UTF-16 코드 단위 순서라 영문 대소문자나 다른 문자가 섞이면 사람이 기대하는 순서와 다르다.",
        "브라우저 지원 범위가 맞으면 [...MEMBERS].sort(byName) 대신 MEMBERS.toSorted(byName) 로 의도를 더 짧게 쓸 수 있다.",
        "최소 수정으로 충분한 경우: 이름이 모두 한글 완성형 음절이라 코드 순서가 곧 가나다순이고, 상수를 건드릴 코드가 이 한 곳뿐일 때.",
      ],
      code: sortMutationRoot,
    },
  ],
  followUps: [
    {
      question: "const 로 선언했는데 왜 배열이 바뀌었나요?",
      answer:
        "const 는 변수에 다른 값을 다시 할당하는 것만 막는다. 변수가 가리키는 배열의 내용은 바꿀 수 있다. 내용까지 막으려면 런타임에는 Object.freeze, 타입에서는 readonly 나 as const 를 쓴다.",
    },
    {
      question: "이런 원본 변경은 어떻게 찾나요?",
      answer:
        "개발 중에 상수를 Object.freeze 해 두면 sort 가 읽기 전용 속성에 쓰려다 TypeError 를 던져 바로 드러난다. 타입에서는 readonly string[] 로 선언하면 sort, push, splice 같은 변경 메서드가 타입에 없어 컴파일 단계에서 막힌다. 화면만 보고 있다면 정렬을 켜기 전과 끈 뒤 MEMBERS 를 console.log 로 비교하면 원본이 바뀐 게 보인다.",
    },
    {
      question: "toSorted 를 쓰면 안 되나요?",
      answer:
        "ES2023 의 toSorted 는 복사본을 정렬해 돌려주므로 의도가 더 잘 드러난다. 다만 Chrome 110, Safari 16, Firefox 115 이상에서 지원되고, TypeScript 는 lib 에 ES2023 이상이 있어야 타입을 안다. 지원 범위를 모르는 자리에서는 [...arr].sort() 가 안전하다.",
    },
    {
      question: "비교 함수 없이 sort() 하면 무엇이 문제인가요?",
      answer:
        "기본 sort 는 요소를 문자열로 바꿔 UTF-16 코드 단위 순서로 비교한다. 숫자 [10, 9, 1] 은 [1, 10, 9] 가 된다. 한글 완성형 음절은 코드 순서가 가나다순과 같아서 이 문제에서는 맞게 나오지만, 대문자가 소문자보다 앞에 오는 등 언어가 섞이면 어긋난다. 숫자는 (a, b) => a - b, 사람이 읽는 문자열은 localeCompare 나 Intl.Collator 로 비교한다.",
    },
    {
      question: "정렬 결과를 useMemo 로 감싸야 하나요?",
      answer:
        "네 명이라 매 렌더 정렬해도 비용이 무시할 수준이다. 목록이 수천 개이고 다른 state 가 바뀔 때마다 다시 정렬하는 게 측정상 느리면 그때 useMemo 로 정렬 결과를 캐시한다. 측정 없이 미리 넣을 이유는 없다.",
    },
  ],
};

const nestedStateMinimal = `import { useState } from "react";

type Form = { name: string; address: Record<string, string> };

export default function App() {
  const [form, setForm] = useState<Form>({ name: "", address: { city: "", zip: "" } });

  return (
    <div>
      <input aria-label="이름" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      {/* "...form" copies only the top level. Copy the nested address too, or the other field is lost. */}
      <input
        aria-label="도시"
        value={form.address.city || ""}
        onChange={(event) => setForm({ ...form, address: { ...form.address, city: event.target.value } })}
      />
      <input
        aria-label="우편번호"
        value={form.address.zip || ""}
        onChange={(event) => setForm({ ...form, address: { ...form.address, zip: event.target.value } })}
      />
      <p data-testid="preview">
        {form.name} / {form.address.city} / {form.address.zip}
      </p>
    </div>
  );
}
`;

const nestedStateRoot = `import { useState } from "react";

// Exact keys instead of Record<string, string>: an address missing "zip" is now a type error.
type Address = { city: string; zip: string };
type Form = { name: string; address: Address };

export default function App() {
  const [form, setForm] = useState<Form>({ name: "", address: { city: "", zip: "" } });

  // The updater form builds on the latest state, even when several updates are queued.
  function setName(name: string) {
    setForm((prev) => ({ ...prev, name }));
  }

  // Copy every level on the way down: the form, then the address inside it.
  function setAddress(field: keyof Address, value: string) {
    setForm((prev) => ({ ...prev, address: { ...prev.address, [field]: value } }));
  }

  return (
    <div>
      <input aria-label="이름" value={form.name} onChange={(event) => setName(event.target.value)} />
      <input aria-label="도시" value={form.address.city} onChange={(event) => setAddress("city", event.target.value)} />
      <input aria-label="우편번호" value={form.address.zip} onChange={(event) => setAddress("zip", event.target.value)} />
      <p data-testid="preview">
        {form.name} / {form.address.city} / {form.address.zip}
      </p>
    </div>
  );
}
`;

const nestedState: Problem = {
  id: "bug-nested-state",
  title: "도시를 쓰면 지워지는 우편번호",
  category: "버그 수정",
  minutes: 7,
  summary: "우편번호를 먼저 쓰고 도시를 쓰면 우편번호가 사라진다. 반대로 해도 마찬가지다. 원인을 찾아 고친다.",
  requirements: [
    "이름, 도시, 우편번호를 어떤 순서로 써도 서로 지워지지 않는다.",
    "미리보기에는 이름 / 도시 / 우편번호 가 보인다.",
  ],
  starter: `import { useState } from "react";

type Form = { name: string; address: Record<string, string> };

export default function App() {
  const [form, setForm] = useState<Form>({ name: "", address: { city: "", zip: "" } });

  return (
    <div>
      <input aria-label="이름" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      <input
        aria-label="도시"
        value={form.address.city || ""}
        onChange={(event) => setForm({ ...form, address: { city: event.target.value } })}
      />
      <input
        aria-label="우편번호"
        value={form.address.zip || ""}
        onChange={(event) => setForm({ ...form, address: { zip: event.target.value } })}
      />
      <p data-testid="preview">
        {form.name} / {form.address.city} / {form.address.zip}
      </p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const preview = () => screen.getByTestId("preview").textContent;
const valueOf = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;

test("우편번호 다음에 도시를 써도 둘 다 남는다", () => {
  render(<App />);
  fill("우편번호", "12345");
  fill("도시", "서울");
  expect(preview()).toBe(" / 서울 / 12345");
  expect(valueOf("우편번호")).toBe("12345");
});

test("도시 다음에 우편번호를 써도 둘 다 남는다", () => {
  render(<App />);
  fill("도시", "부산");
  fill("우편번호", "48000");
  expect(preview()).toBe(" / 부산 / 48000");
  expect(valueOf("도시")).toBe("부산");
});

test("세 칸을 모두 쓰면 미리보기에 전부 보인다", () => {
  render(<App />);
  fill("이름", "철수");
  fill("도시", "대구");
  fill("우편번호", "41000");
  fill("이름", "영희");
  expect(preview()).toBe("영희 / 대구 / 41000");
});
`,
  solution: nestedStateRoot,
  answers: [
    {
      label: "최소 수정",
      when: "7분 안에 두 입력이 서로 지우지 않게만 하면 될 때.",
      points: [
        "address: { city } 를 address: { ...form.address, city } 로 바꿨다. 우편번호 쪽도 같다.",
        "{ ...form } 은 1단계만 복사한다. 원래 코드는 address 를 필드 하나짜리 새 객체로 통째로 바꿔서 다른 필드가 사라졌다.",
        "address 가 Record<string, string> 이라 { city } 만 있는 객체도 타입 검사를 통과했다. 그래서 컴파일 단계에서 못 잡았다.",
      ],
      code: nestedStateMinimal,
    },
    {
      label: "근본 수정",
      when: "폼 필드가 더 늘어날 예정이거나, 리뷰에서 타입으로 재발을 막으라는 요구가 있을 때.",
      points: [
        "Address 를 { city: string; zip: string } 로 좁혔다. 한 필드만 넣은 address 는 이제 컴파일 에러다.",
        "타입이 키를 보장하니 value 의 || \"\" 를 지웠다. 그 코드는 값이 undefined 가 되어 input 이 uncontrolled 로 바뀌는 경고를 가리고 있었다.",
        "setAddress(field, value) 하나로 중첩 복사를 모았다. field 는 keyof Address 라 오타가 컴파일 에러가 된다.",
        "setForm((prev) => ...) 함수형 업데이트로 대기 중인 업데이트 위에 쌓는다. 한 이벤트에서 두 필드를 바꿔도 앞의 변경을 덮지 않는다.",
        "최소 수정으로 충분한 경우: 필드가 두세 개로 고정이고 이 컴포넌트에서만 쓰는 폼일 때.",
      ],
      code: nestedStateRoot,
    },
  ],
  followUps: [
    {
      question: "스프레드가 얕은 복사라는 게 정확히 무슨 뜻인가요?",
      answer:
        "{ ...form } 은 form 의 1단계 속성만 새 객체에 옮긴다. address 는 객체 자체가 아니라 같은 객체를 가리키는 참조가 복사된다. 그래서 address 안을 바꾸려면 그 단계도 { ...form.address, city } 처럼 새로 만들어야 한다. 원래 코드는 그 단계에서 스프레드를 빠뜨려 address 를 { city } 하나로 바꿔 버렸다.",
    },
    {
      question: "value 에 있던 || \"\" 는 왜 있었고, 왜 지웠나요?",
      answer:
        "버그 때문에 address.zip 이 undefined 가 되면 value={undefined} 가 되어 input 이 controlled 에서 uncontrolled 로 바뀌고, React 가 'A component is changing a controlled input to be uncontrolled' 경고를 낸다. || \"\" 는 그 증상을 가리는 코드였다. 타입으로 두 키가 항상 있다고 보장하면 필요 없고, 남겨 두면 다음 버그도 같이 가린다.",
    },
    {
      question: "form.address.city = value; setForm(form) 처럼 바로 바꾸면요?",
      answer:
        "같은 객체를 넘기면 React 가 Object.is 로 이전 state 와 같다고 보고 렌더를 건너뛴다. 화면이 안 바뀌다가 다른 이유로 렌더될 때 바뀐 값이 갑자기 나타난다. 이전 state 를 기억하는 memo 나 effect deps 비교도 깨진다. state 는 항상 새 객체로 바꾼다.",
    },
    {
      question: "함수형 업데이트는 이 문제에서 꼭 필요했나요?",
      answer:
        "이 문제처럼 입력 하나에 업데이트 하나라면 결과는 같다. 차이는 한 이벤트에서 여러 번 setForm 할 때 난다. setForm({ ...form, ... }) 의 form 은 이 렌더 시점 값이라 두 번째 호출이 첫 번째 결과를 덮는다. prev 를 받으면 앞의 업데이트가 반영된 값을 받는다. 필드별 setter 를 공용으로 만들면 어디서 어떻게 불릴지 모르므로 함수형으로 쓴다.",
    },
    {
      question: "중첩 state 말고 다른 구조는 없나요?",
      answer:
        "필드가 고정이면 { name, city, zip } 로 평평하게 두면 복사가 한 단계로 준다. 서버가 중첩 구조를 요구하면 보낼 때 변환한다. 중첩이 깊고 업데이트 종류가 많으면 useReducer 로 업데이트 로직을 한곳에 모으거나, Immer 로 draft 를 직접 수정하는 문법을 쓴다. 폼이 크면 React Hook Form 같은 폼 라이브러리를 검토한다.",
    },
  ],
};

const innerComponentMinimal = `import { useState } from "react";

// Declared inside App, LikeButton was a brand-new component type on every App render,
// so React unmounted the old one (and its state) and mounted a fresh one. Declare it once.
function LikeButton() {
  const [likes, setLikes] = useState(0);
  return <button onClick={() => setLikes(likes + 1)}>좋아요 {likes}</button>;
}

export default function App() {
  const [query, setQuery] = useState("");

  return (
    <div>
      <input aria-label="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p>검색어: {query}</p>
      <LikeButton />
    </div>
  );
}
`;

const innerComponentRoot = `import { useState } from "react";

// Both components are declared at module level, so their type is the same on every render.
function LikeButton() {
  const [likes, setLikes] = useState(0);
  return <button onClick={() => setLikes((n) => n + 1)}>좋아요 {likes}</button>;
}

// The search text lives next to the only UI that uses it. Typing now re-renders
// SearchBox alone; App and LikeButton are not rendered at all.
function SearchBox() {
  const [query, setQuery] = useState("");
  return (
    <>
      <input aria-label="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p>검색어: {query}</p>
    </>
  );
}

export default function App() {
  return (
    <div>
      <SearchBox />
      <LikeButton />
    </div>
  );
}
`;

const innerComponent: Problem = {
  id: "bug-inner-component",
  title: "검색하면 0으로 돌아가는 좋아요",
  category: "버그 수정",
  minutes: 7,
  summary: "좋아요를 몇 번 누른 뒤 검색창에 글자를 쓰면 좋아요가 0으로 돌아간다. 원인을 찾아 고친다.",
  requirements: [
    "좋아요 버튼을 누를 때마다 숫자가 1씩 올라간다.",
    "검색창에 글자를 써도 좋아요 숫자는 그대로다.",
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [query, setQuery] = useState("");

  function LikeButton() {
    const [likes, setLikes] = useState(0);
    return <button onClick={() => setLikes(likes + 1)}>좋아요 {likes}</button>;
  }

  return (
    <div>
      <input aria-label="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p>검색어: {query}</p>
      <LikeButton />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const like = () => screen.getByRole("button", { name: /좋아요/ });
const type = (value: string) => fireEvent.change(screen.getByLabelText("검색"), { target: { value } });

test("좋아요를 누르면 1씩 올라간다", () => {
  render(<App />);
  fireEvent.click(like());
  fireEvent.click(like());
  expect(like().textContent).toBe("좋아요 2");
});

test("검색어를 써도 좋아요는 그대로다", () => {
  render(<App />);
  fireEvent.click(like());
  fireEvent.click(like());
  type("리");
  type("리액");
  expect(like().textContent).toBe("좋아요 2");
  expect(screen.getByText("검색어: 리액")).toBeTruthy();
});
`,
  solution: innerComponentMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "7분 안에 좋아요가 초기화되지 않게만 하면 될 때.",
      points: [
        "LikeButton 선언을 App 바깥, 모듈 최상위로 옮겼다. 코드 내용은 그대로다.",
        "React 는 같은 자리의 요소 type 이 이전 렌더와 같아야 state 를 유지한다. App 안에서 선언한 함수는 App 이 렌더될 때마다 새 함수라 type 이 매번 달랐다.",
        "검색어를 칠 때마다 App 이 렌더되고, 그때마다 예전 LikeButton 이 언마운트되고 새 LikeButton 이 0 으로 마운트됐다.",
      ],
      code: innerComponentMinimal,
    },
    {
      label: "근본 수정",
      when: "검색어가 검색 영역에서만 쓰이고, 입력할 때 관계없는 부분까지 렌더되는 것도 줄이고 싶을 때.",
      points: [
        "query state 를 쓰는 입력과 문구만 SearchBox 로 묶었다. 검색어를 쳐도 App 과 LikeButton 은 렌더되지 않는다.",
        "state 를 쓰는 곳 가까이 두면 그 state 가 바뀔 때 다시 그려지는 범위가 좁아진다. memo 없이 얻는 최적화다.",
        "setLikes((n) => n + 1) 로 직전 state 기준으로 올린다. 같은 이벤트에서 여러 번 불려도 누락되지 않는다.",
        "최소 수정으로 충분한 경우: 검색어로 아래 목록을 거르는 등 App 의 다른 부분이 query 를 써야 할 때. 그때는 query 를 App 에 두고 필요한 자식에 props 로 넘긴다.",
      ],
      code: innerComponentRoot,
    },
  ],
  followUps: [
    {
      question: "컴포넌트를 안에 선언하면 왜 state 가 초기화되나요?",
      answer:
        "React 는 렌더 결과를 이전 트리와 비교할 때 같은 위치의 요소 type 이 같으면 기존 인스턴스와 state 를 유지하고, 다르면 이전 것을 언마운트하고 새로 마운트한다. 함수 type 은 참조로 비교된다. App 안의 function LikeButton 은 App 이 호출될 때마다 새로 만들어지는 함수라 매번 다른 type 이다. DOM 도 새로 만들어지므로 포커스나 입력 중인 값도 같이 잃는다.",
    },
    {
      question: "안에 선언하던 이유가 App 의 값을 쓰려는 거였다면요?",
      answer:
        "props 로 넘긴다. 안쪽 선언은 대개 클로저로 부모 변수를 쓰려는 의도인데, <LikeButton query={query} /> 처럼 받으면 같은 값을 쓰면서 type 은 고정된다. 넘길 값이 많아지면 그 묶음을 Context 로 내린다.",
    },
    {
      question: "{LikeButton()} 처럼 함수로 호출하면 되지 않나요?",
      answer:
        "그러면 LikeButton 은 컴포넌트가 아니라 App 안에서 실행되는 평범한 함수가 되고, 그 안의 useState 는 App 의 훅이 된다. 이 경우 리셋은 안 되지만, 조건부로 부르거나 목록에서 여러 번 부르는 순간 App 의 훅 순서가 바뀌어 깨진다. DevTools 에서도 별도 컴포넌트로 보이지 않는다. 컴포넌트는 JSX 로 렌더한다.",
    },
    {
      question: "이 버그는 어떻게 미리 찾나요?",
      answer:
        "eslint-plugin-react-hooks 7 의 recommended 설정에 있는 static-components 규칙이 렌더 중에 만든 컴포넌트를 'Components created during render will reset their state each time they are created' 로 잡는다. 실행 중에는 React DevTools 의 Components 탭에서 입력할 때마다 LikeButton 의 state 가 0 으로 돌아오는 것, 또는 LikeButton 안에 useEffect(() => console.log(\"mount\"), []) 를 넣어 입력마다 찍히는 것으로 확인한다.",
    },
    {
      question: "SearchBox 로 나누는 것과 React.memo 로 LikeButton 을 감싸는 것은 어떻게 다른가요?",
      answer:
        "memo 는 부모가 렌더될 때 props 를 비교해 같으면 자식 렌더를 건너뛴다. 비교 비용이 들고, props 로 객체나 함수를 넘기면 참조가 매번 바뀌어 효과가 사라진다. state 를 쓰는 곳으로 내리면 부모 자체가 렌더되지 않으므로 비교할 일이 없다. 구조로 해결할 수 있으면 구조를 먼저 바꾸고, 그래도 느린 곳을 측정한 뒤 memo 를 쓴다.",
    },
  ],
};

const buttonSubmitMinimal = `import { useState, type FormEvent } from "react";

type Props = { onSubmit?: (tags: string[]) => void };

export default function App({ onSubmit = (tags) => console.log(tags) }: Props) {
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  function addTag() {
    const tag = draft.trim();
    if (!tag) return;
    setTags([...tags, tag]);
    setDraft("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(tags);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input aria-label="태그" value={draft} onChange={(event) => setDraft(event.target.value)} />
      {/* A button inside a form defaults to type="submit", so "추가" also submitted the form. */}
      <button type="button" onClick={addTag}>
        추가
      </button>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <button type="submit">저장</button>
    </form>
  );
}
`;

const buttonSubmitRoot = `import { useState, type FormEvent, type KeyboardEvent } from "react";

type Props = { onSubmit?: (tags: string[]) => void };

export default function App({ onSubmit = (tags) => console.log(tags) }: Props) {
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  function addTag() {
    const tag = draft.trim();
    // A duplicate would also give two list items the same key.
    if (!tag || tags.includes(tag)) return;
    setTags([...tags, tag]);
    setDraft("");
  }

  // Enter in a text field submits the form (implicit submission), so it would save
  // instead of add. Make Enter mean "add", but not while a Korean IME is still composing.
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    addTag();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(tags);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        aria-label="태그"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {/* Every button in a form states its type: only "저장" submits. */}
      <button type="button" onClick={addTag}>
        추가
      </button>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <button type="submit">저장</button>
    </form>
  );
}
`;

const buttonSubmit: Problem = {
  id: "bug-button-submit",
  title: "추가만 눌렀는데 저장된다",
  category: "버그 수정",
  minutes: 6,
  summary: "태그 추가 를 누르면 태그가 목록에 붙는 대신 폼이 바로 저장된다. 원인을 찾아 고친다.",
  requirements: [
    "추가 를 누르면 입력한 태그가 목록에 붙고 입력창이 비워진다. 이때 onSubmit 은 호출되지 않는다.",
    "저장 을 누르면 지금까지 추가한 태그 배열로 onSubmit 이 한 번 호출된다.",
    "빈 칸은 추가하지 않는다.",
  ],
  starter: `import { useState, type FormEvent } from "react";

type Props = { onSubmit?: (tags: string[]) => void };

export default function App({ onSubmit = (tags) => console.log(tags) }: Props) {
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  function addTag() {
    const tag = draft.trim();
    if (!tag) return;
    setTags([...tags, tag]);
    setDraft("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(tags);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input aria-label="태그" value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button onClick={addTag}>추가</button>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <button type="submit">저장</button>
    </form>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

const type = (value: string) => fireEvent.change(screen.getByLabelText("태그"), { target: { value } });
const add = () => fireEvent.click(screen.getByRole("button", { name: "추가" }));
const save = () => fireEvent.click(screen.getByRole("button", { name: "저장" }));
const tags = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

test("추가를 누르면 목록에 붙고 저장되지 않는다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("react");
  add();
  expect(tags()).toEqual(["react"]);
  expect((screen.getByLabelText("태그") as HTMLInputElement).value).toBe("");
  expect(onSubmit).toHaveBeenCalledTimes(0);
});

test("빈 칸은 추가하지 않는다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("  ");
  add();
  expect(tags()).toEqual([]);
  expect(onSubmit).toHaveBeenCalledTimes(0);
});

test("저장을 누르면 추가한 태그로 한 번 호출된다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("react");
  add();
  type("ts");
  add();
  save();
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledWith(["react", "ts"]);
});
`,
  solution: buttonSubmitMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "6분 안에 '추가가 저장까지 해 버린다'만 고치면 될 때.",
      points: [
        "추가 버튼에 type=\"button\" 을 붙였다. 한 속성 수정이다.",
        "form 안의 button 은 type 을 적지 않으면 submit 버튼이다. 그래서 추가를 누르면 addTag 가 실행된 뒤 폼 제출까지 일어나 onSubmit 이 호출됐다.",
        "handleSubmit 의 preventDefault 는 페이지 새로고침만 막을 뿐, onSubmit 호출 자체는 막지 않는다.",
      ],
      code: buttonSubmitMinimal,
    },
    {
      label: "근본 수정",
      when: "실제 태그 입력처럼 키보드로 쓰는 경우와 한글 입력까지 챙겨야 할 때.",
      points: [
        "입력창에서 Enter 를 누르면 브라우저가 폼을 제출한다(암묵적 제출). 최소 수정만으로는 Enter 가 저장이 되므로, keydown 에서 Enter 를 막고 addTag 를 부른다.",
        "event.nativeEvent.isComposing 이면 무시한다. 한글을 조합하는 중에 누른 Enter 는 조합 확정용이라, 처리하면 마지막 글자가 남거나 두 번 추가될 수 있다.",
        "이미 있는 태그는 추가하지 않는다. 중복이 들어가면 key={tag} 가 겹쳐 React 가 같은 key 경고를 낸다.",
        "최소 수정으로 충분한 경우: 마우스로 추가 버튼만 누르는 화면이고, Enter 로 저장되는 게 오히려 기대 동작일 때.",
      ],
      code: buttonSubmitRoot,
    },
  ],
  followUps: [
    {
      question: "button 의 기본 type 이 왜 submit 인가요?",
      answer:
        "HTML 명세에서 type 속성이 없거나 잘못된 button 은 submit 버튼으로 취급한다. form 바깥에서는 차이가 없어 보이지만 form 안에 들어가는 순간 클릭이 제출이 된다. 그래서 form 안에서 제출용이 아닌 버튼은 모두 type=\"button\" 을 적는다. 공용 Button 컴포넌트라면 기본값을 type=\"button\" 으로 두는 경우가 많다.",
    },
    {
      question: "addTag 에서 event.preventDefault() 를 해서 막으면 안 되나요?",
      answer:
        "클릭의 기본 동작이 제출이라 click 에서 preventDefault 하면 제출은 취소된다. 하지만 버튼은 여전히 submit 버튼이라 폼의 기본 버튼이 된다. 입력창에서 Enter 를 누르면 브라우저가 기본 버튼, 즉 트리 순서상 첫 submit 버튼인 추가를 클릭한 것처럼 처리한다. 동작이 이런 숨은 규칙에 기대게 되므로 type 으로 역할을 선언하는 편이 읽는 사람에게 분명하다.",
    },
    {
      question: "isComposing 체크는 왜 필요한가요?",
      answer:
        "한글은 IME 가 글자를 조합하는 동안에도 input 이벤트가 나서 draft 에 조합 중 글자가 들어 있다. 조합 중에 Enter 를 누르면 조합을 확정하는 keydown 이 isComposing=true 로 먼저 온다. 이걸 처리해 태그를 추가하고 입력창을 비우면, 이어서 조합이 확정되며 마지막 글자가 입력창에 다시 남거나 같은 태그가 한 번 더 추가되는 문제가 브라우저에 따라 생긴다. 확정 뒤에 오는 Enter 만 처리하면 된다.",
    },
    {
      question: "추가용으로 form 을 하나 더 안에 두면요?",
      answer:
        "HTML 은 form 안에 form 을 허용하지 않는다. 브라우저 파서는 안쪽 form 태그를 무시하고, React 도 개발 모드에서 중첩 경고를 낸다. 제출 범위를 나눠야 하면 form 을 형제로 두고 바깥 버튼에 form 속성으로 어느 폼을 제출할지 지정한다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "onSubmit 에 console.log 나 브레이크포인트를 걸고 추가를 누르면 호출 스택에 submit 이벤트가 보인다. DevTools 의 Elements 탭에서 버튼을 골라 type 속성이 없는지 확인한다. 린트로는 eslint-plugin-react 의 button-has-type 규칙이 type 없는 button 을 잡는다.",
    },
  ],
};

const checkboxValueMinimal = `import { useState, type ChangeEvent } from "react";

export default function App() {
  const [form, setForm] = useState({ email: "", subscribe: false });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    // A checkbox without a value attribute reports value "on" (truthy) whether or not
    // it is checked. Its state lives in .checked.
    const { name, type, value, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  return (
    <div>
      <input name="email" aria-label="이메일" value={form.email} onChange={handleChange} />
      <label>
        <input type="checkbox" name="subscribe" checked={form.subscribe} onChange={handleChange} />
        뉴스레터 구독
      </label>
      <p data-testid="summary">
        {form.email || "(없음)"} / 구독 {form.subscribe ? "예" : "아니오"}
      </p>
    </div>
  );
}
`;

const checkboxValueRoot = `import { useState } from "react";

type Form = { email: string; subscribe: boolean };

export default function App() {
  const [form, setForm] = useState<Form>({ email: "", subscribe: false });

  // One setter per field with a fixed key, so TypeScript checks each value's type.
  // The computed [event.target.name] key let a string land in a boolean field.
  const setEmail = (email: string) => setForm((prev) => ({ ...prev, email }));
  const setSubscribe = (subscribe: boolean) => setForm((prev) => ({ ...prev, subscribe }));

  return (
    <div>
      <input name="email" aria-label="이메일" value={form.email} onChange={(event) => setEmail(event.target.value)} />
      <label>
        {/* A checkbox reports its state in .checked; .value is only what a form would submit. */}
        <input
          type="checkbox"
          name="subscribe"
          checked={form.subscribe}
          onChange={(event) => setSubscribe(event.target.checked)}
        />
        뉴스레터 구독
      </label>
      <p data-testid="summary">
        {form.email || "(없음)"} / 구독 {form.subscribe ? "예" : "아니오"}
      </p>
    </div>
  );
}
`;

const checkboxValue: Problem = {
  id: "bug-checkbox-value",
  title: "한 번 켜면 꺼지지 않는 구독 체크박스",
  category: "버그 수정",
  minutes: 7,
  summary: "뉴스레터 구독 체크박스를 한 번 체크하면 다시 눌러도 풀리지 않는다. 원인을 찾아 고친다.",
  requirements: [
    "체크박스를 누를 때마다 구독 예 / 아니오 가 번갈아 바뀐다.",
    "이메일 입력은 지금처럼 동작하고, 체크박스를 눌러도 지워지지 않는다.",
    "두 입력은 계속 하나의 handleChange 로 처리해도 되고 나눠도 된다.",
  ],
  starter: `import { useState, type ChangeEvent } from "react";

export default function App() {
  const [form, setForm] = useState({ email: "", subscribe: false });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  return (
    <div>
      <input name="email" aria-label="이메일" value={form.email} onChange={handleChange} />
      <label>
        <input type="checkbox" name="subscribe" checked={form.subscribe} onChange={handleChange} />
        뉴스레터 구독
      </label>
      <p data-testid="summary">
        {form.email || "(없음)"} / 구독 {form.subscribe ? "예" : "아니오"}
      </p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const summary = () => screen.getByTestId("summary").textContent;
const toggle = () => fireEvent.click(screen.getByRole("checkbox"));
const box = () => screen.getByRole("checkbox") as HTMLInputElement;

test("처음에는 구독하지 않는다", () => {
  render(<App />);
  expect(summary()).toBe("(없음) / 구독 아니오");
});

test("체크하면 구독 예다", () => {
  render(<App />);
  toggle();
  expect(summary()).toBe("(없음) / 구독 예");
  expect(box().checked).toBe(true);
});

test("다시 누르면 구독 아니오로 돌아간다", () => {
  render(<App />);
  toggle();
  toggle();
  expect(summary()).toBe("(없음) / 구독 아니오");
  expect(box().checked).toBe(false);
});

test("이메일과 체크박스가 서로 지우지 않는다", () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText("이메일"), { target: { value: "a@b.c" } });
  toggle();
  toggle();
  toggle();
  expect(summary()).toBe("a@b.c / 구독 예");
});
`,
  solution: checkboxValueMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "공용 handleChange 를 유지한 채 7분 안에 고쳐야 할 때.",
      points: [
        "type 이 checkbox 면 value 대신 checked 를 저장하도록 한 줄 분기를 넣었다.",
        "value 속성이 없는 체크박스의 value 는 기본값 \"on\" 이다. 체크 여부와 관계없이 늘 \"on\" 이다.",
        "그래서 처음 클릭에 subscribe 가 문자열 \"on\" 이 됐고, 다시 눌러도 \"on\" 이라 truthy 로 남아 풀리지 않았다.",
      ],
      code: checkboxValueMinimal,
    },
    {
      label: "근본 수정",
      when: "필드 종류가 섞여 있고, 같은 실수를 타입으로 막고 싶을 때.",
      points: [
        "필드마다 setter 를 두고 키를 고정했다. subscribe 에 문자열을 넣으면 이제 컴파일 에러다.",
        "원래 코드의 [event.target.name] 은 키가 string 인 계산된 속성이라, TypeScript 가 어느 필드에 무엇이 들어가는지 검사하지 못했다.",
        "체크박스는 event.target.checked, 텍스트는 event.target.value 를 각자 읽어 분기가 없다.",
        "setForm((prev) => ...) 함수형 업데이트로 대기 중인 업데이트 위에 쌓는다.",
        "최소 수정으로 충분한 경우: 텍스트 필드가 대부분이라 공용 핸들러가 코드를 크게 줄이고, 체크박스가 하나뿐일 때.",
      ],
      code: checkboxValueRoot,
    },
  ],
  followUps: [
    {
      question: "체크박스의 value 는 정확히 무엇인가요?",
      answer:
        "'체크됐을 때 폼이 제출할 값'이다. value 속성을 주지 않으면 기본값이 \"on\" 이고, 체크를 풀어도 value 는 그대로다. 체크가 안 된 체크박스는 폼 제출 데이터에서 아예 빠진다. 지금 체크됐는지는 checked 속성으로 읽는다.",
    },
    {
      question: "TypeScript 는 왜 이 버그를 못 잡았나요?",
      answer:
        "{ ...form, [event.target.name]: event.target.value } 에서 키는 string 타입이라 TypeScript 는 어떤 필드를 덮는지 모른다. 계산된 string 키는 email, subscribe 같은 알려진 속성의 타입 검사에 걸리지 않아, subscribe 에 문자열이 들어가는 코드가 통과한다. 키를 리터럴로 고정하면 subscribe: \"on\" 은 boolean 이 아니라는 에러가 난다.",
    },
    {
      question: "라디오 버튼이나 select 는 무엇을 읽나요?",
      answer:
        "라디오는 같은 name 그룹에서 선택된 요소의 value 를 저장하고, 각 라디오의 checked 는 state === 그 value 로 계산한다. 그래서 라디오에는 value 를 꼭 적는다. 적지 않으면 모두 \"on\" 이라 구분이 안 된다. select 는 value, 파일 입력은 files, 숫자 입력은 value(문자열)나 valueAsNumber 를 읽는다.",
    },
    {
      question: "!form.subscribe 로 뒤집으면 checked 를 안 읽어도 되지 않나요?",
      answer:
        "onChange={() => setSubscribe(!form.subscribe)} 도 이 문제에서는 동작한다. 다만 브라우저가 알려 주는 실제 값 대신 state 를 기준으로 계산하므로, 둘이 한 번이라도 어긋나면 계속 반대로 간다. checked 를 읽으면 화면의 체크 상태가 곧 state 가 된다. 뒤집기를 쓴다면 setForm((prev) => ({ ...prev, subscribe: !prev.subscribe })) 처럼 직전 state 기준으로 한다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "React DevTools 에서 App 의 state 를 보면 subscribe 가 false 나 true 가 아니라 \"on\" 문자열로 바뀐 게 보인다. boolean 자리에 문자열이 들어갔다는 사실이 checked 대신 value 를 읽었다는 원인으로 바로 이어진다.",
    },
  ],
};

const conditionalHookMinimal = `import { useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);
  // Hooks must run in the same order on every render, so every hook goes above the early return.
  const [likes, setLikes] = useState(0);

  if (!open) {
    return <button onClick={() => setOpen(true)}>상세 보기</button>;
  }

  return (
    <div>
      <button onClick={() => setLikes(likes + 1)}>좋아요 {likes}</button>
      <button onClick={() => setOpen(false)}>닫기</button>
    </div>
  );
}
`;

const conditionalHookRoot = `import { useState } from "react";

// Hooks must run in the same order on every render. Before, useState(0) ran only
// after open became true, so React saw one more hook than last time and threw.
// The details get their own component: its hook always runs, and its state resets
// to 0 each time it opens because closing unmounts it.
function Details({ onClose }: { onClose: () => void }) {
  const [likes, setLikes] = useState(0);
  return (
    <div>
      <button onClick={() => setLikes((n) => n + 1)}>좋아요 {likes}</button>
      <button onClick={onClose}>닫기</button>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return <button onClick={() => setOpen(true)}>상세 보기</button>;
  }
  return <Details onClose={() => setOpen(false)} />;
}
`;

const conditionalHook: Problem = {
  id: "bug-conditional-hook",
  title: "상세 보기를 누르면 화면이 깨진다",
  category: "버그 수정",
  minutes: 6,
  summary: "처음 화면은 잘 나오는데, 상세 보기 를 누르는 순간 에러가 나며 화면이 사라진다. 원인을 찾아 고친다.",
  requirements: [
    "처음에는 상세 보기 버튼만 보인다.",
    "상세 보기 를 누르면 좋아요 0 버튼과 닫기 버튼이 보인다. 좋아요를 누르면 1씩 올라간다.",
    "닫기 를 누르면 다시 상세 보기 버튼만 보인다.",
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return <button onClick={() => setOpen(true)}>상세 보기</button>;
  }

  const [likes, setLikes] = useState(0);

  return (
    <div>
      <button onClick={() => setLikes(likes + 1)}>좋아요 {likes}</button>
      <button onClick={() => setOpen(false)}>닫기</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

test("처음에는 상세 보기 버튼만 있다", () => {
  render(<App />);
  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(screen.getByRole("button").textContent).toBe("상세 보기");
});

test("상세 보기를 누르면 좋아요와 닫기가 보인다", () => {
  render(<App />);
  try {
    click("상세 보기");
  } catch {}
  expect(screen.queryByRole("button", { name: "좋아요 0" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "닫기" })).toBeTruthy();
});

test("좋아요를 누르면 올라가고, 닫으면 처음으로 돌아간다", () => {
  render(<App />);
  try {
    click("상세 보기");
  } catch {}
  click(/좋아요/);
  expect(screen.getByRole("button", { name: /좋아요/ }).textContent).toBe("좋아요 1");
  click("닫기");
  expect(screen.getByRole("button").textContent).toBe("상세 보기");
});
`,
  solution: conditionalHookRoot,
  answers: [
    {
      label: "최소 수정",
      when: "6분 안에 에러부터 없애야 할 때.",
      points: [
        "useState(0) 를 early return 위로 올렸다. 줄 하나를 옮긴 것이다.",
        "React 는 훅을 이름이 아니라 호출 순서로 구분한다. 처음 렌더는 훅이 하나였는데 open 이 true 가 된 렌더에서 두 개가 불려 'Rendered more hooks than during the previous render' 에러가 났다.",
        "이제 open 과 관계없이 두 훅이 같은 순서로 불린다.",
        "likes 가 App 에 있으므로 닫았다 다시 열어도 이전 숫자가 남는다. 이게 요구사항과 맞는지는 확인해야 한다.",
      ],
      code: conditionalHookMinimal,
    },
    {
      label: "근본 수정",
      when: "상세를 열 때마다 좋아요가 0 부터 시작해야 하거나, 상세 영역이 더 커질 예정일 때.",
      points: [
        "상세 영역을 Details 컴포넌트로 뺐다. Details 안의 훅은 Details 가 렌더될 때마다 항상 같은 순서로 불린다.",
        "닫으면 Details 가 언마운트되며 likes 도 사라지고, 다시 열면 0 부터 시작한다. 요구사항의 '상세 보기를 누르면 좋아요 0' 에 정확히 맞는다.",
        "열림 여부는 App 이, 좋아요는 Details 가 갖는다. 각 state 가 쓰이는 곳 가까이 있어서 좋아요를 눌러도 App 은 렌더되지 않는다.",
        "setLikes((n) => n + 1) 로 직전 state 기준으로 올린다.",
        "최소 수정으로 충분한 경우: 닫았다 열어도 숫자가 유지되어야 할 때. 그때는 likes 를 App 에 두는 게 맞다.",
      ],
      code: conditionalHookRoot,
    },
  ],
  followUps: [
    {
      question: "React 는 왜 훅 순서에 의존하나요?",
      answer:
        "컴포넌트마다 훅 상태를 호출 순서대로 연결 리스트로 저장하고, 다음 렌더에서 같은 순서로 꺼내 대응시킨다. 이름이나 키를 받지 않으니 호출 순서가 유일한 식별자다. 조건문이나 early return 뒤에 훅이 있으면 렌더마다 개수나 순서가 달라져 엉뚱한 state 를 꺼내거나, 이 문제처럼 개수가 늘어 에러가 난다.",
    },
    {
      question: "이 실수는 어떻게 미리 막나요?",
      answer:
        "eslint-plugin-react-hooks 의 rules-of-hooks 규칙이 'React Hook \"useState\" is called conditionally ... Did you accidentally call a React Hook after an early return?' 로 잡는다. 에디터에 린트가 켜져 있으면 코드를 쓰는 순간 빨간 줄이 생긴다. 실행 중에는 개발 모드 React 가 훅 순서가 바뀌었다는 경고와 함께 에러를 던진다.",
    },
    {
      question: "최소 수정과 컴포넌트 분리는 동작이 어떻게 다른가요?",
      answer:
        "최소 수정은 likes 가 App 에 있어 닫았다 다시 열어도 숫자가 남는다. 분리하면 닫을 때 Details 가 언마운트되어 state 가 사라지고 다시 열면 0 이다. 어느 쪽이 맞는지는 요구사항이 정한다. 열 때마다 새로 시작해야 하면 분리, 유지해야 하면 위로 올린다. 분리한 채로 유지하고 싶으면 likes 를 App 에 두고 props 로 내린다.",
    },
    {
      question: "React 19 의 use 는 조건문 안에서 불러도 된다던데요?",
      answer:
        "맞다. use 는 다른 훅과 달리 if 나 반복문 안에서 호출할 수 있다. 다만 컴포넌트나 훅 안에서만 부를 수 있고 try-catch 블록 안에서는 부를 수 없다. useState, useEffect 같은 나머지 훅은 여전히 최상위에서 같은 순서로 불러야 한다.",
    },
    {
      question: "같은 조건이 항상 참이면 if 안의 훅도 괜찮지 않나요?",
      answer:
        "렌더마다 조건 결과가 절대 바뀌지 않으면 순서는 깨지지 않는다. 하지만 린트는 그걸 정적으로 증명할 수 없어 막고, 나중에 조건이 바뀌는 순간 같은 에러가 난다. 조건에 따라 다른 훅이 필요하면 조건에 따라 다른 컴포넌트를 렌더하는 것이 규칙을 지키는 방법이다.",
    },
  ],
};

export const moreBugfixProblems: Problem[] = [
  stringSum,
  propToState,
  objectDepsLoop,
  timeoutStale,
  sortMutation,
  nestedState,
  innerComponent,
  buttonSubmit,
  checkboxValue,
  conditionalHook,
];
