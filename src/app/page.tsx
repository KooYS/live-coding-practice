import ProblemList from "@/components/ProblemList";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="text-xl font-bold">라이브 코딩 연습</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
        구현 문제는 제한 시간 안에 React 코드를 짜서 채점하고, 버그 수정 문제는 잘못 동작하는 코드를 고칩니다. 출력 예측과 개념 확인은 답을 골라 바로 확인합니다. 코드와 기록은 이 브라우저에만 저장됩니다.
      </p>
      <ProblemList />
    </main>
  );
}
