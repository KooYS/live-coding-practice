import type { Problem } from "./types";

const quick = `import { useRef, useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function add() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((list) => [...list, { id: nextId.current++, text: trimmed, done: false }]);
    setText("");
  }

  const toggle = (id: number) =>
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: number) => setTodos((list) => list.filter((t) => t.id !== id));

  return (
    <div>
      <input placeholder="할 일" value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={add}>추가</button>
      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
            </label>
            <button onClick={() => remove(t.id)}>삭제</button>
          </li>
        ))}
      </ul>
      <p data-testid="left">남은 일 {todos.filter((t) => !t.done).length}개</p>
    </div>
  );
}
`;

const practical = `import { useRef, useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function add(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    // The id is taken outside the updater: updaters must be pure, and StrictMode calls them twice.
    const id = nextId.current++;
    setTodos((list) => [...list, { id, text: trimmed, done: false }]);
    setText("");
  }

  const toggle = (id: number) =>
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: number) => setTodos((list) => list.filter((t) => t.id !== id));
  const left = todos.filter((t) => !t.done).length;

  return (
    <div>
      {/* A form adds on Enter and tells assistive tech this is a submit action. */}
      <form onSubmit={add}>
        <input
          placeholder="할 일"
          aria-label="할 일"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={!text.trim()}>
          추가
        </button>
      </form>
      {todos.length === 0 ? (
        <p>할 일이 없습니다</p>
      ) : (
        <ul>
          {todos.map((t) => (
            <li key={t.id}>
              <label>
                <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
                <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
              </label>
              <button onClick={() => remove(t.id)}>삭제</button>
            </li>
          ))}
        </ul>
      )}
      {/* Screen readers announce the new count after each change. */}
      <p data-testid="left" aria-live="polite">
        남은 일 {left}개
      </p>
    </div>
  );
}
`;

const scalable = `import { useReducer, useState } from "react";

type Todo = { id: number; text: string; done: boolean };
type State = { todos: Todo[]; nextId: number };
type Action =
  | { type: "add"; text: string }
  | { type: "toggle"; id: number }
  | { type: "remove"; id: number };

// Every change goes through one pure function. New actions (edit, clear completed,
// undo) are added here, and the logic can be tested without rendering anything.
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return {
        todos: [...state.todos, { id: state.nextId, text: action.text, done: false }],
        nextId: state.nextId + 1,
      };
    case "toggle":
      return {
        ...state,
        todos: state.todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      };
    case "remove":
      return { ...state, todos: state.todos.filter((t) => t.id !== action.id) };
  }
}

// The hook is the boundary: the UI does not know how todos are stored, so moving
// them to localStorage or a server later only changes this hook.
function useTodos() {
  const [state, dispatch] = useReducer(reducer, { todos: [], nextId: 1 });
  return {
    todos: state.todos,
    left: state.todos.filter((t) => !t.done).length,
    add: (text: string) => dispatch({ type: "add", text }),
    toggle: (id: number) => dispatch({ type: "toggle", id }),
    remove: (id: number) => dispatch({ type: "remove", id }),
  };
}

export default function App() {
  const { todos, left, add, toggle, remove } = useTodos();
  const [text, setText] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    add(trimmed);
    setText("");
  }

  return (
    <div>
      <form onSubmit={submit}>
        <input placeholder="할 일" aria-label="할 일" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">추가</button>
      </form>
      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
            </label>
            <button onClick={() => remove(t.id)}>삭제</button>
          </li>
        ))}
      </ul>
      <p data-testid="left">남은 일 {left}개</p>
    </div>
  );
}
`;

export const todo: Problem = {
  id: "todo",
  title: "할 일 목록",
  category: "상태와 리스트",
  minutes: 20,
  summary: "추가, 완료 표시, 삭제가 되는 할 일 목록을 만든다.",
  requirements: [
    '입력창(placeholder "할 일")에 글을 쓰고 "추가" 버튼을 누르면 목록(li)에 추가되고 입력창이 비워진다.',
    "공백뿐인 입력은 추가하지 않는다.",
    "각 항목에는 체크박스가 있고, 체크하면 완료로 표시된다.",
    '각 항목에는 "삭제" 버튼이 있다.',
    'data-testid="left" 요소에 완료하지 않은 개수를 "남은 일 N개" 형식으로 표시한다.',
    "같은 글자의 항목이 여러 개 있어도 각각 따로 동작한다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <input placeholder="할 일" />
      <button>추가</button>
      <ul></ul>
      <p data-testid="left">남은 일 0개</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const input = () => screen.getByPlaceholderText("할 일") as HTMLInputElement;
const items = () => screen.queryAllByRole("listitem");
const left = () => screen.getByTestId("left").textContent;

function item(index: number) {
  const found = items()[index];
  if (!found) throw new Error("목록에 " + (index + 1) + "번째 항목(li)이 없다");
  return found;
}

function add(text: string) {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "추가" }));
}

test("추가하면 목록에 나타나고 입력창이 비워진다", () => {
  render(<App />);
  add("빨래");
  expect(items()).toHaveLength(1);
  expect(items()[0].textContent).toContain("빨래");
  expect(input().value).toBe("");
  expect(left()).toBe("남은 일 1개");
});

test("공백뿐인 입력은 추가하지 않는다", () => {
  render(<App />);
  add("   ");
  expect(items()).toHaveLength(0);
  expect(left()).toBe("남은 일 0개");
});

test("체크하면 남은 개수가 줄어든다", () => {
  render(<App />);
  add("빨래");
  add("청소");
  const box = within(item(0)).getByRole("checkbox") as HTMLInputElement;
  fireEvent.click(box);
  expect(box.checked).toBe(true);
  expect(left()).toBe("남은 일 1개");
  fireEvent.click(box);
  expect(left()).toBe("남은 일 2개");
});

