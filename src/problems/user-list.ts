import type { Problem } from "./types";

export const userList: Problem = {
  id: "user-list",
  title: "데이터 불러오기",
  category: "이펙트와 비동기",
  minutes: 15,
  summary: "비동기 함수로 사용자 목록을 불러와 로딩, 성공, 실패 상태를 각각 보여 준다.",
  requirements: [
    "App 은 fetchUsers 함수를 props 로 받는다. 기본값은 파일에 있는 defaultFetchUsers 다.",
    "화면에 나타날 때 fetchUsers 를 한 번 호출한다.",
    '불러오는 동안 "불러오는 중..." 문구를 보여 준다.',
    "성공하면 사용자 이름을 li 로 보여 준다.",
    '실패하면 "불러오기 실패" 문구와 "다시 시도" 버튼을 보여 준다.',
    '"다시 시도" 를 누르면 fetchUsers 를 다시 호출한다.',
  ],
  starter: `type User = { id: number; name: string };

// 서버 대신 쓰는 가짜 함수다. 0.5초 뒤에 사용자 3명을 돌려준다.
const defaultFetchUsers = (): Promise<User[]> =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          { id: 1, name: "김하나" },
          { id: 2, name: "이두리" },
          { id: 3, name: "박세나" },
        ]),
      500
    )
  );

type Props = { fetchUsers?: () => Promise<User[]> };

export default function App({ fetchUsers = defaultFetchUsers }: Props) {
  return <p>불러오는 중...</p>;
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

type User = { id: number; name: string };

test("화면에 나타날 때 한 번 호출하고 로딩 문구를 보여 준다", () => {
  const fetchUsers = fn(() => new Promise<User[]>(() => {}));
  render(<App fetchUsers={fetchUsers} />);
  expect(screen.getByText("불러오는 중...")).toBeTruthy();
  expect(fetchUsers).toHaveBeenCalledTimes(1);
});

test("성공하면 이름 목록을 보여 준다", async () => {
  const fetchUsers = fn(() =>
    Promise.resolve([
      { id: 1, name: "Kim" },
      { id: 2, name: "Lee" },
    ])
  );
  render(<App fetchUsers={fetchUsers} />);
  await screen.findByText("Kim");
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByText("불러오는 중...")).toBeNull();
});

test("실패하면 실패 문구와 다시 시도 버튼을 보여 준다", async () => {
  const fetchUsers = fn(() => Promise.reject<User[]>(new Error("network")));
  render(<App fetchUsers={fetchUsers} />);
  await screen.findByText("불러오기 실패");
  expect(screen.getByRole("button", { name: "다시 시도" })).toBeTruthy();
  expect(screen.queryByText("불러오는 중...")).toBeNull();
});

test("다시 시도하면 다시 호출하고 성공 결과를 보여 준다", async () => {
  let attempt = 0;
  const fetchUsers = fn(() =>
    ++attempt === 1
      ? Promise.reject<User[]>(new Error("network"))
      : Promise.resolve([{ id: 1, name: "Park" }])
  );
  render(<App fetchUsers={fetchUsers} />);
  fireEvent.click(await screen.findByRole("button", { name: "다시 시도" }));
  await screen.findByText("Park");
  expect(fetchUsers).toHaveBeenCalledTimes(2);
  expect(screen.queryByText("불러오기 실패")).toBeNull();
});
`,
  solution: `import { useEffect, useState } from "react";

type User = { id: number; name: string };

const defaultFetchUsers = (): Promise<User[]> =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          { id: 1, name: "김하나" },
          { id: 2, name: "이두리" },
          { id: 3, name: "박세나" },
        ]),
      500
    )
  );

type Props = { fetchUsers?: () => Promise<User[]> };

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; users: User[] };

export default function App({ fetchUsers = defaultFetchUsers }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchUsers()
      .then((users) => {
        if (!ignore) setState({ status: "success", users });
      })
      .catch(() => {
        if (!ignore) setState({ status: "error" });
      });
    return () => {
      ignore = true;
    };
  }, [fetchUsers, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.status === "loading") return <p>불러오는 중...</p>;
  if (state.status === "error") {
    return (
      <div>
        <p>불러오기 실패</p>
        <button onClick={retry}>다시 시도</button>
      </div>
    );
  }
  return (
    <ul>
      {state.users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`,
};
