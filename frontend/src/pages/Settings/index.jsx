import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Edit3,
  GraduationCap,
  Lock,
  Monitor,
  Moon,
  Palette,
  Plus,
  Settings as SettingsIcon,
  Shield,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usersApi, communitiesApi, reportsApi, platformApi } from '../../services/api';
import { readAndCompressAvatar } from '../../utils/imageUpload';
import {
  DEFAULT_APPEARANCE,
  THEME_PRESETS,
  applyAppearance,
  loadAppearance,
  saveAppearance,
} from '../../utils/appearance';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Management & Commerce',
  'Pharmacy & Health Sciences',
];

const YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate / Research',
  'Faculty',
  'Alumni',
  'Not a Student',
];

const TABS = [
  { id: 'account', label: 'Account Settings', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'communities', label: 'Manage Communities', icon: Users },
  { id: 'moderation', label: 'Moderation & Rules', icon: Shield },
];

const ToggleSwitch = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    style={{
      width: 44,
      height: 24,
      borderRadius: 999,
      border: 'none',
      padding: 2,
      background: checked ? 'var(--primary)' : '#cbd5e1',
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: checked ? 'flex-end' : 'flex-start',
      transition: 'background-color 160ms ease',
      flexShrink: 0,
    }}
  >
    <span
      style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        background: '#ffffff',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
      }}
    />
  </button>
);

