/**
 * Things that are built but not shown yet.
 *
 * A flag rather than commented-out code: the section, its data and its links
 * all stay compiled and type-checked, so turning one back on is a one-word
 * change and cannot rot in the meantime.
 */

/**
 * Pricing: the section on the landing page, the nav link, the footer link and
 * the secondary button in the closing CTA.
 *
 * On. Two plans — Free and Pro at $9.99/mo or $99.99/yr — live in
 * `src/lib/data.ts`. Checkout is not wired yet: both buttons go to /analyze.
 */
export const SHOW_PRICING = true;

/**
 * Reviews: the community testimonial rail on the landing page.
 *
 * Off until there are real ones to show. `src/lib/data.ts` still holds the
 * entries and `src/components/sections/reviews.tsx` still renders them.
 */
export const SHOW_REVIEWS = false;

/**
 * Before/After (The Rewrite): the before/after interactive comparison section
 * on the landing page.
 *
 * Off for now. `src/components/sections/before-after.tsx` still renders it.
 */
export const SHOW_BEFORE_AFTER = false;

