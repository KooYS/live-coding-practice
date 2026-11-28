"use client";

import Link from "next/link";
import { useState } from "react";
import type { Quiz } from "@/quizzes";
import { quizRecordId, recordAttempt } from "@/lib/progress";

// Compare outputs line by line, ignoring blank lines and surrounding spaces.
const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export default function QuizView({ quiz, nextId }: { quiz: Quiz; nextId?: string }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const typed = toLines(text);
  const correct =
    quiz.kind === "output"
      ? typed.length === quiz.output.length && typed.every((line, i) => line === quiz.output[i])
      : picked === quiz.answer;
  const canSubmit = quiz.kind === "output" ? typed.length > 0 : picked !== null;

  const submit = () => {
    setSubmitted(true);
    recordAttempt(quizRecordId(quiz.id), correct, 0);
  };

  const retry = () => {
    setText("");
    setPicked(null);
    setSubmitted(false);
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-5">
      <Link href="/" className="text-sm text-neutral-500">
        ← 목록
      </Link>
      <p className="mt-4 text-xs text-neutral-500">{quiz.category}</p>
      <h1 className="mt-1 text-lg font-bold">{quiz.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed">{quiz.question}</p>

      {quiz.code && (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-neutral-100 p-4 font-mono text-[13px] leading-relaxed dark:bg-neutral-900">
          {quiz.code}
        </pre>
      )}

      {quiz.kind === "output" ? (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={submitted}
          rows={Math.max(4, quiz.output.length + 1)}
          placeholder="한 줄에 하나씩"
          aria-label="예상 출력"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="mt-4 w-full rounded-lg border border-black/15 bg-transparent p-3 font-mono text-base dark:border-white/20"
        />
      ) : (
        <div className="mt-4 space-y-2" role="radiogroup" aria-label="선택지">
          {quiz.choices.map((choice, index) => {
            const isAnswer = submitted && index === quiz.answer;
            const isWrongPick = submitted && index === picked && index !== quiz.answer;
            return (
              <button
                key={choice}
                role="radio"
                aria-checked={picked === index}
                disabled={submitted}
                onClick={() => setPicked(index)}
                className={
                  "block w-full rounded-lg border px-4 py-3 text-left text-[15px] leading-relaxed " +
                  (isAnswer
                    ? "border-green-600 bg-green-50 dark:bg-green-950"
                    : isWrongPick
                      ? "border-red-600 bg-red-50 dark:bg-red-950"
                      : picked === index
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                        : "border-black/15 dark:border-white/20")
                }
              >
                {choice}
              </button>
            );
          })}
        </div>
      )}

      {!submitted ? (
        <button
          onClick={submit}
          disabled={!canSubmit}
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          제출
        </button>
      ) : (
        <section className="mt-5" aria-live="polite">
          <p className={"font-semibold " + (correct ? "text-green-600" : "text-red-600")}>
            {correct ? "정답입니다" : "틀렸습니다"}
          </p>

          {quiz.kind === "output" && (
            <table className="mt-3 w-full border-collapse font-mono text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-500">
                  <th className="py-1 pr-3 font-normal">줄</th>
                  <th className="py-1 pr-3 font-normal">내 답</th>
                  <th className="py-1 font-normal">정답</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.max(typed.length, quiz.output.length) }, (_, i) => (
                  <tr key={i} className="border-t border-black/10 dark:border-white/15">
                    <td className="py-1.5 pr-3 text-neutral-500">{i + 1}</td>
                    <td className={"py-1.5 pr-3 " + (typed[i] === quiz.output[i] ? "text-green-600" : "text-red-600")}>
                      {typed[i] ?? "(없음)"}
                    </td>
                    <td className="py-1.5">{quiz.output[i] ?? "(없음)"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2 className="mt-5 text-sm font-semibold">해설</h2>
          {quiz.explanation.map((paragraph) => (
            <p key={paragraph} className="mt-2 text-[15px] leading-relaxed">
              {paragraph}
            </p>
          ))}
          {quiz.reference && (
            <p className="mt-3 text-sm">
              참고:{" "}
              <a href={quiz.reference.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                {quiz.reference.label}
              </a>
            </p>
          )}

          <div className="mt-5 flex gap-2">
            <button onClick={retry} className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20">
              다시 풀기
            </button>
            {nextId && (
              <Link href={"/q/" + nextId} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white">
                다음 문제
              </Link>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
