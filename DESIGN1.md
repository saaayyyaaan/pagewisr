# PAGEWISR — FRONTEND IMPLEMENTATION SPECIFICATION

Build the complete **PageWisr frontend** as a polished, production-quality web application.

Do not treat this as a generic SaaS landing page.

The visual language must be a **high-end editorial AI/technology website** with cinematic dark sections, extremely clean white sections, oversized typography, asymmetric compositions, floating interface elements, horizontal content movement, subtle grain, and smooth scroll-driven animation.

The entire frontend should feel like an expensive creative-development studio built an AI product website.

The implementation must be highly detailed and visually intentional.

---

# 1. CORE DESIGN DIRECTION

The website uses two primary visual modes:

### LIGHT MODE SECTIONS

* Warm/off-white background
* Black typography
* Very subtle gray borders
* Almost no shadows
* Large empty spaces
* Editorial typography
* Minimal cards
* Large asymmetric compositions

### DARK MODE SECTIONS

* Near-black background
* White typography
* Dark gray secondary text
* Cinematic blue/orange visual elements
* Thin gray borders
* Subtle glow
* Grain/noise
* Large visual compositions
* More dramatic imagery

The page should continuously alternate between these two modes.

Do not use a conventional SaaS blue/purple gradient palette.

The only strong colors should come from the visual assets and small CTA accents.

---

# 2. VIEWPORT / BASE GEOMETRY

Design the desktop experience around a viewport approximately equivalent to:

**1536 × 864**

Use this as the reference proportion when determining the first viewport.

Global page padding:

* Desktop: approximately 40–56px
* Tablet: approximately 28–36px
* Mobile: approximately 18–24px

Main content max width:

**1400–1480px**

Do not constrain the entire website to a narrow 1100px SaaS container.

Some editorial headings should intentionally extend wider than the main content container.

---

# 3. FONT SYSTEM

Use a modern grotesk font.

Preferred:

**Inter Tight**

Fallback:

**Inter**

Fallback:

**Helvetica Neue**

Fallback:

**Arial**

Typography should feel slightly condensed and editorial.

## Display headings

Use:

```css
font-weight: 500;
letter-spacing: -0.045em;
line-height: 0.92;
```

Hero:

```css
font-size: clamp(64px, 6.8vw, 108px);
```

Large section titles:

```css
font-size: clamp(64px, 8vw, 130px);
```

Medium headings:

```css
font-size: clamp(38px, 4vw, 64px);
```

Body:

```css
font-size: 16px;
line-height: 1.45;
```

Small labels:

```css
font-size: 11px;
line-height: 1.2;
letter-spacing: 0.04em;
```

Do not use excessively bold headings.

The typography should feel large because of scale, not because of heavy font weight.

---

# 4. COLOR SYSTEM

Create CSS variables.

```css
--white: #ffffff;
--off-white: #f5f5f2;
--paper: #eeeeea;
--light-gray: #d9d9d4;
--gray: #92928d;
--dark-gray: #333331;
--black: #111111;
--deep-black: #080808;

--blue-city: #082c73;
--electric-blue: #1649a5;
--orange: #ff5a25;
--warm-orange: #ff762e;
```

The orange should be used sparingly:

* primary CTA
* tiny active indicators
* small UI highlights
* selected states

Blue should mainly come from the large visual compositions.

Do not turn blue or orange into a global UI accent palette.

---

# 5. GLOBAL BORDER STYLE

Use very subtle borders.

Light sections:

```css
border: 1px solid rgba(0,0,0,0.08);
```

Dark sections:

```css
border: 1px solid rgba(255,255,255,0.12);
```

Do not use thick borders.

Do not use heavy box shadows.

---

# 6. GLOBAL BORDER RADIUS

The reference style uses restrained rounding.

Use:

* small controls: 6–10px
* cards: 10–16px
* large image containers: 14–20px
* navigation pill: 12–16px

Do not make everything pill-shaped.

---

# 7. NAVIGATION

Create a floating navigation bar.

On desktop it should be centered horizontally near the top.

Approximate dimensions:

