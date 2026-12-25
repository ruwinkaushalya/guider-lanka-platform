import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { FormSelect } from '@/components/forms/FormSelect';
import { Mountain, ChevronRight, ChevronLeft, Loader2, Sparkles, Wand2, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'react-hot-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn, generatePassword, validateEmail } from '@/lib/utils';
import { registerUser } from '@/services/firebaseAuth';

const languages = ['English', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Sinhala', 'Tamil'];
const specializations = ['Cultural', 'Wildlife', 'Adventure', 'Beach', 'Religious', 'Historical'];
const districts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

export function GuideRegister() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    NIC: '',
    licenseNo: '',
    languages: [] as string[],
    specializations: [] as string[],
    district: '',
    bio: '',
    profilePhoto: '' as string,
  });

  const toggleLanguage = (lang: string) => {
    setForm(prev => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang],
    }));
  };

  const toggleSpecialization = (spec: string) => {
    setForm(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  const validateStep = () => {
    if (step === 1) {
      if (!form.name || !form.email || !form.password || !form.phone || !form.NIC) {
        toast.error('Please fill in all required fields');
        return false;
      }
      const emailCheck = validateEmail(form.email);
      if (!emailCheck.valid) {
        toast.error(emailCheck.error || 'Invalid email address');
        return false;
      }
      if (form.password !== form.confirmPassword) {
        toast.error('Passwords do not match');
        return false;
      }
      if (form.password.length < 8) {
        toast.error('Password must be at least 8 characters');
        return false;
      }
    }
    if (step === 2) {
      if (!form.licenseNo) {
        toast.error('Please enter your license number');
        return false;
      }
      if (form.languages.length === 0) {
        toast.error('Please select at least one language');
        return false;
      }
      if (form.specializations.length === 0) {
        toast.error('Please select at least one specialization');
        return false;
      }
      if (!form.district) {
        toast.error('Please select a district');
        return false;
      }
    }
    if (step === 3) {
      if (!form.bio || form.bio.length < 50) {
        toast.error('Bio must be at least 50 characters');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);

    try {
      const result = await registerUser(
        form.email,
        form.password,
        form.name,
        'guide',
        {
          phone: form.phone,
          NIC: form.NIC,
          licenseNo: form.licenseNo,
          languages: form.languages,
          specializations: form.specializations,
          district: form.district,
          bio: form.bio,
          profilePhoto: form.profilePhoto,
        }
      );

      if (result.success) {
        toast.success('Registration submitted successfully!');
        await refreshUser();
        navigate('/guide/dashboard');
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
      <div className="absolute inset-1 bg-[url('https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920&q=80')] bg-cover bg-center opacity-[0.08]" />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-50/60 via-transparent to-slate-100/40" />
      <div className="absolute top-20 left-10 w-64 h-64 bg-emerald-200/20 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-10 w-80 h-80 bg-green-200/15 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 1, y: 20 }}
        animate={{ opacity: 2, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg relative z-10"
      >
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 mb-4 hover:scale-105 transition-transform duration-300">
            <Mountain className="w-8 h-8 text-primary drop-shadow-sm" />
            <span className="font-heading font-bold text-2xl text-dark drop-shadow-sm">GUIDER-LANKA</span>
          </Link>
          <h1 className="font-heading text-2xl font-bold text-dark drop-shadow-sm">Register as Tour Guide</h1>
          <p className="text-slate-500 text-sm mt-1">Step {step} of 3</p>
        </div>

        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <motion.div key={s} className={cn(
              'flex-1 h-2 rounded-full transition-colors',
              s <= step ? 'bg-primary' : 'bg-slate-200'
            )} initial={{ scaleX: 1 }} animate={{ scaleX: 1 }} transition={{ duration: 0.4, delay: s * 0.1 }} />
          ))}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-heading font-semibold text-lg text-dark">Personal Information</h2>
              <FormInput label="Full Name *" placeholder="Your full name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              <FormInput label="Email *" placeholder="your@email.com" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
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
              <FormInput label="Phone Number *" placeholder="+94 77 123 4567" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              <FormInput label="NIC Number *" placeholder="National ID number" value={form.NIC} onChange={e => setForm({...form, NIC: e.target.value})} />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-heading font-semibold text-lg text-dark">Professional Details</h2>
              <FormInput label="Tour Guide License No *" placeholder="TG-20XX-XXX" value={form.licenseNo} onChange={e => setForm({...form, licenseNo: e.target.value})} />

              <div>
                <Label className="text-sm font-medium text-dark">Languages Spoken *</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {languages.map(lang => (
                    <div key={lang} className="flex items-center space-x-2">
                      <Checkbox id={`lang-${lang}`} checked={form.languages.includes(lang)} onCheckedChange={() => toggleLanguage(lang)} className="border-slate-300 data-[state=checked]:bg-primary" />
                      <label htmlFor={`lang-${lang}`} className="text-sm cursor-pointer text-dark">{lang}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-dark">Specializations *</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {specializations.map(spec => (
                    <div key={spec} className="flex items-center space-x-2">
                      <Checkbox id={`spec-${spec}`} checked={form.specializations.includes(spec)} onCheckedChange={() => toggleSpecialization(spec)} className="border-slate-300 data-[state=checked]:bg-primary" />
                      <label htmlFor={`spec-${spec}`} className="text-sm cursor-pointer text-dark">{spec}</label>
                    </div>
                  ))}
                </div>
              </div>

              <FormSelect
                label="District *"
                placeholder="Select district"
                options={districts.map(d => ({ value: d, label: d }))}
                value={form.district}
                onChange={val => setForm({...form, district: val})}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-heading font-semibold text-lg text-dark">Profile</h2>
              <div>
                <Label className="text-sm font-medium text-dark">Profile Photo</Label>
                <input
                  type="file"
                  id="guide-photo"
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
                    reader.onload = ev => setForm(prev => ({ ...prev, profilePhoto: ev.target?.result as string }));
                    reader.readAsDataURL(file);
                  }}
                />
                <label
                  htmlFor="guide-photo"
                  className="mt-2 block border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {form.profilePhoto ? (
                    <img src={form.profilePhoto} alt="Preview" className="w-24 h-24 rounded-full object-cover mx-auto mb-2" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
                      <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                  )}
                  <p className="text-sm text-slate-500">{form.profilePhoto ? 'Click to change photo' : 'Click to upload photo (max 2MB)'}</p>
                </label>
              </div>
              <div>
                <Label className="text-sm font-medium text-dark">Bio * <span className="text-slate-400">({form.bio.length}/500)</span></Label>
                <textarea
                  className="mt-2 w-full min-h-[120px] rounded-input border border-border bg-white text-dark placeholder:text-slate-400 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  placeholder="Tell us about yourself and your experience..."
                  maxLength={500}
                  value={form.bio}
                  onChange={e => setForm({...form, bio: e.target.value})}
                />
              </div>
            </div>
          )}

          <div className="flex justify-between mt-6">
            {step > 1 ? (
              <Button type="button" variant="outline" onClick={() => setStep(step - 1)} className="border-slate-300 text-dark hover:bg-slate-100 hover:border-slate-400 transition-all duration-300 hover:-translate-y-0.5">
                <ChevronLeft className="w-4 h-4 mr-1" /> Back
              </Button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <Button type="button" onClick={() => validateStep() && setStep(step + 1)} className="bg-primary hover:bg-primary/90 text-white shadow-lg hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5">
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} disabled={loading} className="bg-primary hover:bg-primary/90 text-white shadow-lg hover:shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1" /> Register as Guide</>}
              </Button>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-slate-500 mt-4">
          Already have an account? <Link to="/login/guide" className="text-primary font-medium hover:text-primary/80 hover:underline">Guide Login</Link>
        </p>
      </motion.div>
    </div>
  );
}
