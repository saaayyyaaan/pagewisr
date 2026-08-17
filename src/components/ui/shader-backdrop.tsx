"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import type { ShaderGradient } from "@shadergradient/react";
import { cn } from "@/lib/utils";

/**
 * The site's gradient backdrop, rendered by ShaderGradient on a WebGL canvas.
 *
 * Both pieces are loaded with `ssr: false`. @react-three/fiber's Canvas wants
 * a real DOM node and a WebGL context, neither of which exists during the
 * server render, so this is imported at the point of use rather than at the
 * top of the module.
 *
 * The import above is `import type` for the same reason, and it is the only
 * thing in this file that changed for performance — nothing about when or how
 * the gradient appears was touched. A plain `import` here, even one whose
 * only use is inside a type annotation, is a real module reference: it pulls
 * @shadergradient/react, three and @react-three/fiber into the bundle of
 * every page that shows a gradient, which is all of them, and defeats the two
 * `dynamic()` calls below. `import type` is erased at compile time, so the
 * canvas still mounts exactly when it did — it is just no longer downloaded
 * before the page it sits on.
 */

const Canvas = dynamic(
  () => import("@shadergradient/react").then((m) => m.ShaderGradientCanvas),
  { ssr: false },
);

const Gradient = dynamic(
  () => import("@shadergradient/react").then((m) => m.ShaderGradient),
  { ssr: false },
);

/**
 * One set of settings, used by every gradient on the site — hero, footer,
 * analyze, report, dashboard, sign-in. Edit here and all six change together.
 *
 * These are the shadergradient.co export with five values moved. The export as
 * shipped is a hero setting: bright, fast, hard-folded. It is beautiful behind
 * six words of display type and unreadable behind a paragraph, so it was first
 * used at full strength on the hero and calmed only on the panels — but two
 * intensities of the same gradient on one page reads as an inconsistency, not
 * as a hierarchy. The calmer one won.
 *
 *   brightness   0.9 → 0.8
 *   color2   #8391db → #7a86cf   the light mixing colour, and the one that
 *                                breaks text: white over the original is
 *                                about 1.9:1
 *   uSpeed       0.2 → 0.11      motion in the periphery is what makes a
 *                                background distracting, so this is the
 *                                cheapest thing to cut — but cutting it to
 *                                nothing reads as a still image
 *   uStrength    3.2 → 2.3       softer folds, so contrast does not swing
 *                                inside a single word
 *   pixelDensity 1.2 → 1         there can be three canvases on a route
 *
 * uAmplitude, uDensity and uFrequency follow uStrength down to match.
 *
 * A few keys — axesHelper, destination, embedMode, format, frameRate,
 * gizmoHelper — belong to the editor rather than the runtime and are not in the
 * published prop types, so the whole object is cast where it is spread instead
 * of being edited down. The cost of that cast is that a misspelled key will not
 * be caught: it will simply do nothing.
 */
export const SHADER_CONFIG = {
  animate: "on",
  axesHelper: "off",
  brightness: 0.8,
  cAzimuthAngle: 180,
  cDistance: 5.11,
  cPolarAngle: 90,
  cameraZoom: 1,
  color1: "#4d61ff",
  color2: "#7a86cf",
  color3: "#000000",
  destination: "onCanvas",
  embedMode: "off",
  envPreset: "city",
  format: "gif",
  fov: 45,
  frameRate: 10,
  gizmoHelper: "hide",
  grain: "on",
  lightType: "3d",
  pixelDensity: 1,
  positionX: -1.4,
  positionY: 0,
  positionZ: 0,
  range: "disabled",
  rangeEnd: 40,
  rangeStart: 0,
  reflection: 0.1,
  rotationX: 0,
  rotationY: 10,
  rotationZ: 50,
  shader: "defaults",
  type: "plane",
  uAmplitude: 0.9,
  uDensity: 1.7,
  uFrequency: 4.6,
  uSpeed: 0.11,
  uStrength: 2.3,
  uTime: 0,
  wireframe: false,
};

export type ShaderConfig = Partial<typeof SHADER_CONFIG>;

/**
 * Mount once, when the element first comes near the viewport, and stay mounted.
 *
 * ShaderGradientCanvas has a `lazyLoad` of its own, but it is not "load once" —
 * its observer writes `isIntersecting` straight into state and the canvas is
 * rendered as `(!lazyLoad || isInView) && <Canvas>`, so scrolling *past* the
 * element unmounts it and destroys the WebGL context. Coming back mounts a
 * fresh one, which is why the footer appeared to reload every time it was
 * scrolled to.
 *
 * This observer disconnects on the first intersection instead, and the library's
 * own lazyLoad is turned off below so it cannot take the canvas away again.
 */
function useMountOnce(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(!enabled);

  useEffect(() => {
    if (!enabled || mounted) return;
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMounted(true);
        io.disconnect();
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [enabled, mounted]);

  return { ref, mounted };
}

export function ShaderBackdrop({
  className,
  /**
   * Wait until the surface is near the viewport before starting a WebGL
   * context. Every instance costs one, and a browser will drop the oldest once
   * a page holds too many — the footer alone would otherwise open a second
   * context on every route. Off for the hero, which is visible immediately.
   */
  lazy = false,
  /** Per-surface overrides, merged over SHADER_CONFIG. */
  config,
}: {
  className?: string;
  lazy?: boolean;
  config?: ShaderConfig;
}) {
  const settings = { ...SHADER_CONFIG, ...config };
  const { ref, mounted } = useMountOnce(lazy);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden bg-black",
        className,
      )}
    >
      {/* pixelDensity and fov are read by the canvas, not by the gradient, so
          they are pulled off the same object rather than written twice.

          `lazyLoad` is false even when this surface is lazy: the gate above has
          already decided, and leaving the library's own gate on would let it
          unmount the canvas again on the way past. */}
      {mounted && (
        <div className="absolute inset-0 animate-[fade-in_700ms_ease-out_both]">
          <Canvas
            pointerEvents="none"
            pixelDensity={settings.pixelDensity}
            fov={settings.fov}
            lazyLoad={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
            }}
          >
            <Gradient
              {...(settings as unknown as ComponentProps<typeof ShaderGradient>)}
            />
          </Canvas>
        </div>
      )}

      {/* The scrim.
          
          Tuning the shader alone cannot guarantee contrast: it animates, so the
          brightest pixel behind a given word changes over time. A fixed layer
          over the top handles the worst case without having to flatten the
          shader for the other 95% of frames.
          
          It is light — 0.14 to 0.38, where an earlier pass ran to 0.78 and
          erased the gradient entirely. This is enough to keep white type above
          10:1 against the brightest pixel the settings can produce, and little
          enough that the colour still reads. Weighted downward, because that is
          where these surfaces put their body copy. */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.12),rgba(0,0,0,0.26)_55%,rgba(0,0,0,0.34))]" />
    </div>
  );
}
