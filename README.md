# live-coding-practice

Practice React live-coding problems in the browser, on a phone or a desktop.
Pick a problem, write `App.tsx` against a time limit, look at the live preview, and grade it.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## How it works

- Next.js App Router. Each problem is a static page at `/p/<id>`.
- Bug-fix problems (`src/problems/bugfix/`) use the same grader: the starter runs but misbehaves.
- Quizzes (`src/quizzes/index.ts`) are static pages at `/q/<id>`: predict console output line by line, or pick one choice. No sandbox is involved. `node scripts/check-quizzes.mjs` runs every plain-script output quiz in Node and compares the result with the stored answer.
- The editor and preview are [Sandpack](https://sandpack.codesandbox.io/). Code is bundled and run in an iframe served by CodeSandbox, so grading needs network access.
- Grading does not use Sandpack's Jest runner. `src/sandbox/runtime.ts` injects a small test API (`test`, `expect`, `fn`, fake timers) and an entry file into the sandbox. Pressing 채점 bumps a version file; the sandbox rebundles, unmounts the preview, runs the checks with React Testing Library, and posts the results back.
- Code and records (passed, attempts, best time) are stored in `localStorage`, per browser.
- `reactStrictMode` is off: Sandpack 2.20 loses its bundler connection when effects run twice in development.

## Add a problem

1. Create `src/problems/<id>.ts` exporting a `Problem` (see `src/problems/types.ts`): requirements, `starter`, `tests`, `solution`.
2. Add it to `src/problems/index.ts`.
3. Check in a browser that the starter fails and the solution passes.

Do not use backticks or `${` inside `starter`, `tests`, or `solution`; they live in template literals.
