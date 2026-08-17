import "server-only";

import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  ThinkingLevel,
  type GenerateContentConfig,
} from "@google/genai";

import { SYSTEM_INSTRUCTION, buildUserPrompt } from "./prompt";
import { gatherEvidence } from "./extract";
import type { CaptureProgress } from "./capture";
import type {
  Evaluation,
  PageBlock,
  PageEvidence,
  PreviousRun,
  ScoreNote,
} from "./types";

export const MODEL = process.env.PAGEWISR_MODEL ?? "gemini-3.5-flash-lite";

/**
 * No fallback models: this is the only model the report is written with, so a
 * busy quota is waited out rather than answered by a different model whose
 * voice and judgement would not match. Set PAGEWISR_FALLBACK_MODELS only if
 * that ever needs to change.
 */
const FALLBACK_MODELS = (process.env.PAGEWISR_FALLBACK_MODELS ?? "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

/** Waits between attempts. Vertex quota windows are per minute. */
const BACKOFF_MS = [8_000, 20_000, 35_000, 50_000];

/** Google is busy, not broken. Worth waiting for. */
const RETRYABLE =
  /RESOURCE_EXHAUSTED|429|UNAVAILABLE|503|500|INTERNAL|deadline|ECONNRESET|fetch failed/i;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Thrown when every model and every retry was rate limited. */
export class ModelBusyError extends Error {
  constructor() {
    super(
      "Google's AI service is rate limiting this project right now, so the written report could not be generated. Everything measured on your page is still below.",
    );
    this.name = "ModelBusyError";
  }
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const project = process.env.GOOGLE_CLOUD_PROJECT ?? "pagewisr";
  const location = process.env.GOOGLE_CLOUD_LOCATION ?? "global";
  client ??= new GoogleGenAI({
    vertexai: true,
    project,
    location,
  });
  return client;
}

/** Generation config, per the PageWisr engine specification. */
function generationConfig(): GenerateContentConfig {
  return {
    systemInstruction: SYSTEM_INSTRUCTION,
    maxOutputTokens: 65535,
    temperature: 0.4,
    thinkingConfig: {
      thinkingLevel: ThinkingLevel.MEDIUM,
    },
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.OFF,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.OFF,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.OFF,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.OFF,
      },
    ],
    tools: [{ googleSearch: {} }, { googleMaps: {} }],
    toolConfig: {
      retrievalConfig: {
        languageCode: "en_US",
      },
    },
  };
}

export type AnalyzeOptions = {
  goal?: string;
  audience?: string;
  /**
   * The last run of this same site by this same account, when there is one.
   * It turns the report into a comparison: the model is shown what it asked
   * for last time and has to say what happened to each item.
   */
  previous?: PreviousRun;
};

/**
 * Streams the raw model output for a website.
 * Evidence extraction happens first so the model can only judge
 * what was actually on the page.
 */
export async function* streamEvaluation(
  url: string,
  opts: AnalyzeOptions = {},
): AsyncGenerator<
  | { type: "evidence"; evidence: PageEvidence }
  | { type: "progress"; progress: CaptureProgress }
  | { type: "delta"; text: string }
  | { type: "done"; raw: string }
