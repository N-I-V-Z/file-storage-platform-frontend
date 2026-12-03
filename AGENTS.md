<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Frontend component, state, and performance conventions

- Keep local state in the smallest component that uses it. Split frequently changing inputs, modals, filters, and list items into focused components; keep data fetching and business logic separate from display components.
- Use TanStack Query for server and async state. Reserve local or global client state for UI behavior. Derive values from existing props and state during render; use `useMemo` only for expensive calculations. Do not copy props to state with `useEffect` or use an effect for work that belongs in an event handler.
- Use `React.memo`, `useMemo`, and `useCallback` only when render cost, large lists, memoized children, or hook dependencies justify them. Use stable unique IDs as list keys. Declare complete hook dependencies and clean up timers, listeners, subscriptions, and abort controllers.
- Lazy load heavy modals, routes, and libraries outside the initial path. Debounce or throttle frequent search, scroll, and resize events. Paginate or virtualize large lists. Lazy load offscreen images and provide dimensions or aspect ratios to avoid layout shifts.
- Keep page and component styling in Tailwind utilities. Limit `app/globals.css` to application-wide theme, fonts, and reset rules. See the workspace `CONVENTION.md` for the full Vietnamese conventions.
