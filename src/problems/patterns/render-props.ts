import type { Problem } from "../types";

const quick = `import type { ReactNode } from "react";

type ListProps<T> = {
  items: T[];
  getKey: (item: T) => React.Key;
  renderItem: (item: T, index: number) => ReactNode;
  renderEmpty?: () => ReactNode;
};

// A function declaration keeps <T> from being parsed as a JSX tag in .tsx.
export function List<T>({ items, getKey, renderItem, renderEmpty }: ListProps<T>) {
  if (items.length === 0) return renderEmpty ? renderEmpty() : null;
  return (
    <ul>
      {items.map((item, index) => (
        // The key goes on the element List creates; renderItem never sees it.
        <li key={getKey(item)}>{renderItem(item, index)}</li>
      ))}
    </ul>
  );
}

type User = { id: number; name: string };

const USERS: User[] = [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
  { id: 3, name: "박민수" },
];

export default function App() {
  return (
    <List
      items={USERS}
      getKey={(user) => user.id}
      renderItem={(user) => <strong>{user.name}</strong>}
      renderEmpty={() => <p>사용자가 없습니다</p>}
    />
  );
}
`;

const practical = `import type { ComponentPropsWithoutRef, ReactNode } from "react";

type ListProps<T> = {
  items: readonly T[];
  /** Required on purpose: an index fallback would silently break reordering. */
  getKey: (item: T) => React.Key;
  renderItem: (item: T, index: number) => ReactNode;
  renderEmpty?: () => ReactNode;
  // Everything else (aria-label, className, ...) goes to the ul.
} & Omit<ComponentPropsWithoutRef<"ul">, "children">;

export function List<T>({ items, getKey, renderItem, renderEmpty, ...rest }: ListProps<T>) {
  if (items.length === 0) return renderEmpty?.() ?? null;
  return (
    <ul {...rest}>
      {items.map((item, index) => (
        <li key={getKey(item)}>{renderItem(item, index)}</li>
      ))}
    </ul>
  );
}

type User = { id: number; name: string };

const USERS: User[] = [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
  { id: 3, name: "박민수" },
];

// Module-level functions: stable identities and no closure over render state.
const userKey = (user: User) => user.id;
const renderUser = (user: User) => <strong>{user.name}</strong>;
const renderNoUsers = () => <p>사용자가 없습니다</p>;

export default function App() {
  return (
    <List
      aria-label="사용자"
      items={USERS}
      getKey={userKey}
      renderItem={renderUser}
      renderEmpty={renderNoUsers}
    />
  );
}
`;

