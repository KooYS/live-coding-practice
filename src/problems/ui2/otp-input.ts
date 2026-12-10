import type { Problem } from "../types";

export const otpInput: Problem = {
  id: "otp-input",
  title: "인증번호 6자리 입력",
  category: "UI 컴포넌트",
  minutes: 20,
  summary: "한 칸에 숫자 하나씩, 자동으로 다음 칸으로 넘어가는 6자리 인증번호 입력창을 만든다.",
  requirements: [
    'input 6개의 aria-label 은 "1번째 숫자" ~ "6번째 숫자" 다.',
    "숫자를 입력하면 그 칸에 들어가고 포커스가 다음 칸으로 옮겨진다. 숫자가 아닌 글자는 무시한다.",
    "이미 숫자가 있는 칸에 새 숫자를 입력하면 새 숫자로 바뀐다. (change 이벤트의 value 마지막 글자를 쓰면 된다.)",
    "빈 칸에서 Backspace 를 누르면 이전 칸을 비우고 포커스를 이전 칸으로 옮긴다. 숫자가 있는 칸에서는 그 칸만 지운다.",
    "어느 칸에든 붙여넣기(paste)하면 그 안의 숫자만 골라 첫 칸부터 최대 6자리를 채운다.",
    '6칸이 다 차면 role="status" 요소에 "입력 완료: 123456" 처럼 보여 준다. 다 차지 않았으면 status 요소를 그리지 않는다.',
  ],
  starter: `export default function App() {
  const digits = ["", "", "", "", "", ""];
  return (
    <div>
      {digits.map((digit, i) => (
        <input
          key={i}
          aria-label={i + 1 + "번째 숫자"}
          inputMode="numeric"
          value={digit}
          readOnly
          style={{ width: 32, textAlign: "center" }}
        />
      ))}
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = (n: number) => screen.getByLabelText(n + "번째 숫자") as HTMLInputElement;
const values = () => [1, 2, 3, 4, 5, 6].map((n) => box(n).value);
const type = (n: number, value: string) => fireEvent.change(box(n), { target: { value } });
const status = () => screen.queryByRole("status");

test("숫자를 입력하면 다음 칸으로 포커스가 옮겨진다", () => {
  render(<App />);
  box(1).focus();
  type(1, "3");
  expect(box(1).value).toBe("3");
  expect(document.activeElement).toBe(box(2));
});

test("숫자가 아닌 글자는 무시한다", () => {
  render(<App />);
  box(1).focus();
  type(1, "a");
  expect(box(1).value).toBe("");
  expect(document.activeElement).toBe(box(1));
});

test("숫자가 있는 칸에 새로 입력하면 바뀐다", () => {
  render(<App />);
  type(1, "3");
  type(1, "37");
  expect(box(1).value).toBe("7");
});

test("빈 칸에서 Backspace 는 이전 칸을 비우고 이동한다", () => {
  render(<App />);
  type(1, "1");
  type(2, "2");
  box(3).focus();
  fireEvent.keyDown(box(3), { key: "Backspace", code: "Backspace" });
  expect(values()).toEqual(["1", "", "", "", "", ""]);
  expect(document.activeElement).toBe(box(2));
});

test("숫자가 있는 칸에서 Backspace 는 그 칸만 지운다", () => {
  render(<App />);
  type(1, "1");
  type(2, "2");
  box(2).focus();
  fireEvent.keyDown(box(2), { key: "Backspace", code: "Backspace" });
  expect(values()).toEqual(["1", "", "", "", "", ""]);
  expect(document.activeElement).toBe(box(2));
});

test("붙여넣으면 숫자만 골라 첫 칸부터 채운다", () => {
  render(<App />);
  fireEvent.paste(box(3), { clipboardData: { getData: () => "12-34 56789" } });
  expect(values()).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("6칸이 다 차야 완료를 보여 준다", () => {
  render(<App />);
  [1, 2, 3, 4, 5].forEach((n) => type(n, String(n)));
  expect(status()).toBeNull();
  type(6, "9");
  expect(status()!.textContent).toBe("입력 완료: 123459");
});
`,
  solution: `import { useRef, useState } from "react";

const LENGTH = 6;

export default function App() {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function setAt(i: number, value: string) {
    setDigits((prev) => prev.map((d, j) => (j === i ? value : d)));
  }

  function onChange(i: number, value: string) {
    const digit = value.slice(-1);
    if (!/^[0-9]$/.test(digit)) return;
    setAt(i, digit);
    inputs.current[i + 1]?.focus();
  }

  function onKeyDown(i: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Backspace") return;
    event.preventDefault();
    if (digits[i]) {
      setAt(i, "");
    } else if (i > 0) {
      setAt(i - 1, "");
      inputs.current[i - 1]?.focus();
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, LENGTH);
    if (!pasted) return;
    setDigits(Array.from({ length: LENGTH }, (_, i) => pasted[i] || ""));
    inputs.current[Math.min(pasted.length, LENGTH - 1)]?.focus();
  }

  const code = digits.join("");

  return (
    <div>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputs.current[i] = el;
          }}
          aria-label={i + 1 + "번째 숫자"}
          inputMode="numeric"
          value={digit}
          onChange={(event) => onChange(i, event.target.value)}
          onKeyDown={(event) => onKeyDown(i, event)}
          onPaste={onPaste}
          style={{ width: 32, textAlign: "center" }}
        />
      ))}
      {code.length === LENGTH && <p role="status">입력 완료: {code}</p>}
    </div>
  );
}
`,
};
