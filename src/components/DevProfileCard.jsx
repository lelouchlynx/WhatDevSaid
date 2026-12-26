import React, { useState, useEffect } from 'react';
import { X, GitFork, Globe, Mail, DollarSign, Briefcase, Code2, ExternalLink } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { resolveAssetUrl } from '../utils/assets';

const AVAILABILITY_MAP = {
  available: { label: 'Available', color: 'var(--color-success)', bg: 'oklch(65% 0.18 145 / 0.12)' },
  busy: { label: 'Busy', color: 'var(--color-warning)', bg: 'oklch(75% 0.15 80 / 0.12)' },
  unavailable: { label: 'Unavailable', color: 'var(--color-danger)', bg: 'oklch(58% 0.2 25 / 0.12)' },
};

function safeExternalUrl(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export default function DevProfileCard({ userId, onClose }) {
  const { fetchPublicProfile } = useAppContext();
  const [profile, setProfile] = useState(null);
  const [loadedUserId, setLoadedUserId] = useState(null);
  const loadingProfile = loadedUserId !== userId;

  useEffect(() => {
    let cancelled = false;
    fetchPublicProfile(userId).then(p => {
      if (!cancelled) {
        setProfile(p);
        setLoadedUserId(userId);
      }
    });
    return () => { cancelled = true; };
  }, [userId, fetchPublicProfile]);

  let skills = [];
  if (profile?.skills) {
    try {
      const parsed = typeof profile.skills === 'string' ? JSON.parse(profile.skills) : profile.skills;
      skills = Array.isArray(parsed) ? parsed : [];
    } catch {
      skills = [];
    }
  }

  const githubHref = safeExternalUrl(profile?.github_url);
  const portfolioHref = safeExternalUrl(profile?.portfolio_url);

  const availability = AVAILABILITY_MAP[profile?.availability] || AVAILABILITY_MAP.available;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content profile-card-modal" onClick={e => e.stopPropagation()}>
        {/* Close */}
        <button className="close-btn profile-card-close" onClick={onClose}>×</button>

        {loadingProfile ? (
          <div className="profile-card-loading">
            <div className="profile-loading-spinner" />
            <span>Loading profile…</span>
          </div>
        ) : !profile ? (
          <div className="profile-card-loading">
            <span>Profile not available</span>
          </div>
        ) : (
          <>
            {/* Hero Section */}
            <div className="profile-card-hero">
              <div className="profile-card-avatar">
                <img src={resolveAssetUrl(profile.avatar_url, '/dev-avatar.png')} alt={profile.name} />
                <span
                  className="availability-dot availability-dot-lg"
                  style={{ background: availability.color }}
                  title={availability.label}
                />
              </div>
              <h3 className="profile-card-name">{profile.name}</h3>
              {profile.headline && (
                <p className="profile-card-headline">{profile.headline}</p>
              )}
              <span
                className="profile-availability-badge"
                style={{ color: availability.color, background: availability.bg }}
              >
                <span className="avail-dot-sm" style={{ background: availability.color }} />
                {availability.label}
              </span>
            </div>

            {/* Bio */}
            {profile.bio && (
              <div className="profile-card-section">
                <p className="profile-card-bio">{profile.bio}</p>
              </div>
            )}

            {/* Skills */}
            {skills.length > 0 && (
              <div className="profile-card-section">
                <div className="profile-card-label">Skills</div>
                <div className="profile-skills-list">
                  {skills.map(skill => (
                    <span key={skill} className="profile-skill-tag profile-skill-readonly">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Details Grid */}
            <div className="profile-card-details">
              {profile.hourly_rate && (
                <div className="profile-detail-item">
                  <DollarSign size={14} />
                  <span>{profile.hourly_rate}</span>
                </div>
              )}
              {profile.contact_email && (
                <div className="profile-detail-item">
                  <Mail size={14} />
                  <a href={`mailto:${profile.contact_email}`}>{profile.contact_email}</a>
                </div>
              )}
              {githubHref && (
                <div className="profile-detail-item">
                  <GitFork size={14} />
                  <a href={githubHref} target="_blank" rel="noopener noreferrer">
                    GitHub <ExternalLink size={10} />
                  </a>
                </div>
              )}
              {portfolioHref && (
                <div className="profile-detail-item">
                  <Globe size={14} />
                  <a href={portfolioHref} target="_blank" rel="noopener noreferrer">
                    Portfolio <ExternalLink size={10} />
                  </a>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
