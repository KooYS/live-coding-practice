import type { Problem } from "../types";

const quick = `import { useState } from "react";

export default function App() {
  const [step, setStep] = useState(1);
  // Values live in the parent, not in each step: a step that unmounts would lose its own state.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (submitted) return <p>제출 완료</p>;

  return (
    <div>
      <p data-testid="step">{step} / 3</p>

      {step === 1 && (
        <div>
          <input placeholder="이름" value={name} onChange={(event) => setName(event.target.value)} />
          <button disabled={name.trim() === ""} onClick={() => setStep(2)}>
            다음
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <input placeholder="이메일" value={email} onChange={(event) => setEmail(event.target.value)} />
          <button onClick={() => setStep(1)}>이전</button>
          <button disabled={!email.includes("@")} onClick={() => setStep(3)}>
            다음
          </button>
        </div>
      )}

      {step === 3 && (
        <div>
          <p>이름: {name}</p>
          <p>이메일: {email}</p>
          <button onClick={() => setStep(2)}>이전</button>
          <button onClick={() => setSubmitted(true)}>제출</button>
        </div>
      )}
    </div>
  );
}
`;

const practical = `import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

type Values = { name: string; email: string };

const TITLES = ["이름 입력", "이메일 입력", "입력 확인"];
const TOTAL = TITLES.length;

export default function App() {
  const [step, setStep] = useState(1);
  const [values, setValues] = useState<Values>({ name: "", email: "" });
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const navigated = useRef(false);
  const id = useId();

  // The pressed button disappears with its step, and focus would drop to <body>.
  // Move it to the new heading so keyboard and screen reader users know where they are.
  // Not on the first render: a page should not grab focus on load.
  useEffect(() => {
    if (navigated.current) heading.current?.focus();
  }, [step, submitted]);

  function go(next: number) {
    navigated.current = true;
    setStep(next);
  }

  const canGoOn = step === 1 ? values.name.trim() !== "" : step === 2 ? values.email.includes("@") : true;

  // One form for all steps: Enter in an input goes to the next step. While the submit
  // button is disabled, Enter does nothing (no implicit submission), and the guard covers the rest.
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canGoOn) return;
    if (step < TOTAL) {
      go(step + 1);
      return;
    }
    navigated.current = true;
    setSubmitted(true);
  }

  const change = (field: keyof Values, value: string) => setValues((current) => ({ ...current, [field]: value }));

  if (submitted) {
    return (
      <h2 ref={heading} tabIndex={-1}>
        제출 완료
      </h2>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <p data-testid="step">
        {step} / {TOTAL}
      </p>
      {/* tabIndex -1: focusable from code, not a stop in the Tab order. */}
      <h2 ref={heading} tabIndex={-1}>
        {TITLES[step - 1]}
      </h2>

      {step === 1 && (
        <div>
          <label htmlFor={id + "-name"}>이름</label>
          <input
            id={id + "-name"}
            placeholder="이름"
            autoComplete="name"
            value={values.name}
            onChange={(event) => change("name", event.target.value)}
          />
        </div>
      )}

      {step === 2 && (
        <div>
          <label htmlFor={id + "-email"}>이메일</label>
          <input
            id={id + "-email"}
            type="email"
            placeholder="이메일"
            autoComplete="email"
            value={values.email}
            onChange={(event) => change("email", event.target.value)}
          />
        </div>
      )}

      {step === 3 && (
        <div>
          <p>이름: {values.name.trim()}</p>
          <p>이메일: {values.email.trim()}</p>
        </div>
      )}

      <div>
        {step > 1 && (
          <button type="button" onClick={() => go(step - 1)}>
            이전
          </button>
        )}
        <button type="submit" disabled={!canGoOn}>
          {step < TOTAL ? "다음" : "제출"}
        </button>
      </div>
    </form>
  );
}
`;

