import type { Problem } from "./types";

const quick = `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <span data-testid="count">{count}</span>
      {/* Updater form: two clicks before a re-render still count as two. */}
      <button onClick={() => setCount((c) => Math.max(0, c - 1))}>-</button>
      <button onClick={() => setCount((c) => c + 1)}>+</button>
      <button onClick={() => setCount(0)}>초기화</button>
    </div>
  );
}
`;

const practical = `import { useState } from "react";

// A named limit instead of a bare 0 spread over three places.
const MIN = 0;

export default function App() {
  const [count, setCount] = useState(MIN);
  const atMin = count === MIN;

  return (
    <div>
      {/* Screen readers announce the new value after each click. */}
      <span data-testid="count" aria-live="polite">
        {count}
      </span>
      {/* disabled shows the limit; the clamp in the updater is what actually enforces it. */}
      <button type="button" disabled={atMin} onClick={() => setCount((c) => Math.max(MIN, c - 1))}>
        -
      </button>
      <button type="button" onClick={() => setCount((c) => c + 1)}>
        +
      </button>
      <button type="button" disabled={atMin} onClick={() => setCount(MIN)}>
        초기화
      </button>
    </div>
  );
}
`;

export const counter: Problem = {
  id: "counter",
  title: "카운터",
  category: "상태와 리스트",
  minutes: 5,
  summary: "버튼으로 숫자를 올리고 내리는 카운터를 만든다.",
  requirements: [
    'data-testid="count" 요소에 현재 값을 표시한다. 시작 값은 0이다.',
    '"+" 버튼을 누르면 1 증가하고 "-" 버튼을 누르면 1 감소한다.',
    '"초기화" 버튼을 누르면 0으로 돌아간다.',
    "값은 0 아래로 내려가지 않는다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <span data-testid="count">0</span>
      <button>-</button>
      <button>+</button>
      <button>초기화</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const count = () => screen.getByTestId("count").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("시작 값은 0이다", () => {
  render(<App />);
  expect(count()).toBe("0");
});

test("+ 버튼은 1씩 올린다", () => {
  render(<App />);
  click("+");
  click("+");
  expect(count()).toBe("2");
});

test("- 버튼은 1씩 내리고 0 아래로 내려가지 않는다", () => {
  render(<App />);
  click("+");
  click("+");
  click("-");
  expect(count()).toBe("1");
  click("-");
  click("-");
  expect(count()).toBe("0");
});

test("초기화 버튼은 0으로 돌린다", () => {
  render(<App />);
  click("+");
  click("+");
  click("초기화");
  expect(count()).toBe("0");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "5분 안에 끝내야 하는 첫 문제. 이 정도면 충분하고, 남는 시간에 말로 보충한다.",
      points: [
        "setCount(c => c + 1) 처럼 업데이터 함수를 쓴다. 다음 렌더 전에 두 번 눌려도 이전 값 위에 쌓인다.",
        "0 아래로 내려가지 않게 Math.max(0, c - 1) 로 막는다. 조건문을 렌더 쪽에 두지 않아서 막는 곳이 한 군데다.",
        "빠진 것: 버튼 비활성화와 스크린리더 안내. '최솟값에서 - 를 비활성화하고 값 변화를 aria-live 로 알리는 게 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '사용자가 0에서 - 를 누르면 어떻게 알죠?'를 물을 때.",
      points: [
        "0일 때 - 와 초기화를 disabled 로 둬서 더 못 내린다는 걸 눈으로 보여 준다.",
        "그래도 업데이터의 Math.max 는 남긴다. disabled 는 다음 렌더에 반영되므로, 막는 책임은 state 를 바꾸는 쪽에 둔다.",
        "숫자에 aria-live=\"polite\" 를 달아 스크린리더가 바뀐 값을 읽게 한다. 버튼만 누르고 결과를 못 듣는 일이 없다.",
        "MIN 상수로 최솟값을 한 곳에 모은다. 최솟값이 1로 바뀌어도 한 줄만 고친다.",
        "type=\"button\" 을 붙인다. form 안에 들어가도 누를 때 제출되지 않는다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "setCount(count + 1) 이 아니라 setCount(c => c + 1) 로 쓴 이유는?",
      answer:
        "setCount(count + 1) 은 이 렌더 시점의 count 를 읽는다. 한 이벤트 안에서 두 번 부르거나, setTimeout 처럼 나중에 실행되는 콜백에서 부르면 같은 옛 값에 1을 더해서 한 번만 오른다. 업데이터 함수는 React 가 큐에 쌓인 최신 값을 넘겨주므로 몇 번을 불러도 정확하다. 이 문제처럼 클릭마다 한 번씩 바뀌면 둘 다 통과하지만, 이전 값에 의존하는 변경은 습관적으로 업데이터로 쓴다.",
    },
    {
      question: "버튼을 disabled 로 막았으면 Math.max 는 빼도 되지 않나요?",
      answer:
        "disabled 는 렌더 결과라서 화면 상태를 보여 주는 장치다. state 를 바꾸는 함수가 키보드 단축키나 다른 컴포넌트에서도 불리게 되면 disabled 를 거치지 않는다. 값의 규칙(0 미만 금지)은 state 를 바꾸는 곳에 두고, disabled 는 사용자에게 알려 주는 용도로 둔다. 둘의 역할이 다르다.",
    },
    {
      question: "- 버튼이 스크린리더에서 '하이픈'처럼 읽히지 않나요? aria-label 을 붙이면요?",
      answer:
        "맞다. 실제 서비스라면 aria-label=\"감소\" 처럼 의미 있는 이름을 준다. 다만 aria-label 은 접근 가능한 이름을 바꾸므로, 이 문제의 검사처럼 이름 '-' 로 버튼을 찾는 테스트가 있으면 깨진다. 이름을 바꿀 때는 테스트도 getByRole('button', { name: '감소' }) 로 같이 바꾼다. 테스트가 접근 가능한 이름으로 요소를 찾기 때문에, 이름 변경이 곧 사용자에게 보이는 변경이라는 걸 테스트가 알려 주는 셈이다.",
    },
    {
      question: "useReducer 로 짜는 게 더 낫지 않나요?",
      answer:
        "동작이 셋이고 state 가 숫자 하나면 useState 가 더 짧고 읽기 쉽다. useReducer 는 다음 state 가 여러 값에 걸쳐 함께 바뀌거나(예: 값과 이력), 같은 전이 규칙을 테스트하거나 여러 곳에서 dispatch 해야 할 때 가치가 생긴다. 카운터에서 reducer 를 쓰면 action 타입과 switch 만 늘어난다.",
    },
    {
      question: "값을 입력칸에 직접 쓸 수도 있게 하려면?",
      answer:
        "input type=\"number\" 를 두고 state 는 그대로 숫자 하나로 둔다. 다만 입력 중에는 빈 문자열이나 '-' 같은 중간 상태가 생기므로, 입력칸에는 문자열 draft 를 따로 두고 blur 나 Enter 때 숫자로 바꿔 MIN 아래면 MIN 으로 맞춘다. 숫자 state 에 바로 Number(e.target.value) 를 넣으면 빈칸이 0 으로 바뀌어 사용자가 지운 글자가 되살아난다.",
    },
  ],
};
