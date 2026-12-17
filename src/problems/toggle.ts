import type { Problem } from "./types";

const quick = `import { useState } from "react";

export default function App() {
  const [on, setOn] = useState(false);
  return (
    // React renders a boolean aria-pressed as the strings "true" and "false".
    <button aria-pressed={on} onClick={() => setOn((v) => !v)}>
      {on ? "켜짐" : "꺼짐"}
    </button>
  );
}
`;

const practical = `import { useState } from "react";

export default function App() {
  const [on, setOn] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
      // The state shows in the text, the fill and the border, not in the color alone.
      // No outline: none, so keyboard users still see the focus ring.
      style={{
        padding: "6px 14px",
        borderRadius: 999,
        border: on ? "2px solid #1d4ed8" : "2px solid #6b7280",
        background: on ? "#1d4ed8" : "white",
        color: on ? "white" : "#111827",
        cursor: "pointer",
      }}
    >
      {on ? "켜짐" : "꺼짐"}
    </button>
  );
}
`;

const scalable = `import { useState } from "react";
import type { ReactNode } from "react";

type ToggleProps = {
  /** Controlled: the parent owns the value. */
  pressed?: boolean;
  /** Uncontrolled: the first value; the component owns it after that. */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  children: (pressed: boolean) => ReactNode;
};

// One component for both cases: a settings page that saves to a server passes pressed,
// a local filter chip passes nothing.
function Toggle({ pressed: controlled, defaultPressed = false, onPressedChange, children }: ToggleProps) {
  const [inner, setInner] = useState(defaultPressed);
  const isControlled = controlled !== undefined;
  const pressed = isControlled ? controlled : inner;

  function onClick() {
    // Computed here, not in an updater: the callback has side effects and updaters must be pure.
    const next = !pressed;
    if (!isControlled) setInner(next);
    onPressedChange?.(next);
  }

  return (
    <button type="button" aria-pressed={pressed} onClick={onClick}>
      {children(pressed)}
    </button>
  );
}

export default function App() {
  return <Toggle>{(on) => (on ? "켜짐" : "꺼짐")}</Toggle>;
}
`;

