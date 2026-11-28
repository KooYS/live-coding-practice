import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

export default function App() {
  const [step, setStep] = useState(1);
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
`,
};
