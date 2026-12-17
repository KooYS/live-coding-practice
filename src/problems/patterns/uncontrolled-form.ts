import type { Problem } from "../types";

const quick = `import { useRef } from "react";

type Values = { name: string; email: string; memo: string };

export default function App({ onSubmit = () => {} }: { onSubmit?: (values: Values) => void }) {
  // The DOM keeps the values. Refs are only read on submit, so typing never re-renders.
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const memoRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = nameRef.current?.value.trim() ?? "";
    const email = emailRef.current?.value.trim() ?? "";
    const memo = memoRef.current?.value.trim() ?? "";

    // Checked in screen order, so the first empty field gets focus.
    if (!name) {
      nameRef.current?.focus();
      return;
    }
    if (!email) {
      emailRef.current?.focus();
      return;
    }
    onSubmit({ name, email, memo });
  }

  return (
    // noValidate: our check runs instead of the browser bubble.
    <form noValidate onSubmit={handleSubmit}>
      <label>
        이름 <input ref={nameRef} name="name" required />
      </label>
      <label>
        이메일 <input ref={emailRef} name="email" type="email" required />
      </label>
      <label>
        메모 <textarea ref={memoRef} name="memo" />
      </label>
      <button type="submit">제출</button>
      {/* A reset button restores every uncontrolled field to its default; no state to clear. */}
      <button type="reset">초기화</button>
    </form>
  );
}
`;

const practical = `import { useId, useRef, useState } from "react";

type Values = { name: string; email: string; memo: string };
type RequiredField = "name" | "email";
type Errors = Partial<Record<RequiredField, string>>;

// Screen order: the first missing one gets focus.
const REQUIRED: { field: RequiredField; message: string }[] = [
  { field: "name", message: "이름을 입력해 주세요" },
  { field: "email", message: "이메일을 입력해 주세요" },
];

export default function App({ onSubmit = () => {} }: { onSubmit?: (values: Values) => void }) {
  const id = useId();
  const inputs = useRef<Partial<Record<RequiredField, HTMLInputElement | null>>>({});
  // Messages appear only after a submit, so typing still never re-renders.
  const [errors, setErrors] = useState<Errors>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // FormData reads every named field at once; no ref per value needed.
    const data = new FormData(event.currentTarget);
    const read = (key: keyof Values) => String(data.get(key) ?? "").trim();
    const values: Values = { name: read("name"), email: read("email"), memo: read("memo") };

    const missing = REQUIRED.filter(({ field }) => !values[field]);
    const next: Errors = {};
    missing.forEach(({ field, message }) => {
      next[field] = message;
    });
    setErrors(next);
    if (missing.length > 0) {
      inputs.current[missing[0].field]?.focus();
      return;
    }
    onSubmit(values);
  }

  function clearError(field: RequiredField) {
    // Re-render only when a message is actually showing.
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  const errorId = (field: RequiredField) => id + "-" + field + "-error";

  return (
    <form noValidate onSubmit={handleSubmit} onReset={() => setErrors({})}>
      <div>
        <label htmlFor={id + "-name"}>이름</label>
        <input
          id={id + "-name"}
          ref={(el) => {
            inputs.current.name = el;
          }}
          name="name"
          autoComplete="name"
          required
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? errorId("name") : undefined}
          onInput={() => clearError("name")}
        />
        {errors.name && <p id={errorId("name")}>{errors.name}</p>}
      </div>
      <div>
        <label htmlFor={id + "-email"}>이메일</label>
        <input
          id={id + "-email"}
          ref={(el) => {
            inputs.current.email = el;
          }}
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? errorId("email") : undefined}
          onInput={() => clearError("email")}
        />
        {errors.email && <p id={errorId("email")}>{errors.email}</p>}
      </div>
      <div>
        <label htmlFor={id + "-memo"}>메모</label>
        <textarea id={id + "-memo"} name="memo" />
      </div>
      <button type="submit">제출</button>
      <button type="reset">초기화</button>
    </form>
  );
}
`;

