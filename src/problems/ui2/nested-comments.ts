import type { Problem } from "../types";

const quick = `import { useRef, useState } from "react";

type Comment = { id: number; text: string; replies: Comment[] };

const COMMENTS: Comment[] = [
  {
    id: 1,
    text: "첫 댓글",
    replies: [{ id: 2, text: "첫 댓글의 답글", replies: [{ id: 3, text: "더 깊은 답글", replies: [] }] }],
  },
  { id: 4, text: "두 번째 댓글", replies: [] },
];

function count(list: Comment[]): number {
  return list.reduce((sum, c) => sum + 1 + count(c.replies), 0);
}

// Returns a new tree; the original is never mutated.
function addReply(list: Comment[], parentId: number, reply: Comment): Comment[] {
  return list.map((c) =>
    c.id === parentId ? { ...c, replies: [...c.replies, reply] } : { ...c, replies: addReply(c.replies, parentId, reply) }
  );
}

function CommentItem({ comment, onReply }: { comment: Comment; onReply: (parentId: number, text: string) => void }) {
  // Each comment owns its own form state, so opening one form does not touch the others.
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onReply(comment.id, trimmed);
    setText("");
    setOpen(false);
  }

  return (
    <li>
      <p>{comment.text}</p>
      <button onClick={() => setOpen((o) => !o)}>답글</button>
      {open && (
        <div>
          <input aria-label="답글 입력" value={text} onChange={(event) => setText(event.target.value)} />
          <button onClick={submit}>등록</button>
        </div>
      )}
      {comment.replies.length > 0 && (
        <ul>
          {comment.replies.map((r) => (
            <CommentItem key={r.id} comment={r} onReply={onReply} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function App() {
  const [comments, setComments] = useState(COMMENTS);
  const nextId = useRef(5);

  function onReply(parentId: number, text: string) {
    const id = nextId.current++;
    setComments((prev) => addReply(prev, parentId, { id, text, replies: [] }));
  }

  return (
    <div>
      <h2>댓글 {count(comments)}개</h2>
      <ul>
        {comments.map((c) => (
          <CommentItem key={c.id} comment={c} onReply={onReply} />
        ))}
      </ul>
    </div>
  );
}
`;

const practical = `import { memo, useCallback, useId, useRef, useState } from "react";

type Comment = { id: number; text: string; replies: Comment[] };

const COMMENTS: Comment[] = [
  {
    id: 1,
    text: "첫 댓글",
    replies: [{ id: 2, text: "첫 댓글의 답글", replies: [{ id: 3, text: "더 깊은 답글", replies: [] }] }],
  },
  { id: 4, text: "두 번째 댓글", replies: [] },
];

function count(list: Comment[]): number {
  return list.reduce((sum, c) => sum + 1 + count(c.replies), 0);
}

// Structural sharing: only the path from the root to the parent gets new objects.
// Every other branch is returned as is, so memo can skip it.
function addReply(list: Comment[], parentId: number, reply: Comment): Comment[] {
  let changed = false;
  const next = list.map((c) => {
    if (c.id === parentId) {
      changed = true;
      return { ...c, replies: [...c.replies, reply] };
    }
    const replies = addReply(c.replies, parentId, reply);
    if (replies === c.replies) return c;
    changed = true;
    return { ...c, replies };
  });
  return changed ? next : list;
}

// A module-level ref callback is stable, so it runs once when the input mounts.
function focusOnMount(el: HTMLInputElement | null) {
  el?.focus();
}

type Props = { comment: Comment; onReply: (parentId: number, text: string) => void };

const CommentItem = memo(function CommentItem({ comment, onReply }: Props): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const replyButton = useRef<HTMLButtonElement>(null);
  const formId = useId();

  function close() {
    setOpen(false);
    setText("");
    // The form is about to unmount; without this, focus falls to the body.
    replyButton.current?.focus();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onReply(comment.id, trimmed);
    close();
  }

  return (
    <li>
      <p>{comment.text}</p>
      <button
        ref={replyButton}
        type="button"
        aria-expanded={open}
        aria-controls={open ? formId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        답글
      </button>
      {open && (
        // A form submits on Enter as well as on the button.
        <form id={formId} onSubmit={submit}>
          <input
            ref={focusOnMount}
            aria-label="답글 입력"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
            }}
          />
          <button type="submit">등록</button>
        </form>
      )}
      {comment.replies.length > 0 && (
        <ul>
          {comment.replies.map((r) => (
            <CommentItem key={r.id} comment={r} onReply={onReply} />
          ))}
        </ul>
      )}
    </li>
  );
});

export default function App() {
  const [comments, setComments] = useState(COMMENTS);
  const nextId = useRef(5);

  // Stable across renders thanks to the functional update, so memo on CommentItem holds.
  const onReply = useCallback((parentId: number, text: string) => {
    const id = nextId.current++;
    setComments((prev) => addReply(prev, parentId, { id, text, replies: [] }));
  }, []);

  return (
    <div>
      <h2>댓글 {count(comments)}개</h2>
      <ul>
        {comments.map((c) => (
          <CommentItem key={c.id} comment={c} onReply={onReply} />
        ))}
      </ul>
    </div>
  );
}
`;

