// @ts-nocheck
import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { FormSelect } from '@/components/forms/FormSelect';
import { agencyDB, jobDB, notifyMatchedGuidesAboutJob, ensureSeededAccounts } from '@/services/mockDatabase';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Loader2, Sparkles, Camera, MapPin, Calendar, DollarSign, Users, ImageOff, Eye, FileDown } from 'lucide-react';
import { toast } from 'react-hot-toast';

const languagesList = ['English', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Sinhala', 'Tamil'];
const specializationsList = ['Cultural', 'Wildlife', 'Adventure', 'Beach', 'Religious', 'Historical'];
const districts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

export function PostTour() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  let agency = agencyDB.getByUserId(currentUser?.id || '');
  // Re-seed demo accounts if agency profile not found (Firestore sync may have overwritten)
  if (!agency && currentUser?.id) {
    ensureSeededAccounts();
    agency = agencyDB.getByUserId(currentUser.id);
  }
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    destination: '',
    district: '',
    startDate: '',
    endDate: '',
    requiredLanguages: [] as string[],
    requiredSpecializations: [] as string[],
    guidesNeeded: 1,
    requirements: '',
    description: '',
    budget: '',
    coverImage: '',
  });

  const toggleLanguage = (lang: string) => {
    setForm(prev => ({
      ...prev,
      requiredLanguages: prev.requiredLanguages.includes(lang)
        ? prev.requiredLanguages.filter(l => l !== lang)
        : [...prev.requiredLanguages, lang],
    }));
  };

  const toggleSpecialization = (spec: string) => {
    setForm(prev => ({
      ...prev,
      requiredSpecializations: prev.requiredSpecializations.includes(spec)
        ? prev.requiredSpecializations.filter(s => s !== spec)
        : [...prev.requiredSpecializations, spec],
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreview(result);
      setForm(prev => ({ ...prev, coverImage: result }));
    };
    reader.readAsDataURL(file);
  };

  const downloadTourPosting = useCallback(() => {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${form.title} - Tour Posting</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; color: #1e293b; }
  h1 { font-size: 24px; border-bottom: 2px solid #0d9488; padding-bottom: 10px; }
  .section { margin: 20px 0; padding: 15px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
  .section h2 { font-size: 16px; margin: 0 0 10px; color: #0d9488; }
  .row { display: flex; justify-content: space-between; margin: 6px 0; font-size: 14px; }
  .label { font-weight: 600; color: #64748b; }
  .value { color: #1e293b; }
  .badge { display: inline-block; padding: 2px 8px; margin: 2px; background: #ccfbf1; color: #0f766e; border-radius: 12px; font-size: 12px; }
  .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <h1>${form.title}</h1>
  <p style="color:#64748b;font-size:14px">Posted by ${agency?.agencyName || 'Agency'}</p>
  <div class="section">
    <h2>Tour Details</h2>
    <div class="row"><span class="label">Destination</span><span class="value">${form.destination}</span></div>
    <div class="row"><span class="label">District</span><span class="value">${form.district}</span></div>
    <div class="row"><span class="label">Start Date</span><span class="value">${new Date(form.startDate).toLocaleDateString()}</span></div>
    <div class="row"><span class="label">End Date</span><span class="value">${new Date(form.endDate).toLocaleDateString()}</span></div>
    <div class="row"><span class="label">Budget</span><span class="value">${form.budget || 'N/A'}</span></div>
    <div class="row"><span class="label">Guides Needed</span><span class="value">${form.guidesNeeded}</span></div>
  </div>
  ${form.description ? `<div class="section"><h2>Description</h2><p style="font-size:14px;line-height:1.6">${form.description.replace(/\n/g, '<br>')}</p></div>` : ''}
  <div class="section">
    <h2>Requirements</h2>
    <p style="font-size:13px;margin-bottom:8px"><strong>Languages:</strong> ${form.requiredLanguages.map(l => `<span class="badge">${l}</span>`).join(' ')}</p>
    <p style="font-size:13px;margin-bottom:8px"><strong>Specializations:</strong> ${form.requiredSpecializations.map(s => `<span class="badge">${s}</span>`).join(' ')}</p>
    ${form.requirements ? `<p style="font-size:13px;line-height:1.6;white-space:pre-wrap">${form.requirements}</p>` : ''}
  </div>
  <div class="footer">Generated by Guider Lanka on ${new Date().toLocaleDateString()}</div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${form.title.replace(/[^a-zA-Z0-9]/g, '_')}_posting.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Tour posting HTML downloaded (open in browser & print to PDF)');
  }, [form, agency]);

  const handleRemoveImage = () => {
    setImagePreview(null);
    setForm(prev => ({ ...prev, coverImage: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title || !form.destination || !form.district || !form.startDate || !form.endDate) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (form.requiredLanguages.length === 0) {
      toast.error('Please select at least one language');
      return;
    }
    if (form.requiredSpecializations.length === 0) {
      toast.error('Please select at least one specialization');
      return;
    }
    if (new Date(form.startDate) < new Date(new Date().toDateString())) {
      toast.error('Start date must be today or in the future');
      return;
    }
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      toast.error('End date must be after start date');
      return;
    }

    setLoading(true);

    try {
      const jobData = {
        id: 'job-' + Date.now(),
        agencyId: agency?.id || '',
        agencyName: agency?.agencyName || '',
        title: form.title,
        destination: form.destination,
        district: form.district,
        startDate: new Date(form.startDate),
        endDate: new Date(form.endDate),
        requiredLanguages: form.requiredLanguages,
        requiredSpecializations: form.requiredSpecializations,
        guidesNeeded: form.guidesNeeded,
        requirements: form.requirements,
        description: form.description,
        budget: form.budget,
        coverImage: form.coverImage,
        status: 'open' as const,
        responseWindowMinutes: 120,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const newJob = jobDB.create(jobData);
      const matched = notifyMatchedGuidesAboutJob(newJob);

      toast.success(`Tour posted! ${matched.length} matched guide(s) have been notified. Top guide has received a fair offer.`);
      downloadTourPosting();
      navigate(`/agency/matched/${newJob.id}`);

    } catch (err) {
      toast.error((err instanceof Error ? err.message : 'Failed to post tour'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-5xl mx-auto space-y-6"
    >
      {/* Agency Branding Header */}
      <motion.div
        className="bg-white rounded-2xl p-5 shadow-elevated border border-slate-200/60 flex items-center gap-4"
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center flex-shrink-0 ring-2 ring-white shadow-sm overflow-hidden">
          {agency?.logo ? (
            <img src={agency.logo} alt={agency.agencyName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xl font-heading font-bold text-primary">{agency?.agencyName?.charAt(1) || 'A'}</span>
          )}
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Create a New Tour</h1>
          <p className="text-sm text-slate-500">Posting as <span className="font-medium text-slate-700">{agency?.agencyName || 'Your Agency'}</span></p>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 space-y-5">
          <motion.form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl p-6 shadow-elevated border border-slate-200/60 space-y-6"
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            {/* Cover Image Upload */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Tour Cover Image</Label>
              <div className="relative">
                {imagePreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 h-48">
                    <img src={imagePreview} alt="Tour cover preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full p-1.5 shadow-sm hover:bg-white transition-colors"
                    >
                      <ImageOff className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-48 rounded-xl border-2 border-dashed border-slate-200 hover:border-primary/40 bg-slate-50/50 flex flex-col items-center justify-center gap-2 transition-colors group"
                  >
                    <Camera className="w-8 h-8 text-slate-400 group-hover:text-primary transition-colors" />
                    <span className="text-sm text-slate-500 group-hover:text-primary transition-colors">Click to add a cover image</span>
                    <span className="text-xs text-slate-400">Max 2MB</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Tour Details Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <MapPin className="w-4 h-4 text-primary" />
                <h3 className="font-heading font-semibold text-slate-900">Tour Details</h3>
              </div>
              <FormInput
                label="Tour Title *"
                placeholder="e.g., Sigiriya Heritage Tour"
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput
                  label="Destination *"
                  placeholder="e.g., Sigiriya"
                  value={form.destination}
                  onChange={e => setForm({...form, destination: e.target.value})}
                />
                <FormSelect
                  label="District *"
                  placeholder="Select district"
                  options={districts.map(d => ({ value: d, label: d }))}
                  value={form.district}
                  onChange={val => setForm({...form, district: val})}
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Description</Label>
                <textarea
                  className="mt-1 w-full min-h-[100px] rounded-input border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  placeholder="Describe the tour experience, highlights, and what guests can expect..."
                  value={form.description}
                  onChange={e => setForm({...form, description: e.target.value})}
                />
              </div>
            </div>

            {/* Schedule & Pricing Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Calendar className="w-4 h-4 text-primary" />
                <h3 className="font-heading font-semibold text-slate-900">Schedule & Pricing</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Start Date *</Label>
                  <input
                    type="date"
                    className="mt-1 w-full h-10 rounded-input border border-border bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm({...form, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">End Date *</Label>
                  <input
                    type="date"
                    className="mt-1 w-full h-10 rounded-input border border-border bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.endDate}
                    min={form.startDate || new Date().toISOString().split('T')[0]}
                    onChange={e => setForm({...form, endDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput
                  label="Estimated Budget"
                  placeholder="e.g., LKR 15,000 per day"
                  value={form.budget}
                  onChange={e => setForm({...form, budget: e.target.value})}
                />
                <div>
                  <Label className="text-sm font-medium">Guides Needed *</Label>
                  <div className="flex items-center gap-3 mt-1">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      className="w-full h-10 rounded-input border border-border bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      value={form.guidesNeeded}
                      onChange={e => setForm({...form, guidesNeeded: parseInt(e.target.value) || 1})}
                    />
                    <Users className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  </div>
                </div>
              </div>
            </div>

            {/* Requirements Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Users className="w-4 h-4 text-primary" />
                <h3 className="font-heading font-semibold text-slate-900">Requirements</h3>
              </div>

              <div>
                <Label className="text-sm font-medium">Required Languages *</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                  {languagesList.map(lang => (
                    <div key={lang} className="flex items-center space-x-2">
                      <Checkbox id={`req-lang-${lang}`} checked={form.requiredLanguages.includes(lang)} onCheckedChange={() => toggleLanguage(lang)} />
                      <label htmlFor={`req-lang-${lang}`} className="text-sm cursor-pointer">{lang}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Required Specializations *</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                  {specializationsList.map(spec => (
                    <div key={spec} className="flex items-center space-x-2">
                      <Checkbox id={`req-spec-${spec}`} checked={form.requiredSpecializations.includes(spec)} onCheckedChange={() => toggleSpecialization(spec)} />
                      <label htmlFor={`req-spec-${spec}`} className="text-sm cursor-pointer">{spec}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Special Requirements</Label>
                <textarea
                  className="mt-1 w-full min-h-[80px] rounded-input border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  placeholder="Any special requirements for guides (certifications, experience level, etc.)..."
                  value={form.requirements}
                  onChange={e => setForm({...form, requirements: e.target.value})}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/agency/dashboard')} className="flex-1 border-slate-200 hover:bg-slate-50 h-11">
                Cancel
              </Button>
              <Button type="button" variant="ghost" onClick={downloadTourPosting} disabled={!form.title} className="h-11 text-slate-400 hover:text-primary" title="Download tour posting preview as HTML">
                <FileDown className="w-4 h-4" />
              </Button>
              <Button type="submit" className="flex-[2] bg-primary hover:bg-primary-dark text-white h-11 shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1" /> Post Tour</>}
              </Button>
            </div>
          </motion.form>
        </div>

        {/* Live Preview Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <Eye className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-medium text-slate-500">Live Preview</h3>
            </div>
            <motion.div
              className="bg-white rounded-2xl shadow-card border border-slate-200/60 overflow-hidden"
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              {/* Cover */}
              <div className="h-40 bg-gradient-to-br from-slate-100 to-slate-200 relative overflow-hidden">
                {imagePreview ? (
                  <img src={imagePreview} alt="Cover" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Camera className="w-10 h-10 text-slate-300" />
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                  <h4 className="font-heading font-bold text-white text-lg truncate">
                    {form.title || 'Tour Title'}
                  </h4>
                  <p className="text-white/80 text-xs">{agency?.agencyName || 'Your Agency'}</p>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                  {form.destination && (
                    <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                      <MapPin className="w-3 h-3 text-primary" /> {form.destination}
                    </span>
                  )}
                  {form.district && (
                    <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                      <MapPin className="w-3 h-3 text-primary" /> {form.district}
                    </span>
                  )}
                  {(form.startDate || form.endDate) && (
                    <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                      <Calendar className="w-3 h-3 text-primary" />
                      {form.startDate ? new Date(form.startDate).toLocaleDateString() : 'Start'} - {form.endDate ? new Date(form.endDate).toLocaleDateString() : 'End'}
                    </span>
                  )}
                  {form.budget && (
                    <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                      <DollarSign className="w-3 h-3 text-primary" /> {form.budget}
                    </span>
                  )}
                </div>

                {form.description && (
                  <p className="text-xs text-slate-500 line-clamp-3">{form.description}</p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {form.requiredLanguages.slice(0, 3).map(l => (
                    <span key={l} className="text-[10px] bg-primary/5 text-primary px-1.5 py-0.5 rounded-full">{l}</span>
                  ))}
                  {form.requiredSpecializations.slice(0, 2).map(s => (
                    <span key={s} className="text-[10px] bg-accent/10 text-accent-dark px-1.5 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs text-slate-400">How guides will see this</span>
                  <span className="text-xs font-medium text-primary bg-primary/5 px-2 py-1 rounded-full">
                    {form.guidesNeeded} guide{form.guidesNeeded > 1 ? 's' : ''} needed
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
