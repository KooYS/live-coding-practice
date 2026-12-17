import type { Problem } from "./types";

const quick = `import { useState } from "react";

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

// TreeList and TreeItem call each other, so any depth works with the same two components.
function TreeList({ nodes }: { nodes: TreeNode[] }) {
  return (
    <ul>
      {nodes.map((node) => (
        // Names are unique among siblings, like in a real file system.
        <TreeItem key={node.name} node={node} />
      ))}
    </ul>
  );
}

function TreeItem({ node }: { node: TreeNode }) {
  // Each folder owns its own open state, so opening one never touches another.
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
`;

const practical = `import { useId, useState } from "react";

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

function TreeList({ nodes, id }: { nodes: TreeNode[]; id?: string }) {
  return (
    <ul id={id} style={{ listStyle: "none", paddingLeft: 16, margin: 0 }}>
      {nodes.map((node) => (
        <TreeItem key={node.name} node={node} />
      ))}
    </ul>
  );
}

function TreeItem({ node }: { node: TreeNode }) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  // An empty children array is still a folder; only a missing one means a file.
  if (!node.children) return <li>{node.name}</li>;

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        // Points at the child list only while it exists.
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((value) => !value)}
        style={{ background: "none", border: "none", padding: 0, cursor: "pointer", font: "inherit" }}
      >
        {/* Decoration only: the expanded state is already in aria-expanded. */}
        <span aria-hidden="true" style={{ display: "inline-block", width: 16 }}>
          {open ? "▾" : "▸"}
        </span>
        {node.name}
      </button>
      {open &&
        (node.children.length > 0 ? (
          <TreeList nodes={node.children} id={listId} />
        ) : (
          <p id={listId} style={{ margin: "0 0 0 32px", color: "#6b7280" }}>
            비어 있음
          </p>
        ))}
    </li>
  );
}

type Props = { data?: TreeNode[] };

export default function App({ data = TREE }: Props) {
  return <TreeList nodes={data} />;
}
`;

