import React, { useState, useEffect } from 'react';
import { X, Save, GitFork, Globe, Mail, DollarSign, Briefcase, Code2, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { resolveAssetUrl } from '../utils/assets';

const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Available', color: 'var(--color-success)' },
  { value: 'busy', label: 'Busy', color: 'var(--color-warning)' },
  { value: 'unavailable', label: 'Unavailable', color: 'var(--color-danger)' },
];

export default function DevProfileEditor({ onClose }) {
  const { devProfile, updateDevProfile, user } = useAppContext();
  const [form, setForm] = useState({
    headline: '',
    bio: '',
    skills: [],
    hourly_rate: '',
    availability: 'available',
    github_url: '',
    portfolio_url: '',
    contact_email: '',
    avatar_url: '/dev-avatar.png',
  });
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load existing profile into form
  useEffect(() => {
    if (devProfile) {
      let skills = [];
      try {
        const parsed = typeof devProfile.skills === 'string'
          ? JSON.parse(devProfile.skills)
          : devProfile.skills || [];
        skills = Array.isArray(parsed) ? parsed : [];
      } catch {
        skills = [];
      }
      setForm({
        headline: devProfile.headline || '',
        bio: devProfile.bio || '',
        skills,
        hourly_rate: devProfile.hourly_rate || '',
        availability: devProfile.availability || 'available',
        github_url: devProfile.github_url || '',
        portfolio_url: devProfile.portfolio_url || '',
        contact_email: devProfile.contact_email || devProfile.email || '',
        avatar_url: devProfile.avatar_url || '/dev-avatar.png',
      });
    }
  }, [devProfile]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const addSkill = () => {
    const skill = skillInput.trim();
    if (skill && !form.skills.includes(skill)) {
      handleChange('skills', [...form.skills, skill]);
      setSkillInput('');
    }
  };

  const removeSkill = (skillToRemove) => {
    handleChange('skills', form.skills.filter(s => s !== skillToRemove));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateDevProfile(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save profile:', err);
    } finally {
      setSaving(false);
    }
  };

  const currentAvailability = AVAILABILITY_OPTIONS.find(a => a.value === form.availability);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content profile-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <Sparkles size={18} style={{ color: 'var(--color-brand)' }} />
            <h3>Developer Profile</h3>
          </div>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {/* Body */}
        <div className="modal-body profile-editor-body">
          {/* Avatar & Name Section */}
          <div className="profile-identity">
            <div className="profile-avatar-lg">
              <img src={resolveAssetUrl(form.avatar_url, '/dev-avatar.png')} alt="Avatar" />
              <span
                className="availability-dot"
                style={{ background: currentAvailability?.color }}
                title={currentAvailability?.label}
              />
            </div>
            <div className="profile-identity-info">
              <div className="profile-name">{user?.name || 'Developer'}</div>
              <div className="profile-email">{user?.email}</div>
            </div>
          </div>

          {/* Headline */}
          <div className="profile-field">
            <label><Briefcase size={13} /> Headline</label>
            <input
              type="text"
              value={form.headline}
              onChange={e => handleChange('headline', e.target.value)}
              placeholder="e.g. Full-Stack Engineer | React & Node.js"
              maxLength={120}
            />
          </div>

          {/* Bio */}
          <div className="profile-field">
            <label><Code2 size={13} /> Bio</label>
            <textarea
              value={form.bio}
              onChange={e => handleChange('bio', e.target.value)}
              placeholder="Tell clients about your experience and specialties..."
              rows={3}
              maxLength={500}
            />
            <span className="char-count">{form.bio.length}/500</span>
          </div>

          {/* Skills */}
          <div className="profile-field">
            <label>Skills</label>
            <div className="skills-input-row">
              <input
                type="text"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                placeholder="Add a skill and press Enter"
              />
              <button className="btn-secondary btn-sm" onClick={addSkill} type="button">Add</button>
            </div>
            {form.skills.length > 0 && (
              <div className="profile-skills-list">
                {form.skills.map(skill => (
                  <span key={skill} className="profile-skill-tag">
                    {skill}
                    <button onClick={() => removeSkill(skill)} className="skill-remove">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Two column: Rate + Availability */}
          <div className="profile-field-row">
            <div className="profile-field">
              <label><DollarSign size={13} /> Hourly Rate</label>
              <input
                type="text"
                value={form.hourly_rate}
                onChange={e => handleChange('hourly_rate', e.target.value)}
                placeholder="e.g. $85/hr"
              />
            </div>
            <div className="profile-field">
              <label>Availability</label>
              <select
                value={form.availability}
                onChange={e => handleChange('availability', e.target.value)}
              >
                {AVAILABILITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Contact Email */}
          <div className="profile-field">
            <label><Mail size={13} /> Contact Email</label>
            <input
              type="email"
              value={form.contact_email}
              onChange={e => handleChange('contact_email', e.target.value)}
              placeholder="your-email@example.com"
            />
          </div>

          {/* Links */}
          <div className="profile-field-row">
            <div className="profile-field">
              <label><GitFork size={13} /> GitHub</label>
              <input
                type="url"
                value={form.github_url}
                onChange={e => handleChange('github_url', e.target.value)}
                placeholder="https://github.com/username"
              />
            </div>
            <div className="profile-field">
              <label><Globe size={13} /> Portfolio</label>
              <input
                type="url"
                value={form.portfolio_url}
                onChange={e => handleChange('portfolio_url', e.target.value)}
                placeholder="https://yoursite.dev"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="profile-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : saved ? '✓ Saved!' : <><Save size={14} /> Save Profile</>}
          </button>
        </div>
      </div>
    </div>
  );
}
