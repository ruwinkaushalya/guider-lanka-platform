import { useRef, useCallback, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface MouseTiltProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees */
  maxTilt?: number;
  /** Spring stiffness for smooth animation */
  stiffness?: number;
  /** Spring damping for smooth animation */
  damping?: number;
  /** Scale boost on hover */
  hoverScale?: number;
  /** Whether the effect is enabled */
  enabled?: boolean;
  /** Perspective for 3D space */
  perspective?: number;
}

/**
 * Wraps a child element with mouse-tracking 3D tilt effect.
 * Tracks cursor position relative to element center and applies
 * rotateX/rotateY transforms with spring physics for smooth feel.
 * Glare highlight is updated via ref to avoid React re-renders.
 */
export function MouseTilt({
  children,
  className = '',
  maxTilt = 12,
  stiffness = 150,
  damping = 15,
  hoverScale = 1.02,
  enabled = true,
  perspective = 1000,
}: MouseTiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  // Raw motion values for rotation
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const scaleRaw = useMotionValue(1);

  // Spring-smoothed values for buttery animation
  const rotateX = useSpring(rotateXRaw, { stiffness, damping, mass: 0.5 });
  const rotateY = useSpring(rotateYRaw, { stiffness, damping, mass: 0.5 });
  const scale = useSpring(scaleRaw, { stiffness: 200, damping: 20, mass: 0.3 });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!enabled || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const mouseX = e.clientX - centerX;
      const mouseY = e.clientY - centerY;

      // Normalize to -1..1 based on element dimensions
      const normalizedX = mouseX / (rect.width / 2);
      const normalizedY = mouseY / (rect.height / 2);

      // Apply rotation (inverted Y so it feels natural)
      rotateXRaw.set(normalizedY * -maxTilt);
      rotateYRaw.set(normalizedX * maxTilt);

      // Update glare position directly via ref — zero re-renders
      if (glareRef.current) {
        const glarePosX = ((e.clientX - rect.left) / rect.width) * 100;
        const glarePosY = ((e.clientY - rect.top) / rect.height) * 100;
        glareRef.current.style.background =
          `radial-gradient(circle at ${glarePosX}% ${glarePosY}%, rgba(255,255,255,0.2) 0%, transparent 60%)`;
      }
    },
    [enabled, maxTilt, rotateXRaw, rotateYRaw]
  );

  const handleMouseEnter = useCallback(() => {
    scaleRaw.set(hoverScale);
    if (glareRef.current) glareRef.current.style.opacity = '1';
  }, [hoverScale, scaleRaw]);

  const handleMouseLeave = useCallback(() => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    scaleRaw.set(1);
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
      glareRef.current.style.background = 'transparent';
    }
  }, [rotateXRaw, rotateYRaw, scaleRaw]);

  return (
    <div style={{ perspective: `${perspective}px` }}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
        className={`overflow-hidden rounded-card ${className}`}
      >
        {children}

        {/* Glare highlight overlay — updated via ref, no React re-renders */}
        <div
          ref={glareRef}
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-10"
          style={{
            opacity: 0,
            transition: 'opacity 0.3s ease',
          }}
        />
      </motion.div>
    </div>
  );
}
