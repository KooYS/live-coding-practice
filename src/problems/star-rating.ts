import type { Problem } from "./types";

const quick = `import { useState } from "react";

export default function App() {
  const [score, setScore] = useState(0);

  return (
    <div>
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          aria-label={value + "점"}
          aria-pressed={value <= score}
          // Pressing the selected star again clears the rating.
          onClick={() => setScore((current) => (current === value ? 0 : value))}
        >
          {value <= score ? "★" : "☆"}
        </button>
      ))}
      <p data-testid="score">{score} / 5</p>
    </div>
  );
}
`;

const practical = `import { useState } from "react";

const MAX = 5;
const VALUES = Array.from({ length: MAX }, (_, i) => i + 1);

export default function App() {
  const [score, setScore] = useState(0);
  // Preview under the mouse. aria-pressed always follows the saved score, not the preview.
  const [hover, setHover] = useState(0);
  const shown = hover || score;
  // Roving tabindex: the group is one Tab stop, like a radio group.
  const focusable = Math.max(score, 1);

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, value: number) {
    let next: number;
    if (event.key === "ArrowRight") next = Math.min(MAX, value + 1);
    else if (event.key === "ArrowLeft") next = Math.max(1, value - 1);
    else if (event.key === "Home") next = 1;
    else if (event.key === "End") next = MAX;
    else return;
    event.preventDefault();
    setScore(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next - 1]?.focus();
  }

  return (
    <div>
      <div role="group" aria-label="별점" onPointerLeave={() => setHover(0)}>
        {VALUES.map((value) => (
          <button
            key={value}
            type="button"
            aria-label={value + "점"}
            aria-pressed={value <= score}
            tabIndex={value === focusable ? 0 : -1}
            // Touch also fires enter events; without this check the preview sticks after a tap.
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setHover(value);
            }}
            onClick={() => setScore((current) => (current === value ? 0 : value))}
            onKeyDown={(event) => onKeyDown(event, value)}
            style={{
              background: "none",
              border: "none",
              fontSize: 24,
              cursor: "pointer",
              color: value <= shown ? "#d97706" : "#6b7280",
            }}
          >
            <span aria-hidden="true">{value <= shown ? "★" : "☆"}</span>
          </button>
        ))}
      </div>
      <p data-testid="score">{score} / 5</p>
    </div>
  );
}
`;

const scalable = `import { useState } from "react";

type StarRatingProps = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  max?: number;
  /** When set, a hidden input carries the value in a native form submit. */
  name?: string;
};

// Controlled: the parent owns the score, so it can show it elsewhere, validate it or submit it.
function StarRating({ value, onChange, label, max = 5, name }: StarRatingProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const values = Array.from({ length: max }, (_, i) => i + 1);

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, current: number) {
    let next: number;
    if (event.key === "ArrowRight") next = Math.min(max, current + 1);
    else if (event.key === "ArrowLeft") next = Math.max(1, current - 1);
    else if (event.key === "Home") next = 1;
    else if (event.key === "End") next = max;
    else return;
    event.preventDefault();
    onChange(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next - 1]?.focus();
  }

  return (
    <div role="group" aria-label={label} onPointerLeave={() => setHover(0)}>
      {values.map((star) => (
        <button
          key={star}
          type="button"
          aria-label={star + "점"}
          aria-pressed={star <= value}
          tabIndex={star === Math.max(value, 1) ? 0 : -1}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setHover(star);
          }}
          onClick={() => onChange(star === value ? 0 : star)}
          onKeyDown={(event) => onKeyDown(event, star)}
          style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer" }}
        >
          <span aria-hidden="true">{star <= shown ? "★" : "☆"}</span>
        </button>
      ))}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}

export default function App() {
  const [score, setScore] = useState(0);

  return (
    <div>
      <StarRating label="별점" value={score} onChange={setScore} />
      <p data-testid="score">{score} / 5</p>
    </div>
  );
}
`;

