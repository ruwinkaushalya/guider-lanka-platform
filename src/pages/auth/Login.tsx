import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Mountain, MapPin, Building2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export function Login() {
  const { currentUser, isAdmin, isGuide, isAgency } = useAuth();
  const navigate = useNavigate();

  if (currentUser) {
    if (isAdmin) navigate('/admin/dashboard');
    else if (isGuide) navigate('/guide/dashboard');
    else if (isAgency) navigate('/agency/dashboard');
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-72 h-72 bg-accent/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-3 mb-6 group">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary transition-transform duration-300 group-hover:scale-105">
              <Mountain className="w-7 h-7 text-white" />
            </div>
            <span className="font-heading font-bold text-3xl text-dark tracking-tight">GUIDER-LANKA</span>
          </Link>
          <h1 className="font-heading text-3xl font-bold text-dark mb-2">Welcome</h1>
          <p className="text-neutral text-sm">Choose your login portal</p>
        </div>

        <div className="space-y-4">
          <Link to="/login/guide" className="block">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="group relative overflow-hidden rounded-2xl p-6 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 50%, #f0fdf4 100%)' }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="relative z-10 flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg flex-shrink-0">
                  <MapPin className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-heading font-bold text-xl text-dark mb-0.5">Guide Portal</h2>
                  <p className="text-sm text-neutral">Sign in to manage tours, view offers, and track your jobs</p>
                </div>
                <ArrowRight className="w-5 h-5 text-primary flex-shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </motion.div>
          </Link>

          <Link to="/login/agency" className="block">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="group relative overflow-hidden rounded-2xl p-6 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #fffbeb 100%)' }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/15 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="relative z-10 flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-lg flex-shrink-0">
                  <Building2 className="w-7 h-7 text-dark" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-heading font-bold text-xl text-dark mb-0.5">Agency Portal</h2>
                  <p className="text-sm text-neutral">Sign in to post tours, find guides, and manage bookings</p>
                </div>
                <ArrowRight className="w-5 h-5 text-accent-dark flex-shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </motion.div>
          </Link>
        </div>

        <div className="mt-8 text-center">
          <Link to="/admin/login" className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
            Administrator Login
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
