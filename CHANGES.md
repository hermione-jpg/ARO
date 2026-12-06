# ARO: changes in this round

## New
- **Context step (optional)** on /start and in My Profile ("What I brought"):
  - Bring a summary from ChatGPT or Claude. ARO writes a prompt and opens it in chatgpt.com or claude.ai with the prompt filled in (copying it also works). The founder pastes the reply back. `parseBridgeReply` reads the `ARO-PROFILE` block. Its results only ever appear as suggestions.
  - Links (LinkedIn, X, Instagram, GitHub, portfolio, website): paste any link and its type is detected. Links go into the prompt and the decision brief. ARO never fetches them.
  - A short bio: keyword hints only, never ratings.
- **Nudges** (`engine/nudges.ts`, `NudgeBar`): one at a time, rule-based and dismissible, never shown inside an activity. They cover: welcome back, resume a half-done experience, bring context, a missing problem line, directions now open, a scope longer than the runway, a Sakshi, and links for the brief.
- **Take it further** prompt cards (`engine/prompts.ts`) on Idea, Profile, Directions and Roadmap. Each card opens in ChatGPT or Claude, carries only what the founder entered, and asks the assistant not to make up facts.
- **Saved drafts** (`useDraft`): every experience saves its place, so leaving no longer loses work.

## Changed
- /start asks one question per screen, with chips for "who". The problem question is optional and can be filled in later through a nudge.
- Experiences are split into small steps (`StepFrame`, "2 of 6"). Skills and Knot clues are dealt one card at a time (`Deck`), with keys 1 to 4 as shortcuts. Theory sits behind "Why this?". The reflection is now one tap, with an optional note.
- Home: new visitors see one button and three steps. Returning founders see a single "Next up" card, a five-stage trail with later stages locked, and only the current stage expanded.
- The nav shows a lock and an "Opens after…" hint for sections that are not ready yet.
- Direction cards are summary-first, with the full picture folded away. The cards now come before the sliders and fit tables.
- My Profile shows self-reported skills as a summary, with a "Change these" button to edit.
- Fewer repeated "not AI" notes. The Saathi button is a compact icon, and there is more bottom padding so it no longer overlaps content.
- Fixed: the `settle` animation had no keyframe name. The assembled summary no longer pads missing answers with filler.

## Tests
36 engine checks (`npm test`), including the reply parser, link detection, nudges and prompts. A Playwright walk covers onboarding, context import, Hands, leaving and resuming Knot, and mobile overflow on 9 routes.
