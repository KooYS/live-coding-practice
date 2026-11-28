import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProblem, problems } from "@/problems";
import WorkspaceLoader from "@/components/WorkspaceLoader";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return problems.map((problem) => ({ id: problem.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: getProblem(id)?.title };
}

async function ProblemWorkspace({ params }: Props) {
  const { id } = await params;
  const problem = getProblem(id);
  if (!problem) notFound();
  return <WorkspaceLoader problem={problem} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-neutral-500">불러오는 중...</p>}>
      <ProblemWorkspace params={params} />
    </Suspense>
  );
}
