# ARO

**Know yourself. Know your idea. Find your way.**

ARO is a Founder Discovery and Decision Companion for first-time founders in India. It helps someone who already has an idea work out three things: who they are as a builder, what the idea actually needs, and what they can realistically pursue. It ends in a decision brief and an editable roadmap.

There are no forms to fill in. The founder goes through five short, game-like experiences, and ARO reads their choices with fixed, readable rules. **ARO does not use AI.** Every screen that shows a reading says so, and the code is built so a language model could take over from the rules later.

> Sample data: the app ships with a sample founder, Meera, and her idea "Bol Khata", a voice-first credit book for kirana shops in Nanded. The sample is labelled wherever it appears.

---

## Contents

- [Quick start](#quick-start)
- [The journey](#the-journey)
- [Bringing your own context](#bringing-your-own-context)
- [Nudges and prompts](#nudges-and-prompts)
- [How it stays honest](#how-it-stays-honest)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How the rule engines work](#how-the-rule-engines-work)
- [Data and storage](#data-and-storage)
- [Testing](#testing)
- [Deploying](#deploying)
- [Known limitations](#known-limitations)
- [Possible next steps](#possible-next-steps)
- [Credits](#credits)

---

## Quick start

You need Node.js 18.18 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Production build |
| `npm start` | Serves the production build |
| `npm test` | Runs the rule-engine tests (36 checks) |
| `npm run lint` | Type-checks the project (`tsc --noEmit`) |

There are no environment variables and no API keys.

To see every screen with data in it, open the home page and choose **See a sample journey**. Use **Start over** in the sidebar to clear it.

---

## The journey

The journey has five stages. The home screen shows only the next step and a short path. Later stages stay locked until they would be useful.

1. **Your idea** (`/start`). One question per screen, mostly answered by tapping: what you are building, who it is for, what goes wrong for them today (optional), how far along you are, and optional context about yourself. You finish by naming the idea and writing a one-line *Sankalp* (resolve).
2. **Know yourself.** Five experiences (`/experiences/[id]`), each made of a few short steps. Progress is saved as you go.

   | Experience | What you do | What it looks at |
   |---|---|---|
   | Open your hands | Deal skill cards into four piles; pick who you can call and what pulls at you; set time, runway and affordable loss; place 8 diyas across the four aims | Self-reported skills, resources, preferences (Effectuation, Purusharthas) |
   | A week in the bazaar | Spend 10 diyas on 7 demands, then re-plan after a twist on Wednesday | Prioritising, trade-offs, adapting |
   | Untie the knot | Read a messy case, sort 12 clues, name the core problem, pin evidence, link factors | Breaking a problem down, systems thinking |
   | Weave the first journey | Build a new user's first minutes within a thread budget, then cut when a thread snaps | Product thinking, scoping |
   | Eight petals | Open 8 moments, light 5 flames, step away from 2 | Motivation, through the Octalysis drives |

   Each experience ends with a one-tap reflection (six *rasas*) and a sealed reveal of what ARO noticed.
3. **Shape the idea** (`/idea`). The idea is broken into building blocks. You choose a scope (Seed, Sapling, Tree, or custom), add your own blocks, and see the skills, dependencies and hours involved.
4. **Choose a way** (`/directions`). Three directions for the *same* idea: build a narrow prototype yourself, learn as you build, or build with a partner. Each one shows its fit, its trade-offs and a side-by-side comparison. You can also adjust your hours, runway and affordable loss and watch the directions change.
5. **Your roadmap** (`/roadmap`). An editable plan with milestones, next actions, assumptions to test, skills to develop, support needed, and a *Sakshi* (someone who will check in on you). It can be copied, downloaded or printed as a Markdown decision brief.

**My Profile** (`/profile`) keeps three things apart: what you were *seen* doing, what you *said* about yourself, and what is still *unknown*. You can dismiss any observation that does not sound like you.

**Saathi** is the companion panel, available on every page. It answers from rules and your saved answers, and it says plainly that it is not an AI model.

---

## Bringing your own context

All of this is optional. It lives on the start flow and under **What I brought** in My Profile.

- **A summary from ChatGPT or Claude.** ARO writes a prompt and opens it in a new tab on chatgpt.com or claude.ai with the prompt already filled in. Copying the prompt also works. The prompt asks the assistant to describe you from what it already knows, and from your links if it can browse them. It asks for "unknown" instead of guesses and for a fixed `ARO-PROFILE` block. You paste the answer back, and ARO reads it into *suggested* skill placements, interests, people you can call and weekly hours. Nothing counts until you place it yourself in Open your hands.
- **Links.** LinkedIn, X, Instagram, GitHub, a portfolio or a website. Paste any link and its type is detected. Links go into the prompt and into your decision brief.
- **A few lines about you.** ARO only looks for words that hint at skills and interests, and shows them as hints. It never rates you from them.

ARO never logs in to these services and never fetches your links. Everything stays in your browser.

> The links that open with the prompt filled in (`chatgpt.com/?q=` and `claude.ai/new?q=`) work today but are not officially documented, so they could change. **Copy prompt** always works as a fallback.

---

## Nudges and prompts

**Nudges** (`src/lib/engine/nudges.ts`) are chosen by rules. Only one shows at a time, it can be dismissed, and a dismissal sticks. Nudges never appear inside an experience. They cover:

- welcome back after a break
- resume a half-finished experience
- bring your context
- add the missing problem line
- directions are now open
- your scope runs past your runway
- name a Sakshi
- add links for your brief

**Take it further** prompt cards (`src/lib/engine/prompts.ts`) appear on Idea, Profile, Directions and Roadmap. Examples are "Challenge my idea", "Write my first user conversations", "Pressure-test this direction" and "Plan my first week". Each card opens in ChatGPT or Claude, carries only what the founder entered, and asks the assistant not to invent statistics, names or quotes.

---

## How it stays honest

- **Seen, said and unknown are kept apart.** A skill you claim stays "self-reported" until an activity shows it, and gaps are listed openly.
- **No personality types.** Observations are "a glimpse" (one moment) or "seen clearly" (consistent across the activity), and never a verdict.
- **Frameworks are lenses, not tests.** Octalysis is credited and labelled as a design framework, not a validated assessment.
- **Placeholder numbers are named as placeholders.** See `src/lib/engine/assumptions.ts`.
- **No invented facts or metrics** in the copy or in the prompts ARO writes.

---

## Tech stack

- Next.js 15 (App Router) and React 19
- TypeScript
- Tailwind CSS v3
- lucide-react for icons
- @dnd-kit for drag and drop (used in the Loom)
- Fonts: Newsreader, Instrument Sans and Tiro Devanagari Hindi, self-hosted through Fontsource
- `tsx` for running the tests

---

## Project structure

```
src/
  app/
    page.tsx                 Home: welcome, or "Next up" with the journey path
    start/                   One-question-per-screen idea setup and the context step
    experiences/[id]/        The five experiences (gated on the idea)
    profile/  idea/  directions/  roadmap/  about/
    layout.tsx  globals.css  error.tsx  not-found.tsx
  components/
    shell/AppShell.tsx       Sidebar, mobile tab bar, nudge bar, Saathi button
    experiences/             Runner (intro, play, reflect, reveal), Deck, and one file per experience
    context/                 ContextPanel (assistant, links, bio) and TakeFurther prompt cards
    companion/               Saathi panel and NudgeBar
    ui/                      Buttons, chips, sliders, StepFrame/StepProgress/WhyThis, Block
    brand/Marks.tsx          Wordmark, Diya, generative Mandala, Lotus
  lib/
    types.ts                 Every stored and derived shape
    store.tsx                React context, localStorage persistence, drafts, derived state
    useDraft.ts              Experience state that survives leaving the page
    sample.ts                Empty state and the sample founder
    data/                    content.ts (skills, drives, aims, rasas, experiences), scenarios.ts
    engine/                  The rule engines (see below)
scripts/engine-test.ts       Engine tests
```

---

## How the rule engines work

Every engine is a plain function of saved state, in `src/lib/engine/`:

| File | Job |
|---|---|
| `evidence.ts` | Turns choices in the experiences into observations and demonstrated skills |
| `breakdown.ts` | Reads keywords in the idea to pick building blocks from a library, applies the scope, and totals skills and hours |
| `fit.ts` | Sorts the skills the idea needs into "can do", "can learn" and "needs support", and checks time, money and access |
| `directions.ts` | Builds the three directions and scores their fit with your skills, limits and four aims |
| `roadmap.ts` | Turns the chosen direction into milestones, actions and assumptions |
| `journey.ts` | Tracks progress, the five stages, what to do next, and what is still unknown |
| `context.ts` | Cleans and detects links, writes the assistant prompt, parses the reply, and finds keyword hints |
| `nudges.ts` | Picks one nudge for the current page |
| `prompts.ts` | Writes the "take it further" prompts |
| `companion.ts` | Saathi's rule-based answers, behind a `CompanionProvider` interface |
| `exporters.ts` | Writes the Markdown decision brief |
| `assumptions.ts` | Placeholder numbers in one place |

To move to a language model, implement `CompanionProvider` in `companion.ts` and swap the provider in `components/companion/Saathi.tsx`. The observation and breakdown functions are already pure, so each can be replaced the same way.

---

## Data and storage

- All state is saved in `localStorage` under the key `aro.v1`. There is no server, account or analytics.
- Saving happens shortly after each change, and straight away if the tab is hidden or closed.
- If saved data cannot be read, ARO starts fresh and keeps the old data under `aro.v1.backup`.
- Unfinished experiences are kept as drafts and cleared once the experience is saved.
- **Start over** in the sidebar clears everything.

---

## Testing

```bash
npm test
```

The tests use the sample founder, an empty state and edge cases. They cover:

- scenario data
- observations
- breakdown and scope
- fit
- directions and constraints
- roadmap and brief
- journey progress
- link detection and the assistant prompt
- parsing pasted replies (including markdown)
- nudges
- prompts
- every suggested Saathi question

A Playwright browser walk was also run during development. It is not included in the repo. It covered onboarding, importing context, Open your hands, leaving and resuming an experience, and mobile layout on nine routes.

---

## Deploying

ARO is ready for Vercel:

1. Push the project to a Git repository.
2. Import it in Vercel. The framework is detected automatically.
3. Deploy. No environment variables are needed.

It also runs anywhere that runs Node: `npm run build && npm start`.

---

## Known limitations

- **Rules, not AI.** Readings are only as good as the rules behind them.
- **Placeholder numbers.** S/M/L work = 20/60/140 hours, focus factor 0.7, 40 hours to learn a skill, Rs 500 per hour, Rs 8,000 base cash, partner share 0.7. None of these comes from real data.
- **One scenario per experience.** Observations are glimpses from a single scenario, not a measure of the person.
- **One browser only.** Progress lives in `localStorage`, so it does not sync across devices.
- **Assistant links can change.** The ChatGPT and Claude links depend on undocumented URL parameters.
- **The pasted-reply parser expects the `ARO-PROFILE` format.** It tolerates markdown and small wording changes, but not free-form prose.

---

## Possible next steps

- Swap the rule-based companion and observations for a language model behind the existing interfaces.
- Add more scenarios to each experience.
- Add accounts and sync.
- Add Hindi and Marathi interfaces.
- Offer optional API-key connections to ChatGPT or Claude, alongside the copy-and-paste bridge.

---

## Credits

- **Octalysis** is the work of Yu-kai Chou. ARO is not affiliated with it.
- **Effectuation** is from the research of Saras Sarasvathy.
- The **Purusharthas** (four aims of life) and the **rasas** come from Indian philosophy and aesthetics, and are used here as reflective lenses.
