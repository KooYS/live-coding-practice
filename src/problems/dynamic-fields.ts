import type { Problem } from "./types";

const quick = `import { useRef, useState } from "react";

type Field = { id: number; value: string };

export default function App() {
  // Stable ids, not indexes: deleting a middle row must not shift the others' identity.
  const nextId = useRef(2);
  const [fields, setFields] = useState<Field[]>([{ id: 1, value: "" }]);

  function add() {
    // Taken outside the updater: updaters must be pure, and StrictMode calls them twice.
    const id = nextId.current++;
    setFields((list) => [...list, { id, value: "" }]);
  }
  const remove = (id: number) => setFields((list) => list.filter((f) => f.id !== id));
  const change = (id: number, value: string) =>
    setFields((list) => list.map((f) => (f.id === id ? { ...f, value } : f)));

  return (
    <div>
      {fields.map((field) => (
        <div key={field.id}>
          <input
            placeholder="이메일"
            value={field.value}
            onChange={(e) => change(field.id, e.target.value)}
          />
          <button disabled={fields.length === 1} onClick={() => remove(field.id)}>
            삭제
          </button>
        </div>
      ))}
      <button onClick={add}>추가</button>
      {/* Derived from fields on every render, never stored separately. */}
      <p data-testid="output">
        {fields
          .map((f) => f.value)
          .filter(Boolean)
          .join(", ")}
      </p>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

type Field = { id: number; value: string };

export default function App() {
  const nextId = useRef(2);
  const [fields, setFields] = useState<Field[]>([{ id: 1, value: "" }]);
  const inputs = useRef(new Map<number, HTMLInputElement>());
  // Which input to focus after the next commit; set by add and remove.
  const focusId = useRef<number | null>(null);

  // Runs after the list changes, when the new input exists in the DOM.
  useEffect(() => {
    if (focusId.current === null) return;
    inputs.current.get(focusId.current)?.focus();
    focusId.current = null;
  }, [fields]);

  function add() {
    const id = nextId.current++;
    focusId.current = id;
    setFields((list) => [...list, { id, value: "" }]);
  }

  function remove(id: number) {
    // The pressed button disappears and focus would fall to <body>; move it to a neighbour.
    const index = fields.findIndex((f) => f.id === id);
    const neighbour = fields[index + 1] ?? fields[index - 1];
    focusId.current = neighbour ? neighbour.id : null;
    setFields((list) => list.filter((f) => f.id !== id));
  }

  const change = (id: number, value: string) =>
    setFields((list) => list.map((f) => (f.id === id ? { ...f, value } : f)));

  // Whitespace-only entries are empty too.
  const emails = fields.map((f) => f.value.trim()).filter(Boolean);

  return (
    <div>
      {fields.map((field, i) => (
        // Every delete button is named "삭제"; the group name tells which row it belongs to.
        <div key={field.id} role="group" aria-label={"이메일 " + (i + 1)}>
          <input
            ref={(el) => {
              if (el) inputs.current.set(field.id, el);
              return () => {
                inputs.current.delete(field.id);
              };
            }}
            type="email"
            autoComplete="email"
            placeholder="이메일"
            aria-label="이메일 주소"
            value={field.value}
            onChange={(e) => change(field.id, e.target.value)}
          />
          <button type="button" disabled={fields.length === 1} onClick={() => remove(field.id)}>
            삭제
          </button>
        </div>
      ))}
      <button type="button" onClick={add}>
        추가
      </button>
      <p data-testid="output">{emails.join(", ")}</p>
    </div>
  );
}
`;

const scalable = `import { useRef, useState } from "react";

type Row<T> = { id: number; value: T };

// The list-of-fields logic, independent of what a field holds: a string here,
// { email, role } in an invite form. Same idea as react-hook-form's useFieldArray.
function useFieldArray<T>(initial: T[], createEmpty: () => T) {
  const nextId = useRef(initial.length + 1);
  const [rows, setRows] = useState<Row<T>[]>(() => initial.map((value, i) => ({ id: i + 1, value })));

  return {
    rows,
    append() {
      const row = { id: nextId.current++, value: createEmpty() };
      setRows((list) => [...list, row]);
    },
    remove(id: number) {
      setRows((list) => list.filter((r) => r.id !== id));
    },
    update(id: number, value: T) {
      setRows((list) => list.map((r) => (r.id === id ? { ...r, value } : r)));
    },
  };
}

const MIN_ROWS = 1;

export default function App() {
  const emails = useFieldArray([""], () => "");
  const filled = emails.rows.map((r) => r.value.trim()).filter(Boolean);

  return (
    <div>
      {emails.rows.map((row, i) => (
        <div key={row.id} role="group" aria-label={"이메일 " + (i + 1)}>
          <input
            type="email"
            placeholder="이메일"
            value={row.value}
            onChange={(e) => emails.update(row.id, e.target.value)}
          />
          <button
            type="button"
            disabled={emails.rows.length <= MIN_ROWS}
            onClick={() => emails.remove(row.id)}
          >
            삭제
          </button>
        </div>
      ))}
      <button type="button" onClick={emails.append}>
        추가
      </button>
      <p data-testid="output">{filled.join(", ")}</p>
    </div>
  );
}
`;

