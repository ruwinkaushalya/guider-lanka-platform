import { motion } from 'framer-motion';
import { XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function RejectedPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-danger/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md text-center relative z-10"
      >
        <motion.div
          className="w-20 h-20 bg-danger/10 rounded-2xl flex items-center justify-center mx-auto mb-6"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <XCircle className="w-10 h-10 text-danger" />
        </motion.div>
        <h1 className="font-heading text-3xl font-bold text-slate-900 mb-4">Registration Rejected</h1>
        <p className="text-slate-500 mb-8">
          Unfortunately, your registration has been rejected. Please contact support for more information.
        </p>
        <Link to="/">
          <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-white shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5">
            Back to Home
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}