const scalable = `import { useMemo, useRef, useState } from "react";

type Comment = { id: number; text: string; replies: Comment[] };

const COMMENTS: Comment[] = [
  {
    id: 1,
    text: "첫 댓글",
    replies: [{ id: 2, text: "첫 댓글의 답글", replies: [{ id: 3, text: "더 깊은 답글", replies: [] }] }],
  },
  { id: 4, text: "두 번째 댓글", replies: [] },
];

// The shape a server usually returns: flat rows that point at their parent.
type Row = { id: number; parentId: number | null; text: string };

function flatten(list: Comment[], parentId: number | null): Row[] {
  return list.flatMap((c) => [{ id: c.id, parentId, text: c.text }, ...flatten(c.replies, c.id)]);
}

const INITIAL = flatten(COMMENTS, null);

type Props = {
  row: Row;
  childrenOf: Map<number | null, Row[]>;
  onReply: (parentId: number, text: string) => void;
};

function CommentItem({ row, childrenOf, onReply }: Props): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const replies = childrenOf.get(row.id) ?? [];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onReply(row.id, trimmed);
    setText("");
    setOpen(false);
  }

  return (
    <li>
      <p>{row.text}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        답글
      </button>
      {open && (
        <form onSubmit={submit}>
          <input aria-label="답글 입력" value={text} onChange={(event) => setText(event.target.value)} />
          <button type="submit">등록</button>
        </form>
      )}
      {replies.length > 0 && (
        <ul>
          {replies.map((r) => (
            <CommentItem key={r.id} row={r} childrenOf={childrenOf} onReply={onReply} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function App() {
  const [rows, setRows] = useState(INITIAL);
  const nextId = useRef(5);

  // One pass groups rows by parent; rendering looks children up instead of walking a tree.
  const childrenOf = useMemo(() => {
    const map = new Map<number | null, Row[]>();
    for (const row of rows) {
      const siblings = map.get(row.parentId);
      if (siblings) siblings.push(row);
      else map.set(row.parentId, [row]);
    }
    return map;
  }, [rows]);

  function onReply(parentId: number, text: string) {
    const id = nextId.current++;
    // A reply at any depth is an append. Edit and delete become lookups by id.
    setRows((prev) => [...prev, { id, parentId, text }]);
  }

  return (
    <div>
      <h2>댓글 {rows.length}개</h2>
      <ul>
        {(childrenOf.get(null) ?? []).map((r) => (
          <CommentItem key={r.id} row={r} childrenOf={childrenOf} onReply={onReply} />
        ))}
      </ul>
    </div>
  );
}
`;

