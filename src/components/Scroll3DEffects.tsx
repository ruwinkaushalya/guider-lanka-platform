import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface Scroll3DSectionProps {
  children: ReactNode;
  className?: string;
  /** How much the section rotates in X (degrees) */
  rotateXAmount?: number;
  /** Depth translation in px */
  zAmount?: number;
  /** Whether to enable the 3D effect */
  enabled?: boolean;
}

/**
 * Wraps a section with scroll-driven 3D perspective effects.
 * Perspective is applied to an outer wrapper div so the inner
 * motion.div can rotate/translate correctly in 3D space.
 */
export function Scroll3DSection({
  children,
  className = '',
  rotateXAmount = 2,
  zAmount = 40,
  enabled = true,
}: Scroll3DSectionProps) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  // 3D perspective rotation based on scroll position
  const rotateX = useTransform(
    scrollYProgress,
    [0, 0.3, 0.7, 1],
    enabled ? [rotateXAmount, 0, 0, -rotateXAmount] : [0, 0, 0, 0]
  );

  // Depth translation — sections rise up from behind
  const z = useTransform(
    scrollYProgress,
    [0, 0.35, 0.65, 1],
    enabled ? [-zAmount, 0, 0, -zAmount * 0.5] : [0, 0, 0, 0]
  );

  // Opacity fade-in
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.15, 0.85, 1],
    [0.4, 1, 1, 0.6]
  );

  // Subtle scale on entry
  const scale = useTransform(
    scrollYProgress,
    [0, 0.25, 0.75, 1],
    enabled ? [0.97, 1, 1, 0.98] : [1, 1, 1, 1]
  );

  return (
    // Outer wrapper holds perspective (must NOT be transformed)
    <div
      style={{ perspective: '1200px' }}
      className={className}
    >
      {/* Inner motion.div receives the actual transforms */}
      <motion.div
        ref={ref}
        style={{
          transformStyle: 'preserve-3d',
          rotateX,
          z,
          opacity,
          scale,
          willChange: 'transform, opacity',
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ScrollParallaxProps {
  children: ReactNode;
  className?: string;
  speed?: number;
}

export function ScrollParallax({
  children,
  className = '',
  speed = 30,
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [speed, -speed]);

  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

interface ScrollTiltCardProps {
  children: ReactNode;
  className?: string;
}

export function ScrollTiltCard({
  children,
  className = '',
}: ScrollTiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [6, 0, -6]);
  const rotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-2, 0, 2]);
  const z = useTransform(scrollYProgress, [0, 0.5, 1], [-20, 10, -20]);
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.2, 0.8, 1],
    [0.5, 1, 1, 0.7]
  );

  return (
    // Outer wrapper holds perspective
    <div style={{ perspective: '800px' }}>
      <motion.div
        ref={ref}
        style={{
          transformStyle: 'preserve-3d',
          rotateX,
          rotateY,
          z,
          opacity,
          willChange: 'transform, opacity',
        }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}
