import type { Problem } from "../types";

const quick = `import { useState } from "react";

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
    // 실패하면 돌아갈 값을 누르기 전에 잡아 둔다.
    const before = { liked, count };
    const next = !liked;
    // 응답을 기다리지 않고 먼저 바꾼다.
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
      {/* 요청 중에는 막아서 요청이 겹치거나 응답 순서가 뒤바뀌는 일을 없앤다. */}
      <button onClick={onClick} disabled={pending}>
        {liked ? "좋아요 취소" : "좋아요"}
      </button>
      <span data-testid="count">{count}</span>
      {error && <p role="alert">요청에 실패했습니다</p>}
    </div>
  );
}
`;

const practical = `import { useState } from "react";

type Props = {
  toggleLike: (nextLiked: boolean) => Promise<void>;
  initialLiked?: boolean;
  initialCount?: number;
};

type Like = { liked: boolean; count: number };

// 좋아요와 수는 늘 함께 바뀌므로 한 객체로 둔다. 둘이 어긋난 상태가 생기지 않는다.
const toggled = (like: Like): Like => ({
  liked: !like.liked,
  count: like.count + (like.liked ? -1 : 1),
});

export default function App({ toggleLike, initialLiked = false, initialCount = 0 }: Props) {
  // 초기값은 처음 한 번만 쓴다. 다른 글로 바뀌면 부모가 key 를 바꿔 새로 마운트한다.
  const [like, setLike] = useState<Like>({ liked: initialLiked, count: initialCount });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function onClick() {
    const nextLiked = !like.liked;
    setLike(toggled);
    setPending(true);
    setError(false);
    try {
      await toggleLike(nextLiked);
    } catch {
      // 스냅샷으로 덮지 않고 한 번 더 뒤집는다. 그사이 다른 경로(실시간 갱신 등)로 수가
      // 바뀌었어도 그 변경을 지우지 않고 내가 더한 1 만 되돌린다.
      setLike(toggled);
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button onClick={onClick} disabled={pending}>
        {like.liked ? "좋아요 취소" : "좋아요"}
      </button>
      <span data-testid="count">{like.count}</span>
      {error && <p role="alert">요청에 실패했습니다</p>}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 요구사항을 모두 통과시켜야 할 때. 낙관적 업데이트의 기본 흐름(먼저 바꾸고, 실패하면 되돌리기)이 그대로 보인다.",
      points: [
        "누르는 순간 상태와 수를 바꾸고 나서 요청한다. 사용자는 응답 시간과 상관없이 바로 반응을 본다.",
        "누르기 전 값을 before 에 잡아 두고 실패하면 그 값으로 되돌린다.",
        "요청 중에는 버튼을 disabled 로 둔다. 요청이 하나뿐이라 응답 순서가 뒤바뀌거나 되돌리기가 겹칠 일이 없다.",
        "pending 은 finally 에서 끈다. 성공이든 실패든 버튼이 다시 켜진다.",
        "뺀 것: 그사이 다른 경로로 수가 바뀌는 경우. 면접에서는 '스냅샷으로 되돌리면 그 변경을 덮는다. 실무에서는 내가 바꾼 만큼만 되돌린다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "좋아요 수가 실시간 갱신이나 다른 탭처럼 다른 경로로도 바뀔 수 있을 때, 또는 '되돌릴 때 다른 변경을 지우지 않나요?'라는 질문이 나올 때.",
      points: [
        "좋아요 여부와 수를 한 객체로 둔다. 둘은 늘 함께 바뀌므로 한 번의 업데이트로 바꿔야 어긋난 화면이 없다.",
        "되돌릴 때 스냅샷으로 덮지 않고 같은 토글을 한 번 더 적용한다. 그사이 수가 다른 이유로 바뀌었어도 내가 더한 1 만 빠진다.",
        "업데이트는 모두 함수형(setLike(toggled))이다. 클로저에 잡힌 렌더 시점 값이 아니라 그 순간의 최신 값에서 계산한다.",
        "초기값 props 는 처음 한 번만 읽는다. 다른 글로 바뀔 때는 부모가 key 를 바꿔 새로 마운트하게 한다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "요청 중에 버튼을 막지 않으면 어떤 문제가 생기나요?",
      answer:
        "빠르게 두 번 누르면 true, false 요청이 함께 나가고 응답 순서는 보장되지 않는다. 서버에 늦게 도착한 요청이 최종 상태가 되어 화면과 달라질 수 있고, 첫 요청만 실패하면 두 번째의 낙관적 값 위에 첫 번째 되돌리기가 덮인다. 막지 않으려면 요청을 순서대로 줄 세우거나, 누를 때마다 화면만 바꾸고 마지막 상태 하나만 디바운스해서 보낸다.",
    },
    {
      question: "실패했을 때 before 스냅샷으로 되돌리면 무엇이 문제인가요?",
      answer:
        "요청 중에 다른 경로로 수가 바뀌면(웹소켓으로 다른 사람의 좋아요가 들어옴) 스냅샷이 그 변경까지 지운다. 10 에서 내가 눌러 11, 그사이 다른 사람 덕에 12 가 됐는데 실패하면 10 으로 돌아간다. 내가 한 변경의 반대(한 번 더 토글, -1)를 적용하면 11 이 되어 맞다.",
    },
    {
      question: "initialCount props 가 바뀌면(다른 게시글로 이동) 화면이 따라가나요?",
      answer:
        "따라가지 않는다. useState 는 초기값을 첫 마운트에만 쓴다. 가장 간단한 해법은 부모가 <App key={postId} /> 처럼 key 를 줘서 글이 바뀌면 새로 마운트하는 것이다. props 를 이펙트로 state 에 복사하면 한 번 옛 값으로 그린 뒤 다시 그리고, 요청 중인 낙관적 값도 덮어쓴다.",
    },
    {
      question: "React 19 의 useOptimistic 을 쓰면 무엇이 달라지나요?",
      answer:
        "되돌리기를 직접 쓰지 않는다. 낙관적 값은 액션(transition)이 진행되는 동안에만 보이고, 끝나면 그때의 확정 state 로 돌아간다. 성공하면 확정 state 를 바꾸고 실패하면 그냥 두면 된다. 대신 낙관적 업데이트는 transition 이나 액션 안에서 불러야 하고, await 뒤의 setState 는 startTransition 으로 다시 감싸야 같은 액션에 묶인다는 규칙이 있다.",
    },
    {
      question: "실무라면 TanStack Query 로 하지 않나요?",
      answer:
        "서버 데이터가 캐시에 있다면 그렇다. useMutation 의 onMutate 에서 캐시를 먼저 바꾸고 이전 값을 돌려주면, onError 에서 그 값으로 되돌리고 onSettled 에서 무효화해 서버 값으로 다시 맞춘다. 목록 화면과 상세 화면이 같은 좋아요 수를 보여 줄 때 둘 다 함께 바뀐다. 컴포넌트 하나의 상태라면 지금 답안으로 충분하다.",
    },
  ],
};
