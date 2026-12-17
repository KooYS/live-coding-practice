import type { Problem } from "../types";

// Bug-fix problems: the starter runs but misbehaves. The task is to find and fix the cause.

const staleIntervalMinimal = `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // The effect runs once, so "count" inside it would stay 0 forever.
    // The updater form reads the latest value instead.
    const id = setInterval(() => {
      setCount((value) => value + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p data-testid="count">{count}</p>;
}
`;

const staleIntervalRoot = `import { useEffect, useRef, useState } from "react";

// One timer for the whole lifetime, but every tick calls the latest callback.
function useInterval(callback: () => void, delay: number | null) {
  const saved = useRef(callback);

  // Updated after commit, not during render: a render React throws away must not leave its callback here.
  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export default function App() {
  const [count, setCount] = useState(0);

  // The updater still reads the latest count. The hook is what keeps props or other
  // state read inside the callback from going stale.
  useInterval(() => setCount((value) => value + 1), 1000);

  return <p data-testid="count">{count}</p>;
}
`;

const staleInterval: Problem = {
  id: "bug-stale-interval",
  title: "1에서 멈추는 자동 카운터",
  category: "버그 수정",
  minutes: 8,
  summary: "1초마다 1씩 올라가야 하는 카운터가 1에서 멈춘다. 원인을 찾아 고친다.",
  requirements: [
    "화면에 나타난 뒤 1초마다 숫자가 1씩 올라간다. 3초 뒤에는 3이다.",
    "타이머는 하나만 돌고, 컴포넌트가 사라질 때 정리된다.",
  ],
  starter: `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setCount(count + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p data-testid="count">{count}</p>;
}
`,
  tests: `import { render, screen, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const count = () => screen.getByTestId("count").textContent;
function tick(times: number) {
  for (let i = 0; i < times; i++) act(() => advanceTimers(1000));
}

test("처음에는 0이다", () => {
  useFakeTimers();
  render(<App />);
  expect(count()).toBe("0");
});

test("1초 뒤에는 1이다", () => {
  useFakeTimers();
  render(<App />);
  tick(1);
  expect(count()).toBe("1");
});

test("3초 뒤에는 3이다", () => {
  useFakeTimers();
  render(<App />);
  tick(3);
  expect(count()).toBe("3");
});

test("10초 뒤에는 10이다", () => {
  useFakeTimers();
  render(<App />);
  tick(10);
  expect(count()).toBe("10");
});
`,
  solution: staleIntervalMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "콜백이 이전 count 만 보고 다음 값을 만들면 되는 지금 상황에서, 가장 먼저 내놓을 답.",
      points: [
        "setCount(count + 1) 을 setCount((value) => value + 1) 로 바꾼 한 줄이 전부다.",
        "의존성이 [] 라 effect 는 첫 렌더 뒤 한 번만 실행되고, interval 콜백은 그 렌더의 count(0)를 계속 들고 있다. 이것이 stale closure 다.",
        "그래서 매 초 setCount(0 + 1) 이 호출된다. 첫 번째에 1이 되고, 그 뒤로는 1을 다시 1로 바꾸는 호출이라 화면이 1에 머문다.",
        "업데이터 함수는 클로저의 count 대신 React 가 넘겨 주는 최신 값을 받는다. effect 가 count 를 읽지 않으니 의존성도 [] 그대로 맞다.",
      ],
      code: staleIntervalMinimal,
    },
    {
      label: "근본 수정",
      when: "interval 콜백이 이전 state 말고도 props 나 다른 state 를 읽어야 하거나, 같은 타이머 로직을 여러 컴포넌트에서 쓸 때.",
      points: [
        "최신 콜백을 ref 에 담고 interval 은 ref.current 를 호출한다. 콜백이 렌더마다 새로 만들어져도 타이머는 다시 걸리지 않는다.",
        "업데이터 함수로 최신으로 읽을 수 있는 것은 그 state 의 이전 값뿐이다. 증가 폭 같은 다른 값을 읽게 되면 최소 수정 구조에서는 stale closure 가 다시 생긴다.",
        "ref 는 렌더 중이 아니라 effect 안에서 갱신한다. 렌더 중에 쓰면 React 가 버린 렌더의 콜백이 남을 수 있고, lint 의 refs 규칙에도 걸린다.",
        "delay 에 null 을 넘기면 타이머를 걸지 않아 일시정지를 붙이기 쉽다.",
        "콜백이 이전 count 만 쓰는 지금 문제에서는 최소 수정으로 충분하다.",
      ],
      code: staleIntervalRoot,
    },
  ],
  followUps: [
    {
      question: "count 를 의존성 배열에 넣어도 고쳐지지 않나요?",
      answer:
        "고쳐진다. count 가 바뀔 때마다 cleanup 이 이전 interval 을 지우고 새로 건다. 다만 1초마다 타이머를 지우고 다시 만들게 되어 사실상 setTimeout 을 매번 거는 것과 같고, 다시 걸 때마다 1초를 처음부터 센다. 업데이터 함수를 쓰면 effect 가 count 를 읽지 않으니 의존성에서 빠지고 타이머 하나가 끝까지 돈다.",
    },
    {
      question: "이 버그를 처음에 어떻게 찾을 수 있었나요?",
      answer:
        "eslint-plugin-react-hooks 의 exhaustive-deps 가 'React Hook useEffect has a missing dependency: count' 경고를 띄운다. 경고를 보고 count 를 의존성에 넣을지, effect 가 count 를 읽지 않게 바꿀지 고른다. 실행 중이라면 콜백 안에 console.log(count) 를 찍었을 때 계속 0이 나오는 것으로 클로저가 첫 렌더 값을 들고 있다는 것을 확인한다.",
    },
    {
      question: "StrictMode 에서 effect 가 두 번 실행되면 타이머가 두 개 돌지 않나요?",
      answer:
        "개발 모드 StrictMode 는 마운트 직후 effect 를 실행, cleanup, 다시 실행한다. cleanup 에서 clearInterval 을 하므로 남는 타이머는 하나다. 업데이터를 쓰는데 cleanup 이 없었다면 타이머 두 개가 돌아 1초에 2씩 올랐을 것이다. 이중 실행은 이런 cleanup 누락을 개발 중에 드러내려는 장치다.",
    },
    {
      question: "useEffectEvent 를 쓰면 어떻게 되나요?",
      answer:
        "React 19.2 부터 안정 API 인 useEffectEvent 로 콜백을 감싸면, effect 안에서 호출해도 항상 최신 props 와 state 를 읽고 의존성에는 넣지 않는다. 근본 수정의 ref 패턴을 React 가 직접 제공하는 것이다. 대신 effect 안에서만 호출해야 하고 다른 컴포넌트나 훅에 넘기면 안 된다. 프로젝트의 React 버전과 lint 플러그인이 이를 지원하는지 먼저 확인한다.",
    },
    {
      question: "탭이 백그라운드에 있으면 카운터는 어떻게 되나요?",
      answer:
        "브라우저는 숨겨진 탭의 타이머를 늦춘다. Chrome 은 1초에 한 번 이하로 묶고, 오래 숨겨진 탭은 조건에 따라 1분에 한 번까지 줄인다. 틱 횟수를 세는 카운터는 실제 경과 시간보다 덜 오른다. 경과 초가 중요하면 시작 시각을 저장해 두고 틱마다 Date.now() 와의 차이로 계산한다.",
    },
  ],
};

const indexKeyMinimal = `import { useState } from "react";

export default function App() {
  const [rows, setRows] = useState([
    { id: 1, label: "첫째" },
    { id: 2, label: "둘째" },
    { id: 3, label: "셋째" },
  ]);

  return (
    <ul>
      {/* With key={index}, deleting a row makes React reuse the DOM of the row above for the next one. */}
      {rows.map((row) => (
        <li key={row.id}>
          <span>{row.label}</span> <input placeholder="메모" />
          <button onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>삭제</button>
        </li>
      ))}
    </ul>
  );
}
`;

