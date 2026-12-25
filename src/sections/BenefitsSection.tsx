import { motion } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';
import { Check, Users, Building2 } from 'lucide-react';
import { MouseTilt } from '@/components/MouseTilt';

const guideBenefits = [
  'Fair job opportunities through unbiased algorithm',
  'Digital profile visible to all registered agencies',
  'Availability calendar to manage bookings',
  'Instant notifications for new job offers',
  'Growing reputation through job history',
];

const agencyBenefits = [
  'Find verified guides in minutes not hours',
  'Filter by language, specialization, and district',
  'Transparent guide profiles and credentials',
  'Reduced manual work and phone calls',
  'Track all past and current tour allocations',
];

export function BenefitsSection() {
  return (
    <section className="py-16 lg:py-24 bg-transparent">
      <div className="max-w-6xl mx-auto px-4">
        <ScrollReveal>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-heading text-3xl lg:text-4xl font-bold text-white mb-4 drop-shadow-lg">Why Choose GUIDER-LANKA</h2>
          <div className="w-16 h-1 bg-primary mx-auto rounded-full" />
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          <MouseTilt maxTilt={8} hoverScale={1.02} perspective={1200}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-primary/90 backdrop-blur-lg p-6 lg:p-8 text-white shadow-elevated rounded-2xl border border-white/10"
            >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-heading text-xl font-bold">For Tour Guides</h3>
            </div>
            <ul className="space-y-3">
              {guideBenefits.map(b => (
                <li key={b} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-white/90 text-sm">{b}</span>
                </li>
              ))}
            </ul>
            </motion.div>
          </MouseTilt>

          <MouseTilt maxTilt={8} hoverScale={1.02} perspective={1200}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-accent/90 backdrop-blur-lg p-6 lg:p-8 text-dark shadow-elevated rounded-2xl border border-white/10"
            >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-dark/10 rounded-lg flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <h3 className="font-heading text-xl font-bold">For Travel Agencies</h3>
            </div>
            <ul className="space-y-3">
              {agencyBenefits.map(b => (
                <li key={b} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <span className="text-dark/80 text-sm">{b}</span>
                </li>
              ))}
            </ul>
            </motion.div>
          </MouseTilt>
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
