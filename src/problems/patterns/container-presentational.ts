import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

export type User = { id: number; name: string };
export type Status = "loading" | "error" | "success";
export type FetchUsers = (teamId: string, signal: AbortSignal) => Promise<User[]>;

type ViewProps = { status: Status; users: User[]; onRetry: () => void };

// Pure view: props in, markup out. Every state can be rendered without a network.
export function UserListView({ status, users, onRetry }: ViewProps) {
  if (status === "loading") return <p role="status">불러오는 중...</p>;
  if (status === "error") {
    return (
      <div role="alert">
        <p>불러오지 못했습니다</p>
        <button type="button" onClick={onRetry}>
          다시 시도
        </button>
      </div>
    );
  }
  if (users.length === 0) return <p>사용자가 없습니다</p>;
  return (
    <ul aria-label="사용자 목록">
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}

type Result = { key: string; status: "error" | "success"; users: User[] };

const keyOf = (teamId: string, attempt: number) => teamId + ":" + attempt;

export function UserListContainer({ teamId, fetchUsers }: { teamId: string; fetchUsers: FetchUsers }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const key = keyOf(teamId, attempt);
    fetchUsers(teamId, controller.signal).then(
      // A fake or slow fetch may ignore the signal, so check it before writing state.
      (users) => {
        if (!controller.signal.aborted) setResult({ key, status: "success", users });
      },
      () => {
        if (!controller.signal.aborted) setResult({ key, status: "error", users: [] });
      }
    );
    return () => controller.abort();
  }, [teamId, attempt, fetchUsers]);

  // Loading is derived: a result for another request means this one is still pending.
  // No setState("loading") inside the effect.
  const current = result && result.key === keyOf(teamId, attempt) ? result : null;

  return (
    <UserListView
      status={current ? current.status : "loading"}
      users={current ? current.users : []}
      onRetry={() => setAttempt((n) => n + 1)}
    />
  );
}

const DEMO_USERS: User[] = [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
];

// Stands in for the real API so the preview works without a server.
const demoFetchUsers: FetchUsers = async () => DEMO_USERS;

export default function App() {
  return <UserListContainer teamId="design" fetchUsers={demoFetchUsers} />;
}
`;

const practical = `import { useEffect, useState } from "react";

export type User = { id: number; name: string };
export type Status = "loading" | "error" | "success";
export type FetchUsers = (teamId: string, signal: AbortSignal) => Promise<User[]>;

type ViewProps = { status: Status; users: User[]; onRetry: () => void };

export function UserListView({ status, users, onRetry }: ViewProps) {
  if (status === "loading") return <p role="status">불러오는 중...</p>;
  if (status === "error") {
    return (
      <div role="alert">
        <p>불러오지 못했습니다</p>
        <button type="button" onClick={onRetry}>
          다시 시도
        </button>
      </div>
    );
  }
  if (users.length === 0) return <p>사용자가 없습니다</p>;
  return (
    <ul aria-label="사용자 목록">
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}

type Result = { key: string; status: "error" | "success"; users: User[] };

const keyOf = (teamId: string, attempt: number) => teamId + ":" + attempt;

// The data half lives in a hook today; the "container" is just the glue below.
// Swapping this for TanStack Query later touches only this function.
export function useUsers(teamId: string, fetchUsers: FetchUsers) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const key = keyOf(teamId, attempt);
    fetchUsers(teamId, controller.signal).then(
      (users) => {
        if (!controller.signal.aborted) setResult({ key, status: "success", users });
      },
      () => {
        if (!controller.signal.aborted) setResult({ key, status: "error", users: [] });
      }
    );
    return () => controller.abort();
    // fetchUsers is a dependency: callers pass a stable function (module constant or
    // useCallback), or every parent render would refetch.
  }, [teamId, attempt, fetchUsers]);

  const current = result && result.key === keyOf(teamId, attempt) ? result : null;

  return {
    status: current ? current.status : ("loading" as const),
    users: current ? current.users : [],
    retry: () => setAttempt((n) => n + 1),
  };
}

export function UserListContainer({ teamId, fetchUsers }: { teamId: string; fetchUsers: FetchUsers }) {
  const { status, users, retry } = useUsers(teamId, fetchUsers);
  return <UserListView status={status} users={users} onRetry={retry} />;
}

const DEMO_USERS: User[] = [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
];

const demoFetchUsers: FetchUsers = async () => DEMO_USERS;

