import type { Problem } from "./types";

const quick = `import { useEffect, useState } from "react";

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

// 세 상태를 하나의 유니온으로 둔다. loading 과 error 가 동시에 true 인 상태가 생기지 않는다.
type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; users: User[] };

export default function App({ fetchUsers = defaultFetchUsers }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  // 다시 시도할 때 올려서 이펙트를 다시 실행시키는 값이다.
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
    // 다시 시도나 언마운트 뒤에 도착한 이전 응답은 버린다.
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
`;

const practical = `import { useEffect, useState } from "react";

type User = { id: number; name: string };

// 실제 fetch 라면 signal 을 넘겨 화면을 떠날 때 요청 자체를 끊는다.
type FetchUsers = (signal?: AbortSignal) => Promise<User[]>;

const defaultFetchUsers: FetchUsers = (signal) =>
  new Promise((resolve, reject) => {
    const id = setTimeout(
      () =>
        resolve([
          { id: 1, name: "김하나" },
          { id: 2, name: "이두리" },
          { id: 3, name: "박세나" },
        ]),
      500
    );
    signal?.addEventListener("abort", () => {
      clearTimeout(id);
      reject(new DOMException("aborted", "AbortError"));
    });
  });

type Props = { fetchUsers?: FetchUsers };

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; users: User[] };

export default function App({ fetchUsers = defaultFetchUsers }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchUsers(controller.signal).then(
      (users) => {
        if (!controller.signal.aborted) setState({ status: "success", users });
      },
      () => {
        // 취소로 끝난 요청은 실패로 보여 주지 않는다.
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    );
    return () => controller.abort();
  }, [fetchUsers, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.status === "loading") {
    // role="status" 는 스크린 리더에 조용히 알린다.
    return <p role="status">불러오는 중...</p>;
  }
  if (state.status === "error") {
    // role="alert" 는 하던 말을 끊고 바로 알린다. 실패는 사용자가 행동해야 하는 정보다.
    return (
      <div role="alert">
        <p>불러오기 실패</p>
        <button onClick={retry}>다시 시도</button>
      </div>
    );
  }
  if (state.users.length === 0) return <p>사용자가 없습니다</p>;
  return (
    <ul>
      {state.users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`;

