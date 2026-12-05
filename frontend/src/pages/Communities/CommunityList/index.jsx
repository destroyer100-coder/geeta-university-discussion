import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Sparkles, Tag, Users } from 'lucide-react';
import { communitiesApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

const CATEGORIES = [
  'All',
  'CSE',
  'ECE',
  'Placement',
  'Clubs',
  'Events',
  'Hostel',
  'Academics',
  'Sports',
  'General',
];

export const CommunityList = () => {
  const { user } = useAuth();

  const [communities, setCommunities] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeScope, setActiveScope] = useState('all'); // 'all' | 'my' | 'joined' | 'managed'
  const [sortBy, setSortBy] = useState('active'); // 'active' | 'members' | 'name'
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }
      const res = await communitiesApi.getAll(params);
      if (res.success && res.data) {
        setCommunities(res.data);
      } else {
        setCommunities([]);
      }
    } catch (err) {
      console.error('Failed to load communities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, [searchTerm, user]);

  const handleJoinToggle = async (communityId, isJoined) => {
    if (!user) {
      alert('Please sign in first to join communities.');
      return;
    }
    setJoiningId(communityId);
    try {
      const res = isJoined
        ? await communitiesApi.leave(communityId)
        : await communitiesApi.join(communityId);
      if (res.success) {
        await fetchCommunities();
      }
    } catch (err) {
      alert(err.message || 'Action failed');
      await fetchCommunities();
    } finally {
      setJoiningId(null);
    }
  };

  // Category counts computed from real communities list
  const categoryCounts = CATEGORIES.reduce((acc, cat) => {
    if (cat === 'All') {
      acc[cat] = communities.length;
    } else {
      acc[cat] = communities.filter(
        (c) => (c.category || c.type || '').toLowerCase() === cat.toLowerCase()
      ).length;
    }
    return acc;
  }, {});

  const visibleCommunities = communities
    .filter((c) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        (c.category || c.type || '').toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCategory) return false;

      const isOwner = Boolean(user && c.owner?._id === user._id);
      const isMod = Boolean(c.canModerate) || isOwner;
      const isJoined = Boolean(c.isCurrentUserMember) || c.currentUserMembershipStatus === 'active';
      if (activeScope === 'joined') return isJoined;
      if (activeScope === 'managed') return isMod;
      if (activeScope === 'my') return isJoined || isMod;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'members') return (b.memberCount || 0) - (a.memberCount || 0);
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      return (b.postCount || 0) - (a.postCount || 0);
    });

  const recommended = communities
    .filter((c) => !c.isCurrentUserMember && c.currentUserMembershipStatus !== 'pending' && !(user && c.owner?._id === user._id))
    .slice(0, 3);

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <Users size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">Communities</h1>
              <p className="gu-page-banner-sub">
                Join interest-based groups, department communities and campus circles.
              </p>
            </div>
          </div>
        </div>

        {/* Scope Tabs + Search & Dropdowns */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {[
              { id: 'all', label: 'All Communities' },
              { id: 'my', label: 'My Communities' },
              { id: 'joined', label: 'Joined' },
              { id: 'managed', label: 'Managed' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`gu-pill-tab ${activeScope === tab.id ? 'active' : ''}`}
                onClick={() => setActiveScope(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search communities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '36px' }}
              />
            </div>

            <select
              className="form-control"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: 'auto', minWidth: '145px' }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              className="form-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ width: 'auto', minWidth: '150px' }}
            >
              <option value="active">Sort: Most Active</option>
              <option value="members">Sort: Most Members</option>
              <option value="name">Sort: A – Z</option>
            </select>
          </div>
        </div>

        {/* Community Cards Grid (PDF Page 1) */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading communities...</p>
          </div>
        ) : visibleCommunities.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-state-icon">🏫</div>
            <h3>No communities found</h3>
            <p>Try adjusting your search, tab, or category filter.</p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(250px, 100%), 1fr))',
              gap: '14px',
            }}
          >
            {visibleCommunities.map((c) => {
              const isMember = c.isCurrentUserMember;
              const membershipStatus = c.currentUserMembershipStatus;
              const isPending = membershipStatus === 'pending';
              const isPrivate = c.permissions?.visibility === 'MEMBERS_ONLY';
              const isOwner = user && c.owner?._id === user._id;

              return (
                <div key={c._id} className="card community-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                      <img
                        className="community-card-avatar"
                        src={c.avatar || `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(c.name || 'Comm')}`}
                        alt={c.name || 'Community'}
                        style={{ width: 42, height: 42, borderRadius: '11px', objectFit: 'cover' }}
                      />

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h3 style={{ fontSize: '0.96rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <Link to={`/communities/${c.slug || c._id}`}>{c.name}</Link>
                        </h3>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          {c.category || c.type} • {isPrivate ? 'Private' : 'Public'}
                        </div>
                      </div>
                    </div>

                    <p className="community-card-description" style={{ fontSize: '0.82rem', marginBottom: '14px' }}>
                      {c.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      <strong>{c.memberCount || 0}</strong> members
                    </div>

                    {isOwner ? (
                      <Link to={`/communities/${c.slug || c._id}`} className="badge badge-primary" style={{ fontSize: '0.72rem' }}>
                        Head →
                      </Link>
                    ) : isPending ? (
                      <span className="badge" style={{ fontSize: '0.72rem', background: '#fef3c7', color: '#92400e' }}>
                        ⏳ Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`btn btn-sm ${isMember ? 'btn-secondary' : 'btn-outline'}`}
                        disabled={joiningId === c._id}
                        onClick={() => handleJoinToggle(c._id, isMember)}
                        style={{
                          fontSize: '0.76rem',
                          padding: '5px 12px',
                          borderRadius: '999px',
                          background: isMember ? 'var(--primary-light)' : undefined,
                          color: isMember ? 'var(--primary)' : undefined,
                          borderColor: isMember ? 'var(--primary-border)' : undefined,
                        }}
                      >
                        {joiningId === c._id
                          ? '...'
                          : isMember
                            ? '✓ Joined'
                            : isPrivate
                              ? 'Request'
                              : '+ Join'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar (PDF Page 1) */}
      <aside className="gu-side-stack">
        {user && (
          <Link to="/communities/create" className="gu-side-cta-btn">
            <Plus size={18} />
            <span>Create a Community</span>
          </Link>
        )}

        {/* Categories Card */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Tag size={16} color="#d97706" />
            <span>Categories</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {CATEGORIES.filter((cat) => cat === 'All' || categoryCounts[cat] > 0).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`gu-side-row-link ${selectedCategory === cat ? 'active' : ''}`}
              >
                <span>{cat === 'All' ? 'All Categories' : cat}</span>
                <span className="badge badge-muted" style={{ fontSize: '0.72rem' }}>
                  {categoryCounts[cat]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Recommended for You */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Sparkles size={16} color="#eab308" />
            <span>Recommended for You</span>
          </div>

          {recommended.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              You&apos;ve joined all available communities!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recommended.map((c) => (
                <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img
                    src={c.avatar || `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(c.name || 'C')}`}
                    alt={c.name}
                    style={{ width: 34, height: 34, borderRadius: '9px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link
                      to={`/communities/${c.slug || c._id}`}
                      style={{ fontSize: '0.84rem', fontWeight: 700, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >
                      {c.name}
                    </Link>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {c.category || c.type} • {c.memberCount || 0} members
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleJoinToggle(c._id, false)}
                    disabled={joiningId === c._id}
                    style={{ borderRadius: '999px', padding: '4px 10px', fontSize: '0.74rem' }}
                  >
                    + Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