**600–620px wide**

**60–70px high**

Use:

```css
background: #080808;
border-radius: 12px;
```

with a subtle border.

Inside:

### Left

Small PageWisr logo inside a white square.

Logo container:

approximately:

**34 × 34px**

White background.

Black PageWisr symbol.

Next to it:

**PageWisr**

Small white text.

### Center

Navigation items:

* Analyze
* Rankings
* Community
* Pricing
* Insights

Typography:

approximately 12–13px.

Spacing:

approximately 22–28px.

### Right

White outlined/filled button:

**Get Started**

Height:

approximately 38px.

Background:

white.

Text:

black.

Border radius:

approximately 8px.

The navigation should have a slight floating appearance.

---

# 8. NAVIGATION BEHAVIOR

The navigation should remain visible during scrolling.

However, it should subtly change depending on the section underneath it.

On dark backgrounds:

* black navigation
* white text

On light backgrounds:

retain the dark navigation so it remains consistent.

Do not make the navbar transparent.

When scrolling:

* slight downward/upward movement
* opacity remains approximately 1
* subtle shadow

Use smooth transitions around:

**300–450ms**

---

# 9. HERO — DARK CINEMATIC INTRO

The first section should be a full-width dark hero.

Height:

approximately:

**760–900px**

Background:

`#080808`

The hero should visually contain a futuristic architectural/city environment around the edges.

The center should remain mostly black.

---

# 10. HERO BACKGROUND VISUAL

Create a custom futuristic city/technology visual.

Do not use generic stock photography.

The visual should contain:

### Left side

Large futuristic blue architectural structures.

Use:

* deep navy
* saturated blue
* small orange illuminated elements
* rounded cylindrical structures
* vertical building shapes
* small greenery/trees
* futuristic pipes

### Right side

Another large futuristic architectural structure.

Use:

* blue cylindrical buildings
* white/gray bands
* orange illuminated piping
* small greenery
* deep blue background

The center should remain dark enough for white typography.

The visual should feel like:

**a futuristic AI city surrounding the product.**

Do not make the city too realistic.

It should feel like a polished 3D/illustrative environment.

---

# 11. HERO OVERLAY

Place a subtle black overlay over the background.

The center should be approximately:

```css
background:
radial-gradient(
  ellipse at center,
  rgba(8,8,8,0.35),
  rgba(8,8,8,0.8)
);
```

This keeps the central content readable.

---

# 12. HERO TOP EYEBROW

Above the main headline, centered.

Use a small outlined pill.

Content:

**✦ YOUR WEBSITE, FINALLY UNDERSTOOD**

Height:

approximately 30px.

Border:

1px solid rgba(255,255,255,.15)

Text:

10–11px.

Color:

#d7d7d7.

---

# 13. HERO HEADLINE

Centered.

Use:

**How good is your website, really?**

Break it into approximately two lines:

**How good is your website,**
**really?**

Typography:

* 72–105px desktop
* weight 500
* line-height 0.9
* letter spacing -0.05em
* white

The first line should occupy approximately 55–65% of the viewport width.

Do not make the headline bold.

It should look large, clean, and editorial.

---

# 14. HERO SUBHEADLINE

Under the heading.

Text:

**PageWisr analyzes your website, finds what is holding it back, and gives you a clear plan to improve it.**

Width:

approximately 550–650px.

Center aligned.

Color:

rgba(255,255,255,0.68)

Font size:

15–17px.

---

# 15. HERO ANALYSIS INPUT

Create a large dark input panel below the subheadline.

Width:

approximately 650–700px.

Height:

approximately 150–175px.

Border:

1px solid rgba(255,255,255,0.15)

Background:

rgba(10,10,10,0.75)

Border radius:

14px.

At the top-left:

**Paste your website URL**

small gray text.

Input:

**https://yourwebsite.com**

At bottom:

small optional helper text:

**We'll analyze your page, UX, SEO, copy, positioning and conversion.**

At bottom-right:

small orange-bordered square button.

Inside:

up arrow icon.

The button should be approximately:

