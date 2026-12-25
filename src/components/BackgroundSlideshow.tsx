import { useState, useEffect, useCallback, useRef } from 'react';

const SLIDES = [
  {
    url: '/images/sigiriya.jpg',
    title: 'Sigiriya Rock Fortress',
  },
  {
    url: '/images/kandy.jpg',
    title: 'Kandy — Temple of the Tooth',
  },
  {
    url: '/images/ella.jpg',
    title: 'Ella — Ravana Falls',
  },
  {
    url: '/images/galle.jpg',
    title: 'Galle Fort',
  },
  {
    url: '/images/hikkaduwa.jpg',
    title: 'Hikkaduwa Beach',
  },
  {
    url: '/images/nuwara-eliya.jpg',
    title: 'Nuwara Eliya Tea Country',
  },
];

interface BackgroundSlideshowProps {
  /** Duration each image stays visible (seconds) */
  interval?: number;
  /** Fade transition duration (seconds) */
  fadeDuration?: number;
  /** Whether to show a dark overlay for readability */
  overlay?: boolean;
  /** Parallax scroll factor: 0 = no movement, 0.3 = moves at 30% scroll speed */
  parallaxFactor?: number;
}

export default function BackgroundSlideshow({
  interval = 6,
  fadeDuration = 1.5,
  overlay = true,
  parallaxFactor = 0.3,
}: BackgroundSlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [nextIndex, setNextIndex] = useState(1);
  const [fading, setFading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [parallaxOffset, setParallaxOffset] = useState(0);

  // Preload images
  useEffect(() => {
    SLIDES.forEach((slide, i) => {
      if (i === 0) return;
      const img = new Image();
      img.src = slide.url;
    });
  }, []);

  // Parallax effect — shifts background image on scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const rect = container.getBoundingClientRect();
          const viewportHeight = window.innerHeight;
          // How much the element has scrolled past the viewport top
          const scrolledPast = -rect.top;
          // Only apply parallax while the section is at least partially in view,
          // capped so it doesn't run away when scrolled far past
          const clamped = Math.max(
            -viewportHeight * 0.5,
            Math.min(viewportHeight * 0.5, scrolledPast)
          );
          setParallaxOffset(clamped * parallaxFactor);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [parallaxFactor]);

  // Advance slideshow
  const advance = useCallback(() => {
    setFading(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
      setNextIndex((prev) => (prev + 1) % SLIDES.length);
      setFading(false);
    }, fadeDuration * 1000);
  }, [fadeDuration]);

  useEffect(() => {
    if (SLIDES.length <= 1) return;
    const timer = setInterval(advance, interval * 1000);
    return () => clearInterval(timer);
  }, [advance, interval]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      {/* Current image — parallax via background-position */}
      <div
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{
          backgroundImage: `url(${SLIDES[currentIndex].url})`,
          backgroundPosition: `center calc(50% + ${parallaxOffset}px)`,
          opacity: fading ? 0 : 1,
          transition: `opacity ${fadeDuration * 1000}ms ease-in-out`,
        }}
      />

      {/* Next image (fading in) — parallax via background-position */}
      <div
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{
          backgroundImage: `url(${SLIDES[nextIndex].url})`,
          backgroundPosition: `center calc(50% + ${parallaxOffset}px)`,
          opacity: fading ? 1 : 0,
          transition: `opacity ${fadeDuration * 1000}ms ease-in-out`,
        }}
      />

      {/* Dark overlay for text readability */}
      {overlay && (
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/60" />
      )}

      {/* Gradient edge fade for smooth transition at section boundaries */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/30 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

      {/* Subtle location label — bottom-right */}
      <div className="absolute bottom-6 right-6 z-20">
        <div className="bg-black/30 backdrop-blur-sm px-3 py-1.5 rounded-full">
          <span className="text-white/60 text-xs font-medium tracking-wide">
            {SLIDES[currentIndex].title}
          </span>
        </div>
      </div>

      {/* Slide indicators */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => {
              setCurrentIndex(i);
              setNextIndex((i + 1) % SLIDES.length);
            }}
            className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${
              i === currentIndex
                ? 'bg-white/80 w-4'
                : 'bg-white/30 hover:bg-white/50'
            }`}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
