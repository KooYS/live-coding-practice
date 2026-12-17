import type { Problem } from "../types";

const quick = `import { useState } from "react";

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
  // 차례, 승자, 무승부는 상태로 두지 않고 칸에서 계산한다.
  const turn = cells.filter(Boolean).length % 2 === 0 ? "X" : "O";
  const winner = getWinner(cells);
  // 승자를 먼저 본다. 마지막 수로 9칸이 다 차면서 이기는 경우가 있다.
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
`;

const practical = `import { useState } from "react";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const EMPTY: string[] = Array(9).fill("");

// 이긴 줄의 칸 번호까지 돌려줘서 화면에서 강조할 수 있게 한다.
function findLine(cells: string[]) {
  return LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) ?? null;
}

function turnOf(cells: string[]) {
  return cells.filter(Boolean).length % 2 === 0 ? "X" : "O";
}

export default function App() {
  const [cells, setCells] = useState(EMPTY);
  const line = findLine(cells);
  const winner = line ? cells[line[0]] : null;
  const full = cells.every(Boolean);
  const over = winner !== null || full;
  const status = winner ? "승자: " + winner : full ? "무승부" : "다음 차례: " + turnOf(cells);

  function play(i: number) {
    // 판정을 업데이트 함수 안에서 다시 해서, 언제 호출돼도 최신 판을 기준으로 둔다.
    setCells((prev) => {
      if (prev[i] || findLine(prev)) return prev;
      const next = [...prev];
      next[i] = turnOf(prev);
      return next;
    });
  }

  return (
    <div>
      <p role="status">{status}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 48px)", gap: 4 }}>
        {cells.map((cell, i) => (
          <button
            key={i}
            type="button"
            aria-label={"칸 " + (i + 1)}
            // disabled 는 Tab 순서에서 빠져 판을 훑어볼 수 없다. aria-disabled 는 포커스를 남긴 채 둘 수 없다고만 알린다.
            aria-disabled={cell !== "" || over}
            style={{ height: 48, background: line?.includes(i) ? "#fde68a" : undefined }}
            onClick={() => play(i)}
          >
            {cell}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => setCells(EMPTY)}>
        다시 시작
      </button>
    </div>
  );
}
`;