48 × 48px.

On hover:

* orange border becomes brighter
* icon translates upward 2–3px
* background becomes subtly orange

---

# 16. HERO QUICK FINDINGS

Below the input, show three tiny status rows:

**Design analysis**

**SEO analysis**

**Conversion analysis**

Each should have a tiny orange square indicator.

Use subtle separators.

These should look like the system is preparing the analysis.

---

# 17. HERO FLOATING SCORE CARD

Place a small floating PageWisr report card on the lower-right.

Approximately:

**145 × 170px**

White/light background.

Inside:

small website screenshot.

Below:

**PageWisr Score**

**84**

Use a large number.

Then:

**/100**

small gray text.

Below:

**+12 since last audit**

Use a small orange/green indicator.

The card should float very subtly:

```text
translateY(0)
→ translateY(-6px)
→ translateY(0)
```

Duration:

5–6 seconds.

Infinite.

Ease:

ease-in-out.

---

# 18. HERO SCROLL INDICATOR

At bottom center or bottom-left:

small text:

**SCROLL TO EXPLORE**

with a tiny downward arrow.

Animate the arrow subtly.

---

# 19. LIGHT SECTION — INTRODUCTION

Transition from dark hero to off-white.

Background:

`#f5f5f2`

Height:

approximately 600–700px.

At top-left small label:

**THE PROBLEM**

Large heading:

**Your website might look good.
That doesn't mean it works.**

Use black typography.

The second sentence should have slightly darker visual weight.

Supporting paragraph positioned to the right:

**A polished interface can still have weak positioning, unclear messaging, poor conversion flow, or technical issues that quietly cost you users.**

Keep this paragraph narrow.

---

# 20. ANALYSIS CATEGORY GRID

Create four analysis blocks.

Arrange as a 2 × 2 editorial grid.

### DESIGN

**Is the interface actually helping the user understand the product?**

Small details:

Typography
Spacing
Hierarchy
Visual consistency

### UX

**Can a first-time visitor figure out what to do?**

Include:

Navigation
Information architecture
Friction
User journey

### SEO

**Can search engines actually understand and surface the page?**

Include:

Metadata
Content
Technical signals
Structure

### CONVERSION

**What's stopping visitors from taking action?**

Include:

CTA
Trust
Value proposition
Friction

Each block:

* approximately 300–500px wide
* 260–320px tall
* thin border
* no heavy shadow
* subtle hover movement

On hover:

translateY(-4px)

border becomes slightly darker.

---

# 21. SCORE SECTION

Large heading:

**A score that actually tells you something.**

Subheading:

**Every website is evaluated across the areas that matter.**

Create a large score visualization.

Center:

**82**

small:

**PAGEWISR SCORE**

Surround it with category labels.

Display:

**Design 91**

**UX 86**

**SEO 88**

**Copy 79**

**Positioning 84**

**Conversion 76**

Use oversized numbers.

Numbers should animate from 0 to their final values when entering the viewport.

Animation duration:

1.2–1.5 seconds.

---

# 22. SCORE EXPLANATION

Beside the score visualization:

### WHY 82?

**Strong visual execution and product clarity, but the CTA and conversion path create unnecessary friction.**

Below:

**3 HIGH-IMPACT ISSUES**

1. CTA lacks a clear outcome.
2. Hero message is broader than the product.
3. Trust signals appear too late.

Each issue has a tiny orange square.

---

# 23. LARGE EDITORIAL HEADING

Create a huge oversized section title:

**Websites worth looking at.**

Use:

font-size:

`clamp(72px, 10vw, 150px)`

Keep the text partially clipped horizontally.

Add a small rotating star/sun symbol between repeated heading fragments.

The effect should feel editorial and slightly oversized.

---

# 24. WEBSITE COMMUNITY SHOWCASE

Create a horizontal scrolling row of website cards.

Each card approximately:

**400–480px wide**

**500–600px tall**

Top:

large website screenshot.

Bottom:

website name.

Category.

Score.

Example:

**Orbit**

AI developer platform

**92 / 100**

Then:

