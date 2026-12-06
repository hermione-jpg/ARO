import type { Metadata } from "next";
import { Block } from "@/components/ui/Block";
import { Lotus } from "@/components/brand/Marks";
import { PageHeader } from "@/components/ui/ui";
import { DRIVES } from "@/lib/data/content";
import type { DriveId } from "@/lib/types";

export const metadata: Metadata = { title: "How ARO works" };

const lotus = Object.fromEntries(DRIVES.map((d) => [d.id, { toward: 1, away: false, opened: true }])) as Record<DriveId, { toward: number; away: boolean; opened: boolean }>;

const HAT = { white: "Draws people in by what feels good and meaningful.", black: "Draws people in by urgency, mystery or fear of loss. ARO uses it lightly.", mixed: "Can pull either way, depending on how it is used." } as const;

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="How ARO works"
        lead="ARO is a prototype. This page says what is real, what is a rule and what is a placeholder, so you know how much weight to give anything on screen."
      />

      <Block title="Three kinds of knowing" first>
        <div className="space-y-4 text-[16px] text-ink-soft">
          <p><span className="font-medium text-ink">Seen.</span> What ARO watched you do inside an experience, such as where you put your diyas when the week shrank.</p>
          <p><span className="font-medium text-ink">Said.</span> What you told it about yourself, such as a skill you placed under “I can do this”. ARO treats it as a claim until something tests it.</p>
          <p><span className="font-medium text-ink">Unknown.</span> What nobody has checked. The profile lists these openly, and the biggest one is always that no real user has tried your idea.</p>
          <p>ARO never gives you a personality type. A few small moments cannot say who you are.</p>
        </div>
      </Block>

      <Block title="Rules today, a model later">
        <div className="space-y-4 text-[16px] text-ink-soft">
          <p>Every reading, breakdown, direction and roadmap in this version comes from fixed rules in plain code, plus placeholder numbers such as how many hours a small piece of work takes. There is no AI model and no account. Saathi, the companion, answers from the same rules and your saved answers.</p>
          <p>The structure is ready for a language model. When one is added, the screens that use it will say so in the same place where they now say “rules”.</p>
          <p>Everything you enter is saved in this browser on this device. Nothing is sent anywhere.</p>
        </div>
      </Block>

      <Block title="Bringing your own context" note="All optional.">
        <div className="space-y-4 text-[16px] text-ink-soft">
          <p>ARO does not log in to ChatGPT, Claude, LinkedIn or anything else, and it never opens your links. Instead it writes a prompt that opens in your own assistant. The assistant answers from what it already knows about you, and you paste the answer back.</p>
          <p>The prompt asks it to say “unknown” rather than guess. ARO reads the answer with simple rules and shows it as suggestions. Nothing counts until you place it yourself.</p>
          <p>At a few moments, such as choosing a direction, ARO also offers a ready-made prompt to take the thinking further in your assistant. It carries only what you entered here.</p>
        </div>
      </Block>

      <Block title="Ideas it borrows" note="Each is used as a lens for reflection, not as a test.">
        <dl className="space-y-6 text-[16px]">
          <div>
            <dt className="font-display text-xl">Effectuation</dt>
            <dd className="mt-1 text-ink-soft">Research by Saras Sarasvathy on how experienced founders decide. Start from what you have, who you know and what you can afford to lose. Used in <em>Open your hands</em> and in the affordable-loss check on every direction.</dd>
          </div>
          <div>
            <dt className="font-display text-xl">The four aims <span className="deva text-clay-600">पुरुषार्थ</span></dt>
            <dd className="mt-1 text-ink-soft">Dharma, artha, kama and moksha, from Indian thought: purpose, livelihood, delight and freedom. You place eight diyas across them, and each direction shows how closely it leans the way you asked.</dd>
          </div>
          <div>
            <dt className="font-display text-xl">The rasas <span className="deva text-clay-600">रस</span></dt>
            <dd className="mt-1 text-ink-soft">Indian aesthetics names the moods that art stirs in us. ARO uses six, shortened, for the reflection after each experience. They are for you to look back on, not scored.</dd>
          </div>
          <div>
            <dt className="font-display text-xl">Octalysis</dt>
            <dd className="mt-1 text-ink-soft">A framework by Yu-kai Chou that names eight core drives behind why people do things. It was built to design engaging products, not to measure people. ARO uses it twice: to shape how the experiences work, and in <em>Eight petals</em> as a mirror. Read that result as one afternoon&apos;s reflection.</dd>
          </div>
        </dl>
      </Block>

      <Block title="Octalysis, as ARO uses it" note="The eight petals of the lotus, and where each drive shows up in the product.">
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,19rem)_1fr]">
          <Lotus state={lotus} order={DRIVES.map((d) => d.id)} reveal className="mx-auto h-auto w-full max-w-[19rem]" />
          <ul className="space-y-5">
            {DRIVES.map((d) => (
              <li key={d.id}>
                <p className="font-display text-lg leading-tight">{d.name}</p>
                <p className="mt-0.5 text-[15px] text-ink-soft">{d.aroUses}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">{HAT[d.hat]}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 max-w-2xl text-sm text-ink-muted">Octalysis is the work of Yu-kai Chou. ARO is not affiliated with it. There are no points, badges or streaks here on purpose. The only reward is that the mandala grows and you see more clearly.</p>
      </Block>
    </div>
  );
}