const indexKeyRoot = `import { useState } from "react";

type RowData = { id: number; label: string };

const INITIAL_ROWS: RowData[] = [
  { id: 1, label: "첫째" },
  { id: 2, label: "둘째" },
  { id: 3, label: "셋째" },
];

type RowProps = { row: RowData; onRemove: (id: number) => void };

function Row({ row, onRemove }: RowProps) {
  return (
    <li>
      {/* The memo still lives in the DOM (uncontrolled), so the row's identity must come from its key. */}
      <span>{row.label}</span> <input placeholder="메모" aria-label={row.label + " 메모"} />
      <button onClick={() => onRemove(row.id)}>삭제</button>
    </li>
  );
}

export default function App() {
  const [rows, setRows] = useState(INITIAL_ROWS);

  function remove(id: number) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  return (
    <ul>
      {/* The key goes on the element map returns, not on the li inside Row. */}
      {rows.map((row) => (
        <Row key={row.id} row={row} onRemove={remove} />
      ))}
    </ul>
  );
}
`;

const indexKey: Problem = {
  id: "bug-index-key",
  title: "삭제하면 메모가 옆줄로 옮겨 간다",
  category: "버그 수정",
  minutes: 8,
  summary: "줄마다 메모를 쓴 뒤 위쪽 줄을 삭제하면, 남은 줄의 메모가 엉뚱한 줄에 붙는다. 원인을 찾아 고친다.",
  requirements: [
    "줄을 삭제하면 그 줄과 그 줄에 쓴 메모만 사라진다.",
    "남은 줄의 메모는 원래 줄에 그대로 붙어 있다.",
    "입력창은 지금처럼 value 를 지정하지 않은 상태로 둔다.",
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [rows, setRows] = useState([
    { id: 1, label: "첫째" },
    { id: 2, label: "둘째" },
    { id: 3, label: "셋째" },
  ]);

  return (
    <ul>
      {rows.map((row, index) => (
        <li key={index}>
          <span>{row.label}</span> <input placeholder="메모" />
          <button onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>삭제</button>
        </li>
      ))}
    </ul>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const rows = () => screen.getAllByRole("listitem");
const snapshot = () =>
  rows().map((row) => {
    const memo = within(row).getByPlaceholderText("메모") as HTMLInputElement;
    return row.querySelector("span")!.textContent + ":" + memo.value;
  });

function writeMemos() {
  ["a", "b", "c"].forEach((value, index) => {
    fireEvent.change(within(rows()[index]).getByPlaceholderText("메모"), { target: { value } });
  });
}

const remove = (index: number) =>
  fireEvent.click(within(rows()[index]).getByRole("button", { name: "삭제" }));

test("메모는 쓴 줄에 남는다", () => {
  render(<App />);
  writeMemos();
  expect(snapshot()).toEqual(["첫째:a", "둘째:b", "셋째:c"]);
});

test("첫 줄을 삭제해도 남은 줄의 메모는 그대로다", () => {
  render(<App />);
  writeMemos();
  remove(0);
  expect(snapshot()).toEqual(["둘째:b", "셋째:c"]);
});

test("가운데 줄을 삭제해도 남은 줄의 메모는 그대로다", () => {
  render(<App />);
  writeMemos();
  remove(1);
  expect(snapshot()).toEqual(["첫째:a", "셋째:c"]);
});
`,
  solution: indexKeyMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "데이터에 이미 고유한 id 가 있어서 key 만 바꾸면 끝나는 지금 상황.",
      points: [
        "li 의 key={index} 를 key={row.id} 로 바꾼 한 줄이다.",
        "React 는 이전 렌더와 새 렌더의 자식을 key 로 짝짓는다. 첫 줄을 지우면 남은 두 줄의 index 가 0, 1 이라, React 는 key 0·1 의 li 와 그 안의 input 을 그대로 두고 글자만 '둘째', '셋째' 로 바꾼 뒤 key 2 의 li 를 지운다.",
        "input 은 비제어라 메모가 React state 가 아니라 DOM 노드에 들어 있다. 그래서 a, b 가 든 input 이 둘째·셋째 줄에 남고, c 가 든 마지막 input 이 사라진다.",
        "id 는 데이터와 함께 생기고 바뀌지 않으므로, 어느 줄을 지워도 남은 줄은 자기 DOM 을 그대로 받는다.",
      ],
      code: indexKeyMinimal,
    },
    {
      label: "근본 수정",
      when: "줄마다 상태나 동작이 늘어날 것 같아 줄을 컴포넌트로 나누고, 삭제 로직도 정리해 두고 싶을 때.",
      points: [
        "줄을 Row 컴포넌트로 빼고 key 는 map 이 돌려주는 <Row> 에 둔다. Row 안의 li 에 key 를 두면 부모 목록 비교에 쓰이지 않고 key 경고가 난다.",
        "삭제는 업데이터 함수로 이전 목록에서 거른다. 지금은 클릭마다 렌더가 끼어 차이가 없지만, 한 이벤트에서 여러 줄을 지우거나 비동기 확인 뒤 지울 때 최신 목록을 기준으로 한다.",
        "input 에 aria-label 을 줄 이름과 함께 준다. placeholder 만으로는 세 입력창의 이름이 모두 '메모' 라 스크린리더 사용자가 구분할 수 없다.",
        "초기 데이터를 모듈 상수로 빼서 렌더마다 배열을 새로 만들지 않는다.",
        "줄이 단순하고 더 늘어날 계획이 없으면 최소 수정으로 충분하다.",
      ],
      code: indexKeyRoot,
    },
  ],
  followUps: [
    {
      question: "index 를 key 로 써도 괜찮은 경우는 언제인가요?",
      answer:
        "목록 순서가 바뀌거나 중간 항목이 지워지지 않고, 항목에 DOM 상태(입력값, 포커스, 스크롤)나 컴포넌트 state 가 없을 때다. 읽기 전용 텍스트 목록이 대표적이다. 지금처럼 비제어 input 이 있고 중간 삭제가 있으면 틀린다. key 를 아예 안 주면 React 가 경고하고 index 를 쓴 것처럼 동작한다.",
    },
    {
      question: "key 에 Math.random() 이나 crypto.randomUUID() 를 렌더 중에 넣으면요?",
      answer:
        "렌더마다 key 가 바뀌어 React 가 모든 줄을 새 요소로 본다. 매 렌더 모든 줄을 언마운트하고 다시 마운트하므로 메모가 지워지고 포커스도 잃는다. 무작위 id 는 항목을 만들 때 한 번만 만들어 데이터에 저장해야 한다.",
    },
    {
      question: "메모를 state 로 올려 제어 컴포넌트로 만들면 key 문제가 사라지나요?",
      answer:
        "보이는 값은 맞게 나온다. value 가 매 렌더 데이터에서 들어와 재사용된 DOM 의 값을 덮어쓰기 때문이다. 하지만 포커스, 커서 위치, 한글 조합 중인 글자, 하위 컴포넌트의 state 는 여전히 엉뚱한 줄로 간다. 그래서 제어로 바꾸더라도 key 는 고유 id 로 둔다.",
    },
    {
      question: "이런 버그는 어떻게 찾나요?",
      answer:
        "'삭제한 뒤 값이 한 칸씩 밀린다' 는 증상이면 key 를 먼저 의심한다. 브라우저 Elements 패널에서 삭제하는 순간을 보면, 클릭한 줄이 아니라 마지막 li 가 빠지고 남은 줄은 글자만 바뀌는 것이 보인다. React 의 key 경고는 도움이 안 된다. index 도 형제 사이에서 고유하므로 경고가 나지 않는다.",
    },
    {
      question: "key 를 일부러 바꾸는 경우도 있나요?",
      answer:
        "있다. key 가 바뀌면 React 는 다른 요소로 보고 새로 마운트한다. <Profile key={userId} /> 처럼 써서 사용자가 바뀔 때 내부 state 를 일부러 초기화한다. 이번 버그는 그 반대로, 같은 항목이어야 할 둘째 줄의 key 가 1에서 0으로 바뀌면서 다른 줄의 DOM 을 물려받아 생겼다.",
    },
  ],
};

const mutationMinimal = `import { useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => [
    { id: 1, text: "청소", done: false },
    { id: 2, text: "빨래", done: false },
    { id: 3, text: "설거지", done: false },
  ]);

  // Passing the same array back tells React nothing changed, so both handlers build a new one.
  function toggle(id: number) {
    setTodos(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function sortByName() {
    // sort() reorders in place and returns the same array; copy first.
    setTodos([...todos].sort((a, b) => a.text.localeCompare(b.text, "ko")));
  }

  return (
    <div>
      <button onClick={sortByName}>이름순 정렬</button>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>
            <label>
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
              {todo.text}
            </label>
          </li>
        ))}
      </ul>
      <p data-testid="done">완료 {todos.filter((t) => t.done).length}개</p>
    </div>
  );
}
`;

const mutationRoot = `import { useState } from "react";

type Todo = { id: number; text: string; done: boolean };

const byName = (a: Todo, b: Todo) => a.text.localeCompare(b.text, "ko");

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => [
    { id: 1, text: "청소", done: false },
    { id: 2, text: "빨래", done: false },
    { id: 3, text: "설거지", done: false },
  ]);
  // Sorting is a way of looking at the list, so only that choice is state.
  // The stored order stays as added.
  const [sortedByName, setSortedByName] = useState(false);

  function toggle(id: number) {
    // Built from the latest list; only the changed item becomes a new object.
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  // Copy before sorting: sort() on the state array would mutate it again.
  const visible = sortedByName ? [...todos].sort(byName) : todos;
  const doneCount = todos.filter((t) => t.done).length;

  return (
    <div>
      <button onClick={() => setSortedByName(true)}>이름순 정렬</button>
      <ul>
        {visible.map((todo) => (
          <li key={todo.id}>
            <label>
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
              {todo.text}
            </label>
          </li>
        ))}
      </ul>
      <p data-testid="done">완료 {doneCount}개</p>
    </div>
  );
}
`;

const mutation: Problem = {
  id: "bug-mutation",
  title: "눌러도 반응이 없는 체크박스와 정렬",
  category: "버그 수정",
  minutes: 10,
  summary: "체크박스를 눌러도 완료 개수가 바뀌지 않고, 정렬 버튼을 눌러도 순서가 그대로다. 원인을 찾아 고친다.",
  requirements: [
    '체크박스를 누르면 체크 상태가 바뀌고 data-testid="done" 의 "완료 N개" 가 맞게 바뀐다.',
    '"이름순 정렬" 을 누르면 목록이 가나다순으로 바뀐다.',
  ],
  starter: `import { useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => [
    { id: 1, text: "청소", done: false },
    { id: 2, text: "빨래", done: false },
    { id: 3, text: "설거지", done: false },
  ]);

  function toggle(id: number) {
    const todo = todos.find((t) => t.id === id);
    if (todo) todo.done = !todo.done;
    setTodos(todos);
  }

  function sortByName() {
    todos.sort((a, b) => a.text.localeCompare(b.text, "ko"));
    setTodos(todos);
  }

  return (
    <div>
      <button onClick={sortByName}>이름순 정렬</button>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>
            <label>
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo.id)} />
              {todo.text}
            </label>
          </li>
        ))}
      </ul>
      <p data-testid="done">완료 {todos.filter((t) => t.done).length}개</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