> {
  /* The capture takes half a minute, so its progress is pushed onto a queue
     and drained here rather than being lost while we await it. */
  const queue: CaptureProgress[] = [];
  let wake: (() => void) | null = null;

  const evidencePromise = gatherEvidence(url, (event) => {
    queue.push(event);
    wake?.();
  }).finally(() => wake?.());

  let settled = false;
  void evidencePromise.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );

  while (!settled || queue.length) {
    if (!queue.length) {
      await Promise.race([
        new Promise<void>((resolve) => {
          wake = resolve;
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 250)),
      ]);
      wake = null;
      continue;
    }
    yield { type: "progress", progress: queue.shift()! };
  }

  const evidence = await evidencePromise;
  yield { type: "evidence", evidence };

  const prompt = buildUserPrompt(evidence, opts);

  /**
   * A 429 from Vertex means "too many requests right now", not "this will
   * never work". Wait, try again, and try the other models the project has
   * before giving up on the written report.
   */
  const open = async () => {
    const models = [MODEL, ...FALLBACK_MODELS];
    let lastError: unknown = null;

    for (const model of models) {
      const isLastModel = model === models[models.length - 1];

      for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt += 1) {
        try {
          return await getClient().models.generateContentStream({
            model,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: generationConfig(),
          });
        } catch (error) {
          lastError = error;
          const message = error instanceof Error ? error.message : String(error);

          /* A model this project cannot see is not worth retrying. */
          if (/NOT_FOUND|PERMISSION_DENIED|was not found/i.test(message)) break;
          if (!RETRYABLE.test(message)) throw error;

          const waitMs = BACKOFF_MS[attempt];
          if (waitMs == null) break;

          yieldNotice(
            `Google is rate limiting this project. Waiting ${Math.round(
              waitMs / 1000,
            )}s and trying again${
              isLastModel ? ` (${attempt + 1} of ${BACKOFF_MS.length})` : ""
            }.`,
          );
          await sleep(waitMs);
        }
      }
    }

    if (lastError && RETRYABLE.test(String(lastError))) throw new ModelBusyError();
    throw lastError ?? new ModelBusyError();
  };

  /* Notices raised inside `open` are pushed here and flushed below. */
  const notices: string[] = [];
  function yieldNotice(text: string) {
    notices.push(text);
  }

  const streamPromise = open();

  /* Surface the waiting so a slow retry does not look like a hang. */
  while (true) {
    const settled = await Promise.race([
      streamPromise.then(
        () => "done" as const,
        () => "done" as const,
      ),
      sleep(400).then(() => "tick" as const),
    ]);
    while (notices.length) {
      yield { type: "progress", progress: { kind: "stage", stage: notices.shift()! } };
    }
    if (settled === "done") break;
  }

  const stream = await streamPromise;

  let raw = "";
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) {
      raw += text;
      yield { type: "delta", text };
    }
  }

  yield { type: "done", raw };
}

/** Non-streaming convenience wrapper. */
export async function evaluateWebsite(
  url: string,
  opts: AnalyzeOptions = {},
): Promise<{ evaluation: Evaluation; evidence: PageEvidence }> {
  let evidence: PageEvidence | null = null;
  let raw = "";

  for await (const event of streamEvaluation(url, opts)) {
    if (event.type === "evidence") evidence = event.evidence;
    if (event.type === "done") raw = event.raw;
  }

  if (!evidence) throw new Error("Evidence extraction failed.");
  return { evaluation: parseEvaluation(raw), evidence };
}

/**
 * The evidence lists blocks as "[12] IMG: Tally logo" so the model knows what
 * each one is. It then copies the whole line into anchorText, prefix and all.
 * Strip it — the reader wants the words on their page, not our label for them.
 */
const stripBlockLabel = (s: string) =>
  s.replace(/^\s*(?:\[\d+\]\s*)?(H[1-6]|P|CTA|IMG|LINK)\s*:\s*/i, "").trim();

/**
 * Every rect we hold was measured on the desktop render, so any claim about
 * the phone gets reported page-wide rather than boxed on desktop pixels where
 * the element is a different size, elsewhere, or absent.
 */
const PHONE_ONLY = /\b(mobile|phones?|tap|tappable|thumb|touch|small screens?)\b/i;

