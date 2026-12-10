import type { Problem } from "../types";

export const ticTacToe: Problem = {
  id: "tic-tac-toe",
  title: "틱택토",
  category: "상태와 리스트",
  minutes: 20,
  summary: "번갈아 X 와 O 를 두고, 승자나 무승부를 판정하는 3x3 틱택토를 만든다.",
  requirements: [
    '칸 9개는 버튼이고 aria-label 은 "칸 1" ~ "칸 9" (왼쪽 위부터 가로로)이다. 빈 칸의 텍스트는 비어 있다.',
    "X 가 먼저 둔다. 빈 칸을 누르면 현재 차례의 표시가 들어가고 차례가 바뀐다. 이미 찬 칸은 눌러도 바뀌지 않는다.",
    'role="status" 요소에 상태를 보여 준다: 진행 중 "다음 차례: X", 승리 "승자: X", 9칸이 다 찼는데 승자가 없으면 "무승부".',
    "가로, 세로, 대각선 한 줄이 같은 표시로 차면 승리다. 승자가 나오면 더 이상 둘 수 없다.",
    '"다시 시작" 버튼을 누르면 처음 상태로 돌아간다.',
  ],
  starter: `export default function App() {
  const cells = Array(9).fill("");
  return (
    <div>
      <p role="status">다음 차례: X</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 48px)", gap: 4 }}>
        {cells.map((cell, i) => (
          <button key={i} aria-label={"칸 " + (i + 1)} style={{ height: 48 }}>
            {cell}
          </button>
        ))}
      </div>
      <button>다시 시작</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const cell = (n: number) => screen.getByRole("button", { name: "칸 " + n });
const board = () => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => cell(n).textContent);
const status = () => screen.getByRole("status").textContent;
const play = (...moves: number[]) => moves.forEach((n) => fireEvent.click(cell(n)));

test("X 부터 번갈아 둔다", () => {
  render(<App />);
  expect(status()).toBe("다음 차례: X");
  play(1);
  expect(status()).toBe("다음 차례: O");
  play(5);
  expect(board()).toEqual(["X", "", "", "", "O", "", "", "", ""]);
  expect(status()).toBe("다음 차례: X");
});

test("이미 찬 칸은 바뀌지 않고 차례도 넘어가지 않는다", () => {
  render(<App />);
  play(1, 1);
  expect(cell(1).textContent).toBe("X");
  expect(status()).toBe("다음 차례: O");
});

test("가로 한 줄이면 승리하고 더 둘 수 없다", () => {
  render(<App />);
  play(1, 4, 2, 5, 3);
  expect(status()).toBe("승자: X");
  play(6);
  expect(cell(6).textContent).toBe("");
});

test("세로와 대각선도 승리로 판정한다", () => {
  render(<App />);
  play(1, 2, 4, 3, 7);
  expect(status()).toBe("승자: X");
  fireEvent.click(screen.getByRole("button", { name: "다시 시작" }));
  play(1, 3, 2, 5, 9, 7);
  expect(status()).toBe("승자: O");
});

test("다 찼는데 승자가 없으면 무승부", () => {
  render(<App />);
  play(1, 2, 3, 5, 4, 6, 8, 7, 9);
  expect(status()).toBe("무승부");
});

test("마지막 수로 이기면 무승부가 아니라 승리다", () => {
  render(<App />);
  play(1, 2, 3, 5, 6, 4, 8, 7, 9);
  expect(status()).toBe("승자: X");
});

test("다시 시작하면 처음 상태로 돌아간다", () => {
  render(<App />);
  play(1, 2, 3);
  fireEvent.click(screen.getByRole("button", { name: "다시 시작" }));
  expect(board()).toEqual(["", "", "", "", "", "", "", "", ""]);
  expect(status()).toBe("다음 차례: X");
});
`,
  solution: `import { useState } from "react";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function getWinner(cells: string[]) {
  for (const [a, b, c] of LINES) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return cells[a];
  }
  return null;
}

export default function App() {
  const [cells, setCells] = useState<string[]>(Array(9).fill(""));
  // 차례는 상태로 두지 않고 채워진 칸 수에서 계산한다.
  const turn = cells.filter(Boolean).length % 2 === 0 ? "X" : "O";
  const winner = getWinner(cells);
  const status = winner ? "승자: " + winner : cells.every(Boolean) ? "무승부" : "다음 차례: " + turn;

  function play(i: number) {
    if (cells[i] || winner) return;
    setCells(cells.map((cell, j) => (j === i ? turn : cell)));
  }

  return (
    <div>
      <p role="status">{status}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 48px)", gap: 4 }}>
        {cells.map((cell, i) => (
          <button key={i} aria-label={"칸 " + (i + 1)} style={{ height: 48 }} onClick={() => play(i)}>
            {cell}
          </button>
        ))}
      </div>
      <button onClick={() => setCells(Array(9).fill(""))}>다시 시작</button>
    </div>
  );
}
`,
};