const done = () => screen.getByTestId("done").textContent;
const names = () => screen.getAllByRole("listitem").map((li) => (li.textContent || "").trim());

test("처음 순서와 완료 개수", () => {
  render(<App />);
  expect(names()).toEqual(["청소", "빨래", "설거지"]);
  expect(done()).toBe("완료 0개");
});

test("체크하면 완료 개수가 바뀐다", () => {
  render(<App />);
  fireEvent.click(box("빨래"));
  expect(box("빨래").checked).toBe(true);
  expect(done()).toBe("완료 1개");
});

test("다시 누르면 체크가 풀린다", () => {
  render(<App />);
  fireEvent.click(box("청소"));
  fireEvent.click(box("설거지"));
  fireEvent.click(box("청소"));
  expect(box("청소").checked).toBe(false);
  expect(done()).toBe("완료 1개");
});

test("이름순 정렬을 누르면 가나다순이 된다", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "이름순 정렬" }));
  expect(names()).toEqual(["빨래", "설거지", "청소"]);
});

test("정렬해도 체크 상태는 항목을 따라간다", () => {
  render(<App />);
  fireEvent.click(box("청소"));
  fireEvent.click(screen.getByRole("button", { name: "이름순 정렬" }));
  expect(box("청소").checked).toBe(true);
  expect(box("빨래").checked).toBe(false);
});
`,
  solution: mutationMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "핸들러 두 개만 고쳐서 바로 동작하게 만들어야 할 때.",
      points: [
        "toggle 은 객체를 직접 고치던 두 줄을, map 으로 새 배열과 바뀐 항목만 새 객체로 만드는 한 줄로 바꿨다. 정렬은 [...todos] 로 복사한 뒤 정렬한다.",
        "setTodos(todos) 는 이전과 같은 배열 참조를 넘긴다. React 는 Object.is 로 이전 state 와 비교해 같으면 렌더를 건너뛰므로, 안의 값을 바꿔도 화면이 그대로다.",
        "sort 는 원본 배열을 제자리에서 정렬하고 그 배열을 그대로 돌려준다. 그래서 정렬 쪽도 같은 참조를 넘긴 셈이었다.",
        "체크박스는 checked 를 state 에서 받는 제어 컴포넌트다. 렌더가 일어나지 않으면 React 가 DOM 의 체크를 마지막 렌더 값으로 되돌려서, 눌러도 체크가 안 되는 것처럼 보였다.",
      ],
      code: mutationMinimal,
    },
    {
      label: "근본 수정",
      when: "원래 순서로 되돌리기나 항목 추가가 붙을 수 있어서, 정렬을 데이터 변경이 아니라 보기 방식으로 다루고 싶을 때.",
      points: [
        "toggle 은 업데이터 함수로 이전 목록을 받아 계산한다. 한 이벤트에서 여러 번 바꾸거나 비동기 뒤에 바꿔도 최신 목록이 기준이 된다.",
        "정렬한 결과를 state 에 덮어쓰지 않고 sortedByName 만 state 로 둔 뒤, 렌더 중에 정렬된 배열을 만든다. 등록 순서가 남아 있어 되돌리기 쉽고, 나중에 추가한 항목도 자동으로 정렬된다.",
        "렌더 중 정렬도 [...todos] 로 복사한 배열에 한다. todos.sort() 를 렌더 중에 부르면 state 를 직접 바꾸는 같은 실수가 된다.",
        "완료 개수는 정렬과 무관하게 todos 에서 계산한다. 따로 state 로 두지 않으니 맞출 일이 없다.",
        "정렬이 한 번 하고 끝나는 동작이고 되돌릴 일이 없다면 최소 수정으로 충분하다.",
      ],
      code: mutationRoot,
    },
  ],
  followUps: [
    {
      question: "React 는 왜 깊은 비교를 하지 않고 참조만 비교하나요?",
      answer:
        "깊은 비교는 state 크기에 비례해 비싸고 setState 마다 돌려야 한다. 참조 비교는 크기와 무관하게 한 번이면 끝난다. 대신 '바뀌면 새 객체를 만든다' 는 불변성 약속이 필요하다. 이 약속이 있어야 React.memo, useMemo, useEffect 의존성도 참조 비교만으로 바뀜을 알 수 있다.",
    },
    {
      question: "setTodos([...todos]) 처럼 배열만 복사하면 안 되나요?",
      answer:
        "이 문제의 테스트는 통과한다. 새 배열이라 렌더는 일어나기 때문이다. 하지만 todo.done = ... 은 이전 state 가 갖고 있던 객체를 그대로 고친다. 항목을 React.memo 로 감싼 TodoItem 으로 그리면, props 로 받은 todo 가 이전과 같은 참조라 다시 그리지 않아 체크가 안 바뀐다. 실행 취소용으로 저장해 둔 이전 목록도 같이 바뀐다. 바뀐 항목은 새 객체로 만들어야 한다.",
    },
    {
      question: "toSorted() 를 써도 되나요?",
      answer:
        "ES2023 의 toSorted() 는 원본을 두고 정렬된 새 배열을 돌려주므로 [...todos].sort() 와 같은 일을 한다. 주요 브라우저 최신 버전은 지원하지만, 오래된 브라우저까지 지원해야 하면 폴리필을 넣거나 복사 후 sort 를 쓴다. TypeScript 에서는 tsconfig 의 lib 에 ES2023 이 있어야 타입이 잡힌다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "핸들러에 console.log 를 찍으면 실행은 되는데 화면이 안 바뀐다. 그러면 렌더가 안 일어났다고 의심한다. React DevTools 설정에서 'Highlight updates when components render' 를 켜고 눌러 보면 아무것도 깜빡이지 않는다. 이어서 setState 에 넘기는 값이 이전 state 와 === 인지 보면 확인된다. 개발 중에 state 를 Object.freeze 해 두면 모듈 코드는 strict mode 라 직접 고치는 순간 TypeError 가 난다.",
    },
    {
      question: "Immer 를 쓰면 어떻게 달라지나요?",
      answer:
        "Immer 의 produce 나 use-immer 에서는 draft 객체를 직접 고치는 코드로 써도, 바뀐 경로만 새 객체로 만든 불변 결과를 돌려준다. 중첩이 깊어 스프레드가 길어질 때 쓴다. 이 정도 깊이면 map 과 스프레드로 충분하고 의존성을 늘릴 이유가 없다.",
    },
  ],
};

const listenerCleanupMinimal = `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp") setCount((value) => value + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    // React runs this before the next effect and on unmount, so only one listener is ever attached.
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div>
      <p>위쪽 화살표 키를 눌러 보세요</p>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`;

const listenerCleanupRoot = `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  // Without a dependency array the effect ran after every render and added one more
  // listener each time, and none was ever removed.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp") setCount((value) => value + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div>
      <p>위쪽 화살표 키를 눌러 보세요</p>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`;

const listenerCleanup: Problem = {
  id: "bug-listener-cleanup",
  title: "누를수록 더 많이 오르는 키 카운터",
  category: "버그 수정",
  minutes: 8,
  summary: "위쪽 화살표 키를 한 번 누를 때 1씩 올라야 하는데, 누를수록 한 번에 더 많이 오른다. 원인을 찾아 고친다.",
  requirements: [
    "위쪽 화살표 키(ArrowUp)를 한 번 누를 때마다 숫자가 정확히 1 오른다.",
    "다른 키는 무시한다.",
    "컴포넌트가 사라질 때 키 리스너가 남지 않는다.",
  ],
  starter: `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp") setCount((value) => value + 1);
    };
    window.addEventListener("keydown", onKeyDown);
  });

  return (
    <div>
      <p>위쪽 화살표 키를 눌러 보세요</p>
      <p data-testid="count">{count}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const count = () => screen.getByTestId("count").textContent;
const press = (key: string) => fireEvent.keyDown(document.body, { key, code: key });

test("한 번 누르면 1이다", () => {
  render(<App />);
  press("ArrowUp");
  expect(count()).toBe("1");
});

test("세 번 누르면 3이다", () => {
  render(<App />);
  press("ArrowUp");
  press("ArrowUp");
  press("ArrowUp");
  expect(count()).toBe("3");
});

test("다른 키는 무시한다", () => {
  render(<App />);
  press("ArrowDown");
  press("a");
  press("ArrowUp");
  expect(count()).toBe("1");
});

test("다섯 번 누르면 5다", () => {
  render(<App />);
  for (let i = 0; i < 5; i++) press("ArrowUp");
  expect(count()).toBe("5");
});
`,
  solution: listenerCleanupRoot,
  answers: [
    {
      label: "최소 수정",
      when: "빠진 것이 정리 코드라는 것만 먼저 고치고, 동작을 바로 맞춰야 할 때.",
      points: [
        "effect 끝에 removeEventListener 를 하는 cleanup 한 줄만 더했다. 의존성 배열은 여전히 없다.",
        "의존성 배열이 없으면 effect 는 렌더마다 실행된다. 렌더마다 리스너가 하나씩 더 붙고 아무것도 떼지 않아서, 한 번 누르면 붙어 있는 리스너 수만큼 올랐다.",
        "처음 리스너는 1개라 +1, 렌더 뒤 2개라 다음엔 +2, 그다음 3개라 +3 이 되어 화면은 1, 3, 6 으로 오른다.",
        "React 는 다음 effect 를 실행하기 전에 이전 effect 의 cleanup 을 먼저 실행한다. 그래서 렌더마다 다시 붙여도 붙어 있는 리스너는 늘 하나고, 언마운트 때도 떨어진다.",
        "반대로 [] 만 넣고 cleanup 을 빼면 언마운트 뒤에도 리스너가 남는다. 개발 모드 StrictMode 에서는 마운트 때 effect 가 두 번 돌아 리스너가 두 개 붙고, 한 번 누르면 2 오른다.",
      ],
      code: listenerCleanupMinimal,
    },
    {
      label: "근본 수정",
      when: "면접에서 내놓을 기본 답. 구독은 마운트 때 한 번 하고 언마운트 때 해제한다.",
      points: [
        "cleanup 에 더해 의존성을 [] 로 둔다. 렌더마다 리스너를 떼었다 붙이는 일이 없어진다.",
        "핸들러가 count 를 직접 읽지 않고 업데이터 함수를 써서 [] 로 둬도 stale closure 가 생기지 않는다. 핸들러가 다른 state 를 읽어야 하면 그 값을 의존성에 넣거나 useEffectEvent 로 뺀다.",
        "removeEventListener 는 add 할 때와 같은 함수 참조를 받아야 뗀다. 그래서 핸들러를 effect 안에서 변수로 만들어 add 와 remove 에 같은 것을 넘긴다.",
        "최소 수정도 결과는 맞다. 다만 렌더마다 구독을 다시 할 이유가 없고, 핸들러가 바뀌지 않는다는 의도가 [] 로 드러난다.",
      ],
      code: listenerCleanupRoot,
    },
  ],
  followUps: [
    {
      question: "의존성 배열에 [] 만 넣으면 안 되나요?",
      answer:
        "리스너가 늘어나는 증상은 사라지고 테스트의 숫자도 맞는다. 하지만 언마운트 뒤에도 window 에 리스너가 남아, 사라진 컴포넌트의 setCount 를 계속 부른다. 또 개발 모드 StrictMode 는 마운트 직후 effect 를 실행, cleanup, 다시 실행하는데 cleanup 이 없으니 리스너가 두 개 붙어 한 번에 2씩 오른다. [] 와 cleanup 은 함께 있어야 한다.",
    },
    {
      question: "cleanup 에서 removeEventListener 에 화살표 함수를 새로 만들어 넘기면요?",
      answer:
        "아무것도 떨어지지 않는다. removeEventListener 는 등록할 때와 같은 함수 참조, 같은 capture 값이어야 떼고, 맞는 것이 없으면 에러 없이 그냥 넘어간다. 그래서 핸들러를 변수에 담아 add 와 remove 에 같은 것을 넘긴다.",
    },
    {
      question: "AbortController 로 정리할 수도 있나요?",
      answer:
        "addEventListener 의 세 번째 인자로 { signal: controller.signal } 을 넘기고 cleanup 에서 controller.abort() 를 부르면, 그 signal 로 등록한 리스너가 모두 떨어진다. 리스너가 여러 개일 때 cleanup 이 한 줄이 되고 함수 참조를 맞출 필요도 없다.",
    },
    {
      question: "키를 꾹 누르고 있으면 어떻게 되나요?",
      answer:
        "OS 의 키 반복 때문에 keydown 이 계속 발생해 숫자가 계속 오른다. 누름 한 번만 세야 한다면 event.repeat 가 true 인 이벤트를 무시한다. 입력창에 포커스가 있을 때는 화살표 키가 커서 이동에 쓰이므로, event.target 이 input 이나 textarea 면 무시하는 조건도 흔히 붙인다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "Chrome DevTools Console 에서 getEventListeners(window).keydown.length 를 키를 누르기 전후로 찍으면 개수가 늘어나는 것이 보인다. StrictMode 로 개발하고 있었다면 처음부터 한 번에 2씩 올라 cleanup 누락이 바로 드러난다. 코드에서는 addEventListener 가 있는데 return 이 없는 effect 를 찾는다.",
    },
  ],
};

const effectDepsMinimal = `import { useEffect, useState } from "react";

type User = { id: number; name: string };

const defaultFetchUser = (id: number): Promise<User> =>
  new Promise((resolve) => setTimeout(() => resolve({ id, name: "사용자 " + id }), 300));

type Props = { fetchUser?: (id: number) => Promise<User> };

export default function App({ fetchUser = defaultFetchUser }: Props) {
  const [userId, setUserId] = useState(1);
  const [user, setUser] = useState<User | null>(null);

  // 1) userId was missing from the dependencies, so the effect never ran again.
  // 2) A slow response for an earlier userId could arrive last and overwrite the newer one;
  //    the cleanup marks that request as stale.
  useEffect(() => {
    let ignore = false;
    fetchUser(userId).then((result) => {
      if (!ignore) setUser(result);
    });
    return () => {
      ignore = true;
    };
  }, [userId, fetchUser]);

  return (
    <div>
      <button onClick={() => setUserId(1)}>사용자 1</button>
      <button onClick={() => setUserId(2)}>사용자 2</button>
      <p data-testid="name">{user ? user.name : "불러오는 중..."}</p>
    </div>
  );
}
`;

const effectDepsRoot = `import { useEffect, useState } from "react";

type User = { id: number; name: string };

const defaultFetchUser = (id: number): Promise<User> =>
  new Promise((resolve) => setTimeout(() => resolve({ id, name: "사용자 " + id }), 300));

type Props = { fetchUser?: (id: number) => Promise<User> };

// Which request a result belongs to. user is null when that request failed.
type Loaded = { id: number; user: User | null };

export default function App({ fetchUser = defaultFetchUser }: Props) {
  const [userId, setUserId] = useState(1);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let ignore = false;
    fetchUser(userId).then(
      (user) => {
        if (!ignore) setLoaded({ id: userId, user });
      },
      () => {
        if (!ignore) setLoaded({ id: userId, user: null });
      }
    );
    // Runs before the next request starts, so a late answer for an old id is dropped.
    return () => {
      ignore = true;
    };
  }, [userId, fetchUser]);

  // Loading is derived, not stored: a result for another id means the current one is still on its way.
  const current = loaded && loaded.id === userId ? loaded : null;
  let text = "불러오는 중...";
  if (current) text = current.user ? current.user.name : "불러오지 못했다";

  return (
    <div>
      <button onClick={() => setUserId(1)}>사용자 1</button>
      <button onClick={() => setUserId(2)}>사용자 2</button>
      <p data-testid="name">{text}</p>
    </div>
  );
}
`;

const effectDeps: Problem = {
  id: "bug-effect-deps",
  title: "사용자를 바꿔도 그대로인 프로필",
  category: "버그 수정",
  minutes: 12,
  summary: "다른 사용자 버튼을 눌러도 이름이 바뀌지 않는다. 고친 뒤에는 응답 순서가 뒤바뀌는 경우도 살핀다.",
  requirements: [
    "처음에는 사용자 1의 이름을 불러와 보여 준다.",
    "다른 사용자 버튼을 누르면 그 사용자의 이름을 불러와 보여 준다.",
    "버튼을 빠르게 바꿔 눌러 응답이 뒤바뀐 순서로 와도, 마지막에 고른 사용자의 이름을 보여 준다.",
  ],
  starter: `import { useEffect, useState } from "react";