const norm = (s: string) =>
  stripBlockLabel(s)
    .toLowerCase()
    .replace(/[“”"'`’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The model does not always attach a block id, even when it quoted a real
 * element. Recover the link from the quoted text so the finding still lands
 * on the page instead of falling back to "page-wide".
 */
export function resolveAnchors(
  evaluation: Evaluation,
  blocks: PageBlock[],
): Evaluation {
  if (!blocks.length) return evaluation;

  const valid = new Set(blocks.map((b) => b.id));

  /* A box smaller than this says nothing to a reader, so it is never worth
     pinning to even if the text matches. */
  const pinnable = (b: PageBlock) =>
    !b.rect || (b.rect.w >= 24 && b.rect.h >= 14);

  const area = (b: PageBlock) => (b.rect ? b.rect.w * b.rect.h : 0);
  const byId = new Map(blocks.map((b) => [b.id, b]));

  const index = blocks
    .filter(pinnable)
    .map((b) => ({ id: b.id, text: norm(b.text) }));

  /** Many blocks read "image (no alt text)". Point at the one people can see. */
  const biggest = (ids: { id: number }[]) =>
    ids
      .map((c) => byId.get(c.id))
      .filter((b): b is PageBlock => Boolean(b))
      .sort((a, b) => area(b) - area(a))[0]?.id ?? ids[0].id;

  /**
   * Picks the tightest block that contains the quote, not the first one in
   * document order. A section whose text happens to start with "Our courses"
   * would otherwise win over the heading that actually says it, and the box
   * gets drawn around half the page.
   */
  const match = (needle?: string) => {
    if (!needle) return null;
    const q = norm(needle);
    if (q.length < 8) return null;

    const exact = index.filter((b) => b.text === q);
    if (exact.length) return biggest(exact);

    const containing = index.filter((b) => b.text.includes(q));
    if (containing.length) {
      /* Smallest wrapper around the quote wins. */
      return containing.sort((a, b) => a.text.length - b.text.length)[0].id;
    }

    const inside = index.filter(
      (b) => b.text.length > 12 && q.includes(b.text),
    );
    if (inside.length) {
      /* The block is a fragment of the quote: take the longest fragment. */
      return inside.sort((a, b) => b.text.length - a.text.length)[0].id;
    }

    return null;
  };

  /* Words too common to prove anything on their own. */
  const STOP = new Set([
    "the", "and", "for", "with", "your", "you", "this", "that", "from", "have",
    "has", "are", "was", "not", "but", "all", "can", "will", "page", "text",
    "link", "image", "button", "site", "website", "here", "more", "than",
    "into", "over", "when", "what", "which", "there", "their", "them", "then",
  ]);

  const words = (s: string) =>
    norm(s)
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP.has(w));

  /**
   * Last resort: the model described the element instead of quoting it.
   * "The Privacy link is too small to tap" should still land on the block
   * that says "Privacy". Only accepted when nearly all of the block's own
   * distinctive words appear in the finding.
   */
  const describe = (...parts: (string | undefined)[]) => {
    const haystack = new Set(words(parts.filter(Boolean).join(" ")));
    if (!haystack.size) return null;

    let best: { id: number; score: number } | null = null;
    for (const block of blocks) {
      const own = words(block.text);
      if (!own.length || own.length > 8) continue;
      const hits = own.filter((w) => haystack.has(w)).length;
      const ratio = hits / own.length;
      if (ratio < 0.75) continue;
      const score = ratio * Math.min(own.length, 4);
      if (!best || score > best.score) best = { id: block.id, score };
    }
    return best?.id ?? null;
  };

  /** Pull the first quoted phrase out of a sentence, e.g. ('Your week .'). */
  const quoted = (text?: string) => {
    if (!text) return undefined;
    const m = text.match(/["“'‘]([^"”'’]{8,120})["”'’]/);
    return m?.[1];
  };

  /**
   * A verbatim quote is stronger evidence than the id the model typed, so the
   * text match wins when there is one. Models miscount ids; they rarely
   * misquote a string they were told to copy exactly.
   */
  const attach = <T extends { anchorBlock?: number | null }>(
    item: T,
    ...candidates: (string | undefined)[]
  ): T => {
    for (const candidate of candidates) {
      const id = match(candidate);
      if (id) return { ...item, anchorBlock: id };
    }
    if (item.anchorBlock != null && valid.has(item.anchorBlock)) return item;
    return { ...item, anchorBlock: null };
  };

  return {
    ...evaluation,
    findings: (evaluation.findings ?? []).map((f) => {
      const pinned = attach(
        f,
        f.anchorText,
        quoted(f.what),
        quoted(f.why),
        quoted(f.change),
        quoted(f.where),
      );
      const guess =
        pinned.anchorBlock == null
          ? describe(f.anchorText, f.what, f.where)
          : null;
      let anchorBlock = pinned.anchorBlock ?? guess ?? null;

      /**
       * Blocks are measured on the desktop render. A finding about the phone
       * layout cannot be drawn accurately on a desktop screenshot — the
       * element is a different size, in a different place, or not there at
       * all. Better to report it page-wide than to box the wrong pixels.
       */
      if (anchorBlock != null && PHONE_ONLY.test(`${f.what} ${f.why} ${f.where}`)) {
        anchorBlock = null;
      }

      /* Never draw a box too small to mean anything. */
      const target = anchorBlock != null ? byId.get(anchorBlock) : null;
      if (target && !pinnable(target)) anchorBlock = null;

      /* Show the words that are actually on the page. If the model quoted a
         block, prefer the block's own text over its transcription of it. */
      const block = blocks.find((b) => b.id === anchorBlock);
      return {
        ...pinned,
        anchorBlock,
        anchorText: block?.text ?? stripBlockLabel(f.anchorText ?? ""),
      };
    }),
    /* Praise gets pinned to the page exactly like criticism, so the reader
       can see the thing being complimented. */
    whatWorks: (evaluation.whatWorks ?? []).map((s) => {
      const pinned = attach(s, s.anchorText, quoted(s.what), quoted(s.where));
      const anchorBlock =
        pinned.anchorBlock ?? describe(s.anchorText, s.what, s.where) ?? null;
      const target = anchorBlock != null ? byId.get(anchorBlock) : null;
      const safe = target && pinnable(target) ? anchorBlock : null;
      const block = safe != null ? byId.get(safe) : null;
      return {
        ...pinned,
        anchorBlock: safe,
        anchorText: block?.text ?? stripBlockLabel(s.anchorText ?? ""),
      };
    }),

    recommendations: (evaluation.recommendations ?? []).map((r) =>
      attach(r, quoted(r.title), quoted(r.reason)),
    ),

    /* Each category score points at the element that explains it, so every
       section of the report can show the page instead of describing it. */
    scoreNotes: Object.fromEntries(
      Object.entries(evaluation.scoreNotes ?? {}).map(([key, note]) => {
        const n = note as ScoreNote;
        const pinned = attach(n, n.anchorText, quoted(n.why), quoted(n.improve));
        const anchorBlock =
          pinned.anchorBlock ?? describe(n.anchorText, n.why, n.improve) ?? null;
        const target = anchorBlock != null ? byId.get(anchorBlock) : null;
        const safe = target && pinnable(target) ? anchorBlock : null;
        const block = safe != null ? byId.get(safe) : null;
        return [
          key,
          {
            ...n,
            anchorBlock: safe,
            anchorText: block?.text ?? stripBlockLabel(n.anchorText ?? ""),
          },
        ];
      }),
    ) as Evaluation["scoreNotes"],

    /* Friction points are the most useful thing to see rather than read. */
    cro: evaluation.cro
      ? {
          ...evaluation.cro,
          frictionPoints: (evaluation.cro.frictionPoints ?? []).map((f) => {
            const pinned = attach(f, quoted(f.where), quoted(f.problem));
            const anchorBlock =
              pinned.anchorBlock ?? describe(undefined, f.where, f.problem) ?? null;
            const target = anchorBlock != null ? byId.get(anchorBlock) : null;
            return {
              ...f,
              anchorBlock: target && pinnable(target) ? anchorBlock : null,
            };
          }),
        }
      : evaluation.cro,
  };
}

/** The nine category keys, and the names models reach for instead. */
const SCORE_ALIASES: Record<string, keyof Evaluation["scores"]> = {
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

const SCORE_KEYS: (keyof Evaluation["scores"])[] = [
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

/**
 * A score note filed under "conversion" instead of "conversionPotential" is
 * a note the report can never find. Put every key back where the UI looks for
 * it before anything downstream sees it.
 */
function normalizeKeys<T>(
  input: Record<string, T> | undefined,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(input ?? {})) {
    const flat = key.toLowerCase().replace(/[^a-z]/g, "");
    const canonical =
      SCORE_KEYS.find((k) => k.toLowerCase() === flat) ?? SCORE_ALIASES[flat];
    out[canonical ?? key] = value;
  }
  return out;
}

/** Repairs the shapes models reliably get slightly wrong. */
export function normalizeEvaluation(evaluation: Evaluation): Evaluation {
  /* Models sometimes keep the older key names. Accept either so the verdict
     never renders blank. */
  const loose = evaluation as unknown as Record<string, unknown>;
  const rawVerdict = (evaluation.verdict ??
    (loose.brutalVerdict as Evaluation["verdict"] | undefined) ??
    {}) as Partial<Evaluation["verdict"]> & { brutalTake?: string };

  const verdict = {
    biggestProblem: rawVerdict.biggestProblem ?? "",
    biggestOpportunity: rawVerdict.biggestOpportunity ?? "",
    summary: rawVerdict.summary ?? rawVerdict.brutalTake ?? "",
  };

  return {
    ...evaluation,
    verdict,
    scores: normalizeKeys(
      evaluation.scores as unknown as Record<string, number>,
    ) as unknown as Evaluation["scores"],
    scoreNotes: normalizeKeys(
      evaluation.scoreNotes as unknown as Record<
        string,
        { why: string; improve: string }
      >,
    ) as unknown as Evaluation["scoreNotes"],
    userJourney: (evaluation.userJourney ?? []).map((note) => ({
      ...note,
      sectionId:
        typeof note.sectionId === "number" && Number.isFinite(note.sectionId)
          ? note.sectionId
          : null,
    })),
  };
}

/**
 * A long report can run out of output tokens mid-sentence. Rather than throw
 * the whole thing away, rewind to the last complete value and close the
 * structures that were left open. A report missing its last recommendation is
 * worth far more than an error message.
 */
/**
 * Models emit raw newlines and tabs inside strings, which JSON forbids.
 * Escape them rather than losing the whole report over a line break.
 */
function escapeControlsInStrings(source: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (const ch of source) {
    if (inString) {
      if (escaped) {
        escaped = false;
        out += ch;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === "\n") { out += "\\n"; continue; }
      if (ch === "\r") { out += "\\r"; continue; }
      if (ch === "\t") { out += "\\t"; continue; }
      if (ch < " ") continue; // drop other control characters
      out += ch;
      continue;
    }

    if (ch === '"') inString = true;
    out += ch;
  }

  return out;
}

/** Trailing commas before a closing brace or bracket are not valid JSON. */
const dropTrailingCommas = (s: string) => s.replace(/,(\s*[}\]])/g, "$1");

