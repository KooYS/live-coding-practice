import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getQuiz, quizzes } from "@/quizzes";
import QuizView from "@/components/QuizView";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return quizzes.map((quiz) => ({ id: quiz.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: getQuiz(id)?.title };
}

async function QuizPage({ params }: Props) {
  const { id } = await params;
  const quiz = getQuiz(id);
  if (!quiz) notFound();
  const next = quizzes[quizzes.indexOf(quiz) + 1];
  return <QuizView key={quiz.id} quiz={quiz} nextId={next?.id} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-neutral-500">불러오는 중...</p>}>
      <QuizPage params={params} />
    </Suspense>
  );
}
