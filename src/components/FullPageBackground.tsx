import { motion, useScroll, useTransform } from 'framer-motion';

const HERO_IMAGE = '/images/sigiriya.jpg';

export default function FullPageBackground() {
  const { scrollYProgress } = useScroll();

  // Slow continuous zoom driven by scroll — scale from 1.0 to 1.15 over full page scroll
  const scale = useTransform(scrollYProgress, [0, 1], [1.0, 1.15]);
  // Subtle vertical pan as you scroll
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '-8%']);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Single static background image — scroll-driven zoom & pan */}
      <motion.div
        className="absolute inset-0 bg-cover bg-no-repeat will-change-transform"
        style={{
          backgroundImage: `url(${HERO_IMAGE})`,
          backgroundPosition: 'center center',
          scale,
          y: bgY,
        } as any}
      />

      {/* Multi-layer gradient overlay for depth and readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/50" />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/10" />

      {/* Subtle grain texture overlay for cinematic feel */}
      <div
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  );
}