export const toggle: Problem = {
  id: "toggle",
  title: "토글 버튼",
  category: "상태와 리스트",
  minutes: 5,
  summary: "누를 때마다 켜짐과 꺼짐이 바뀌는 버튼을 만든다.",
  requirements: [
    '버튼은 하나이고, 처음 글자는 "꺼짐"이다.',
    '누를 때마다 "켜짐"과 "꺼짐"이 번갈아 나온다.',
    '버튼의 aria-pressed 속성이 상태와 일치한다. 켜짐이면 "true", 꺼짐이면 "false"다.',
  ],
  starter: `export default function App() {
  return <button>꺼짐</button>;
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const button = () => screen.getByRole("button");

test("처음에는 꺼짐이다", () => {
  render(<App />);
  expect(button().textContent).toBe("꺼짐");
  expect(button().getAttribute("aria-pressed")).toBe("false");
});

test("누르면 켜짐이 된다", () => {
  render(<App />);
  fireEvent.click(button());
  expect(button().textContent).toBe("켜짐");
  expect(button().getAttribute("aria-pressed")).toBe("true");
});

test("다시 누르면 꺼짐으로 돌아간다", () => {
  render(<App />);
  fireEvent.click(button());
  fireEvent.click(button());
  expect(button().textContent).toBe("꺼짐");
  expect(button().getAttribute("aria-pressed")).toBe("false");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "5분짜리 첫 문제. 상태 하나와 aria-pressed 연결만 정확하면 된다.",
      points: [
        "상태는 boolean 하나이고, 글자와 aria-pressed 는 둘 다 그 값에서 계산한다. 따로 두면 서로 어긋날 수 있다.",
        "setOn(v => !v) 로 이전 값을 뒤집는다. 렌더 전에 두 번 눌려도 두 번 뒤집힌다.",
        "aria-pressed 에 boolean 을 넘기면 React 가 \"true\"/\"false\" 문자열로 그린다. 문자열을 직접 만들 필요가 없다.",
        "빠진 것: type=\"button\" 과 상태별 스타일. 말로 덧붙이면 충분하다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "화면에 실제로 놓일 버튼일 때. 로직은 같고, 보이는 상태와 form 안 동작을 챙긴다.",
      points: [
        "type=\"button\" 을 붙인다. form 안에 들어가도 누를 때 제출되지 않는다.",
        "켜짐과 꺼짐을 색만이 아니라 채움과 테두리로도 구분한다. 색을 구분하기 어려운 사용자도 상태를 안다.",
        "outline 을 지우지 않는다. 키보드로 이동할 때 포커스 링이 보여야 한다.",
        "요구사항상 글자도 바뀌고 aria-pressed 도 바뀐다. 실제로는 둘 중 하나만 바꾸는 게 맞다는 점을 꼬리 질문에서 짚는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "같은 토글을 여러 화면에서 쓰고, 어떤 곳은 부모가 값을 가져야(서버 저장 등) 할 때.",
      points: [
        "pressed 를 넘기면 제어 컴포넌트, 안 넘기면 defaultPressed 로 시작하는 비제어 컴포넌트로 동작한다.",
        "onPressedChange 는 업데이터 밖에서 부른다. 업데이터 안에서 부모 콜백을 부르면 StrictMode 에서 두 번 불린다.",
        "글자는 render prop 으로 받는다. '켜짐/꺼짐', '굵게' 처럼 화면마다 다른 내용을 넣는다.",
        "지금 과한 이유: 토글 하나에 쓰는 곳도 하나라 제어/비제어 분기는 읽을 거리만 늘린다.",
        "+ 로 바뀌는 조건: 디자인 시스템 컴포넌트로 만들거나, 값이 서버 상태와 묶여 부모가 가져야 할 때. 그 수준이면 Radix Toggle 같은 검증된 구현도 후보다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "div 에 onClick 을 달지 않고 button 을 쓴 이유는?",
      answer:
        "button 은 Tab 으로 포커스가 가고, Enter 와 Space 로 눌리고, 스크린리더가 '버튼'이라고 읽는다. div 로 같은 걸 하려면 role=\"button\", tabIndex={0}, Enter 와 Space 를 처리하는 onKeyDown 을 직접 붙여야 하고, Space 는 스크롤까지 막아야 한다. disabled 도 흉내 내야 한다. 다 붙여도 button 과 같아질 뿐이라 처음부터 button 을 쓴다.",
    },
    {
      question: "글자가 '켜짐/꺼짐'으로 바뀌면서 aria-pressed 도 바뀌면 문제가 없나요?",
      answer:
        "있다. 스크린리더가 '꺼짐, 토글 버튼, 눌리지 않음'처럼 상태를 두 번, 그것도 이중 부정으로 읽는다. WAI-ARIA 토글 버튼 패턴은 글자는 '알림'처럼 고정하고 상태는 aria-pressed 로만 알리라고 한다. 반대로 글자로 상태를 보여 주려면 aria-pressed 를 빼야 한다. 이 문제는 요구사항이 둘 다 요구해서 그대로 했고, 면접에서는 이 점을 짚는 게 좋다.",
    },
    {
      question: "role=\"switch\" 와 aria-checked 를 쓰는 것과는 뭐가 다른가요?",
      answer:
        "토글 버튼(aria-pressed)은 굵게, 음소거처럼 '눌린 상태'를 갖는 버튼이다. 스위치(role=\"switch\", aria-checked)는 설정을 켜고 끄는 컨트롤이고 스크린리더가 '켬/끔'으로 읽는다. 설정 화면의 '알림 받기'라면 스위치가 더 맞고, 툴바 버튼이면 토글 버튼이 맞다. 검사가 aria-pressed 를 보므로 여기서는 토글 버튼으로 했다.",
    },
    {
      question: "제어 컴포넌트와 비제어 컴포넌트는 언제 나누나요?",
      answer:
        "부모가 값을 읽거나 바꿔야 하면 제어다. 서버에 저장하고 실패하면 되돌리거나, 다른 컨트롤과 값을 맞춰야 할 때다. 값이 그 버튼 안에서만 의미 있으면 비제어가 쓰기 편하다. 둘 다 지원할 때는 pressed 가 undefined 인지로 한 번 정하고 중간에 바꾸지 않는다. 처음엔 undefined 였다가 나중에 값이 들어오면 내부 state 와 부모 값 중 무엇을 믿을지 모호해진다.",
    },
    {
      question: "누르면 서버에 저장해야 한다면 어떻게 하나요?",
      answer:
        "낙관적 업데이트를 쓴다. 누르는 즉시 화면을 바꾸고 요청을 보낸 뒤, 실패하면 이전 값으로 되돌리고 알린다. 요청 중에 또 누르면 응답 순서가 뒤바뀔 수 있으므로, 마지막 요청의 결과만 반영하거나 요청 중에는 aria-busy 로 표시하고 입력을 막는다. 값은 부모나 서버 상태 라이브러리가 가지므로 버튼은 제어 컴포넌트로 쓴다.",
    },
  ],
};