/**
 * Every point in the output where the JSON was structurally complete, newest
 * first. Truncation can land anywhere — inside a string, mid-number, halfway
 * through a key — so rather than guessing once, rewind through the candidates
 * until one parses.
 */
function rewindPoints(source: string): { index: number; closers: string }[] {
  const stack: string[] = [];
  const points: { index: number; closers: string }[] = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];

    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{" || ch === "[") {
      stack.push(ch === "{" ? "}" : "]");
    } else if (ch === "}" || ch === "]") {
      stack.pop();
      points.push({ index: i + 1, closers: [...stack].reverse().join("") });
    } else if (ch === ",") {
      points.push({ index: i, closers: [...stack].reverse().join("") });
    }
  }

  return points.reverse();
}

/** Missing arrays should render as empty, never as a crash. */
function withDefaults(parsed: Partial<Evaluation>): Evaluation {
  return {
    ...parsed,
    findings: parsed.findings ?? [],
    whatWorks: parsed.whatWorks ?? [],
    recommendations: parsed.recommendations ?? [],
    userJourney: parsed.userJourney ?? [],
    strengths: parsed.strengths ?? [],
    weaknesses: parsed.weaknesses ?? [],
    unknowns: parsed.unknowns ?? [],
    /* Only a re-scan has one, and only the route knows whether this was one. */
    progress: parsed.progress ?? null,
    scoreNotes: parsed.scoreNotes ?? ({} as Evaluation["scoreNotes"]),
    linkReview: parsed.linkReview ?? {
      whatWorks: [],
      whatIsMissing: [],
      whatToAdd: [],
    },
    /* CRO is the section people act on, so a truncated response must still
       render the parts that did arrive rather than blanking the tab. */
    cro: {
      score:
        parsed.cro?.score ?? parsed.conversion?.conversionReadinessScore ?? 0,
      summary: parsed.cro?.summary ?? "",
      primaryAction: parsed.cro?.primaryAction ?? "",
      primaryActionClarity: parsed.cro?.primaryActionClarity ?? "",
      funnel: parsed.cro?.funnel ?? [],
      frictionPoints: parsed.cro?.frictionPoints ?? [],
      objections: parsed.cro?.objections ?? [],
      trustGaps: parsed.cro?.trustGaps ?? [],
      experiments: parsed.cro?.experiments ?? [],
      agentPrompt: parsed.cro?.agentPrompt ?? "",
    },
    keepChangeDelete: parsed.keepChangeDelete ?? {
      keep: [],
      change: [],
      delete: [],
    },
  } as Evaluation;
}

