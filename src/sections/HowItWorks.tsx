import { UserPlus, ShieldCheck, FileText, Search, HandshakeIcon, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';

const steps = [
  { icon: UserPlus, title: 'Register', desc: 'Guide or Agency fills out the registration form with required documents.' },
  { icon: ShieldCheck, title: 'Admin Reviews', desc: 'Admin verifies credentials and approves the account.' },
  { icon: FileText, title: 'Post Tour', desc: 'Agency specifies dates, location, languages, and specializations needed.' },
  { icon: Search, title: 'Smart Matching', desc: 'Algorithm finds available and qualified guides ranked by fairness.' },
  { icon: HandshakeIcon, title: 'Guide Accepts', desc: 'Guide receives notification and confirms the booking.' },
  { icon: CheckCircle, title: 'Tour Complete', desc: 'Agency marks tour complete and guide job count updates.' },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-28 bg-transparent relative">
      <div className="max-w-6xl mx-auto px-4 relative z-10">
        <ScrollReveal>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 bg-white/15 backdrop-blur-sm text-white text-xs font-semibold rounded-full mb-4 uppercase tracking-wider border border-white/20">Process</span>
          <h2 className="font-heading text-3xl lg:text-5xl font-bold text-white mb-4 drop-shadow-lg">How It Works</h2>
          <div className="w-20 h-1.5 bg-gradient-to-r from-primary to-accent mx-auto rounded-full" />
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6, transition: { duration: 0.2 } }}
              className="relative"
            >
              <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-6 shadow-card border border-white/30 hover:shadow-elevated transition-all duration-300 relative z-10 h-full">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark text-white rounded-xl flex items-center justify-center text-sm font-bold mb-5 shadow-glow-primary">
                  {i + 1}
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary/8 flex items-center justify-center mb-4 ring-1 ring-primary/10">
                  <step.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading font-semibold text-dark mb-2 text-lg">{step.title}</h3>
                <p className="text-neutral text-sm leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