export const renderProps: Problem = {
  id: "pattern-render-props",
  title: "render props 리스트",
  category: "디자인 패턴",
  minutes: 15,
  summary: "반복과 빈 상태는 List 가 맡고, 각 항목의 마크업은 부모가 함수로 넘기는 제네릭 List<T> 를 만든다.",
  requirements: [
    "List 를 이름 있는 export 로 내보낸다. props 는 items: T[], getKey: (item: T) => string | number, renderItem: (item: T, index: number) => ReactNode, 선택인 renderEmpty: () => ReactNode 이다. T 는 제네릭이다.",
    "items 가 있으면 ul 하나를 그리고, 항목마다 li 를 하나씩 그린다. li 안에는 renderItem(item, index) 의 결과만 넣는다.",
    "li 의 key 는 getKey(item) 이다. 항목 순서가 바뀌어도 각 항목의 DOM(입력 중인 값 등)이 그 항목을 따라간다.",
    "items 가 비어 있으면 ul 을 그리지 않고 renderEmpty() 의 결과를 그린다. renderEmpty 가 없으면 아무것도 그리지 않는다.",
    "App(default export) 은 List 로 사용자 세 명(김철수, 이영희, 박민수)을 그린다.",
  ],
  reference: {
    label: "react.dev: render prop 으로 렌더링 바꾸기",
    url: "https://react.dev/reference/react/Children#calling-a-render-prop-to-customize-rendering",
  },
  starter: `import type { ReactNode } from "react";

type ListProps<T> = {
  items: T[];
  getKey: (item: T) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  renderEmpty?: () => ReactNode;
};

export function List<T>(props: ListProps<T>) {
  // TODO
  return <ul />;
}

type User = { id: number; name: string };

const USERS: User[] = [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
  { id: 3, name: "박민수" },
];

export default function App() {
  return <List items={USERS} getKey={(user) => user.id} renderItem={(user) => user.name} />;
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { test, expect, fn } from "./lcp";
import App, { List } from "./App";

type Fruit = { id: string; name: string };

const FRUITS: Fruit[] = [
  { id: "a", name: "사과" },
  { id: "b", name: "바나나" },
  { id: "c", name: "체리" },
];

const rows = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

test("renderItem 이 돌려준 마크업을 li 안에 그리고 index 를 넘긴다", () => {
  render(
    <List
      items={FRUITS}
      getKey={(f) => f.id}
      renderItem={(f, i) => <span data-testid="row">{i + 1 + ". " + f.name}</span>}
    />
  );
  expect(screen.getAllByRole("list")).toHaveLength(1);
  expect(rows()).toEqual(["1. 사과", "2. 바나나", "3. 체리"]);
  const spans = screen.getAllByTestId("row");
  expect(spans.map((s) => s.parentElement!.tagName)).toEqual(["LI", "LI", "LI"]);
});

test("getKey 를 항목마다 부른다", () => {
  const getKey = fn((f: Fruit) => f.id);
  render(<List items={FRUITS} getKey={getKey} renderItem={(f) => f.name} />);
  expect(getKey).toHaveBeenCalledWith(FRUITS[0]);
  expect(getKey).toHaveBeenCalledWith(FRUITS[1]);
  expect(getKey).toHaveBeenCalledWith(FRUITS[2]);
});

function Reorder() {
  const [items, setItems] = useState(FRUITS);
  return (
    <div>
      <button onClick={() => setItems((list) => [...list].reverse())}>뒤집기</button>
      <List
        items={items}
        getKey={(f) => f.id}
        renderItem={(f) => (
          <span>
            {f.name}
            <input aria-label={f.name + " 메모"} />
          </span>
        )}
      />
    </div>
  );
}

test("순서가 바뀌어도 입력 중인 값이 그 항목을 따라간다", () => {
  render(<Reorder />);
  const memo = (name: string) => screen.getByLabelText(name + " 메모") as HTMLInputElement;
  fireEvent.change(memo("사과"), { target: { value: "빨갛다" } });
  fireEvent.click(screen.getByRole("button", { name: "뒤집기" }));
  expect(rows()).toEqual(["체리", "바나나", "사과"]);
  expect(memo("사과").value).toBe("빨갛다");
  expect(memo("체리").value).toBe("");
});

function Selectable() {
  const [selected, setSelected] = useState("");
  return (
    <List
      items={FRUITS}
      getKey={(f) => f.id}
      renderItem={(f) => (
        <button aria-pressed={selected === f.id} onClick={() => setSelected(f.id)}>
          {f.name}
        </button>
      )}
    />
  );
}

test("renderItem 은 부모의 state 를 읽고 바꿀 수 있다", () => {
  render(<Selectable />);
  fireEvent.click(screen.getByRole("button", { name: "바나나" }));
  expect(screen.getByRole("button", { name: "바나나" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "사과" }).getAttribute("aria-pressed")).toBe("false");
});

test("비어 있으면 ul 대신 renderEmpty 결과를 그린다", () => {
  render(
    <List
      items={[] as Fruit[]}
      getKey={(f) => f.id}
      renderItem={(f) => f.name}
      renderEmpty={() => <p>과일이 없습니다</p>}
    />
  );
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByText("과일이 없습니다")).toBeTruthy();
});

test("renderEmpty 가 없으면 아무것도 그리지 않는다", () => {
  const { container } = render(<List items={[] as Fruit[]} getKey={(f) => f.id} renderItem={(f) => f.name} />);
  expect(container.innerHTML).toBe("");
});

test("App 은 List 로 사용자 세 명을 그린다", () => {
  render(<App />);
  expect(rows()).toEqual(["김철수", "이영희", "박민수"]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 제네릭 타입, key, 빈 상태를 정확히 끝내야 할 때.",
      points: [
        "List 는 반복과 빈 상태만 맡고, 항목 안의 마크업은 전부 renderItem 이 정한다. 같은 List 로 표, 카드, 버튼 목록을 다 그린다.",
        "key 는 List 가 만드는 li 에 getKey(item) 으로 붙인다. 배열 안에서 바로 만들어지는 요소가 li 라서 renderItem 의 결과에 key 를 붙여도 소용없다.",
        "index 를 key 로 쓰지 않는다. 순서가 바뀌면 입력값 같은 DOM 상태가 자리에 남아 다른 항목으로 넘어간다.",
        "function List<T>() 로 선언한다. .tsx 에서 화살표 함수로 쓰면 <T,> 처럼 써야 JSX 태그와 헷갈리지 않는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "공용 컴포넌트로 여러 화면에서 쓸 때. 접근성 속성과 스타일을 ul 에 넘길 수 있어야 한다.",
      points: [
        "나머지 props 를 ul 에 펼친다. aria-label, className 을 넘기려고 List 를 고칠 필요가 없다.",
        "items 를 readonly T[] 로 받는다. as const 배열이나 불변 데이터도 그대로 넘긴다.",
        "getKey 는 필수로 둔다. 선택으로 두고 index 로 대신하면 재정렬 버그가 조용히 생긴다.",
        "App 의 렌더 함수는 모듈 바깥에 둔다. 매 렌더 새 함수를 만들지 않고, 나중에 List 를 memo 로 감싸도 효과가 있다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "훅이 나온 뒤에도 render props 를 쓰나요?",
      answer:
        "로직을 나누는 용도로는 대부분 커스텀 훅으로 바뀌었다. 하지만 '이 자리에 무엇을 그릴지'를 부모가 정하는 용도로는 지금도 쓴다. 이 List 의 renderItem, React Hook Form 의 <Controller render={({ field }) => ...} />, Headless UI 의 children 함수(({ open }) => ...)가 그 예다. 훅은 값을 돌려줄 뿐 컴포넌트 트리의 특정 위치에 끼어들 수 없어서, 렌더링 위치를 컴포넌트가 정하고 내용만 부모가 정해야 할 때는 render prop 이 맞다.",
    },
    {
      question: "renderItem prop 과 children 함수는 뭐가 다른가요?",
      answer:
        "동작은 같다. children 함수는 <List items={a}>{(item) => ...}</List> 처럼 JSX 안에 중첩해 쓸 수 있어 슬롯이 하나일 때 읽기 좋다. 슬롯이 여러 개(항목, 빈 상태, 헤더)면 renderItem, renderEmpty 처럼 이름 있는 prop 이 무엇을 그리는지 분명하다. 그래서 여기서는 이름 있는 prop 을 썼다.",
    },
    {
      question: "key 를 index 로 하면 실제로 어떤 일이 생기나요?",
      answer:
        "React 는 key 가 같은 요소를 같은 컴포넌트로 보고 state 와 DOM 을 재사용한다. index 를 key 로 쓰면 목록을 뒤집어도 첫 li 는 여전히 key 0 이라, 사과 칸에 입력한 값이 첫 자리에 남고 그 자리에 체리 이름이 그려진다. 검사의 '뒤집기' 테스트가 이 경우를 잡는다. 항목이 추가되거나 지워질 때도 같은 일이 생긴다. 순서가 절대 바뀌지 않고 항목에 state 가 없을 때만 index 가 안전하다.",
    },
    {
      question: "부모가 매 렌더 새 renderItem 함수를 넘기면 성능 문제가 없나요?",
      answer:
        "List 를 React.memo 로 감쌌다면 props 가 매번 달라져 memo 가 소용없어진다. 대부분은 그 정도 재렌더가 문제가 되지 않는다. 긴 목록에서 문제가 되면 renderItem 을 useCallback 으로 고정하거나, 항목을 memo 된 컴포넌트로 빼서 renderItem 이 <Row item={item} /> 만 돌려주게 한다. 그러면 renderItem 은 다시 불려도 props 가 같은 Row 는 다시 그리지 않는다. React Compiler 를 쓰면 이런 고정을 컴파일러가 자동으로 해 준다.",
    },
    {
      question: "render props, 헤드리스 훅, compound component 중 이 List 에는 무엇이 맞나요?",
      answer:
        "반복할 데이터는 부모에 있고 항목 모양만 바뀌므로 render prop 이 가장 단순하다. 항목마다 선택, 키보드 이동 같은 상태와 접근성 연결이 붙으면 useListbox 같은 헤드리스 훅으로 가서 getItemProps 를 주는 편이 낫다(downshift 방식). 마크업 구조를 쓰는 쪽이 조립해야 하고 조각들이 상태를 공유해야 하면 <List><List.Item/></List> 같은 compound component 가 맞다. 대신 compound 는 items 배열 대신 children 을 순회해야 해서 제네릭 타입이 약해진다.",
    },
  ],
};
