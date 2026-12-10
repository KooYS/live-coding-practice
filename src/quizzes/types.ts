// Questions that are answered, not coded: predict console output, or pick one choice.

export type QuizCategory =
  | "JavaScript 기초"
  | "비동기와 이벤트 루프"
  | "React 동작 원리"
  | "브라우저와 웹";

type QuizBase = {
  id: string;
  title: string;
  category: QuizCategory;
  question: string;
  code?: string;
  /** Shown after answering. One paragraph per item. */
  explanation: string[];
  reference?: { label: string; url: string };
};

/** The answer is the console output, one line per entry. */
export type OutputQuiz = QuizBase & {
  kind: "output";
  output: string[];
  /**
   * Set when the code is a React component named App instead of a plain script.
   * The answer is what is logged after the listed buttons are clicked in order,
   * or everything logged on mount when the list is empty.
   */
  react?: { clicks: string[] };
};
export type ChoiceQuiz = QuizBase & { kind: "choice"; choices: string[]; answer: number };
export type Quiz = OutputQuiz | ChoiceQuiz;
