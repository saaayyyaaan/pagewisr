import { cn } from "@/lib/utils";

/**
 * The one gradient used behind every dark surface on the site.
 *
 * A bright source sits just off the lower-left edge, the light carries up and
 * across in a few soft beams, and everything falls to black at the top right.
 * One hue only — the muddiness of the old background came from stacking a
 * blue wash, a warm wash and a cold highlight together.
 *
 * `tone` picks that hue. "azure" is the site default; "mono" is the same
 * light in plain white; "rays" is a different shape entirely — a single hot
 * source hanging just above the top edge, throwing a fan of violet beams down
 * into a black room, with a blue shaft falling straight below it.
 *
 * The beams are linear gradients at 118°. CSS angles run clockwise from up,
 * so an axis at 118° puts the bands perpendicular to it — running from the
 * lower left to the upper right, along the direction of the light.
 */

/** Where the lamp hangs: dead centre, just off the top edge. */
const SOURCE_X = "50%";
const SOURCE_Y = "-2%";

/**
 * The fan, beam by beam.
 *
 * Conic angles run clockwise from twelve o'clock, so straight down is 180deg:
 * below 180 falls to the right of the source, above it to the left. Seven
 * beams, three a side plus the core — an earlier pass had eleven and it read
 * as a paper fan rather than light. Real beams are few, wide and unevenly
 * spread, and the darkness between them is as important as they are.
 *
 * Saturation climbs toward the middle: deep indigo at the outside, open violet
 * at the shoulders, white through the core with a pink rim and a blue cast on
 * the underside.
 */
const FAN = [
  "transparent 92deg",
  "rgba(76,29,149,0.62) 104deg",
  "transparent 116deg",
  "rgba(109,40,217,0.82) 126deg",
  "transparent 137deg",
  "rgba(147,97,251,0.95) 148deg",
  "transparent 159deg",
  "rgba(233,213,255,0.95) 169deg",
  "rgba(255,255,255,1) 177deg",
  "rgba(186,205,255,0.98) 183deg",
  "transparent 193deg",
  "rgba(147,97,251,0.95) 205deg",
  "transparent 217deg",
  "rgba(109,40,217,0.82) 230deg",
  "transparent 242deg",
  "rgba(76,29,149,0.62) 254deg",
  "transparent 266deg",
].join(",");

/**
 * How far the beams carry.
 *
 * A conic gradient has no distance falloff of its own — left alone it paints
 * its wedges out to the corners at full strength. Masking it with a radial
 * centred on the source is what turns wedges into light: bright at the lamp,
 * gone well before the floor. The vertical radius is deliberately short, so on
 * a tall hero the beams still die in the upper half instead of striping the
 * whole section.
 *
 * Percentages are of the oversized box below, not of the section.
 */
const REACH =
  "radial-gradient(56% 34% at 50% 13%, #000 4%, rgba(0,0,0,0.9) 22%, rgba(0,0,0,0.48) 48%, rgba(0,0,0,0.14) 72%, transparent 90%)";

