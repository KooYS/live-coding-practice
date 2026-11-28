import type { Problem } from "./types";

export const tree: Problem = {
  id: "tree",
  title: "폴더 트리 (재귀 컴포넌트)",
  category: "구조",
  minutes: 20,
  summary: "깊이에 제한이 없는 폴더 구조를 펼치고 접을 수 있게 만든다.",
  requirements: [
    "App 은 data(TreeNode 배열)를 props 로 받는다. 기본값은 TREE 다.",
    "children 이 있는 노드는 폴더다. 폴더는 버튼으로 만들고, 버튼 글자는 폴더 이름만 쓴다.",
    "children 이 없는 노드는 파일이다. 이름을 글자로만 보여 준다.",
    "처음에는 모든 폴더가 접혀 있어 최상위 항목만 보인다.",
    '폴더 버튼을 누르면 바로 아래 항목이 보이고, 다시 누르면 숨겨진다. 버튼의 aria-expanded 가 상태와 일치한다.',
    "폴더가 몇 단계로 겹쳐 있어도 같은 방식으로 동작한다.",
  ],
  starter: `type TreeNode = { name: string; children?: TreeNode[] };

const TREE: TreeNode[] = [
  {
    name: "src",
    children: [
      { name: "components", children: [{ name: "Button.tsx" }, { name: "Modal.tsx" }] },
      { name: "index.ts" },
    ],
  },
  { name: "public", children: [{ name: "favicon.ico" }] },
  { name: "package.json" },
];

type Props = { data?: TreeNode[] };

export default function App({ data = TREE }: Props) {
  return (
    <ul>
      {data.map((node) => (
        <li key={node.name}>{node.name}</li>
      ))}
    </ul>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const DATA = [
  {
    name: "a",
    children: [
      {
        name: "b",
        children: [{ name: "c", children: [{ name: "deep.txt" }] }, { name: "b.txt" }],
      },
    ],
  },
  { name: "x", children: [{ name: "x.txt" }] },
  { name: "root.txt" },
];

const folder = (name: string) => screen.getByRole("button", { name });
const open = (name: string) => fireEvent.click(folder(name));

test("처음에는 최상위 항목만 보인다", () => {
  render(<App data={DATA} />);
  expect(folder("a")).toBeTruthy();
  expect(folder("x")).toBeTruthy();
  expect(screen.getByText("root.txt")).toBeTruthy();
  expect(screen.queryByText("b")).toBeNull();
  expect(screen.queryByText("x.txt")).toBeNull();
});

test("파일은 버튼이 아니다", () => {
  render(<App data={DATA} />);
  expect(screen.queryByRole("button", { name: "root.txt" })).toBeNull();
});

test("폴더를 누르면 바로 아래 항목만 보인다", () => {
  render(<App data={DATA} />);
  open("a");
  expect(folder("b")).toBeTruthy();
  expect(screen.queryByText("b.txt")).toBeNull();
  expect(folder("a").getAttribute("aria-expanded")).toBe("true");
  expect(folder("b").getAttribute("aria-expanded")).toBe("false");
});

test("여러 단계 아래 파일까지 펼칠 수 있다", () => {
  render(<App data={DATA} />);
  open("a");
  open("b");
  open("c");
  expect(screen.getByText("deep.txt")).toBeTruthy();
  expect(screen.getByText("b.txt")).toBeTruthy();
});

test("다시 누르면 접힌다", () => {
  render(<App data={DATA} />);
  open("a");
  open("a");
  expect(screen.queryByText("b")).toBeNull();
  expect(folder("a").getAttribute("aria-expanded")).toBe("false");
});

test("폴더 하나를 펼쳐도 다른 폴더는 그대로다", () => {
  render(<App data={DATA} />);
  open("x");
  expect(screen.getByText("x.txt")).toBeTruthy();
  expect(screen.queryByText("b")).toBeNull();
  expect(folder("a").getAttribute("aria-expanded")).toBe("false");
});
`,
  solution: `import { useState } from "react";

type TreeNode = { name: string; children?: TreeNode[] };

const TREE: TreeNode[] = [
  {
    name: "src",
    children: [
      { name: "components", children: [{ name: "Button.tsx" }, { name: "Modal.tsx" }] },
      { name: "index.ts" },
    ],
  },
  { name: "public", children: [{ name: "favicon.ico" }] },
  { name: "package.json" },
];

function TreeList({ nodes }: { nodes: TreeNode[] }) {
  return (
    <ul>
      {nodes.map((node) => (
        <TreeItem key={node.name} node={node} />
      ))}
    </ul>
  );
}

function TreeItem({ node }: { node: TreeNode }) {
  const [open, setOpen] = useState(false);

  if (!node.children) return <li>{node.name}</li>;

  return (
    <li>
      <button aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {node.name}
      </button>
      {open && <TreeList nodes={node.children} />}
    </li>
  );
}

type Props = { data?: TreeNode[] };

export default function App({ data = TREE }: Props) {
  return <TreeList nodes={data} />;
}
`,
};
