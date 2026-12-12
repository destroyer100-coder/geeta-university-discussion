import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ContactAdminModal } from '../../components/common/ContactAdminModal';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Computer Science & Engineering',
    year: '1st Year',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showContactAdmin, setShowContactAdmin] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await register(formData);
      if (res.success && res.verificationRequired) {
        navigate(`/verify-email?email=${encodeURIComponent(formData.email.trim())}`, { state: { notice: res.message || 'Check your university inbox for a verification link.' } });
      } else if (res.success) {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: '540px', padding: '22px 26px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', padding: '6px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <img src="/geeta-logo.png" alt="Geeta University Crest" style={{ width: '32px', height: '36px', objectFit: 'contain' }} />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.04 }}>
              <span style={{ fontSize: '1rem', fontWeight: 900, letterSpacing: '0.04em', color: '#e06d22' }}>GEETA</span>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', color: '#1e356b' }}>UNIVERSITY</span>
              <span style={{ fontSize: '0.58rem', fontWeight: 700, color: '#e06d22', marginTop: '1px' }}>Panipat, Delhi NCR, INDIA</span>
            </div>
          </div>
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, textAlign: 'center', marginBottom: '3px' }}>
          Create University Account
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '14px' }}>
          Join Geeta University Discussion Community
        </p>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '9px 11px', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', marginBottom: '12px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: '11px' }}>
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Priyanshu Sharma"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '11px' }}>
              <label className="form-label">University Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="e.g. priyanshu@geetauniversity.edu.in"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '11px' }}>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="At least 8 characters"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                style={{ paddingRight: '40px' }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px',
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '14px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Department</label>
              <select
                className="form-control"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              >
                <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Management & Commerce">Management & Commerce</option>
                <option value="Pharmacy & Health Sciences">Pharmacy & Health Sciences</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Academic Year / Role</label>
              <select
                className="form-control"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate / Research">Postgraduate / Research</option>
                <option value="Faculty">Faculty / Staff</option>
                <option value="Alumni">Alumni</option>
                <option value="Not a Student">Not a Student (General Member)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '10px' }} disabled={loading}>
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '0.84rem' }}>
          Already registered? <Link to="/login" style={{ color: 'var(--primary-text, var(--primary))', fontWeight: 600 }}>Sign In</Link>
          <div style={{ marginTop: '6px' }}>
            <button
              type="button"
              onClick={() => setShowContactAdmin(true)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--primary-text, var(--primary))',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Problem creating an account? Contact Platform Admin
            </button>
          </div>
        </div>
      </div>

      <ContactAdminModal
        isOpen={showContactAdmin}
        onClose={() => setShowContactAdmin(false)}
        defaultType="other"
        defaultEmail={formData.email}
      />
    </div>
  );
};
