import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  ChevronDown,
  LogOut,
  MessageSquare,
  Palette,
  Search,
  Settings,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { Icon } from '../common/Icons';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi, searchApi } from '../../services/api';

// Window event used by the Notifications page to keep the bell badge in sync
// with the list after marking notifications as read.
export const NOTIFICATIONS_CHANGED_EVENT = 'notifications:changed';

export const Navbar = ({ onOpenCreatePost, onOpenMobileNav, isMobileNavOpen = false }) => {
  const { user, logout, switchPersona, DEMO_ACCOUNTS } = useAuth();
  const isDevelopment = import.meta.env.DEV;
  const [openMenu, setOpenMenu] = useState(null); // 'notifications' | 'profile' | null
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsPreview, setNotificationsPreview] = useState([]);

  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const navActionsRef = useRef(null);

  const loadNotifications = useCallback(() => {
    if (!user) {
      setUnreadCount(0);
      setNotificationsPreview([]);
      return;
    }

    notificationsApi
      .getAll()
      .then((res) => {
        if (res && res.success) {
          setUnreadCount(res.unreadCount || 0);
          setNotificationsPreview((res.data || []).slice(0, 4));
        }
      })
      .catch(() => {
        setUnreadCount(0);
        setNotificationsPreview([]);
      });
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, location.pathname]);

  useEffect(() => {
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, loadNotifications);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, loadNotifications);
  }, [loadNotifications]);

  useEffect(() => {
    setOpenMenu(null);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setLiveResults(null);
      return undefined;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchApi.search(q);
        if (res?.success && res.data) {
          setLiveResults(res.data);
          setSearchOpen(true);
        }
      } catch {
        setLiveResults(null);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setOpenMenu(null);
        setSearchOpen(false);
      }
    };

    const onMouseDown = (e) => {
      if (navActionsRef.current && !navActionsRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      loadNotifications();
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
    } catch {}
  };

  const toggleMenu = (name) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <button
          type="button"
          className="btn-icon"
          onClick={onOpenMobileNav}
          aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileNavOpen}
          aria-controls="app-navigation"
          title="Toggle Navigation Sidebar"
          style={{ marginRight: '4px', flexShrink: 0 }}
        >
          <Icon name={isMobileNavOpen ? 'x' : 'menu'} size={20} />
        </button>

        {/* Brand */}
        <Link to="/" className="nav-brand">
          <span className="nav-brand-crest-wrap">
            <img src="/geeta-logo.png" alt="Geeta University Crest" className="nav-brand-crest-img" />
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="brand-text-main">
              GEETA <span className="brand-text-gold">UNIVERSITY</span>
            </span>
            <span className="nav-brand-divider" aria-hidden="true" />
            <span className="brand-text-sub">Discussion Forum</span>
          </div>
        </Link>

        {/* Global Search */}
        <div ref={searchBoxRef} className="search-bar-wrapper">
          <form onSubmit={handleSearch} style={{ position: 'relative', width: '100%' }}>
            <button
              type="submit"
              aria-label="Run search"
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                padding: 2,
                display: 'inline-flex',
                color: '#64748b',
                cursor: 'pointer',
              }}
            >
              <Search size={16} />
            </button>
            <input
              ref={searchInputRef}
              type="text"
              className="search-input"
              placeholder="Search discussions, communities, people, events..."
              value={searchQuery}
              onFocus={() => liveResults && setSearchOpen(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="search-shortcut">Ctrl + K</span>
          </form>

          {searchOpen && liveResults && searchQuery.trim().length >= 2 && (
            <div
              className="gu-dropdown-menu"
              style={{
                left: 0,
                right: 0,
                top: 'calc(100% + 6px)',
                width: '100%',
                maxHeight: '360px',
                overflowY: 'auto',
                padding: '8px',
              }}
            >
              {(liveResults.users || []).slice(0, 3).map((u) => (
                <Link
                  key={`u-${u._id}`}
                  to={user?._id === u._id ? '/profile/me' : `/profile/${u._id}`}
                  onClick={() => setSearchOpen(false)}
                  className="gu-dropdown-item"
                >
                  <User size={14} />
                  <span>{u.name}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Person
                  </span>
                </Link>
              ))}
              {(liveResults.communities || []).slice(0, 3).map((c) => (
                <Link
                  key={`c-${c._id}`}
                  to={`/communities/${c.slug || c._id}`}
                  onClick={() => setSearchOpen(false)}
                  className="gu-dropdown-item"
                >
                  <Users size={14} />
                  <span>{c.name}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Community
                  </span>
                </Link>
              ))}
              {(liveResults.events || []).slice(0, 2).map((ev) => (
                <Link
                  key={`e-${ev._id}`}
                  to={`/events/${ev._id}`}
                  onClick={() => setSearchOpen(false)}
                  className="gu-dropdown-item"
                >
                  <Icon name="calendar" size={14} />
                  <span>{ev.title}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Event
                  </span>
                </Link>
              ))}
              {(liveResults.posts || []).slice(0, 4).map((p) => (
                <Link
                  key={`p-${p._id}`}
                  to={`/discussions/${p._id}`}
                  onClick={() => setSearchOpen(false)}
                  className="gu-dropdown-item"
                >
                  <MessageSquare size={14} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Post
                  </span>
                </Link>
              ))}

              {(liveResults.users?.length || 0) === 0 &&
                (liveResults.communities?.length || 0) === 0 &&
                (liveResults.events?.length || 0) === 0 &&
                (liveResults.posts?.length || 0) === 0 && (
                  <div style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    No quick matches found.
                  </div>
                )}

              <Link
                to={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                onClick={() => setSearchOpen(false)}
                className="gu-dropdown-item gu-dropdown-item-accent"
                style={{ borderTop: '1px solid var(--border-color)', marginTop: '4px', borderRadius: 0 }}
              >
                <Search size={14} />
                <span>View all results for &quot;{searchQuery.trim()}&quot;</span>
              </Link>
            </div>
          )}
        </div>

        {/* Navigation & Actions */}
        <div className="nav-links" ref={navActionsRef}>
          {/* Notifications Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn-icon"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={openMenu === 'notifications'}
              onClick={() => toggleMenu('notifications')}
              style={{ position: 'relative' }}
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    background: '#f59e0b',
                    color: '#1c1917',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    minWidth: 16,
                    height: 16,
                    padding: '0 4px',
                    borderRadius: '999px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {openMenu === 'notifications' && (
              <div className="gu-dropdown-menu" style={{ width: '320px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--border-color)',
                  }}
                >
                  <strong style={{ fontSize: '0.92rem' }}>Notifications</strong>
                  {user && unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--primary)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '6px' }}>
                  {!user ? (
                    <div style={{ padding: '16px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Sign in to view your notifications.
                    </div>
                  ) : notificationsPreview.length === 0 ? (
                    <div style={{ padding: '16px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      You're all caught up!
                    </div>
                  ) : (
                    notificationsPreview.map((n) => (
                      <Link
                        key={n._id}
                        to={n.target?.modelType === 'Post' ? `/discussions/${n.target.id}` : n.target?.modelType === 'Community' ? `/communities/${n.target.id}` : '/notifications'}
                        onClick={() => setOpenMenu(null)}
                        className="gu-dropdown-item"
                        style={{
                          alignItems: 'flex-start',
                          background: n.read ? 'transparent' : 'var(--primary-light)',
                          marginBottom: '2px',
                        }}
                      >
                        <Bell size={15} style={{ marginTop: 2, flexShrink: 0, color: 'var(--primary)' }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: n.read ? 500 : 700, lineHeight: 1.35 }}>
                            {n.message}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                <Link
                  to="/notifications"
                  onClick={() => setOpenMenu(null)}
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '10px',
                    borderTop: '1px solid var(--border-color)',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: 'var(--primary)',
                    background: 'var(--bg-muted)',
                  }}
                >
                  View All Notifications →
                </Link>
              </div>
            )}
          </div>

          {/* Profile / Account Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="nav-avatar-trigger"
              aria-haspopup="true"
              aria-expanded={openMenu === 'profile'}
              aria-label={user ? `Account menu for ${user.name}` : 'Open sign-in menu'}
              onClick={() => toggleMenu('profile')}
            >
              {user ? (
                <>
                  <img
                    src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name || 'user')}`}
                    alt={user.name}
                    style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <span className="nav-user-name" style={{ fontSize: '0.825rem', fontWeight: 600 }}>
                    {user.name}
                  </span>
                </>
              ) : (
                <span style={{ padding: '2px 6px', fontSize: '0.825rem', fontWeight: 600 }}>Sign In</span>
              )}
              <ChevronDown size={14} />
            </button>

            {openMenu === 'profile' && (
              <div className="gu-dropdown-menu" style={{ width: '270px', padding: '8px' }}>
                {user ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px 10px',
                        borderBottom: '1px solid var(--border-color)',
                        marginBottom: '6px',
                      }}
                    >
                      <img
                        src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name || 'user')}`}
                        alt={user.name}
                        style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {user.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {user.department || 'Geeta University'} {user.year ? `• ${user.year}` : ''}
                        </div>
                        <Link
                          to="/profile/me"
                          onClick={() => setOpenMenu(null)}
                          className="gu-dropdown-link-accent"
                          style={{
                            display: 'inline-block',
                            marginTop: '4px',
                            fontSize: '0.75rem',
                          }}
                        >
                          View Profile →
                        </Link>
                      </div>
                    </div>

                    <Link to="/profile/me" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <User size={15} />
                      <span>My Profile</span>
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setOpenMenu(null)}
                        className="gu-dropdown-item gu-dropdown-item-accent"
                      >
                        <Shield size={15} />
                        <span>Platform Admin Console</span>
                      </Link>
                    )}
                    <Link to="/settings?tab=account" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <Settings size={15} />
                      <span>Account Settings</span>
                    </Link>
                    <Link to="/settings?tab=appearance" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <Palette size={15} />
                      <span>Appearance</span>
                    </Link>
                    <Link to="/settings?tab=communities" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <Users size={15} />
                      <span>Manage Communities</span>
                    </Link>
                    <Link to="/settings?tab=moderation" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <Shield size={15} />
                      <span>Moderation & Rules</span>
                    </Link>
                    <Link to="/saved" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <Bookmark size={15} />
                      <span>Saved Items</span>
                    </Link>
                    <Link to="/my-discussions" onClick={() => setOpenMenu(null)} className="gu-dropdown-item">
                      <MessageSquare size={15} />
                      <span>My Discussions</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setOpenMenu(null)}
                      className="gu-dropdown-item gu-dropdown-item-accent"
                    >
                      <Icon name="lock" size={15} />
                      <span>Sign In with University Email</span>
                    </Link>
                    <Link
                      to="/settings?tab=appearance"
                      onClick={() => setOpenMenu(null)}
                      className="gu-dropdown-item"
                    >
                      <Palette size={15} />
                      <span>Appearance &amp; Settings</span>
                    </Link>
                  </>
                )}

                {isDevelopment && (
                  <>
                    <div style={{ borderTop: '1px solid var(--border-color)', margin: '6px 0' }} />
                    <div style={{ padding: '4px 10px', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-light)', textTransform: 'uppercase' }}>
                      Switch Test Persona (Dev Only)
                    </div>
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        type="button"
                        key={account.email}
                        onClick={() => {
                          switchPersona(account.email);
                          setOpenMenu(null);
                        }}
                        className="gu-dropdown-item"
                        style={{
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: '2px',
                          background: user?.email === account.email ? 'var(--primary-light)' : 'transparent',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '0.82rem', color: user?.email === account.email ? 'var(--primary)' : 'var(--text-main)' }}>
                          {account.name} {user?.email === account.email && '✓'}
                        </span>
                        <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                          {account.title}
                        </span>
                      </button>
                    ))}
                  </>
                )}

                {user && (
                  <>
                    <div style={{ borderTop: '1px solid var(--border-color)', margin: '6px 0' }} />
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setOpenMenu(null);
                      }}
                      className="gu-dropdown-item"
                      style={{ color: '#dc2626', fontWeight: 600 }}
                    >
                      <LogOut size={15} color="#dc2626" />
                      <span>Log Out</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
