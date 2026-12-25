import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { Shield, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { validateEmail } from '@/lib/utils';

export function AdminLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    const emailCheck = validateEmail(form.email);
    if (!emailCheck.valid) {
      toast.error(emailCheck.error || 'Invalid email address');
      return;
    }
    setLoading(true);
    try {
      const result = await login(form.email, form.password);
      if (result.success) {
        toast.success('Welcome, Administrator!');
        navigate('/admin/dashboard');
      } else {
        toast.error(result.message || 'Invalid admin credentials');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <motion.div
            className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4"
            whileHover={{ scale: 1.05, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <Shield className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Administrator Login</h1>
          <p className="text-slate-500 text-sm mt-1">Secure admin portal access</p>
        </div>

        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-elevated">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              label="Email"
              type="text"
              placeholder="Enter your admin email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
            <FormInput
              label="Password"
              type="password"
              placeholder="Enter admin password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary-dark text-white font-semibold h-10 shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5"
              disabled={loading}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1" /> Access Admin Panel</>}
            </Button>
          </form>


        </div>

        <div className="mt-6 text-center">
          <Link to="/login" className="text-slate-400 text-sm hover:text-slate-700 transition-colors">
            Back to regular login
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