type User = { id: number; name: string };

// 서버 대신 쓰는 가짜 함수다.
const defaultFetchUser = (id: number): Promise<User> =>
  new Promise((resolve) => setTimeout(() => resolve({ id, name: "사용자 " + id }), 300));

type Props = { fetchUser?: (id: number) => Promise<User> };

export default function App({ fetchUser = defaultFetchUser }: Props) {
  const [userId, setUserId] = useState(1);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, []);

  return (
    <div>
      <button onClick={() => setUserId(1)}>사용자 1</button>
      <button onClick={() => setUserId(2)}>사용자 2</button>
      <p data-testid="name">{user ? user.name : "불러오는 중..."}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

type User = { id: number; name: string };

const name = () => screen.getByTestId("name").textContent;
const pick = (id: number) => fireEvent.click(screen.getByRole("button", { name: "사용자 " + id }));

function deferred() {
  let resolve: (value: User) => void = () => {};
  const promise = new Promise<User>((r) => (resolve = r));
  return { promise, resolve };
}

test("처음에는 사용자 1을 불러온다", async () => {
  const fetchUser = fn((id: number) => Promise.resolve({ id, name: "이름" + id }));
  render(<App fetchUser={fetchUser} />);
  await screen.findByText("이름1");
  expect(fetchUser).toHaveBeenCalledWith(1);
});

test("사용자 2를 누르면 사용자 2를 불러온다", async () => {
  const fetchUser = fn((id: number) => Promise.resolve({ id, name: "이름" + id }));
  render(<App fetchUser={fetchUser} />);
  await screen.findByText("이름1");
  pick(2);
  await screen.findByText("이름2");
  expect(fetchUser).toHaveBeenCalledWith(2);
});

test("응답이 뒤바뀐 순서로 와도 마지막에 고른 사용자를 보여 준다", async () => {
  const first = deferred();
  const second = deferred();
  const fetchUser = fn((id: number) => (id === 1 ? first.promise : second.promise));
  render(<App fetchUser={fetchUser} />);
  pick(2);
  await act(async () => {
    second.resolve({ id: 2, name: "이름2" });
  });
  await act(async () => {
    first.resolve({ id: 1, name: "이름1" });
  });
  expect(name()).toBe("이름2");
});
`,
  solution: effectDepsMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "의존성 누락과 응답 순서 문제, 요구사항에 적힌 두 가지만 빠르게 막아야 할 때.",
      points: [
        "의존성 배열 [] 를 [userId, fetchUser] 로 바꿨다. effect 가 읽는 값이 바뀌면 다시 실행되어야 하는데, [] 라 처음 한 번만 불렀다.",
        "의존성만 고치면 세 번째 요구사항이 깨진다. 사용자 2 를 누른 뒤 사용자 1 응답이 늦게 오면 이미 보여 준 사용자 2 를 덮어쓴다.",
        "그래서 effect 마다 ignore 변수를 두고 cleanup 에서 true 로 바꾼다. userId 가 바뀌면 React 가 이전 effect 의 cleanup 을 먼저 실행하므로, 늦게 온 이전 응답은 setUser 를 부르지 않는다.",
        "fetchUser 도 effect 안에서 쓰는 prop 이라 의존성에 넣는다. 기본값은 모듈 수준 함수라 참조가 바뀌지 않아 effect 가 괜히 다시 돌지 않는다.",
      ],
      code: effectDepsMinimal,
    },
    {
      label: "근본 수정",
      when: "사용자를 바꾼 직후 이전 사용자 이름이 보이면 안 되거나, 요청 실패를 화면에 보여 줘야 할 때.",
      points: [
        "응답을 어느 userId 의 것인지와 함께 저장하고, 지금 고른 userId 와 같을 때만 보여 준다. 사용자 2 를 누른 순간부터 응답이 올 때까지 사용자 1 이름 대신 '불러오는 중...' 이 보인다.",
        "로딩 여부는 state 로 두지 않고 저장된 id 와 userId 를 비교해 계산한다. effect 본문에서 setLoading(true) 를 동기로 부르면 렌더가 한 번 더 일어나고 lint 의 set-state-in-effect 규칙에도 걸린다.",
        "실패도 같은 자리에 user: null 로 기록해 '불러오지 못했다' 를 보여 준다. 최소 수정은 reject 를 처리하지 않아 unhandled rejection 이 나고 화면은 이전 상태에 머문다.",
        "실제 fetch 라면 AbortController 로 요청 자체도 취소한다. 여기서는 fetchUser 가 signal 을 받지 않아 ignore 플래그만 쓴다.",
        "이전 이름이 잠깐 보여도 괜찮고 실패 처리를 다른 곳에서 한다면 최소 수정으로 충분하다.",
      ],
      code: effectDepsRoot,
    },
  ],
  followUps: [
    {
      question: "ignore 플래그 대신 AbortController 를 쓰면 무엇이 다른가요?",
      answer:
        "ignore 는 응답을 받은 뒤 버리기만 하고 요청은 끝까지 간다. AbortController 는 cleanup 에서 abort() 를 불러 fetch 자체를 취소하므로 네트워크와 서버 작업이 준다. 대신 취소된 fetch 는 AbortError 로 reject 되므로 catch 에서 그 에러는 무시해야 한다. 이 문제의 fetchUser 는 signal 을 받지 않아 ignore 를 썼다. 실무에서는 둘을 함께 쓰거나, 경쟁 상태를 대신 처리하는 TanStack Query 같은 라이브러리를 쓴다.",
    },
    {
      question: "부모가 fetchUser={(id) => api.getUser(id)} 처럼 인라인 함수를 넘기면요?",
      answer:
        "부모가 렌더할 때마다 새 함수가 와서 fetchUser 의존성이 바뀌고, effect 가 다시 돌아 같은 사용자를 또 요청한다. 부모에서 useCallback 으로 고정하거나 모듈 수준 함수를 넘긴다. 의존성에서 fetchUser 를 빼는 것은 lint 를 끄는 것이고, 나중에 fetchUser 가 정말 바뀌어도 반영되지 않는다.",
    },
    {
      question: "StrictMode 에서는 요청이 두 번 가나요?",
      answer:
        "개발 모드에서는 마운트 직후 effect 를 실행, cleanup, 다시 실행하므로 fetchUser(1) 이 두 번 호출된다. 첫 번째 effect 의 ignore 는 cleanup 에서 true 가 되어 그 응답은 버려지고 두 번째 응답만 반영된다. 프로덕션에서는 한 번만 실행된다. 같은 요청이 두 번 가는 것 자체가 문제라면 캐시가 있는 데이터 라이브러리를 쓴다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "의존성 누락은 eslint-plugin-react-hooks 의 exhaustive-deps 가 'React Hook useEffect has missing dependencies: fetchUser and userId' 로 알려 준다. 응답 순서 문제는 lint 로 못 잡는다. 네트워크 throttling 은 모든 요청을 똑같이 늦춰서 순서가 잘 안 뒤집히므로, 응답 지연을 요청마다 다르게 주는 목 서버를 쓰거나 이 문제의 테스트처럼 promise 를 직접 만들어 resolve 순서를 바꿔 본다.",
    },
    {
      question: "React 19 의 use 와 Suspense 로 바꾸면 어떤가요?",
      answer:
        "use(promise) 로 렌더 중에 promise 를 읽고, 로딩 화면은 Suspense 가 맡게 할 수 있다. 다만 렌더 중에 promise 를 새로 만들면 렌더마다 다른 promise 가 되어 계속 suspend 되므로, 캐시된 promise 를 넘겨야 한다. 그 캐시는 보통 프레임워크나 데이터 라이브러리가 맡는다. 이 문제처럼 직접 짜는 상황에서는 effect 와 ignore 플래그가 더 단순하다.",
    },
  ],
};

const batchingMinimal = `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  // "count" is fixed for one render, so count + 1 was the same number every time.
  // The updater form applies each change to the latest value.
  function addThree() {
    setCount((value) => value + 1);
    setCount((value) => value + 1);
    setCount((value) => value + 1);
  }

  function addLater() {
    setTimeout(() => {
      setCount((value) => value + 1);
    }, 1000);
  }

  return (
    <div>
      <p data-testid="count">{count}</p>
      <button onClick={addThree}>+3</button>
      <button onClick={addLater}>1초 뒤 +1</button>
    </div>
  );
}
`;

const batchingRoot = `import { useEffect, useRef, useState } from "react";

