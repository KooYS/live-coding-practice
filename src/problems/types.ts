export type Category =
  | "상태와 리스트"
  | "이펙트와 비동기"
  | "커스텀 훅"
  | "UI 컴포넌트"
  | "폼"
  | "구조"
  | "JavaScript 구현"
  | "버그 수정"
  | "디자인 패턴";

export type Problem = {
  id: string;
  title: string;
  category: Category;
  /** Time limit in minutes. */
  minutes: number;
  summary: string;
  requirements: string[];
  /** Related reading or a similar exercise elsewhere. */
  reference?: { label: string; url: string };
  /** Contents of /App.tsx when the problem is first opened. */
  starter: string;
  /** Contents of /lcp-checks.tsx. Hidden from the editor. Not named *.test.tsx: the bundler would run it with its own Jest. */
  tests: string;
  /** Reference solution. Must pass `tests`. */
  solution: string;
  /** Alternative answers for different situations, shown in place of `solution`. Each must pass `tests`. */
  answers?: Answer[];
  /** Questions an interviewer is likely to ask about the answers. */
  followUps?: FollowUp[];
};

export type Answer = {
  /** Short tab label, e.g. "시간 안에" or "확장 대비". */
  label: string;
  /** The situation where this answer is the right choice. */
  when: string;
  /** What this answer does differently and why, one short sentence each. */
  points: string[];
  code: string;
};

export type FollowUp = { question: string; answer: string };
