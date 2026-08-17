# BUILD PAGEWISR — HIGH-FIDELITY EDITORIAL AI WEBSITE

Build the complete **PageWisr** website as a production-ready web application.

PageWisr is an AI-powered website evaluation and improvement platform where users can submit a website, receive an honest analysis of its design, UX, SEO, copy, positioning, trust, and conversion potential, receive step-by-step implementation guidance, and optionally publish the result to a public community where websites can be discovered, compared, discussed, and ranked.

The website must use a **premium editorial creative-agency aesthetic** with large typography, extreme whitespace, monochrome sections, cinematic imagery, subtle motion, asymmetric layouts, horizontal interactions, and carefully controlled animations.

The visual direction should feel like a high-end AI/creative technology studio rather than a conventional SaaS dashboard.

Do not make it look like a generic AI SaaS landing page.

---

# TECHNICAL REQUIREMENTS

Use:

* React
* Next.js
* TypeScript
* Tailwind CSS
* Framer Motion for UI animation
* GSAP only where scroll-based animation genuinely requires it
* Lucide icons or similarly minimal line icons
* CSS transforms for performant animation
* IntersectionObserver for simple reveal animations
* Three.js/WebGL only for the large visual effect where necessary

The application must be responsive and production-ready.

Use reusable components.

Keep the code clean and modular.

---

# GLOBAL VISUAL SYSTEM

The entire website should follow a highly minimal editorial design language.

Primary palette:

* White: `#FFFFFF`
* Off-white: approximately `#F5F5F3`
* Light gray: approximately `#EAEAE7`
* Mid gray: approximately `#A0A09C`
* Dark gray: approximately `#1B1B1B`
* Near black: approximately `#111111`
* Pure black only where necessary

Do not introduce a colorful SaaS palette.

The only colors outside the monochrome system should come naturally from photography, website screenshots, profile images, or product visuals.

The website should alternate between:

**light editorial sections**

and

**deep black editorial sections.**

The transitions between these sections should feel intentional.

---

# TYPOGRAPHY

Use a modern grotesk/sans-serif font with a clean editorial appearance.

Prefer:

**Inter Tight**, **Helvetica Neue**, or the closest available equivalent.

Typography characteristics:

* Large headings
* Tight letter spacing
* Large visual scale
* Medium/regular body text
* Very restrained use of bold
* Short line lengths for body copy
* Large differences between display and supporting text

Main display headings should generally use:

* font-weight: 500–600
* tight line-height around `0.9–1.0`
* slightly negative letter spacing
* large responsive sizing

Hero heading:

`clamp(4rem, 8vw, 8.5rem)`

Large section headings:

`clamp(4rem, 8vw, 9rem)`

Body text:

approximately `15–20px`

Small labels:

approximately `11–13px`

Do not use overly rounded or playful typography.

---

# GLOBAL LAYOUT

Desktop content should use approximately:

* 32–48px horizontal page padding
* large maximum-width containers
* asymmetric grids
* generous vertical spacing

The design should frequently use:

* 2-column layouts
* large empty areas
* text anchored to one side
* visual content occupying the other side
* oversized typography extending beyond conventional container widths

Do not center everything.

Do not make every section a conventional centered SaaS section.

---

# NAVIGATION

Create a fixed navigation system.

Desktop navigation:

* compact white rounded pill
* approximately 550–600px wide
* approximately 55–65px tall
* positioned near the top-left/upper portion of the viewport
* white background
* subtle shadow
* rounded corners
* small black logo mark on the left
* navigation links:

  * Analyze
  * Rankings
  * Community
  * Pricing
  * About

On the right side:

Create a separate white rounded "Get Started" button.

Inside the button, use a small black square/rounded icon area followed by:

**Get Started**

The navigation should remain visually lightweight.

On scroll, keep the navigation visible.

Navigation links should smoothly scroll to their sections.

On mobile:

* collapse navigation into a compact menu
* retain the same visual language
* do not use a conventional full-width mobile navbar

---

# HERO

Create a large cinematic hero.

Hero background should be predominantly off-white at the top and transition into a large photographic/visual composition occupying the lower half.

Use a high-quality abstract website/design-related visual rather than generic business stock photography.

The hero should have a large headline on the left:

**Know what your website really needs.**

Use a two-line structure:

**Know what your website**
**really needs.**

Use subtle gray treatment on the first phrase and strong black treatment on the second phrase.

