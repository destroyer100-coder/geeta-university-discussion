import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Calendar,
  ChevronRight,
  Compass,
  Home,
  MessageCircle,
  MessagesSquare,
  Plus,
  Settings,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { communitiesApi, notificationsApi } from '../../services/api';
import { NOTIFICATIONS_CHANGED_EVENT } from './Navbar';

export const COMMUNITIES_CHANGED_EVENT = 'communities:changed';

const AVATAR_COLORS = [
  '#2563eb',
  '#059669',
  '#db2777',
  '#7c3aed',
  '#16a34a',
  '#d97706',
  '#0891b2',
  '#4f46e5',
];

const getCommunityName = (community) =>
  community?.name || community?.title || 'Untitled Community';

const getCommunityId = (community) =>
  community?._id || community?.id || community?.slug;

const getCommunityPath = (community) => {
  const identifier = community?.slug || getCommunityId(community);
  return `/communities/${encodeURIComponent(identifier)}`;
};

const getCommunityImage = (community) => {
  const image =
    community?.avatarUrl ||
    community?.logoUrl ||
    community?.badgeImage ||
    community?.imageUrl ||
    community?.avatar ||
    community?.logo;

  if (typeof image === 'string') return image;
  if (image && typeof image === 'object') {
    return image.url || image.secure_url || '';
  }

  return '';
};

