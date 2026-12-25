import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { FormSelect } from '@/components/forms/FormSelect';
import { Mountain, Loader2, Sparkles, Wand2, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { generatePassword, validateEmail } from '@/lib/utils';
import { toast } from 'react-hot-toast';
import { registerUser } from '@/services/firebaseAuth';

const districts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

export function AgencyRegister() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    agencyName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    registrationNo: '',
    address: '',
    district: '',
    logo: '' as string,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.agencyName || !form.email || !form.password || !form.phone || !form.registrationNo || !form.address || !form.district) {
      toast.error('Please fill in all required fields');
      return;
    }
    const emailCheck = validateEmail(form.email);
    if (!emailCheck.valid) {
      toast.error(emailCheck.error || 'Invalid email address');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await registerUser(
        form.email,
        form.password,
        form.agencyName,
        'agency',
        {
          agencyName: form.agencyName,
          phone: form.phone,
          registrationNo: form.registrationNo,
          address: form.address,
          district: form.district,
          logo: form.logo,
        }
      );

      if (result.success) {
        toast.success('Agency registration submitted!');
        await refreshUser();
        navigate('/agency/dashboard');
      } else {
        toast.error(result.message || 'Registration failed');
      }
    } catch {
      toast.error('Something went wrong during registration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-emerald-50 to-green-50" />
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1448375240586-882707db888b?w=1920&q=80')] bg-cover bg-center opacity-[0.08]" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-50/60 via-transparent to-slate-100/40" />
      <div className="absolute top-20 right-10 w-64 h-64 bg-emerald-200/20 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-80 h-80 bg-green-200/15 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg relative z-10"
      >
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 mb-4 hover:scale-105 transition-transform duration-300">
            <Mountain className="w-8 h-8 text-primary drop-shadow-sm" />
            <span className="font-heading font-bold text-2xl text-dark drop-shadow-sm">GUIDER-LANKA</span>
          </Link>
          <h1 className="font-heading text-2xl font-bold text-dark drop-shadow-sm">Register as Travel Agency</h1>
          <p className="text-slate-500 text-sm mt-1">Join our network of trusted travel agencies</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput label="Agency Name *" placeholder="Your agency name" value={form.agencyName} onChange={e => setForm({...form, agencyName: e.target.value})} />
            <FormInput label="Email *" placeholder="agency@email.com" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-dark">Password *</Label>
                <button type="button" onClick={() => {
                  const pwd = generatePassword();
                  setForm(prev => ({ ...prev, password: pwd, confirmPassword: pwd }));
                  toast.success('Strong password generated!');
                }} className="text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1 transition-colors">
                  <Wand2 className="w-3 h-3" /> Suggest Password
                </button>
              </div>
              <div className="relative mt-1.5">
                <Input type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="h-10 rounded-input border-border bg-white text-dark placeholder:text-slate-400 focus-visible:ring-primary focus-visible:ring-1 pr-10" />
                <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword(prev => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-dark transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium text-dark">Confirm Password *</Label>
              <div className="relative mt-1.5">
                <Input type={showConfirmPassword ? 'text' : 'password'} placeholder="Repeat password" value={form.confirmPassword} onChange={e => setForm({...form, confirmPassword: e.target.value})} className="h-10 rounded-input border-border bg-white text-dark placeholder:text-slate-400 focus-visible:ring-primary focus-visible:ring-1 pr-10" />
                <button type="button" aria-label="Toggle confirm password visibility" onClick={() => setShowConfirmPassword(prev => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-dark transition-colors">
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <FormInput label="Phone Number *" placeholder="+94 11 234 5678" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            <FormInput label="Business Registration No *" placeholder="TRV-20XX-XXX" value={form.registrationNo} onChange={e => setForm({...form, registrationNo: e.target.value})} />
            <FormInput label="Address *" placeholder="Full address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            <FormSelect
              label="District *"
              placeholder="Select district"
              options={districts.map(d => ({ value: d, label: d }))}
              value={form.district}
              onChange={val => setForm({...form, district: val})}
            />

            <div>
              <label className="text-sm font-medium text-dark">Agency Logo</label>
              <input
                type="file"
                id="agency-logo"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024) {
                    toast.error('File size must be under 2MB');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = ev => setForm(prev => ({ ...prev, logo: ev.target?.result as string }));
                  reader.readAsDataURL(file);
                }}
              />
              <label
                htmlFor="agency-logo"
                className="mt-2 block border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {form.logo ? (
                  <img src={form.logo} alt="Logo preview" className="w-20 h-20 rounded-xl object-cover mx-auto mb-2" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-2">
                    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                )}
                <p className="text-sm text-slate-500">{form.logo ? 'Click to change logo' : 'Click to upload logo (max 2MB)'}</p>
              </label>
            </div>

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-semibold h-10 shadow-lg hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1" /> Register as Agency</>}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-4">
          Already have an account? <Link to="/login/agency" className="text-amber-700 font-medium hover:text-amber-600 hover:underline">Agency Login</Link>
        </p>
      </motion.div>
    </div>
  );
}
