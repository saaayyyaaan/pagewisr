import type {
  CategoryScores,
  Evaluation,
  PreviousRun,
  ProgressItem,
  ProgressReport,
} from "./types";

/**
 * The re-scan floor.
 *
 * The prompt already tells the model that work has to show in the number, and
 * most of the time it does. But "most of the time" is not good enough here:
 * somebody who read the last report, did the work, and came back to the same
 * score has been told their effort was worth nothing, and will not do it a
 * third time. So the rule is enforced on this side of the model as well.
 *
 * It only ever raises a score, it only fires when the model itself wrote down
 * what was fixed and cited the evidence for it, and it never fires when
 * something regressed. A site that did nothing scores exactly what today's
 * page earns — which is the honest half of the same promise.
 */

const KEYS: (keyof CategoryScores)[] = [
  "design",
  "ux",
  "copy",
  "branding",
  "productClarity",
  "positioning",
  "trust",
  "conversionPotential",
  "productIdea",
];

/** Models reach for the display name, so accept either spelling. */
const ALIASES: Record<string, keyof CategoryScores> = {
  conversion: "conversionPotential",
  conversionreadiness: "conversionPotential",
  clarity: "productClarity",
  idea: "productIdea",
  product: "productIdea",
  brand: "branding",
  userexperience: "ux",
  copywriting: "copy",
  visualdesign: "design",
};

const categoryOf = (value: unknown): keyof CategoryScores | null => {
  if (typeof value !== "string") return null;
  const flat = value.toLowerCase().replace(/[^a-z]/g, "");
  return KEYS.find((k) => k.toLowerCase() === flat) ?? ALIASES[flat] ?? null;
};

/** A truncated response can leave any of the four lists missing. */
const list = (value: unknown): ProgressItem[] =>
  (Array.isArray(value) ? value : [])
    .filter((i): i is Record<string, unknown> => Boolean(i) && typeof i === "object")
    .map((i) => ({
      item: String(i.item ?? "").trim(),
      category: categoryOf(i.category),
      evidence: String(i.evidence ?? "").trim(),
    }))
    .filter((i) => i.item);

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * Reconciles a re-scan against the run before it.
 *
 * Returns the evaluation with a cleaned-up `progress` block, and with the
 * scores raised where the work earns it.
 */
export function applyProgress(
  evaluation: Evaluation,
  previous: PreviousRun,
): Evaluation {
  const raw = (evaluation.progress ?? {}) as Partial<ProgressReport>;

  const resolved = list(raw.resolved);
  const partly = list(raw.partly);
  const unchanged = list(raw.unchanged);
  const regressed = list(raw.regressed);

  /* Derived here rather than trusted: the flag is one token the model can get
     wrong, while the four lists are things it just spent paragraphs writing. */
  const improved = resolved.length > 0 && regressed.length === 0;

  const progress: ProgressReport = {
    /* The model likes to retype this from memory. We know the real number. */
    previousScore: previous.overallScore,
    resolved,
    partly,
    unchanged,
    regressed,
    improved,
    summary: raw.summary ?? "",
    adjusted: false,
  };

  if (!improved) return { ...evaluation, progress };

  const scores = { ...evaluation.scores } as CategoryScores;
  let adjusted = false;

  /* Every category with something fixed in it has to read higher than it did.
     A resolved item in "trust" and a trust score that did not move is the
     exact contradiction this exists to catch. */
  for (const item of resolved) {
    const key = item.category;
    if (!key) continue;
    const before = previous.scores?.[key];
    if (typeof before !== "number") continue;
    const floor = clamp(before + 1);
    if ((scores[key] ?? 0) < floor) {
      scores[key] = floor;
      adjusted = true;
    }
  }

  /**
   * How far the composite has to move: one point per fixed item, half that
   * for the half-done ones, capped so a re-scan cannot vault a weak page into
   * the 90s on volume alone. The model's own number wins whenever it is
   * already higher, which it usually is.
   */
  const step = Math.min(8, resolved.length + Math.floor(partly.length / 2));
  const floor = clamp(previous.overallScore + step);
  const overallScore = Math.max(clamp(evaluation.overallScore ?? 0), floor);
  if (overallScore !== evaluation.overallScore) adjusted = true;

  return {
    ...evaluation,
    scores,
    overallScore,
    progress: { ...progress, adjusted },
  };
}