const DELAY_MS = 1000;

export default function App() {
  const [count, setCount] = useState(0);
  // Timers that have not fired yet, so they can be cancelled if the component goes away.
  const pending = useRef(new Set<number>());

  useEffect(() => {
    // Copied once so the cleanup does not read ref.current later.
    const timers = pending.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  function addThree() {
    // One update that says what it means.
    setCount((value) => value + 3);
  }

  function addLater() {
    const id = window.setTimeout(() => {
      pending.current.delete(id);
      setCount((value) => value + 1);
    }, DELAY_MS);
    pending.current.add(id);
  }

  return (
    <div>
      <p data-testid="count">{count}</p>
      <button onClick={addThree}>+3</button>
      <button onClick={addLater}>1초 뒤 +1</button>
    </div>
  );
}
`;

const batching: Problem = {
  id: "bug-batching",
  title: "+3 버튼이 1만 올린다",
  category: "버그 수정",
  minutes: 8,
  summary: '"+3" 을 눌러도 1만 오르고, "1초 뒤 +1" 을 연달아 두 번 눌러도 1만 오른다. 원인을 찾아 고친다.',
  requirements: [
    '"+3" 을 한 번 누르면 숫자가 3 오른다.',
    '"1초 뒤 +1" 을 누르면 1초 뒤에 1 오른다. 1초 안에 두 번 누르면 모두 2 오른다.',
  ],
  starter: `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  function addThree() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }

  function addLater() {
    setTimeout(() => {
      setCount(count + 1);
    }, 1000);
  }

  return (
    <div>
      <p data-testid="count">{count}</p>
      <button onClick={addThree}>+3</button>
      <button onClick={addLater}>1초 뒤 +1</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const count = () => screen.getByTestId("count").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("+3 을 누르면 3 오른다", () => {
  render(<App />);
  click("+3");
  expect(count()).toBe("3");
});

test("+3 을 두 번 누르면 6 이다", () => {
  render(<App />);
  click("+3");
  click("+3");
  expect(count()).toBe("6");
});

test("1초 뒤 +1 은 1초가 지나야 오른다", () => {
  useFakeTimers();
  render(<App />);
  click("1초 뒤 +1");
  expect(count()).toBe("0");
  act(() => advanceTimers(1000));
  expect(count()).toBe("1");
});

test("1초 뒤 +1 을 연달아 두 번 누르면 2 오른다", () => {
  useFakeTimers();
  render(<App />);
  click("1초 뒤 +1");
  click("1초 뒤 +1");
  act(() => advanceTimers(1000));
  expect(count()).toBe("2");
});

test("기다리는 동안 +3 을 눌러도 값을 잃지 않는다", () => {
  useFakeTimers();
  render(<App />);
  click("1초 뒤 +1");
  click("+3");
  act(() => advanceTimers(1000));
  expect(count()).toBe("4");
});
`,
  solution: batchingMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "원인이 '이전 값으로 다음 값을 만드는데 업데이터를 안 썼다' 하나라서, 그 네 곳만 바꾸면 될 때.",
      points: [
        "count + 1 을 넣던 네 곳을 setCount((value) => value + 1) 로 바꿨다.",
        "count 는 그 렌더에서 고정된 상수다. addThree 의 세 줄은 모두 setCount(0 + 1), 즉 '1로 바꿔라' 를 세 번 요청한 것이라 결과가 1이다.",
        "setTimeout 콜백도 클릭한 렌더의 count 를 기억한다. 1초 안에 두 번 누르면 그 사이 렌더가 없어 두 콜백 모두 0 + 1 을 넣고, 기다리는 동안 +3 을 눌러도 1초 뒤 콜백이 0 + 1 로 덮어쓴다.",
        "업데이터 함수는 큐에 쌓였다가 앞의 결과를 받아 차례로 실행된다. 그래서 0 → 1 → 2 → 3 이 되고, 1초 뒤 콜백도 그 시점의 최신 값에 1을 더한다.",
      ],
      code: batchingMinimal,
    },
    {
      label: "근본 수정",
      when: "지연 실행이 실제 기능이라 화면을 떠나면 대기 중인 작업을 취소해야 하고, 코드 의도를 더 분명히 하고 싶을 때.",
      points: [
        "+3 은 업데이터 한 번에 value + 3 으로 쓴다. 세 번 부를 이유가 없고 의도가 한 줄에 드러난다.",
        "아직 실행되지 않은 setTimeout id 를 ref 의 Set 에 모아 두고, 언마운트 cleanup 에서 모두 취소한다. 실행된 타이머는 스스로 Set 에서 빠진다.",
        "React 18 부터 언마운트된 컴포넌트의 setState 는 경고 없이 무시되므로, 취소하지 않아도 화면 버그는 없다. 콜백이 API 호출이나 토스트처럼 화면 밖 일을 할 때 취소가 의미를 갖는다.",
        "ref 는 이벤트 핸들러와 effect 에서만 읽고 쓴다. 렌더 중에는 건드리지 않는다.",
        "콜백이 setState 만 하고 컴포넌트가 오래 살아 있다면 최소 수정으로 충분하다.",
      ],
      code: batchingRoot,
    },
  ],
  followUps: [
    {
      question: "이건 배칭 때문에 생긴 버그인가요?",
      answer:
        "아니다. 원인은 count 가 그 렌더의 상수라는 점이다. 배칭은 같은 이벤트에서 생긴 setState 를 모아 렌더를 한 번만 하는 것이고, 배칭 없이 setCount 마다 바로 렌더했더라도 이미 실행 중인 addThree 안의 count 변수는 여전히 0이다. 1초 뒤 콜백 문제도 배칭과 무관하게 클로저가 오래된 count 를 들고 있어서 생긴다.",
    },
    {
      question: "flushSync 로 감싸면 되지 않나요?",
      answer:
        "안 된다. flushSync 는 그 안의 업데이트를 즉시 렌더하게 하지만, 이미 실행 중인 함수의 count 변수를 바꾸지는 못한다. 세 번 모두 0 + 1 이라 결과는 같다. flushSync 는 업데이트 직후 바뀐 DOM 을 읽어야 할 때(새 항목으로 스크롤 등) 쓰는 도구다.",
    },
    {
      question: "업데이터 함수를 항상 써야 하나요?",
      answer:
        "다음 값이 이전 값에서 계산되면 업데이터가 안전하다. 같은 이벤트에서 여러 번 바꾸거나, 타이머나 promise 처럼 나중에 실행되는 콜백에서 바꿀 때는 꼭 쓴다. setText(event.target.value) 처럼 이전 값과 무관하게 새 값을 넣을 때는 필요 없다.",
    },
    {
      question: "업데이터 함수가 StrictMode 에서 두 번 호출된다는데 괜찮나요?",
      answer:
        "개발 모드에서 React 는 업데이터를 두 번 호출해 순수한지 확인하고 한 결과만 쓴다. value + 1 은 같은 입력에 같은 결과를 내는 순수 함수라 문제없다. 업데이터 안에서 API 를 부르거나 ref 값을 올리면 그 일이 두 번 일어나므로, 그런 일은 업데이터 밖에서 한다.",
    },
    {
      question: "이 버그는 어떻게 찾나요?",
      answer:
        "핸들러에서 setCount 바로 다음 줄에 console.log(count) 를 찍으면 바뀌기 전 값이 나온다. setState 는 변수를 바꾸는 것이 아니라 다음 렌더를 요청한다는 것을 확인하는 가장 빠른 방법이다. 코드 리뷰에서는 이전 state 로 다음 state 를 만드는데 업데이터를 안 쓴 곳, 특히 setTimeout 이나 then 안의 setX(x + ...) 를 찾는다.",
    },
  ],
};

const andZeroMinimal = `type Props = { messages?: string[] };

export default function App({ messages = [] }: Props) {
  return (
    <div>
      {/* "0 && ..." evaluates to 0, and React renders the number 0. Compare to get a boolean. */}
      {messages.length > 0 && <p data-testid="badge">새 메시지 {messages.length}개</p>}
      {messages.length === 0 && <p>메시지 없음</p>}
      <ul>
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const andZeroRoot = `type Props = { messages?: string[] };

export default function App({ messages = [] }: Props) {
  // Empty and non-empty are two exclusive screens, so one branch instead of two && conditions.
  if (messages.length === 0) {
    return (
      <div>
        <p>메시지 없음</p>
      </div>
    );
  }

  return (
    <div>
      <p data-testid="badge">새 메시지 {messages.length}개</p>
      <ul>
        {/* The same text can arrive twice, so it is not a safe key. These rows hold no state,
            so the index is fine here; use a message id when the data has one. */}
        {messages.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const andZero: Problem = {
  id: "bug-and-zero",
  title: "빈 목록에 나타나는 숫자 0",
  category: "버그 수정",
  minutes: 5,
  summary: "메시지가 없을 때 화면에 뜬금없이 0 이 찍힌다. 원인을 찾아 고친다.",
  requirements: [
    "메시지가 없을 때는 0 이 보이지 않는다.",
    '메시지가 없으면 "메시지 없음" 을, 있으면 "새 메시지 N개" 와 목록을 보여 준다.',
  ],
  starter: `type Props = { messages?: string[] };

export default function App({ messages = [] }: Props) {
  return (
    <div>
      {messages.length && <p data-testid="badge">새 메시지 {messages.length}개</p>}
      {messages.length === 0 && <p>메시지 없음</p>}
      <ul>
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

test("메시지가 없으면 0 이 보이지 않는다", () => {
  const { container } = render(<App messages={[]} />);
  expect((container.textContent || "").includes("0")).toBe(false);
});

test("메시지가 없으면 메시지 없음을 보여 준다", () => {
  render(<App messages={[]} />);
  expect(screen.getByText("메시지 없음")).toBeTruthy();
  expect(screen.queryByTestId("badge")).toBeNull();
});

test("메시지가 있으면 개수와 목록을 보여 준다", () => {
  render(<App messages={["안녕", "점심 먹자"]} />);
  expect(screen.getByTestId("badge").textContent).toBe("새 메시지 2개");
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByText("메시지 없음")).toBeNull();
});
`,
  solution: andZeroMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "0 이 찍히는 한 곳만 고치면 되는 지금 상황에서, 가장 먼저 내놓을 답.",
      points: [
        "messages.length && 를 messages.length > 0 && 로 바꿨다.",
        "&& 는 왼쪽이 falsy 면 오른쪽을 보지 않고 왼쪽 값을 그대로 돌려준다. 빈 배열이면 식의 값은 false 가 아니라 숫자 0 이다.",
        "React 는 false, true, null, undefined 는 그리지 않지만 숫자는 0 이어도 텍스트로 그린다. 그래서 0 이 찍혔다.",
        "비교 연산의 결과는 항상 boolean 이라 안전하다. !!messages.length 나 Boolean(messages.length) 도 같은 효과다.",
      ],
      code: andZeroMinimal,
    },
    {
      label: "근본 수정",
      when: "'없음' 과 '있음' 화면이 서로 배타적이고, 같은 문장의 메시지가 두 번 올 수 있을 때.",
      points: [
        "두 상태는 동시에 참일 수 없으니 && 조건 두 개 대신 early return 한 번으로 나눈다. 조건을 따로 쓰면 한쪽만 고쳤을 때 둘 다 보이거나 둘 다 안 보이는 화면이 생긴다.",
        "메시지가 없을 때 빈 <ul> 을 그리지 않는다. 빈 목록 요소가 화면과 접근성 트리에 남지 않는다.",
        "메시지 문자열을 key 로 쓰면 같은 메시지가 두 번 올 때 key 가 겹쳐 React 가 경고한다. 읽기 전용 텍스트라 줄마다 state 가 없으므로 index 를 key 로 써도 화면이 틀리지 않는다. 서버가 id 를 주면 id 를 쓴다.",
        "조건 하나만 틀린 지금 문제에서 시간이 없다면 최소 수정으로 충분하다.",
      ],
      code: andZeroRoot,
    },
  ],
  followUps: [
    {
      question: "!!messages.length 나 Boolean() 을 써도 되나요?",
      answer:
        "결과가 boolean 이라 모두 동작한다. > 0 은 '하나 이상' 이라는 의도가 읽혀서 더 선호한다. 핵심은 && 왼쪽에 숫자가 올 수 있는 값을 두지 않는 것이다.",
    },
    {
      question: "0 말고도 이렇게 새어 나오는 값이 있나요?",
      answer:
        "NaN 도 숫자라 'NaN' 이 그대로 찍힌다. 빈 문자열 '' 도 falsy 라 그대로 반환되지만 보이는 글자가 없어 티가 안 날 뿐이다. 반대로 false, null, undefined 는 아무것도 그리지 않는다. 그래서 && 왼쪽에는 boolean 이 확실한 식만 둔다.",
    },
    {
      question: "React Native 에서도 같은 일이 생기나요?",
      answer:
        "더 심하다. React Native 에서는 문자열이나 숫자가 <Text> 밖에 놓이면 'Text strings must be rendered within a <Text> component' 에러가 난다. 웹에서는 0 이 보이는 정도지만 RN 에서는 화면이 깨진다.",
    },
    {
      question: "이런 실수를 미리 막을 수 있나요?",
      answer:
        "eslint-plugin-react 의 jsx-no-leaked-render 규칙이 && 왼쪽에 숫자일 수 있는 값이 오면 경고한다. TypeScript 만으로는 못 막는다. number && JSX 도 타입상 유효한 ReactNode 이기 때문이다. 팀 규칙으로 && 왼쪽에는 boolean 만 두거나 삼항 연산자를 쓰게 하기도 한다.",
    },
    {
      question: "이 문제에서는 index key 가 괜찮다면서, 삭제 버그 문제에서는 왜 틀렸나요?",
      answer:
        "index key 가 틀리는 조건은 '중간 삽입·삭제나 순서 변경' 과 '줄마다 DOM 상태나 컴포넌트 state' 가 함께 있을 때다. 여기의 li 는 props 로 받은 글자만 보여 주므로 DOM 을 재사용해도 글자가 새 값으로 바뀔 뿐 틀린 값이 남지 않는다. 앞쪽에 메시지가 추가되면 모든 줄의 글자를 다시 쓰는 비용은 생기므로, id 가 있으면 id 가 낫다.",
    },
  ],
};

const memoDepsMinimal = `import { useMemo, useState } from "react";

const ITEMS = [
  { name: "키보드", stock: 3 },
  { name: "마우스", stock: 0 },
  { name: "모니터", stock: 5 },
  { name: "마우스패드", stock: 2 },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);

  // "query" is read inside the callback, so it has to be a dependency.
  // Without it the memoized list was only recomputed when the checkbox changed.
  const visible = useMemo(
    () =>
      ITEMS.filter((item) => item.name.includes(query) && (!onlyInStock || item.stock > 0)),
    [query, onlyInStock]
  );

  return (
    <div>
      <input placeholder="상품 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(event) => setOnlyInStock(event.target.checked)}
        />
        재고 있는 것만
      </label>
      <ul>
        {visible.map((item) => (
          <li key={item.name}>{item.name}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const memoDepsRoot = `import { useState } from "react";

const ITEMS = [
  { name: "키보드", stock: 3 },
  { name: "마우스", stock: 0 },
  { name: "모니터", stock: 5 },
  { name: "마우스패드", stock: 2 },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);

  // Filtering four items is cheap, so it is computed on every render.
  // No memo means no dependency list to get wrong.
  const visible = ITEMS.filter(
    (item) => item.name.includes(query) && (!onlyInStock || item.stock > 0)
  );

  return (
    <div>
      <input
        placeholder="상품 검색"
        aria-label="상품 검색"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(event) => setOnlyInStock(event.target.checked)}
        />
        재고 있는 것만
      </label>
      <ul>
        {visible.map((item) => (
          <li key={item.name}>{item.name}</li>
        ))}
      </ul>
    </div>
  );
}
`;

const memoDeps: Problem = {
  id: "bug-memo-deps",
  title: "검색어를 써도 걸러지지 않는 목록",
  category: "버그 수정",
  minutes: 8,
  summary: "검색어를 써도 목록이 그대로다가, 체크박스를 건드려야 뒤늦게 반영된다. 원인을 찾아 고친다.",
  requirements: [
    "검색어를 쓰는 즉시 이름에 검색어가 들어간 상품만 보인다.",
    '"재고 있는 것만" 을 체크하면 재고가 1개 이상인 상품만 보인다.',
    "두 조건은 함께 적용된다.",
  ],
  starter: `import { useMemo, useState } from "react";

const ITEMS = [
  { name: "키보드", stock: 3 },
  { name: "마우스", stock: 0 },
  { name: "모니터", stock: 5 },
  { name: "마우스패드", stock: 2 },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);

  const visible = useMemo(
    () =>
      ITEMS.filter((item) => item.name.includes(query) && (!onlyInStock || item.stock > 0)),
    [onlyInStock]
  );

  return (
    <div>
      <input placeholder="상품 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(event) => setOnlyInStock(event.target.checked)}
        />
        재고 있는 것만
      </label>
      <ul>
        {visible.map((item) => (
          <li key={item.name}>{item.name}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const type = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("상품 검색"), { target: { value } });
const toggleStock = () => fireEvent.click(screen.getByRole("checkbox"));

test("처음에는 전부 보인다", () => {
  render(<App />);
  expect(names()).toEqual(["키보드", "마우스", "모니터", "마우스패드"]);
});

test("검색어를 쓰면 즉시 걸러진다", () => {
  render(<App />);
  type("마우스");
  expect(names()).toEqual(["마우스", "마우스패드"]);
});

test("재고 있는 것만 볼 수 있다", () => {
  render(<App />);
  toggleStock();
  expect(names()).toEqual(["키보드", "모니터", "마우스패드"]);
});

test("두 조건이 함께 적용된다", () => {
  render(<App />);
  toggleStock();
  type("마우스");
  expect(names()).toEqual(["마우스패드"]);
});

test("검색어를 지우면 다시 전부 보인다", () => {
  render(<App />);
  type("키");
  expect(names()).toEqual(["키보드"]);
  type("");
  expect(names()).toHaveLength(4);
});
`,
  solution: memoDepsMinimal,
  answers: [
    {
      label: "최소 수정",
      when: "useMemo 를 남겨 둘 이유가 있는 코드에서, 빠진 의존성만 채우면 될 때.",
      points: [
        "의존성 배열 [onlyInStock] 에 query 를 더해 [query, onlyInStock] 로 바꿨다.",
        "useMemo 는 의존성이 이전 렌더와 모두 Object.is 로 같으면 콜백을 다시 실행하지 않고 저장해 둔 결과를 돌려준다. query 가 빠져 있어서 검색어가 바뀌어도 이전 결과가 그대로 나왔다.",
        "체크박스를 누르면 onlyInStock 이 바뀌어 다시 계산되고, 그때는 그 렌더에서 새로 만든 콜백이 최신 query 를 읽는다. 그래서 '뒤늦게 반영' 되는 것처럼 보였다.",
        "콜백 안에서 읽는 컴포넌트 값은 모두 의존성에 넣는다. 모듈 상수 ITEMS 는 바뀌지 않으므로 넣지 않는다.",
      ],
      code: memoDepsMinimal,
    },
    {
      label: "근본 수정",
      when: "목록이 작아 계산이 싸고, 결과를 memo 된 자식이나 다른 훅의 의존성으로 넘기지 않을 때.",
      points: [
        "useMemo 를 지우고 렌더 중에 바로 거른다. 의존성 배열이 없으니 빠뜨릴 것도 없다.",
        "상품 4개를 거르는 계산은 매 렌더 다시 해도 부담이 없다. useMemo 도 의존성 비교와 결과 저장 비용이 있어서 싼 계산에는 얻는 것이 없다.",
        "useMemo 가 필요한 때는 계산이 느리다고 측정됐을 때(React 문서는 1ms 이상을 기준으로 든다), 또는 결과의 참조를 React.memo 자식이나 effect 의존성을 위해 유지해야 할 때다.",
        "검색 입력에 aria-label 을 준다. placeholder 는 라벨을 대신하지 못한다.",
        "React Compiler 를 쓰는 프로젝트라면 컴파일러가 알아서 메모이제이션하므로 손으로 쓰는 useMemo 를 더 줄일 수 있다.",
      ],
      code: memoDepsRoot,
    },
  ],
  followUps: [
    {
      question: "이 버그를 lint 로 막을 수 있었나요?",
      answer:
        "eslint-plugin-react-hooks 의 exhaustive-deps 는 useMemo 와 useCallback 에도 적용되어 'React Hook useMemo has a missing dependency: query' 를 알려 준다. 이 경고를 끄지 않는 것이 가장 싼 예방이다. eslint-disable 로 의존성을 빼야 할 것 같다면 대개 구조를 바꾸라는 신호다.",
    },
    {
      question: "useMemo 를 지우면 성능이 나빠지지 않나요?",
      answer:
        "이 크기에서는 차이를 잴 수 없다. 의심되면 console.time 이나 React DevTools Profiler 로 먼저 재고, 계산이 실제로 무거울 때만 memo 한다. 그리고 useMemo 는 성능 최적화일 뿐이라 지워도 결과가 같아야 한다. 이번 버그는 useMemo 가 결과의 정확성까지 바꿔 버린 사례다.",
    },
    {
      question: "상품이 1만 개라서 타이핑이 버벅이면 어떻게 하나요?",
      answer:
        "먼저 Profiler 로 거르는 계산과 목록 렌더 중 어디가 느린지 본다. 거르기가 느리면 [query, onlyInStock] 의존성으로 useMemo 를 쓴다. 목록 렌더가 느리면 useDeferredValue(query) 로 입력창은 바로 반응하고 목록은 뒤따라 갱신되게 하거나, 화면에 보이는 줄만 그리는 가상화를 쓴다.",
    },
    {
      question: "의존성에 객체나 배열, 함수를 넣으면 어떻게 되나요?",
      answer:
        "의존성 비교는 Object.is 라서 렌더마다 새로 만드는 객체, 배열, 함수는 매번 다른 값이 된다. 그러면 useMemo 가 매 렌더 다시 계산해 쓸모가 없어진다. 원시값으로 풀어서 넣거나, 그 값을 모듈 상수나 다른 useMemo, useCallback 으로 고정한다.",
    },
  ],
};

export const bugfixProblems: Problem[] = [
  staleInterval,
  indexKey,
  mutation,
  listenerCleanup,
  effectDeps,
  batching,
  andZero,
  memoDeps,
];