/**
 * Models occasionally wrap JSON in prose or fences despite instructions.
 * Recover the outermost object rather than failing the whole run.
 */
export function parseEvaluation(raw: string): Evaluation {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();

  const start = candidate.indexOf("{");
  if (start === -1) {
    throw new Error("The model did not return a JSON object.");
  }

  /* Clean up the two things models get wrong even when the shape is fine. */
  const body = dropTrailingCommas(escapeControlsInStrings(candidate.slice(start)));

  const attempt = (text: string): Partial<Evaluation> | null => {
    try {
      return JSON.parse(text) as Evaluation;
    } catch {
      return null;
    }
  };

  let parsed: Partial<Evaluation> | null = null;

  const end = body.lastIndexOf("}");
  if (end > 0) parsed = attempt(body.slice(0, end + 1));

  /* Rewind through every point where the JSON was last complete. The first
     one that parses keeps as much of the report as survived. */
  if (!parsed) {
    for (const point of rewindPoints(body)) {
      if (!point.closers) continue;
      parsed = attempt(
        dropTrailingCommas(body.slice(0, point.index)) + point.closers,
      );
      if (parsed && parsed.scores) break;
    }
  }

  if (!parsed) {
    throw new Error(
      "The AI stopped part way through writing the report. Everything measured on your page is below, and running it again usually works.",
    );
  }

  if (!parsed.scores) {
    throw new Error("The evaluation is missing its scoring block.");
  }

  if (typeof parsed.overallScore !== "number") {
    /* Truncation can eat the composite even when every category survived. */
    const values = Object.values(parsed.scores).filter(
      (v) => typeof v === "number",
    ) as number[];
    parsed.overallScore = values.length
      ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
      : 0;
  }

  return normalizeEvaluation(withDefaults(parsed));
}
