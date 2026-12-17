import type { Problem } from "../types";

const quick = `import { useRef, useState } from "react";

const COLUMNS = ["할 일", "진행 중", "완료"];

type Card = { id: number; title: string; column: number };

export default function App() {
  const [cards, setCards] = useState<Card[]>([
    { id: 1, title: "기획", column: 0 },
    { id: 2, title: "디자인", column: 0 },
    { id: 3, title: "개발", column: 1 },
  ]);
  const [title, setTitle] = useState("");
  const nextId = useRef(4);

  // 옮긴 카드를 배열 끝으로 보내면, 열마다 filter 한 결과에서도 그 카드가 맨 끝에 온다.
  function move(id: number, delta: number) {
    setCards((prev) => {
      const target = prev.find((c) => c.id === id);
      if (!target) return prev;
      return [...prev.filter((c) => c.id !== id), { ...target, column: target.column + delta }];
    });
  }

  function add() {
    const trimmed = title.trim();
    if (!trimmed) return;
    // id 는 업데이트 함수 밖에서 정한다. 업데이트 함수는 StrictMode 에서 두 번 호출될 수 있다.
    const id = nextId.current++;
    setCards((prev) => [...prev, { id, title: trimmed, column: 0 }]);
    setTitle("");
  }

  return (
    <div>
      <input aria-label="새 카드" value={title} onChange={(event) => setTitle(event.target.value)} />
      <button onClick={add}>추가</button>
      <div style={{ display: "flex", gap: 16 }}>
        {COLUMNS.map((column, index) => (
          <section key={column} aria-label={column}>
            <h2>{column}</h2>
            <ul>
              {cards
                .filter((card) => card.column === index)
                .map((card) => (
                  <li key={card.id}>
                    <span>{card.title}</span>
                    {index > 0 && <button onClick={() => move(card.id, -1)}>이전</button>}
                    {index < COLUMNS.length - 1 && <button onClick={() => move(card.id, 1)}>다음</button>}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
`;

const practical = `import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

const COLUMNS = ["할 일", "진행 중", "완료"];

type Card = { id: number; title: string; column: number };

export default function App() {
  const [cards, setCards] = useState<Card[]>([
    { id: 1, title: "기획", column: 0 },
    { id: 2, title: "디자인", column: 0 },
    { id: 3, title: "개발", column: 1 },
  ]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const nextId = useRef(4);
  const items = useRef(new Map<number, HTMLLIElement>());
  const base = useId();

  function move(card: Card, delta: number) {
    const column = card.column + delta;
    // 카드가 다른 <ul> 로 가면 li 가 새로 만들어져서, 방금 누른 버튼이 사라지고 포커스가 body 로 빠진다.
    // flushSync 로 DOM 을 먼저 바꾼 뒤 옮겨진 카드의 버튼에 포커스를 둔다.
    flushSync(() => {
      setCards((prev) => [...prev.filter((c) => c.id !== card.id), { ...card, column }]);
      setMessage(card.title + " 카드를 " + COLUMNS[column] + " 열로 옮겼습니다");
    });
    const buttons = items.current.get(card.id)?.querySelectorAll("button");
    if (!buttons || buttons.length === 0) return;
    // 같은 방향 버튼을 우선한다. 끝 열에 닿아 그 버튼이 없으면 남은 버튼으로 간다.
    buttons[delta > 0 ? buttons.length - 1 : 0].focus();
  }

  function add(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const id = nextId.current++;
    setCards((prev) => [...prev, { id, title: trimmed, column: 0 }]);
    setTitle("");
  }

  return (
    <div>
      {/* form 이라서 Enter 로도 추가된다. */}
      <form onSubmit={add}>
        <input aria-label="새 카드" value={title} onChange={(event) => setTitle(event.target.value)} />
        <button type="submit">추가</button>
      </form>
      <div style={{ display: "flex", gap: 16 }}>
        {COLUMNS.map((column, index) => (
          <section key={column} aria-label={column}>
            <h2>{column}</h2>
            <ul>
              {cards
                .filter((card) => card.column === index)
                .map((card) => (
                  <li
                    key={card.id}
                    ref={(el) => {
                      if (!el) return;
                      items.current.set(card.id, el);
                      return () => {
                        items.current.delete(card.id);
                      };
                    }}
                  >
                    <span id={base + "-" + card.id}>{card.title}</span>
                    {/* 버튼 이름은 "이전"/"다음" 그대로 두고, 어느 카드의 버튼인지는 설명으로 붙인다. */}
                    {index > 0 && (
                      <button type="button" aria-describedby={base + "-" + card.id} onClick={() => move(card, -1)}>
                        이전
                      </button>
                    )}
                    {index < COLUMNS.length - 1 && (
                      <button type="button" aria-describedby={base + "-" + card.id} onClick={() => move(card, 1)}>
                        다음
                      </button>
                    )}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      {/* 보이지 않는 곳에서 카드가 옮겨진 것을 스크린리더에 알린다. */}
      <p role="status">{message}</p>
    </div>
  );
}
`;

