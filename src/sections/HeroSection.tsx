import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronDown, Shield, MapPin, Star } from 'lucide-react';
import { motion } from 'framer-motion';

export function HeroSection() {
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Color tint overlay to match brand — background is now full-page */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/30 via-primary/10 to-primary/30 pointer-events-none" />

      {/* Light leak effect - top right */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-accent/10 rounded-full blur-3xl z-10 pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-accent/5 rounded-full blur-3xl z-10 pointer-events-none" />

      <div className="relative z-30 max-w-4xl mx-auto px-4 text-center pt-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-white/80 text-xs font-medium tracking-wide uppercase">
              Smart Tour Guide Platform
            </span>
          </motion.div>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            Discover Sri Lanka with
            <br />
            <span className="bg-gradient-to-r from-accent via-accent-light to-accent bg-clip-text text-transparent">
              Expert Local Guides
            </span>
          </h1>
          <p className="text-white/80 text-base sm:text-lg max-w-2xl mx-auto mb-8 font-body leading-relaxed">
            GUIDER-LANKA connects registered travel agencies with qualified tour guides through a fair, transparent, and smart allocation system.
          </p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link to="/login">
              <Button className="bg-accent hover:bg-accent-dark text-dark rounded-full px-8 py-6 text-base font-medium shadow-lg shadow-accent/25 hover:shadow-xl hover:shadow-accent/30 transition-all duration-300">
                Get Started
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="glass" className="text-white border-white/30 rounded-full px-8 py-6 text-base backdrop-blur-md hover:bg-white/20">
                Learn More
              </Button>
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-lg px-4 py-3 flex items-center gap-2 hover:bg-white/15 transition-all duration-300">
              <Shield className="w-5 h-5 text-accent" />
              <span className="text-white text-sm font-medium">500+ Certified Guides</span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-lg px-4 py-3 flex items-center gap-2 hover:bg-white/15 transition-all duration-300">
              <MapPin className="w-5 h-5 text-accent" />
              <span className="text-white text-sm font-medium">50+ Destinations</span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-lg px-4 py-3 flex items-center gap-2 hover:bg-white/15 transition-all duration-300">
              <Star className="w-5 h-5 text-accent" />
              <span className="text-white text-sm font-medium">4.9 Traveler Rating</span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30"
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
      >
        <div className="flex flex-col items-center gap-2">
          <span className="text-white/40 text-xs font-medium tracking-widest uppercase">Scroll</span>
          <ChevronDown className="w-5 h-5 text-white/50" />
        </div>
      </motion.div>
    </section>
  );
}
