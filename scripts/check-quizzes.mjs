// Runs every plain-script output quiz in Node and compares the real output with the stored answer.
// Usage: node scripts/check-quizzes.mjs   (needs a Node version that can import .ts files)
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const files = ["basics", "javascript", "asynchronous", "react", "web"];
const dir = mkdtempSync(join(tmpdir(), "quiz-"));
let checked = 0;
let bad = 0;

for (const name of files) {
  const data = await import(new URL("../src/quizzes/" + name + ".ts", import.meta.url));
  for (const quiz of Object.values(data).flat()) {
    if (quiz.kind !== "output" || quiz.react) continue;
    const file = join(dir, quiz.id + ".cjs");
    writeFileSync(file, quiz.code);
    const actual = execFileSync("node", [file], { encoding: "utf8" }).trimEnd().split("\n");
    checked++;
    if (JSON.stringify(actual) !== JSON.stringify(quiz.output)) {
      bad++;
      console.log("MISMATCH " + quiz.id + "\n  actual:   " + JSON.stringify(actual) + "\n  expected: " + JSON.stringify(quiz.output));
    }
  }
}

console.log(checked + " checked, " + bad + " mismatched");
process.exit(bad ? 1 : 0);
