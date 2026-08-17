/**
 * PageWisr evaluation contract.
 * Mirrors the 15-part analysis framework and the scoring model
 * defined in project.md.
 */

export type Confidence = "OBSERVED" | "INFERRED" | "UNKNOWN";

export type Impact = "HIGH" | "MEDIUM" | "LOW";

export type Finding = {
  /** What is wrong. */
  what: string;
  /** Where on the page it is wrong. */
  where: string;
  /** Why it matters, in visitor-behaviour terms. */
  why: string;
  /** What specifically should change. */
  change: string;
  confidence: Confidence;
  impact: Impact;
  /** Id of the extracted page block this finding points at, when there is one. */
  anchorBlock?: number | null;
  /** The exact string on the page the finding refers to. */
  anchorText?: string;
};

/** Position on the rendered page, in CSS pixels. */
export type Rect = { x: number; y: number; w: number; h: number };

/** One addressable element of the page, in visual order. */
export type PageBlock = {
  id: number;
  type: "h1" | "h2" | "h3" | "p" | "cta" | "img" | "link" | "media";
  text: string;
  /** Present when the page was rendered in a real browser. */
  rect?: Rect;
  /** An <img> that resolved to nothing — the slot is on the page but empty. */
  broken?: boolean;
};

/** One band of the page, in the order a visitor scrolls through it. */
export type PageSection = {
  id: number;
  /** header, hero, footer, or the section's own heading. */
  label: string;
  /** The first heading inside it, when there is one. */
  heading: string;
  kind: "header" | "hero" | "section" | "footer";
  rect: Rect;
  wordCount: number;
  images: number;
  /** Video players, embeds and canvases. A section with these is not empty. */
  media: number;
  /** What that media actually is, e.g. "video player with controls". */
  mediaNotes: string[];
  ctas: string[];
};

/** Every link on the page, and what is missing from the set. */
export type LinkAudit = {
  total: number;
  internal: number;
  external: number;
  /** Unique internal destinations, with where on the page they appear. */
  destinations: {
    href: string;
    text: string;
    area: "nav" | "body" | "footer";
    status?: number | null;
  }[];
  /** Standard pages a visitor looks for that this page never links to. */
  missingPages: string[];
  /** Links confirmed broken by opening them in a browser, not just by status. */
  broken: { href: string; text: string; status: number | null }[];
  /**
   * Links that error for a signed-out visitor but really lead to a sign-in or
   * an app screen. These are working links, not broken ones.
   */
  gated: { href: string; text: string }[];
  /** Links with no text at all — invisible to a screen reader. */
  emptyText: number;
  /** href="#" or javascript:void(0) — looks like a link, goes nowhere. */
  deadEnds: number;
  /** External links opening in a new tab without rel="noopener". */
  unsafeExternal: number;
  navLinks: string[];
  footerLinks: string[];
  /** Nav links that live inside a menu that only opens on hover or tap. */
  menuLinks: string[];
};

/** Measured in a real browser, so these are facts rather than estimates. */
export type PageMetrics = {
  ttfb: number | null;
  fcp: number | null;
  lcp: number | null;
  cls: number | null;
  /** Total blocking time from long tasks — the best proxy for "feels janky". */
  tbt: number | null;
  domContentLoaded: number | null;
  load: number | null;
  requests: number;
  transferBytes: number;
  bytesByType: {
    script: number;
    stylesheet: number;
    image: number;
    font: number;
    other: number;
  };
  largestImage: { url: string; bytes: number } | null;
  /** The element the browser picked as its Largest Contentful Paint. */
  lcpElement: string | null;
  blockingScripts: number;
  blockingStyles: number;
  legacyImageFormats: number;
  /** Images sent much larger than the box they are displayed in. */
  oversizedImages: { url: string; natural: string; shown: string; bytes: number }[];
  /** Images with no width/height attribute — the usual cause of layout shift. */
  imagesWithoutDimensions: number;
  /** Images below the fold that are not lazy-loaded. */
  eagerOffscreenImages: number;
  domNodes: number;
  domDepth: number;
  fontFaces: number;
  /** @font-face rules without font-display: swap — invisible text while loading. */
  fontsBlockingText: number;
  inlineStyleBytes: number;
};

