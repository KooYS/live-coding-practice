import type { Problem } from "../types";

const quick = `import { useState } from "react";
import type { FormEvent } from "react";

type Values = { email: string; password: string; confirm: string };

// A plain function: easy to read, and testable without rendering.
function validate(values: Values): string[] {
  const errors: string[] = [];
  if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(values.email)) {
    errors.push("이메일 형식이 올바르지 않습니다");
  }
  if (values.password.length < 8) errors.push("비밀번호는 8자 이상이어야 합니다");
  if (values.confirm !== values.password) errors.push("비밀번호가 일치하지 않습니다");
  return errors;
}

export default function App() {
  const [values, setValues] = useState<Values>({ email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const change = (key: keyof Values, value: string) => setValues((current) => ({ ...current, [key]: value }));

  // A form submit, not a button click: Enter in any input submits too.
  function onSubmit(event: FormEvent) {
    event.preventDefault(); // no page reload
    const found = validate(values);
    setErrors(found);
    setDone(found.length === 0);
  }

  // noValidate: the browser's own bubbles would show before our messages.
  return (
    <form onSubmit={onSubmit} noValidate>
      <input placeholder="이메일" value={values.email} onChange={(e) => change("email", e.target.value)} />
      <input
        placeholder="비밀번호"
        type="password"
        value={values.password}
        onChange={(e) => change("password", e.target.value)}
      />
      <input
        placeholder="비밀번호 확인"
        type="password"
        value={values.confirm}
        onChange={(e) => change("confirm", e.target.value)}
      />
      <button type="submit">가입</button>
      {errors.map((error) => (
        <p key={error} role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      ))}
      {done && <p>가입 완료</p>}
    </form>
  );
}
`;

const practical = `import { useId, useState } from "react";
import type { ComponentProps, FormEvent } from "react";
import { flushSync } from "react-dom";

type Values = { email: string; password: string; confirm: string };
type Field = keyof Values;
type Errors = Partial<Record<Field, string>>;

// Screen order: the first invalid field in this list gets focus.
const FIELDS: Field[] = ["email", "password", "confirm"];

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(values.email.trim())) errors.email = "이메일 형식이 올바르지 않습니다";
  // Passwords are not trimmed: a space can be part of one.
  if (values.password.length < 8) errors.password = "비밀번호는 8자 이상이어야 합니다";
  if (values.confirm !== values.password) errors.confirm = "비밀번호가 일치하지 않습니다";
  return errors;
}

// Label, input and error in one place, so the ARIA links cannot be forgotten on one field.
function TextField({ label, error, ...input }: ComponentProps<"input"> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + "-error" : undefined}
        {...input}
      />
      {error && (
        <p id={id + "-error"} role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [values, setValues] = useState<Values>({ email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  function change(field: Field, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setDone(false);
    // A fixed error goes away at once; a new one waits for the next submit,
    // so nothing turns red while the user is still typing.
    const now = validate(next);
    setErrors((current) => {
      const kept: Errors = {};
      for (const key of FIELDS) {
        if (current[key] && now[key]) kept[key] = now[key];
      }
      return kept;
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate(values);
    // Render the errors before moving focus, so aria-invalid and the message are there when focus lands.
    flushSync(() => setErrors(found));
    const firstInvalid = FIELDS.find((field) => found[field]);
    if (firstInvalid) {
      const input = form.elements.namedItem(firstInvalid);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    setDone(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <TextField
        label="이메일"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="이메일"
        value={values.email}
        onChange={(e) => change("email", e.target.value)}
        error={errors.email}
      />
      <TextField
        label="비밀번호"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="비밀번호"
        value={values.password}
        onChange={(e) => change("password", e.target.value)}
        error={errors.password}
      />
      <TextField
        label="비밀번호 확인"
        name="confirm"
        type="password"
        autoComplete="new-password"
        placeholder="비밀번호 확인"
        value={values.confirm}
        onChange={(e) => change("confirm", e.target.value)}
        error={errors.confirm}
      />
      <button type="submit">가입</button>
      {/* Always in the DOM: a live region added together with its text is often not announced. */}
      <p role="status">{done ? "가입 완료" : ""}</p>
    </form>
  );
}
`;

