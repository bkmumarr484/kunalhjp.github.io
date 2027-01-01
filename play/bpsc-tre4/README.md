# BPSC TRE-4 AI Exam Master

Static single-file web app (`index.html`, embedded CSS+JS, no external dependencies).
Designed to live at `play/bpsc-tre4/` on the GitHub Pages site (kunalhjp.in),
linked as the 3rd card from `play/index.html`.

## What actually works (static reality)

GitHub Pages serves static files only — there is **no server**. Therefore:

- **Profile**: local name + PIN (SHA-256 hashed via `crypto.subtle`), stored in
  the browser's `localStorage`. This is a convenience lock on one device, not
  secure multi-user authentication. PIN cannot be recovered; deleting the
  profile deletes its local data.
- **Data**: syllabus progress, attempts, tests, mistakes, bookmarks, planner,
  revisions, XP/streak, custom questions and chat history are all persisted
  per profile in `localStorage`. Use Settings → Backup Export/Import (JSON) to
  move data between devices. Clearing browser site data deletes it.
- **Question bank**: built-in practice / PYQ-pattern questions only. Nothing is
  labelled a verified PYQ, because none are. Maths numerical variants are
  generated from parameterized templates with computed answers.
- **Marking**: configurable in Settings, default +1 / 0. Verify official
  TRE-4 marking from the BPSC notification before changing it.

## AI Teacher configuration

The AI teacher makes **real** calls to an OpenAI-compatible chat-completions
endpoint using the user's own API key:

1. Open the app → Settings → AI Configuration.
2. Endpoint: e.g. `https://api.openai.com/v1` (the app appends
   `/chat/completions` if missing).
3. Model: e.g. `gpt-4o-mini`. API key: your own key.
4. The key is stored only in this browser's `localStorage` and sent directly
   to the provider. Never commit a key to this repo — GitHub Pages files are
   public.

Caveat: some providers block browser-origin calls (CORS). If calls fail with a
network/CORS error, route them through a small serverless proxy (e.g. a
Cloudflare Worker) that holds the key server-side, and point the endpoint at
the proxy. Without configuration, the teacher answers only from built-in
question-bank notes and says so — it never simulates AI.

## Adding a real backend later (Supabase)

For multi-device sync, real auth, and shared/admin-managed question banks:

1. Create a Supabase project; enable Email auth.
2. Tables: `profiles`, `subjects`, `chapters`, `questions`
   (with `source` classification), `test_sessions`, `test_answers`,
   `study_sessions`, `revision_schedules`, `mistake_notebook`, `bookmarks`,
   `tasks`, `achievements`.
3. Enable Row Level Security so each user reads/writes only their own rows;
   admin role (custom claim) manages questions/syllabus.
4. Replace the `localStorage` persistence layer (`save()` / profile load in
   `index.html`) with Supabase JS client calls; keep the same in-memory `D`
   shape to minimize UI changes.
5. Move AI calls to a Supabase Edge Function holding the provider key as a
   secret; the frontend calls the function with the user's JWT. Add rate
   limiting and per-user token quotas there.
6. Verified PYQs: only add with exam/year/paper/question-number/source
   reference, and set their `source` label accordingly.

## Local admin

Admin section is PIN-gated (same profile PIN) and local-only: add/delete
questions, import/export the bank as JSON/CSV
(`subject,chapter,difficulty,question,opt1,opt2,opt3,opt4,answer(1-4),explanation`).
Syllabus topics are added/removed from the Syllabus page.
