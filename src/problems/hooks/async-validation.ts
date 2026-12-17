import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

type Props = {
  checkUsername: (name: string) => Promise<boolean>;
  onSubmit: (name: string) => void;
};

export default function App({ checkUsername, onSubmit }: Props) {
  const [name, setName] = useState("");
  // 결과를 어떤 값에 대한 것인지와 함께 저장한다. 값이 바뀌는 순간 옛 결과는 쓰이지 않는다.
  const [result, setResult] = useState<{ name: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (name.length < 3) return;
    let ignore = false;
    // 입력이 500ms 멈춰야 묻는다. 그 전에 또 입력하면 정리 함수가 타이머를 지운다.
    const id = setTimeout(() => {
      checkUsername(name).then((ok) => {
        // 그사이 입력이 바뀌었으면 늦게 온 결과는 버린다.
        if (!ignore) setResult({ name, ok });
      });
    }, 500);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [name, checkUsername]);

  const checked = result !== null && result.name === name ? result : null;
  const message =
    name === ""
      ? ""
      : name.length < 3
        ? "3자 이상 입력하세요"
        : checked === null
          ? "확인 중..."
          : checked.ok
            ? "사용 가능한 아이디입니다"
            : "이미 사용 중인 아이디입니다";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(name);
      }}
    >
      <input placeholder="아이디" value={name} onChange={(e) => setName(e.target.value)} />
      <p data-testid="message">{message}</p>
      <button type="submit" disabled={checked?.ok !== true}>
        가입
      </button>
    </form>
  );
}
`;

const practical = `import { useEffect, useId, useRef, useState } from "react";

type Props = {
  checkUsername: (name: string) => Promise<boolean>;
  onSubmit: (name: string) => void;
};

export default function App({ checkUsername, onSubmit }: Props) {
  const [name, setName] = useState("");
  // 결과를 어떤 값에 대한 것인지와 함께 저장하면 값이 바뀌는 순간 옛 결과를 쓰지 않는다.
  // ok 가 null 이면 확인하지 못한 것(요청 실패)이다.
  const [result, setResult] = useState<{ name: string; ok: boolean | null } | null>(null);
  // 부모가 인라인 함수를 넘겨도 렌더마다 타이머가 다시 시작되지 않도록 최신 함수를 ref 에 둔다.
  const latestCheck = useRef(checkUsername);
  useEffect(() => {
    latestCheck.current = checkUsername;
  });
  const messageId = useId();

  useEffect(() => {
    if (name.length < 3) return;
    let ignore = false;
    const id = setTimeout(() => {
      latestCheck.current(name).then(
        (ok) => {
          if (!ignore) setResult({ name, ok });
        },
        () => {
          // 실패를 처리하지 않으면 '확인 중...'에서 영원히 멈춘다.
          if (!ignore) setResult({ name, ok: null });
        }
      );
    }, 500);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [name]);

  const checked = result !== null && result.name === name ? result : null;
  const available = checked?.ok === true;
  const message =
    name === ""
      ? ""
      : name.length < 3
        ? "3자 이상 입력하세요"
        : checked === null
          ? "확인 중..."
          : checked.ok === null
            ? "확인하지 못했습니다. 다시 입력해 주세요"
            : checked.ok
              ? "사용 가능한 아이디입니다"
              : "이미 사용 중인 아이디입니다";
  // 확인이 끝났는데 쓸 수 없는 값일 때만 틀렸다고 알린다. 입력 중에는 알리지 않는다.
  const invalid = name.length > 0 && (name.length < 3 || checked?.ok === false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // 버튼이 꺼져 있으면 Enter 로도 제출되지 않지만, 제출 경로가 늘어도 안전하게 한 번 더 막는다.
        if (!available) return;
        onSubmit(name);
      }}
    >
      <input
        aria-label="아이디"
        placeholder="아이디"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-describedby={messageId}
        aria-invalid={invalid}
      />
      {/* 안내 문구가 바뀌면 스크린 리더가 입력을 방해하지 않고 읽는다. */}
      <p id={messageId} data-testid="message" aria-live="polite">
        {message}
      </p>
      <button type="submit" disabled={!available}>
        가입
      </button>
    </form>
  );
}
`;

const scalable = `import { useEffect, useRef, useState } from "react";

type Validation =
  | { state: "empty" }
  | { state: "invalid"; message: string }
  | { state: "checking" }
  | { state: "available" }
  | { state: "taken" }
  | { state: "failed" };

type Options = {
  /** 서버에 묻기 전의 동기 규칙. 틀리면 안내 문구, 맞으면 null 을 돌려준다. */
  rule?: (value: string) => string | null;
  /** 서버에 묻는 함수. 쓸 수 있으면 true. */
  check: (value: string) => Promise<boolean>;
  delay?: number;
};

