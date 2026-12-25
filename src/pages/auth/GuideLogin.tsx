import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { Mountain, Loader2, Sparkles, MapPin } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { validateEmail } from '@/lib/utils';

export function GuideLogin() {
  const navigate = useNavigate();
  const { login, currentUser, isAdmin, isGuide, isAgency } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  useEffect(() => {
    if (currentUser) {
      if (isAdmin) {
        navigate('/admin/dashboard');
      } else if (isGuide) {
        navigate('/guide/dashboard');
      } else if (isAgency) {
        navigate('/agency/dashboard');
      }
    }
  }, [currentUser, isAdmin, isGuide, isAgency, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all required fields');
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
        toast.success('Login successful!');
      } else {
        toast.error(result.message || 'Login failed');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 50%, #f0fdf4 100%)' }}
    >
      {/* Decorative background blobs */}
      <div className="absolute top-0 left-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3 mb-6 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105">
              <Mountain className="w-6 h-6 text-white" />
            </div>
            <span className="font-heading font-bold text-3xl text-dark tracking-tight">GUIDER-LANKA</span>
          </Link>

          {/* Guide badge */}
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
            <MapPin className="w-4 h-4" />
            Guide Portal
          </div>

          <h1 className="font-heading text-3xl font-bold text-dark mb-2">Guide Login</h1>
          <p className="text-neutral text-sm">Sign in to your guide account</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl p-6 shadow-xl border border-primary/10">
          <form onSubmit={handleSubmit} className="space-y-5">
            <FormInput
              label="Email"
              type="text"
              placeholder="Enter your guide email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
            <FormInput
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary-dark text-white h-12 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              disabled={loading}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-2" />Sign In as Guide</>}
            </Button>
          </form>



          {/* Register link — Guide only */}
          <div className="mt-6 pt-5 border-t border-primary/10 text-center">
            <p className="text-sm text-neutral mb-3 font-medium">Don&apos;t have a guide account?</p>
            <Link to="/register/guide">
              <Button
                variant="outline"
                className="w-full border-primary/30 text-primary hover:bg-primary/5 hover:border-primary/50 h-10 text-sm rounded-xl shadow-sm transition-all duration-200"
              >
                Register as Guide
              </Button>
            </Link>
          </div>
        </div>

        {/* Switch to Agency login */}
        <p className="text-center text-sm text-neutral mt-5">
          Are you an agency?{' '}
          <Link to="/login/agency" className="text-accent-dark font-semibold hover:underline">
            Agency Login →
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
