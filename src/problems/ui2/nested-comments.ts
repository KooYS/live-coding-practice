import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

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

function addReply(list: Comment[], parentId: number, reply: Comment): Comment[] {
  return list.map((c) =>
    c.id === parentId ? { ...c, replies: [...c.replies, reply] } : { ...c, replies: addReply(c.replies, parentId, reply) }
  );
}

function CommentItem({ comment, onReply }: { comment: Comment; onReply: (parentId: number, text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  function submit() {
    if (!text.trim()) return;
    onReply(comment.id, text.trim());
    setText("");
    setOpen(false);
  }

  return (
    <li>
      <p>{comment.text}</p>
      <button onClick={() => setOpen(!open)}>답글</button>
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
  const [nextId, setNextId] = useState(5);

  function onReply(parentId: number, text: string) {
    setComments(addReply(comments, parentId, { id: nextId, text, replies: [] }));
    setNextId(nextId + 1);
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
`,
};
