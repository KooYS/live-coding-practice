import type { Problem } from "../types";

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
  solution: `import { useState } from "react";
import type { FormEvent } from "react";

type Values = { email: string; password: string; confirm: string };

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

  const change = (key: keyof Values, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setDone(found.length === 0);
  }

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
`,
};
