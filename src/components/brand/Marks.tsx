import { cn, hash, seeded } from "@/lib/utils";
import type { DriveId, ExperienceId } from "@/lib/types";
import { DRIVES } from "@/lib/data/content";

/** The ARO wordmark. The O is a ring with a small bindu, and that is the only flourish. */
export function Wordmark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <span
      className={cn("inline-flex items-center font-display text-ink", className)}
      style={{ fontSize: size, lineHeight: 1, letterSpacing: "0.08em", fontWeight: 460 }}
      aria-label="ARO"
      role="img"
    >
      <span aria-hidden>AR</span>
      <svg
        aria-hidden
        width={size * 0.82}
        height={size * 0.82}
        viewBox="0 0 24 24"
        className="ml-[0.06em]"
        style={{ marginTop: size * 0.02 }}
      >
        <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="12" cy="12" r="2.6" fill="#B65F3C" />
      </svg>
    </span>
  );
}

/** A diya. Lit ones flicker, unlit ones are just the bowl. */
export function Diya({ lit = true, size = 28, className, flicker = false }: { lit?: boolean; size?: number; className?: string; flicker?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M3 17.5c0 5.2 5.7 8.7 13 8.7s13-3.5 13-8.7c0-.6-.5-1-1.1-1H4.1c-.6 0-1.1.4-1.1 1Z" fill={lit ? "#B65F3C" : "#E2D6BD"} stroke={lit ? "#7C3B24" : "#C4B48F"} strokeWidth="1.2" />
      <path d="M8 17.5c1.6 1.4 4.8 2.2 8 2.2" fill="none" stroke={lit ? "#E6BBA3" : "#D3C5A6"} strokeWidth="1" strokeLinecap="round" opacity=".7" />
      {lit && (
        <g className={cn("mandala-part", flicker && "animate-flicker")}>
          <path d="M16 4.2c2.7 3 3.7 5 3.7 7a3.7 3.7 0 0 1-7.4 0c0-2 .9-3.8 3.7-7Z" fill="#D9A23F" />
          <path d="M16 8.6c1.2 1.3 1.7 2.2 1.7 3.1a1.7 1.7 0 0 1-3.4 0c0-.9.5-1.8 1.7-3.1Z" fill="#F6E3B0" />
        </g>
      )}
    </svg>
  );
}

/** A pointed petal drawn upward from (cx,cy), then rotated. */
function petal(cx: number, cy: number, r0: number, r1: number, w: number) {
  const len = r1 - r0;
  return `M ${cx} ${cy - r0}
    C ${cx + w} ${cy - r0 - len * 0.28}, ${cx + w * 0.7} ${cy - r1 + len * 0.3}, ${cx} ${cy - r1}
    C ${cx - w * 0.7} ${cy - r1 + len * 0.3}, ${cx - w} ${cy - r0 - len * 0.28}, ${cx} ${cy - r0} Z`;
}

export interface MandalaProps {
  seed: string;
  sankalp: boolean;
  experiences: Record<ExperienceId, boolean>;
  beej: boolean;
  raaste: boolean;
  naksha: boolean;
  className?: string;
  animate?: boolean;
}

const EXP_ORDER: ExperienceId[] = ["hands", "bazaar", "knot", "loom", "petals"];

/**
 * The founder's mandala. It grows with the journey and is seeded from the idea's words,
 * so two founders never get the same one. Progress is the only thing it encodes.
 */
export function Mandala({ seed, sankalp, experiences, beej, raaste, naksha, className, animate = true }: MandalaProps) {
  const rand = seeded(hash(seed || "aro"));
  const offset = Math.floor(rand() * 72);
  const jitter = () => 0.9 + rand() * 0.22;
  const C = 200;

  const outerDots = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return { x: C + Math.cos(a) * 188, y: C + Math.sin(a) * 188 };
  });

  const ring = (n: number, r0: number, r1: number, w: number, rot = 0) =>
    Array.from({ length: n }, (_, i) => ({ a: rot + (360 / n) * i, d: petal(C, C, r0, r1, w * jitter()) }));

  const big = ring(5, 46, 146, 42, offset);
  const inner = ring(10, 24, 62, 12, offset / 2);
  const leaf = ring(15, 150, 178, 10, offset / 3);
  const anim = (delay: number) => (animate ? { animation: `bloom .9s cubic-bezier(.2,.8,.2,1) ${delay}s both` } : undefined);

  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label="Your mandala. It grows as you move through the journey.">
      <g>
        {outerDots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={naksha ? 2.6 : 1.8} fill={naksha ? "#B65F3C" : "#C4B48F"} />
        ))}
      </g>
      <g>
        {leaf.map((p, i) => (
          <g key={i} transform={`rotate(${p.a} ${C} ${C})`}>
            <path d={p.d} className="mandala-part"
              fill={raaste ? "#D79B7C" : "none"} fillOpacity={raaste ? 0.85 : 1}
              stroke={raaste ? "#9C4C2E" : "#C4B48F"} strokeWidth="1" strokeDasharray={raaste ? undefined : "2 3"}
              style={raaste ? anim(0.06 * i) : undefined} />
          </g>
        ))}
      </g>
      <g>
        {big.map((p, i) => {
          const done = experiences[EXP_ORDER[i]];
          return (
            <g key={i} transform={`rotate(${p.a} ${C} ${C})`}>
              <path d={p.d} className="mandala-part"
                fill={done ? "#AEBB9C" : "none"} fillOpacity={done ? 0.9 : 1}
                stroke={done ? "#4E5E41" : "#C4B48F"} strokeWidth={done ? 1.4 : 1.2} strokeDasharray={done ? undefined : "3 4"}
                style={done ? anim(0.1 * i) : undefined} />
            </g>
          );
        })}
      </g>
      <g>
        {inner.map((p, i) => (
          <g key={i} transform={`rotate(${p.a} ${C} ${C})`}>
            <path d={p.d} className="mandala-part"
              fill={beej ? "#E6BBA3" : "none"} stroke={beej ? "#9C4C2E" : "#C4B48F"} strokeWidth="1"
              strokeDasharray={beej ? undefined : "2 3"} style={beej ? anim(0.05 * i) : undefined} />
          </g>
        ))}
      </g>
      <circle cx={C} cy={C} r="16" fill={sankalp ? "#F6F0E3" : "none"} stroke={sankalp ? "#7C3B24" : "#C4B48F"} strokeWidth="1.4" strokeDasharray={sankalp ? undefined : "2 3"} />
      <circle cx={C} cy={C} r="6" fill={sankalp ? "#B65F3C" : "#E2D6BD"} className="mandala-part" style={sankalp ? anim(0) : undefined} />
    </svg>
  );
}