export const uncontrolledForm: Problem = {
  id: "pattern-uncontrolled-form",
  title: "비제어 폼",
  category: "디자인 패턴",
  minutes: 15,
  summary: "입력 중에는 다시 렌더되지 않고, 제출할 때만 값을 읽는 폼을 만든다.",
  requirements: [
    "App 은 onSubmit?: (values: { name: string; email: string; memo: string }) => void prop 을 받는다.",
    'label 로 연결된 "이름", "이메일", "메모" 입력 칸과 "제출", "초기화" 버튼을 그린다. 이름과 이메일은 필수다.',
    "입력 칸은 비제어로 둔다. 글자를 입력해도 App 이 다시 렌더되면 안 된다. 검사는 Profiler 로 입력 중 커밋 횟수를 센다.",
    "제출하면 페이지를 다시 불러오지 않고, 앞뒤 공백을 뗀 값으로 onSubmit 을 한 번 부른다. 메모는 비어 있어도 된다.",
    "필수 칸이 비어 있으면(공백만 있어도) onSubmit 을 부르지 않고, 비어 있는 첫 필수 칸(이름, 이메일 순)에 포커스를 준다. 브라우저 기본 검증 대신 직접 검사한다(form 에 noValidate).",
    '"초기화" 를 누르면 세 칸이 모두 빈 값이 된다.',
  ],
  reference: {
    label: "react.dev: 제출할 때 입력값 읽기",
    url: "https://react.dev/reference/react-dom/components/input#reading-the-input-values-when-submitting-a-form",
  },
  starter: `type Values = { name: string; email: string; memo: string };

export default function App({ onSubmit }: { onSubmit?: (values: Values) => void }) {
  return (
    <form>
      <label>
        이름 <input name="name" />
      </label>
      <label>
        이메일 <input name="email" type="email" />
      </label>
      <label>
        메모 <textarea name="memo" />
      </label>
      <button type="submit">제출</button>
      <button type="button">초기화</button>
    </form>
  );
}
`,
  tests: `import { Profiler } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement | HTMLTextAreaElement;
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });

// The preview runs in a cross-origin iframe, where Chrome ignores focus() until the user
// interacts with it, so document.activeElement cannot be trusted. Record focus() calls instead.
let lastFocused: Element | null = null;
const realFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
  lastFocused = this;
  return realFocus.call(this, options);
};

// Clicks submit and reports whether the app prevented the navigation.
// The guard on document runs after React's handler and always stops the reload,
// so a missing preventDefault fails this check instead of reloading the preview.
function submit() {
  const prevented: boolean[] = [];
  const guard = (event: Event) => {
    prevented.push(event.defaultPrevented);
    event.preventDefault();
  };
  document.addEventListener("submit", guard);
  try {
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
  } finally {
    document.removeEventListener("submit", guard);
  }
  return prevented;
}

test("label 로 연결된 세 칸과 두 버튼이 있다", () => {
  render(<App onSubmit={fn()} />);
  expect(field("이름").tagName === "INPUT" || field("이름").tagName === "TEXTAREA").toBe(true);
  expect(field("이메일")).toBeTruthy();
  expect(field("메모")).toBeTruthy();
  expect(screen.getByRole("button", { name: "제출" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "초기화" })).toBeTruthy();
});

test("입력해도 App 이 다시 렌더되지 않는다", () => {
  let commits = 0;
  render(
    <Profiler id="form" onRender={() => { commits += 1; }}>
      <App onSubmit={fn()} />
    </Profiler>
  );
  commits = 0;
  type("이름", "홍길동");
  type("이메일", "hong@example.com");
  type("메모", "안녕하세요");
  expect(commits).toBe(0);
});

test("모두 채우고 제출하면 공백을 뗀 값으로 onSubmit 을 부르고, 새로고침을 막는다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("이름", "  홍길동 ");
  type("이메일", "hong@example.com");
  type("메모", " 문 앞에 놓아 주세요 ");
  expect(submit()).toEqual([true]);
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledWith({ name: "홍길동", email: "hong@example.com", memo: "문 앞에 놓아 주세요" });
});

test("메모는 비어 있어도 제출된다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("이름", "홍길동");
  type("이메일", "hong@example.com");
  submit();
  expect(onSubmit).toHaveBeenCalledWith({ name: "홍길동", email: "hong@example.com", memo: "" });
});

test("이름이 비어 있으면 제출하지 않고 이름 칸에 포커스를 준다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("이메일", "hong@example.com");
  lastFocused = null;
  expect(submit()).toEqual([true]);
  expect(onSubmit).toHaveBeenCalledTimes(0);
  expect(lastFocused).toBe(field("이름"));
});

test("이름만 있으면 이메일 칸에 포커스를 준다. 공백만 있는 칸도 빈 칸이다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("이름", "홍길동");
  type("이메일", "   ");
  lastFocused = null;
  submit();
  expect(onSubmit).toHaveBeenCalledTimes(0);
  expect(lastFocused).toBe(field("이메일"));
});

test("초기화를 누르면 세 칸이 비고, 그 상태로 제출하면 이름 칸에 포커스를 준다", () => {
  const onSubmit = fn();
  render(<App onSubmit={onSubmit} />);
  type("이름", "홍길동");
  type("이메일", "hong@example.com");
  type("메모", "메모");
  fireEvent.click(screen.getByRole("button", { name: "초기화" }));
  expect([field("이름").value, field("이메일").value, field("메모").value]).toEqual(["", "", ""]);
  lastFocused = null;
  submit();
  expect(onSubmit).toHaveBeenCalledTimes(0);
  expect(lastFocused).toBe(field("이름"));
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 비제어 폼의 세 가지(제출 때 읽기, ref 로 포커스, 초기화)를 보여 줄 때.",
      points: [
        "값은 DOM 이 들고 있고 React state 는 하나도 없다. 그래서 입력 중 커밋이 0번이다.",
        "제출할 때만 ref.current.value 를 읽는다. 같은 ref 로 비어 있는 칸에 focus() 를 부른다.",
        "초기화는 type=\"reset\" 버튼에 맡긴다. 비제어 칸은 브라우저가 defaultValue 로 되돌리므로 지울 state 가 없다.",
        "noValidate 로 브라우저 말풍선을 끄고 직접 검사한다. required 는 남겨서 스크린리더에는 필수 칸이라고 알린다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 화면에 놓일 폼이라 오류 문구와 접근성까지 챙겨야 할 때. 입력 중 리렌더 0번은 그대로 지킨다.",
      points: [
        "값은 new FormData(form) 으로 한 번에 읽는다. 칸이 늘어도 name 만 붙이면 되고 값마다 ref 를 만들지 않는다.",
        "ref 는 포커스를 줄 필수 칸에만 둔다. 콜백 ref 로 객체 하나에 모아서 '첫 번째 빈 칸'을 이름으로 찾는다.",
        "오류 문구는 제출할 때만 state 로 만들고 aria-invalid, aria-describedby 로 칸과 잇는다. 포커스가 칸으로 가면 스크린리더가 문구까지 읽는다.",
        "입력할 때는 그 칸에 오류가 떠 있을 때만 setErrors 를 부른다. 오류가 없으면 계속 리렌더 0번이다.",
        "onReset 에서 오류도 비운다. 값은 브라우저가 되돌리고 React 는 자기 state 만 정리한다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "제어 폼 대신 비제어 폼을 고르면 무엇을 얻고 무엇을 잃나요?",
      answer:
        "얻는 것은 입력 중 리렌더가 없다는 점이다. 칸이 수십 개거나 폼 안에 무거운 컴포넌트가 있으면 글자마다 폼 전체가 다시 그려지는 비용이 사라진다. 코드도 짧다. 잃는 것은 '지금 값'을 렌더 중에 쓸 수 없다는 점이다. 입력하는 동안 바로 검증 문구를 보여 주기, 값에 따라 다른 칸을 보였다 숨기기, 전화번호에 하이픈을 넣는 식의 입력 중 포맷팅은 state 가 필요하다. 그런 칸만 제어로 두고 나머지는 비제어로 섞어 쓰는 것도 흔하다.",
    },
    {
      question: "React Hook Form 은 어떻게 리렌더 없이 폼을 관리하나요?",
      answer:
        "register 가 name, ref, onChange, onBlur 를 돌려주고, 이것을 input 에 펼치면 값은 DOM 과 라이브러리 내부 저장소에 남는다. React state 가 아니어서 입력해도 리렌더가 없다. errors, isDirty 같은 formState 는 컴포넌트가 실제로 읽은 항목만 구독해서 그 값이 바뀔 때만 다시 그린다. 특정 값을 화면에 보여 줘야 하면 watch 나 useWatch 로 구독하는데, useWatch 를 작은 자식 컴포넌트에 두면 리렌더가 그 자식에만 생긴다. 이 문제의 답안을 라이브러리로 일반화한 셈이다.",
    },
    {
      question: "React 19 의 form action 으로 바꾸면 무엇이 달라지나요?",
      answer:
        "<form action={fn}> 에 함수를 넘기면 React 가 제출 이벤트를 받아 기본 동작을 막고, fn 에 FormData 를 넘겨 트랜지션 안에서 실행한다. 액션이 성공적으로 끝나면 비제어 칸을 자동으로 초기화한다. 진행 중 상태는 useFormStatus 나 useActionState 로 받는다. 대신 액션은 비동기로 돌기 때문에 이 문제처럼 제출 직후 동기적으로 포커스를 옮기거나 성공 전에 값을 남기고 싶을 때는 onSubmit 이 다루기 쉽다. 서버 액션과 묶어 JS 가 로드되기 전에도 제출되게 하고 싶다면 action 쪽이 낫다.",
    },
    {
      question: "type=\"reset\" 으로 초기화할 때 주의할 점은?",
      answer:
        "reset 은 각 칸을 빈 값이 아니라 defaultValue(HTML 의 value 속성)로 되돌린다. 수정 폼처럼 서버 값을 defaultValue 로 넣어 두었다면 '원래 값으로'가 되므로 그게 의도인지 확인해야 한다. 또 제어 칸이 섞여 있으면 DOM 값만 바뀌고 React state 는 그대로라 둘이 어긋난다. 그래서 실무 답안처럼 onReset 에서 React 가 가진 state(오류 문구 등)도 함께 비운다.",
    },
    {
      question: "브라우저 기본 검증(required 말풍선)을 쓰면 안 되나요?",
      answer:
        "단순한 폼이라면 써도 된다. 코드 없이 첫 번째 잘못된 칸에 포커스를 주고 제출도 막아 준다. 다만 말풍선 모양과 문구를 바꾸기 어렵고 브라우저마다 다르며, 금방 사라져서 스크린리더 사용자가 놓치기 쉽다. 디자인에 맞는 오류 문구를 칸 옆에 남겨야 하면 noValidate 로 끄고 직접 검사한다. required 속성은 그대로 두면 보조 기술에 필수 칸이라는 정보는 남는다.",
    },
  ],
};