const scalable = `import { useId, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { flushSync } from "react-dom";

// A rule returns an error message, or nothing when the value is fine.
// It gets all values so cross-field rules (password confirm) fit the same shape.
type Rule<V> = (value: string, values: V) => string | undefined;
type Schema<V> = { [K in keyof V]: Rule<V>[] };
type Errors<V> = Partial<Record<keyof V, string>>;

function validate<V extends Record<string, string>>(schema: Schema<V>, values: V): Errors<V> {
  const errors: Errors<V> = {};
  for (const name in schema) {
    // The first failing rule wins: one message per field.
    for (const rule of schema[name]) {
      const message = rule(values[name], values);
      if (message) {
        errors[name] = message;
        break;
      }
    }
  }
  return errors;
}

// The form logic every form repeats: values, errors, ARIA wiring, submit and focus.
function useForm<V extends Record<string, string>>(initial: V, schema: Schema<V>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors<V>>({});
  const id = useId();

  function field(name: keyof V & string) {
    const error = errors[name];
    const errorId = id + name + "-error";
    return {
      error,
      errorId,
      input: {
        id: id + name,
        name,
        value: values[name],
        onChange: (event: ChangeEvent<HTMLInputElement>) => {
          const next = { ...values, [name]: event.target.value };
          setValues(next);
          // Clear fixed errors at once; new ones wait for submit.
          const now = validate(schema, next);
          setErrors((current) => {
            const kept: Errors<V> = {};
            for (const key in current) if (now[key]) kept[key] = now[key];
            return kept;
          });
        },
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
      },
    };
  }

  function handleSubmit(onValid: (values: V) => void) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const found = validate(schema, values);
      flushSync(() => setErrors(found));
      // Schema key order is the screen order. Object.keys returns string[], so it is narrowed back.
      const names = Object.keys(schema) as (keyof V & string)[];
      const firstInvalid = names.find((name) => found[name]);
      if (firstInvalid === undefined) return onValid(values);
      const input = form.elements.namedItem(firstInvalid);
      if (input instanceof HTMLInputElement) input.focus();
    };
  }

  return { field, handleSubmit };
}

type SignupValues = { email: string; password: string; confirm: string };

// The rules are data: a new field or rule is an edit here, not in the JSX.
const signupSchema: Schema<SignupValues> = {
  email: [(value) => (/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(value.trim()) ? undefined : "이메일 형식이 올바르지 않습니다")],
  password: [(value) => (value.length >= 8 ? undefined : "비밀번호는 8자 이상이어야 합니다")],
  confirm: [(value, values) => (value === values.password ? undefined : "비밀번호가 일치하지 않습니다")],
};

type FormField = ReturnType<ReturnType<typeof useForm<SignupValues>>["field"]>;

function TextField(props: { label: string; type?: string; autoComplete: string; field: FormField }) {
  const { label, type = "text", autoComplete, field } = props;
  return (
    <div>
      <label htmlFor={field.input.id}>{label}</label>
      <input type={type} autoComplete={autoComplete} placeholder={label} {...field.input} />
      {field.error && (
        <p id={field.errorId} role="alert" style={{ color: "crimson" }}>
          {field.error}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const { field, handleSubmit } = useForm<SignupValues>({ email: "", password: "", confirm: "" }, signupSchema);
  const [done, setDone] = useState(false);

  return (
    <form onSubmit={handleSubmit(() => setDone(true))} noValidate>
      <TextField label="이메일" type="email" autoComplete="email" field={field("email")} />
      <TextField label="비밀번호" type="password" autoComplete="new-password" field={field("password")} />
      <TextField label="비밀번호 확인" type="password" autoComplete="new-password" field={field("confirm")} />
      <button type="submit">가입</button>
      <p role="status">{done ? "가입 완료" : ""}</p>
    </form>
  );
}
`;

