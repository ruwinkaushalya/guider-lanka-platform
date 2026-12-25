// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAuthToken } from '@/services/authToken';
import { apiAdmin } from '@/services/api';
import { Settings, Plus, X, Save, RefreshCw, Globe, MapPin, Tags, Clock, Hash } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Setting {
  id: string;
  key: string;
  value: string | string[];
  type: string;
  label: string;
  description: string;
  updatedAt: string;
}

const SETTING_ICONS: Record<string, React.ElementType> = {
  languages: Globe,
  districts: MapPin,
  specializations: Tags,
  default_response_window: Clock,
  max_guides_per_job: Hash,
  system_name: Settings,
};

export function SystemSettings() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [newItemInputs, setNewItemInputs] = useState<Record<string, string>>({});
  const [editValues, setEditValues] = useState<Record<string, string | string[]>>({});
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    if (!getAuthToken()) { setLoading(false); return; }
    try {
      const res = await apiAdmin.getSettings();
      if (res.settings.length === 0) {
        // Seed defaults if empty
        await apiAdmin.seedDefaultSettings();
        const retry = await apiAdmin.getSettings();
        setSettings(retry.settings);
      } else {
        setSettings(res.settings as any[]);
      }
    } catch {
      console.log('[Settings] API not available');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSettings(); }, []);

  const handleSave = async (key: string) => {
    setSaving(true);
    try {
      const value = editValues[key];
      await apiAdmin.updateSetting(key, {
        value,
        label: settings.find(s => s.key === key)?.label || key,
        description: settings.find(s => s.key === key)?.description || '',
        type: Array.isArray(value) ? 'array' : 'text',
      });
      toast.success('Setting updated');
      setEditingKey(null);
      await loadSettings();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const addArrayItem = (key: string) => {
    const newItem = (newItemInputs[key] || '').trim();
    if (!newItem) return;
    const current = Array.isArray(editValues[key]) ? editValues[key] as string[] : [];
    setEditValues(prev => ({ ...prev, [key]: [...current, newItem] }));
    setNewItemInputs(prev => ({ ...prev, [key]: '' }));
  };

  const removeArrayItem = (key: string, index: number) => {
    const current = Array.isArray(editValues[key]) ? [...(editValues[key] as string[])] : [];
    current.splice(index, 1);
    setEditValues(prev => ({ ...prev, [key]: current }));
  };

  const handleSeedDefaults = async () => {
    try {
      await apiAdmin.seedDefaultSettings();
      toast.success('Default settings seeded');
      await loadSettings();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed');
    }
  };

  const stringSettings = settings.filter(s => s.type === 'text');
  const arraySettings = settings.filter(s => s.type === 'array');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neutral to-neutral-dark flex items-center justify-center shadow-glow">
            <Settings className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-dark">System Settings</h1>
            <p className="text-sm text-neutral">Manage system configurations</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={handleSeedDefaults}
        >
          <RefreshCw className="w-4 h-4 mr-1.5" />
          Reset Defaults
        </Button>
      </div>

      {/* Text Settings */}
      {stringSettings.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-elevated border border-black/5">
          <h3 className="font-heading font-semibold text-dark mb-4 text-base">General Settings</h3>
          <div className="space-y-4">
            {stringSettings.map(s => {
              const Icon = SETTING_ICONS[s.key] || Settings;
              return (
                <div key={s.key} className="p-4 bg-cream/50 rounded-xl">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-dark">{s.label}</p>
                        <p className="text-xs text-neutral mt-0.5">{s.description}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-primary hover:bg-primary/10"
                      onClick={() => {
                        setEditingKey(s.key);
                        setEditValues(prev => ({ ...prev, [s.key]: s.value }));
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                  {editingKey === s.key ? (
                    <div className="mt-3 space-y-2">
                      <Input
                        value={editValues[s.key] as string || ''}
                        onChange={e => setEditValues(prev => ({ ...prev, [s.key]: e.target.value }))}
                        className="h-10"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-primary hover:bg-primary-dark text-white"
                          onClick={() => handleSave(s.key)}
                          disabled={saving}
                        >
                          <Save className="w-3.5 h-3.5 mr-1" />
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingKey(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm font-medium text-dark bg-white rounded-lg px-3 py-2 border border-black/5">
                      {s.value as string}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Array Settings */}
      {arraySettings.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          {arraySettings.map(s => {
            const Icon = SETTING_ICONS[s.key] || Settings;
            const currentValues = editingKey === s.key
              ? (Array.isArray(editValues[s.key]) ? editValues[s.key] as string[] : [])
              : (Array.isArray(s.value) ? s.value as string[] : []);

            return (
              <div key={s.key} className="bg-white rounded-2xl p-5 shadow-elevated border border-black/5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-accent-dark" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-dark">{s.label}</p>
                    <p className="text-[10px] text-neutral">{s.description}</p>
                  </div>
                </div>

                {editingKey === s.key ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {currentValues.map((item, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">
                          {item}
                          <button onClick={() => removeArrayItem(s.key, idx)} className="hover:text-danger transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add new item..."
                        value={newItemInputs[s.key] || ''}
                        onChange={e => setNewItemInputs(prev => ({ ...prev, [s.key]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && addArrayItem(s.key)}
                        className="h-9 text-sm"
                      />
                      <Button size="sm" variant="outline" className="h-9 px-3" onClick={() => addArrayItem(s.key)}>
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="bg-primary hover:bg-primary-dark text-white" onClick={() => handleSave(s.key)} disabled={saving}>
                        <Save className="w-3.5 h-3.5 mr-1" />
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingKey(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {currentValues.map((item, idx) => (
                        <span key={idx} className="px-2 py-1 bg-cream text-dark text-xs rounded-full border border-black/5">
                          {item}
                        </span>
                      ))}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary hover:bg-primary/10 h-8"
                      onClick={() => {
                        setEditingKey(s.key);
                        setEditValues(prev => ({ ...prev, [s.key]: [...currentValues] }));
                        setNewItemInputs(prev => ({ ...prev, [s.key]: '' }));
                      }}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Manage Items
                    </Button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {settings.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-black/5">
          <Settings className="w-12 h-12 text-neutral/30 mx-auto mb-3" />
          <p className="text-sm text-neutral">No settings configured</p>
          <Button className="mt-4 bg-primary hover:bg-primary-dark text-white" onClick={handleSeedDefaults}>
            <RefreshCw className="w-4 h-4 mr-1.5" />
            Seed Default Settings
          </Button>
        </div>
      )}
    </motion.div>
  );
}