Supporting copy:

**PageWisr analyzes your website, finds what is holding it back, and gives you a clear plan to improve it — without the generic AI fluff.**

Primary CTA:

**Analyze My Website**

Use a split button treatment:

* small white square icon area
* black button body
* white text

Secondary CTA can be a subtle text/link:

**Explore Websites →**

Below the CTA, show a small credibility statement:

**AI-powered website analysis. Clear recommendations. Step-by-step fixes.**

---

# HERO VISUAL

Create a large rounded visual area below/behind the hero content.

Use a cinematic abstract landscape/technology image with:

* dark green
* black
* muted natural tones
* subtle grain
* cinematic lighting

Overlay several floating UI elements representing PageWisr analysis.

One floating card should show:

**Page Score**

`84 / 100`

Another should show:

**Conversion**

`72`

Another:

**SEO**

`91`

Another:

**3 Critical Issues**

These should look like small premium floating interface cards rather than dashboard widgets.

Use subtle floating motion.

The cards should not dominate the hero.

---

# HERO COMMUNITY STRIP

At the bottom of the hero visual, show a horizontal strip of categories/community indicators.

Example:

**SAAS**
**STARTUPS**
**AI**
**DEVELOPER TOOLS**
**E-COMMERCE**

Use monochrome typography.

The strip should feel similar to a trusted-client logo row, but adapted to PageWisr.

---

# FLOATING PAGEWISR ELEMENT

Create a small persistent floating PageWisr control in the lower-right corner.

It should resemble a small white rounded card.

Content:

**PageWisr**

**Analyze your website**

with a small arrow.

Keep it subtle.

Do not create a chat widget.

---

# INTRODUCTION SECTION

Create a large light section immediately after the hero.

Small uppercase label:

**WHY PAGEWISR**

Main statement:

**Stop guessing what is wrong with your website.**

Supporting copy:

**PageWisr combines visual analysis, UX evaluation, SEO checks, product reasoning, copy analysis, and conversion thinking into one honest report.**

Use a large amount of whitespace.

Below this, create four compact analysis cards.

---

# ANALYSIS CARDS

Create four editorial cards:

### 01

**Design**

Analyze visual hierarchy, typography, spacing, color, layout, and overall visual quality.

### 02

**Conversion**

Find friction, unclear CTAs, weak value propositions, trust issues, and conversion blockers.

### 03

**SEO**

Identify important technical and content-level SEO issues and explain what should be improved.

### 04

**Product**

Evaluate product clarity, positioning, differentiation, target audience, and perceived value.

Cards should use subtle borders and extremely light gray backgrounds.

Avoid heavy shadows.

---

# SCORE SECTION

Create a metrics section showing the PageWisr scoring system.

Large typography:

**One website.
One honest score.**

Show category scores:

**DESIGN — 91**

**UX — 86**

**COPY — 79**

**SEO — 88**

**POSITIONING — 82**

**CONVERSION — 76**

Use large numerical typography.

Make the numbers visually dominant.

---

# WORKS / WEBSITE DISCOVERY SECTION

Create a large editorial community section.

Heading:

**Websites worth looking at.**

Use oversized typography that extends horizontally beyond the normal container.

Add a small rotating circular symbol between repeated heading elements.

Below the heading, create a horizontal website showcase.

Display several fictional PageWisr community listings.

Each card should contain:

* website screenshot
* website name
* category
* PageWisr score
* small score breakdown
* ranking position

Example:

**Orbit**

AI developer platform

**92 / 100**

Design 94
UX 90
Copy 88

Another:

**FrameLab**

Creative tools

**89 / 100**

Another:

**Nexa**

AI productivity

**87 / 100**

Use varied website screenshots.

Cards should have editorial proportions rather than standard square cards.

---

# COMMUNITY SECTION

Transition into a black section.

Small label:

**THE COMMUNITY**

Large heading:

**Where websites get reviewed, compared, and improved.**

Supporting copy:

**Discover websites submitted by founders, designers, developers, and teams. See what works, what doesn't, and how they improve over time.**

Add a CTA:

**Explore Community**

---

# COMMUNITY FEATURES

Create a dark editorial grid containing:

### Public Reviews

Every public submission receives an evidence-based PageWisr review.

### Rankings

See which websites score highest across design, UX, copy, SEO, positioning, and conversion.

### Most Improved

Track websites that dramatically improve between submissions.