export const SettingsPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === requestedTab) ? requestedTab : 'account';

  // Account Settings State
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || DEPARTMENTS[0]);
  const [year, setYear] = useState(user?.year || '3rd Year');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const avatarInputRef = useRef(null);

  // Appearance State
  const [appearance, setAppearance] = useState(() => loadAppearance());
  const [appearanceSaved, setAppearanceSaved] = useState(false);

  // Communities & Moderation State
  const [communities, setCommunities] = useState([]);
  const [communitiesFilter, setCommunitiesFilter] = useState('all'); // 'all' | 'joined' | 'managed'
  const [loadingCommunities, setLoadingCommunities] = useState(false);
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [adminRequests, setAdminRequests] = useState([]);
  const [reqType, setReqType] = useState('email_change');
  const [reqValue, setReqValue] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [communityRules, setCommunityRules] = useState([
    'Maintain respectful academic discourse across all departments and clubs.',
    'Only attach approved study files (PDF, DOC, DOCX, ZIP up to 10 MB) or verified images.',
    'Do not share copyrighted exam leaks, spam, or personal contact details publicly.',
    'Community moderators and faculty heads enforce community-specific posting policies.',
  ]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setDepartment(user.department || DEPARTMENTS[0]);
      setYear(user.year || '3rd Year');
      setBio(user.bio || '');
      setAvatar(user.avatar || '');
    }
  }, [user]);

  const loadCommunities = async () => {
    setLoadingCommunities(true);
    try {
      const res = await communitiesApi.getAll();
      if (res?.success) setCommunities(res.data || []);
    } catch {}
    setLoadingCommunities(false);
  };

  const loadReports = async () => {
    if (!user) return;
    setLoadingReports(true);
    try {
      const res = await reportsApi.getAll();
      if (res?.success) setReports(res.data || []);
    } catch {
      setReports([]);
    }
    setLoadingReports(false);
  };

  const loadAdminRequests = async () => {
    if (!user) return;
    try {
      const res = await usersApi.getAdminRequests();
      if (res?.success) setAdminRequests(res.data || []);
    } catch {}
  };

  useEffect(() => {
    if (activeTab === 'account' && user) {
      loadAdminRequests();
    }
    if (activeTab === 'communities' || activeTab === 'moderation') {
      loadCommunities();
    }
    if (activeTab === 'moderation') {
      loadReports();
      platformApi.getPublicConfig()
        .then((res) => {
          if (res?.success && Array.isArray(res.data?.communityRules) && res.data.communityRules.length) {
            setCommunityRules(res.data.communityRules);
          }
        })
        .catch(() => {});
    }
  }, [activeTab, user]);

  const handleSubmitAdminRequest = async (e) => {
    e.preventDefault();
    setSubmittingRequest(true);
    setAccountStatus(null);
    try {
      const res = await usersApi.submitAdminRequest({
        type: reqType,
        requestedValue: reqValue,
        message: reqMessage,
      });
      if (res.success) {
        setAccountStatus({ type: 'success', text: res.message || 'Request submitted to Platform Admin.' });
        setReqValue('');
        setReqMessage('');
        loadAdminRequests();
      }
    } catch (err) {
      setAccountStatus({ type: 'error', text: err.message || 'Could not submit request.' });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const setTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSavingAccount(true);
    setAccountStatus(null);
    try {
      const res = await usersApi.updateProfile({
        name: name.trim(),
        department,
        year,
        bio: bio.trim(),
      });
      if (res.success) {
        setAccountStatus({ type: 'success', text: 'Account profile saved. Refreshing...' });
        setIsEditingAccount(false);
        setTimeout(() => window.location.reload(), 600);
      }
    } catch (err) {
      setAccountStatus({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setAccountStatus(null);

    try {
      const compressedDataUrl = await readAndCompressAvatar(file);
      const res = await usersApi.updateProfile({ avatar: compressedDataUrl });
      if (res.success) {
        setAvatar(res.data?.avatar || compressedDataUrl);
        setAccountStatus({ type: 'success', text: 'Profile photo updated! Refreshing...' });
        setTimeout(() => window.location.reload(), 600);
      }
    } catch (err) {
      setAccountStatus({ type: 'error', text: err.message || 'Failed to upload profile photo.' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setAccountStatus(null);
    try {
      const res = await usersApi.updateProfile({ avatar: '' });
      if (res.success) {
        setAvatar('');
        setAccountStatus({ type: 'success', text: 'Profile photo removed.' });
      }
    } catch (err) {
      setAccountStatus({ type: 'error', text: err.message || 'Failed to remove profile photo.' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirmation = window.prompt(
      'Type "DELETE" to permanently delete and anonymize your account:'
    );
    if (confirmation !== 'DELETE') return;
    try {
      const res = await usersApi.deleteAccount();
      if (res.success) {
        logout();
        navigate('/');
      }
    } catch (err) {
      setAccountStatus({ type: 'error', text: err.message || 'Failed to delete account.' });
    }
  };

  const updateAppearanceDraft = (patch) => {
    const next = { ...appearance, ...patch };
    setAppearance(next);
    applyAppearance(next);
    setAppearanceSaved(false);
  };

  const handleSaveAppearance = () => {
    saveAppearance(appearance);
    setAppearanceSaved(true);
  };

  const handleResetAppearance = () => {
    const reset = saveAppearance(DEFAULT_APPEARANCE);
    setAppearance(reset);
    setAppearanceSaved(true);
  };

  const handleCommunityMembership = async (comm) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const isJoined = comm.currentUserMembership?.status === 'active';
    try {
      if (isJoined) {
        await communitiesApi.leave(comm._id);
      } else {
        await communitiesApi.join(comm._id);
      }
      loadCommunities();
    } catch (err) {
      alert(err.message || 'Community action failed');
    }
  };

  const handleReviewReport = async (reportId, status) => {
    try {
      const res = await reportsApi.updateStatus(reportId, status);
      if (res.success) {
        setReports((prev) => prev.map((r) => (r._id === reportId ? res.data : r)));
      }
    } catch (err) {
      alert(err.message || 'Failed to update report status');
    }
  };

  const filteredCommunities = communities.filter((c) => {
    if (communitiesFilter === 'joined') {
      return c.currentUserMembership?.status === 'active';
    }
    if (communitiesFilter === 'managed') {
      return Boolean(c.canModerate) || (user && c.owner?._id === user._id);
    }
    return true;
  });

  const moderatedCommunities = communities.filter(
    (c) => Boolean(c.canModerate) || (user && c.owner?._id === user._id)
  );

  return (
    <div>
      {/* Page Banner (PDF Pages 16-19) */}
      <div className="gu-page-banner">
        <div className="gu-page-banner-bg" />
        <div className="gu-page-banner-content">
          <div className="gu-page-banner-icon" style={{ background: '#fef3c7', borderColor: '#fde68a', color: '#d97706' }}>
            <SettingsIcon size={24} />
          </div>
          <div>
            <h1 className="gu-page-banner-title">Settings</h1>
            <p className="gu-page-banner-sub">
              Manage your account, appearance, communities and moderation tools.
            </p>
          </div>
        </div>
      </div>

      {/* Two-Column Settings Shell (PDF Pages 16-19) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(210px, 240px) minmax(0, 1fr)',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Settings Sidebar */}
        <div className="card" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {TABS.map(({ id, label, icon: TabIcon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    background: isActive ? 'var(--primary-light)' : 'transparent',
                    color: isActive ? 'var(--primary-text, var(--primary))' : 'var(--text-secondary)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.88rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <TabIcon size={17} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Panel Content */}
        <div className="card" style={{ padding: '24px' }}>
          {/* TAB 1: ACCOUNT SETTINGS (PDF Pages 16 & 19) */}
          {activeTab === 'account' && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px' }}>
                Account Settings
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Update your profile, personal details and university information.
              </p>

              {!user ? (
                <div style={{ padding: '28px', borderRadius: '14px', background: 'var(--bg-muted)', textAlign: 'center' }}>
                  <p style={{ marginBottom: '14px', color: 'var(--text-secondary)' }}>
                    Sign in with your Geeta University account to view and edit your account settings.
                  </p>
                  <Link to="/login" className="btn btn-primary">
                    Sign In
                  </Link>
                </div>
              ) : (
                <>
                  {accountStatus && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        marginBottom: '16px',
                        fontSize: '0.84rem',
                        background: accountStatus.type === 'success' ? '#ecfdf5' : '#fef2f2',
                        border: `1px solid ${accountStatus.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                        color: accountStatus.type === 'success' ? '#065f46' : '#b91c1c',
                      }}
                    >
                      {accountStatus.text}
                    </div>
                  )}

                  {/* Hidden Avatar Upload Input */}
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.gif,.webp,image/*"
                    style={{ display: 'none' }}
                    onChange={handleAvatarUpload}
                  />

                  {/* Profile Details Card (PDF Page 16) */}
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-muted)',
                      marginBottom: '16px',
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <User size={15} color="var(--primary-text, var(--primary))" />
                      <span>Profile Details</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <img
                          src={
                            avatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || 'User')}`
                          }
                          alt={user.name}
                          style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-border)' }}
                        />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{user.name}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {user.department || 'Geeta University'} {user.year ? `• ${user.year}` : ''}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--primary-text, var(--primary))', fontWeight: 600 }}>
                            Geeta University
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setIsEditingAccount((prev) => !prev)}
                        >
                          <Edit3 size={14} />
                          <span>{isEditingAccount ? 'Close Editor' : 'Edit Profile'}</span>
                        </button>
                        <Link to="/profile/me" className="btn btn-secondary btn-sm">
                          View Profile
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Personal Information & University Information Overview Cards (PDF Page 16) */}
                  {!isEditingAccount ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                      <div style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <strong style={{ fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <User size={15} color="var(--primary)" /> Personal Information
                          </strong>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsEditingAccount(true)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                            <Edit3 size={12} /> Edit
                          </button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', rowGap: '8px', fontSize: '0.82rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Full Name</span>
                          <strong>{user.name}</strong>
                          <span style={{ color: 'var(--text-muted)' }}>Email</span>
                          <div>
                            <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              {user.email}
                              <span className="badge badge-muted" style={{ fontSize: '0.68rem', gap: '4px' }}>
                                <Lock size={10} /> Locked
                              </span>
                            </strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              Cannot be changed after login. Contact Platform Admin for updates.
                            </div>
                          </div>
                          <span style={{ color: 'var(--text-muted)' }}>Bio</span>
                          <span>{user.bio || 'No bio added yet.'}</span>
                        </div>
                      </div>

                      <div style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <strong style={{ fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <GraduationCap size={15} color="var(--primary)" /> University Information
                          </strong>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsEditingAccount(true)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                            <Edit3 size={12} /> Edit
                          </button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', rowGap: '8px', fontSize: '0.82rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>University</span>
                          <strong>Geeta University</strong>
                          <span style={{ color: 'var(--text-muted)' }}>Program</span>
                          <strong>{user.department || 'Computer Science & Engineering'}</strong>
                          <span style={{ color: 'var(--text-muted)' }}>Current Year</span>
                          <strong>{user.year || '3rd Year'}</strong>
                          <span style={{ color: 'var(--text-muted)' }}>Role</span>
                          <strong style={{ textTransform: 'capitalize' }}>{user.role || 'student'}</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Inline Edit Form (PDF Page 19) */
                    <form onSubmit={handleSaveAccount} style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--border-color)', marginBottom: '16px' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '12px' }}>Basic Information</div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                        <div className="form-group">
                          <label className="form-label" htmlFor="settings-name">Full Name *</label>
                          <input
                            id="settings-name"
                            type="text"
                            className="form-control"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label" htmlFor="settings-email" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Lock size={13} />
                            <span>University Email (Locked)</span>
                          </label>
                          <input
                            id="settings-email"
                            type="email"
                            className="form-control"
                            value={user.email}
                            disabled
                            readOnly
                            style={{ opacity: 0.78, cursor: 'not-allowed' }}
                          />
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                            Email cannot be changed after registration. Contact Platform Admin to request an email change.
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label" htmlFor="settings-dept">Program / Department</label>
                          <select
                            id="settings-dept"
                            className="form-control"
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label" htmlFor="settings-year">Year</label>
                          <select
                            id="settings-year"
                            className="form-control"
                            value={year}
                            onChange={(e) => setYear(e.target.value)}
                          >
                            {YEARS.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Profile Photo</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '12px', borderRadius: '10px', background: 'var(--bg-muted)', border: '1px solid var(--border-color)' }}>
                          <img
                            src={
                              avatar ||
                              `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || 'User')}`
                            }
                            alt={user.name}
                            style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => avatarInputRef.current?.click()}
                              disabled={uploadingAvatar}
                            >
                              <Upload size={14} />
                              <span>{uploadingAvatar ? 'Uploading...' : 'Upload New Photo'}</span>
                            </button>
                            {avatar && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={handleRemoveAvatar}
                                disabled={uploadingAvatar}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            JPG, PNG, GIF or WebP • Max 10 MB
                          </span>
                        </div>
                      </div>

                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <label className="form-label" htmlFor="settings-bio">Bio</label>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {bio.length} / 200
                          </span>
                        </div>
                        <textarea
                          id="settings-bio"
                          rows={3}
                          maxLength={200}
                          className="form-control"
                          placeholder="Share your academic interests, skills, or clubs..."
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                        <button type="submit" className="btn btn-primary" disabled={savingAccount}>
                          <Check size={16} />
                          <span>{savingAccount ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setIsEditingAccount(false);
                            setName(user.name || '');
                            setDepartment(user.department || DEPARTMENTS[0]);
                            setYear(user.year || '3rd Year');
                            setBio(user.bio || '');
                            setAvatar(user.avatar || '');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Account Shortcuts + Danger Zone (PDF Page 16) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
                    <div style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '10px' }}>Account Shortcuts</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <button type="button" className="gu-side-row-link" onClick={() => setTab('appearance')}>
                          <span>🎨 Customize Appearance</span>
                          <ChevronRight size={15} />
                        </button>
                        <button type="button" className="gu-side-row-link" onClick={() => setTab('communities')}>
                          <span>👥 Manage Communities</span>
                          <ChevronRight size={15} />
                        </button>
                        <button type="button" className="gu-side-row-link" onClick={() => setTab('moderation')}>
                          <span>🛡️ Moderation &amp; Rules</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '16px',
                        borderRadius: '14px',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '4px' }}>
                        Contact Platform Admin
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                        Need to update your locked email, request Faculty role verification, or get account help?
                      </p>
                      <form onSubmit={handleSubmitAdminRequest} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <select
                          className="form-control"
                          value={reqType}
                          onChange={(e) => setReqType(e.target.value)}
                        >
                          <option value="email_change">Change University Email</option>
                          <option value="role_upgrade">Request Faculty Role</option>
                          <option value="password_reset">Password / Login Help</option>
                          <option value="other">Other Account Request</option>
                        </select>
                        <input
                          type="text"
                          className="form-control"
                          placeholder={
                            reqType === 'email_change'
                              ? 'New email (e.g. name@geetauniversity.edu.in)'
                              : reqType === 'role_upgrade'
                                ? 'faculty'
                                : 'Subject / requested change (optional)'
                          }
                          value={reqValue}
                          onChange={(e) => setReqValue(e.target.value)}
                        />
                        <textarea
                          rows={2}
                          className="form-control"
                          placeholder="Reason or details for Platform Admin..."
                          value={reqMessage}
                          onChange={(e) => setReqMessage(e.target.value)}
                        />
                        <button type="submit" className="btn btn-primary btn-sm" disabled={submittingRequest} style={{ alignSelf: 'flex-start' }}>
                          {submittingRequest ? 'Submitting...' : 'Submit Request to Admin'}
                        </button>
                      </form>

                      {adminRequests.length > 0 && (
                        <div style={{ marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>Recent Requests</div>
                          {adminRequests.slice(0, 3).map((item) => (
                            <div key={item._id} style={{ fontSize: '0.78rem', display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                              <span>{item.type.replace('_', ' ')}{item.requestedValue ? ` (${item.requestedValue})` : ''}</span>
                              <span className={`badge ${item.status === 'pending' ? 'badge-warning' : item.status === 'approved' ? 'badge-success' : 'badge-danger'}`} style={{ textTransform: 'capitalize' }}>
                                {item.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      className="gu-danger-box"
                      style={{
                        padding: '16px',
                        borderRadius: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '4px' }}>
                          Danger Zone
                        </div>
                        <div className="gu-danger-sub" style={{ fontSize: '0.8rem' }}>
                          Irreversible action: permanently anonymizes your profile and disables login.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm gu-danger-btn"
                        onClick={handleDeleteAccount}
                        style={{ alignSelf: 'flex-start', fontWeight: 700 }}
                      >
                        <Trash2 size={14} />
                        <span>Delete Account</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: APPEARANCE (PDF Page 17) */}
          {activeTab === 'appearance' && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px' }}>
                Appearance
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Customize the look and feel of your forum experience.
              </p>

              {/* Theme Color Swatches with Wave Preview */}
              <div style={{ marginBottom: '22px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '4px' }}>
                  Theme Color
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                  Choose your preferred accent color. It will update across the entire platform.
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '10px' }}>
                  {Object.values(THEME_PRESETS).map((preset) => {
                    const selected = appearance.themeColor === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateAppearanceDraft({ themeColor: preset.id })}
                        style={{
                          padding: '10px 10px 0',
                          borderRadius: '12px',
                          border: selected ? `2px solid ${preset.primary}` : '1px solid var(--border-color)',
                          background: selected ? preset.primaryLight : 'var(--bg-card)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          <span
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: '50%',
                              border: `2px solid ${preset.primary}`,
                              background: selected ? preset.primary : 'transparent',
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <span>{preset.label}</span>
                        </div>
                        <svg viewBox="0 0 120 26" preserveAspectRatio="none" style={{ width: 'calc(100% + 20px)', marginLeft: '-10px', height: 26, display: 'block' }}>
                          <path
                            d="M0,12 C35,2 75,20 120,6 L120,26 L0,26 Z"
                            fill={preset.primary}
                          />
                          <path
                            d="M0,18 C40,10 80,24 120,12 L120,26 L0,26 Z"
                            fill={preset.focus}
                            opacity="0.55"
                          />
                        </svg>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Display Mode */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', padding: '14px 0', borderTop: '1px solid var(--border-color)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Display Mode</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Choose how the platform looks for you.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ].map(({ id, label, icon: ModeIcon }) => (
                    <button
                      key={id}
                      type="button"
                      className={`btn btn-sm ${appearance.displayMode === id ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearanceDraft({ displayMode: id })}
                    >
                      <ModeIcon size={14} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', padding: '14px 0', borderTop: '1px solid var(--border-color)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Font Size</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Adjust text size for better readability.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['small', 'medium', 'large'].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`btn btn-sm ${appearance.fontSize === sz ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateAppearanceDraft({ fontSize: sz })}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact View & Animations Switches */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderTop: '1px solid var(--border-color)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Compact View</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Show more content in less space (denser layout).
                  </div>
                </div>
                <ToggleSwitch
                  checked={Boolean(appearance.compactView)}
                  onChange={(val) => updateAppearanceDraft({ compactView: val })}
                  label="Compact View"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderTop: '1px solid var(--border-color)', marginBottom: '18px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Animations</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Enable smooth transitions and interface animations.
                  </div>
                </div>
                <ToggleSwitch
                  checked={appearance.animations !== false}
                  onChange={(val) => updateAppearanceDraft({ animations: val })}
                  label="Animations"
                />
              </div>

              {appearanceSaved && (
                <div style={{ padding: '8px 12px', borderRadius: '8px', background: '#ecfdf5', color: '#065f46', fontSize: '0.82rem', marginBottom: '12px' }}>
                  Appearance preferences saved.
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-primary" onClick={handleSaveAppearance}>
                  <Check size={16} />
                  <span>Save Changes</span>
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleResetAppearance}>
                  Cancel / Reset
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: MANAGE COMMUNITIES */}
          {activeTab === 'communities' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px' }}>
                    Manage Communities
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Join, leave, or configure communities you belong to.
                  </p>
                </div>
                {user && (
                  <Link to="/communities/create" className="btn btn-primary btn-sm">
                    <Plus size={15} />
                    <span>Create Community</span>
                  </Link>
                )}
              </div>

              <div className="gu-pill-tabs">
                {[
                  { id: 'all', label: `All (${communities.length})` },
                  { id: 'joined', label: 'Joined' },
                  { id: 'managed', label: 'Managed by Me' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`gu-pill-tab ${communitiesFilter === f.id ? 'active' : ''}`}
                    onClick={() => setCommunitiesFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {loadingCommunities ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading communities...
                </div>
              ) : filteredCommunities.length === 0 ? (
                <div style={{ padding: '28px', textAlign: 'center', background: 'var(--bg-muted)', borderRadius: '12px', color: 'var(--text-muted)' }}>
                  No communities match this filter yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {filteredCommunities.map((comm) => {
                    const isJoined = comm.currentUserMembership?.status === 'active';
                    const isModOrOwner = Boolean(comm.canModerate) || (user && comm.owner?._id === user._id);
                    const slugOrId = comm.slug || comm._id;
                    return (
                      <div
                        key={comm._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '12px',
                          padding: '14px',
                          borderRadius: '12px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <Link to={`/communities/${slugOrId}`} style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                              {comm.name}
                            </Link>
                            <span className="badge badge-muted">{comm.category || 'General'}</span>
                            {isModOrOwner && <span className="badge badge-primary">Moderator / Head</span>}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                            {comm.memberCount || 0} members • {comm.postCount || 0} discussions
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <Link to={`/communities/${slugOrId}`} className="btn btn-secondary btn-sm">
                            Open
                          </Link>
                          {!isModOrOwner && (
                            <button
                              type="button"
                              className={`btn btn-sm ${isJoined ? 'btn-outline' : 'btn-primary'}`}
                              onClick={() => handleCommunityMembership(comm)}
                            >
                              {isJoined ? 'Leave' : 'Join'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MODERATION & RULES */}
          {activeTab === 'moderation' && (
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px' }}>
                Moderation &amp; Rules
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Review reported content, access community moderation panels, and review university conduct guidelines.
              </p>

              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '10px' }}>
                  Communities You Moderate
                </h3>
                {moderatedCommunities.length === 0 ? (
                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--bg-muted)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    You are not currently a moderator or head of any community.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    {moderatedCommunities.map((c) => (
                      <Link
                        key={c._id}
                        to={`/communities/${c.slug || c._id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <Shield size={14} />
                        <span>{c.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '10px' }}>
                  Moderation Reports Queue
                </h3>
                {!user ? (
                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--bg-muted)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Sign in as a moderator, faculty member, or admin to view moderation reports.
                  </div>
                ) : loadingReports ? (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading reports...</div>
                ) : reports.length === 0 ? (
                  <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--bg-muted)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    No reports in your moderation queue.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {reports.map((report) => (
                      <div
                        key={report._id}
                        style={{
                          padding: '14px',
                          borderRadius: '12px',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span className="badge badge-warning" style={{ textTransform: 'capitalize' }}>
                              {report.status}
                            </span>
                            <strong style={{ fontSize: '0.88rem' }}>
                              {report.targetType?.toUpperCase()} — {report.reason}
                            </strong>
                          </div>
                          {report.details && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {report.details}
                            </div>
                          )}
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                            Reported by {report.reporter?.name || 'Member'} • {new Date(report.createdAt).toLocaleString()}
                          </div>
                        </div>

                        {report.status === 'pending' && (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleReviewReport(report._id, 'resolved')}
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleReviewReport(report._id, 'dismissed')}
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--primary-light)', border: '1px solid var(--primary-border)' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-text, var(--primary))', marginBottom: '8px' }}>
                  Geeta University Community Rules
                </h3>
                <ul style={{ paddingLeft: '18px', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {communityRules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
