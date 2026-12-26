import React, { useState } from 'react';
import { Zap, Check, Sparkles, X } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assets';
import './PricingModal.css';

const plans = [
  {
    id: 'basic',
    name: 'Basic',
    price: '฿0',
    description: 'Perfect for solo freelancers.',
    features: [
      '1 Active Project',
      '1 Guest Seat',
      '20 AI Translations / Day',
    ],
    isFree: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '฿289',
    description: 'For developers managing multiple clients.',
    features: [
      'Unlimited Projects',
      'Unlimited Stakeholders',
      'Unlimited AI Translations',
    ],
    recommended: true,
  },
];

export default function PricingModal({ isOpen, onClose }) {
  const [selectedPlan, setSelectedPlan] = useState('pro');

  if (!isOpen) return null;

  const handleConfirm = () => {
    // UI-only — no enforcement logic
    onClose();
  };

  return (
    <div className="pricing-overlay" onClick={onClose}>
      <div className="pricing-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close */}
        <button className="pricing-close-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>

        {/* Header */}
        <div className="pricing-modal-header">
          <div className="pricing-title-row">
            <img src={resolveAssetUrl('/logofinal.png')} alt="WhatDevSaid Logo" className="pricing-title-icon" style={{ height: '48px', width: 'auto' }} />
            <h2>Choose Your Plan</h2>
          </div>
          <p className="pricing-subtitle">
            Select the perfect plan for your needs. Upgrade or downgrade at any time.
          </p>
        </div>

        {/* Plan Cards */}
        <div className="pricing-plans">
          {plans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              className={`pricing-plan-card ${selectedPlan === plan.id ? 'selected' : ''} ${plan.recommended ? 'recommended' : ''}`}
              onClick={() => setSelectedPlan(plan.id)}
            >
              {/* Selected indicator */}
              {selectedPlan === plan.id && (
                <span className="pricing-selected-badge">
                  <Check size={10} />
                </span>
              )}

              {/* Recommended tag */}
              {plan.recommended && (
                <span className="pricing-rec-tag">
                  <Sparkles size={10} /> Recommended
                </span>
              )}

              <div className="pricing-plan-top">
                <div className="pricing-plan-info">
                  <h3>{plan.name}</h3>
                  <p>{plan.description}</p>
                </div>
                <div className="pricing-plan-price">
                  <span className="pricing-amount">{plan.price}</span>
                  <span className="pricing-period">/mo</span>
                </div>
              </div>

              <ul className="pricing-features">
                {plan.features.map((feature, i) => (
                  <li key={i}>
                    <Check size={14} className="pricing-check-icon" />
                    {feature}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="pricing-modal-footer">
          <button className="btn-primary pricing-confirm-btn" onClick={handleConfirm}>
            {selectedPlan === 'basic' ? 'Continue with Basic' : 'Upgrade to Pro'}
          </button>
          <button className="pricing-cancel-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