### Community Choice

Human feedback alongside the PageWisr AI score.

Use thin gray borders.

Use very subtle hover effects.

---

# LARGE MANIFESTO SECTION

Still on the dark background, create an enormous statement:

**Your website doesn't need more compliments.
It needs better answers.**

Use large white typography.

Supporting text:

**PageWisr is designed to tell you what is actually wrong, why it matters, and what to do next.**

Keep this section extremely spacious.

---

# REVIEW EXPERIENCE SECTION

Transition back to light.

Small label:

**REVIEWS**

Large heading:

**Honest feedback, not generic AI reports.**

Create a large mock PageWisr audit interface.

The mock report should show:

**PAGEWISR SCORE**

`78 / 100`

Then categories:

Design `84`
UX `76`
Copy `71`
SEO `88`
Positioning `69`
Conversion `73`

Below:

### Biggest Issues

**01 — Your value proposition is unclear**

High impact

**02 — Your CTA doesn't communicate an outcome**

High impact

**03 — The page looks polished but feels generic**

Medium impact

Each issue should have a short explanation.

---

# AUDIT DETAIL SECTION

Create a large dark section.

Heading:

**From diagnosis to action.**

Supporting text:

**Every major issue comes with evidence, reasoning, priority, and a step-by-step implementation guide.**

Create a large vertical process:

### 01

**Find the problem**

### 02

**Understand why it matters**

### 03

**Know exactly what to change**

### 04

**Implement the fix**

### 05

**Re-analyze the result**

Use a minimal vertical timeline.

---

# IMPLEMENTATION GUIDE SECTION

Create a light section with large typography:

**Don't just tell me what's wrong.
Show me how to fix it.**

Supporting copy:

**PageWisr turns recommendations into practical implementation instructions you can follow yourself or give directly to an AI coding agent.**

Create an implementation card.

Example:

### ISSUE

CTA lacks a clear outcome.

### WHAT TO CHANGE

Replace generic "Get Started" wording with a CTA that communicates the immediate value.

### IMPLEMENTATION

1. Replace the existing CTA text.
2. Preserve the current button dimensions.
3. Keep the existing visual style.
4. Add a clear action-oriented label.
5. Re-test the page after implementation.

### GENERATE PROMPT

**Copy Fix Prompt →**

---

# MOST IMPROVED SECTION

Create a community ranking section.

Heading:

**Most Improved**

Show website cards with:

**#01**

**+24 points**

Before:

`58`

After:

`82`

Include a subtle upward arrow.

Add:

**See all improvements →**

Use horizontal scrolling.

---

# EXPERIENCES / COMMUNITY FEEDBACK

Create a large editorial heading:

**What people see after the first impression.**

Below, create horizontally scrolling community review cards.

Each card contains:

* avatar
* reviewer name
* role
* website reviewed
* short feedback
* category rating

Example:

**Design**

★★★★★

"The visual hierarchy is strong, but the hero takes too long to explain the actual product."

Cards should be light gray with subtle borders.

---

# WEBSITE COMPARISON SECTION

Create a dark section.

Heading:

**Which version is actually better?**

Create two side-by-side website previews:

### VERSION A

Score:

`67`

### VERSION B

Score:

`81`

Between them show:

**+14**

Then show:

**Better clarity**

**Stronger CTA**

**Less visual clutter**

**Improved trust**

Include:

**Compare your versions →**

---

# VISUAL / "INTELLIGENCE BY DESIGN" SECTION

Create one of the most visually impressive sections on the website.

Use a full-width black background.

Create a large abstract 3D/WebGL-inspired visual representing a website interface or layered browser window.

The visual should include:

* black background
* large white/gray geometric forms
* subtle perspective
* oversized numbers
* thin outlines
* subtle glow
* grain
* depth
* slow movement
* slight rotation
* subtle distortion

Do not make it colorful.

Use primarily:

* black
* white
* gray

Add a small circular play-style indicator if appropriate.

At the bottom-left:

**Intelligence by
Design.**

Supporting text:

**Turn website feedback into measurable improvement.**

The central visual should slowly move as the user scrolls.

---

# CONTINUOUS IMPROVEMENT SECTION

Create a dark section with a structured process.

Heading:

**From first audit to final result.**

Show:

**Analyze**

→

**Fix**

→

**Re-submit**

→

**Compare**

→

**Improve**

Use large numbers and minimal text.