const scalable = `import { useReducer, useRef, useState } from "react";
import { flushSync } from "react-dom";

const COLUMNS = ["할 일", "진행 중", "완료"];

type Card = { id: number; title: string };
// 카드 내용과 순서를 나눈다. 열마다 id 배열이 있어서 "몇 번째 열의 몇 번째" 가 그대로 데이터다.
type Board = { cards: Record<number, Card>; columns: number[][]; nextId: number };
type Action = { type: "add"; title: string } | { type: "move"; id: number; to: number; index?: number };

const INITIAL: Board = {
  cards: { 1: { id: 1, title: "기획" }, 2: { id: 2, title: "디자인" }, 3: { id: 3, title: "개발" } },
  columns: [[1, 2], [3], []],
  nextId: 4,
};

function reducer(board: Board, action: Action): Board {
  switch (action.type) {
    case "add": {
      const id = board.nextId;
      return {
        cards: { ...board.cards, [id]: { id, title: action.title } },
        columns: board.columns.map((ids, i) => (i === 0 ? [...ids, id] : ids)),
        nextId: id + 1,
      };
    }
    case "move": {
      const without = board.columns.map((ids) => ids.filter((id) => id !== action.id));
      const target = without[action.to];
      // index 를 넘기면 같은 열 안에서 순서를 바꾸거나, 드래그로 놓은 위치에 넣을 수 있다.
      const index = action.index ?? target.length;
      const next = [...target.slice(0, index), action.id, ...target.slice(index)];
      return { ...board, columns: without.map((ids, i) => (i === action.to ? next : ids)) };
    }
  }
}

export default function App() {
  const [board, dispatch] = useReducer(reducer, INITIAL);
  const [title, setTitle] = useState("");
  const items = useRef(new Map<number, HTMLLIElement>());

  function move(id: number, from: number, delta: number) {
    // 옮긴 뒤 포커스를 이어 주는 방식은 실무 품질 답안과 같다.
    flushSync(() => dispatch({ type: "move", id, to: from + delta }));
    const buttons = items.current.get(id)?.querySelectorAll("button");
    if (buttons && buttons.length > 0) buttons[delta > 0 ? buttons.length - 1 : 0].focus();
  }

  function add(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    dispatch({ type: "add", title: trimmed });
    setTitle("");
  }

  return (
    <div>
      <form onSubmit={add}>
        <input aria-label="새 카드" value={title} onChange={(event) => setTitle(event.target.value)} />
        <button type="submit">추가</button>
      </form>
      <div style={{ display: "flex", gap: 16 }}>
        {COLUMNS.map((column, index) => (
          <section key={column} aria-label={column}>
            <h2>{column}</h2>
            <ul>
              {board.columns[index].map((id) => (
                <li
                  key={id}
                  ref={(el) => {
                    if (!el) return;
                    items.current.set(id, el);
                    return () => {
                      items.current.delete(id);
                    };
                  }}
                >
                  <span>{board.cards[id].title}</span>
                  {index > 0 && (
                    <button type="button" onClick={() => move(id, index, -1)}>
                      이전
                    </button>
                  )}
                  {index < COLUMNS.length - 1 && (
                    <button type="button" onClick={() => move(id, index, 1)}>
                      다음
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
`;

