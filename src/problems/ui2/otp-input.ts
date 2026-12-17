import type { Problem } from "../types";

const quick = `import { useRef, useState } from "react";

const LENGTH = 6;

export default function App() {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function setAt(i: number, value: string) {
    setDigits((prev) => prev.map((d, j) => (j === i ? value : d)));
  }

  function onChange(i: number, value: string) {
    // Mobile keyboards and cut can empty a box without a Backspace keydown.
    if (value === "") return setAt(i, "");
    // Typing into a filled box gives two characters; the new one is last.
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
    const code = event.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, LENGTH);
    if (!code) return;
    setDigits(Array.from({ length: LENGTH }, (_, i) => code[i] || ""));
    inputs.current[Math.min(code.length, LENGTH - 1)]?.focus();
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
`;

const practical = `import { useRef, useState } from "react";

const LENGTH = 6;

export default function App() {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function setAt(i: number, value: string) {
    setDigits((prev) => prev.map((d, j) => (j === i ? value : d)));
  }

  function focusAt(i: number) {
    inputs.current[Math.max(0, Math.min(i, LENGTH - 1))]?.focus();
  }

  // Fills from the first box; used by paste and by SMS autofill, which puts the
  // whole code into one box as a single change.
  function fill(text: string) {
    const code = text.replace(/[^0-9]/g, "").slice(0, LENGTH);
    if (!code) return;
    setDigits(Array.from({ length: LENGTH }, (_, i) => code[i] || ""));
    focusAt(code.length);
  }

  function onChange(i: number, value: string) {
    // Mobile keyboards and cut can empty a box without a Backspace keydown.
    if (value === "") return setAt(i, "");
    if (value.length > 2) return fill(value);
    const digit = value.slice(-1);
    if (!/^[0-9]$/.test(digit)) return;
    setAt(i, digit);
    if (i < LENGTH - 1) focusAt(i + 1);
  }

  function onKeyDown(i: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      // Moves between boxes instead of moving the caret inside a one-digit box.
      event.preventDefault();
      focusAt(event.key === "ArrowLeft" ? i - 1 : i + 1);
      return;
    }
    if (event.key !== "Backspace") return;
    event.preventDefault();
    if (digits[i]) {
      setAt(i, "");
    } else if (i > 0) {
      setAt(i - 1, "");
      focusAt(i - 1);
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    fill(event.clipboardData.getData("text"));
  }

  const code = digits.join("");

  return (
    <div>
      {/* One name for the six boxes, so screen readers say what they are for. */}
      <div role="group" aria-label="인증번호 6자리">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            aria-label={i + 1 + "번째 숫자"}
            inputMode="numeric"
            // iOS and macOS Safari offer the code from an SMS above the keyboard.
            autoComplete="one-time-code"
            value={digit}
            onChange={(event) => onChange(i, event.target.value)}
            onKeyDown={(event) => onKeyDown(i, event)}
            onPaste={onPaste}
            // Selecting on focus makes the next digit replace this one, wherever the caret was.
            onFocus={(event) => event.target.select()}
            style={{ width: 32, textAlign: "center" }}
          />
        ))}
      </div>
      {code.length === LENGTH && <p role="status">입력 완료: {code}</p>}
    </div>
  );
}
`;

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

// The preview runs in a cross-origin iframe, where Chrome ignores focus() until the user
// interacts with it, so document.activeElement cannot be trusted. Record focus() calls instead.
let lastFocused: Element | null = null;
const realFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
  lastFocused = this;
  return realFocus.call(this, options);
};
const focused = () => lastFocused;

test("숫자를 입력하면 다음 칸으로 포커스가 옮겨진다", () => {
  render(<App />);
  box(1).focus();
  type(1, "3");
  expect(box(1).value).toBe("3");
  expect(focused()).toBe(box(2));
});

test("숫자가 아닌 글자는 무시한다", () => {
  render(<App />);
  box(1).focus();
  type(1, "a");
  expect(box(1).value).toBe("");
  expect(focused()).toBe(box(1));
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
  expect(focused()).toBe(box(2));
});

test("숫자가 있는 칸에서 Backspace 는 그 칸만 지운다", () => {
  render(<App />);
  type(1, "1");
  type(2, "2");
  box(2).focus();
  fireEvent.keyDown(box(2), { key: "Backspace", code: "Backspace" });
  expect(values()).toEqual(["1", "", "", "", "", ""]);
  expect(focused()).toBe(box(2));
});