/** Facts taken from response headers rather than from the DOM. */
export type NetworkFacts = {
  protocol: string | null;
  /** Redirects walked before the final page. */
  redirects: { from: string; status: number }[];
  /** Text assets served without gzip/brotli. */
  uncompressed: { url: string; bytes: number }[];
  /** Static assets with no long-lived cache header. */
  uncached: { url: string; cacheControl: string }[];
  /** Requests that failed or 404'd while the page loaded. */
  failed: { url: string; status: number }[];
  /** Third-party origins the page pulls from. */
  thirdPartyOrigins: string[];
  securityHeaders: Record<string, string>;
  serverCompression: string | null;
  /** A popup opened during capture, which almost always means a sign-in flow. */
  openedPopup?: boolean;
};

/** A second render at phone width — most traffic and all of Google's ranking. */
export type MobileEvidence = {
  screenshot: string | null;
  page: { width: number; height: number } | null;
  /** Content wider than the screen, forcing sideways scrolling. */
  horizontalOverflow: number;
  /** Tappable things smaller than the 24px minimum, with where they sit. */
  smallTapTargets: { text: string; size: string; rect?: Rect }[];
  /** Body text under 12px, which is unreadable on a phone. */
  smallText: number;
  /** Tap targets sitting closer together than a fingertip can separate. */
  crowdedTapTargets: number;
};

/**
 * "unknown" exists because the alternative is lying. When a render fails, a
 * WAF serves a challenge, or a probe times out, the honest answer is that we
 * could not tell — not that the site is broken. Unknown checks are excluded
 * from scores and are shown to the model as explicitly unmeasured.
 */
export type CheckStatus = "pass" | "warn" | "fail" | "unknown";

/** A deterministic, verifiable check. No model involved. */
export type Check = {
  id: string;
  group: "seo" | "speed" | "content" | "accessibility";
  label: string;
  status: CheckStatus;
  value?: string;
  detail: string;
  fix?: string;
  /** How much this check counts towards its group score. */
  weight?: number;
};

/** A ranked, quantified thing worth fixing. */
export type Opportunity = {
  id: string;
  title: string;
  detail: string;
  group: "seo" | "speed" | "content" | "accessibility";
  /** Bytes this would save on every visit. */
  savingsBytes?: number;
  /** Rough milliseconds this would save on a typical connection. */
  savingsMs?: number;
  effort: "LOW" | "MEDIUM" | "HIGH";
  items?: string[];
};

export type SiteKind =
  | "landing"
  | "saas"
  | "ecommerce"
  | "directory"
  | "blog"
  | "news"
  | "video"
  | "docs"
  | "education"
  | "local"
  | "portfolio"
  | "community";

/** What kind of site this is, so it can be judged against the right standard. */
export type SiteType = {
  kind: SiteKind;
  label: string;
  confidence: Confidence;
  /** The evidence that decided it. */
  signals: string[];
  /** What "good" means for this kind of site. */
  standard: string;
};

/** One term the page actually uses, and where it uses it. */
export type KeywordUse = {
  term: string;
  count: number;
  /** Share of all meaningful words on the page. */
  density: number;
  inTitle: boolean;
  inDescription: boolean;
  inH1: boolean;
  inHeadings: boolean;
  inFirstParagraph: boolean;
  inAltText: boolean;
  inLinks: boolean;
  /** How well placed it is, 0-100. High count with no placement is wasted. */
  strength: number;
};

export type HeadingNode = {
  level: number;
  text: string;
  issue: string | null;
};

