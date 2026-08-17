# PageWisr - Project Specifications

## Core AI Evaluation Engine Overview

PageWisr is an AI-powered website evaluation and community platform. The core evaluation engine analyzes websites with **brutally honest, evidence-based, practical feedback**.

---

## Core Rules

1. **NEVER INVENT INFORMATION**: Analyze ONLY what is directly observable or reasonably inferable from the provided website data. If something cannot be determined, state: `"Not enough evidence to determine this."`
2. **SEPARATE FACT FROM INFERENCE**: Classify observations as:
   - `OBSERVED`: Directly visible or extractable.
   - `INFERRED`: Reasonable conclusion based on evidence.
   - `UNKNOWN`: Cannot be reasonably determined.
3. **NO SUGARCOATING**: Be brutally honest. If something is weak, confusing, or strong, explain exactly why with evidence.
4. **NO GENERIC AI ADVICE**: Always explain: **WHAT is wrong → WHERE it is wrong → WHY it matters → WHAT specifically should change**.
5. **THINK LIKE SIX PEOPLE**: Evaluate simultaneously as:
   - First-time visitor
   - Potential customer
   - Senior product designer
   - UX/UI designer
   - Startup founder
   - Growth/marketing expert

---

## PageWisr Analysis Framework

1. **First Impression**: Immediate reaction (communicate in ~5 seconds, first confusing element, primary CTA expectation).
2. **Product Clarity**: Value proposition, problem, target customer clarity, differentiation, usefulness, monetizability.
3. **Positioning**: Target market, category, competitive positioning vs alternatives/general AI, defensibility, niche.
4. **Hero Section**: Headline, subheadline, primary/secondary CTAs, product visual, Current Hero vs Better Hero recommendations.
5. **Visual Design**: Typography, spacing, grid, layout, visual hierarchy, color palette, categorized into Premium / Amateur / Generic / Distinctive / Over-designed / Under-designed.
6. **Branding**: Logo, colors, imagery, tone, consistency, brand score (0-100).
7. **UX / User Journey**: Section-by-section analysis (What question is answered/unanswered? Move, simplify, or remove?).
8. **Copywriting**: Eliminate generic SaaS buzzwords, weak claims, rewrite 3–5 weakest lines.
9. **Trust and Credibility**: Visible proof analysis (testimonials, logos, screenshots). High-impact trust fixes without fake proof.
10. **Conversion**: Friction, pricing clarity, objections, conversion-readiness score (0-100).
11. **Competitive Feel**: Category expectations, differentiation vs interchangeable feel.
12. **Product Idea**: Evaluation of problem severity, moat, retention potential, AI dependency/replacement risk.
13. **Top 5 Recommendations**: Ranked 1–5 (Highest impact to Low priority).
14. **Keep / Change / Delete**: Concise list of elements to keep, change, or remove.
15. **Brutal Verdict**: Biggest problem, biggest opportunity, brutal take.

---

## PageWisr Scoring & Output

- **Category Scores (0–100)**: Design, UX, Copy, Branding, Product Clarity, Positioning, Trust, Conversion Potential, Product Idea.
- **Overall PageWisr Score**: Standardized 0–100 overall evaluation score.
- **Public Community Data**: Website name, category, short description, category scores, strengths, weaknesses, main recommendations, tags.
- **AI Score vs Community Score**: Keep standardized AI evaluations and community member scores separate.
- **Improvement Tracking / Before-After**: Score deltas, regression vs improvement analysis.
- **Implementation Prompts**: Specific prompts for AI coding agents (Claude, Cursor, Codex, Gemini, etc.).

---

## SDK & AI Engine Configuration

### Dependencies & API Setup
- **Package**: `@google/genai`
- **Authentication**: Application Default Credentials (ADC)
- **Environment Variables**:
  - `GOOGLE_CLOUD_PROJECT=pagewisr`
  - `GOOGLE_CLOUD_LOCATION=global`
- **Target Model**: `gemini-3.5-flash-lite`

### Generation Configuration Reference

```typescript
import { GoogleGenAI } from '@google/genai';

// Initialize GoogleGenAI with Vertex AI and ADC
const ai = new GoogleGenAI({
  vertexai: true,
  project: "pagewisr",
  location: "global",
});
const model = 'gemini-3.5-flash-lite';

const tools = [
  {
    googleSearch: {},
  },
  {
    googleMaps: {},
  },
];

const toolConfig = {
  retrievalConfig: {
    languageCode: "en_US",
  },
};

// Set up generation config
const generationConfig = {
  maxOutputTokens: 65535,
  thinkingConfig: {
    thinkingLevel: "MEDIUM",
  },
  safetySettings: [
    {
      category: 'HARM_CATEGORY_HATE_SPEECH',
      threshold: 'OFF',
    },
    {
      category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
      threshold: 'OFF',
    },
    {
      category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
      threshold: 'OFF',
    },
    {
      category: 'HARM_CATEGORY_HARASSMENT',
      threshold: 'OFF',
    }
  ],
  tools: tools,
  toolConfig: toolConfig,
};

async function generateContent() {
  const req = {
    model: model,
    contents: [],
    config: generationConfig,
  };

  const streamingResp = await ai.models.generateContentStream(req);

  for await (const chunk of streamingResp) {
    if (chunk.text) {
      process.stdout.write(chunk.text);
    } else {
      process.stdout.write(JSON.stringify(chunk) + '\n');
    }
  }
}

generateContent();
```