export const nestedComments: Problem = {
  id: "nested-comments",
  title: "대댓글 (재귀 댓글)",
  category: "구조",
  minutes: 25,
  summary: "깊이 제한 없는 댓글 트리를 재귀 컴포넌트로 그리고, 어느 댓글에든 답글을 달 수 있게 한다.",
  requirements: [
    "COMMENTS 트리를 재귀로 그린다. 댓글 하나는 <li> 이고, 답글은 그 <li> 의 직속 자식 <ul> 안에 <li> 로 들어간다. 댓글 본문은 <li> 의 첫 <p> 다.",
    '<h2> 에 전체 댓글 수(모든 깊이 포함)를 "댓글 N개" 로 보여 준다.',
    '댓글마다 "답글" 버튼이 있다. 누르면 그 댓글 아래에 aria-label="답글 입력" input 과 "등록" 버튼이 나타나고, 다시 누르면 사라진다.',
    '"등록" 을 누르면 그 댓글의 답글 목록 끝에 추가되고 입력 폼이 닫힌다. 공백뿐인 내용은 추가하지 않는다.',
    "답글에도, 답글의 답글에도 답글을 달 수 있다. 원본 트리를 직접 바꾸지 않고 새 트리를 만든다.",
  ],
  starter: `type Comment = { id: number; text: string; replies: Comment[] };

const COMMENTS: Comment[] = [
  {
    id: 1,
    text: "첫 댓글",
    replies: [{ id: 2, text: "첫 댓글의 답글", replies: [{ id: 3, text: "더 깊은 답글", replies: [] }] }],
  },
  { id: 4, text: "두 번째 댓글", replies: [] },
];

export default function App() {
  return (
    <div>
      <h2>댓글 0개</h2>
      <ul>
        {COMMENTS.map((comment) => (
          <li key={comment.id}>
            <p>{comment.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const item = (text: string) => screen.getByText(text).closest("li") as HTMLElement;
// 그 댓글 바로 아래 답글들의 본문
const repliesOf = (text: string) =>
  Array.from(item(text).querySelectorAll(":scope > ul > li")).map((li) => li.querySelector("p")!.textContent);
const own = (text: string) => within(item(text));
function reply(to: string, value: string) {
  const li = item(to);
  const replyButton = Array.from(li.querySelectorAll("button")).find(
    (b) => b.textContent === "답글" && b.closest("li") === li
  )!;
  fireEvent.click(replyButton);
  const input = Array.from(li.querySelectorAll("input")).find((i) => i.closest("li") === li)!;
  fireEvent.change(input, { target: { value } });
  const submit = Array.from(li.querySelectorAll("button")).find(
    (b) => b.textContent === "등록" && b.closest("li") === li
  )!;
  fireEvent.click(submit);
}

test("트리를 재귀로 그리고 전체 댓글 수를 센다", () => {
  render(<App />);
  expect(screen.getByRole("heading").textContent).toBe("댓글 4개");
  expect(repliesOf("첫 댓글")).toEqual(["첫 댓글의 답글"]);
  expect(repliesOf("첫 댓글의 답글")).toEqual(["더 깊은 답글"]);
  expect(repliesOf("두 번째 댓글")).toEqual([]);
});

test("답글 버튼으로 입력 폼을 여닫는다", () => {
  render(<App />);
  expect(screen.queryByLabelText("답글 입력")).toBeNull();
  const button = own("두 번째 댓글").getByRole("button", { name: "답글" });
  fireEvent.click(button);
  expect(own("두 번째 댓글").getByLabelText("답글 입력")).toBeTruthy();
  fireEvent.click(button);
  expect(screen.queryByLabelText("답글 입력")).toBeNull();
});

test("최상위 댓글에 답글을 달면 그 아래 끝에 붙고 폼이 닫힌다", () => {
  render(<App />);
  reply("첫 댓글", "새 답글");
  expect(repliesOf("첫 댓글")).toEqual(["첫 댓글의 답글", "새 답글"]);
  expect(screen.queryByLabelText("답글 입력")).toBeNull();
  expect(screen.getByRole("heading").textContent).toBe("댓글 5개");
});

test("가장 깊은 답글에도 답글을 달 수 있다", () => {
  render(<App />);
  reply("더 깊은 답글", "4단계");
  expect(repliesOf("더 깊은 답글")).toEqual(["4단계"]);
  reply("4단계", "5단계");
  expect(repliesOf("4단계")).toEqual(["5단계"]);
  expect(screen.getByRole("heading").textContent).toBe("댓글 6개");
});

test("공백뿐인 답글은 추가하지 않는다", () => {
  render(<App />);
  reply("두 번째 댓글", "   ");
  expect(repliesOf("두 번째 댓글")).toEqual([]);
  expect(screen.getByRole("heading").textContent).toBe("댓글 4개");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 재귀 렌더, 개수 세기, 어느 깊이든 답글 달기를 통과시켜야 할 때.",
      points: [
        "CommentItem 이 자기 답글 목록을 다시 CommentItem 으로 그린다. 깊이를 몰라도 트리 모양 그대로 그려진다.",
        "답글 폼의 열림과 입력값은 각 CommentItem 의 state 다. 폼 하나를 열어도 다른 댓글은 상관없다.",
        "addReply 는 원본을 고치지 않고 새 트리를 돌려준다. 상태는 함수형 업데이트로 바꾸고, id 는 useRef 카운터로 업데이트 함수 밖에서 정한다.",
        "전체 개수는 렌더 중에 재귀로 센다. 따로 state 로 두면 답글을 달 때마다 맞춰야 한다.",
        "빠진 것: addReply 가 바뀌지 않은 가지까지 모두 새 객체로 만든다. 면접에서는 '바뀐 경로만 새로 만들면(structural sharing) memo 로 나머지 가지를 건너뛸 수 있다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 댓글이 많아질 때의 렌더나 키보드 사용을 물을 때.",
      points: [
        "addReply 는 바뀐 경로(루트에서 부모까지)만 새 객체로 만들고 나머지 가지는 그대로 돌려준다. CommentItem 을 memo 로 감싸 바뀌지 않은 가지는 다시 렌더하지 않는다.",
        "onReply 는 useCallback 과 함수형 업데이트로 항상 같은 함수다. 그래야 memo 가 props 비교에서 걸리지 않는다.",
        "폼이 열리면 입력창에 포커스를 주고, 등록하거나 Esc 로 닫으면 '답글' 버튼으로 포커스를 돌려준다. 폼이 사라지면서 포커스가 body 로 빠지는 일을 막는다.",
        "입력창에 포커스를 주는 ref 콜백은 모듈 수준 함수다. 렌더마다 새로 만든 함수면 렌더마다 다시 호출된다.",
        "답글 버튼에 aria-expanded 와 aria-controls 를 단다. 폼은 form 이라 Enter 로도 등록된다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "서버가 댓글을 parentId 가 붙은 평평한 목록으로 주고, 수정, 삭제, 좋아요처럼 id 로 찾는 동작이 늘어날 때.",
      points: [
        "상태를 { id, parentId, text } 의 평평한 배열로 둔다. 서버 응답 모양 그대로라 변환이 필요 없다.",
        "답글 달기는 어느 깊이든 배열 끝에 붙이기 한 번이다. 트리를 재귀로 따라 내려가는 addReply 가 없어진다.",
        "그릴 때는 useMemo 로 parentId 별 자식 목록 Map 을 한 번 만들고, CommentItem 은 자기 id 로 자식을 찾는다. 전체 개수는 배열 길이다.",
        "지금 과한 이유: 데이터가 이미 트리로 주어지고 동작이 답글 달기 하나뿐이면, 트리를 그대로 그리는 쪽이 읽기 쉽다.",
        "+ 로 바뀌는 조건: API 가 평평한 목록을 주거나, 수정, 삭제, 좋아요처럼 id 로 댓글 하나를 바꾸는 동작이 생길 때. 서버 캐시는 TanStack Query 에 두고 이 모양으로 받는다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "addReply 에서 원본 트리의 replies 에 push 하고 setComments(comments) 하면 안 되나요?",
      answer:
        "화면이 바뀌지 않는다. React 는 새 state 가 이전과 같은 참조(Object.is)면 렌더를 건너뛰는데, 원본을 고치면 참조가 그대로다. 다른 이유로 렌더되어 화면이 맞아 보여도, memo 된 자식은 props 참조가 같아서 갱신되지 않는다. 이전 상태도 사라져서 실행 취소나 비교를 할 수 없다. 그래서 바뀐 경로를 새 객체로 만든다.",
    },
    {
      question: "답글 폼의 열림 상태를 App 에 두지 않고 각 CommentItem 에 둔 이유는?",
      answer:
        "그 댓글만 쓰는 상태라서다. 각자 두면 폼 하나를 여닫을 때 그 CommentItem 만 다시 렌더되고, App 은 몰라도 된다. 반대로 '폼은 한 번에 하나만 열린다'는 요구가 생기면 App 에 openId 하나를 두고 내려 줘야 한다. 다른 폼을 열 때 이전 폼을 닫으려면 둘을 함께 아는 곳에 상태가 있어야 하기 때문이다.",
    },
    {
      question: "재귀가 아주 깊어지면 문제가 없나요?",
      answer:
        "count 와 addReply 는 자바스크립트 재귀라서 깊이가 수천 단계를 넘으면 콜 스택 한계에 닿을 수 있다. 댓글에서는 그 전에 화면이 먼저 문제다. 들여쓰기가 계속 깊어지면 읽을 수 없어서, 실제 서비스는 보통 두세 단계까지만 들여쓰고 그 아래는 같은 깊이에 '@이름'으로 단다. 깊이 제한이 정말 없어야 하면 재귀 대신 스택을 쓰는 반복문으로 바꾼다.",
    },
    {
      question: "트리 대신 평평한 목록(parentId)으로 바꾸는 게 항상 낫나요?",
      answer:
        "아니다. 트리는 그리기 쉽고, 평평한 목록은 바꾸기 쉽다. 트리에서는 댓글 하나를 고치려면 루트부터 경로를 따라 내려가 새 객체를 만들어야 하지만, 평평한 목록은 id 로 찾아 한 줄만 바꾸면 된다. 대신 그릴 때 부모별로 묶는 단계가 하나 더 생긴다. 서버가 어떤 모양으로 주는지, 어떤 동작이 많은지를 보고 고른다.",
    },
    {
      question: "댓글이 수천 개라면 무엇을 하나요?",
      answer:
        "먼저 다 받지 않는다. 최상위 댓글은 페이지로 받고, 답글은 '답글 N개 보기'를 누를 때 받는다. 그래도 많으면 Profiler 로 확인하고, 실무 품질 답안처럼 structural sharing 과 memo 로 바뀐 가지만 렌더한다. DOM 이 너무 많으면 보이는 트리를 깊이 정보가 붙은 평평한 목록으로 펼친 뒤 가상화한다. 댓글은 높이가 제각각이라 높이를 재는 가상화 라이브러리를 쓴다.",
    },
  ],
};