const scalable = `import { useReducer } from "react";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function findLine(cells: string[]) {
  return LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) ?? null;
}

function turnOf(cells: string[]) {
  return cells.filter(Boolean).length % 2 === 0 ? "X" : "O";
}

// 판을 덮어쓰지 않고 수마다 판을 쌓는다. 무르기, 기보 보기, 다시 보기가 모두 step 이동이다.
type State = { history: string[][]; step: number };
type Action = { type: "play"; index: number } | { type: "undo" } | { type: "reset" };

const INITIAL: State = { history: [Array(9).fill("")], step: 0 };

// 규칙이 전부 이 순수 함수 안에 있어서 화면 없이 테스트하고, 서버와도 같은 코드로 판정할 수 있다.
function reducer(state: State, action: Action): State {
  const cells = state.history[state.step];
  switch (action.type) {
    case "play": {
      if (cells[action.index] || findLine(cells)) return state;
      const next = [...cells];
      next[action.index] = turnOf(cells);
      // 무른 뒤에 새로 두면 그 뒤의 기록은 버린다.
      return { history: [...state.history.slice(0, state.step + 1), next], step: state.step + 1 };
    }
    case "undo":
      return state.step === 0 ? state : { ...state, step: state.step - 1 };
    case "reset":
      return INITIAL;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const cells = state.history[state.step];
  const line = findLine(cells);
  const winner = line ? cells[line[0]] : null;
  const status = winner ? "승자: " + winner : cells.every(Boolean) ? "무승부" : "다음 차례: " + turnOf(cells);

  return (
    <div>
      <p role="status">{status}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 48px)", gap: 4 }}>
        {cells.map((cell, i) => (
          <button
            key={i}
            type="button"
            aria-label={"칸 " + (i + 1)}
            style={{ height: 48, background: line?.includes(i) ? "#fde68a" : undefined }}
            onClick={() => dispatch({ type: "play", index: i })}
          >
            {cell}
          </button>
        ))}
      </div>
      <button type="button" disabled={state.step === 0} onClick={() => dispatch({ type: "undo" })}>
        무르기
      </button>
      <button type="button" onClick={() => dispatch({ type: "reset" })}>
        다시 시작
      </button>
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 번갈아 두기, 승리, 무승부, 다시 시작을 통과시켜야 할 때.",
      points: [
        "상태는 칸 9개 배열 하나다. 차례는 채워진 칸 수의 홀짝으로, 승자와 무승부도 렌더 중에 칸에서 계산한다. 따로 state 로 두면 서로 어긋날 수 있다.",
        "승리 줄 8개를 상수로 두고 하나씩 확인한다. 3x3 에서는 이게 가장 짧고 틀리기 어렵다.",
        "승자를 무승부보다 먼저 본다. 마지막 9번째 수로 이기면 칸이 다 찼어도 승리다.",
        "찬 칸과 끝난 게임은 play 첫 줄에서 막는다. 버튼을 disabled 로 바꾸지 않아도 상태가 바뀌지 않는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 키보드 사용자나 상태 갱신 방식을 물을 때.",
      points: [
        "둘 수 없는 칸은 aria-disabled 로 알린다. disabled 는 Tab 순서에서 빠져서, 키보드 사용자가 끝난 판을 훑어볼 수 없다. 클릭은 play 안의 검사가 막는다.",
        "play 는 함수형 업데이트로 하고, 찬 칸과 승리 여부도 업데이트 함수 안에서 최신 판으로 다시 확인한다.",
        "findLine 이 이긴 줄의 칸 번호를 돌려줘서 그 칸들을 강조한다. 승자는 그 줄의 첫 칸에서 읽는다.",
        "빈 판은 EMPTY 상수 하나를 쓴다. 다시 시작할 때 새 배열을 만들 필요가 없고, 업데이트는 항상 복사본을 만든다.",
        "상태 문구는 처음부터 있는 role=\"status\" 라서 차례와 결과가 바뀔 때마다 스크린리더가 읽는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "무르기, 기보 보기처럼 지난 수를 다뤄야 하거나, 같은 규칙을 서버 판정과 나눠 써야 할 때.",
      points: [
        "판을 덮어쓰지 않고 수마다 판을 history 에 쌓고, 지금 보는 수를 step 으로 가리킨다. 무르기는 step - 1 이다.",
        "무른 뒤에 새 수를 두면 그 뒤 기록은 잘라 낸다. 되돌린 미래가 남아 있으면 기록이 꼬인다.",
        "모든 규칙이 reducer 라는 순수 함수에 있다. 렌더 없이 '이 수열이면 승자 X' 를 테스트할 수 있고, 온라인 대전이면 서버에서 같은 함수로 판정한다.",
        "지금 과한 이유: 요구사항에 무르기나 기록이 없어서, history 와 step 은 읽을 것만 늘린다.",
        "+ 로 바뀌는 조건: 무르기, 기보, 다시 보기, 서버와 같은 판정 중 하나라도 필요할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "차례(X/O)를 useState 로 따로 두지 않은 이유는?",
      answer:
        "칸에서 계산할 수 있어서다. X 가 먼저 두므로 채워진 칸이 짝수면 X, 홀수면 O 다. 차례를 따로 두면 칸을 바꿀 때마다 함께 바꿔야 하고, 다시 시작이나 무르기에서 하나를 빠뜨리면 차례가 어긋난다. 계산으로 두면 어떤 판이 주어져도 차례가 항상 맞는다.",
    },
    {
      question: "칸의 aria-label 이 '칸 1' 이면 스크린리더 사용자에게 무엇이 부족한가요?",
      answer:
        "aria-label 은 버튼 안의 글자를 대신하므로, 칸에 X 가 있어도 '칸 1, 버튼'으로만 읽혀서 판의 상태를 알 수 없다. 실제 서비스라면 이름에 상태를 넣어 '1행 1열, X' 나 '1행 1열, 비어 있음'처럼 만든다. 이 문제는 이름이 '칸 N' 으로 정해져 있어서 그대로 두었다. 면접에서는 이 한계를 짚고 고칠 방법을 말하면 된다.",
    },
    {
      question: "칸을 disabled 대신 aria-disabled 로 막은 이유는?",
      answer:
        "disabled 버튼은 포커스를 받지 못해서 Tab 순서에서 빠진다. 게임이 끝나면 9칸이 모두 빠져서, 키보드 사용자는 판에 무엇이 있었는지 둘러볼 수 없다. aria-disabled 는 포커스는 남기고 '사용할 수 없음'만 알린다. 대신 클릭을 브라우저가 막아 주지 않으므로 play 안의 검사가 반드시 있어야 한다.",
    },
    {
      question: "판을 N x N 으로, 또는 오목처럼 5개 연속으로 바꾸려면?",
      answer:
        "승리 줄을 상수로 나열하는 방식은 3x3 에서만 쓸 만하다. N x N 이면 줄을 코드로 만들거나, 판 전체를 보는 대신 방금 둔 칸에서 가로, 세로, 두 대각선 네 방향으로 같은 표시가 몇 개 이어지는지만 센다. 마지막 수에서만 확인하면 판 크기와 상관없이 한 번에 최대 4방향 x K 칸만 본다.",
    },
    {
      question: "처음부터 useReducer 로 짜지 않은 이유는?",
      answer:
        "동작이 '두기'와 '다시 시작' 두 개뿐이면 useState 와 함수 두 개가 더 짧고 읽기 쉽다. 무르기, 기보처럼 지난 상태를 다뤄야 하면 reducer 로 옮긴다. reducer 는 순수 함수라 테스트하기 쉽고, 같은 규칙을 서버와 나눠 쓸 수 있다. 상태 모양이 단순해서 옮기는 비용도 작다.",
    },
  ],
};
