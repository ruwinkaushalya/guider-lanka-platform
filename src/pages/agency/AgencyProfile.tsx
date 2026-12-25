import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/forms/FormInput';
import { FormSelect } from '@/components/forms/FormSelect';
import { agencyDB, ensureSeededAccounts } from '@/services/mockDatabase';
import { EmptyState } from '@/components/common/EmptyState';
import { Pencil, Save, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

const districts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
];

export function AgencyProfile() {
  const { currentUser } = useAuth();
  let agency = agencyDB.getByUserId(currentUser?.id || '');
  if (!agency && currentUser?.id) {
    ensureSeededAccounts();
    agency = agencyDB.getByUserId(currentUser.id);
  }
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    phone: agency?.phone || '',
    address: agency?.address || '',
    district: agency?.district || '',
  });

  if (!agency) return <EmptyState title="Profile not found" message="Your agency profile could not be loaded." />;

  const handleSave = () => {
    agencyDB.update(agency.id, {
      phone: form.phone,
      address: form.address,
      district: form.district,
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
        <h1 className="font-heading text-2xl font-bold text-slate-900">Agency Profile</h1>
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
            className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center flex-shrink-0 shadow-glow"
            whileHover={{ scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            {agency.logo ? (
              <img src={agency.logo} alt={agency.agencyName} className="w-full h-full rounded-2xl object-cover" />
            ) : (
              <span className="text-3xl font-heading font-bold text-accent-dark">{agency.agencyName.charAt(0)}</span>
            )}
          </motion.div>
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900">{agency.agencyName}</h2>
            <p className="text-slate-500 text-sm">{agency.email}</p>
          </div>
        </div>

        {editMode ? (
          <div className="space-y-4">
            <FormInput label="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            <FormInput label="Address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            <FormSelect
              label="District"
              placeholder="Select district"
              options={districts.map(d => ({ value: d, label: d }))}
              value={form.district}
              onChange={val => setForm({...form, district: val})}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">Registration No</p>
                <p className="text-sm font-medium text-slate-900">{agency.registrationNo}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">District</p>
                <p className="text-sm font-medium text-slate-900">{agency.district}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">Phone</p>
                <p className="text-sm font-medium text-slate-900">{agency.phone}</p>
              </div>
              <div className="bg-slate-50/80 rounded-xl p-3">
                <p className="text-xs text-slate-500 uppercase">Status</p>
                <p className="text-sm font-medium text-slate-900 capitalize">{agency.status}</p>
              </div>
            </div>
            <div className="bg-slate-50/80 rounded-xl p-3">
              <p className="text-xs text-slate-500 uppercase">Address</p>
              <p className="text-sm font-medium text-slate-900">{agency.address}</p>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
