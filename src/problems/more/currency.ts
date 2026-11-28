import type { Problem } from "../types";

export const currency: Problem = {
  id: "currency",
  title: "환율 계산기",
  category: "상태와 리스트",
  minutes: 10,
  summary: "금액과 통화를 고르면 원화로 바꾼 값을 보여 준다.",
  requirements: [
    'aria-label 이 "금액" 인 입력창과 aria-label 이 "통화" 인 select 가 있다.',
    "select 의 선택지는 RATES 의 통화 코드 3개이고, 처음 선택은 USD 다.",
    'data-testid="result" 요소에 금액 × 환율을 원 단위로 반올림해, 천 단위 쉼표와 함께 "13,500원" 형식으로 보여 준다.',
    '금액이 비어 있거나 숫자가 아니면 "0원" 을 보여 준다.',
  ],
  starter: `// 외화 1단위가 몇 원인지 나타낸다.
const RATES = { USD: 1350, JPY: 9, EUR: 1480 };

export default function App() {
  return (
    <div>
      <input aria-label="금액" />
      <select aria-label="통화">
        <option>USD</option>
      </select>
      <p data-testid="result">0원</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const amount = (value: string) =>
  fireEvent.change(screen.getByLabelText("금액"), { target: { value } });
const pick = (value: string) =>
  fireEvent.change(screen.getByLabelText("통화"), { target: { value } });
const result = () => screen.getByTestId("result").textContent;

test("처음에는 0원이고 USD 가 선택되어 있다", () => {
  render(<App />);
  expect(result()).toBe("0원");
  expect((screen.getByLabelText("통화") as HTMLSelectElement).value).toBe("USD");
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["USD", "JPY", "EUR"]);
});

test("금액을 쓰면 원화로 바꾼 값을 보여 준다", () => {
  render(<App />);
  amount("10");
  expect(result()).toBe("13,500원");
});

test("통화를 바꾸면 다시 계산한다", () => {
  render(<App />);
  amount("1000");
  pick("JPY");
  expect(result()).toBe("9,000원");
  pick("EUR");
  expect(result()).toBe("1,480,000원");
});

test("원 단위로 반올림한다", () => {
  render(<App />);
  pick("EUR");
  amount("2.5");
  expect(result()).toBe("3,700원");
  pick("JPY");
  amount("0.5");
  expect(result()).toBe("5원");
});

test("비어 있거나 숫자가 아니면 0원이다", () => {
  render(<App />);
  amount("10");
  amount("");
  expect(result()).toBe("0원");
  amount("abc");
  expect(result()).toBe("0원");
});
`,
  solution: `import { useState } from "react";

const RATES = { USD: 1350, JPY: 9, EUR: 1480 };
type Code = keyof typeof RATES;

export default function App() {
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState<Code>("USD");

  const number = Number(amount);
  const won = amount.trim() === "" || Number.isNaN(number) ? 0 : Math.round(number * RATES[code]);

  return (
    <div>
      <input aria-label="금액" value={amount} onChange={(event) => setAmount(event.target.value)} />
      <select aria-label="통화" value={code} onChange={(event) => setCode(event.target.value as Code)}>
        {Object.keys(RATES).map((key) => (
          <option key={key}>{key}</option>
        ))}
      </select>
      <p data-testid="result">{won.toLocaleString("ko-KR")}원</p>
    </div>
  );
}
`,
};