export const starRating: Problem = {
  id: "star-rating",
  title: "별점",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "별을 눌러 1점부터 5점까지 고르는 컴포넌트를 만든다.",
  requirements: [
    '별 버튼이 5개 있고, aria-label 은 차례로 "1점" 부터 "5점" 까지다.',
    '별을 누르면 그 점수가 선택된다. 선택한 점수 이하의 별은 aria-pressed 가 "true", 나머지는 "false" 다.',
    "선택된 점수의 별을 다시 누르면 0점으로 돌아간다.",
    'data-testid="score" 요소에 "N / 5" 형식으로 점수를 표시한다. 처음은 "0 / 5" 다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      {[1, 2, 3, 4, 5].map((value) => (
        <button key={value} aria-label={value + "점"}>
          ☆
        </button>
      ))}
      <p data-testid="score">0 / 5</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const star = (value: number) => screen.getByRole("button", { name: value + "점" });
const pressed = () =>
  [1, 2, 3, 4, 5].map((value) => star(value).getAttribute("aria-pressed"));
const score = () => screen.getByTestId("score").textContent;

test("처음에는 0점이다", () => {
  render(<App />);
  expect(score()).toBe("0 / 5");
  expect(pressed()).toEqual(["false", "false", "false", "false", "false"]);
});

test("별을 누르면 그 점수 이하의 별이 모두 켜진다", () => {
  render(<App />);
  fireEvent.click(star(3));
  expect(score()).toBe("3 / 5");
  expect(pressed()).toEqual(["true", "true", "true", "false", "false"]);
});

test("다른 별을 누르면 점수가 바뀐다", () => {
  render(<App />);
  fireEvent.click(star(5));
  fireEvent.click(star(2));
  expect(score()).toBe("2 / 5");
  expect(pressed()).toEqual(["true", "true", "false", "false", "false"]);
});