const scalable = `import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";

type Values = { name: string; email: string };

type Step = {
  title: string;
  field: keyof Values;
  label: string;
  type: "text" | "email";
  autoComplete: string;
  isValid: (value: string) => boolean;
};

// Adding, removing or reordering a step is an edit to this array; the screen follows it.
const STEPS: Step[] = [
  { title: "이름 입력", field: "name", label: "이름", type: "text", autoComplete: "name", isValid: (v) => v.trim() !== "" },
  { title: "이메일 입력", field: "email", label: "이메일", type: "email", autoComplete: "email", isValid: (v) => v.includes("@") },
];
const TOTAL = STEPS.length + 1; // the input steps + one confirm step

// Navigation only: which step, and moving focus to the heading after a move. Knows nothing about fields.
function useStepper(total: number, heading: RefObject<HTMLHeadingElement | null>) {
  const [index, setIndex] = useState(0);
  const navigated = useRef(false);

  useEffect(() => {
    if (navigated.current) heading.current?.focus();
  }, [index, heading]);

  const go = (next: number) => {
    navigated.current = true;
    setIndex(Math.min(Math.max(next, 0), total - 1));
  };

  return { index, isLast: index === total - 1, next: () => go(index + 1), back: () => go(index - 1) };
}

export default function App() {
  const [values, setValues] = useState<Values>({ name: "", email: "" });
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stepper = useStepper(TOTAL, heading);
  const done = useRef<HTMLHeadingElement>(null);
  const id = useId();

  // Same rule as the stepper: focus the message after the form is replaced, not on load.
  useEffect(() => {
    if (submitted) done.current?.focus();
  }, [submitted]);

  const step: Step | undefined = STEPS[stepper.index]; // undefined on the confirm step
  const canGoOn = step ? step.isValid(values[step.field]) : STEPS.every((s) => s.isValid(values[s.field]));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canGoOn) return;
    if (stepper.isLast) setSubmitted(true);
    else stepper.next();
  }

  if (submitted) {
    return (
      <h2 ref={done} tabIndex={-1}>
        제출 완료
      </h2>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <p data-testid="step">
        {stepper.index + 1} / {TOTAL}
      </p>
      <h2 ref={heading} tabIndex={-1}>
        {step ? step.title : "입력 확인"}
      </h2>

      {step ? (
        // key: a new input per step, so browser state like the caret does not carry over.
        <div key={step.field}>
          <label htmlFor={id + step.field}>{step.label}</label>
          <input
            id={id + step.field}
            type={step.type}
            placeholder={step.label}
            autoComplete={step.autoComplete}
            value={values[step.field]}
            onChange={(event) => setValues((current) => ({ ...current, [step.field]: event.target.value }))}
          />
        </div>
      ) : (
        <div>
          {STEPS.map((s) => (
            <p key={s.field}>
              {s.label}: {values[s.field].trim()}
            </p>
          ))}
        </div>
      )}

      <div>
        {stepper.index > 0 && (
          <button type="button" onClick={stepper.back}>
            이전
          </button>
        )}
        <button type="submit" disabled={!canGoOn}>
          {stepper.isLast ? "제출" : "다음"}
        </button>
      </div>
    </form>
  );
}
`;

