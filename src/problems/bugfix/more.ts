import type { Problem } from "../types";

// More bug-fix problems: the starter runs but misbehaves. The task is to find and fix the cause.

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `import { useEffect, useState } from "react";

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

  // "query" was a new object on every render, so the dependency always changed:
  // fetch -> setItems -> render -> new query -> fetch again. Depend on the primitive instead.
  useEffect(() => {
    // A slow answer for an old page must not overwrite the current one.
    let ignore = false;
    fetchItems({ page, size: 3 }).then((next) => {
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
      <button onClick={() => setPage(page + 1)}>다음 페이지</button>
    </div>
  );
}
`,
};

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
  solution: `import { useEffect, useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  // The timeout callback closed over "text" from the render where the button was clicked.
  // A ref is one shared box, so reading it later gives the newest value.
  // It is written in the event handler, not during render: render must stay pure.
  const latestText = useRef(text);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function change(value: string) {
    latestText.current = value;
    setText(value);
  }

  function sendLater() {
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
`,
};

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `import { useState } from "react";

type Form = { name: string; address: Record<string, string> };

export default function App() {
  const [form, setForm] = useState<Form>({ name: "", address: { city: "", zip: "" } });

  // Spreading "form" copies only the top level. The nested address object was replaced
  // by one with a single field, so it must be spread as well.
  function setAddress(field: string, value: string) {
    setForm({ ...form, address: { ...form.address, [field]: value } });
  }

  return (
    <div>
      <input aria-label="이름" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      <input aria-label="도시" value={form.address.city} onChange={(event) => setAddress("city", event.target.value)} />
      <input aria-label="우편번호" value={form.address.zip} onChange={(event) => setAddress("zip", event.target.value)} />
      <p data-testid="preview">
        {form.name} / {form.address.city} / {form.address.zip}
      </p>
    </div>
  );
}
`,
};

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
  solution: `import { useState } from "react";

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
`,
};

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
  solution: `import { useState, type FormEvent } from "react";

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
`,
};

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
  solution: `import { useState, type ChangeEvent } from "react";

export default function App() {
  const [form, setForm] = useState({ email: "", subscribe: false });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    // A checkbox's value is always the string "on" (truthy). Its state lives in .checked.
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
`,
};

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
  solution: `import { useState } from "react";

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
`,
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