/** Everything a search engine needs to be able to do with the page. */
export type IndexingReport = {
  robotsTxt: {
    found: boolean;
    /** Whether this exact URL is allowed for Googlebot. */
    allowed: boolean;
    /** The rule that decided it. */
    decidedBy: string | null;
    disallowCount: number;
    sitemaps: string[];
  };
  sitemap: {
    found: boolean;
    url: string | null;
    urlCount: number;
    containsThisPage: boolean;
    isIndex: boolean;
  };
  canonical: {
    value: string;
    selfReferencing: boolean | null;
    pointsTo: string | null;
    issue: string | null;
  };
  metaRobots: string;
  xRobotsTag: string;
  indexable: boolean;
  /** Does the plain http:// address redirect to https? */
  httpsRedirect: boolean | null;
  /** Does the other of www / non-www resolve to the same page? */
  hostVariant: { url: string; status: number | null; duplicate: boolean } | null;
};

/** A proper look at the page as a search result, not just a tag checklist. */
export type SeoReport = {
  serp: {
    title: string;
    titleShown: string;
    titleTruncated: boolean;
    description: string;
    descriptionShown: string;
    descriptionTruncated: boolean;
    displayUrl: string;
  };
  keywords: KeywordUse[];
  phrases: { term: string; count: number }[];
  /** Words the title promises that the body never delivers, and the reverse. */
  topicMatch: {
    titleTerms: string[];
    missingFromBody: string[];
    strongInBodyMissingFromTitle: string[];
    titleMatchesH1: boolean;
  };
  outline: HeadingNode[];
  readability: {
    score: number;
    grade: string;
    sentences: number;
    avgSentenceLength: number;
    longSentences: number;
    avgWordLength: number;
  };
  contentStats: {
    words: number;
    uniqueWords: number;
    paragraphs: number;
    /** Percentage of the HTML that is actual text. */
    textToHtml: number;
  };
  indexing: IndexingReport;
  structuredDataTypes: string[];
};

/** 0-100 per area, derived from the checks. No model involved. */
/** Null where nothing in that group could be measured. */
export type HealthScores = {
  seo: number | null;
  speed: number | null;
  accessibility: number | null;
  content: number | null;
};

export type CategoryScores = {
  design: number;
  ux: number;
  copy: number;
  branding: number;
  productClarity: number;
  positioning: number;
  trust: number;
  conversionPotential: number;
  productIdea: number;
};

export type SectionNote = {
  section: string;
  questionAnswered: string;
  questionUnanswered: string;
  verdict: "KEEP" | "MOVE" | "SIMPLIFY" | "REMOVE";
  /** Which detected section of the page this is about. */
  sectionId?: number | null;
  /** What to actually do to this section. */
  change?: string;
};

/** Why a category scored what it did, and how to move it. */
export type ScoreNote = {
  /** What this score is judging on this kind of site. */
  judged?: string;
  why: string;
  /** The specific things seen on the page that set the number. */
  evidence?: string[];
  /** What the current state costs the owner or the visitor. */
  cost?: string;
  improve: string;
  /** The concrete steps to raise it. */
  steps?: string[];
  /** A ready-to-paste prompt for a coding agent. Empty when nothing is wrong. */
  agentPrompt?: string;
  /** The element on the page this score is really about, so it can be shown. */
  anchorBlock?: number | null;
  anchorText?: string;
};

export type ScoreNotes = Record<keyof CategoryScores, ScoreNote>;

export type CopyRewrite = {
  original: string;
  problem: string;
  rewrite: string;
};

/** Something the site genuinely gets right, held to the same standard of proof. */
export type Strength = {
  /** What is good, in one plain sentence. */
  what: string;
  /** Where on the page it is. */
  where: string;
  /** Why it works, in visitor-behaviour terms. */
  why: string;
  /** What it would cost to lose it — the reason not to touch it. */
  keep: string;
  anchorBlock?: number | null;
  anchorText?: string;
};

/* ------------------------------------------------------------------ *
 * Conversion rate optimisation. Scores are cheap; what an operator
 * actually wants is where visitors fall out and what to test next.
 * ------------------------------------------------------------------ */

/** A point on the page where a visitor hesitates, stalls or leaves. */
export type CroFriction = {
  /** Where on the page, in words a person would use. */
  where: string;
  problem: string;
  /** Why this costs conversions, in visitor terms. */
  cost: string;
  fix: string;
  severity: Impact;
  /** Block index this attaches to, when it can be pinned to the render. */
  anchorBlock?: number | null;
};