export function Night({
  className,
  /** Dims the colour for surfaces that sit behind dense content. */
  intensity = "full",
  /** The colour of the light. */
  tone = "azure",
}: {
  className?: string;
  intensity?: "full" | "soft";
  tone?: "azure" | "mono" | "rays";
}) {
  const soft = intensity === "soft";
  const dim = (full: string, quiet: string) => (soft ? quiet : full);
  const mono = tone === "mono";

  if (tone === "rays") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden bg-[#04040c]",
          className,
        )}
      >
        <div className="absolute inset-0" style={{ opacity: soft ? 0.7 : 1 }}>
          {/* The fan of beams.
              
              The box is deliberately bigger than the section — 20% above, 10%
              each of the other three sides — because the whole thing is blurred
              and a blur samples transparency beyond its own edges. At inset-0
              the top edge, which is the brightest part, would fade out against
              nothing. The oversize moves the source from -2% of the section to
              13% of this box, which is where the conic origin and the mask are
              both anchored.

              The blur is what stops these reading as printed wedges. Conic
              stops give straight edges no matter how wide the transition; 44px
              of blur gives light. */}
          <div
            className="absolute -top-[20%] -right-[10%] -bottom-[10%] -left-[10%]"
            style={{
              backgroundImage: `conic-gradient(from 0deg at 50% 13%,${FAN})`,
              filter: "blur(44px)",
              WebkitMaskImage: REACH,
              maskImage: REACH,
            }}
          />

          {/* The shaft directly under the lamp. It is blue where the fan is
              violet, and it carries further down than any beam — that contrast
              is most of what makes the source read as a source. */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(9% 44% at ${SOURCE_X} 3%, rgba(59,110,255,0.8), rgba(30,64,220,0.4) 42%, transparent 78%)`,
              filter: "blur(26px)",
            }}
          />

          {/* the halo the lamp sits in */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(28% 15% at ${SOURCE_X} ${SOURCE_Y}, rgba(214,190,255,0.6), rgba(110,60,235,0.25) 48%, transparent 76%)`,
              filter: "blur(30px)",
            }}
          />

          {/* and the lamp: small, blown out, pink at the rim */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(10% 5% at ${SOURCE_X} ${SOURCE_Y}, rgba(255,255,255,0.98), rgba(250,225,255,0.55) 50%, transparent 82%)`,
              filter: "blur(14px)",
            }}
          />

          {/* the floor: everything is black long before the section ends */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,rgba(4,4,12,0.55)_58%,rgba(4,4,12,0.92)_82%,#04040c_100%)]" />
        </div>

        <div className="grain absolute inset-0" />
      </div>
    );
  }

  /* Same layers, same geometry — only the pigment changes.

     "mono" is not grey. Grey is what you get when a white wash is spread
     evenly over the whole field; gloss is what you get when a small, almost
     blown-out core sits in a field that stays black. So the halo is kept
     tight, the ambient washes are barely there, and the beams are narrow
     hard-edged streaks rather than soft bands. */
  const base = mono ? "bg-[#040404]" : "bg-[#000208]";
  const source = mono
    ? "bg-[radial-gradient(52%_58%_at_-6%_72%,rgba(255,255,255,0.17),transparent_62%)]"
    : "bg-[radial-gradient(72%_78%_at_-8%_70%,rgba(0,140,248,0.78),transparent_70%)]";
  const specular = mono
    ? "bg-[radial-gradient(24%_28%_at_-9%_72%,rgba(255,255,255,0.5),transparent_72%)]"
    : "bg-[radial-gradient(26%_24%_at_-4%_69%,rgba(150,215,255,0.62),transparent_66%)]";
  const body = mono
    ? "bg-[radial-gradient(78%_68%_at_5%_64%,rgba(255,255,255,0.08),transparent_66%)]"
    : "bg-[radial-gradient(105%_100%_at_10%_62%,rgba(0,80,228,0.68),transparent_72%)]";
  const field = mono
    ? "bg-[radial-gradient(120%_110%_at_24%_80%,rgba(255,255,255,0.035),transparent_70%)]"
    : "bg-[radial-gradient(145%_135%_at_30%_76%,rgba(0,36,140,0.55),transparent_76%)]";
  const beam1 = mono
    ? "bg-[linear-gradient(118deg,transparent_17%,rgba(255,255,255,0.16)_21%,rgba(255,255,255,0.03)_25%,transparent_33%)]"
    : "bg-[linear-gradient(118deg,transparent_14%,rgba(50,140,255,0.38)_22%,rgba(165,210,255,0.22)_26%,transparent_38%)]";
  const beam2 = mono
    ? "bg-[linear-gradient(118deg,transparent_37%,rgba(255,255,255,0.05)_43%,transparent_51%)]"
    : "bg-[linear-gradient(118deg,transparent_34%,rgba(30,110,252,0.26)_44%,transparent_56%)]";
  const beam3 = mono
    ? "bg-[linear-gradient(118deg,transparent_3%,rgba(255,255,255,0.11)_8%,transparent_15%)]"
    : "bg-[linear-gradient(118deg,transparent_2%,rgba(80,165,255,0.22)_9%,transparent_18%)]";
  const falloff = mono
    ? "bg-[linear-gradient(118deg,transparent_40%,rgba(4,4,4,0.86)_68%,#040404_92%)]"
    : "bg-[linear-gradient(118deg,transparent_52%,rgba(0,2,8,0.76)_80%,#000208_98%)]";
  const corner = mono
    ? "bg-[radial-gradient(58%_58%_at_100%_0%,#040404,transparent_60%)]"
    : "bg-[radial-gradient(52%_52%_at_100%_0%,#000208,transparent_58%)]";
  const top = mono
    ? "bg-[linear-gradient(180deg,rgba(4,4,4,0.92),transparent)]"
    : "bg-[linear-gradient(180deg,rgba(0,2,8,0.84),transparent)]";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        base,
        className,
      )}
    >
      {/* the source, hard against the lower-left edge and mostly off-canvas */}
      <div className={cn("absolute inset-0", source, dim("opacity-100", "opacity-60"))} />
      {/* The specular: a small, hot, almost-white core right at the source.
          Shine is contrast between a bright point and a dark field — lifting
          the whole gradient just makes it pale, which is what happened when
          this was tuned by brightness alone. */}
      <div
        className={cn("absolute inset-0", specular, dim("opacity-100", "opacity-55"))}
      />
      {/* the saturated body of the light */}
      <div className={cn("absolute inset-0", body, dim("opacity-100", "opacity-65"))} />
      {/* deep field, so the middle is lit rather than black */}
      <div className={cn("absolute inset-0", field, dim("opacity-100", "opacity-65"))} />

      {/* the beams */}
      <div className={cn("absolute inset-0", beam1, dim("opacity-100", "opacity-55"))} />
      <div className={cn("absolute inset-0", beam2, dim("opacity-100", "opacity-55"))} />
      <div className={cn("absolute inset-0", beam3, dim("opacity-100", "opacity-50"))} />

      {/* fall to black across the top right */}
      <div className={cn("absolute inset-0", falloff)} />
      <div className={cn("absolute inset-0", corner)} />
      {/* and along the very top, so the floating nav has something to sit on */}
      <div className={cn("absolute inset-x-0 top-0 h-[26%]", top)} />

      <div className="grain absolute inset-0" />
    </div>
  );
}
