import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Filter, Settings } from 'lucide-react';
import { notificationsApi } from '../../services/api';
import { NOTIFICATIONS_CHANGED_EVENT } from '../../components/layout/Navbar';

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'read'
  const [loading, setLoading] = useState(true);

  const syncBadge = () => {
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  };

  const loadNotifications = () => {
    notificationsApi
      .getAll()
      .then((res) => {
        if (res.success && res.data) setNotifications(res.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAll = async () => {
    await notificationsApi.markAllRead();
    loadNotifications();
    syncBadge();
  };

  const handleNotificationClick = async (n) => {
    if (!n.read) {
      await notificationsApi.markRead(n._id);
      loadNotifications();
      syncBadge();
    }
  };

  const getTargetUrl = (n) => {
    if (!n.target || !n.target.id) return '#';
    if (n.target.modelType === 'Post') return `/discussions/${n.target.id}`;
    if (n.target.modelType === 'Community') return `/communities/${n.target.id}`;
    return '#';
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const readCount = notifications.length - unreadCount;
  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return Boolean(n.read);
    return true;
  });

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <Bell size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">Notifications</h1>
              <p className="gu-page-banner-sub">
                Stay updated with the latest activities, mentions and updates from your campus.
              </p>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: 0 }}>
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'read', label: `Read (${readCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`gu-pill-tab ${filter === tab.id ? 'active' : ''}`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleMarkAll}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={15} />
            <span>Mark all as read</span>
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            Loading notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔔</div>
            <h3>No notifications</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>You&apos;re all caught up!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((n) => {
              const url = getTargetUrl(n);
              return (
                <Link
                  key={n._id}
                  to={url}
                  onClick={() => handleNotificationClick(n)}
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px',
                    textDecoration: 'none',
                    color: 'inherit',
                    background: n.read ? 'var(--bg-card)' : 'var(--primary-light)',
                    borderLeft: n.read ? '1px solid var(--border-color)' : '4px solid var(--primary)',
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: 'var(--primary-light)',
                      border: '1px solid var(--primary-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Bell size={17} color="var(--primary)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: n.read ? 500 : 700 }}>
                      {n.message}
                    </div>
                    <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {!n.read && (
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0 }} />
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar (PDF Page 12) */}
      <aside className="gu-side-stack">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Filter size={16} color="var(--primary)" />
            <span>Filter Notifications</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {[
              { id: 'all', label: 'All Notifications', count: notifications.length },
              { id: 'unread', label: 'Unread', count: unreadCount },
              { id: 'read', label: 'Read', count: readCount },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`gu-side-row-link ${filter === item.id ? 'active' : ''}`}
              >
                <span>{item.label}</span>
                <span className="badge badge-muted" style={{ fontSize: '0.72rem' }}>
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Settings size={16} color="var(--primary)" />
            <span>Quick Actions</span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ width: '100%', marginBottom: '8px' }}
            onClick={handleMarkAll}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={15} />
            <span>Mark All as Read</span>
          </button>

          <Link to="/settings?tab=account" className="gu-side-row-link">
            <span>Account Settings</span>
            <span>›</span>
          </Link>
        </div>
      </aside>
    </div>
  );
};