export default function App() {
  return <UserListContainer teamId="design" fetchUsers={demoFetchUsers} />;
}
`;

export const containerPresentational: Problem = {
  id: "pattern-container-presentational",
  title: "컨테이너 / 프레젠테이셔널 분리",
  category: "디자인 패턴",
  minutes: 20,
  summary: "데이터를 가져오는 컨테이너와 props 만 받아 그리는 뷰를 나누고, 뷰는 네트워크 없이 모든 상태를 그릴 수 있게 한다.",
  requirements: [
    'User({ id: number; name: string }) 와 Status("loading" | "error" | "success") 타입을 export 한다.',
    "UserListView 를 export 한다. props 는 { status, users, onRetry } 이고, 데이터를 가져오지 않고 props 만으로 그린다.",
    'status 가 "loading" 이면 role="status" 요소에 "불러오는 중..." 을 보여 준다. "error" 면 role="alert" 요소 안에 "불러오지 못했습니다" 와 "다시 시도" 버튼을 보여 주고, 버튼을 누르면 onRetry 를 부른다.',
    '"success" 인데 users 가 비어 있으면 "사용자가 없습니다" 를 보여 준다. 아니면 ul(aria-label="사용자 목록") 안에 사용자마다 이름만 담은 li 를 그린다.',
    "UserListContainer 를 export 한다. props 는 { teamId: string, fetchUsers: (teamId, signal: AbortSignal) => Promise<User[]> } 이다. 마운트되거나 teamId 가 바뀌면 fetchUsers(teamId, signal) 을 부르고, 결과를 UserListView 로 그린다. 기다리는 동안은 loading, 실패하면 error 다.",
    '"다시 시도" 를 누르면 loading 으로 돌아가 fetchUsers 를 다시 부른다.',
    "teamId 가 바뀌거나 언마운트되면 이전 요청의 signal 을 abort 하고, 이전 요청이 나중에 끝나도 그 결과는 화면에 반영하지 않는다(fetchUsers 가 signal 을 무시해도).",
    "App(default export) 은 데모용 fetchUsers 로 UserListContainer 를 그린다.",
  ],
  reference: {
    label: "Dan Abramov: Presentational and Container Components (2019 갱신 주석 포함)",
    url: "https://medium.com/@dan_abramov/smart-and-dumb-components-7ca2f9a7c7d0",
  },
  starter: `export type User = { id: number; name: string };
export type Status = "loading" | "error" | "success";
export type FetchUsers = (teamId: string, signal: AbortSignal) => Promise<User[]>;

type ViewProps = { status: Status; users: User[]; onRetry: () => void };

export function UserListView({ status, users, onRetry }: ViewProps) {
  // TODO: loading / error / empty / list
  return null;
}

export function UserListContainer({ teamId, fetchUsers }: { teamId: string; fetchUsers: FetchUsers }) {
  // TODO: fetch, handle races, render UserListView
  return <UserListView status="loading" users={[]} onRetry={() => {}} />;
}

const demoFetchUsers: FetchUsers = async () => [
  { id: 1, name: "김철수" },
  { id: 2, name: "이영희" },
];

export default function App() {
  return <UserListContainer teamId="design" fetchUsers={demoFetchUsers} />;
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App, { UserListView, UserListContainer } from "./App";
import type { User } from "./App";

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (error: unknown) => void };

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  // Marks the promise handled so a starter that never awaits it does not crash the run.
  promise.catch(() => {});
  return { promise, resolve, reject };
}

type Call = { teamId: string; signal: AbortSignal; d: Deferred<User[]> };

function fakeFetch() {
  const calls: Call[] = [];
  const fetchUsers = (teamId: string, signal: AbortSignal) => {
    const d = deferred<User[]>();
    calls.push({ teamId, signal, d });
    return d.promise;
  };
  return { calls, fetchUsers };
}

const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const noop = () => {};