export const dynamicFields: Problem = {
  id: "dynamic-fields",
  title: "동적 입력 필드",
  category: "폼",
  minutes: 15,
  summary: "이메일 입력칸을 늘리고 줄일 수 있는 폼을 만든다.",
  requirements: [
    '처음에는 입력칸(placeholder "이메일")이 1개 있다.',
    '"추가" 버튼을 누르면 빈 입력칸이 맨 아래에 하나 늘어난다.',
    '입력칸마다 "삭제" 버튼이 있다. 입력칸이 1개뿐이면 그 삭제 버튼은 비활성화(disabled)된다.',
    "가운데 입력칸을 삭제해도 나머지 입력칸의 값은 그대로다.",
    'data-testid="output" 요소에, 비어 있지 않은 값들을 쉼표와 공백(", ")으로 이어서 보여 준다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <div>
        <input placeholder="이메일" />
        <button>삭제</button>
      </div>
      <button>추가</button>
      <p data-testid="output"></p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const inputs = () => screen.getAllByPlaceholderText("이메일") as HTMLInputElement[];
const values = () => inputs().map((input) => input.value);
const removes = () => screen.getAllByRole("button", { name: "삭제" }) as HTMLButtonElement[];
const add = () => fireEvent.click(screen.getByRole("button", { name: "추가" }));
const type = (index: number, value: string) =>
  fireEvent.change(inputs()[index], { target: { value } });
const output = () => screen.getByTestId("output").textContent;

test("처음에는 입력칸이 1개이고 삭제할 수 없다", () => {
  render(<App />);
  expect(inputs()).toHaveLength(1);
  expect(removes()[0].disabled).toBe(true);
});

test("추가하면 빈 입력칸이 늘어나고 삭제할 수 있게 된다", () => {
  render(<App />);
  type(0, "a@x.com");
  add();
  expect(values()).toEqual(["a@x.com", ""]);
  expect(removes()[0].disabled).toBe(false);
  expect(removes()[1].disabled).toBe(false);
});

test("입력칸마다 값을 따로 가진다", () => {
  render(<App />);
  add();
  type(0, "a@x.com");
  type(1, "b@x.com");
  expect(values()).toEqual(["a@x.com", "b@x.com"]);
});

test("가운데를 삭제해도 나머지 값은 그대로다", () => {
  render(<App />);
  add();
  add();
  type(0, "a@x.com");
  type(1, "b@x.com");
  type(2, "c@x.com");
  fireEvent.click(removes()[1]);
  expect(values()).toEqual(["a@x.com", "c@x.com"]);
});

test("1개만 남으면 다시 삭제할 수 없다", () => {
  render(<App />);
  add();
  fireEvent.click(removes()[0]);
  expect(inputs()).toHaveLength(1);
  expect(removes()[0].disabled).toBe(true);
});

test("비어 있지 않은 값만 이어서 보여 준다", () => {
  render(<App />);
  add();
  add();
  type(0, "a@x.com");
  type(2, "c@x.com");
  expect(output()).toBe("a@x.com, c@x.com");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 추가, 삭제, 값 유지, 출력까지 통과시켜야 할 때.",
      points: [
        "각 입력칸에 고유한 id 를 주고 key 로 쓴다. 가운데를 지워도 나머지 행의 정체성이 그대로다.",
        "id 는 업데이터 밖에서 nextId.current++ 로 뽑는다. 업데이터는 순수해야 하고 StrictMode 에서 두 번 불려서, 안에서 ref 를 바꾸면 id 를 두 번 올린다.",
        "추가, 삭제, 수정은 모두 업데이터로 새 배열을 만든다. 기존 배열이나 객체를 고치지 않는다.",
        "출력은 fields 에서 렌더 중에 계산한다. 따로 state 로 두면 입력할 때마다 두 값을 맞춰야 한다.",
        "빠진 것: 삭제 후 포커스 위치, 공백만 있는 값. 말로 덧붙인다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 초대 폼처럼 키보드와 스크린리더 사용자도 쓰는 화면일 때.",
      points: [
        "추가하면 새 입력칸으로 포커스를 옮긴다. 커밋 뒤에야 input 이 DOM 에 생기므로, 핸들러에서 대상 id 만 적어 두고 effect 에서 focus 한다.",
        "삭제하면 누른 버튼이 사라져 포커스가 body 로 빠진다. 바로 아래(없으면 위) 입력칸으로 옮겨 준다.",
        "삭제 버튼 이름은 요구사항대로 '삭제'로 두고, 행을 role=\"group\" 과 '이메일 2' 같은 이름으로 묶는다. 스크린리더가 어느 행의 삭제인지 알 수 있다.",
        "type=\"email\" 과 autoComplete=\"email\" 로 모바일 키보드와 자동 완성을 맞춘다.",
        "출력은 trim 한 뒤 빈 값을 거른다. 공백만 친 칸이 ' ' 로 출력되지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "참석자(이메일+역할), 옵션(이름+가격)처럼 반복 입력이 여러 폼에 나올 때.",
      points: [
        "useFieldArray<T> 훅이 행 추가, 삭제, 수정과 id 발급을 맡는다. 화면은 행 하나를 어떻게 그릴지만 정한다.",
        "값의 타입을 제네릭으로 둬서 문자열 하나든 { email, role } 객체든 같은 훅을 쓴다.",
        "최소 행 수는 MIN_ROWS 로 이름을 붙인다. 규칙이 바뀌어도 한 곳만 고친다.",
        "지금 과한 이유: 문자열 칸 하나짜리 폼 하나라 훅으로 빼도 줄어드는 코드가 없다.",
        "+ 로 바뀌는 조건: 반복 입력이 두 폼 이상이거나 검증, 제출, 순서 바꾸기가 붙을 때. 그 단계면 react-hook-form 의 useFieldArray 처럼 검증과 제출까지 이어진 라이브러리가 낫다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "key 를 index 로 하면 정확히 무엇이 깨지나요?",
      answer:
        "이 답안처럼 입력값을 state 로 들고 있는 제어 입력이면, 가운데를 지워도 값 자체는 index 로 다시 맞춰져 제대로 보인다. 깨지는 건 React state 밖에 있는 DOM 과 컴포넌트 상태다. 두 번째 칸에 포커스와 커서가 있을 때 첫 번째를 지우면 포커스가 다른 행으로 넘어가고, 행이 비제어 input 이거나 자체 state(검증 메시지, 펼침 여부)를 가진 컴포넌트면 그 상태가 한 칸씩 밀린다. 한글 조합 중인 입력도 끊긴다. id key 는 이 문제를 구조적으로 없앤다.",
    },
    {
      question: "id 를 Date.now() 나 Math.random() 으로 만들면 안 되나요?",
      answer:
        "Date.now() 는 같은 밀리초에 두 번 추가하면 겹친다. key={Math.random()} 처럼 렌더 중에 부르면 렌더마다 key 가 바뀌어 모든 행이 다시 마운트되고 입력 중인 칸의 포커스가 날아간다. 추가 핸들러에서 한 번만 부르면 쓸 수는 있지만 굳이 충돌 가능성을 설명할 이유가 없다. 증가하는 숫자를 ref 에 두는 게 가장 단순하고, 서버에 보낼 임시 id 가 필요하면 crypto.randomUUID() 를 핸들러에서 부른다.",
    },
    {
      question: "입력칸이 하나 남았을 때 삭제 버튼을 숨기지 않고 disabled 로 둔 이유는?",
      answer:
        "숨기면 행의 레이아웃이 바뀌고, 왜 삭제가 없는지 알 수 없다. disabled 면 같은 자리에 있으면서 지금은 못 쓴다는 걸 보여 준다. 다만 disabled 버튼은 Tab 으로 갈 수 없어 스크린리더 사용자가 존재를 놓칠 수 있다. 이유까지 알려야 하면 aria-disabled 와 설명 문구를 쓰고 핸들러에서 막는다.",
    },
    {
      question: "추가·삭제 후 포커스를 옮기는 코드를 effect 에 둔 이유는?",
      answer:
        "추가한 input 은 setFields 직후가 아니라 React 가 커밋한 뒤에야 DOM 에 생긴다. 핸들러에서 바로 focus 를 부르면 아직 없는 요소를 찾게 된다. 그래서 핸들러는 '어디로 보낼지'만 ref 에 적고, 커밋 뒤 실행되는 effect 가 실제로 옮긴다. 삭제는 이웃 input 이 이미 있어서 핸들러에서 바로 옮겨도 되지만, 두 경우를 한 경로로 모았다. flushSync 로 강제로 먼저 커밋하는 방법도 있지만, 렌더 최적화를 끄는 셈이라 이 정도 일에는 쓰지 않는다.",
    },
    {
      question: "행이 200개로 늘어나면 무엇이 느려지나요?",
      answer:
        "한 칸에 글자를 칠 때마다 fields 배열 전체가 새로 만들어지고 모든 행이 다시 렌더된다. 행을 memo 컴포넌트로 빼고 change 를 useCallback 으로 고정하면 바뀐 행만 다시 그린다. 그보다 더 크면 react-hook-form 처럼 입력을 비제어로 두고 제출할 때 값을 읽는 방식이 렌더를 가장 적게 한다. 측정해서 입력 지연이 보일 때 바꾼다.",
    },
  ],
};