export const multiStepForm: Problem = {
  id: "multi-step-form",
  title: "다단계 폼",
  category: "폼",
  minutes: 20,
  summary: "이름, 이메일, 확인의 세 단계를 오가는 폼을 만든다.",
  requirements: [
    'data-testid="step" 요소에 현재 단계를 "1 / 3" 형식으로 보여 준다.',
    '1단계: 입력창(placeholder "이름")과 "다음" 버튼. 이름이 비어 있으면 "다음" 은 비활성화된다.',
    '2단계: 입력창(placeholder "이메일")과 "이전", "다음" 버튼. 이메일에 "@" 가 없으면 "다음" 은 비활성화된다.',
    '3단계: "이름: 값" 과 "이메일: 값" 을 보여 주고 "이전", "제출" 버튼이 있다.',
    "이전 단계로 돌아가도 써 둔 값은 남아 있다.",
    '"제출" 을 누르면 "제출 완료" 문구만 남는다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <p data-testid="step">1 / 3</p>
      <input placeholder="이름" />
      <button>다음</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const step = () => screen.getByTestId("step").textContent;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const click = (name: string) => fireEvent.click(button(name));
const field = (placeholder: string) => screen.getByPlaceholderText(placeholder) as HTMLInputElement;
const type = (placeholder: string, value: string) =>
  fireEvent.change(field(placeholder), { target: { value } });

function goToConfirm() {
  type("이름", "구영서");
  click("다음");
  type("이메일", "koo@example.com");
  click("다음");
}

test("1단계에서 이름이 비어 있으면 다음으로 갈 수 없다", () => {
  render(<App />);
  expect(step()).toBe("1 / 3");
  expect(button("다음").disabled).toBe(true);
  type("이름", "   ");
  expect(button("다음").disabled).toBe(true);
  type("이름", "구영서");
  expect(button("다음").disabled).toBe(false);
});

test("2단계에서 이메일에 @ 가 없으면 다음으로 갈 수 없다", () => {
  render(<App />);
  type("이름", "구영서");
  click("다음");
  expect(step()).toBe("2 / 3");
  type("이메일", "koo");
  expect(button("다음").disabled).toBe(true);
  type("이메일", "koo@example.com");
  expect(button("다음").disabled).toBe(false);
});

test("3단계에서 쓴 값을 보여 준다", () => {
  render(<App />);
  goToConfirm();
  expect(step()).toBe("3 / 3");
  expect(screen.getByText("이름: 구영서")).toBeTruthy();
  expect(screen.getByText("이메일: koo@example.com")).toBeTruthy();
});

test("이전으로 돌아가도 값이 남아 있다", () => {
  render(<App />);
  goToConfirm();
  click("이전");
  expect(step()).toBe("2 / 3");
  expect(field("이메일").value).toBe("koo@example.com");
  click("이전");
  expect(step()).toBe("1 / 3");
  expect(field("이름").value).toBe("구영서");
});

test("제출하면 완료 문구만 남는다", () => {
  render(<App />);
  goToConfirm();
  click("제출");
  expect(screen.getByText("제출 완료")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "제출" })).toBeNull();
  expect(screen.queryByTestId("step")).toBeNull();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 세 단계와 이전, 다음, 제출을 모두 통과시켜야 할 때.",
      points: [
        "값은 각 단계가 아니라 부모가 가진다. 단계가 바뀌면 이전 단계의 요소는 언마운트되므로, 돌아왔을 때 값이 남으려면 위에 있어야 한다.",
        "단계는 숫자 하나로 표현하고 조건부 렌더링으로 그 단계만 보여 준다.",
        "다음 버튼의 비활성화 조건은 렌더 중에 계산한다.",
        "한계: form 이 아니라서 Enter 로 넘어가지 않고, 단계가 바뀌면 누른 버튼이 사라져 포커스가 body 로 빠진다. label 도 없다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '키보드만 쓰는 사용자는요?'라는 질문이 나올 때.",
      points: [
        "모든 단계를 form 하나로 감싸고 다음/제출을 submit 버튼으로 둔다. 입력창에서 Enter 를 치면 다음 단계로 간다. 버튼이 비활성화되어 있으면 Enter 로도 제출되지 않는다.",
        "단계가 바뀌면 새 단계의 제목(h2, tabIndex=-1)으로 포커스를 옮긴다. 누른 버튼이 사라져 생기는 포커스 유실을 막고, 스크린리더가 지금 어느 단계인지 읽는다. 첫 렌더에서는 옮기지 않는다.",
        "이전 버튼은 type=\"button\" 이다. Enter 가 이전 버튼을 누르는 일이 없다.",
        "label, autoComplete(name, email), type=\"email\" 로 자동 완성과 모바일 키보드를 맞춘다.",
        "값은 객체 하나에 모으고, 확인 화면에서는 trim 한 값을 보여 준다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "단계가 늘거나 순서가 자주 바뀌는 가입, 주문, 설문 흐름일 때.",
      points: [
        "단계를 STEPS 설정 배열로 정의한다. 필드, 라벨, 검증 함수가 한 곳에 있고, 단계를 더하거나 순서를 바꾸면 배열만 고친다. 확인 화면도 배열을 돌며 그린다.",
        "useStepper 훅은 몇 번째 단계인지와 이동 뒤 포커스만 안다. 필드는 모른다.",
        "확인 단계에서는 모든 단계의 검증을 다시 돌린다. 어떤 경로로 확인 화면에 와도 틀린 값이 제출되지 않는다.",
        "지금 과한 이유: 입력 두 개짜리 폼에 설정 배열을 두면 화면 하나를 읽으려고 배열과 렌더 코드를 오가야 한다.",
        "+ 로 바뀌는 조건: 단계가 넷을 넘거나 단계마다 필드가 여러 개일 때. 그때는 react-hook-form 하나로 모든 단계 값을 관리하고, 단계별 zod 스키마나 trigger([\"email\"]) 로 현재 단계 필드만 검증하는 편이 낫다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "각 단계를 컴포넌트로 나누고 그 안에 state 를 두면 안 되나요?",
      answer:
        "조건부 렌더링으로 단계를 바꾸면 이전 단계 컴포넌트는 언마운트되고 그 state 는 버려진다. 그래서 이전으로 돌아오면 값이 비어 있다. 단계 컴포넌트를 나누는 것은 좋지만 값은 공통 부모(또는 폼 라이브러리, 상태 저장소)에 두고 props 로 내린다. 모든 단계를 렌더해 두고 숨기면 state 는 남지만, 그때는 hidden 으로 숨겨서 보이지 않는 입력이 탭 순서와 접근성 트리에 남지 않게 해야 한다.",
    },
    {
      question: "다음 버튼을 비활성화하는 것과, 누르면 오류를 보여 주는 것 중 무엇이 낫나요?",
      answer:
        "필드가 하나라 왜 못 넘어가는지 분명하면 비활성화가 단순하다. 하지만 비활성화된 버튼은 Tab 으로 닿지 않고 이유도 알려 주지 않는다. 필드가 여럿이거나 규칙이 복잡하면 버튼을 살려 두고, 눌렀을 때 오류 문구와 aria-invalid 를 보여 주고 첫 오류 필드로 포커스를 옮기는 편이 낫다. 이 문제는 요구사항이 비활성화라서 그대로 했다.",
    },
    {
      question: "포커스를 왜 제목으로 옮기나요? 첫 입력창으로 옮기면 안 되나요?",
      answer:
        "첫 입력창으로 옮기면 바로 칠 수 있어 편하지만, 스크린리더 사용자는 단계 제목을 건너뛰어 어디에 왔는지 모른다. 제목으로 옮기면 '이메일 입력'을 먼저 듣고 Tab 한 번으로 입력창에 간다. 입력창이 없는 확인 단계도 같은 방식으로 처리된다. 어느 쪽이든 누른 버튼이 사라져 포커스가 body 로 빠지는 것은 막아야 한다.",
    },
    {
      question: "새로고침하면 입력이 사라지는데 어떻게 하나요?",
      answer:
        "단계와 값을 sessionStorage 에 저장하고, useState 의 초기화 함수에서 한 번만 읽는다. 서버 렌더링 환경이라면 서버에는 storage 가 없으니 마운트 뒤에 읽어야 하이드레이션 불일치가 없다. 비밀번호 같은 민감한 값은 저장하지 않는다. 단계를 URL(?step=2)에 두면 브라우저 뒤로 가기도 이전 단계로 간다. 이때 URL 로 3단계에 바로 들어와도 앞 단계 검증을 다시 해야 한다.",
    },
    {
      question: "제출이 서버 요청이라면 무엇을 더 하나요?",
      answer:
        "제출 중 상태를 두고 버튼을 막아 중복 제출을 막는다. 실패하면 확인 단계에 머물며 오류를 role=\"alert\" 로 알리고, 서버가 필드 오류를 주면 그 필드가 있는 단계로 돌아가 보여 준다. React 19 라면 form 의 action 과 useActionState 로 진행 중 상태와 오류를 함께 다룰 수 있다.",
    },
  ],
};