const getInitials = (name = '') => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return words.length === 1
    ? words[0].slice(0, 2).toUpperCase()
    : `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const normalizeCommunities = (response) => {
  const payload = response?.data ?? response;
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.communities)
      ? payload.communities
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
  return list.filter((community) => getCommunityId(community));
};

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/communities', label: 'Communities', icon: Users },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/people', label: 'People', icon: UserCheck },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
  { to: '/my-discussions', label: 'My Discussions', icon: MessagesSquare },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar = ({
  isCollapsed,
  mobileOpen = false,
  onCloseMobileNav,
}) => {
  const { user } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [communitiesError, setCommunitiesError] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const location = useLocation();
  const closeMobileNav = onCloseMobileNav || (() => {});
  const isCompact = isCollapsed && !mobileOpen;

  const loadCommunities = useCallback(async () => {
    try {
      const response = await communitiesApi.getAll();
      setCommunities(normalizeCommunities(response));
      setCommunitiesError(false);
    } catch (error) {
      console.error('Failed to load sidebar communities:', error);
      setCommunitiesError(true);
    } finally {
      setCommunitiesLoading(false);
    }
  }, []);

  const loadBadges = useCallback(() => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }

    notificationsApi
      .getAll()
      .then((res) => {
        if (res?.success) setUnreadNotifications(res.unreadCount || 0);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    loadCommunities();
    loadBadges();

    const handleCommunitiesChanged = () => loadCommunities();
    window.addEventListener(COMMUNITIES_CHANGED_EVENT, handleCommunitiesChanged);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, loadBadges);
    window.addEventListener('focus', handleCommunitiesChanged);

    return () => {
      window.removeEventListener(COMMUNITIES_CHANGED_EVENT, handleCommunitiesChanged);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, loadBadges);
      window.removeEventListener('focus', handleCommunitiesChanged);
    };
  }, [loadCommunities, loadBadges]);

  useEffect(() => {
    loadCommunities();
    loadBadges();
  }, [location.pathname, loadCommunities, loadBadges]);

  const badgeCounts = {
    notifications: unreadNotifications,
  };

  return (
    <>
      <button
        type="button"
        className={`nav-drawer-backdrop${mobileOpen ? ' is-visible' : ''}`}
        aria-label="Close navigation menu"
        aria-hidden={!mobileOpen}
        tabIndex={mobileOpen ? 0 : -1}
        onClick={closeMobileNav}
      />

      <aside
        id="app-navigation"
        className={`left-sidebar${isCollapsed ? ' collapsed' : ''}${
          mobileOpen ? ' is-mobile-open' : ''
        }`}
      >
        <div className="sidebar-scroll-area">
          {/* Primary Navigation */}
          <div className="sidebar-section">
            {NAV_ITEMS.map((item) => {
              const NavIcon = item.icon;
              const badge = item.badgeKey ? badgeCounts[item.badgeKey] : 0;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={isCompact ? item.label : undefined}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                  onClick={closeMobileNav}
                >
                  <NavIcon size={17} strokeWidth={2} />
                  {!isCompact && <span className="sidebar-link-label">{item.label}</span>}
                  {!isCompact && badge > 0 && (
                    <span className={`sidebar-badge-pill${item.badgeKey === 'notifications' ? ' is-amber' : ''}`}>
                      {badge}
                    </span>
                  )}
                </NavLink>
              );
            })}

            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                title={isCompact ? 'Admin Console' : undefined}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                onClick={closeMobileNav}
              >
                <Shield size={17} strokeWidth={2} />
                {!isCompact && <span className="sidebar-link-label">Admin Console</span>}
              </NavLink>
            )}
          </div>

          {/* My Communities */}
          <div className="sidebar-section sidebar-communities-section">
            <div className="sidebar-communities-head">
              {!isCompact && <div className="sidebar-title">My Communities</div>}
              {!isCompact && (
                <Link
                  to="/communities/create"
                  title="Create Community"
                  onClick={closeMobileNav}
                  className="sidebar-add-comm-btn"
                >
                  <Plus size={14} />
                </Link>
              )}
            </div>

            {communitiesLoading && communities.length === 0 && (
              <div className="sidebar-community-status">
                {!isCompact && 'Loading communities...'}
              </div>
            )}

            {!communitiesLoading && communitiesError && communities.length === 0 && (
              <div className="sidebar-community-status">
                {!isCompact && 'Could not load communities.'}
                <button
                  type="button"
                  className="sidebar-retry-button"
                  onClick={loadCommunities}
                >
                  Retry
                </button>
              </div>
            )}

            {!communitiesLoading && !communitiesError && communities.length === 0 && (
              <div className="sidebar-community-status">
                {!isCompact && 'No communities yet.'}
              </div>
            )}

            {communities.slice(0, 6).map((community, index) => {
              const name = getCommunityName(community);
              const image = getCommunityImage(community);
              const color = AVATAR_COLORS[index % AVATAR_COLORS.length];

              return (
                <NavLink
                  key={getCommunityId(community)}
                  to={getCommunityPath(community)}
                  title={isCompact ? name : undefined}
                  className={({ isActive }) =>
                    `sidebar-link sidebar-community-link${isActive ? ' active' : ''}`
                  }
                  onClick={closeMobileNav}
                >
                  <span className="sidebar-community-avatar" style={{ backgroundColor: color }}>
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                          event.currentTarget.nextElementSibling?.style.setProperty('display', 'flex');
                        }}
                      />
                    ) : null}

                    <span
                      className="sidebar-community-initials"
                      style={{ display: image ? 'none' : 'flex' }}
                    >
                      {getInitials(name)}
                    </span>
                  </span>

                  {!isCompact && (
                    <>
                      <span className="sidebar-community-name">{name}</span>
                      <span className="sidebar-comm-dot" aria-hidden="true" />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* Bottom User Profile Card */}
        <Link
          to={user ? '/profile/me' : '/login'}
          className="sidebar-user-card"
          onClick={closeMobileNav}
        >
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img
              src={
                user?.avatar ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user?.name || 'Geeta')}`
              }
              alt={user?.name || 'Guest'}
              style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
            />
            {user && <span className="sidebar-online-dot" aria-hidden="true" />}
          </div>
          {!isCompact && (
            <>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user ? user.name : 'Sign In'}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'rgba(209, 250, 229, 0.78)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user ? `${user.department || 'Geeta University'}${user.year ? ` • ${user.year}` : ''}` : 'University Account'}
                </div>
              </div>
              <ChevronRight size={15} style={{ opacity: 0.75, flexShrink: 0 }} />
            </>
          )}
        </Link>
      </aside>
    </>
  );
};
