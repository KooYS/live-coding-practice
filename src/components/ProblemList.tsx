"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { categories, problems } from "@/problems";
import {
  formatSeconds,
  getProgressSnapshot,
  getServerSnapshot,
  parseProgress,
  subscribe,
} from "@/lib/progress";

export default function ProblemList() {
  const snapshot = useSyncExternalStore(subscribe, getProgressSnapshot, getServerSnapshot);
  const progress = parseProgress(snapshot);
  const passedCount = problems.filter((problem) => progress[problem.id]?.passed).length;

  return (
    <>
      <p className="mt-2 text-sm text-neutral-500">
        {problems.length}문제 중 {passedCount}문제 통과
      </p>
      {categories.map((category) => (
        <section key={category} className="mt-8">
          <h2 className="text-sm font-semibold text-neutral-500">{category}</h2>
          <ul className="mt-2 divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/15 dark:border-white/15">
            {problems
              .filter((problem) => problem.category === category)
              .map((problem) => {
                const record = progress[problem.id];
                return (
                  <li key={problem.id}>
                    <Link href={"/p/" + problem.id} className="flex items-center gap-3 px-4 py-3.5">
                      <span
                        className={"w-4 shrink-0 text-center " + (record?.passed ? "text-green-600" : "text-neutral-300")}
                        aria-label={record?.passed ? "통과" : "미통과"}
                      >
                        {record?.passed ? "✓" : "○"}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{problem.title}</span>
                      <span className="shrink-0 text-xs tabular-nums text-neutral-500">
                        {record?.bestSeconds != null
                          ? "최고 " + formatSeconds(record.bestSeconds) + " · "
                          : ""}
                        제한 {problem.minutes}분
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </>
  );
}
