import React, { useState, useEffect } from 'react';
import { reportsApi } from '../../services/api';
import { Icon } from './Icons';

const REPORT_REASONS = [
  'Spam or misleading content',
  'Harassment, hate, or disrespect',
  'Inappropriate or unsafe content',
  'Academic dishonesty or leaked exam material',
  'Off-topic or duplicate',
  'Other',
];

export const ReportModal = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetLabel = 'this item',
}) => {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setReason(REPORT_REASONS[0]);
      setDetails('');
      setFeedback(null);
    }
  }, [isOpen, targetId, targetType]);

  if (!isOpen || !targetId) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await reportsApi.create({
        targetType,
        targetId,
        reason,
        details: details.trim(),
      });
      if (res.success) {
        setFeedback({
          type: 'success',
          text: res.message || 'Report submitted for moderator & admin review.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Could not submit report.',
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
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="flag" size={18} color="#ef4444" />
            <h3 style={{ fontSize: '1.08rem', fontWeight: 800, margin: 0 }}>
              Report {targetType}
            </h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close report modal">
            <Icon name="x" size={18} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
          You are reporting <strong>{targetLabel}</strong>. Reports are reviewed by community moderators and Platform Admin.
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
            <div className="form-group" style={{ marginBottom: '12px' }}>
              <label className="form-label">Reason</label>
              <select
                className="form-control"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {REPORT_REASONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label">Additional Details (optional)</label>
              <textarea
                rows={3}
                maxLength={1000}
                className="form-control"
                placeholder="Describe what happened so moderators can review faster..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger btn-sm" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