test("삭제 버튼은 그 항목만 지운다", () => {
  render(<App />);
  add("빨래");
  add("청소");
  fireEvent.click(within(item(0)).getByRole("button", { name: "삭제" }));
  expect(items()).toHaveLength(1);
  expect(items()[0].textContent).toContain("청소");
});

test("같은 글자의 항목도 각각 따로 동작한다", () => {
  render(<App />);
  add("물 마시기");
  add("물 마시기");
  expect(items()).toHaveLength(2);
  fireEvent.click(within(item(1)).getByRole("checkbox"));
  expect(left()).toBe("남은 일 1개");
  fireEvent.click(within(item(0)).getByRole("button", { name: "삭제" }));
  expect(items()).toHaveLength(1);
  expect(left()).toBe("남은 일 0개");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 요구사항을 모두 통과시켜야 할 때. 면접 첫 답안으로 가장 무난하다.",
      points: [
        "상태는 할 일 목록 하나뿐이고, 남은 개수는 렌더 중에 계산한다. 따로 state 로 두면 둘을 맞추는 코드가 생긴다.",
        "id 는 useRef 카운터로 만든다. 같은 글자를 두 번 넣어도 항목을 구분할 수 있다.",
        "목록은 함수형 업데이트로 바꾼다. 빠르게 연속으로 눌러도 최신 목록을 기준으로 계산한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 기능을 끝내고 시간이 남았을 때, 또는 면접관이 '실제 서비스라면 뭘 더 하겠어요?'라고 물을 때.",
      points: [
        "form 으로 감싸서 Enter 로도 추가된다. 버튼을 type=\"submit\" 으로 두면 클릭과 Enter 가 같은 경로를 탄다.",
        "id 는 업데이터 밖에서 정한다. 업데이터는 순수해야 하고, StrictMode 개발 모드에서는 두 번 호출되기 때문이다.",
        "입력이 비어 있으면 추가 버튼을 끈다. 눌러도 아무 일이 없는 버튼보다 의도가 분명하다.",
        "입력창에 aria-label 을 붙인다. placeholder 는 입력을 시작하면 사라져서 이름 역할을 못 한다.",
        "남은 개수에 aria-live 를 붙여 스크린리더가 바뀐 값을 읽게 하고, 빈 목록이면 안내 문구를 보여 준다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "편집, 완료 항목 일괄 삭제, 실행 취소처럼 동작이 늘어난다는 말이 나올 때. 20분짜리 첫 답안으로는 과하다.",
      points: [
        "모든 상태 변경을 reducer 한 곳에 모은다. 동작이 늘어도 고칠 곳이 한 군데이고, 렌더 없이 함수만 테스트할 수 있다.",
        "다음 id 도 reducer 상태에 둔다. id 생성까지 순수 함수 안에서 일어나서 StrictMode 와 실행 취소에 안전하다.",
        "useTodos 훅이 경계가 된다. 나중에 localStorage 나 서버로 옮겨도 화면 코드는 바뀌지 않는다.",
        "지금 과한 이유: 동작이 세 개뿐이면 코드가 두 배가 되고 읽는 사람이 따라갈 단계만 늘어난다.",
        "+ 로 바뀌는 조건: 동작이 다섯 개를 넘거나, 실행 취소처럼 '모든 변경을 기록'해야 하는 요구가 나올 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "남은 개수를 state 로 따로 두지 않은 이유는?",
      answer:
        "할 일 목록만 있으면 계산할 수 있는 값이라서다. state 로 두면 추가, 체크, 삭제마다 두 값을 함께 바꿔야 하고, 하나를 빠뜨리는 순간 화면이 틀린다. 계산 비용이 문제가 될 만큼 목록이 크면 그때 useMemo 를 쓴다.",
    },
    {
      question: "key 를 index 나 Date.now() 로 하면 안 되나요?",
      answer:
        "index 는 중간 항목을 지우면 뒤 항목들의 key 가 하나씩 당겨져서, 체크 상태나 입력값이 다른 항목에 붙을 수 있다. Date.now() 는 같은 밀리초에 두 번 추가하면 겹친다. 카운터나 crypto.randomUUID() 처럼 항목이 생길 때 한 번 정해지고 바뀌지 않는 값을 쓴다.",
    },
    {
      question: "setTodos 업데이터 안에서 nextId.current++ 를 해도 되나요?",
      answer:
        "동작은 하지만 바람직하지 않다. 업데이터는 순수 함수여야 하고, StrictMode 개발 모드에서는 두 번 호출되어 id 가 2씩 건너뛴다. 유일성은 유지되지만 순수하지 않은 코드라서, id 를 먼저 정하고 업데이터에는 값만 넘기는 편이 맞다.",
    },
    {
      question: "처음부터 useReducer 로 짜면 어떤가요?",
      answer:
        "동작이 세 개뿐이면 useState 가 더 짧고 읽기 쉽다. 편집, 일괄 삭제, 실행 취소 같은 요구가 나오면 그때 reducer 로 옮긴다. 상태 모양은 그대로라 옮기는 비용이 작고, reducer 는 순수 함수라 테스트하기 쉬워진다.",
    },
    {
      question: "할 일이 1만 개라면 무엇이 느려지고 어떻게 하나요?",
      answer:
        "체크 하나에 목록 전체가 다시 렌더된다. 먼저 항목을 별도 컴포넌트로 빼고 React.memo 와 안정적인 콜백으로 바뀐 항목만 렌더하게 한다. 그래도 DOM 이 너무 많으면 화면에 보이는 항목만 그리는 가상화(virtual list)를 쓴다. 추측하지 말고 Profiler 로 어디가 느린지 먼저 잰다.",
    },
  ],
};