Design 94
UX 90

Other examples:

**Nexa**

AI productivity

**89 / 100**

**Frame**

Creative tools

**87 / 100**

**Relay**

Developer infrastructure

**85 / 100**

Use fictional content.

Do not imply these are real companies.

---

# 25. HORIZONTAL SCROLL

The website cards should move horizontally.

Desktop:

* show approximately 2.5 cards
* reveal part of the next card
* allow drag
* allow mouse-wheel horizontal movement

Mobile:

* horizontal swipe

Cards should have a subtle scale/opacity effect based on their distance from the viewport center.

---

# 26. DARK COMMUNITY SECTION

Transition to deep black.

Large heading:

**Don't just get reviewed.
See where you stand.**

Supporting copy:

**Every public PageWisr review becomes part of a growing community of websites that can be discovered, compared, discussed, and improved.**

CTA:

**Explore Rankings**

Orange button.

---

# 27. COMMUNITY FEATURES

Create three large dark cards.

### RANKINGS

**See which websites are leading the board.**

### MOST IMPROVED

**Track the websites that improved the most.**

### COMMUNITY CHOICE

**See how human opinions compare with the PageWisr score.**

Use very subtle borders.

Each card has a small orange numbered indicator:

01

02

03

---

# 28. COMMUNITY MANIFESTO

Large centered typography:

**Your website doesn't need another compliment.**

Then:

**It needs better answers.**

Second line should be dramatically larger.

Below:

**What is wrong?
Why does it matter?
What should I fix first?**

Use large line spacing.

---

# 29. AUDIT REPORT SECTION

Transition back to light.

Create a large mock PageWisr audit interface.

This should visually resemble a real product report rather than a decorative card.

Header:

**PAGEWISR AUDIT**

Score:

**78 / 100**

Category bars:

Design — 84
UX — 76
SEO — 88
Copy — 71
Positioning — 69
Conversion — 73

Use thin horizontal progress bars.

Do not use colorful progress bars.

Use black/gray.

---

# 30. AUDIT FINDINGS

Under the scores:

### BIGGEST ISSUES

#### 01

**Your value proposition is unclear.**

Priority:

**HIGH**

Short explanation.

#### 02

**Your CTA doesn't communicate an outcome.**

Priority:

**HIGH**

#### 03

**The page looks polished but doesn't feel distinctive.**

Priority:

**MEDIUM**

Each issue should have:

* number
* title
* priority
* explanation
* suggested fix

---

# 31. EVIDENCE SYSTEM

Add tiny labels to findings:

**OBSERVED**

**INFERRED**

**UNKNOWN**

Observed:

black/gray label.

Inferred:

slightly lighter.

Unknown:

subtle outlined label.

This is important to PageWisr's product philosophy.

---

# 32. IMPLEMENTATION GUIDE

Dark section.

Large heading:

**Don't stop at the diagnosis.**

Second line:

**Fix it.**

Supporting text:

**Every major issue comes with a practical implementation guide explaining exactly what to do, what not to change, and what to check afterward.**

---

# 33. IMPLEMENTATION CARD

Create a large white implementation panel.

Header:

**FIX #01**

**Improve CTA clarity**

Then:

### WHAT TO CHANGE

Replace the generic CTA with an outcome-oriented action.

### DO

1. Make the CTA communicate the immediate value.
2. Keep the existing visual hierarchy.
3. Preserve button dimensions.
4. Keep the surrounding layout unchanged.

### DON'T

* Add another primary CTA.
* Change the entire hero.
* Introduce unnecessary animations.
* Add unsupported claims.

Bottom-right button:

**Generate Implementation Prompt →**

---

# 34. BEFORE / AFTER SECTION

Large heading:

**Did your changes actually make it better?**

Show two website previews.

LEFT:

### BEFORE

**64 / 100**

RIGHT:

### AFTER

**82 / 100**

Between them:

**+18**

Animate the number when entering viewport.

Below:

**+12 Design**

**+9 UX**

**+17 Conversion**

**+6 SEO**

Use arrows.

---

