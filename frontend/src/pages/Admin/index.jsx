import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Archive,
  Calendar,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Key,
  Lock,
  Megaphone,
  MessageSquare,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import './Admin.css';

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
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'requests', label: 'Support Requests', icon: MessageSquare, badgeKey: 'pendingRequests' },
  { id: 'communities', label: 'Communities', icon: Shield },
  { id: 'moderation', label: 'Reports & Posts', icon: Flag, badgeKey: 'pendingReports' },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'platform', label: 'Broadcast, Rules & Logs', icon: Megaphone },
];

export const AdminPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState(null);

  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Users tab
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('active');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(true);
  const [showEditPwd, setShowEditPwd] = useState(true);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    department: DEPARTMENTS[0],
    year: '1st Year',
  });
  const [editingUser, setEditingUser] = useState(null);
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    role: 'student',
    department: DEPARTMENTS[0],
    year: '1st Year',
    verified: true,
    newPassword: '',
    isSuspended: false,
    suspendedReason: '',
  });

  // Support Requests tab
  const [requests, setRequests] = useState([]);
  const [requestStatusFilter, setRequestStatusFilter] = useState('pending');
  const [requestNotes, setRequestNotes] = useState({});
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Communities tab
  const [communities, setCommunities] = useState([]);
  const [communitySearch, setCommunitySearch] = useState('');
  const [ownerCandidates, setOwnerCandidates] = useState([]);
  const [ownerSelection, setOwnerSelection] = useState({});
  const [loadingCommunities, setLoadingCommunities] = useState(false);

  // Reports & Posts tab
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState('pending');
  const [posts, setPosts] = useState([]);
  const [postSearch, setPostSearch] = useState('');
  const [loadingModeration, setLoadingModeration] = useState(false);

  // Events tab
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Platform tab (Broadcast, Rules, Audit Logs)
  const [broadcastForm, setBroadcastForm] = useState({
    title: 'Platform Announcement',
    audience: 'all',
    message: '',
  });
  const [configForm, setConfigForm] = useState({
    announcementEnabled: false,
    announcementTitle: '',
    announcementText: '',
    announcementTone: 'info',
    rulesText: '',
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingPlatform, setLoadingPlatform] = useState(false);

  const notify = (type, message) => {
    setFeedback({ type, message });
  };

  const loadOverview = async () => {
    setLoadingOverview(true);
    try {
      const res = await adminApi.getOverview();
      if (res?.success) setOverview(res.data);
    } catch (err) {
      notify('error', err.message || 'Failed to load admin overview.');
    } finally {
      setLoadingOverview(false);
    }
  };

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await adminApi.getUsers({
        search: userSearch,
        role: userRoleFilter,
        status: userStatusFilter,
      });
      if (res?.success) setUsers(res.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load users.');
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadRequests = async () => {
    setLoadingRequests(true);
    try {
      const res = await adminApi.getRequests({ status: requestStatusFilter });
      if (res?.success) setRequests(res.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load support requests.');
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadCommunities = async () => {
    setLoadingCommunities(true);
    try {
      const [commRes, userRes] = await Promise.all([
        adminApi.getCommunities({ search: communitySearch }),
        adminApi.getUsers({ status: 'active' }),
      ]);
      if (commRes?.success) setCommunities(commRes.data || []);
      if (userRes?.success) setOwnerCandidates(userRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load communities.');
    } finally {
      setLoadingCommunities(false);
    }
  };

  const loadModeration = async () => {
    setLoadingModeration(true);
    try {
      const [repRes, postRes] = await Promise.all([
        adminApi.getReports({ status: reportFilter }),
        adminApi.getPosts({ search: postSearch }),
      ]);
      if (repRes?.success) setReports(repRes.data || []);
      if (postRes?.success) setPosts(postRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load moderation items.');
    } finally {
      setLoadingModeration(false);
    }
  };

  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await adminApi.getEvents();
      if (res?.success) setEvents(res.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load events.');
    } finally {
      setLoadingEvents(false);
    }
  };

  const loadPlatform = async () => {
    setLoadingPlatform(true);
    try {
      const [cfgRes, logsRes] = await Promise.all([
        adminApi.getConfig(),
        adminApi.getAuditLogs(),
      ]);
      if (cfgRes?.success && cfgRes.data) {
        setConfigForm({
          announcementEnabled: Boolean(cfgRes.data.announcementEnabled),
          announcementTitle: cfgRes.data.announcementTitle || '',
          announcementText: cfgRes.data.announcementText || '',
          announcementTone: cfgRes.data.announcementTone || 'info',
          rulesText: Array.isArray(cfgRes.data.communityRules)
            ? cfgRes.data.communityRules.join('\n')
            : '',
        });
      }
      if (logsRes?.success) setAuditLogs(logsRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load platform configuration.');
    } finally {
      setLoadingPlatform(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') return;
    loadOverview();
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    setFeedback(null);
    if (activeTab === 'overview') loadOverview();
    else if (activeTab === 'users') loadUsers();
    else if (activeTab === 'requests') loadRequests();
    else if (activeTab === 'communities') loadCommunities();
    else if (activeTab === 'moderation') loadModeration();
    else if (activeTab === 'events') loadEvents();
    else if (activeTab === 'platform') loadPlatform();
  }, [activeTab, user?.role]);

  useEffect(() => {
    if (user?.role === 'admin' && activeTab === 'users') loadUsers();
  }, [userRoleFilter, userStatusFilter]);

  useEffect(() => {
    if (user?.role === 'admin' && activeTab === 'requests') loadRequests();
  }, [requestStatusFilter]);

  useEffect(() => {
    if (user?.role === 'admin' && activeTab === 'moderation') loadModeration();
  }, [reportFilter]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="card" style={{ padding: '40px 24px', textAlign: 'center' }}>
        <Shield size={40} color="#f59e0b" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '6px' }}>
          Platform Admin Access Required
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
          This area is restricted to authorized Geeta University Platform Administrators.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    );
  }

  const stats = overview?.stats || {};

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let suffix = '';
    for (let i = 0; i < 8; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `GU@${suffix}`;
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const createdPwd = newUserForm.password;
      const res = await adminApi.createUser(newUserForm);
      if (res.success) {
        notify('success', `User ${res.data.email} created with password: ${createdPwd}`);
        setShowCreateUser(false);
        setNewUserForm({
          name: '',
          email: '',
          password: '',
          role: 'student',
          department: DEPARTMENTS[0],
          year: '1st Year',
        });
        loadUsers();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to create user.');
    }
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setEditUserForm({
      name: u.name || '',
      email: u.email || '',
      role: u.role || 'student',
      department: u.department || DEPARTMENTS[0],
      year: u.year || '1st Year',
      verified: Boolean(u.verified),
      newPassword: '',
      isSuspended: Boolean(u.isSuspended),
      suspendedReason: u.suspendedReason || '',
    });
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const payload = {
        name: editUserForm.name,
        email: editUserForm.email,
        role: editUserForm.role,
        department: editUserForm.department,
        year: editUserForm.year,
        verified: editUserForm.verified,
        isSuspended: editUserForm.isSuspended,
        suspendedReason: editUserForm.suspendedReason,
      };
      if (editUserForm.newPassword.trim()) {
        payload.newPassword = editUserForm.newPassword;
      }
      const res = await adminApi.updateUser(editingUser._id, payload);
      if (res.success) {
        notify(
          'success',
          payload.newPassword
            ? `Updated ${res.data.name}. New password set: ${payload.newPassword}`
            : `Updated ${res.data.name}.`
        );
        setEditingUser(null);
        loadUsers();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to update user.');
    }
  };

  const handleQuickRestore = async (targetUser) => {
    try {
      const res = await adminApi.updateUser(targetUser._id, { restoreDeleted: true });
      if (res.success) {
        notify('success', `Restored ${targetUser.name}.`);
        loadUsers();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to restore user.');
    }
  };

  const handleReviewRequest = async (reqItem, status, applyRequestedChange = false) => {
    try {
      const adminNote = requestNotes[reqItem._id] || '';
      const res = await adminApi.reviewRequest(reqItem._id, {
        status,
        adminNote,
        applyRequestedChange,
      });
      if (res.success) {
        notify('success', res.message || `Request ${status}.`);
        loadRequests();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to review request.');
    }
  };

  const handleTransferOwner = async (comm) => {
    const newOwnerId = ownerSelection[comm._id];
    if (!newOwnerId) {
      notify('error', 'Select a new owner first.');
      return;
    }
    try {
      const res = await adminApi.transferOwner(comm._id, newOwnerId);
      if (res.success) {
        notify('success', res.message || 'Community owner changed.');
        loadCommunities();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to change community owner.');
    }
  };

  const handleToggleArchive = async (comm) => {
    try {
      const res = await adminApi.toggleCommunityArchive(comm._id);
      if (res.success) {
        notify('success', res.message);
        loadCommunities();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to update community.');
    }
  };

  const handleDeleteCommunity = async (comm) => {
    if (!window.confirm(`Permanently delete "${comm.name}" and its events/posts?`)) return;
    try {
      const res = await adminApi.deleteCommunity(comm._id);
      if (res.success) {
        notify('success', res.message);
        loadCommunities();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to delete community.');
    }
  };

  const handleResolveReport = async (report, status, targetAction = 'none') => {
    try {
      const res = await adminApi.resolveReport(report._id, { status, targetAction });
      if (res.success) {
        notify('success', res.message);
        loadModeration();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to review report.');
    }
  };

  const handleModeratePost = async (post, action) => {
    if (action === 'delete' && !window.confirm(`Delete discussion "${post.title}"?`)) return;
    try {
      const res = await adminApi.moderatePost(post._id, action);
      if (res.success) {
        notify('success', 'Post updated.');
        loadModeration();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to moderate post.');
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete event "${ev.title}"?`)) return;
    try {
      const res = await adminApi.deleteEvent(ev._id);
      if (res.success) {
        notify('success', res.message);
        loadEvents();
        loadOverview();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to delete event.');
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.broadcast(broadcastForm);
      if (res.success) {
        notify('success', res.message);
        setBroadcastForm((prev) => ({ ...prev, message: '' }));
        loadPlatform();
      }
    } catch (err) {
      notify('error', err.message || 'Broadcast failed.');
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const communityRules = configForm.rulesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const res = await adminApi.updateConfig({
        announcementEnabled: configForm.announcementEnabled,
        announcementTitle: configForm.announcementTitle,
        announcementText: configForm.announcementText,
        announcementTone: configForm.announcementTone,
        communityRules,
      });
      if (res.success) {
        notify('success', res.message);
        loadPlatform();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to update configuration.');
    }
  };

  return (
    <div className="admin-page">
      <div className="gu-page-banner">
        <div className="gu-page-banner-bg" />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 className="gu-page-banner-title">Platform Admin Console</h1>
          <p className="gu-page-banner-sub">
            Manage users, locked emails, community owners, moderation, support requests, events, and campus announcements.
          </p>
        </div>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map(({ id, label, icon: TabIcon, badgeKey }) => {
          const badgeCount = badgeKey ? stats[badgeKey] || 0 : 0;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`admin-tab-btn ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <TabIcon size={15} />
              <span>{label}</span>
              {badgeCount > 0 && <span className="admin-tab-badge">{badgeCount}</span>}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className={`admin-alert ${feedback.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
          {feedback.message}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Active Users</div>
              <div className="admin-kpi-value">{stats.totalUsers ?? '—'}</div>
              <div className="admin-kpi-sub">
                {stats.studentCount || 0} Students • {stats.facultyCount || 0} Faculty • {stats.adminCount || 0} Admins
              </div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Support Queue</div>
              <div className="admin-kpi-value">{stats.pendingRequests ?? '—'}</div>
              <div className="admin-kpi-sub">Email changes, role &amp; help requests</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Pending Reports</div>
              <div className="admin-kpi-value">{stats.pendingReports ?? '—'}</div>
              <div className="admin-kpi-sub">Flagged posts &amp; comments</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Communities</div>
              <div className="admin-kpi-value">{stats.totalCommunities ?? '—'}</div>
              <div className="admin-kpi-sub">{stats.archivedCommunities || 0} Archived</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Discussions</div>
              <div className="admin-kpi-value">{stats.totalPosts ?? '—'}</div>
              <div className="admin-kpi-sub">{stats.totalEvents || 0} Campus Events</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-label">Restricted Accounts</div>
              <div className="admin-kpi-value">{(stats.suspendedUsers || 0) + (stats.deletedUsers || 0)}</div>
              <div className="admin-kpi-sub">
                {stats.suspendedUsers || 0} Suspended • {stats.deletedUsers || 0} Deleted
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <div className="admin-toolbar">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Recent Platform Activity</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadOverview} disabled={loadingOverview}>
                <RefreshCw size={14} />
                <span>Refresh</span>
              </button>
            </div>
            <div className="admin-list">
              {(overview?.recentAuditLogs || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No recent audit entries yet.</div>
              ) : (
                overview.recentAuditLogs.map((log) => (
                  <div key={log._id} className="admin-row-card">
                    <div className="admin-row-main">
                      <strong style={{ fontSize: '0.86rem', textTransform: 'capitalize' }}>
                        {String(log.action || '').replace(/_/g, ' ')}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        By {log.actor?.name || 'Admin'} ({log.actor?.email || 'system'}) • {log.targetType} •{' '}
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="admin-toolbar">
            <div className="admin-filters">
              <input
                type="text"
                className="form-control"
                placeholder="Search name, email, department..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
                style={{ maxWidth: '250px' }}
              />
              <select
                className="form-control"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admins</option>
              </select>
              <select
                className="form-control"
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deleted">Deleted</option>
                <option value="all">All Statuses</option>
              </select>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsers}>
                Search
              </button>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowCreateUser((prev) => !prev)}
            >
              <UserPlus size={14} />
              <span>{showCreateUser ? 'Close Form' : 'Create User'}</span>
            </button>
          </div>

          {showCreateUser && (
            <form
              onSubmit={handleCreateUser}
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: 'var(--bg-muted)',
                border: '1px solid var(--border-color)',
                marginBottom: '16px',
              }}
            >
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px' }}>
                Create University Account
              </h3>
              <div className="admin-subgrid">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Full Name *"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  required
                />
                <input
                  type="email"
                  className="form-control"
                  placeholder="Email (e.g. name@geetauniversity.edu.in) *"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  required
                />
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Temporary Password (min 8 chars) *"
                    minLength={8}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowNewPwd((prev) => !prev)}
                    title={showNewPwd ? 'Hide password' : 'Show password'}
                  >
                    {showNewPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setNewUserForm({ ...newUserForm, password: generateTempPassword() })}
                    title="Generate random password"
                  >
                    <Key size={14} />
                  </button>
                </div>
                <select
                  className="form-control"
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Platform Admin</option>
                </select>
                <select
                  className="form-control"
                  value={newUserForm.department}
                  onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select
                  className="form-control"
                  value={newUserForm.year}
                  onChange={(e) => setNewUserForm({ ...newUserForm, year: e.target.value })}
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn btn-primary btn-sm">Create Account</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCreateUser(false)}>Cancel</button>
              </div>
            </form>
          )}

          {editingUser && (
            <form
              onSubmit={handleSaveEditUser}
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: 'var(--bg-muted)',
                border: '1px solid var(--primary-border)',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 800 }}>
                  Manage User: {editingUser.name}
                </h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingUser(null)}>Close</button>
              </div>

              <div className="admin-subgrid">
                <div>
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editUserForm.name}
                    onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Email (Admin Override)</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editUserForm.email}
                    onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Role</label>
                  <select
                    className="form-control"
                    value={editUserForm.role}
                    onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Platform Admin</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">
                    Set / Reset Password ({editingUser.hasPassword ? 'Password currently set' : 'Google SSO only'})
                  </label>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type={showEditPwd ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Leave blank to keep existing password"
                      value={editUserForm.newPassword}
                      onChange={(e) => setEditUserForm({ ...editUserForm, newPassword: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowEditPwd((prev) => !prev)}
                      title={showEditPwd ? 'Hide password' : 'Show password'}
                    >
                      {showEditPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditUserForm({ ...editUserForm, newPassword: generateTempPassword() })}
                      title="Generate random password"
                    >
                      <Key size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Existing passwords are encrypted (bcrypt). Generate or enter a new password to change it.
                  </div>
                </div>
                <div>
                  <label className="form-label">Department</label>
                  <select
                    className="form-control"
                    value={editUserForm.department}
                    onChange={(e) => setEditUserForm({ ...editUserForm, department: e.target.value })}
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Year</label>
                  <select
                    className="form-control"
                    value={editUserForm.year}
                    onChange={(e) => setEditUserForm({ ...editUserForm, year: e.target.value })}
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '12px', alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={editUserForm.verified}
                    onChange={(e) => setEditUserForm({ ...editUserForm, verified: e.target.checked })}
                  />
                  <span>Email Verified</span>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: 600, color: '#ef4444' }}>
                  <input
                    type="checkbox"
                    checked={editUserForm.isSuspended}
                    onChange={(e) => setEditUserForm({ ...editUserForm, isSuspended: e.target.checked })}
                  />
                  <span>Suspend Account</span>
                </label>

                {editUserForm.isSuspended && (
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Suspension reason shown to user..."
                    value={editUserForm.suspendedReason}
                    onChange={(e) => setEditUserForm({ ...editUserForm, suspendedReason: e.target.value })}
                    style={{ flex: '1 1 240px' }}
                  />
                )}
              </div>

              <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Check size={14} />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          )}

          {loadingUsers ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loading users...</div>
          ) : users.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No users match your filters.</div>
          ) : (
            <div className="admin-list">
              {users.map((u) => (
                <div key={u._id} className="admin-row-card">
                  <div className="admin-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{u.name}</strong>
                      <span className={`badge ${u.role === 'admin' ? 'badge-warning' : u.role === 'faculty' ? 'badge-primary' : 'badge-muted'}`} style={{ textTransform: 'capitalize' }}>
                        {u.role}
                      </span>
                      <span className={`badge ${u.hasPassword ? 'badge-success' : 'badge-muted'}`}>
                        {u.hasPassword ? 'Password Set' : 'Google Only'}
                      </span>
                      {u.isSuspended && <span className="badge badge-danger">Suspended</span>}
                      {u.isDeleted && <span className="badge badge-danger">Deleted</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {u.email} • {u.department} ({u.year})
                    </div>
                    {u.isSuspended && u.suspendedReason && (
                      <div style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '2px' }}>
                        Reason: {u.suspendedReason}
                      </div>
                    )}
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditUser(u)}>
                      <Edit3 size={13} />
                      <span>Edit / Role / Suspend</span>
                    </button>
                    {u.isDeleted && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleQuickRestore(u)}>
                        <RotateCcw size={13} />
                        <span>Restore</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUPPORT / CONTACT ADMIN REQUESTS */}
      {activeTab === 'requests' && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="admin-toolbar">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>User Support &amp; Change Requests</h2>
            <select
              className="form-control"
              value={requestStatusFilter}
              onChange={(e) => setRequestStatusFilter(e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Declined</option>
              <option value="all">All</option>
            </select>
          </div>

          {loadingRequests ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loading requests...</div>
          ) : requests.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No requests in this queue.</div>
          ) : (
            <div className="admin-list">
              {requests.map((reqItem) => (
                <div key={reqItem._id} className="admin-row-card" style={{ alignItems: 'flex-start' }}>
                  <div className="admin-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span className={`badge ${reqItem.status === 'pending' ? 'badge-warning' : reqItem.status === 'approved' ? 'badge-success' : 'badge-danger'}`} style={{ textTransform: 'capitalize' }}>
                        {reqItem.status}
                      </span>
                      <strong style={{ fontSize: '0.9rem', textTransform: 'capitalize' }}>
                        {String(reqItem.type || 'other').replace('_', ' ')}
                      </strong>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      From: <strong>{reqItem.user?.name || 'User'}</strong> ({reqItem.contactEmail})
                    </div>
                    {reqItem.requestedValue && (
                      <div style={{ fontSize: '0.82rem', marginTop: '3px' }}>
                        Requested Value: <strong>{reqItem.requestedValue}</strong>
                      </div>
                    )}
                    {reqItem.message && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                        {reqItem.message}
                      </div>
                    )}
                    {reqItem.status === 'pending' && (
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Optional admin note..."
                        value={requestNotes[reqItem._id] || ''}
                        onChange={(e) => setRequestNotes({ ...requestNotes, [reqItem._id]: e.target.value })}
                        style={{ marginTop: '8px', maxWidth: '380px' }}
                      />
                    )}
                    {reqItem.status !== 'pending' && reqItem.adminNote && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Admin Note: {reqItem.adminNote}
                      </div>
                    )}
                  </div>

                  {reqItem.status === 'pending' && (
                    <div className="admin-row-actions">
                      {(reqItem.type === 'email_change' || reqItem.type === 'role_upgrade') && reqItem.requestedValue && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleReviewRequest(reqItem, 'approved', true)}
                        >
                          <Check size={13} />
                          <span>Approve &amp; Auto-Apply</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleReviewRequest(reqItem, 'approved', false)}
                      >
                        Approve Only
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleReviewRequest(reqItem, 'rejected', false)}
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COMMUNITIES & CHANGE OWNER */}
      {activeTab === 'communities' && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="admin-toolbar">
            <div className="admin-filters">
              <input
                type="text"
                className="form-control"
                placeholder="Search communities..."
                value={communitySearch}
                onChange={(e) => setCommunitySearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadCommunities()}
                style={{ maxWidth: '280px' }}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadCommunities}>
                Search
              </button>
            </div>
          </div>

          {loadingCommunities ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loading communities...</div>
          ) : (
            <div className="admin-list">
              {communities.map((comm) => (
                <div key={comm._id} className="admin-row-card" style={{ alignItems: 'flex-start' }}>
                  <div className="admin-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.94rem' }}>{comm.name}</strong>
                      <span className="badge badge-primary">{comm.category}</span>
                      {comm.isArchived && <span className="badge badge-danger">Archived</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Current Owner: <strong>{comm.owner?.name || 'Unassigned'}</strong> ({comm.owner?.email || '—'}) • {comm.memberCount || 0} members • {comm.postCount || 0} posts
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                      <select
                        className="form-control"
                        value={ownerSelection[comm._id] || ''}
                        onChange={(e) => setOwnerSelection({ ...ownerSelection, [comm._id]: e.target.value })}
                        style={{ maxWidth: '280px' }}
                      >
                        <option value="">Select new community owner...</option>
                        {ownerCandidates.map((cand) => (
                          <option key={cand._id} value={cand._id}>
                            {cand.name} ({cand.email} — {cand.role})
                          </option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTransferOwner(comm)}>
                        <UserCheck size={13} />
                        <span>Change Owner</span>
                      </button>
                    </div>
                  </div>

                  <div className="admin-row-actions">
                    <Link to={`/communities/${comm.slug || comm._id}`} className="btn btn-secondary btn-sm">
                      Open
                    </Link>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleToggleArchive(comm)}>
                      <Archive size={13} />
                      <span>{comm.isArchived ? 'Restore' : 'Archive'}</span>
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteCommunity(comm)}>
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: REPORTS & POSTS MODERATION */}
      {activeTab === 'moderation' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card" style={{ padding: '20px' }}>
            <div className="admin-toolbar">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Global Reports Queue</h2>
              <select
                className="form-control"
                value={reportFilter}
                onChange={(e) => setReportFilter(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
                <option value="all">All</option>
              </select>
            </div>

            {loadingModeration ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loading reports...</div>
            ) : reports.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No reports in this filter.</div>
            ) : (
              <div className="admin-list">
                {reports.map((report) => (
                  <div key={report._id} className="admin-row-card">
                    <div className="admin-row-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className={`badge ${report.status === 'pending' ? 'badge-warning' : 'badge-muted'}`} style={{ textTransform: 'capitalize' }}>
                          {report.status}
                        </span>
                        <strong style={{ fontSize: '0.88rem' }}>
                          {report.targetType?.toUpperCase()} — {report.reason}
                        </strong>
                      </div>
                      {report.details && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                          {report.details}
                        </div>
                      )}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <span>Reported by {report.reporter?.name || 'Member'} • Target ID: {report.targetId}</span>
                        {report.targetType === 'post' && (
                          <Link to={`/discussions/${report.targetId}`} style={{ color: 'var(--primary-text, var(--primary))', fontWeight: 700 }}>
                            View Post →
                          </Link>
                        )}
                        {report.targetType === 'user' && (
                          <Link to={`/profile/${report.targetId}`} style={{ color: 'var(--primary-text, var(--primary))', fontWeight: 700 }}>
                            View Profile →
                          </Link>
                        )}
                      </div>
                    </div>

                    {report.status === 'pending' && (
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleResolveReport(report, 'resolved', 'none')}>
                          Resolve
                        </button>
                        {report.targetType === 'post' && (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleResolveReport(report, 'resolved', 'lock')}>
                            Resolve &amp; Lock
                          </button>
                        )}
                        {(report.targetType === 'post' || report.targetType === 'comment') && (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleResolveReport(report, 'resolved', 'delete')}>
                            Resolve &amp; Delete
                          </button>
                        )}
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleResolveReport(report, 'dismissed', 'none')}>
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <div className="admin-toolbar">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Global Posts Moderation</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search post title or content..."
                  value={postSearch}
                  onChange={(e) => setPostSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadModeration()}
                  style={{ maxWidth: '240px' }}
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadModeration}>Search</button>
              </div>
            </div>

            <div className="admin-list">
              {posts.map((post) => (
                <div key={post._id} className="admin-row-card">
                  <div className="admin-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link to={`/discussions/${post._id}`} style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        {post.title}
                      </Link>
                      {post.isPinned && <span className="badge badge-primary">Pinned</span>}
                      {post.status === 'locked' && <span className="badge badge-danger">Locked</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {post.author?.name || 'Member'} • {post.community?.name || 'Campus-Wide'} • {new Date(post.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="admin-row-actions">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleModeratePost(post, 'toggle_pin')}>
                      <Pin size={13} />
                      <span>{post.isPinned ? 'Unpin' : 'Pin'}</span>
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleModeratePost(post, 'toggle_lock')}>
                      {post.status === 'locked' ? <Unlock size={13} /> : <Lock size={13} />}
                      <span>{post.status === 'locked' ? 'Unlock' : 'Lock'}</span>
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleModeratePost(post, 'delete')}>
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: EVENTS */}
      {activeTab === 'events' && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="admin-toolbar">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Campus Events Management</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadEvents}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
          {loadingEvents ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loading events...</div>
          ) : events.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No campus events found.</div>
          ) : (
            <div className="admin-list">
              {events.map((ev) => (
                <div key={ev._id} className="admin-row-card">
                  <div className="admin-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{ev.title}</strong>
                      <span className="badge badge-primary">{ev.category}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {new Date(ev.date).toLocaleDateString()} • {ev.time} • {ev.venue}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {ev.community?.name || 'Campus'} • Organizer: {ev.organizer?.name || 'Member'} • {(ev.attendees || []).length} RSVPs
                    </div>
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteEvent(ev)}>
                      <Trash2 size={13} />
                      <span>Delete Event</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: BROADCAST, RULES & LOGS */}
      {activeTab === 'platform' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="admin-subgrid">
            <form className="card" style={{ padding: '20px' }} onSubmit={handleSendBroadcast}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '12px' }}>
                Broadcast Notification
              </h2>
              <div className="form-group">
                <label className="form-label">Notification Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={broadcastForm.title}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Audience</label>
                <select
                  className="form-control"
                  value={broadcastForm.audience}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, audience: e.target.value })}
                >
                  <option value="all">All Active Users</option>
                  <option value="student">Students Only</option>
                  <option value="faculty">Faculty Only</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea
                  rows={3}
                  className="form-control"
                  placeholder="Write an official campus alert or notice..."
                  value={broadcastForm.message}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Send size={14} />
                <span>Send Notification</span>
              </button>
            </form>

            <form className="card" style={{ padding: '20px' }} onSubmit={handleSaveConfig}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '12px' }}>
                Home Banner &amp; Community Rules
              </h2>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '0.85rem', fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={configForm.announcementEnabled}
                  onChange={(e) => setConfigForm({ ...configForm, announcementEnabled: e.target.checked })}
                />
                <span>Show Campus Announcement Banner on Home</span>
              </label>
              <div className="form-group">
                <label className="form-label">Banner Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Mid-Semester Timetable Update"
                  value={configForm.announcementTitle}
                  onChange={(e) => setConfigForm({ ...configForm, announcementTitle: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Banner Text</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Short notice displayed above the Home feed..."
                  value={configForm.announcementText}
                  onChange={(e) => setConfigForm({ ...configForm, announcementText: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Banner Style</label>
                <select
                  className="form-control"
                  value={configForm.announcementTone}
                  onChange={(e) => setConfigForm({ ...configForm, announcementTone: e.target.value })}
                >
                  <option value="info">Info (Green)</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning (Amber)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">University Community Rules (one per line)</label>
                <textarea
                  rows={4}
                  className="form-control"
                  value={configForm.rulesText}
                  onChange={(e) => setConfigForm({ ...configForm, rulesText: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={14} />
                <span>Save Rules &amp; Banner</span>
              </button>
            </form>
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <div className="admin-toolbar">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Global Audit Logs</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadPlatform} disabled={loadingPlatform}>
                <RefreshCw size={14} />
                <span>Refresh Logs</span>
              </button>
            </div>
            <div className="admin-list">
              {auditLogs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No audit entries recorded yet.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log._id} className="admin-row-card">
                    <div className="admin-row-main">
                      <strong style={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>
                        {String(log.action || '').replace(/_/g, ' ')}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Actor: {log.actor?.name || 'System'} ({log.actor?.email || '—'}) • Target: {log.targetType} ({log.targetId}) •{' '}
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