export const kanban: Problem = {
  id: "kanban",
  title: "칸반 보드",
  category: "상태와 리스트",
  minutes: 20,
  summary: "카드를 추가하고 버튼으로 이전/다음 열로 옮기는 칸반 보드를 만든다.",
  requirements: [
    '열 세 개는 aria-label 이 "할 일", "진행 중", "완료" 인 <section> 이고, 카드는 그 안의 <li> 다.',
    "처음 카드: 할 일에 \"기획\", \"디자인\", 진행 중에 \"개발\", 완료는 비어 있다.",
    '각 카드 <li> 안에 카드 제목(<span>)과 "이전", "다음" 버튼이 있다. 첫 열 카드에는 "이전" 버튼이, 마지막 열 카드에는 "다음" 버튼이 없다.',
    "버튼을 누르면 카드가 옆 열의 맨 끝으로 옮겨진다.",
    'aria-label="새 카드" input 에 제목을 쓰고 "추가" 버튼을 누르면 할 일 열 끝에 추가되고 input 이 비워진다. 공백뿐인 제목은 추가하지 않는다.',
  ],
  starter: `const COLUMNS = ["할 일", "진행 중", "완료"];

export default function App() {
  return (
    <div>
      <input aria-label="새 카드" />
      <button>추가</button>
      <div style={{ display: "flex", gap: 16 }}>
        {COLUMNS.map((column) => (
          <section key={column} aria-label={column}>
            <h2>{column}</h2>
            <ul></ul>
          </section>
        ))}
      </div>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const column = (name: string) => within(screen.getByRole("region", { name }));
const cards = (name: string) =>
  column(name).queryAllByRole("listitem").map((li) => li.querySelector("span")!.textContent);
const card = (title: string) => within(screen.getByText(title).closest("li")!);
const board = () => [cards("할 일"), cards("진행 중"), cards("완료")];

test("처음 카드가 열마다 놓여 있다", () => {
  render(<App />);
  expect(board()).toEqual([["기획", "디자인"], ["개발"], []]);
});

test("다음을 누르면 오른쪽 열 끝으로 옮겨진다", () => {
  render(<App />);
  fireEvent.click(card("기획").getByRole("button", { name: "다음" }));
  expect(board()).toEqual([["디자인"], ["개발", "기획"], []]);
  fireEvent.click(card("개발").getByRole("button", { name: "다음" }));
  expect(board()).toEqual([["디자인"], ["기획"], ["개발"]]);
});

test("이전을 누르면 왼쪽 열 끝으로 옮겨진다", () => {
  render(<App />);
  fireEvent.click(card("개발").getByRole("button", { name: "이전" }));
  expect(board()).toEqual([["기획", "디자인", "개발"], [], []]);
});

test("첫 열에는 이전, 마지막 열에는 다음 버튼이 없다", () => {
  render(<App />);
  expect(card("기획").queryByRole("button", { name: "이전" })).toBeNull();
  fireEvent.click(card("개발").getByRole("button", { name: "다음" }));
  expect(card("개발").queryByRole("button", { name: "다음" })).toBeNull();
  expect(card("개발").getByRole("button", { name: "이전" })).toBeTruthy();
});

test("새 카드를 할 일 끝에 추가하고, 빈 제목은 무시한다", () => {
  render(<App />);
  const input = screen.getByLabelText("새 카드") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "  테스트  " } });
  fireEvent.click(screen.getByRole("button", { name: "추가" }));
  expect(cards("할 일")).toEqual(["기획", "디자인", "테스트"]);
  expect(input.value).toBe("");
  fireEvent.change(input, { target: { value: "   " } });
  fireEvent.click(screen.getByRole("button", { name: "추가" }));
  expect(cards("할 일")).toHaveLength(3);
});

test("추가한 카드도 옮길 수 있다", () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText("새 카드"), { target: { value: "배포" } });
  fireEvent.click(screen.getByRole("button", { name: "추가" }));
  fireEvent.click(card("배포").getByRole("button", { name: "다음" }));
  fireEvent.click(card("배포").getByRole("button", { name: "다음" }));
  expect(board()).toEqual([["기획", "디자인"], ["개발"], ["배포"]]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 추가와 이동을 모두 통과시켜야 할 때. 키보드 포커스와 드래그는 말로 덧붙인다.",
      points: [
        "카드는 배열 하나에 두고 각 카드가 자기 열 번호를 갖는다. 옮길 때 배열 끝으로 보내면 '옆 열의 맨 끝' 순서가 저절로 맞는다.",
        "모든 변경은 함수형 업데이트로 한다. 클릭 시점의 cards 가 아니라 최신 목록을 기준으로 계산한다.",
        "id 는 useRef 카운터로 만들고 key 로 쓴다. 제목이 같은 카드가 생겨도 서로 섞이지 않는다.",
        "빠진 것: 이동 뒤 포커스. 카드가 다른 열로 가면 누른 버튼이 사라져 포커스가 body 로 빠진다. 면접에서는 '옮긴 카드의 버튼으로 포커스를 이어 주는 게 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 키보드 사용자나 스크린리더를 물을 때.",
      points: [
        "카드를 옮기면 flushSync 로 DOM 을 먼저 바꾸고, 옮겨진 카드의 같은 방향 버튼에 포커스를 둔다. 키보드로 '다음'을 연달아 눌러 끝 열까지 보낼 수 있다.",
        "li 는 ref 콜백으로 Map 에 등록하고, React 19 의 ref 정리 함수로 지운다. 사라진 카드의 DOM 이 Map 에 남지 않는다.",
        "버튼 이름은 '이전', '다음' 그대로 두고 aria-describedby 로 카드 제목을 붙인다. aria-label 로 바꾸면 접근 가능한 이름이 바뀌어 이름으로 버튼을 찾는 코드와 요구사항이 깨진다.",
        "role=\"status\" 문구로 '기획 카드를 진행 중 열로 옮겼습니다'를 알린다. 옮겨진 위치는 화면을 보지 않으면 알 수 없다.",
        "입력은 form 으로 감싸 Enter 로도 추가된다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "같은 열 안에서 순서를 바꾸거나, 드래그로 원하는 위치에 놓거나, 서버에 순서를 저장해야 할 때.",
      points: [
        "카드 내용(cards)과 열별 순서(columns 의 id 배열)를 나눈다. 순서가 데이터에 그대로 있어서 '진행 중 열의 2번째'에 넣는 일이 index 하나로 끝난다.",
        "변경은 reducer 한 곳에서 한다. move 액션에 index 를 넘기면 버튼 이동, 위아래 재정렬, 드롭이 같은 코드를 탄다.",
        "드래그는 dnd-kit 같은 라이브러리가 낫다. 마우스, 터치, 키보드 입력과 스크린리더 안내를 함께 처리해 준다. 버튼 이동은 키보드 대안으로 남긴다.",
        "지금 과한 이유: 요구사항은 '옆 열 맨 끝으로'뿐이라 배열 하나와 column 필드면 충분하고, 정규화하면 읽을 코드가 두 배가 된다.",
        "+ 로 바뀌는 조건: 열 안 재정렬, 드롭 위치 지정, 서버에 position 을 저장하는 요구가 하나라도 나올 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "카드를 옮긴 뒤 포커스가 왜 사라지고, 어떻게 되살리나요?",
      answer:
        "카드가 다른 열의 <ul> 로 가면 부모가 달라져서 React 는 key 가 같아도 li 를 재사용하지 않고 지운 뒤 새로 만든다. 방금 누른 버튼도 함께 지워져서 포커스가 body 로 떨어지고, 키보드 사용자는 페이지 처음부터 다시 Tab 을 눌러야 한다. 실무 품질 답안은 flushSync 로 상태 변경을 바로 DOM 에 반영한 뒤, ref Map 에서 옮겨진 li 를 찾아 같은 방향 버튼에 focus() 를 호출한다.",
    },
    {
      question: "flushSync 대신 useEffect 로 포커스를 옮기면 안 되나요?",
      answer:
        "된다. 포커스할 카드 id 를 ref 에 담아 두고, cards 가 바뀐 뒤 실행되는 이펙트에서 focus() 를 부르면 된다. 다만 '클릭 → 이동 → 포커스'가 핸들러와 이펙트 두 곳에 나뉘고, 다른 이유로 cards 가 바뀔 때도 이펙트가 돈다. flushSync 는 그 자리에서 동기 렌더를 강제하므로 비용이 있지만, 클릭 한 번에 한 번이면 문제되지 않는다. 자주 호출되는 경로에서는 쓰지 않는다.",
    },
    {
      question: "열마다 배열을 두지 않고 카드에 column 필드를 둔 이유는?",
      answer:
        "요구사항이 '옆 열의 맨 끝으로'뿐이라서다. 배열 하나에서 옮긴 카드를 끝으로 보내면 열별 filter 결과에서도 끝에 오므로 순서를 따로 관리할 필요가 없다. 같은 열 안에서 순서를 바꾸거나 원하는 위치에 끼워 넣어야 하면 이 방식은 순서를 표현하기 어려워진다. 그때 확장 대비 답안처럼 열마다 id 배열을 둔다.",
    },
    {
      question: "드래그 앤 드롭을 HTML5 Drag and Drop API 로 직접 만들지 않는 이유는?",
      answer:
        "HTML5 DnD 는 키보드로 쓸 수 없고, 모바일 터치 지원이 브라우저마다 고르지 않으며, 드래그 중 미리보기 모양도 마음대로 바꾸기 어렵다. dnd-kit 같은 라이브러리는 포인터, 터치, 키보드 센서와 스크린리더 안내를 함께 준다. 어느 쪽이든 버튼 이동은 남겨 둔다. 드래그를 못 하는 사용자의 대안이고, WCAG 2.2 의 드래그 대체 수단 기준(2.5.7)도 그것을 요구한다.",
    },
    {
      question: "이동을 서버에 저장한다면 어떻게 하나요?",
      answer:
        "화면은 먼저 바꾸고(낙관적 업데이트) 요청을 보내며, 실패하면 이전 상태로 되돌리고 알린다. 서버에는 카드 id, 열, 위치를 보낸다. 위치를 0, 1, 2 같은 정수로 두면 중간에 끼울 때 뒤 카드들을 모두 고쳐야 하므로, 두 값 사이의 값을 쓰는 fractional index 를 쓰면 바뀐 카드 하나만 저장하면 된다. 여러 사람이 같은 보드를 보면 웹소켓 등으로 다른 사람의 이동을 받아 반영한다.",
    },
  ],
};
