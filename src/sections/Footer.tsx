import { Link } from 'react-router-dom';
import { Mountain, Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

export function Footer() {
  return (
    <footer className="bg-dark text-white relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <div className="max-w-6xl mx-auto px-4 py-16 lg:py-20 relative z-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Link to="/" className="flex items-center gap-3 mb-5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform duration-200">
                <Mountain className="w-5 h-5 text-dark" />
              </div>
              <span className="font-heading font-bold text-xl tracking-tight group-hover:text-accent transition-colors duration-200">GUIDER-LANKA</span>
            </Link>
            <p className="text-white/60 text-sm leading-relaxed">
              Connecting Sri Lanka&apos;s Best Guides with Top Agencies through a fair, transparent allocation system.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-accent mb-5">
              Quick Links
            </h4>
            <ul className="space-y-3">
              <li><button onClick={() => document.getElementById("home")?.scrollIntoView({ behavior: "smooth" })} className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Home <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></button></li>
              <li><button onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })} className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">How It Works <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></button></li>
              <li><button onClick={() => document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" })} className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Destinations <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></button></li>
              <li><button onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })} className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">FAQ <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></button></li>
              <li><Link to="/login" className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Login <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></Link></li>
              <li><Link to="/admin/login" className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Admin Login <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></Link></li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-accent mb-5">
              For Guides
            </h4>
            <ul className="space-y-3">
              <li><Link to="/register/guide" className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Register as Guide <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></Link></li>
              <li><Link to="/login/guide" className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Guide Dashboard <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></Link></li>
              <li><Link to="/login/guide" className="text-white/60 text-sm hover:text-white transition-colors duration-200 flex items-center gap-1 group">Availability Calendar <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></Link></li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
          >
            <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-accent mb-5">
              Contact
            </h4>
            <ul className="space-y-4">
              <li className="flex items-center gap-3 text-white/60 text-sm group">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4 text-accent" />
                </div>
                <span className="group-hover:text-white transition-colors duration-200">ruwinkaushalya@gmail.com</span>
              </li>
              <li className="flex items-center gap-3 text-white/60 text-sm group">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4 text-accent" />
                </div>
                <span className="group-hover:text-white transition-colors duration-200">+94 76 7625 660</span>
              </li>
              <li className="flex items-start gap-3 text-white/60 text-sm group">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-accent" />
                </div>
                <span className="group-hover:text-white transition-colors duration-200">Matara, Sri Lanka</span>
              </li>
            </ul>
          </motion.div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-6 text-center">
          <p className="text-white/40 text-xs font-medium">
            &copy; 2026 GUIDER-LANKA. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