test("View: loading 이면 불러오는 중만 보인다", () => {
  render(<UserListView status="loading" users={[]} onRetry={noop} />);
  expect(screen.getByRole("status").textContent).toBe("불러오는 중...");
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

test("View: error 면 alert 와 다시 시도 버튼, 누르면 onRetry", () => {
  const onRetry = fn();
  render(<UserListView status="error" users={[]} onRetry={onRetry} />);
  expect(screen.getByRole("alert").textContent).toContain("불러오지 못했습니다");
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test("View: 성공인데 비어 있으면 사용자가 없습니다, 있으면 목록", () => {
  const { rerender } = render(<UserListView status="success" users={[]} onRetry={noop} />);
  expect(screen.getByText("사용자가 없습니다")).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  rerender(<UserListView status="success" users={[{ id: 1, name: "김철수" }, { id: 2, name: "이영희" }]} onRetry={noop} />);
  expect(screen.getByRole("list", { name: "사용자 목록" })).toBeTruthy();
  expect(names()).toEqual(["김철수", "이영희"]);
});

test("Container: teamId 와 signal 로 부르고, 기다리는 동안 loading, 끝나면 목록", async () => {
  const { calls, fetchUsers } = fakeFetch();
  render(<UserListContainer teamId="a" fetchUsers={fetchUsers} />);
  expect(screen.getByRole("status").textContent).toBe("불러오는 중...");
  expect(calls).toHaveLength(1);
  expect(calls[0].teamId).toBe("a");
  expect(calls[0].signal.aborted).toBe(false);
  await act(async () => calls[0].d.resolve([{ id: 1, name: "김철수" }]));
  expect(names()).toEqual(["김철수"]);
  expect(screen.queryByRole("status")).toBeNull();
});

test("Container: 실패하면 error, 다시 시도하면 loading 후 다시 부른다", async () => {
  const { calls, fetchUsers } = fakeFetch();
  render(<UserListContainer teamId="a" fetchUsers={fetchUsers} />);
  await act(async () => calls[0].d.reject(new Error("500")));
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(screen.getByRole("status").textContent).toBe("불러오는 중...");
  expect(calls).toHaveLength(2);
  await act(async () => calls[1].d.resolve([]));
  expect(screen.getByText("사용자가 없습니다")).toBeTruthy();
});

test("Container: teamId 가 바뀌면 이전 요청을 abort 하고 늦게 온 결과는 버린다", async () => {
  const { calls, fetchUsers } = fakeFetch();
  const { rerender } = render(<UserListContainer teamId="a" fetchUsers={fetchUsers} />);
  rerender(<UserListContainer teamId="b" fetchUsers={fetchUsers} />);
  expect(calls.map((c) => c.teamId)).toEqual(["a", "b"]);
  expect(calls[0].signal.aborted).toBe(true);
  expect(calls[1].signal.aborted).toBe(false);
  await act(async () => calls[1].d.resolve([{ id: 2, name: "B팀원" }]));
  // The fake ignores the signal, so the stale response still arrives.
  await act(async () => calls[0].d.resolve([{ id: 1, name: "A팀원" }]));
  expect(names()).toEqual(["B팀원"]);
});

test("Container: 언마운트하면 진행 중인 요청을 abort 한다", async () => {
  const { calls, fetchUsers } = fakeFetch();
  const { unmount } = render(<UserListContainer teamId="a" fetchUsers={fetchUsers} />);
  unmount();
  expect(calls[0].signal.aborted).toBe(true);
  await act(async () => calls[0].d.resolve([{ id: 1, name: "김철수" }]));
});

test("App 은 데모 데이터를 컨테이너로 그린다", async () => {
  render(<App />);
  await act(async () => {});
  expect(screen.getAllByRole("listitem").length > 0).toBe(true);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 뷰 네 상태와 컨테이너의 경쟁 상태 처리를 함께 끝내야 할 때.",
      points: [
        "UserListView 는 state 도 effect 도 없다. 같은 props 면 항상 같은 마크업이라, 네트워크 없이 네 상태를 바로 그려 확인한다.",
        "컨테이너는 결과를 요청 키(teamId + 시도 횟수)와 함께 저장한다. 지금 키와 다르면 아직 loading 이다. effect 안에서 setState('loading') 을 부르지 않아도 된다.",
        "다시 시도는 attempt 를 올리기만 한다. 키가 바뀌어 loading 이 되고, effect 가 다시 돈다.",
        "cleanup 에서 abort 하고, 결과를 쓰기 전에 signal.aborted 를 확인한다. fetchUsers 가 signal 을 무시해도 늦게 온 응답이 화면을 덮지 않는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "같은 데이터를 다른 화면에서도 쓰거나, 나중에 TanStack Query 같은 도구로 바꿀 계획이 있을 때.",
      points: [
        "데이터 쪽을 useUsers 훅으로 뺀다. 컨테이너는 훅 결과를 뷰에 넘기는 세 줄이 된다. 훅이 나온 뒤 '컨테이너 컴포넌트'가 하던 일은 대부분 이렇게 훅으로 옮겨 갔다.",
        "TanStack Query 로 바꿀 때는 useUsers 안만 바꾼다. 뷰와 컨테이너는 그대로다.",
        "fetchUsers 를 deps 에 넣는다. 부모가 매 렌더 새 함수를 넘기면 매번 다시 요청하므로, 모듈 상수나 useCallback 으로 넘기라고 주석으로 남긴다.",
        "fetchUsers 를 주입받는 것 자체가 테스트를 위한 설계다. 가짜 함수 하나로 성공, 실패, 순서 뒤바뀜을 모두 재현한다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "훅이 나온 뒤에도 컨테이너/프레젠테이셔널 분리를 하나요?",
      answer:
        "이 패턴을 알린 Dan Abramov 는 2019년 글에 주석을 달아, 이제는 이렇게 나누기를 권하지 않으며 훅으로 같은 일을 임의의 경계 없이 할 수 있다고 썼다. 실제로 '데이터를 가져오는 컴포넌트'는 useUsers 같은 커스텀 훅이 대신한다. 다만 '뷰를 순수하게 유지한다'는 절반은 여전히 쓸모 있다. 디자인 시스템 컴포넌트, Storybook 에 올릴 화면, 상태가 많은 목록처럼 props 만으로 모든 경우를 그려 보고 싶은 곳에는 지금도 뷰를 따로 뺀다. 모든 컴포넌트를 기계적으로 둘로 쪼갤 필요는 없다.",
    },
    {
      question: "이렇게 나누면 Storybook 과 테스트에서 무엇이 좋아지나요?",
      answer:
        "UserListView 는 props 만 받으므로 Loading, Error, Empty, List 를 각각 args 만 바꾼 스토리로 만든다. 네트워크 모킹이 필요 없고, 디자이너가 네 상태를 한 화면에서 검토하고, Chromatic 같은 시각 회귀 테스트도 상태별로 걸린다. 테스트도 뷰는 이 문제처럼 props 조합만 렌더해 확인하고, 컨테이너는 가짜 fetchUsers 로 순서와 취소만 확인한다. 둘을 섞으면 '에러 화면 문구' 하나를 보려고 실패 응답을 만들어야 한다.",
    },
    {
      question: "서버 컴포넌트에서는 이 패턴이 어떻게 바뀌나요?",
      answer:
        "서버 컴포넌트가 자연스럽게 컨테이너 역할을 한다. async function UserList() { const users = await getUsers(); return <UserListView users={users} /> } 처럼 서버에서 데이터를 가져와 뷰에 넘긴다. loading 과 error 는 컴포넌트 안의 status 대신 Suspense 경계(Next.js 의 loading.tsx)와 에러 경계(error.tsx)가 맡는다. 에러 경계는 클라이언트 컴포넌트여야 해서 error.tsx 에는 'use client' 가 필요하다. 상호작용이 필요한 부분만 클라이언트 컴포넌트로 내리므로, 뷰를 순수하게 둔 습관이 서버/클라이언트 경계를 나누기 쉽게 만든다.",
    },
    {
      question: "fetchUsers 를 prop 으로 주입한 이유는? 실무에서도 이렇게 하나요?",
      answer:
        "의존성 주입이라 테스트에서 가짜 함수로 응답 순서와 실패를 마음대로 만들 수 있다. 실무 화면에서는 보통 prop 으로 주입하기보다 훅 안에서 API 모듈을 부르고, 테스트에서는 MSW 로 네트워크 수준에서 가로챈다. 화면 컴포넌트에 fetch 함수를 계속 내려 주면 props 가 늘어난다. 주입이 빛나는 곳은 같은 UI 를 데이터 출처만 바꿔 재사용할 때(데모 모드, 다른 API 버전)다.",
    },
    {
      question: "경쟁 상태를 막는 방법들을 비교해 주세요.",
      answer:
        "첫째, 무시 플래그다. cleanup 에서 ignore = true 로 바꾸고 결과를 쓰기 전에 확인한다. 요청은 계속 가지만 화면은 안전하다. 둘째, AbortController 다. 실제 fetch 를 끊어 네트워크도 아낀다. 다만 fetchUsers 가 signal 을 무시할 수 있으니 이 답처럼 signal.aborted 를 플래그로도 쓴다. 셋째, TanStack Query 나 SWR 이다. 쿼리 키가 teamId 를 포함하면 키별로 캐시되어 늦게 온 응답이 다른 키의 화면을 덮을 수 없고, 같은 키 요청 중복 제거와 재시도까지 해 준다. 실무에서는 세 번째를 쓰고, 면접에서는 첫째와 둘째를 손으로 짤 줄 알아야 한다.",
    },
  ],
};