# 35. MOST IMPROVED COMMUNITY

Dark section.

Large heading:

**Most Improved**

Cards should show:

**#01**

**+24**

58 → 82

Website preview.

Name.

Category.

Use large orange improvement number.

Create horizontal scrolling.

---

# 36. COMMUNITY REVIEWS

Light section.

Large heading:

**What other people see.**

Create horizontal review cards.

Each:

* avatar
* name
* role
* website
* rating
* short review

Example:

**Design**

★★★★★

"The hierarchy is strong, but the hero takes too long to explain the actual product."

Use black text on off-white cards.

---

# 37. COMPARISON SECTION

Dark section.

Large heading:

**Which version would you choose?**

Two website previews.

Version A:

**67 / 100**

Version B:

**81 / 100**

Center:

**+14**

Then show reasons:

**Clearer headline**

**Stronger CTA**

**Better trust**

**Less visual noise**

Button:

**Compare Your Website →**

---

# 38. LARGE VISUAL EFFECT

Create a major cinematic visual section.

Background:

`#050505`

The visual should be an abstract 3D website/data environment.

Use:

* thin white lines
* large white numbers
* dark blue planes
* subtle orange light
* perspective
* depth
* soft bloom
* very subtle grain

The composition should resemble layered browser windows/data structures floating in space.

Use WebGL or Canvas if necessary.

The camera should move extremely slowly.

Do not create fast motion.

The visual should respond subtly to scrolling.

---

# 39. TEXT OVER VISUAL

Place:

**INTELLIGENCE BY DESIGN**

in large white typography.

Below:

**Turn website feedback into measurable improvement.**

Keep text minimal.

---

# 40. CONTINUOUS IMPROVEMENT

Light section.

Large heading:

**Analyze.
Fix.
Re-submit.
Improve.**

Each word should appear sequentially as the user scrolls.

Use opacity and vertical movement.

---

# 41. COMMUNITY PEOPLE

Dark section.

Heading:

**Built for people who care about better websites.**

Supporting text:

**Founders, designers, developers, marketers, and product teams.**

Create four portrait cards.

Rectangular.

Approximately:

**250 × 340px**

Each has:

* portrait
* name
* role

Use colorful portrait imagery against the otherwise monochrome design.

---

# 42. PRICING

Light section.

Large heading:

**Pricing**

Use a large repeated typography effect.

Four cards:

### FREE

$0

Basic analysis
PageWisr score
Core SEO checks
Main issues
Public profile

Button:

**Analyze Free**

### PRO

$12/month

Detailed audits
Advanced analysis
Unlimited re-analysis
Score history
Version comparison
Implementation guides

Button:

**Get Pro**

### BUILDER

$29/month

Everything in Pro
Multiple websites
Advanced comparisons
Implementation prompts
Detailed reports

Button:

**Start Building**

### AGENCY

Custom

Multiple client websites
Client reports
White-label reports
Team access
Advanced reporting

Button:

**Contact Us**

Use black/dark styling for the PRO card.

---

# 43. FAQ

Create a large editorial FAQ.

Heading:

**Everything you need to know.**

FAQ items:

**How does PageWisr analyze my website?**

**Is PageWisr free?**

**Can I re-analyze after making changes?**

**Can I compare two versions?**

**Can my audit stay private?**

**How is the score calculated?**

**Can I use the implementation prompts with Claude or Cursor?**

**How does the community ranking work?**

Accordion behavior:

* closed: approximately 72px
* open: auto height
* smooth 400ms animation
* plus icon rotates 45 degrees
* no abrupt height changes

---

# 44. INSIGHTS

Large heading:

**Insights**

Three article cards.

### WHY BEAUTIFUL WEBSITES STILL FAIL TO CONVERT

CONVERSION

### GOOD UX VS CLEAR UX

UX

### WHAT MAKES A LANDING PAGE IMMEDIATELY UNDERSTANDABLE?

PRODUCT

Use large editorial thumbnails.

Cards should be approximately 420px wide.

---

# 45. FINAL CTA

Dark background.

Large heading:

