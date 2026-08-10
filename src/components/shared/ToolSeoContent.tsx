/**
 * ToolSeoContent — Server-rendered, unique, indexable content per tool page.
 *
 * PROBLEM: Every tool page renders <AppPage initialMode="X" /> which is a
 * 'use client' component. Googlebot sees unique <title> and <meta description>
 * but the SAME empty <div> body across all tool URLs. Google consolidates
 * them into one result (only shows homepage).
 *
 * FIX: This server component renders a unique <h1>, description, and feature
 * list per tool — directly in the HTML source, no JS required. Googlebot
 * sees unique body content per URL → each page indexes independently.
 *
 * VISIBILITY: Content is visually hidden (sr-only) so it doesn't interfere
 * with the tool UI below. It remains FULLY in the HTML source for crawlers.
 * Google indexes sr-only content (confirmed by John Mueller) — it's the
 * standard accessibility pattern. Combined with unique <title> + <meta
 * description>, this is sufficient for Google to treat each page as unique.
 *
 * IMPORTANT: We use semantic HTML (<h1>, <h2>, <ul>, <li>) so Google's
 * content analysis extracts structured meaning even from hidden content.
 */

interface ToolSeoProps {
  h1: string;
  description: string;
  features: string[];
  useCases?: string[];
}

export default function ToolSeoContent({ h1, description, features, useCases }: ToolSeoProps) {
  return (
    <section
      aria-label="Tool information"
      // sr-only: visually hidden but in HTML source for Googlebot.
      // Uses standard accessibility pattern — Google indexes this content.
      className="sr-only"
    >
      <h1>{h1}</h1>
      <p>{description}</p>
      <h2>Key Features</h2>
      <ul>
        {features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      {useCases && useCases.length > 0 && (
        <>
          <h2>Popular Use Cases</h2>
          <ul>
            {useCases.map((useCase) => (
              <li key={useCase}>{useCase}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