export interface LotusProps {
  /** Petal states by drive. toward: 0 to 2 flames. */
  state: Record<DriveId, { toward: number; away: boolean; opened: boolean }>;
  /** Order around the circle. Shuffled during the experience, numeric at the reveal. */
  order: DriveId[];
  reveal?: boolean;
  activeId?: DriveId | null;
  onPick?: (id: DriveId) => void;
  className?: string;
}

/** An eight-petal lotus (ashtadala). Petal length shows how far you moved toward a moment. */
export function Lotus({ state, order, reveal = false, activeId, onPick, className }: LotusProps) {
  const C = 200;
  return (
    <svg viewBox="0 0 400 400" className={className} role={onPick ? "group" : "img"} aria-label="Eight petals">
      <circle cx={C} cy={C} r="184" fill="none" stroke="#D3C5A6" strokeWidth="1" strokeDasharray="2 5" />
      {order.map((id, i) => {
        const s = state[id];
        const angle = (360 / 8) * i;
        const len = reveal ? 78 + s.toward * 44 : s.opened ? 120 : 92;
        const fill = reveal
          ? s.toward === 2 ? "#D79B7C" : s.toward === 1 ? "#E6BBA3" : "#EDE4D1"
          : s.opened ? (s.toward > 0 ? "#E6BBA3" : "#C6D0B6") : "#DEE4D3";
        const stroke = reveal ? (s.toward > 0 ? "#9C4C2E" : "#C4B48F") : s.opened ? "#4E5E41" : "#96A683";
        const drive = DRIVES.find((d) => d.id === id)!;
        const active = activeId === id;
        return (
          <g key={id} transform={`rotate(${angle} ${C} ${C})`}>
            <path
              d={petal(C, C, 22, 22 + len, 40)}
              fill={fill}
              stroke={active ? "#2A2622" : stroke}
              strokeWidth={active ? 2.2 : 1.4}
              strokeDasharray={s.away && reveal ? "4 3" : undefined}
              style={{ cursor: onPick ? "pointer" : undefined, transition: "all .5s cubic-bezier(.2,.8,.2,1)" }}
              onClick={onPick ? () => onPick(id) : undefined}
              tabIndex={onPick ? 0 : undefined}
              role={onPick ? "button" : undefined}
              aria-label={onPick ? `Petal ${i + 1}${s.opened ? ", opened" : ", closed"}` : undefined}
              onKeyDown={onPick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(id); } } : undefined}
            />
            {reveal && s.away && <circle cx={C} cy={C - 22 - len - 10} r="4" fill="#2A2622" />}
            {!reveal && s.toward > 0 &&
              Array.from({ length: s.toward }).map((_, k) => (
                <circle key={k} cx={C + (k === 0 ? (s.toward === 1 ? 0 : -9) : 9)} cy={C - 22 - len * 0.5} r="5" fill="#D9A23F" stroke="#7C3B24" strokeWidth=".8" />
              ))}
            {!reveal && s.opened && s.away && <circle cx={C} cy={C - 22 - len + 14} r="4" fill="#2A2622" />}
            {reveal && (
              <text
                x={C} y={C - 22 - len * 0.5}
                textAnchor="middle" dominantBaseline="middle"
                transform={`rotate(${-angle} ${C} ${C - 22 - len * 0.5})`}
                fontSize="11" fill="#2A2622" className="font-sans" style={{ pointerEvents: "none" }}
              >
                {drive.short.split(" ").map((w, k, arr) => (
                  <tspan key={k} x={C} dy={k === 0 ? (arr.length > 1 ? -6 : 0) : 13}>{w}</tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}
      <circle cx={C} cy={C} r="20" fill="#F6F0E3" stroke="#7C3B24" strokeWidth="1.4" />
      <circle cx={C} cy={C} r="6" fill="#B65F3C" />
    </svg>
  );
}