**Find out what your website could become.**

Supporting:

**Get an honest evaluation, fix what matters, and see how you stack up.**

Buttons:

**Analyze My Website**

**Explore Rankings**

The primary button should be orange.

Secondary button should be black/white outlined.

---

# 46. FOOTER

Black.

Top:

PageWisr logo.

Tagline:

**Understand. Improve. Compare.**

Columns:

### PRODUCT

Analyze
Rankings
Community
Pricing

### RESOURCES

Insights
Methodology
Guides

### COMPANY

About
Contact
Privacy
Terms

### SOCIAL

X
GitHub
LinkedIn

At the bottom, create oversized:

**PAGEWISR**

Use huge typography extending beyond the normal content width.

---

# 47. ANIMATION SYSTEM

Do not animate everything.

Animation should feel expensive and intentional.

## Page load

Hero elements:

1. Navbar fades in.
2. Eyebrow appears.
3. Headline reveals upward.
4. Subheadline fades in.
5. Input panel rises slightly.
6. Floating score card appears.
7. Background visual slowly becomes visible.

Timing:

* navbar: 0.4s
* eyebrow: 0.5s
* headline: 0.8s
* subheadline: 0.7s
* input: 0.8s
* floating card: 1s

Stagger by 80–120ms.

---

# 48. SCROLL REVEALS

Every major section should reveal when approximately 15–25% enters the viewport.

Animation:

```text
opacity: 0 → 1
translateY: 30px → 0
```

Duration:

600–900ms.

Easing:

`cubic-bezier(0.22, 1, 0.36, 1)`

Do not use bounce.

---

# 49. LARGE TYPOGRAPHY ANIMATION

Large headings should use masked/clipped reveals.

Example:

```text
overflow: hidden
transform: translateY(100%)
→ translateY(0)
```

Duration:

800–1000ms.

Use staggered line animation.

---

# 50. PARALLAX

Large images should move slightly slower than the page.

Maximum movement:

20–50px.

Do not overdo parallax.

---

# 51. FLOATING CARD ANIMATION

The hero score card:

6-second infinite animation.

```text
0%    translateY(0)
50%   translateY(-7px)
100%  translateY(0)
```

Ease-in-out.

---

# 52. ROTATING DECORATIVE SYMBOL

The decorative star/sun symbol beside oversized headings:

360-degree rotation.

Duration:

6–8 seconds.

Linear.

Infinite.

Very subtle.

---

# 53. HOVER STATES

Cards:

```text
translateY(-4px)
```

Duration:

250–350ms.

Borders become slightly stronger.

Buttons:

* icon moves 3–5px
* background transition
* subtle scale 1.01–1.02

Never use exaggerated hover animations.

---

# 54. HORIZONTAL CARD MOTION

For community/website cards:

Use horizontal scrolling.

On desktop, mouse wheel should optionally translate vertical wheel movement into horizontal movement when the section is active.

Cards should smoothly snap into position.

On mobile use native horizontal touch scrolling.

---

# 55. DARK/LIGHT TRANSITIONS

Do not abruptly switch backgrounds.

Use normal section boundaries with subtle visual transitions.

Some large visual assets should overlap the boundary slightly.

This creates continuity between sections.

---

# 56. GRAIN

Add subtle noise to dark cinematic sections.

Opacity:

approximately 0.025–0.05.

Use a procedural SVG noise or CSS-generated texture.

Do not make it obvious.

---

# 57. SHADOWS

Avoid conventional SaaS shadows.

For light cards:

almost no shadow.

For floating elements:

```css
box-shadow:
0 12px 40px rgba(0,0,0,0.12);
```

For dark cards:

prefer borders instead of shadows.

---

# 58. MOBILE

Mobile should preserve the visual personality.

Hero:

* headline approximately 54–64px
* input width calc(100% - 32px)
* floating card repositioned
* background architecture still visible

Navigation:

compact.

Horizontal website sections:

native horizontal scrolling.

Large typography:

reduce but keep dramatic scale.

Do not make every section centered.

Maintain asymmetric compositions where practical.

---

