import type { Quiz, QuizCategory } from "./types";
import { basics } from "./basics";
import { javascript } from "./javascript";
import { asynchronous } from "./asynchronous";
import { react } from "./react";
import { web } from "./web";

export type { Quiz, QuizCategory } from "./types";

export const quizCategories: QuizCategory[] = [
  "JavaScript 기초",
  "비동기와 이벤트 루프",
  "React 동작 원리",
  "브라우저와 웹",
];

const all: Quiz[] = [...basics, ...javascript, ...asynchronous, ...react, ...web];

// Ordered by category, so "next" stays within a topic until it is finished.
export const quizzes: Quiz[] = quizCategories.flatMap((category) =>
  all.filter((quiz) => quiz.category === category)
);

export const getQuiz = (id: string) => quizzes.find((quiz) => quiz.id === id);