---

# TEAM / CREATOR SECTION

Create a large light/dark editorial section introducing the community.

Heading:

**Built for founders, designers, developers, and everyone who cares about better websites.**

Create four large portrait cards.

Use colorful portrait images against an otherwise monochrome page.

Each card:

* portrait
* name
* role
* small descriptor

Example:

**Sarah**

Founder

**Marcus**

Designer

**Elena**

Developer

**David**

Product

The cards should be rectangular and editorial.

Do not use circular avatars.

---

# PRICING SECTION

Create a large light section.

Large heading:

**Pricing**

Use a large repeated/oversized heading effect if appropriate.

Create four pricing cards.

### FREE

`$0`

For anyone who wants to understand their website.

Include:

* Basic website analysis
* PageWisr score
* Core SEO checks
* Main issues
* Public community profile

CTA:

**Analyze Free**

---

### PRO

`$12/mo`

For deeper website improvement.

Include:

* Detailed audits
* Advanced analysis
* Unlimited re-analysis
* Score history
* Version comparison
* Implementation guides

CTA:

**Get Pro**

---

### BUILDER

`$29/mo`

For founders and teams.

Include:

* Everything in Pro
* Multiple websites
* Advanced comparisons
* AI implementation prompts
* Detailed reports
* Priority analysis

CTA:

**Start Building**

---

### AGENCY

**Custom**

For agencies and consultants.

Include:

* Multiple client websites
* Client reports
* White-label reports
* Team access
* Client history
* Advanced reporting

CTA:

**Talk to Us**

Make the PRO/BUILDER tier visually prominent using a dark card.

Pricing cards should be large, clean, and editorial.

---

# FAQ SECTION

Create a light section.

Large heading:

**Everything you need to know about PageWisr.**

On the right, create large black rounded accordion rows.

Questions:

**How does PageWisr analyze my website?**

**Can I use PageWisr for free?**

**Can I re-analyze my website after making changes?**

**Can I compare two versions of my website?**

**Can I keep my audit private?**

**How does the PageWisr score work?**

**Can I use the implementation prompts with Claude, Cursor, or Codex?**

**Can I submit my website to the community?**

Each row:

* black background
* white text
* rounded corners
* plus icon on the right
* smooth height animation when opened

Only one or a small number of items should be open at once.

---

# INSIGHTS SECTION

Create a large editorial content section.

Heading:

**Insights**

Use oversized typography.

Below, create three editorial article cards.

Example:

### Why Beautiful Websites Still Fail to Convert

Category:

CONVERSION

### The Difference Between Good UX and Clear UX

Category:

UX

### What Makes a Landing Page Immediately Understandable?

Category:

PRODUCT

Each card should include:

* thumbnail
* title
* category
* short metadata
* subtle arrow
* image

Use a mix of light and dark article cards.

---

# COMMUNITY CTA

Create a dark final CTA section.

Large heading:

**Find out what your website could become.**

Supporting copy:

**Get an honest evaluation, fix what matters, and see how you stack up against the community.**

Primary button:

**Analyze My Website**

Secondary:

**Explore Rankings**

Use large typography and a cinematic dark background.

---

# FOOTER

Create a large black footer.

Show:

**PageWisr**

Small statement:

**Understand. Improve. Compare.**

Navigation columns:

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

Add a very large PageWisr wordmark near the bottom.

Use oversized typography partially extending beyond the visible container.

Footer should feel like an editorial agency footer rather than a standard SaaS footer.

---

# MOTION SYSTEM

Motion is critical.

Use smooth, subtle animation throughout the page.

## Page load

Hero content should reveal with:

* opacity 0 → 1
* slight vertical movement
* staggered timing

Do not use dramatic bouncing.

## Headings

Large headings should reveal as they enter the viewport.

Use:

* opacity
* translateY
* slight clip/reveal

## Cards

Cards should subtly move upward on reveal.

## Images

Large images should have subtle parallax movement.

## Community cards

Horizontal card rows should have subtle horizontal movement.

## Decorative symbols

The circular symbols next to large headings should continuously rotate slowly.

## Dark/light transitions

Sections should transition naturally without abrupt visual changes.

## Buttons

Hover:

* slight background transition
* slight icon movement
* subtle scale/translate

Avoid excessive effects.

---

# SCROLL EXPERIENCE

The website should feel highly intentional while scrolling.

Use:

