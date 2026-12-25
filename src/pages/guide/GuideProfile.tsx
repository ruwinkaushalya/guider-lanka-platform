import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { FormSelect } from '@/components/forms/FormSelect';
import { guideDB } from '@/services/mockDatabase';
import { EmptyState } from '@/components/common/EmptyState';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Pencil, Save, X, Star, Link as LinkIcon, Award, CheckCircle2, TrendingUp, MessageSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { feedbackDB } from '@/services/mockDatabase';

const languagesList = ['English', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Sinhala', 'Tamil'];
const specializationsList = ['Cultural', 'Wildlife', 'Adventure', 'Beach', 'Religious', 'Historical'];
const districts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

export function GuideProfile() {
  const { currentUser } = useAuth();
  const guide = guideDB.getByUserId(currentUser?.id || '');
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    phone: guide?.phone || '',
    languages: guide?.languages || [] as string[],
    specializations: guide?.specializations || [] as string[],
    district: guide?.district || '',
    bio: guide?.bio || '',
  });

  if (!guide) return <EmptyState title="Profile not found" message="Your guide profile could not be loaded." />;

  const toggleLanguage = (lang: string) => {
    setForm(prev => ({
      ...prev,
      languages: prev.languages.includes(lang) ? prev.languages.filter(l => l !== lang) : [...prev.languages, lang],
    }));
  };

  const toggleSpecialization = (spec: string) => {
    setForm(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec) ? prev.specializations.filter(s => s !== spec) : [...prev.specializations, spec],
    }));
  };

  const handleSave = () => {
    guideDB.update(guide.id, {
      phone: form.phone,
      languages: form.languages,
      specializations: form.specializations,
      district: form.district,
      bio: form.bio,
    });
    toast.success('Profile updated successfully!');
    setEditMode(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-3xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-slate-900">My Profile</h1>
        {!editMode ? (
          <Button onClick={() => setEditMode(true)} variant="outline" className="border-primary text-primary hover:bg-primary/5 shadow-sm hover:shadow-glow transition-all duration-300 hover:-translate-y-0.5">
            <Pencil className="w-4 h-4 mr-1" /> Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => setEditMode(false)} variant="outline" className="border-slate-200 hover:bg-slate-50 transition-all duration-300 hover:-translate-y-0.5">
              <X className="w-4 h-4 mr-1" /> Cancel
            </Button>
            <Button onClick={handleSave} className="bg-primary hover:bg-primary-dark text-white shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5">
              <Save className="w-4 h-4 mr-1" /> Save
            </Button>
          </div>
        )}
      </div>

      <motion.div
        className="bg-white rounded-2xl p-6 shadow-elevated border border-slate-200/60"
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="flex items-start gap-4 mb-6">
          <motion.div
            className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 shadow-glow"
            whileHover={{ scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            {guide.profilePhoto ? (
              <img src={guide.profilePhoto} alt={guide.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              <span className="text-3xl font-heading font-bold text-primary">{guide.name.charAt(0)}</span>
            )}
          </motion.div>
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900">{guide.name}</h2>
            <p className="text-slate-500 text-sm">{guide.email}</p>
            <p className="text-slate-500 text-sm">{guide.district} District</p>
          </div>
        </div>

        {editMode ? (
          <div className="space-y-4">
            <FormInput label="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            <FormSelect
              label="District"
              placeholder="Select district"
              options={districts.map(d => ({ value: d, label: d }))}
              value={form.district}
              onChange={val => setForm({...form, district: val})}
            />
            <div>
              <Label className="text-sm font-medium">Languages</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                {languagesList.map(lang => (
                  <div key={lang} className="flex items-center space-x-2">
                    <Checkbox id={`edit-lang-${lang}`} checked={form.languages.includes(lang)} onCheckedChange={() => toggleLanguage(lang)} />
                    <label htmlFor={`edit-lang-${lang}`} className="text-sm cursor-pointer">{lang}</label>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Specializations</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                {specializationsList.map(spec => (
                  <div key={spec} className="flex items-center space-x-2">
                    <Checkbox id={`edit-spec-${spec}`} checked={form.specializations.includes(spec)} onCheckedChange={() => toggleSpecialization(spec)} />
                    <label htmlFor={`edit-spec-${spec}`} className="text-sm cursor-pointer">{spec}</label>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Bio</Label>
              <textarea
                className="mt-1 w-full min-h-[100px] rounded-input border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                value={form.bio}
                onChange={e => setForm({...form, bio: e.target.value})}
                maxLength={500}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Achievements & Ratings Banner */}
            {(() => {
              const feedbacks = feedbackDB.getByGuideId(guide.id);
              const ratingCount = feedbacks.length;
              const avg = guide.averageRating;
              const ratingLabel = avg >= 4.5 ? 'Excellent' : avg >= 4 ? 'Very Good' : avg >= 3 ? 'Good' : avg > 0 ? 'Fair' : 'No ratings yet';
              return (
                <motion.div
                  className="relative bg-gradient-to-br from-primary via-primary-dark to-primary rounded-2xl p-5 text-white shadow-glow-primary overflow-hidden"
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <Award className="w-5 h-5 text-accent" />
                      <h3 className="font-heading font-bold text-lg">Achievements & Ratings</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                        <p className="text-[10px] text-white/70 uppercase tracking-wider font-medium mb-1">Avg Rating</p>
                        <div className="flex items-center gap-1">
                          <Star className="w-5 h-5 text-accent fill-accent" />
                          <span className="text-2xl font-heading font-bold">{avg > 0 ? avg.toFixed(1) : '—'}</span>
                        </div>
                        <p className="text-xs text-white/80 mt-0.5">{ratingLabel}</p>
                      </div>
                      <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                        <p className="text-[10px] text-white/70 uppercase tracking-wider font-medium mb-1">Reviews</p>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="w-5 h-5 text-accent" />
                          <span className="text-2xl font-heading font-bold">{ratingCount}</span>
                        </div>
                        <p className="text-xs text-white/80 mt-0.5">guest feedback{ratingCount === 1 ? '' : 's'}</p>
                      </div>
                      <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                        <p className="text-[10px] text-white/70 uppercase tracking-wider font-medium mb-1">Jobs</p>
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="w-5 h-5 text-accent" />
                          <span className="text-2xl font-heading font-bold">{guide.totalJobsCompleted}</span>
                        </div>
                        <p className="text-xs text-white/80 mt-0.5">completed tours</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })()}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">NIC</p>
                <p className="text-sm font-medium text-slate-900">{guide.NIC}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">License</p>
                <p className="text-sm font-medium text-slate-900">{guide.licenseNo}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">Phone</p>
                <p className="text-sm font-medium text-slate-900">{guide.phone}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">Jobs Completed</p>
                <p className="text-sm font-medium text-slate-900">{guide.totalJobsCompleted}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase mb-1">Languages</p>
              <div className="flex flex-wrap gap-1">
                {guide.languages.map(lang => (
                  <span key={lang} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">{lang}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase mb-1">Specializations</p>
              <div className="flex flex-wrap gap-1">
                {guide.specializations.map(spec => (
                  <span key={spec} className="px-2 py-0.5 bg-accent/10 text-accent-dark text-xs rounded-full">{spec}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase mb-1">Bio</p>
              <p className="text-sm text-slate-900 leading-relaxed">{guide.bio}</p>
            </div>
            {/* Rating & Feedback Section */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-primary" /> Guest Ratings & Reviews
                </p>
                {(() => {
                  const fb = feedbackDB.getByGuideId(guide.id);
                  if (fb.length === 0) return null;
                  return <span className="text-xs text-slate-400">{fb.length} review{fb.length === 1 ? '' : 's'}</span>;
                })()}
              </div>
              <div className="mb-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full border-accent/20 text-accent-dark hover:bg-accent/5"
                  onClick={() => {
                    const url = `${window.location.origin}/#/feedback/guide/${guide.id}`;
                    navigator.clipboard.writeText(url).then(() => toast.success('Profile feedback link copied!')).catch(() => toast.success(`Link: ${url}`));
                  }}
                >
                  <LinkIcon className="w-3.5 h-3.5 mr-1" /> Share Profile Feedback Link
                </Button>
              </div>
              {(() => {
                const feedbacks = feedbackDB.getByGuideId(guide.id);
                if (feedbacks.length === 0) {
                  return (
                    <div className="bg-slate-50/80 rounded-xl p-5 text-center">
                      <Star className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500 font-medium">No feedback yet</p>
                      <p className="text-xs text-slate-400 mt-1">Share your profile link with guests after a completed tour to start collecting reviews.</p>
                    </div>
                  );
                }
                const avg = feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length;
                const fiveStar = feedbacks.filter(f => f.rating === 5).length;
                const fourStar = feedbacks.filter(f => f.rating === 4).length;
                const below = feedbacks.length - fiveStar - fourStar;
                return (
                  <div className="space-y-3">
                    {/* Rating distribution summary */}
                    <div className="bg-gradient-to-br from-cream/50 to-slate-50/80 rounded-xl p-3 border border-slate-200/60">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="text-2xl font-heading font-bold text-slate-900">{avg.toFixed(1)}</div>
                          <div>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} className={`w-3.5 h-3.5 ${s <= Math.round(avg) ? 'text-accent fill-accent' : 'text-slate-300'}`} />
                              ))}
                            </div>
                            <p className="text-[10px] text-slate-500 mt-0.5">out of 5</p>
                          </div>
                        </div>
                        <div className="text-right text-xs text-slate-500 space-y-0.5">
                          <p className="flex items-center gap-1 justify-end">
                            <span className="text-slate-700 font-medium">{fiveStar}</span> 5-star
                          </p>
                          <p className="flex items-center gap-1 justify-end">
                            <span className="text-slate-700 font-medium">{fourStar}</span> 4-star
                          </p>
                          <p className="flex items-center gap-1 justify-end">
                            <span className="text-slate-700 font-medium">{below}</span> &lt;4-star
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Recent feedback list */}
                    <div className="space-y-2">
                      {feedbacks.slice(0, 3).map(fb => (
                        <div key={fb.id} className="bg-slate-50/80 rounded-lg p-3 border border-slate-200/40 hover:border-primary/30 transition-colors">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center text-accent-dark text-xs font-bold">
                                {fb.guestName.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-xs font-medium text-slate-700">{fb.guestName}</span>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} className={`w-3 h-3 ${s <= fb.rating ? 'text-accent fill-accent' : 'text-slate-300'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2 italic">"{fb.comment}"</p>
                          <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-200/40">
                            <p className="text-[10px] text-slate-400">{fb.jobTitle}</p>
                            <p className="text-[10px] text-slate-400">submitted {new Date(fb.createdAt).toLocaleDateString()}</p>
                          </div>

                        </div>
                      ))}
                      {feedbacks.length > 3 && (
                        <p className="text-xs text-slate-400 text-center pt-1">+{feedbacks.length - 3} more review{feedbacks.length - 3 === 1 ? '' : 's'}</p>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
