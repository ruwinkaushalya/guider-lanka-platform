import { CheckCircle, ShieldCheck, CalendarCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';

const solutions = [
  {
    icon: CheckCircle,
    title: 'Automated Fair Matching',
    desc: 'Algorithm ranks guides by lowest job count ensuring equal opportunity for all.',
  },
  {
    icon: ShieldCheck,
    title: 'Digital Profiles & Verification',
    desc: 'Admin approves all guides with verified licenses before they can receive jobs.',
  },
  {
    icon: CalendarCheck,
    title: 'Real-Time Availability',
    desc: 'Guides manage their own calendar preventing double booking and conflicts.',
  },
];

export function SolutionSection() {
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
          <h2 className="font-heading text-3xl lg:text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Our Smart Solution
          </h2>
          <div className="w-16 h-1 bg-success mx-auto rounded-full" />
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {solutions.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white/90 backdrop-blur-lg rounded-card p-6 shadow-soft border border-white/30 hover:shadow-glass transition-shadow"
            >
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mb-4">
                <s.icon className="w-6 h-6 text-success" />
              </div>
              <h3 className="font-heading font-semibold text-lg text-dark mb-2">{s.title}</h3>
              <p className="text-neutral text-sm leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
