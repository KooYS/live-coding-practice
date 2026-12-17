import type { Problem } from "../types";

const quick = `import { useState } from "react";

const LIMIT = 20;

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState("");

  // Derived from text on every render, so the count, the button and the alert cannot disagree.
  const tooLong = text.length > LIMIT;
  const canSend = text.trim() !== "" && !tooLong;

  function send() {
    setSent(text);
    setText("");
  }

  return (
    <div>
      <textarea placeholder="메시지" value={text} onChange={(event) => setText(event.target.value)} />
      <p data-testid="count">
        {text.length} / {LIMIT}
      </p>
      {tooLong && <p role="alert">{LIMIT}자를 넘었습니다</p>}
      <button disabled={!canSend} onClick={send}>
        보내기
      </button>
      <p data-testid="sent">{sent}</p>
    </div>
  );
}
`;

const practical = `import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

const LIMIT = 20;

// Counts what a person sees as one character. text.length counts UTF-16 code units:
// most emoji count as 2, and a family or flag emoji as 4 or more.
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;

function countChars(text: string) {
  if (!segmenter) return [...text].length; // code points: right for most emoji, not for joined ones
  return Array.from(segmenter.segment(text)).length;
}

export default function App() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const count = countChars(text);
  const tooLong = count > LIMIT;
  const canSend = text.trim() !== "" && !tooLong;

  function send(event: FormEvent) {
    event.preventDefault();
    // The button is disabled, but a form can be submitted in other ways too.
    if (!canSend) return;
    setSent(text.trim());
    setText("");
    // The pressed button is now disabled; put the cursor back for the next message.
    box.current?.focus();
  }

  return (
    <form onSubmit={send}>
      <label htmlFor={id + "-text"}>메시지</label>
      <textarea
        id={id + "-text"}
        ref={box}
        placeholder="메시지"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-invalid={tooLong}
        aria-describedby={id + "-count"}
      />
      {/* No aria-live on the count: reading it on every keystroke is noise. The alert covers the case that matters. */}
      <p id={id + "-count"} data-testid="count">
        {count} / {LIMIT}
      </p>
      {tooLong && <p role="alert">{LIMIT}자를 넘었습니다</p>}
      <button type="submit" disabled={!canSend}>
        보내기
      </button>
      <p data-testid="sent">{sent}</p>
    </form>
  );
}
`;

const scalable = `import { useId, useState } from "react";
import type { FormEvent } from "react";

type Counter = { unit: string; count: (text: string) => number };

const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });

// Each field counts differently; each rule is a plain function that can be unit tested.
const COUNTERS = {
  // What a person sees as one character: comments, reviews, bios.
  graphemes: { unit: "자", count: (text) => Array.from(segmenter.segment(text)).length },
  // SMS (EUC-KR): ASCII is 1 byte, Hangul and the rest 2 bytes. A short message is 90 bytes.
  smsBytes: { unit: "바이트", count: (text) => Array.from(text).reduce((sum, char) => sum + (char.charCodeAt(0) < 128 ? 1 : 2), 0) },
} satisfies Record<string, Counter>;

function useLimitedText(limit: number, counter: Counter = COUNTERS.graphemes) {
  const [text, setText] = useState("");
  const length = counter.count(text);
  const tooLong = length > limit;
  return {
    text,
    setText,
    length,
    limit,
    unit: counter.unit,
    tooLong,
    canSubmit: text.trim() !== "" && !tooLong,
    clear: () => setText(""),
  };
}

type LimitedText = ReturnType<typeof useLimitedText>;

// Owns the counter, the error and their ARIA wiring, so every limited field looks and reads the same.
function LimitedTextarea({ field, label, placeholder }: { field: LimitedText; label: string; placeholder: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        placeholder={placeholder}
        value={field.text}
        onChange={(event) => field.setText(event.target.value)}
        aria-invalid={field.tooLong}
        aria-describedby={id + "-count"}
      />
      <p id={id + "-count"} data-testid="count">
        {field.length} / {field.limit}
      </p>
      {field.tooLong && (
        <p role="alert">
          {field.limit}
          {field.unit}를 넘었습니다
        </p>
      )}
    </div>
  );
}

export default function App() {
  const message = useLimitedText(20);
  const [sent, setSent] = useState("");

  function send(event: FormEvent) {
    event.preventDefault();
    if (!message.canSubmit) return;
    setSent(message.text.trim());
    message.clear();
  }

  return (
    <form onSubmit={send}>
      <LimitedTextarea field={message} label="메시지" placeholder="메시지" />
      <button type="submit" disabled={!message.canSubmit}>
        보내기
      </button>
      <p data-testid="sent">{sent}</p>
    </form>
  );
}
`;