type Result = { value: string; outcome: "available" | "taken" | "failed" };

// 아이디, 닉네임, 이메일처럼 '규칙 확인 뒤 서버에 중복 확인'하는 필드가 같은 훅을 쓴다.
export function useAsyncValidation(value: string, { rule, check, delay = 500 }: Options): Validation {
  const [result, setResult] = useState<Result | null>(null);
  const latestCheck = useRef(check);
  useEffect(() => {
    latestCheck.current = check;
  });

  const ruleMessage = value === "" || rule === undefined ? null : rule(value);
  const askServer = value !== "" && ruleMessage === null;

  useEffect(() => {
    if (!askServer) return;
    let ignore = false;
    const id = setTimeout(() => {
      latestCheck.current(value).then(
        (ok) => {
          if (!ignore) setResult({ value, outcome: ok ? "available" : "taken" });
        },
        () => {
          if (!ignore) setResult({ value, outcome: "failed" });
        }
      );
    }, delay);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [value, askServer, delay]);

  if (value === "") return { state: "empty" };
  if (ruleMessage !== null) return { state: "invalid", message: ruleMessage };
  if (result === null || result.value !== value) return { state: "checking" };
  return { state: result.outcome };
}

const MESSAGES = {
  checking: "확인 중...",
  available: "사용 가능한 아이디입니다",
  taken: "이미 사용 중인 아이디입니다",
  failed: "확인하지 못했습니다. 다시 입력해 주세요",
};

const usernameRule = (value: string) => (value.length < 3 ? "3자 이상 입력하세요" : null);

type Props = {
  checkUsername: (name: string) => Promise<boolean>;
  onSubmit: (name: string) => void;
};

export default function App({ checkUsername, onSubmit }: Props) {
  const [name, setName] = useState("");
  const validation = useAsyncValidation(name, { rule: usernameRule, check: checkUsername });
  const message =
    validation.state === "empty"
      ? ""
      : validation.state === "invalid"
        ? validation.message
        : MESSAGES[validation.state];
  const available = validation.state === "available";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (available) onSubmit(name);
      }}
    >
      <input aria-label="아이디" placeholder="아이디" value={name} onChange={(e) => setName(e.target.value)} />
      <p data-testid="message" aria-live="polite">
        {message}
      </p>
      <button type="submit" disabled={!available}>
        가입
      </button>
    </form>
  );
}
`;

export const asyncValidation: Problem = {
  id: "async-validation",
  title: "아이디 중복 확인 (비동기 검증)",
  category: "폼",
  minutes: 25,
  summary: "입력이 멈추면 서버에 아이디 사용 가능 여부를 묻고, 결과에 따라 가입 버튼을 켜고 끈다.",
  requirements: [
    "App 은 checkUsername(name) 과 onSubmit(name) 을 props 로 받는다. checkUsername 은 사용 가능하면 true 로 resolve 되는 Promise 를 돌려준다.",
    'placeholder 가 "아이디" 인 입력창과 "가입" 버튼이 있고, 안내 문구는 data-testid="message" 요소에 보여 준다.',
    '입력이 비어 있으면 문구는 빈 문자열이다. 1~2자이면 바로 "3자 이상 입력하세요" 를 보여 주고 checkUsername 을 호출하지 않는다.',
    '3자 이상이면 입력이 500ms 동안 멈춘 뒤 checkUsername(현재 값) 을 한 번 호출한다. 입력한 때부터 결과가 올 때까지 문구는 "확인 중..." 이다.',
    '결과가 true 면 "사용 가능한 아이디입니다", false 면 "이미 사용 중인 아이디입니다" 를 보여 준다.',
    "늦게 도착한 이전 입력의 결과는 무시한다.",
    '"가입" 버튼은 지금 입력값이 사용 가능하다고 확인됐을 때만 켜진다. 누르면(폼 제출) onSubmit(아이디) 를 호출한다.',
  ],
  starter: `import { useState } from "react";

type Props = {
  checkUsername: (name: string) => Promise<boolean>;
  onSubmit: (name: string) => void;
};

