---
description: Save where this session is, so the next one (after /clear or a restart here) continues from it
argument-hint: "[what the next session will do, or anything it must know]"
---

The person is about to clear or restart this session and wants the next one to start with the
right context without retyping anything. Do these steps, then stop.

**Pick the mode first.** Read `$ARGUMENTS`:
- **continue** (no arguments, or they describe this same work): the next session keeps going.
  Write a full brief.
- **new task** (the arguments describe different work): the next session starts something else.
  Write a lean brief: background only, so the new task is not polluted. Do not list pending
  steps, TODOs or the old next step, and do not tell the next session to resume anything.
- If it is unclear, treat it as **continue**.

1. **Memory.** If Engram memory tools are available, save a session summary for this project
   (Goal, Discoveries, Accomplished, Next Steps, Relevant Files). Skip this step if they are not.
   The brief must stand on its own without Engram.

2. **Brief file.** Write one Markdown file to `$HOME/.claude/wraps/` (absolute path; create
   the folder if needed), named `<YYYYMMDD-HHMMSS>-<short-topic-slug>.md`. It must start with this
   header, using the absolute current working directory of this session:

   ```
   ---
   cwd: <absolute cwd>
   ---
   ```

   Then the brief, written to the next session as its prompt, in the language the person has been
   writing in. Facts only, no greeting. Leave out secrets, tokens and personal data: the brief
   becomes the next session's prompt.

   Rules for both modes:
   - Do not retell what other artifacts already hold (commits, diffs, PRs, issues, specs, ADRs,
     Engram notes). Point to them: branch, commit hash, PR or issue number, file path.
   - Write in full only what lives nowhere else: decisions and constraints the person stated
     (quoted when short), things tried that failed and why, non-obvious findings.
   - End with **Suggested skills**: the skills from this session's available skills that the next
     session should invoke (for example the flow map or testing skills), one line each with the
     reason. Omit the section if none apply.

   **continue** mode, in this order:
   - **Focus**: `$ARGUMENTS` if given, otherwise the goal. Everything below serves it.
   - **Goal**: what we are building or fixing, and why.
   - **Done**: only pointers to branches, commits and PRs.
   - **Next**: the next concrete step first, then the rest.
   - **TODOs**: a table (task, status, notes) when there is more than one open item.
   - **Decisions and constraints**, and what failed.
   - **Key files** and how to check the work (test commands).

   **new task** mode:
   - Start with this line: `Background only. The person will give a different task next; do not
     resume the work below.`
   - **Previous work**: two or three lines, with pointers (branch, PR, path).
   - **Carry over**: only the decisions, conventions or findings likely to matter to the new task.
     Leave out anything that does not.
   - **Suggested skills**, if any apply to the new task in `$ARGUMENTS`.

3. **Reply** with one short line naming the file and the mode used, and saying: run `/clear` (or
   exit and start Claude again in this folder) and the next session loads it once by itself; if it
   does not show "Wrap loaded", run `/unwrap`.
