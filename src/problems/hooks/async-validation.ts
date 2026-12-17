import type { Problem } from "../types";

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
  solution: `import { useEffect, useRef, useState } from "react";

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

  useEffect(() => {
    if (name.length < 3) return;
    let ignore = false;
    const id = setTimeout(() => {
      latestCheck.current(name).then(
        (ok) => {
          if (!ignore) setResult({ name, ok });
        },
        () => {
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
`,
};