export default function App({ checkUsername, onSubmit }: Props) {
  const [name, setName] = useState("");

  return (
    <form>
      <input placeholder="아이디" value={name} onChange={(e) => setName(e.target.value)} />
      <p data-testid="message"></p>
      <button type="submit">가입</button>
    </form>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

// 요청마다 테스트가 원하는 때에 답할 수 있게 한다.
function server() {
  const pending: ((ok: boolean) => void)[] = [];
  const checkUsername = fn((name: string) => new Promise<boolean>((resolve) => pending.push(resolve)));
  const answer = (index: number, ok: boolean) => act(async () => pending[index](ok));
  return { checkUsername, answer };
}

const type = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("아이디"), { target: { value } });
const wait = (ms: number) => act(() => advanceTimers(ms));
const message = () => screen.getByTestId("message").textContent;
const submit = () => screen.getByRole("button", { name: "가입" }) as HTMLButtonElement;

test("2자 이하이면 바로 안내하고 서버에 묻지 않는다", () => {
  useFakeTimers();
  const { checkUsername } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  expect(message()).toBe("");
  type("ab");
  expect(message()).toBe("3자 이상 입력하세요");
  wait(1000);
  expect(checkUsername).toHaveBeenCalledTimes(0);
  expect(submit().disabled).toBe(true);
});

test("입력이 500ms 멈춘 뒤 마지막 값으로 한 번 묻는다", () => {
  useFakeTimers();
  const { checkUsername } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  type("kim");
  expect(message()).toBe("확인 중...");
  wait(300);
  type("kimc");
  wait(499);
  expect(checkUsername).toHaveBeenCalledTimes(0);
  wait(1);
  expect(checkUsername).toHaveBeenCalledTimes(1);
  expect(checkUsername).toHaveBeenCalledWith("kimc");
  expect(message()).toBe("확인 중...");
});

test("사용 가능하면 안내하고 가입 버튼이 켜진다", async () => {
  useFakeTimers();
  const { checkUsername, answer } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  type("kimc");
  expect(submit().disabled).toBe(true);
  wait(500);
  await answer(0, true);
  expect(message()).toBe("사용 가능한 아이디입니다");
  expect(submit().disabled).toBe(false);
});

test("이미 사용 중이면 안내하고 가입 버튼은 꺼져 있다", async () => {
  useFakeTimers();
  const { checkUsername, answer } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  type("admin");
  wait(500);
  await answer(0, false);
  expect(message()).toBe("이미 사용 중인 아이디입니다");
  expect(submit().disabled).toBe(true);
});

test("늦게 온 이전 결과는 무시한다", async () => {
  useFakeTimers();
  const { checkUsername, answer } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  type("aaa");
  wait(500);
  type("bbb");
  wait(500);
  await answer(1, true);
  await answer(0, false);
  expect(message()).toBe("사용 가능한 아이디입니다");
  expect(submit().disabled).toBe(false);
});

test("확인된 뒤 다시 입력하면 다시 확인할 때까지 가입 버튼이 꺼진다", async () => {
  useFakeTimers();
  const { checkUsername, answer } = server();
  render(<App checkUsername={checkUsername} onSubmit={fn()} />);
  type("kimc");
  wait(500);
  await answer(0, true);
  type("kimch");
  expect(message()).toBe("확인 중...");
  expect(submit().disabled).toBe(true);
});

test("가입을 누르면 onSubmit 에 아이디를 넘긴다", async () => {
  useFakeTimers();
  const { checkUsername, answer } = server();
  const onSubmit = fn();
  render(<App checkUsername={checkUsername} onSubmit={onSubmit} />);
  type("kimc");
  wait(500);
  await answer(0, true);
  fireEvent.click(submit());
  expect(onSubmit).toHaveBeenCalledWith("kimc");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 디바운스, 경쟁 상태, 버튼 상태를 모두 통과시켜야 할 때.",
      points: [
        "디바운스와 요청을 이펙트 하나에 둔다. 정리 함수가 타이머를 지우고 ignore 를 켜서, 500ms 안의 재입력은 요청을 막고 늦게 온 이전 응답은 버린다.",
        "결과를 '어떤 아이디에 대한 결과인지'와 함께 저장한다. 다시 입력하는 순간 결과의 name 이 달라져서, 따로 초기화하지 않아도 '확인 중...'이 되고 버튼이 꺼진다.",
        "문구와 버튼 상태는 저장하지 않고 name 과 result 에서 계산한다. 상태가 둘뿐이라 어긋날 일이 없다.",
        "뺀 것: 요청 실패 처리와 부모가 인라인 함수를 넘기는 경우. 실패하면 '확인 중...'에서 멈추고, checkUsername 이 렌더마다 바뀌면 타이머가 계속 다시 시작된다. 면접에서는 이 두 가지를 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "가입 폼처럼 실제로 쓰일 화면이라 서버 실패, 부모의 인라인 함수, 스크린 리더까지 챙겨야 할 때.",
      points: [
        "요청이 실패하면 '확인하지 못했습니다'를 보여 준다. 실패를 처리하지 않으면 사용자는 '확인 중...'만 보며 기다린다.",
        "checkUsername 은 ref 로 최신 것을 읽고 deps 는 name 하나다. 부모가 인라인 함수를 넘겨도 렌더마다 500ms 가 다시 시작되지 않는다.",
        "안내 문구를 aria-live=\"polite\" 와 aria-describedby 로 입력창에 묶고, 쓸 수 없는 값이면 aria-invalid 를 켠다. 화면을 못 봐도 결과를 듣는다.",
        "제출 핸들러에서도 사용 가능 여부를 한 번 더 확인한다. 버튼이 꺼져 있으면 Enter 로도 제출되지 않지만, 제출 경로가 늘어도 안전하다.",
        "확인과 가입 사이에 다른 사람이 같은 아이디를 가져갈 수 있다. 최종 판단은 가입 API 의 응답(중복 오류)이다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "아이디, 닉네임, 이메일처럼 '규칙 확인 뒤 서버 중복 확인'을 하는 필드가 여러 개일 때.",
      points: [
        "useAsyncValidation 훅이 디바운스, 경쟁 상태, 실패 처리를 맡고 상태를 유니온 하나로 돌려준다. 화면은 상태별 문구만 정한다.",
        "동기 규칙(rule)을 먼저 확인하고, 통과한 값만 서버에 묻는다. 규칙과 문구는 필드마다 다르게 넘긴다.",
        "결과를 값과 함께 저장하는 방식은 그대로라 늦은 응답과 재입력 처리가 훅 안에 한 번만 있다.",
        "지금 과한 이유: 필드가 하나라서 옵션 객체, 유니온 타입, 문구 표가 늘린 코드만큼 다시 쓰이지 않는다.",
        "+ 로 바뀌는 조건: 비동기 검증 필드가 둘 이상이거나 폼 전체 제출 상태와 묶어야 할 때. 그 단계면 react-hook-form 의 validate 와 zod 스키마로 옮기고, 디바운스만 직접 붙인다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "ignore 플래그만 있으면 되지, 결과에 name 을 함께 저장하는 이유는?",
      answer:
        "ignore 는 늦게 온 응답을 막을 뿐이다. 'kimc' 가 사용 가능으로 확인된 뒤 'kimch' 를 입력하면 새 결과가 오기 전 500ms 넘게 옛 결과(true)가 state 에 남아 있어서, 확인하지 않은 값으로 가입 버튼이 켜진다. 결과에 name 을 붙이면 지금 입력과 다를 때 쓰지 않으므로 자동으로 '확인 중'이 된다. onChange 에서 결과를 지우는 방법도 되지만, 값이 바뀌는 경로마다 지우는 코드를 잊지 않아야 한다.",
    },
    {
      question: "버튼이 disabled 인데 입력창에서 Enter 를 누르면 제출되지 않나요?",
      answer:
        "되지 않는다. HTML 의 암묵적 제출은 폼의 기본 버튼(첫 submit 버튼)이 disabled 면 일어나지 않는다. 다만 submit 버튼이 없는 폼은 입력창이 하나일 때 Enter 로 제출되는 등 규칙이 복잡해서, 실무 품질 답안처럼 제출 핸들러에서도 확인한다. 그리고 확인 뒤 가입 전에 아이디가 선점될 수 있으므로 서버의 가입 응답이 최종 판단이다.",
    },
    {
      question: "checkUsername 을 deps 에 넣지 않고 ref 로 읽는 이유는? useEffectEvent 는요?",
      answer:
        "부모가 checkUsername={(n) => api.check(n)} 처럼 인라인 함수를 넘기면 렌더마다 새 함수라, deps 에 넣으면 부모가 렌더될 때마다 타이머가 처음부터 다시 시작된다. 요청을 다시 해야 하는 기준은 name 이므로 deps 는 name 만 두고 함수는 최신 것을 ref 로 읽는다. React 19.2 이상이면 useEffectEvent 로 감싼 함수가 같은 역할을 하고 의도가 더 잘 드러난다.",
    },
    {
      question: "이전 요청을 AbortController 로 취소하면 더 좋지 않나요?",
      answer:
        "checkUsername 이 signal 을 받는다면 그렇다. 정리 함수에서 abort 하면 떠난 아이디의 요청이 서버에서도 끊겨 부하가 준다. 이때 취소된 요청은 AbortError 로 reject 되므로 실패 문구를 띄우지 않게 구분해야 한다. 지금 함수는 signal 을 받지 않아서 ignore 로 응답만 버린다.",
    },
    {
      question: "'kim' 을 지웠다가 다시 'kim' 을 치면 또 서버에 묻나요?",
      answer:
        "묻는다. 결과를 마지막 하나만 저장하기 때문이다. 아이디별 결과를 Map 이나 객체 state 로 모아 두면 이미 확인한 아이디는 바로 보여 줄 수 있고, 늦게 온 응답도 그 아이디 칸에 들어갈 뿐이라 경쟁 상태가 구조적으로 사라진다. 대신 그사이 다른 사람이 가져간 아이디도 '사용 가능'으로 보이므로 짧은 유효 시간을 두고, 가입 응답을 최종 판단으로 삼는다.",
    },
  ],
};