test("선택된 점수의 별을 다시 누르면 0점이 된다", () => {
  render(<App />);
  fireEvent.click(star(4));
  fireEvent.click(star(4));
  expect(score()).toBe("0 / 5");
  expect(pressed()).toEqual(["false", "false", "false", "false", "false"]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 클릭, 다시 눌러 0점, 점수 표시를 통과시켜야 할 때.",
      points: [
        "state 는 점수 숫자 하나다. 각 별의 켜짐과 aria-pressed 는 value <= score 로 렌더 중에 계산한다.",
        "다시 눌러 0점으로 돌리는 규칙은 업데이터 안에서 current === value 로 판단한다. 이전 값에 따라 결과가 달라지기 때문이다.",
        "aria-label 로 '3점'이라는 이름을 준다. 별 문자만 있으면 스크린리더가 '검은 별'로 읽는다.",
        "빠진 것: 마우스 올렸을 때 미리 보기와 화살표 키. '라디오 그룹처럼 화살표로 고르게 하는 게 다음 단계'라고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "리뷰 작성 화면처럼 실제로 쓰일 때, 또는 '키보드로는 어떻게 고르나요?'를 물을 때.",
      points: [
        "별 묶음을 role=\"group\" 과 aria-label 로 묶어서 스크린리더가 '별점' 그룹에 들어왔다고 알린다.",
        "roving tabindex 로 묶음 전체가 Tab 한 칸이다. 좌우 화살표로 점수를 바꾸고 포커스도 따라 옮기며, Home/End 로 1점과 5점에 간다.",
        "마우스를 올리면 그 점수까지 미리 칠한다. 미리 보기는 hover state 로 따로 두고, aria-pressed 와 표시 점수는 저장된 점수만 따른다.",
        "pointerType 이 mouse 일 때만 미리 보기를 켠다. 터치는 탭할 때도 enter 이벤트가 생겨서, 확인 안 하면 탭한 뒤 미리 보기가 남는다.",
        "별 문자는 aria-hidden 으로 숨긴다. 이름은 aria-label 이 맡으므로 장식 문자가 읽힐 이유가 없다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "별점이 리뷰 작성, 필터, 관리자 화면처럼 여러 곳에 쓰이고, 부모가 값을 검증하거나 제출해야 할 때.",
      points: [
        "StarRating 을 제어 컴포넌트로 만든다. value 와 onChange 만 받으므로 점수는 부모 state, 폼 라이브러리, URL 어디에 있어도 된다.",
        "max 로 별 개수를 바꾸고, name 을 주면 hidden input 이 값을 담아 일반 form 제출에도 실린다.",
        "미리 보기(hover)는 화면에만 필요한 값이라 컴포넌트 안에 둔다. 부모가 알 필요 없는 state 까지 끌어올리지 않는다.",
        "지금 과한 이유: 별점이 한 곳에만 있고 점수 표시도 같은 컴포넌트에 있어서, props 를 나눠도 얻는 게 없다.",
        "+ 로 바뀌는 조건: 두 화면 이상에서 쓰거나 폼 제출·검증과 묶일 때. 디자인 시스템이 이미 있다면 그 Rating 을 쓰는 게 먼저다(MUI Rating 은 내부적으로 radio input 을 쓴다).",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "span 에 onClick 을 달지 않고 button 을 쓴 이유는?",
      answer:
        "span 은 Tab 으로 갈 수 없고 Enter, Space 로 눌리지 않으며, 스크린리더는 그냥 글자로 읽는다. 별 다섯 개를 키보드로 못 고르면 리뷰를 쓸 수 없다. button 은 이것을 기본으로 해 주고, aria-pressed 같은 상태 속성도 버튼 역할과 함께 의미가 있다.",
    },
    {
      question: "버튼 대신 radio input 다섯 개로 만드는 게 낫지 않나요?",
      answer:
        "실서비스라면 radio 가 더 나은 기본값이다. fieldset 과 legend 로 묶으면 화살표 이동, Tab 한 칸, '5개 중 3번째, 선택됨' 안내, form 제출이 브라우저 기능으로 다 된다. 대신 radio 는 한 번 고르면 선택을 풀 수 없어서, '다시 눌러 0점' 규칙을 지키려면 '0점' 선택지나 초기화 버튼을 따로 둬야 한다. 이 문제는 버튼과 aria-pressed 가 요구사항이라 버튼으로 하고, 화살표 이동을 직접 붙였다.",
    },
    {
      question: "3점이면 1~3점 별이 모두 aria-pressed=\"true\" 인데, 스크린리더에서 이상하지 않나요?",
      answer:
        "다소 어색하다. 별 사이를 지나가면 '1점 눌림, 2점 눌림, 3점 눌림'으로 들려서 '지금 몇 점인지'보다 '어디까지 칠해졌는지'를 알려 준다. 점수가 하나라는 의미를 정확히 전하려면 radio 처럼 선택된 하나만 표시하는 게 맞다. 그래도 그룹 밖에 '3 / 5' 같은 점수 텍스트가 있어서 정보는 잃지 않는다. 요구사항을 바꿀 수 있다면 radio 방식을 제안한다.",
    },
    {
      question: "미리 보기 점수를 별도 state 로 두지 않고 CSS :hover 로 하면 안 되나요?",
      answer:
        "가능하다. flex-direction: row-reverse 로 별을 거꾸로 놓고 '.star:hover, .star:hover ~ .star' 로 칠하는 고전적인 방법이 있다. JS 가 필요 없고 렌더도 없다. 대신 DOM 순서가 거꾸로라 Tab 과 화살표 순서도 거꾸로가 되고, 형제 선택자에 의존해 구조를 바꾸기 어렵다. 별 다섯 개라 hover state 로 생기는 렌더 비용은 무시할 만해서, 읽기 쉬운 state 쪽을 골랐다.",
    },
    {
      question: "반 개(3.5점) 단위로 고르게 하려면?",
      answer:
        "별 하나를 왼쪽 반과 오른쪽 반 두 영역으로 나누거나, 클릭한 위치를 offsetX / 별 너비로 계산해 0.5 단위로 반올림한다. 표시는 채운 별을 겹쳐 놓고 width 를 50% 로 잘라 보여 준다. 키보드는 화살표 한 번에 0.5씩 움직이고 aria-label 은 '3.5점'으로 바꾼다. 선택지가 열 개가 되므로 이때는 role=\"slider\" 와 aria-valuenow 를 쓰는 것도 검토한다.",
    },
  ],
};
