import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

const COLUMNS = ["할 일", "진행 중", "완료"];

type Card = { id: number; title: string; column: number };

export default function App() {
  const [cards, setCards] = useState<Card[]>([
    { id: 1, title: "기획", column: 0 },
    { id: 2, title: "디자인", column: 0 },
    { id: 3, title: "개발", column: 1 },
  ]);
  const [title, setTitle] = useState("");
  const [nextId, setNextId] = useState(4);

  // 옮긴 카드를 배열 끝으로 보내 "옆 열의 맨 끝" 순서를 만든다.
  function move(id: number, delta: number) {
    const target = cards.find((c) => c.id === id)!;
    setCards([...cards.filter((c) => c.id !== id), { ...target, column: target.column + delta }]);
  }

  function add() {
    const trimmed = title.trim();
    if (!trimmed) return;
    setCards([...cards, { id: nextId, title: trimmed, column: 0 }]);
    setNextId(nextId + 1);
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
`,
};