* sticky sections where appropriate
* pinned visual sections
* horizontal scrolling sections
* parallax imagery
* reveal animations
* changing opacity
* subtle scaling

The user should feel like they are moving through an editorial story rather than scrolling through a normal SaaS page.

Do not animate every element.

Motion should create hierarchy.

---

# HORIZONTAL SECTIONS

For sections such as:

* website showcase
* community reviews
* most improved
* team

use horizontal layouts on desktop.

Cards should partially reveal the next card so the user understands that horizontal content continues.

Support:

* drag
* mouse wheel
* touch swipe

where appropriate.

---

# IMAGE TREATMENT

Use high-quality images with:

* large crops
* subtle grain
* natural contrast
* restrained saturation
* rounded corners only where appropriate

Do not use generic stock imagery of people sitting at laptops.

Prefer:

* abstract technology
* website interfaces
* creative digital artwork
* portraits
* editorial imagery

---

# GRAIN / NOISE

Add extremely subtle film grain/noise to selected dark visual sections.

The grain must be:

* very subtle
* low opacity
* static or slowly animated
* not distracting

Do not apply heavy grain to the entire page.

---

# SHADERS / WEBGL

The main black visual section should have a sophisticated abstract visual.

If implementing with WebGL:

* use a black base
* thin white geometry
* subtle distortion
* slight noise
* slow rotation
* subtle depth
* restrained lighting

The effect should look like a futuristic editorial technology visualization.

It should not look like a colorful gaming shader.

If WebGL would create unnecessary complexity, use Canvas/CSS instead.

The visual result matters more than the technology used.

---

# INTERACTION DETAILS

Buttons should have clear hover states.

Links should have subtle transitions.

Cards should slightly respond to hover.

Accordions should animate smoothly.

Horizontal carousels should be draggable.

Navigation links should use smooth scrolling.

CTA buttons should lead to the appropriate PageWisr action.

---

# RESPONSIVE DESIGN

Desktop is the primary experience.

For tablet/mobile:

* preserve the editorial aesthetic
* stack asymmetric layouts
* reduce heading sizes
* convert horizontal sections into horizontally scrollable containers
* maintain large typography
* keep cards readable
* preserve dark/light section transitions
* simplify complex WebGL effects if necessary
* keep CTA buttons accessible
* prevent horizontal overflow except intentional carousels

Do not turn the mobile version into a generic stacked SaaS page.

---

# PAGE CONTENT STYLE

PageWisr copy should be:

* direct
* confident
* intelligent
* concise
* slightly provocative
* practical
* not corporate
* not filled with AI buzzwords

Avoid phrases such as:

"Unlock the power of AI."

"Revolutionize your workflow."

"Transform your business."

"Next-generation AI platform."

The brand voice should communicate:

**No hype. Clear answers. Better websites.**

---

# IMPORTANT DESIGN RULES

Do NOT use:

* purple AI gradients
* excessive glassmorphism
* excessive rounded cards
* giant dashboard screenshots everywhere
* generic SaaS templates
* excessive icons
* excessive drop shadows
* cartoon illustrations
* colorful blobs
* unnecessary badges
* excessive animations
* conventional centered SaaS sections

The page should feel:

**editorial + premium + technical + cinematic + minimal + experimental.**

---

# PAGE STRUCTURE

The final page should follow this order:

1. Navigation
2. Hero
3. Analysis introduction
4. Analysis cards
5. Score system
6. Website showcase
7. Community introduction
8. Community features
9. Manifesto
10. Audit experience
11. Audit details
12. Implementation guide
13. Most improved
14. Community feedback
15. Website comparison
16. Intelligence by Design visual
17. Continuous improvement
18. Community/team
19. Pricing
20. FAQ
21. Insights
22. Final CTA
23. Footer

---

# FINAL QUALITY BAR

The result must NOT feel like a normal SaaS landing page.

It should feel like a **high-end creative technology website**.

The strongest visual characteristics should be:

* oversized typography
* extreme whitespace
* black/white contrast
* editorial composition
* cinematic imagery
* asymmetric layouts
* large visual sections
* subtle borders
* sophisticated motion
* scroll-driven storytelling
* premium typography
* minimal UI
* carefully controlled visual effects

Every section should feel intentional.

Every animation should have a purpose.

Every visual element should support the story.

Build the website as a complete polished production experience, not a wireframe or collection of placeholder sections.