export const signupForm: Problem = {
  id: "signup-form",
  title: "가입 폼 검증",
  category: "폼",
  minutes: 20,
  summary: "제출할 때 입력값을 검사해 오류를 보여 주는 가입 폼을 만든다.",
  requirements: [
    '입력창 3개(placeholder "이메일", "비밀번호", "비밀번호 확인")와 "가입" 버튼이 있다.',
    '"가입" 을 누르기 전에는 오류를 보여 주지 않는다.',
    '"가입" 을 누르면 검사하고, 틀린 항목마다 role="alert" 요소로 오류 문구를 보여 준다.',
    '이메일이 "글자@글자.글자" 꼴이 아니면: "이메일 형식이 올바르지 않습니다"',
    '비밀번호가 8자보다 짧으면: "비밀번호는 8자 이상이어야 합니다"',
    '비밀번호 확인이 비밀번호와 다르면: "비밀번호가 일치하지 않습니다"',
    '모두 맞으면 오류 없이 "가입 완료" 문구를 보여 준다. 제출해도 페이지가 새로고침되면 안 된다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <input placeholder="이메일" />
      <input placeholder="비밀번호" type="password" />
      <input placeholder="비밀번호 확인" type="password" />
      <button>가입</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const EMAIL = "이메일 형식이 올바르지 않습니다";
const LENGTH = "비밀번호는 8자 이상이어야 합니다";
const MATCH = "비밀번호가 일치하지 않습니다";

const alerts = () => screen.queryAllByRole("alert").map((el) => el.textContent);
const submit = () => fireEvent.click(screen.getByRole("button", { name: "가입" }));

function fill(email: string, password: string, confirm: string) {
  fireEvent.change(screen.getByPlaceholderText("이메일"), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText("비밀번호"), { target: { value: password } });
  fireEvent.change(screen.getByPlaceholderText("비밀번호 확인"), { target: { value: confirm } });
}

test("가입을 누르기 전에는 오류가 없다", () => {
  render(<App />);
  fill("abc", "123", "456");
  expect(alerts()).toHaveLength(0);
});

test("틀린 항목마다 오류를 보여 준다", () => {
  render(<App />);
  fill("abc", "123", "456");
  submit();
  expect(alerts()).toHaveLength(3);
  expect(alerts()).toContain(EMAIL);
  expect(alerts()).toContain(LENGTH);
  expect(alerts()).toContain(MATCH);
  expect(screen.queryByText("가입 완료")).toBeNull();
});

test("이메일 형식을 검사한다", () => {
  render(<App />);
  fill("koo@example", "password1", "password1");
  submit();
  expect(alerts()).toEqual([EMAIL]);
});

test("비밀번호 길이와 일치 여부를 따로 검사한다", () => {
  render(<App />);
  fill("koo@example.com", "password1", "password2");
  submit();
  expect(alerts()).toEqual([MATCH]);
});

test("모두 맞으면 가입 완료를 보여 준다", () => {
  render(<App />);
  fill("koo@example.com", "password1", "password1");
  submit();
  expect(alerts()).toHaveLength(0);
  expect(screen.getByText("가입 완료")).toBeTruthy();
});

test("고쳐서 다시 제출하면 오류가 사라진다", () => {
  render(<App />);
  fill("abc", "123", "456");
  submit();
  fill("koo@example.com", "password1", "password1");
  submit();
  expect(alerts()).toHaveLength(0);
  expect(screen.getByText("가입 완료")).toBeTruthy();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 세 가지 검증과 제출을 통과시켜야 할 때. 면접 첫 답안으로 무난하다.",
      points: [
        "검증은 값을 받아 오류 목록을 돌려주는 순수 함수다. 렌더 없이 테스트할 수 있고, 제출 핸들러는 결과를 state 에 넣기만 한다.",
        "form 의 onSubmit 에서 preventDefault 로 새로고침을 막는다. 버튼 클릭이 아니라 submit 을 받아서 Enter 로도 제출된다.",
        "noValidate 로 브라우저 기본 검증 말풍선을 끈다. 오류 문구를 직접 보여 주기 때문이다.",
        "한계: 오류가 어느 입력의 것인지 연결되어 있지 않고(aria-describedby 없음) label 도 없다. 제출 뒤 첫 오류 칸으로 포커스를 옮기지도 않는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '폼 접근성은 어떻게 하나요?'라는 질문이 나올 때.",
      points: [
        "오류를 필드별 객체로 두고 각 입력 아래에 보여 준다. 입력에는 aria-invalid 와 aria-describedby 로 자기 오류 문구를 연결한다.",
        "제출에 실패하면 첫 오류 필드로 포커스를 옮긴다. flushSync 로 오류를 먼저 그려서 포커스가 닿을 때 오류 문구가 이미 연결되어 있다.",
        "고친 오류는 입력하는 즉시 사라지고, 새 오류는 다음 제출 때 나타난다. 치는 도중에 빨간 글씨가 뜨지 않는다.",
        "label, name, type=\"email\", autoComplete(email, new-password) 를 붙인다. 비밀번호 관리자가 새 비밀번호를 제안하고 저장할 수 있다.",
        "label, 입력, 오류 묶음을 TextField 컴포넌트로 뺀다. 한 필드에서만 ARIA 연결을 빠뜨리는 일이 없다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "폼이 여러 개 생기거나 필드와 규칙이 자주 바뀔 때.",
      points: [
        "규칙을 스키마 객체로 선언한다. 규칙은 (값, 전체 값) 을 받아서 비밀번호 확인 같은 교차 필드 규칙도 같은 모양이다.",
        "useForm 훅이 값, 오류, ARIA 속성, 제출, 첫 오류 포커스를 맡는다. 화면은 field(\"email\") 결과를 펼쳐 넣기만 한다.",
        "스키마의 키 순서가 화면 순서라서 '첫 오류 필드'를 따로 관리하지 않는다.",
        "지금 과한 이유: 필드 세 개짜리 폼 하나에 제네릭 훅을 만들면 타입과 추상화를 읽는 비용이 검증 코드보다 크다.",
        "+ 로 바뀌는 조건: 폼이 둘 이상이 될 때. 그때는 직접 만들지 말고 react-hook-form + zod(zodResolver)를 쓴다. 비제어 입력이라 렌더가 적고, 첫 오류 포커스(shouldFocusError)와 비동기 검증이 이미 있다. 비밀번호 확인은 zod 의 refine 에 path: [\"confirm\"] 을 주면 된다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "검증은 입력할 때(change), 벗어날 때(blur), 제출할 때(submit) 중 언제 하나요?",
      answer:
        "change 마다 검증하면 이메일 첫 글자를 치는 순간부터 '형식이 올바르지 않습니다'가 뜬다. 다 치기도 전에 혼나는 셈이다. 보통은 처음 오류를 blur 나 submit 에서 보여 주고, 한 번 오류가 난 필드는 change 마다 다시 검사해 고치는 즉시 없앤다. 이 문제는 '가입을 누르기 전에는 오류가 없다'가 요구사항이라 submit 에서 처음 검사하고, 실무 품질 답안은 고친 오류만 change 에서 지운다.",
    },
    {
      question: "제어 입력 대신 비제어 입력(FormData)으로 하면?",
      answer:
        "제출할 때 new FormData(event.currentTarget) 로 값을 읽으면 state 없이도 된다. 입력할 때마다 렌더하지 않아서 필드가 많을수록 유리하고, react-hook-form 도 기본은 이 방식이다. 대신 입력 중에 값이 필요한 기능(고친 오류 지우기, 비밀번호 강도 표시, 다른 필드에 따라 바뀌는 UI)은 이벤트로 따로 처리해야 한다. 이 정도 폼은 성능 차이가 없어서 읽기 쉬운 제어 입력을 썼다.",
    },
    {
      question: "오류마다 role=\"alert\" 를 주면 문제는 없나요?",
      answer:
        "alert 는 나타나는 즉시 하던 말을 끊고 읽는다. 오류 세 개가 한꺼번에 나타나면 연달아 세 번 읽힌다. 그래서 첫 오류 필드로 포커스를 옮기고 aria-describedby 로 그 필드의 오류를 읽게 하는 것이 더 중요하다. 필드가 많은 폼은 위쪽에 오류 요약 하나를 두고 각 항목을 해당 필드로 연결하는 방식도 쓴다. 이 문제는 테스트가 오류마다 alert 를 요구한다.",
    },
    {
      question: "flushSync 는 왜 쓰나요? 그냥 focus() 를 부르면요?",
      answer:
        "setErrors 는 바로 화면을 바꾸지 않고 핸들러가 끝난 뒤 한꺼번에 렌더한다. 그 전에 focus() 하면 포커스는 가지만 그 순간 aria-invalid 와 오류 문구가 아직 없어서, 스크린리더가 오류 없이 필드 이름만 읽을 수 있다. flushSync 는 안의 업데이트를 즉시 DOM 에 반영한다. 렌더를 강제로 앞당기는 것이라 남용하면 성능이 나빠지므로, 이처럼 렌더 직후 DOM 작업이 필요한 곳에만 쓴다. 대안은 제출 횟수를 state 로 두고 이펙트에서 포커스를 옮기는 것이다.",
    },
    {
      question: "이메일 정규식은 얼마나 엄격해야 하나요?",
      answer:
        "완벽한 이메일 정규식은 사실상 없다. 표준을 다 따르면 너무 복잡하고, 엄격하게 짜면 '+' 가 들어간 주소나 새 최상위 도메인 같은 정상 주소를 막는다. 클라이언트에서는 '글자@글자.글자' 정도로 오타만 잡고, 실제로 받을 수 있는 주소인지는 인증 메일로 확인한다. 서버도 같은 검증을 반드시 다시 한다. 클라이언트 검증은 편의일 뿐 보안이 아니다.",
    },
  ],
};