const scalable = `import { useCallback, useState } from "react";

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

type FileTreeProps = {
  nodes: TreeNode[];
  /** Paths of open folders, e.g. "/src/components". Owned by the caller. */
  expanded: ReadonlySet<string>;
  onToggle: (path: string) => void;
  parentPath?: string;
};

// Stateless: which folders are open lives above, so it survives collapsing a parent,
// can be saved, and can be changed from outside ("collapse all", "reveal file").
function FileTree({ nodes, expanded, onToggle, parentPath = "" }: FileTreeProps) {
  return (
    <ul>
      {nodes.map((node) => {
        // Full path, not name: two folders may both contain "utils".
        const path = parentPath + "/" + node.name;
        if (!node.children) return <li key={path}>{node.name}</li>;
        const open = expanded.has(path);
        return (
          <li key={path}>
            <button type="button" aria-expanded={open} onClick={() => onToggle(path)}>
              {node.name}
            </button>
            {open && (
              <FileTree nodes={node.children} expanded={expanded} onToggle={onToggle} parentPath={path} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

type Props = { data?: TreeNode[] };

export default function App({ data = TREE }: Props) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());

  // Stable, so memoized rows could skip re-rendering later.
  const toggle = useCallback((path: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  return (
    <div>
      <button type="button" disabled={expanded.size === 0} onClick={() => setExpanded(new Set())}>
        모두 접기
      </button>
      <FileTree nodes={data} expanded={expanded} onToggle={toggle} />
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 재귀 구조와 펼치기/접기를 통과시켜야 할 때. 면접에서 가장 많이 보는 형태다.",
      points: [
        "TreeList 와 TreeItem 이 서로를 부르는 재귀 컴포넌트다. 깊이가 몇 단계든 같은 두 컴포넌트로 그린다.",
        "펼침 상태는 폴더마다 자기 state 로 가진다. 한 폴더를 열어도 다른 폴더는 영향이 없고, 상태 구조를 고민할 필요가 없다.",
        "children 이 없으면 파일로 보고 글자만 그린다. 버튼이 아니므로 Tab 으로 가지 않는다.",
        "닫힌 폴더의 하위 트리는 그리지 않는다. 큰 트리도 펼친 만큼만 렌더된다.",
        "알고 있는 한계: 부모를 접으면 하위 TreeItem 이 언마운트되어, 다시 펼칠 때 안쪽 폴더가 모두 닫혀 있다. 물어보면 '상태를 경로 Set 으로 끌어올리면 유지된다'고 답한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "파일 탐색기처럼 실제로 쓰일 화면이고, 빈 폴더나 보조기술 사용자까지 고려해야 할 때.",
      points: [
        "children: [] 인 빈 폴더도 폴더로 다루고, 펼치면 '비어 있음'을 보여 준다. 펼쳤는데 아무 변화가 없으면 고장으로 보인다.",
        "펼친 동안만 aria-controls 로 하위 목록을 가리킨다. 접혀서 없는 요소를 가리키지 않는다. id 는 useId 로 만들어 이름이 같은 폴더끼리 겹치지 않는다.",
        "▸/▾ 아이콘은 aria-hidden 으로 숨긴다. 상태는 aria-expanded 가 이미 알려 주고, 버튼 이름은 폴더 이름만 남는다.",
        "type=\"button\" 과 들여쓰기 스타일을 준다. 중첩 ul 구조 덕분에 스크린리더는 목록의 단계도 읽는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "부모를 접었다 펴도 하위 폴더 상태가 유지돼야 하거나, '모두 접기'·'현재 파일 위치 펼치기'처럼 바깥에서 펼침을 조작해야 할 때.",
      points: [
        "펼친 폴더를 '/src/components' 같은 경로의 Set 으로 App 에 끌어올린다. 부모를 접어도 Set 은 그대로라 다시 펼치면 안쪽 상태가 돌아온다.",
        "FileTree 는 state 가 없고 expanded 와 onToggle 만 받는다. 모두 접기는 빈 Set 하나로 끝나고, 저장하려면 Set 을 직렬화하면 된다.",
        "key 와 펼침 상태를 이름이 아닌 전체 경로로 식별한다. 서로 다른 폴더 안의 같은 이름이 섞이지 않는다.",
        "지금 과한 이유: 접었다 펼 때 상태 유지가 요구사항에 없고, 한 폴더를 열 때마다 보이는 트리 전체가 다시 렌더된다.",
        "+ 로 바뀌는 조건: 상태 유지·저장·외부 조작이 필요할 때. 노드가 수천 개이거나 화살표 키 탐색(role=\"tree\")까지 필요하면 react-arborist, React Aria Tree 같은 라이브러리가 낫다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "펼침 상태를 각 TreeItem 에 둔 것과 위로 끌어올린 것, 무엇이 다른가요?",
      answer:
        "각 항목에 두면 코드가 짧고, 폴더 하나를 열 때 그 폴더만 다시 렌더된다. 대신 부모를 접으면 하위 컴포넌트가 언마운트되어 상태가 사라지고, 바깥에서 '모두 접기'를 할 방법이 없다. 경로 Set 으로 끌어올리면 상태가 유지되고 저장, 외부 조작이 쉬워지지만, 토글할 때마다 Set 을 가진 컴포넌트 아래가 모두 다시 렌더된다. 요구사항이 상태 유지를 요구할 때 끌어올린다.",
    },
    {
      question: "폴더를 접을 때 언마운트하지 않고 hidden 으로 숨기면 상태가 유지되지 않나요?",
      answer:
        "유지된다. 다만 한 번 펼친 하위 트리는 접어도 계속 DOM 에 남아서, 큰 트리를 여기저기 열어 보면 DOM 이 계속 커진다. 이 문제는 '접으면 숨겨진다'를 텍스트 존재 여부로 검사해서 hidden 으로는 통과하지 못하는 점도 있다. 상태 유지가 목적이면 상태를 끌어올리는 쪽이 DOM 크기와 상태를 분리해서 더 낫다.",
    },
    {
      question: "role=\"tree\" 와 treeitem 을 쓰지 않은 이유는?",
      answer:
        "WAI-ARIA 트리 패턴은 역할만 붙이는 게 아니라, 트리 전체가 Tab 한 칸이고 위아래 화살표로 보이는 항목을 오가며 좌우 화살표로 펼치고 접는 키보드 모델을 약속한다. 그 모델을 다 구현하지 않고 role 만 붙이면, 스크린리더 사용자는 화살표를 눌러도 아무 일이 없는 더 나쁜 트리를 만난다. 중첩 목록과 펼침 버튼(disclosure)은 그 자체로 올바른 패턴이라 시간 안에는 이쪽이 안전하다. 파일 탐색기 수준이면 트리 패턴을 구현하거나 라이브러리를 쓴다.",
    },
    {
      question: "노드가 10만 개라면 어떻게 하나요?",
      answer:
        "닫힌 폴더를 안 그리는 것만으로는 부족하다. 펼친 노드를 깊이 정보와 함께 평평한 배열로 만든 뒤(flatten), 그 배열을 가상 리스트로 화면에 보이는 행만 그린다. 평평한 배열이 있으면 위아래 화살표 이동도 index ±1 로 쉬워진다. 하위 항목이 많으면 폴더를 펼칠 때 children 을 서버에서 받아 오는 지연 로딩을 붙이고, 그동안 aria-busy 로 표시한다.",
    },
    {
      question: "재귀 컴포넌트는 깊이가 아주 깊으면 문제가 되지 않나요?",
      answer:
        "React 는 렌더 단계를 Fiber 반복문으로 처리해서, 컴포넌트가 재귀한다고 그만큼 JavaScript 호출 스택이 쌓이지는 않는다. 파일 트리 수준(수십~수백 단계)의 깊이는 문제가 되지 않는다. 실제 문제는 깊이보다 한 번에 그리는 노드 수다. 데이터를 다루는 일반 재귀 함수(전체 경로 찾기, 개수 세기)는 깊이가 수만이면 스택이 넘칠 수 있으므로 그때는 명시적 스택을 쓰는 반복문으로 바꾼다.",
    },
  ],
};
