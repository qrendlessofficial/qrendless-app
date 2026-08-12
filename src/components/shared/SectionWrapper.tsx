'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { fadeUp } from '@/lib/animation-variants';

interface SectionWrapperProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  /** HTML element to render — defaults to 'section' */
  as?: 'section' | 'div';
  /** Tailwind max-width class for inner container — defaults to 'w-full' (fluid layout) */
  maxWidth?: string;
}

export function SectionWrapper({
  children,
  className = '',
  id,
  as = 'section',
  maxWidth = 'w-full',
}: SectionWrapperProps) {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  const MotionTag = as === 'div' ? motion.div : motion.section;

  return (
    <MotionTag
      id={id}
      initial="visible"
      whileInView="visible"
      viewport={vp}
      variants={fadeUp}
      className={`py-16 sm:py-20 lg:py-24 px-4 sm:px-6 ${className}`}
    >
      <div className={`mx-auto ${maxWidth}`}>{children}</div>
    </MotionTag>
  );
}

export default SectionWrapper;