test("붙여넣으면 숫자만 골라 첫 칸부터 채운다", () => {
  render(<App />);
  // Chrome's ClipboardEvent constructor only takes a real DataTransfer, so attach a stub.
  const paste = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(paste, "clipboardData", { value: { getData: () => "12-34 56789" } });
  fireEvent(box(3), paste);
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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 입력, 자동 이동, Backspace, 붙여넣기를 모두 통과시켜야 할 때. 문자 자동 입력은 말로 덧붙인다.",
      points: [
        "상태는 숫자 6개 배열 하나다. 완료 여부와 코드 문자열은 렌더 중에 join 으로 만든다.",
        "change 값의 마지막 글자를 쓴다. 숫자가 있는 칸에 새로 치면 값이 두 글자가 되는데, 새로 친 글자가 끝에 있다.",
        "포커스는 input ref 배열로 옮긴다. 값이 \"\" 로 바뀌는 change 도 처리해서, Backspace keydown 이 오지 않는 모바일 키보드와 잘라내기에서도 칸이 비워진다.",
        "붙여넣기는 기본 동작을 막고 숫자만 골라 첫 칸부터 채운다.",
        "빠진 것: 문자 자동 입력. iOS 는 6자리를 한 칸에 한 번에 넣는데, 이 답안은 마지막 글자 하나만 남긴다. 면접에서는 'autoComplete=\"one-time-code\" 를 달고 두 글자보다 긴 change 는 붙여넣기처럼 처리한다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 모바일 문자 자동 입력이나 키보드 사용을 물을 때.",
      points: [
        "autoComplete=\"one-time-code\" 로 iOS, macOS Safari 가 문자 속 인증번호를 제안하게 한다. 자동 입력은 한 칸에 코드 전체를 넣으므로, 두 글자보다 긴 change 는 붙여넣기와 같은 fill 로 보낸다.",
        "칸에 포커스가 오면 내용을 선택한다. 커서가 숫자 앞에 있든 뒤에 있든 새 숫자가 기존 숫자를 바꾼다.",
        "좌우 화살표로 칸 사이를 옮긴다. 한 글자짜리 칸 안에서 커서를 움직이는 기본 동작은 쓸모가 없다.",
        "여섯 칸을 role=\"group\" 과 aria-label 로 묶는다. 스크린리더가 '인증번호 6자리' 그룹 안의 '1번째 숫자'로 읽는다.",
        "포커스 이동은 focusAt 하나로 모아 범위를 넘지 않게 한다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "maxLength={1} 을 주면 더 간단하지 않나요?",
      answer:
        "오히려 두 가지가 깨진다. 숫자가 이미 있는 칸에서는 글자가 선택되어 있지 않으면 브라우저가 입력 자체를 막아서, 새 숫자로 바꾸는 동작이 안 된다. 또 문자 자동 입력과 붙여넣기 같은 기본 삽입도 첫 글자에서 잘린다. 그래서 길이를 막지 않고 change 값의 마지막 글자만 쓰거나, 길면 코드 전체로 보고 나눠 채운다.",
    },
    {
      question: "autoComplete=\"one-time-code\" 는 정확히 무엇을 하나요?",
      answer:
        "iOS 와 macOS 의 Safari 가 최근 받은 문자에서 인증번호를 찾아 키보드 위에 제안하게 하는 힌트다. 누르면 코드 전체가 포커스된 칸 하나에 한 번의 입력으로 들어온다. 그래서 길이가 2보다 긴 change 를 붙여넣기처럼 나눠 채워야 한다. 안드로이드 Chrome 은 이 속성 대신 WebOTP API(navigator.credentials.get 의 otp 옵션)로 문자를 읽고, 문자 끝에 '@도메인 #코드' 형식이 있어야 한다.",
    },
    {
      question: "input 6개 대신 input 하나로 만들면 안 되나요?",
      answer:
        "된다. 실무에서는 오히려 그쪽이 많다. input 하나에 maxLength 6 을 주고 칸 모양은 CSS 나 그 위에 겹친 상자로 그리면, 붙여넣기, 자동 입력, Backspace, 스크린리더가 모두 브라우저 기본 동작으로 돈다. 6개로 나누면 칸마다 꾸미기 쉽지만 포커스 이동과 붙여넣기를 직접 짜야 하고, 스크린리더는 입력창 6개로 읽는다. 이 문제는 요구사항이 칸마다 label 을 정해 둬서 6개로 만들었다.",
    },
    {
      question: "Backspace 에서 preventDefault 를 한 이유는?",
      answer:
        "지우는 일을 상태로만 하기 위해서다. 빈 칸에서 Backspace 를 누르면 keydown 안에서 이전 칸으로 포커스를 옮기는데, 기본 동작을 막지 않으면 그 뒤에 오는 글자 지우기가 브라우저에 따라 옮겨 간 칸에 적용될 수 있다. 기본 동작을 막고 setAt 으로 지우면 어느 브라우저에서나 결과가 같다.",
    },
    {
      question: "6자리를 다 채우면 바로 서버로 확인 요청을 보내도 되나요?",
      answer:
        "보통 그렇게 한다. 다만 완료 상태가 될 때 한 번만 보내야 하므로, digits 를 바꾸는 핸들러에서 새 코드가 6자리가 되는 순간 요청하거나, 이펙트를 쓴다면 같은 코드로 두 번 보내지 않게 막는다. 요청 중에는 칸을 잠그고, 실패하면 칸을 비운 뒤 첫 칸으로 포커스를 돌린다. 틀린 횟수 제한과 재전송 대기 시간은 서버가 정하고 화면은 그 결과를 보여 준다.",
    },
  ],
};
