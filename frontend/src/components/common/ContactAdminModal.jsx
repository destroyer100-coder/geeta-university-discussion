import React, { useState, useEffect } from 'react';
import { authApi } from '../../services/api';
import { Icon } from './Icons';

export const ContactAdminModal = ({
  isOpen,
  onClose,
  defaultType = 'password_reset',
  defaultEmail = '',
}) => {
  const [email, setEmail] = useState(defaultEmail);
  const [type, setType] = useState(defaultType);
  const [requestedValue, setRequestedValue] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setEmail(defaultEmail || '');
      setType(defaultType || 'password_reset');
      setRequestedValue('');
      setMessage('');
      setFeedback(null);
    }
  }, [isOpen, defaultEmail, defaultType]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await authApi.contactAdmin({
        email: email.trim(),
        type,
        requestedValue: requestedValue.trim(),
        message: message.trim(),
      });
      if (res.success) {
        setFeedback({
          type: 'success',
          text: res.message || 'Your message has been sent to Platform Admin.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Could not submit request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: '460px',
          width: '100%',
          padding: '22px',
          margin: 'auto',
          borderRadius: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="shieldCheck" size={18} color="var(--primary-text, var(--primary))" />
            <h3 style={{ fontSize: '1.08rem', fontWeight: 800, margin: 0 }}>
              Contact Platform Admin
            </h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
          Having trouble signing in, creating an account, or need your email/password updated? Send a request directly to Platform Admin.
        </p>

        {feedback && (
          <div
            role="status"
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              marginBottom: '12px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: feedback.type === 'success' ? 'var(--primary-light)' : '#fef2f2',
              border: `1px solid ${feedback.type === 'success' ? 'var(--primary-border)' : '#fecaca'}`,
              color: feedback.type === 'success' ? 'var(--primary-text, var(--primary))' : '#b91c1c',
            }}
          >
            {feedback.text}
          </div>
        )}

        {feedback?.type === 'success' ? (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Your Email *</label>
              <input
                type="email"
                className="form-control"
                placeholder="e.g. name@geetauniversity.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Issue Type</label>
              <select
                className="form-control"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="password_reset">Forgot / Reset Password</option>
                <option value="email_change">Change Registered Email</option>
                <option value="role_upgrade">Request Faculty / Account Role</option>
                <option value="other">Sign Up / Login Issue (Other)</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Requested Value (optional)</label>
              <input
                type="text"
                className="form-control"
                placeholder={
                  type === 'email_change'
                    ? 'New email address'
                    : 'Your name / Roll No. / Department'
                }
                value={requestedValue}
                onChange={(e) => setRequestedValue(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label">Describe Your Problem *</label>
              <textarea
                rows={3}
                maxLength={1000}
                className="form-control"
                placeholder="Explain the problem so Platform Admin can help..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send to Admin'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
