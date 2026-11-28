import ProblemList from "@/components/ProblemList";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="text-xl font-bold">라이브 코딩 연습</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
        문제를 고르고, 제한 시간 안에 React 코드를 짠 뒤 채점합니다. 코드와 기록은 이 브라우저에만 저장됩니다.
      </p>
      <ProblemList />
    </main>
  );
}
