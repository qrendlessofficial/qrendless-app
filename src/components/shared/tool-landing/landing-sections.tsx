'use client';

/**
 * Tool Landing Framework — Section Components
 * ─────────────────────────────────────────────────────────────────────────────
 * Data-driven clones of the MASTER landing template (barcode-enhancer).
 * Every class string is copied 1:1 from the master so the theme is
 * pixel-identical across all tools.
 *
 * ZERO-HARM: these components render landing content ONLY. They never touch
 * SEO metadata, URLs, tool engines, or features.
 */

import Image from 'next/image';
import { motion } from 'framer-motion';
import { CheckCircle2, ArrowRight, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import type {
  LandingSectionHeader,
  LandingDemo,
  LandingStep,
  LandingFeature,
  LandingFormat,
  LandingType,
  LandingControl,
  LandingCompare,
  LandingSecurityPoint,
  LandingUseCase,
  LandingProblem,
  LandingFaq,
  LandingFreeForever,
  LandingFinalCta,
} from './types';

// ─── Shared header (identical to master's SectionHeader) ─────────────────────

export function LandingSectionHeading({
  header,
}: {
  header: LandingSectionHeader;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${
          header.badgeColor ??
          'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground'
        }`}
      >
        {header.badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {header.title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {header.description}
      </p>
    </div>
  );
}

// ─── SEO hero (directly below the tool) ──────────────────────────────────────

export function LandingHeroBlock({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-foreground mb-3">
          {title}
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
          {description}
        </p>
      </div>
    </section>
  );
}

// ─── Section 3: Demo image hero ──────────────────────────────────────────────

export function LandingDemoHero({ demo, idSuffix }: { demo: LandingDemo; idSuffix: string }) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const descriptionId = `demo-description-${idSuffix}`;
  const sectionId = `demo-preview-${idSuffix}`;

  return (
    <SectionWrapper
      className="bg-muted/30"
      id={sectionId}
      aria-label={demo.title}
    >
      <div
        className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12"
        itemScope
        itemType="https://schema.org/ImageObject"
      >
        <motion.figure
          variants={fadeUp}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="w-full lg:w-1/2 shrink-0 m-0"
        >
          <div className="relative aspect-[3/4] w-full max-w-md mx-auto rounded-2xl overflow-hidden shadow-2xl border border-border/20 bg-background">
            <Image
              src={demo.imageSrc}
              alt={demo.imageAlt}
              title={demo.title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              itemProp="contentUrl"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-muted/30 to-transparent"
              aria-hidden="true"
            />
          </div>
          <figcaption className="sr-only">{demo.imageAlt}</figcaption>
        </motion.figure>

        <motion.div
          variants={fadeUp}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="w-full lg:w-1/2 space-y-6"
          aria-describedby={descriptionId}
        >
          <Badge
            variant="outline"
            className="px-3 py-1 text-xs font-medium border-0 bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
          >
            {demo.badge}
          </Badge>
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground"
            itemProp="name"
          >
            {demo.title}
          </h2>
          <p
            id={descriptionId}
            className="text-muted-foreground text-sm sm:text-base leading-relaxed"
            itemProp="description"
          >
            {demo.description}
          </p>
          <ul className="space-y-3" role="list">
            {demo.features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm text-foreground"
              >
                <CheckCircle2
                  className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{feature}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <meta itemProp="url" content={`https://qrendless.pro${demo.imageSrc}`} />
        <meta itemProp="width" content={demo.imageWidth ?? '864'} />
        <meta itemProp="height" content={demo.imageHeight ?? '1152'} />
        <meta itemProp="encodingFormat" content={demo.encodingFormat ?? 'image/png'} />
        <meta itemProp="representativeOfPage" content="true" />
      </div>
    </SectionWrapper>
  );
}

// ─── Section 4: How it works ─────────────────────────────────────────────────

export function LandingHowItWorks({
  header,
  steps,
}: {
  header: LandingSectionHeader;
  steps: LandingStep[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <LandingSectionHeading header={header} />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to dark:from-primary-gradient-from dark:to-primary-gradient-to" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                  {step.details && step.details.length > 0 && (
                    <ul className="space-y-1.5 w-full">
                      {step.details.map((detail) => (
                        <li
                          key={detail}
                          className="flex items-center gap-2 text-sm text-muted-foreground"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-foreground shrink-0" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Feature spotlights ───────────────────────────────────────────

export function LandingFeatureSpotlights({
  header,
  features,
  sectionId = 'features',
}: {
  header: LandingSectionHeader;
  features: LandingFeature[];
  sectionId?: string;
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-muted/30" id={sectionId}>
      <LandingSectionHeading header={header} />
      <div className="space-y-8">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <motion.div
              key={feature.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
            >
              <Card className="overflow-hidden border-0 shadow-lg bg-card">
                <CardContent className="p-0">
                  <div className={`grid grid-cols-1 ${feature.details && feature.details.length > 0 ? 'lg:grid-cols-5' : ''} gap-0`}>
                    <div
                      className={`${feature.details && feature.details.length > 0 ? 'lg:col-span-2' : ''} bg-gradient-to-br ${
                        feature.lightBg ?? 'from-primary/10'
                      } dark:bg-gradient-to-br ${
                        feature.darkBg ?? 'from-primary/20'
                      } p-8 lg:p-10 flex flex-col justify-center`}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${
                            feature.color ?? 'bg-primary'
                          } text-white shadow-lg`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(feature.badges ?? []).map((badge) => (
                            <Badge
                              key={badge}
                              variant="outline"
                              className="text-[10px] px-2 py-0.5 border-border/50 bg-background/50"
                            >
                              {badge}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-3">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                    {feature.details && feature.details.length > 0 && (
                      <div className="lg:col-span-3 p-8 lg:p-10">
                        <ul className="space-y-3">
                          {feature.details.map((detail) => (
                            <li key={detail} className="flex items-start gap-3">
                              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="text-sm text-foreground leading-relaxed">{detail}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 6: Download formats ─────────────────────────────────────────────

export function LandingFormatGrid({
  header,
  formats,
}: {
  header: LandingSectionHeader;
  formats: LandingFormat[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-background" id="download-formats">
      <LandingSectionHeading header={header} />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
      >
        {formats.map((format) => {
          const Icon = format.icon;
          return (
            <motion.div key={format.name} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card">
                <CardContent className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        format.color ??
                        'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{format.name}</h3>
                      <p className="text-[10px] text-muted-foreground">{format.label}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {format.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 7: Type / mode cards ────────────────────────────────────────────

export function LandingTypeCards({
  header,
  types,
  sectionId = 'types',
}: {
  header: LandingSectionHeader;
  types: LandingType[];
  sectionId?: string;
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-muted/30" id={sectionId}>
      <LandingSectionHeading header={header} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div
              key={type.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
            >
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${
                        type.color ?? 'bg-primary'
                      } text-white shadow-md`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-foreground">{type.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border/30">
                    <ArrowRight className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                        When to use
                      </span>
                      <p className="text-xs text-foreground leading-relaxed mt-0.5">{type.when}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 8: Live controls ────────────────────────────────────────────────

export function LandingControlGrid({
  header,
  controls,
  sectionId = 'live-controls',
}: {
  header: LandingSectionHeader;
  controls: LandingControl[];
  sectionId?: string;
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-background" id={sectionId}>
      <LandingSectionHeading header={header} />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {controls.map((control) => {
          const Icon = control.icon;
          return (
            <motion.div key={control.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card text-center">
                <CardContent className="p-6 flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{control.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {control.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 9: Compare mode ─────────────────────────────────────────────────

export function LandingComparePanel({
  compare,
  sectionId = 'compare-mode',
}: {
  compare: LandingCompare;
  sectionId?: string;
}) {
  return (
    <SectionWrapper className="bg-muted/30" id={sectionId}>
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <Badge
              variant="outline"
              className="px-3 py-1 text-xs font-medium border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
            >
              {compare.badge}
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {compare.title}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {compare.description}
            </p>
            <ul className="space-y-2 pt-2">
              {compare.bullets.map((bullet) => (
                <li key={bullet} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  {bullet}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center justify-center">
            <Card className="w-full max-w-sm border-0 shadow-xl bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
              <CardContent className="p-6 flex flex-col items-center gap-4">
                <div className="flex items-center gap-4 w-full">
                  <div className="flex-1 bg-white/10 rounded-lg p-3 text-center">
                    <p className="text-[10px] sm:text-xs font-medium text-white/80 mb-2">
                      {compare.beforeLabel ?? 'BEFORE'}
                    </p>
                    <div className="w-16 h-16 mx-auto rounded bg-white/20" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-white/70 shrink-0" />
                  <div className="flex-1 bg-white/10 rounded-lg p-3 text-center">
                    <p className="text-[10px] sm:text-xs font-medium text-white/80 mb-2">
                      {compare.afterLabel ?? 'AFTER'}
                    </p>
                    <div className="w-16 h-16 mx-auto rounded bg-white/40" />
                  </div>
                </div>
                <p className="text-[11px] text-white/70 text-center">
                  {compare.beforeLabel ?? 'BEFORE'} vs {compare.afterLabel ?? 'AFTER'} — side by side
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 10: Security ────────────────────────────────────────────────────

export function LandingSecurityGrid({
  header,
  points,
}: {
  header: LandingSectionHeader;
  points: LandingSecurityPoint[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-background" id="security">
      <LandingSectionHeading header={header} />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {points.map((point) => {
          const Icon = point.icon;
          return (
            <motion.div key={point.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm bg-card">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-1">{point.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {point.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: Use cases (gradient) ────────────────────────────────────────

export function LandingUseCases({
  header,
  cases,
}: {
  header: LandingSectionHeader;
  cases: LandingUseCase[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <section
      id="use-cases"
      className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white"
    >
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-primary/10 text-emerald-300">
            {header.badge}
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            {header.title}
          </h2>
          <p className="text-emerald-300/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            {header.description}
          </p>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {cases.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <motion.div key={useCase.title} variants={staggerChild}>
                <Card className="h-full border border-primary/30 shadow-lg bg-primary/10 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-6 w-6 text-emerald-300" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-emerald-300/70 leading-relaxed">{useCase.description}</p>
                    {useCase.tags && useCase.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {useCase.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="text-xs font-medium bg-primary/10 text-emerald-300 hover:bg-primary/60"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Section 12: Problems solved ─────────────────────────────────────────────

export function LandingProblemsSolved({
  header,
  problems,
}: {
  header: LandingSectionHeader;
  problems: LandingProblem[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <LandingSectionHeading header={header} />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="space-y-6"
      >
        {problems.map((item, idx) => (
          <motion.div key={idx} variants={staggerChild}>
            <Card className="border-0 shadow-md bg-card">
              <CardContent className="p-6 flex flex-col sm:flex-row gap-4 sm:gap-6">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                    <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Problem</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.problem}</p>
                </div>
                <div className="hidden sm:flex flex-col items-center justify-center">
                  <ArrowRight className="h-5 w-5 text-primary dark:text-foreground" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <h4 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Solution</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.solution}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 13: Free forever ────────────────────────────────────────────────

export function LandingFreeForeverSection({ data }: { data: LandingFreeForever }) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <LandingSectionHeading
        header={{
          badge: data.badge,
          title: data.title,
          description: data.description,
        }}
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {data.items.map((item) => (
          <motion.div key={item} variants={staggerChild}>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/10 dark:bg-primary/15 border border-primary/20 dark:border-primary/30">
              <CheckCircle2 className="h-5 w-5 text-primary dark:text-foreground shrink-0" />
              <span className="text-sm font-medium text-foreground">{item}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp2}
        variants={fadeUp}
        className="mt-10"
      >
        <Card className="border-0 shadow-lg bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to text-white">
          <CardContent className="p-8 text-center space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold">{data.guaranteeTitle}</h3>
            <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              {data.guaranteeText}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {data.guaranteeBadges.map((badge) => (
                <Badge key={badge} className="bg-white/20 text-white border-0 text-xs">
                  {badge}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 14: FAQ ─────────────────────────────────────────────────────────

export function LandingFaqSection({
  header,
  faqs,
}: {
  header: LandingSectionHeader;
  faqs: LandingFaq[];
}) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <LandingSectionHeading header={header} />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 16: Final CTA (gradient) ────────────────────────────────────────

export function LandingFinalCta({ cta }: { cta: LandingFinalCta }) {
  return (
    <section
      id="cta"
      className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white"
    >
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            {cta.badge}
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            {cta.title}
          </h2>
          <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            {cta.description}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {cta.badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.text}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm"
              >
                <Icon className="h-4 w-4 text-emerald-300" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-emerald-300/60 text-xs">{cta.tagline}</p>
      </div>
    </section>
  );
}