const scalable = `import { useCallback, useEffect, useState } from "react";

type User = { id: number; name: string };

type Load<T> = (signal: AbortSignal) => Promise<T>;

type Settled<T> =
  | { status: "error"; error: unknown }
  | { status: "success"; data: T };

type AsyncState<T> = { status: "loading" } | Settled<T>;

// 어떤 요청(load, attempt)에 대한 결과인지 함께 저장한다.
type Stored<T> = { load: Load<T>; attempt: number; result: Settled<T> };

// 목록, 상세, 검색 화면이 같은 로딩/실패/재시도 규칙을 쓰도록 훅으로 뽑는다.
export function useAsync<T>(load: Load<T>) {
  const [attempt, setAttempt] = useState(0);
  const [stored, setStored] = useState<Stored<T> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const settle = (result: Settled<T>) => {
      if (!controller.signal.aborted) setStored({ load, attempt, result });
    };
    load(controller.signal).then(
      (data) => settle({ status: "success", data }),
      (error: unknown) => settle({ status: "error", error })
    );
    return () => controller.abort();
  }, [load, attempt]);

  // loading 을 따로 저장하지 않는다. 지금 요청의 결과가 아직 없으면 loading 이다.
  // 그래서 load 가 바뀌거나 다시 시도할 때 setState 로 loading 을 켤 필요가 없다.
  const state: AsyncState<T> =
    stored !== null && stored.load === load && stored.attempt === attempt
      ? stored.result
      : { status: "loading" };

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
}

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

type Props = { fetchUsers?: (signal?: AbortSignal) => Promise<User[]> };

export default function App({ fetchUsers = defaultFetchUsers }: Props) {
  const { state, reload } = useAsync(fetchUsers);

  if (state.status === "loading") return <p role="status">불러오는 중...</p>;
  if (state.status === "error") {
    return (
      <div role="alert">
        <p>불러오기 실패</p>
        <button onClick={reload}>다시 시도</button>
      </div>
    );
  }
  if (state.data.length === 0) return <p>사용자가 없습니다</p>;
  return (
    <ul>
      {state.data.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 로딩, 성공, 실패, 다시 시도를 모두 통과시켜야 할 때. 데이터 불러오기 문제의 기본형이다.",
      points: [
        "상태를 loading, error, success 유니온 하나로 둔다. boolean 세 개로 두면 loading 과 error 가 함께 켜진 상태를 막을 수 없다.",
        "다시 시도는 attempt 숫자를 올려 이펙트를 다시 실행시킨다. 요청하는 코드가 이펙트 한 곳에만 있다.",
        "이펙트 정리에서 ignore 를 켠다. 다시 시도나 언마운트 뒤에 도착한 이전 응답이 화면을 덮지 않는다.",
        "요청 취소, 빈 목록, 스크린 리더 안내는 뺐다. 면접에서는 'ignore 는 응답을 버릴 뿐 요청은 계속 간다. 실제 fetch 라면 AbortController 로 끊는다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 fetch 를 붙인다고 가정하고 취소, 빈 목록, 접근성까지 보여 줘야 할 때.",
      points: [
        "ignore 대신 AbortController 를 쓴다. 응답을 버리는 데서 그치지 않고 브라우저가 요청 자체를 끊어서 네트워크와 서버 작업이 줄어든다.",
        "취소로 끝난 요청은 실패로 보여 주지 않는다. signal.aborted 를 확인하지 않으면 다시 시도를 누르는 순간 '불러오기 실패'가 잠깐 비칠 수 있다.",
        "로딩은 role=\"status\", 실패는 role=\"alert\" 로 알린다. 화면을 못 보는 사용자도 목록이 왔는지, 실패했는지 안다.",
        "빈 배열이면 '사용자가 없습니다'를 보여 준다. 빈 ul 은 실패와 구분이 안 된다.",
        "fetchUsers 가 signal 을 받을 수 있게 타입을 넓혔다. 인자를 안 받는 함수도 그대로 넘길 수 있다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "목록, 상세, 검색처럼 같은 '불러오기-실패-다시 시도' 화면이 여러 개 생겨서 규칙을 한곳에 모아야 할 때.",
      points: [
        "useAsync 훅이 요청, 취소, 재시도를 맡고 화면은 상태에 따라 그리기만 한다.",
        "결과를 '어떤 load, 몇 번째 시도'에 대한 것인지와 함께 저장한다. 지금 요청의 결과가 없으면 loading 으로 계산되므로 loading 을 켜는 setState 가 필요 없다.",
        "load 가 바뀌어도(다른 사용자 목록) 이전 결과를 잠깐 보여 주지 않는다. 결과의 load 가 지금 load 와 다르기 때문이다.",
        "지금 과한 이유: 화면이 하나뿐이라 훅으로 뽑아도 재사용할 곳이 없고, 읽는 사람이 파일 두 곳을 오가야 한다.",
        "+ 로 바뀌는 조건: 같은 패턴이 세 화면 이상에 생길 때. 캐시, 중복 요청 합치기, 포커스 시 재검증까지 필요하면 직접 만들지 말고 TanStack Query 나 SWR 을 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "ignore 플래그와 AbortController 는 무엇이 다른가요?",
      answer:
        "ignore 는 응답이 와도 setState 하지 않을 뿐 요청은 끝까지 간다. AbortController 는 fetch 에 signal 을 넘겨 브라우저가 연결을 끊고 promise 를 AbortError 로 reject 한다. 그래서 abort 를 쓰면 catch 에서 취소를 실패와 구분해야 한다. 요청 함수가 signal 을 받지 못하는 경우(이 문제의 테스트 함수처럼)에도 signal.aborted 확인이 ignore 역할을 그대로 한다.",
    },
    {
      question: "StrictMode 개발 모드에서 요청이 두 번 나가는데 버그인가요?",
      answer:
        "버그가 아니다. StrictMode 는 개발 모드에서 마운트 직후 이펙트를 정리했다가 다시 실행해서, 정리 함수가 제대로 되어 있는지 드러낸다. 첫 요청은 정리에서 ignore(또는 abort)되어 화면에 영향이 없다. 운영 빌드에서는 한 번만 실행된다. 두 번 나가는 게 문제가 되는 비싼 요청이라면 이펙트가 아니라 캐시 계층(TanStack Query 등)에서 요청을 합친다.",
    },
    {
      question: "fetchUsers 를 deps 에 넣었는데, 부모가 인라인 함수를 넘기면 어떻게 되나요?",
      answer:
        "부모가 렌더될 때마다 새 함수가 와서 다시 요청한다. 무한 루프는 아니다. 이 컴포넌트의 setState 는 부모를 다시 렌더하지 않기 때문이다. 그래도 부모가 자주 렌더되면 요청이 반복되므로, 부모에서 useCallback 으로 고정하거나 컴포넌트 밖 함수로 둔다. 함수를 deps 에서 빼고 ref 로 최신 값을 읽는 방법도 있지만, 그러면 함수가 정말 바뀌었을 때(다른 API) 다시 요청하지 않는다.",
    },
    {
      question: "다시 시도할 때 setState({ status: \"loading\" }) 를 이펙트 안에서 하면 안 되나요?",
      answer:
        "이펙트 본문에서 바로 setState 하면 화면이 한 번 그려진 뒤 다시 그려져서, 실패 화면이 한 프레임 보였다가 로딩으로 바뀐다. React 공식 린트(set-state-in-effect)도 이를 경고한다. 사용자가 누른 순간에 바뀌어야 하는 상태는 이벤트 핸들러에서 바꾼다. 확장 대비 답안처럼 결과에 요청 번호를 붙이면 loading 을 아예 저장하지 않고 계산할 수 있다.",
    },
    {
      question: "실무라면 useEffect 로 직접 불러오지 않고 TanStack Query 를 쓰지 않나요?",
      answer:
        "대부분 그렇다. 직접 짠 이펙트에는 캐시, 같은 요청 합치기, 화면 복귀 시 재검증, 재시도 간격이 없다. Next.js App Router 라면 서버 컴포넌트에서 await 로 불러와 클라이언트 로딩 상태 자체를 없애는 것이 먼저다. 이 문제는 그 도구들이 안에서 처리하는 경쟁 상태와 정리를 아는지 보는 것이다.",
    },
  ],
};
