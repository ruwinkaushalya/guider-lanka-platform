import { Users, Building2, Route, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';

const stats = [
  { icon: Users, value: '500+', label: 'Registered Guides' },
  { icon: Building2, value: '120+', label: 'Travel Agencies' },
  { icon: Route, value: '2,400+', label: 'Completed Tours' },
  { icon: Globe, value: '25', label: 'Districts Covered' },
];

export function StatsSection() {
  return (
    <section className="bg-primary/30 backdrop-blur-md py-14 lg:py-20 relative overflow-hidden">



      <div className="max-w-6xl mx-auto px-4 relative z-10">
        <ScrollReveal delay={0.1}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="text-center p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <stat.icon className="w-6 h-6 text-accent" />
              </div>
              <p className="text-3xl lg:text-4xl font-bold font-heading text-white mb-2">{stat.value}</p>
              <p className="text-white/70 text-sm font-body font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