export const charLimit: Problem = {
  id: "char-limit",
  title: "글자 수 제한 입력",
  category: "폼",
  minutes: 10,
  summary: "글자 수를 세고, 조건에 맞을 때만 보낼 수 있는 입력창을 만든다.",
  requirements: [
    'textarea(placeholder "메시지")에 쓴 글자 수를 data-testid="count" 요소에 "N / 20" 형식으로 보여 준다.',
    '"보내기" 버튼은 내용이 공백뿐이거나 20자를 넘으면 비활성화된다.',
    '20자를 넘으면 role="alert" 요소로 "20자를 넘었습니다" 를 보여 준다.',
    '"보내기" 를 누르면 data-testid="sent" 요소에 보낸 내용을 보여 주고 textarea 를 비운다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <textarea placeholder="메시지" />
      <p data-testid="count">0 / 20</p>
      <button>보내기</button>
      <p data-testid="sent"></p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = () => screen.getByPlaceholderText("메시지") as HTMLTextAreaElement;
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const count = () => screen.getByTestId("count").textContent;
const send = () => screen.getByRole("button", { name: "보내기" }) as HTMLButtonElement;

test("처음에는 0자이고 보낼 수 없다", () => {
  render(<App />);
  expect(count()).toBe("0 / 20");
  expect(send().disabled).toBe(true);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("쓴 글자 수를 보여 준다", () => {
  render(<App />);
  type("안녕하세요");
  expect(count()).toBe("5 / 20");
  expect(send().disabled).toBe(false);
});

test("공백뿐이면 보낼 수 없다", () => {
  render(<App />);
  type("    ");
  expect(count()).toBe("4 / 20");
  expect(send().disabled).toBe(true);
});

test("20자까지는 보낼 수 있고 넘으면 막는다", () => {
  render(<App />);
  type("12345678901234567890");
  expect(send().disabled).toBe(false);
  expect(screen.queryByRole("alert")).toBeNull();
  type("123456789012345678901");
  expect(count()).toBe("21 / 20");
  expect(send().disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe("20자를 넘었습니다");
});

test("보내면 내용을 보여 주고 입력창을 비운다", () => {
  render(<App />);
  type("점심 먹자");
  fireEvent.click(send());
  expect(screen.getByTestId("sent").textContent).toBe("점심 먹자");
  expect(box().value).toBe("");
  expect(count()).toBe("0 / 20");
  expect(send().disabled).toBe(true);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 네 가지 요구사항을 통과시켜야 할 때. 면접 첫 답안으로 무난하다.",
      points: [
        "글자 수, 버튼 비활성화, 경고를 모두 text 에서 렌더 중에 계산한다. state 는 입력값과 보낸 값 두 개뿐이라 셋이 서로 어긋날 수 없다.",
        "공백뿐인 입력은 trim() 으로 거른다. 글자 수 표시에는 공백도 들어간다.",
        "한계: text.length 는 UTF-16 코드 단위를 센다. 이모지 하나가 2자 이상으로 잡힌다. 면접에서는 'Intl.Segmenter 로 화면에 보이는 글자 단위로 세면 된다'고 말한다.",
        "한계: label 이 없고 form 도 아니다. 보내기 버튼이 비활성화되면 키보드 사용자는 입력창으로 직접 돌아가야 한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '이모지는 몇 자로 세나요?'라는 질문이 나올 때.",
      points: [
        "Intl.Segmenter 로 grapheme(사용자가 한 글자로 보는 단위)을 센다. 가족 이모지나 국기도 1자다. 지원하지 않는 환경에서는 [...text] 로 코드 포인트를 센다.",
        "form 의 submit 으로 보내고, 핸들러에서 canSend 를 한 번 더 확인한다. 버튼 비활성화만 믿지 않는다.",
        "label 을 붙이고, 글자 수를 aria-describedby 로 연결하고, 넘으면 aria-invalid 를 준다. 글자 수에는 aria-live 를 걸지 않는다. 키를 칠 때마다 읽으면 소음이다.",
        "보낸 뒤 textarea 로 포커스를 돌려 놓는다. 누른 버튼이 비활성화되어 키보드로 할 일이 없어지기 때문이다.",
        "보낼 때 앞뒤 공백은 trim 한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "글자 수 제한 입력이 댓글, 후기, 문자 메시지처럼 여러 곳에 생기고, 곳마다 세는 규칙이 다를 때.",
      points: [
        "세는 규칙을 { unit, count } 객체로 뺀다. 댓글은 grapheme, 문자 메시지는 EUC-KR 바이트(한글 2바이트, 90바이트 제한)처럼 화면마다 다른 규칙을 끼워 넣는다.",
        "useLimitedText 훅이 값과 판정(tooLong, canSubmit)을, LimitedTextarea 가 라벨, 카운터, 경고, ARIA 연결을 맡는다. 화면은 보내기 동작만 쓴다.",
        "세는 규칙이 순수 함수라 렌더 없이 단위 테스트할 수 있다.",
        "지금 과한 이유: 입력창 하나에 규칙 하나면 훅과 컴포넌트로 나눈 만큼 읽을 곳만 늘어난다.",
        "+ 로 바뀌는 조건: 같은 입력이 세 곳 이상 생기거나 서버와 같은 기준(바이트 수 등)으로 세야 할 때. 폼 전체를 관리해야 하면 react-hook-form + zod 에 카운터만 붙이고, 세는 규칙은 refine 으로 넣는다. z.string().max() 는 length 기준이다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "text.length 로 세면 무엇이 틀리나요?",
      answer:
        "JS 문자열의 length 는 UTF-16 코드 단위 수다. 한글 음절은 1이지만 이모지 대부분은 2이고, 피부색이 들어간 이모지는 4, 가족 이모지처럼 여러 이모지를 ZWJ 로 이은 것은 11까지 나온다. [...text] 는 코드 포인트를 세서 일반 이모지는 1이 되지만 이어 붙인 이모지는 여전히 여러 개다. 사용자가 보는 글자 단위는 Intl.Segmenter 의 grapheme 이다. 다만 서버가 length 나 바이트로 자른다면 클라이언트도 같은 기준으로 세야 한다. 기준을 서버와 맞추는 것이 먼저다.",
    },
    {
      question: "textarea 에 maxLength 를 주면 되지 않나요?",
      answer:
        "maxLength 는 그 이상 입력 자체를 막는다. 긴 글을 붙여넣으면 뒷부분이 조용히 잘리고 사용자는 그걸 모른다. 이 문제는 넘었을 때 경고를 보여 주고 보내기만 막으라는 요구라 맞지 않는다. 그리고 maxLength 도 UTF-16 코드 단위로 세서 이모지 문제가 그대로 있다. 서버 한도를 넘는 입력을 확실히 막아야 하는 곳이라면 경고와 함께 넉넉한 maxLength 를 안전장치로 둘 수는 있다.",
    },
    {
      question: "한글을 조합하는 중에는 글자 수가 어떻게 되나요?",
      answer:
        "조합 중인 글자도 onChange 로 들어온다. '안' 을 치는 동안 값이 ㅇ, 아, 안 순서로 바뀌고 셀 때는 계속 1자다. 카운트 표시에는 문제가 없다. 문제는 Enter 로 보내기를 처리할 때다. keydown 에서 event.nativeEvent.isComposing 을 확인하지 않으면 조합이 끝나기 전에 보내서 마지막 글자가 다음 입력에 남거나 두 번 보내진다. 이 답안은 textarea 라 Enter 가 줄바꿈이고 보내기는 버튼으로만 해서 해당하지 않는다.",
    },
    {
      question: "버튼을 비활성화하는 것과, 누르면 오류를 보여 주는 것 중 무엇이 낫나요?",
      answer:
        "입력이 하나이고 이유가 화면에 보이면 비활성화가 단순하다. 여기서는 글자 수와 경고가 이유를 보여 준다. 단점은 비활성화된 버튼은 Tab 으로 닿지 않아서, 스크린리더 사용자는 왜 못 누르는지 알기 어렵다는 점이다. 필드가 많은 폼에서는 버튼을 살려 두고 제출할 때 오류를 보여 주는 편이 낫다(가입 폼 문제처럼).",
    },
    {
      question: "글자 수를 렌더마다 세는데 useMemo 가 필요한가요?",
      answer:
        "필요 없다. 렌더는 text 가 바뀔 때 일어나고 그때는 어차피 다시 세야 하므로 useMemo 가 아낄 계산이 없다. 20자 남짓은 Segmenter 로 세도 측정하기 어려울 만큼 짧다. 수만 자를 다루는 편집기라면 그때 Profiler 로 재 보고, 세는 일을 useDeferredValue 로 미루는 쪽을 검토한다.",
    },
  ],
};
