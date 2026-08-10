/**
 * ToolSeoContent — Server-rendered, unique, VISIBLE indexable content per tool.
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
 * VISIBILITY: Fully visible and styled. Sits above the client-side AppPage
 * tool UI. Matches the pattern used by ilovepdf/smallpdf where each tool
 * page has a clear heading + description before the interactive tool.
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
      className="w-full max-w-4xl mx-auto px-4 pt-6 pb-2 md:pt-8 md:pb-4"
    >
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
        {h1}
      </h1>
      <p className="mt-2 text-sm md:text-base text-muted-foreground leading-relaxed max-w-3xl">
        {description}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {features.map((feature) => (
          <span
            key={feature}
            className="inline-flex items-center gap-1 text-xs md:text-sm text-muted-foreground"
          >
            <svg
              className="h-3 w-3 shrink-0 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            {feature}
          </span>
        ))}
      </div>
      {useCases && useCases.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {useCases.map((useCase) => (
            <span
              key={useCase}
              className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
            >
              {useCase}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
