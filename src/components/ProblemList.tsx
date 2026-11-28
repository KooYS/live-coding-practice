"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { categories, problems } from "@/problems";
import { quizCategories, quizzes } from "@/quizzes";
import {
  formatSeconds,
  getProgressSnapshot,
  getServerSnapshot,
  parseProgress,
  quizRecordId,
  subscribe,
} from "@/lib/progress";

type Item = { recordId: string; href: string; title: string; minutes?: number };

const sections: { title: string; items: Item[] }[] = [
  ...categories.map((category) => ({
    title: category,
    items: problems
      .filter((problem) => problem.category === category)
      .map((problem) => ({
        recordId: problem.id,
        href: "/p/" + problem.id,
        title: problem.title,
        minutes: problem.minutes,
      })),
  })),
  ...quizCategories.map((category) => ({
    title: category,
    items: quizzes
      .filter((quiz) => quiz.category === category)
      .map((quiz) => ({ recordId: quizRecordId(quiz.id), href: "/q/" + quiz.id, title: quiz.title })),
  })),
];

const total = sections.reduce((sum, section) => sum + section.items.length, 0);

export default function ProblemList() {
  const snapshot = useSyncExternalStore(subscribe, getProgressSnapshot, getServerSnapshot);
  const progress = parseProgress(snapshot);
  const passed = (item: Item) => Boolean(progress[item.recordId]?.passed);
  const passedCount = sections.reduce((sum, section) => sum + section.items.filter(passed).length, 0);

  return (
    <>
      <p className="mt-2 text-sm text-neutral-500">
        {total}문제 중 {passedCount}문제 통과
      </p>
      {sections.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-sm font-semibold text-neutral-500">
            {section.title} · {section.items.filter(passed).length}/{section.items.length}
          </h2>
          <ul className="mt-2 divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/15 dark:border-white/15">
            {section.items.map((item) => {
              const record = progress[item.recordId];
              return (
                <li key={item.recordId}>
                  <Link href={item.href} className="flex items-center gap-3 px-4 py-3.5">
                    <span
                      className={"w-4 shrink-0 text-center " + (record?.passed ? "text-green-600" : "text-neutral-300")}
                      aria-label={record?.passed ? "통과" : "미통과"}
                    >
                      {record?.passed ? "✓" : "○"}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    {item.minutes != null && (
                      <span className="shrink-0 text-xs tabular-nums text-neutral-500">
                        {record?.bestSeconds != null
                          ? "최고 " + formatSeconds(record.bestSeconds) + " · "
                          : ""}
                        제한 {item.minutes}분
                      </span>
                    )}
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
