"use client";

import { useState } from "react";
import type { Problem } from "@/problems/types";

const codeClass =
  "mt-3 overflow-x-auto rounded-md bg-neutral-100 p-3 font-mono text-xs leading-relaxed dark:bg-neutral-900";

/** The reference answers of a problem: one tab per answer, plus the follow-up questions. */
export default function Solutions({ problem }: { problem: Problem }) {
  const answers = problem.answers ?? [];
  const followUps = problem.followUps ?? [];
  // Tabs are the answers, then "꼬리 질문" at index answers.length.
  const [tab, setTab] = useState(0);

  if (answers.length === 0) return <pre className={codeClass}>{problem.solution}</pre>;

  const labels = answers.map((answer) => answer.label);
  if (followUps.length > 0) labels.push("꼬리 질문");
  const answer = answers[tab];

  return (
    <div className="mt-3">
      <div role="tablist" aria-label="풀이" className="flex flex-wrap gap-1">
        {labels.map((label, i) => (
          <button
            key={label}
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={
              "rounded-md px-2.5 py-1.5 text-sm " +
              (tab === i ? "bg-blue-600 font-semibold text-white" : "border border-black/15 dark:border-white/20")
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-3">
        {answer ? (
          <>
            <p className="text-sm leading-relaxed">
              <span className="font-semibold">언제: </span>
              {answer.when}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {answer.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <pre className={codeClass}>{answer.code}</pre>
          </>
        ) : (
          <ul className="space-y-2">
            {followUps.map((item) => (
              // Answers start hidden so the question can be answered out loud first.
              <li key={item.question}>
                <details className="rounded-md border border-black/10 p-3 dark:border-white/15">
                  <summary className="cursor-pointer text-sm font-semibold leading-relaxed">
                    {item.question}
                  </summary>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{item.answer}</p>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