/** A question the visitor is asking that the page may or may not answer. */
export type CroObjection = {
  objection: string;
  answered: boolean;
  /** Where it is answered, or where the answer should go. */
  where: string;
  fix: string;
};

/** One step of the path from landing to converting. */
export type CroFunnelStage = {
  stage: string;
  status: CheckStatus;
  note: string;
};

/** A single testable change, written as a real experiment. */
export type CroExperiment = {
  /** "If we X, then Y, because Z." */
  hypothesis: string;
  area: string;
  change: string;
  /** The one number this should move. */
  metric: string;
  expectedLift: string;
  effort: "LOW" | "MEDIUM" | "HIGH";
  confidence: "LOW" | "MEDIUM" | "HIGH";
  agentPrompt: string;
};

export type CroReport = {
  score: number;
  summary: string;
  /** The single thing this page is trying to get a visitor to do. */
  primaryAction: string;
  /** Whether that action is obvious within the first screen. */
  primaryActionClarity: string;
  frictionPoints: CroFriction[];
  trustGaps: string[];
  objections: CroObjection[];
  funnel: CroFunnelStage[];
  experiments: CroExperiment[];
  agentPrompt: string;
};

export type Recommendation = {
  rank: number;
  title: string;
  reason: string;
  impact: Impact;
  effort: "LOW" | "MEDIUM" | "HIGH";
  implementationSteps: string[];
  agentPrompt: string;
  anchorBlock?: number | null;
};

/* ------------------------------------------------------------------ *
 * Re-scans. Only present when this account has scanned this host
 * before, which makes the report a comparison as well as a review.
 * ------------------------------------------------------------------ */

/** The last run, handed to the model so it can see what has moved. */
export type PreviousRun = {
  /** When it ran, as a plain date. */
  at: string;
  overallScore: number;
  scores: CategoryScores;
  biggestProblem: string;
  /** What we told them to fix, in the order we ranked it. */
  recommendations: { rank: number; title: string; reason: string }[];
  /** The faults we recorded, so each one can be checked off or not. */
  findings: { what: string; where: string; change: string; impact: Impact }[];
};

/** One thing we asked for last time, and what happened to it. */
export type ProgressItem = {
  /** The recommendation or finding from the previous run, in its own words. */
  item: string;
  /** Which of the nine categories it belongs to, when it belongs to one. */
  category: keyof CategoryScores | null;
  /** What is on the page NOW that proves it. */
  evidence: string;
};

/** What changed between the last run and this one. */
export type ProgressReport = {
  previousScore: number;
  /** Fixed outright, proven by something visible on the page now. */
  resolved: ProgressItem[];
  /** Moved in the right direction, not finished. */
  partly: ProgressItem[];
  /** Still exactly as it was. */
  unchanged: ProgressItem[];
  /** Was fine last time and is not any more. */
  regressed: ProgressItem[];
  /** Whether the site is genuinely better than it was. */
  improved: boolean;
  /** Two or three sentences on what moved since the last run. */
  summary: string;
  /**
   * True when the server raised the score to honour the work that was done,
   * because the model had marked things fixed and then scored them flat.
   * Recorded rather than done quietly.
   */
  adjusted?: boolean;
};

