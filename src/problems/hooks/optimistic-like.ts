import type { Problem } from "../types";

export const optimisticLike: Problem = {
  id: "optimistic-like",
  title: "낙관적 업데이트 좋아요 버튼",
  category: "이펙트와 비동기",
  minutes: 20,
  summary: "응답을 기다리지 않고 먼저 화면을 바꾸고, 실패하면 되돌리는 좋아요 버튼을 만든다.",
  requirements: [
    "App 은 toggleLike(nextLiked) 를 props 로 받는다. Promise 를 돌려주고 실패하면 reject 한다. initialLiked(기본 false), initialCount(기본 0) 도 받는다.",
    'data-testid="count" 에 좋아요 수를 표시한다. 버튼 이름은 좋아요 전이면 "좋아요", 좋아요 상태면 "좋아요 취소" 다.',
    "버튼을 누르면 응답을 기다리지 않고 바로 상태와 수(±1)를 바꾸고, toggleLike 를 바뀐 상태(true 또는 false)로 호출한다.",
    "요청이 끝날 때까지 버튼을 disabled 로 둔다.",
    '실패하면 누르기 전 상태와 수로 되돌리고 role="alert" 요소에 "요청에 실패했습니다" 를 보여 준다.',
    "다시 누르면 오류 문구는 사라진다.",
  ],
  starter: `type Props = {
  toggleLike: (nextLiked: boolean) => Promise<void>;
  initialLiked?: boolean;
  initialCount?: number;
};

export default function App({ toggleLike, initialLiked = false, initialCount = 0 }: Props) {
  return (
    <div>
      <button>{initialLiked ? "좋아요 취소" : "좋아요"}</button>
      <span data-testid="count">{initialCount}</span>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

// 테스트가 원하는 때에 성공 / 실패시킬 수 있는 요청이다.
function server() {
  const pending: { resolve: () => void; reject: (e: Error) => void }[] = [];
  const toggleLike = fn(
    (next: boolean) => new Promise<void>((resolve, reject) => pending.push({ resolve, reject }))
  );
  const succeed = () => act(async () => pending.shift()!.resolve());
  const fail = () => act(async () => pending.shift()!.reject(new Error("x")));
  return { toggleLike, succeed, fail };
}

const count = () => screen.getByTestId("count").textContent;
const button = () => screen.getByRole("button") as HTMLButtonElement;

test("처음 상태와 수를 보여 준다", () => {
  const { toggleLike } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  expect(count()).toBe("10");
  expect(button().textContent).toBe("좋아요");
});

test("누르면 응답 전에 바로 바뀌고 toggleLike(true) 를 호출한다", () => {
  const { toggleLike } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  fireEvent.click(button());
  expect(count()).toBe("11");
  expect(button().textContent).toBe("좋아요 취소");
  expect(toggleLike).toHaveBeenCalledWith(true);
});

test("성공하면 바뀐 상태를 유지하고 버튼이 다시 켜진다", async () => {
  const { toggleLike, succeed } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  fireEvent.click(button());
  await succeed();
  expect(count()).toBe("11");
  expect(button().disabled).toBe(false);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("요청 중에는 버튼이 꺼져 있어 두 번 요청하지 않는다", () => {
  const { toggleLike } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  fireEvent.click(button());
  expect(button().disabled).toBe(true);
  fireEvent.click(button());
  expect(toggleLike).toHaveBeenCalledTimes(1);
  expect(count()).toBe("11");
});

test("실패하면 되돌리고 오류를 보여 준다", async () => {
  const { toggleLike, fail } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  fireEvent.click(button());
  await fail();
  expect(count()).toBe("10");
  expect(button().textContent).toBe("좋아요");
  expect(screen.getByRole("alert").textContent).toBe("요청에 실패했습니다");
});

test("좋아요 취소도 낙관적으로 바꾸고 실패하면 되돌린다", async () => {
  const { toggleLike, fail } = server();
  render(<App toggleLike={toggleLike} initialLiked initialCount={5} />);
  expect(button().textContent).toBe("좋아요 취소");
  fireEvent.click(button());
  expect(count()).toBe("4");
  expect(toggleLike).toHaveBeenCalledWith(false);
  await fail();
  expect(count()).toBe("5");
  expect(button().textContent).toBe("좋아요 취소");
});

test("다시 누르면 오류 문구가 사라진다", async () => {
  const { toggleLike, fail } = server();
  render(<App toggleLike={toggleLike} initialCount={10} />);
  fireEvent.click(button());
  await fail();
  fireEvent.click(button());
  expect(screen.queryByRole("alert")).toBeNull();
  expect(count()).toBe("11");
});
`,
  solution: `import { useState } from "react";

type Props = {
  toggleLike: (nextLiked: boolean) => Promise<void>;
  initialLiked?: boolean;
  initialCount?: number;
};

export default function App({ toggleLike, initialLiked = false, initialCount = 0 }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function onClick() {
    const before = { liked, count };
    const next = !liked;
    setLiked(next);
    setCount(count + (next ? 1 : -1));
    setPending(true);
    setError(false);
    try {
      await toggleLike(next);
    } catch {
      setLiked(before.liked);
      setCount(before.count);
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button onClick={onClick} disabled={pending}>
        {liked ? "좋아요 취소" : "좋아요"}
      </button>
      <span data-testid="count">{count}</span>
      {error && <p role="alert">요청에 실패했습니다</p>}
    </div>
  );
}
`,
};
