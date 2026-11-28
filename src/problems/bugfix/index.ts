import type { Problem } from "../types";

// Bug-fix problems: the starter runs but misbehaves. The task is to find and fix the cause.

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
  solution: `import { useEffect, useState } from "react";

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
`,
};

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `import { useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => [
    { id: 1, text: "청소", done: false },
    { id: 2, text: "빨래", done: false },
    { id: 3, text: "설거지", done: false },
  ]);

  // Changing the existing array and passing the same array back tells React nothing changed.
  // Both handlers now build a new array.
  function toggle(id: number) {
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function sortByName() {
    setTodos((list) => [...list].sort((a, b) => a.text.localeCompare(b.text, "ko")));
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
};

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
  solution: `import { useEffect, useState } from "react";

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
`,
};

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
  solution: `import { useEffect, useState } from "react";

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
`,
};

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `type Props = { messages?: string[] };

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
`,
};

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
  solution: `import { useMemo, useState } from "react";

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
`,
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