export type Evaluation = {
  website: {
    name: string;
    url: string;
    category: string;
    shortDescription: string;
    tags: string[];
  };

  firstImpression: {
    fiveSecondUnderstanding: string;
    firstConfusingElement: string;
    expectedPrimaryAction: string;
    confidence: Confidence;
  };

  productClarity: {
    valueProposition: string;
    problemSolved: string;
    targetCustomer: string;
    differentiation: string;
    monetizability: string;
    confidence: Confidence;
  };

  positioning: {
    targetMarket: string;
    category: string;
    versusAlternatives: string;
    versusGeneralAi: string;
    defensibility: string;
    confidence: Confidence;
  };

  hero: {
    currentHeadline: string;
    currentSubheadline: string;
    primaryCta: string;
    secondaryCta: string;
    productVisual: string;
    betterHeadline: string;
    betterSubheadline: string;
    betterPrimaryCta: string;
    reasoning: string;
  };

  visualDesign: {
    typography: string;
    spacingAndGrid: string;
    hierarchy: string;
    colorPalette: string;
    verdict:
      | "PREMIUM"
      | "AMATEUR"
      | "GENERIC"
      | "DISTINCTIVE"
      | "OVER_DESIGNED"
      | "UNDER_DESIGNED";
    reasoning: string;
    /** Concrete craft changes: type sizes, spacing, colour, hierarchy. */
    suggestions: {
      area: "TYPOGRAPHY" | "LAYOUT" | "COLOUR" | "HIERARCHY" | "SPACING";
      problem: string;
      change: string;
      anchorBlock?: number | null;
      anchorText?: string;
    }[];
  };

  branding: {
    logo: string;
    colors: string;
    imagery: string;
    tone: string;
    consistency: string;
    brandScore: number;
  };

  userJourney: SectionNote[];

  copywriting: {
    buzzwordsFound: string[];
    weakClaims: string[];
    rewrites: CopyRewrite[];
  };

  trust: {
    visibleProof: string[];
    missingProof: string[];
    highImpactFixes: string[];
  };

  conversion: {
    friction: string[];
    pricingClarity: string;
    unhandledObjections: string[];
    conversionReadinessScore: number;
  };

  /** The full CRO teardown: where visitors fall out and what to test next. */
  cro: CroReport;

  competitiveFeel: {
    categoryExpectations: string;
    differentiationVsInterchangeable: string;
  };

  productIdea: {
    problemSeverity: string;
    moat: string;
    retentionPotential: string;
    aiReplacementRisk: string;
  };

  findings: Finding[];

  /** What the site does well, in the same detail as the criticism. */
  whatWorks: Strength[];

  recommendations: Recommendation[];

  keepChangeDelete: {
    keep: string[];
    change: string[];
    delete: string[];
  };

  verdict: {
    biggestProblem: string;
    biggestOpportunity: string;
    summary: string;
  };

  scores: CategoryScores;

  /** One reason and one fix per category, so a score is never just a number. */
  scoreNotes: ScoreNotes;

  /** What the page links to, what it should link to, and what to add. */
  linkReview: {
    whatWorks: string[];
    whatIsMissing: string[];
    whatToAdd: string[];
  };

  overallScore: number;

  /** Only on a re-scan: what moved since the last run of this site. */
  progress?: ProgressReport | null;

  strengths: string[];
  weaknesses: string[];

  unknowns: string[];
};

export type PageEvidence = {
  url: string;
  finalUrl: string;
  status: number;
  title: string;
  metaDescription: string;
  canonical: string;
  lang: string;
  openGraph: Record<string, string>;
  headings: { level: number; text: string }[];
  links: { text: string; href: string }[];
  ctas: string[];
  images: { alt: string; src: string }[];
  imageCount: number;
  imagesMissingAlt: number;
  scripts: string[];
  wordCount: number;
  text: string;
  /** Addressable elements in document order, used to pin findings to the page. */
  blocks: PageBlock[];
  /** Data-URL screenshot of the rendered page, when a browser was available. */
  screenshot: string | null;
  /** Rendered page size in CSS pixels — the coordinate space for block rects. */
  page: { width: number; height: number } | null;
  metrics: PageMetrics | null;
  network: NetworkFacts | null;
  mobile: MobileEvidence | null;
  /** The page split into the bands a visitor scrolls through. */
  sections: PageSection[];
  linkAudit: LinkAudit | null;
  checks: Check[];
  opportunities: Opportunity[];
  health: HealthScores | null;
  seo: SeoReport | null;
  siteType: SiteType | null;
  /** Why the browser render failed, when it did. Surfaced, never swallowed. */
  captureError: string | null;
  robotsMeta: string;
  viewportMeta: string;
  hasStructuredData: boolean;
  structuredDataTypes: string[];
  /** Extra head signals used by the SEO checks. */
  hreflang: { lang: string; href: string }[];
  twitterCard: Record<string, string>;
  faviconHref: string;
  headResponse: { status: number; headers: Record<string, string> } | null;
};
