import type { Problem } from "../types";

const quick = `import { useState } from "react";

// Won per one unit of each currency.
const RATES = { USD: 1350, JPY: 9, EUR: 1480 };
type Code = keyof typeof RATES;

export default function App() {
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState<Code>("USD");

  // The result is derived, not stored: amount and code are the only state.
  // Number("") is 0 and Number("abc") is NaN, so both cases are checked.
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
`;

const practical = `import { useId, useState } from "react";

// Won per one unit of each currency.
const RATES = { USD: 1350, JPY: 9, EUR: 1480 };
type Code = keyof typeof RATES;
// Object.keys returns string[]; the keys of a literal object are known to be Code.
const CODES = Object.keys(RATES) as Code[];

// hasOwn, not "in": "toString" in RATES is true through the prototype.
const isCode = (value: string): value is Code => Object.hasOwn(RATES, value);

// Created once, not on every render.
const won = new Intl.NumberFormat("ko-KR");

// Allows "1,000" pasted from elsewhere and "12." while typing.
// Rejects what Number() quietly accepts: "1e3", "0x10", "Infinity", "-5".
const AMOUNT = /^(\\d+(\\.\\d*)?|\\.\\d+)$/;

// Returns null for input that is not an amount, 0 for an empty one.
function toWon(input: string, rate: number): number | null {
  const amount = input.replace(/,/g, "").trim();
  if (amount === "") return 0;
  if (!AMOUNT.test(amount)) return null;
  // Works on the digits, not the float: 1.15 * 1350 is 1552.4999999999998 and would round down.
  const [whole, fraction = ""] = amount.split(".");
  const scaled = Number(whole + fraction); // "1.15" -> 115
  return Math.round((scaled * rate) / 10 ** fraction.length);
}

export default function App() {
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState<Code>("USD");
  const id = useId();

  const result = toWon(amount, RATES[code]);
  const invalid = result === null;

  return (
    <div>
      {/* type="text" + inputMode: type="number" changes on mouse wheel, accepts "e", and hides what was typed. */}
      <input
        id={id + "-amount"}
        aria-label="금액"
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={invalid ? id + "-hint" : undefined}
      />
      <select
        id={id + "-code"}
        aria-label="통화"
        value={code}
        onChange={(event) => {
          if (isCode(event.target.value)) setCode(event.target.value);
        }}
      >
        {CODES.map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>
      {invalid && <p id={id + "-hint"}>숫자만 입력할 수 있습니다</p>}
      {/* output is a status region: screen readers read the new result without moving focus. */}
      <output htmlFor={id + "-amount " + id + "-code"} data-testid="result">
        {won.format(result ?? 0)}원
      </output>
      <p>
        1 {code} = {won.format(RATES[code])}원
      </p>
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 끝내야 할 때. 요구사항과 테스트는 이 정도로 충분하다.",
      points: [
        "state 는 입력 문자열과 통화 코드 두 개다. 원화 결과는 렌더 중에 계산하고 따로 저장하지 않는다.",
        "금액은 숫자가 아니라 문자열로 둔다. 숫자로 저장하면 입력 중인 '12.' 의 점이 사라진다.",
        "Number(\"\") 는 0, Number(\"abc\") 는 NaN 이라서 빈 값과 NaN 을 따로 확인한다. 천 단위 쉼표는 toLocaleString(\"ko-KR\") 로 붙인다.",
        "한계: Number() 는 '1e3', '0x10', 'Infinity' 도 받는다. 부동소수점 때문에 1.15 USD 가 1,553원이 아니라 1,552원이 된다. 면접에서는 '문자열 자릿수로 정수 계산하면 된다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '금액 계산에 부동소수점 문제는 없나요?'라는 질문이 나올 때.",
      points: [
        "금액을 문자열 자릿수로 계산한다. '1.15' 를 115 와 소수 자릿수 2 로 나눠 정수끼리 곱하고 마지막에 한 번만 나눈다. 1.15 USD 가 1,553원으로 맞게 나온다.",
        "정규식으로 받을 형식을 정한다. 붙여넣은 '1,000' 과 입력 중인 '12.' 은 받고, Number() 가 조용히 받아 주는 '1e3', 'Infinity', 음수는 막는다. 틀린 입력은 aria-invalid 와 안내 문구로 알린다.",
        "type=\"number\" 대신 type=\"text\" 와 inputMode=\"decimal\" 을 쓴다. 모바일에서 숫자 키패드가 뜨고, 'e' 가 들어가거나 휠로 값이 바뀌는 문제가 없다.",
        "select 값은 as 로 단언하지 않고 Object.hasOwn 으로 확인한다. Intl.NumberFormat 은 모듈에서 한 번만 만든다.",
        "결과는 output 요소에 둔다. 암묵적 role 이 status 라서 스크린리더가 포커스를 옮기지 않고 바뀐 결과를 읽는다. 적용한 환율도 함께 보여 준다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "금액을 왜 number 가 아니라 string state 로 두나요?",
      answer:
        "input 의 값은 원래 문자열이다. number 로 저장하면 '12.' 이 12 로, '1.50' 이 1.5 로 바뀌어 입력 중인 글자가 사라지고, 빈 칸과 0 도 구분할 수 없다. 사용자가 친 그대로 저장하고 계산할 때만 해석한다.",
    },
    {
      question: "1.15 USD 가 1,552원이 되는 이유와 해결 방법은?",
      answer:
        "1.15 는 2진수로 정확히 표현할 수 없어서 1.15 * 1350 이 1552.4999999999998 이 되고, 반올림하면 1552 다. 돈은 정수 단위로 계산해야 한다. 실무 품질 답안은 입력 문자열을 115 와 소수 자릿수 2 로 나눠 정수끼리 곱하고 마지막에 100 으로 한 번 나눈다. 환율에도 소수가 있거나 금액이 2^53 을 넘을 수 있으면 BigInt 나 decimal 라이브러리를 쓴다. 실서비스라면 최종 금액은 서버가 계산하고 화면 값은 미리보기로만 쓴다.",
    },
    {
      question: "type=\"number\" 를 쓰면 검증이 필요 없지 않나요?",
      answer:
        "그렇지 않다. type=\"number\" 도 'e', '+', '-' 를 입력할 수 있고, 형식이 틀리면 value 가 빈 문자열이 되어 '잘못 입력'과 '빈 칸'을 구분할 수 없다. 포커스가 있는 상태에서 마우스 휠을 굴리면 값이 바뀌는 브라우저도 있고, 쉼표는 넣을 수 없다. 그래서 type=\"text\" + inputMode=\"decimal\" 로 키패드만 숫자로 띄우고 검증은 직접 한다.",
    },
    {
      question: "event.target.value as Code 는 왜 피하나요?",
      answer:
        "as 는 타입 검사를 끌 뿐 런타임에는 아무것도 확인하지 않는다. 지금은 option 이 RATES 에서만 나오니 틀릴 일이 없지만, 옵션 목록이 서버에서 오거나 RATES 와 따로 관리되면 없는 코드가 들어와 RATES[code] 가 undefined, 결과가 NaN 이 된다. 타입 가드로 확인하면 타입과 실제 값이 함께 맞는다. in 대신 Object.hasOwn 을 쓰는 이유는 'toString' in RATES 가 프로토타입 때문에 true 이기 때문이다.",
    },
    {
      question: "환율을 API 에서 받아 와야 한다면 무엇이 바뀌나요?",
      answer:
        "환율은 서버 상태라서 TanStack Query 같은 라이브러리로 가져오고 staleTime 으로 갱신 주기를 정한다. 불러오는 중에는 결과 대신 안내를, 실패하면 오류와 다시 시도 버튼을 보여 주고, 결과 옆에 환율 기준 시각을 표시한다. 계산 함수는 환율을 인자로 받는 순수 함수라서 그대로 쓴다.",
    },
  ],
};
