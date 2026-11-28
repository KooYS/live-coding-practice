"use client";

import dynamic from "next/dynamic";
import type { Problem } from "@/problems/types";

// The workspace reads saved code from localStorage on first render, so it is client-only.
const Workspace = dynamic(() => import("./Workspace"), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-neutral-500">불러오는 중...</p>,
});

export default function WorkspaceLoader({ problem }: { problem: Problem }) {
  return <Workspace problem={problem} />;
}