# 59. ACCESSIBILITY

Use semantic HTML.

All buttons must be actual buttons.

All links must be actual links.

Images need meaningful alt text.

Keyboard navigation must work.

Focus states should be visible.

Respect:

```css
prefers-reduced-motion
```

When reduced motion is enabled:

* disable parallax
* disable floating animation
* disable large scroll transformations
* retain basic fades

---

# 60. PERFORMANCE

The visual experience should remain smooth.

Target:

**60fps**

Avoid expensive layout recalculations.

Use:

* transform
* opacity
* will-change selectively
* requestAnimationFrame where necessary

Do not attach expensive scroll handlers to every element.

Use IntersectionObserver for normal reveals.

Use GSAP only for complex scroll sequences.

---

# 61. COMPONENT ARCHITECTURE

Create reusable components:

```text
PageWisr
├── Navbar
├── Hero
├── FloatingScoreCard
├── AnalysisIntro
├── AnalysisGrid
├── ScoreSection
├── WebsiteShowcase
├── CommunityIntro
├── CommunityFeatures
├── Manifesto
├── AuditPreview
├── Findings
├── ImplementationGuide
├── VersionComparison
├── MostImproved
├── CommunityReviews
├── IntelligenceVisual
├── ImprovementProcess
├── CommunityPeople
├── Pricing
├── FAQ
├── Insights
├── FinalCTA
└── Footer
```

Do not create one enormous React component.

---

# 62. DATA-DRIVEN COMPONENTS

Use arrays/objects for repeated content.

Example:

```ts
const analysisCategories = [...]
const communitySites = [...]
const findings = [...]
const pricingPlans = [...]
const faqs = [...]
const insights = [...]
```

Render repeated elements through reusable components.

---

# 63. NO GENERIC PLACEHOLDERS

Do not leave:

* Lorem ipsum
* "Feature 1"
* "Company Name"
* "Your text here"
* random placeholder UI

Use the PageWisr copy defined in this specification.

For website screenshots in the community section, create visually varied fictional website thumbnails.

They should look like real websites but must not imitate a recognizable existing brand.

---

# 64. NO UNNECESSARY UI

Do not add:

* login UI
* account dropdown
* notification bell
* chat bubble
* cookie popup
* dashboard
* admin UI
* fake customer logos
* fake testimonials
* fake metrics

unless explicitly required later.

This page is the public PageWisr experience.

---

# 65. CRITICAL VISUAL RULE

The website should NOT look like:

* Linear
* Vercel
* generic AI SaaS
* standard Tailwind template
* dashboard-first startup
* purple AI landing page
* glassmorphism template

It should feel like:

**editorial + cinematic + technical + experimental + premium.**

---

# 66. FINAL VISUAL HIERARCHY

The most visually dominant elements should be:

1. Hero headline
2. Cinematic hero environment
3. Oversized section typography
4. Website showcase
5. Large PageWisr audit preview
6. Dark manifesto
7. Large intelligence visual
8. Pricing
9. Final CTA

Secondary elements:

* cards
* navigation
* labels
* metadata
* small controls

Tiny details:

* icons
* borders
* decorative symbols
* arrows
* indicators

Do not allow small UI elements to overpower the typography.

---

# 67. FINAL IMPLEMENTATION REQUIREMENT

Build this as a complete polished frontend.

Do not stop after creating the hero.

Every section must be implemented.

Every major interaction must work.

Every animation must work.

Every navigation link must work.

Every accordion must work.

Every horizontal carousel must work.

Every CTA should have a logical destination or interaction.

The final result should feel like a real, premium product that could be launched publicly.

The website should communicate:

**PageWisr helps you understand what's wrong with your website, tells you what matters, shows you how to fix it, and lets you compare your progress with a community of other websites.**

The visual execution should communicate the same confidence as the product.

Prioritize visual fidelity, typography, spacing, hierarchy, motion, and composition above adding unnecessary functionality.

Do not simplify the page into a conventional SaaS template.

Do not invent a different design direction.

Build the complete PageWisr frontend according to this specification.
