import { cn } from "@/lib/utils";

/**
 * A small HTML highlighter, written here rather than pulled in.
 *
 * Shiki and Prism both solve a much bigger problem than this one — every
 * language, every theme, a WASM payload or a build step. What is on screen is
 * around twenty lines of markup in one language, and a scanner for tags,
 * attributes and strings covers all of it in a few dozen lines with nothing
 * shipped to the client.
 */

type Kind = "tag" | "attr" | "str" | "text" | "punct" | "comment";

const COLOUR: Record<Kind, string> = {
  tag: "text-[#6f9bff]",
  attr: "text-[#9aa3b8]",
  str: "text-[#ff8a5c]",
  text: "text-[#e8e8e4]",
  punct: "text-[#5b6070]",
  comment: "text-[#565b68] italic",
};

/* Order matters: comments before tags, tags before the bare-word attribute
   rule, or an attribute name would swallow the tag it belongs to. */
const TOKEN =
  /(<!--[\s\S]*?-->)|(<\/?)([a-zA-Z][\w-]*)|(\/?>)|([a-zA-Z-]+)(=)|("[^"]*")/g;

function scan(line: string) {
  const out: { k: Kind; v: string }[] = [];
  let last = 0;
  let m: RegExpExecArray | null;

  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    if (m.index > last) out.push({ k: "text", v: line.slice(last, m.index) });

    if (m[1]) out.push({ k: "comment", v: m[1] });
    else if (m[3]) {
      out.push({ k: "punct", v: m[2] });
      out.push({ k: "tag", v: m[3] });
    } else if (m[4]) out.push({ k: "punct", v: m[4] });
    else if (m[5]) {
      out.push({ k: "attr", v: m[5] });
      out.push({ k: "punct", v: m[6] });
    } else if (m[7]) out.push({ k: "str", v: m[7] });

    last = TOKEN.lastIndex;
  }

  if (last < line.length) out.push({ k: "text", v: line.slice(last) });
  return out;
}

export function CodeBlock({
  code,
  /** 1-based lines to mark as the ones that moved. */
  changed = [],
  /** Shown in the strip above the code. */
  file,
  status,
  accent = "orange",
  className,
}: {
  code: string;
  changed?: number[];
  file: string;
  status?: string;
  accent?: "orange" | "ash";
  className?: string;
}) {
  const lines = code.replace(/\n$/, "").split("\n");
  const marked = new Set(changed);

  return (
    <div className={cn("flex h-full flex-col bg-[#0b0d12]", className)}>
      <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-2.5">
        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[6px] rounded-full bg-white/12" />
          ))}
        </span>
        <span className="t-meta ml-1 truncate text-white/40">{file}</span>
        {status && (
          <span
            className={cn(
              "t-label ml-auto shrink-0 rounded-[4px] px-1.5 py-1",
              accent === "orange"
                ? "bg-orange/15 text-orange"
                : "bg-white/[0.06] text-white/40",
            )}
          >
            {status}
          </span>
        )}
      </div>

      {/* Lines are pre-formatted, so on a narrow screen the long ones have to
          be reachable by swiping rather than simply cut off. */}
      <pre className="no-bar flex-1 overflow-x-auto overflow-y-hidden px-1 py-3 font-mono text-[11px] leading-[1.75] md:overflow-hidden md:text-[12px]">
        <code>
          {lines.map((line, i) => {
            const hit = marked.has(i + 1);
            return (
              <span
                key={i}
                className={cn(
                  "flex px-3",
                  /* The changed lines carry a rule and a wash rather than a
                     +/- gutter: this is one file being rewritten, not a patch
                     to read, and a diff gutter invites you to read it. */
                  hit &&
                    (accent === "orange"
                      ? "border-l-2 border-orange bg-orange/[0.07] pl-[10px]"
                      : "border-l-2 border-white/20 bg-white/[0.03] pl-[10px]"),
                )}
              >
                <span className="w-6 shrink-0 pr-3 text-right text-white/20 select-none">
                  {i + 1}
                </span>
                <span className="min-w-0 whitespace-pre">
                  {scan(line).map((t, n) => (
                    <span key={n} className={COLOUR[t.k]}>
                      {t.v}
                    </span>
                  ))}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
