import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Compass, Flame, MessageSquare, Search, UserPlus, Users } from 'lucide-react';
import { PostCard } from '../../components/post/PostCard';
import { communitiesApi, eventsApi, postsApi, usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const EXPLORE_TAGS = ['All', 'DSA', 'Placements', 'Exams', 'Projects', 'WebDev', 'AI-ML', 'Notes', 'Campus'];

export const ExplorePage = ({ onOpenCreatePost }) => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type');

  const [scopeTab, setScopeTab] = useState(initialType ? 'discussions' : 'all'); // 'all' | 'discussions' | 'communities' | 'people' | 'events'
  const [posts, setPosts] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [people, setPeople] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState('All');
  const [selectedType, setSelectedType] = useState(initialType || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [followingMap, setFollowingMap] = useState({});

  const fetchExplorePosts = async () => {
    setLoading(true);
    try {
      const res = await postsApi.getAll({
        tag: selectedTag !== 'All' ? selectedTag : undefined,
        type: selectedType !== 'all' ? selectedType : undefined,
        search: searchQuery.trim() || undefined,
        sort: 'trending',
      });
      if (res.success && res.data) {
        setPosts(res.data);
      }
    } catch (err) {
      console.error('Failed to load explore feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExplorePosts();
  }, [selectedTag, selectedType, searchQuery]);

  useEffect(() => {
    communitiesApi.getAll().then((res) => {
      if (res?.success) setCommunities(res.data || []);
    }).catch(() => {});

    usersApi.getAll().then((res) => {
      if (res?.success) {
        const list = res.data || [];
        setPeople(list);
        const nextMap = {};
        list.forEach((p) => {
          if (p._id) nextMap[p._id] = Boolean(p.isFollowing);
        });
        setFollowingMap(nextMap);
      }
    }).catch(() => {});

    eventsApi.getAll().then((res) => {
      if (res?.success) setEvents(res.data || []);
    }).catch(() => {});
  }, [user]);

  const handleJoinCommunity = async (comm) => {
    if (!user) {
      alert('Please sign in to join communities.');
      return;
    }
    try {
      if (comm.isCurrentUserMember) {
        await communitiesApi.leave(comm._id);
      } else {
        await communitiesApi.join(comm._id);
      }
      const res = await communitiesApi.getAll();
      if (res?.success) setCommunities(res.data || []);
    } catch (err) {
      alert(err.message || 'Community action failed');
    }
  };

  const handleFollowPerson = async (person) => {
    if (!user) {
      alert('Please sign in to follow members.');
      return;
    }
    const id = person._id;
    const prevState = Boolean(followingMap[id]);
    setFollowingMap((prev) => ({ ...prev, [id]: !prevState }));
    try {
      const res = await usersApi.toggleFollow('user', id);
      if (res?.success) {
        setFollowingMap((prev) => ({ ...prev, [id]: Boolean(res.following) }));
      }
    } catch (err) {
      setFollowingMap((prev) => ({ ...prev, [id]: prevState }));
      alert(err.message || 'Failed to update follow status.');
    }
  };

  const suggestedPeople = people.filter((p) => p._id && p._id !== user?._id).slice(0, 4);

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <Compass size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">Explore</h1>
              <p className="gu-page-banner-sub">
                Discover trending discussions, communities, people and university activities.
              </p>
            </div>
          </div>
        </div>

        {/* Scope Tabs (PDF Page 4) */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {[
              { id: 'all', label: 'All', icon: Compass },
              { id: 'discussions', label: 'Discussions', icon: MessageSquare },
              { id: 'communities', label: 'Communities', icon: Users },
              { id: 'people', label: 'People', icon: UserPlus },
              { id: 'events', label: 'Events', icon: Calendar },
            ].map(({ id, label, icon: TabIcon }) => (
              <button
                key={id}
                type="button"
                className={`gu-pill-tab ${scopeTab === id ? 'active' : ''}`}
                onClick={() => setScopeTab(id)}
              >
                <TabIcon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Filter discussions by keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '36px' }}
              />
            </div>

            {(scopeTab === 'all' || scopeTab === 'discussions') && (
              <select
                className="form-control"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                style={{ width: 'auto', minWidth: '150px' }}
              >
                <option value="all">All Types</option>
                <option value="discussion">Discussions</option>
                <option value="question">Questions</option>
                <option value="announcement">Announcements</option>
              </select>
            )}
          </div>

          {(scopeTab === 'all' || scopeTab === 'discussions') && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {EXPLORE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  style={{
                    cursor: 'pointer',
                    border: selectedTag === tag ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                    background: selectedTag === tag ? 'var(--primary)' : 'var(--bg-muted)',
                    color: selectedTag === tag ? '#ffffff' : 'var(--text-main)',
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tag === 'All' ? 'All Topics' : `#${tag}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Feed Section */}
        {(scopeTab === 'all' || scopeTab === 'discussions') && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1.05rem' }}>
                <Flame size={18} color="#f97316" />
                <span>Trending in University</span>
              </div>
              <Link to="/" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                View All →
              </Link>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                Loading trending discussions...
              </div>
            ) : posts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
                <h3>No matching discussions found</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '8px 0 16px' }}>
                  Try selecting a different topic or start a new discussion.
                </p>
                {onOpenCreatePost && (
                  <button type="button" className="btn btn-primary" onClick={() => onOpenCreatePost?.()}>
                    + Start Discussion
                  </button>
                )}
              </div>
            ) : (
              posts.map((post) => (
                <PostCard key={post._id} post={post} onPostUpdated={fetchExplorePosts} />
              ))
            )}
          </>
        )}

        {scopeTab === 'communities' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
            {communities.map((c) => (
              <div key={c._id} className="card" style={{ padding: '16px' }}>
                <Link to={`/communities/${c.slug || c._id}`} style={{ fontWeight: 700, fontSize: '0.96rem', display: 'block', marginBottom: '4px' }}>
                  {c.name}
                </Link>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  {c.category} • {c.memberCount || 0} members
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${c.isCurrentUserMember ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => handleJoinCommunity(c)}
                >
                  {c.isCurrentUserMember ? '✓ Joined' : '+ Join'}
                </button>
              </div>
            ))}
          </div>
        )}

        {scopeTab === 'people' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {suggestedPeople.map((p) => (
              <div key={p._id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <img
                    src={p.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(p.name || 'User')}`}
                    alt={p.name}
                    style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div>
                    <Link to={`/profile/${p._id}`} style={{ fontWeight: 700, fontSize: '0.92rem' }}>{p.name}</Link>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{p.department} • {p.year}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${followingMap[p._id] ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => handleFollowPerson(p)}
                >
                  {followingMap[p._id] ? 'Following' : '+ Follow'}
                </button>
              </div>
            ))}
          </div>
        )}

        {scopeTab === 'events' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {events.map((ev) => (
              <div key={ev._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '16px' }}>
                <div>
                  <strong style={{ fontSize: '0.95rem' }}>{ev.title}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {new Date(ev.date).toLocaleDateString()} • {ev.venue || 'Campus'}
                  </div>
                </div>
                <Link to="/events" className="btn btn-primary btn-sm">View Event →</Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Sidebar (PDF Page 4) */}
      <aside className="gu-side-stack">
        {/* Popular Communities */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '0.94rem' }}>
              <Users size={16} color="var(--primary)" />
              <span>Popular Communities</span>
            </div>
            <Link to="/communities" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
              View All →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {communities.slice(0, 5).map((c) => (
              <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={c.avatar || `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(c.name || 'C')}`}
                  alt={c.name}
                  style={{ width: 32, height: 32, borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link
                    to={`/communities/${c.slug || c._id}`}
                    style={{ fontSize: '0.83rem', fontWeight: 700, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {c.name}
                  </Link>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {c.memberCount || 0} members
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${c.isCurrentUserMember ? 'btn-secondary' : 'btn-outline'}`}
                  onClick={() => handleJoinCommunity(c)}
                  style={{
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '0.73rem',
                    background: c.isCurrentUserMember ? 'var(--primary-light)' : undefined,
                    color: c.isCurrentUserMember ? 'var(--primary)' : undefined,
                  }}
                >
                  {c.isCurrentUserMember ? '✓ Joined' : '+ Join'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Suggested People */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '0.94rem' }}>
              <UserPlus size={16} color="var(--primary)" />
              <span>Suggested People</span>
            </div>
            <Link to="/people" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
              View All →
            </Link>
          </div>

          {suggestedPeople.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No suggestions available.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {suggestedPeople.map((p) => (
                <div key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img
                    src={p.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(p.name || 'U')}`}
                    alt={p.name}
                    style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link
                      to={`/profile/${p._id}`}
                      style={{ fontSize: '0.83rem', fontWeight: 700, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >
                      {p.name}
                    </Link>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.department || 'Geeta University'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${followingMap[p._id] ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => handleFollowPerson(p)}
                    style={{ borderRadius: '999px', padding: '4px 10px', fontSize: '0.73rem' }}
                  >
                    {followingMap[p._id] ? '✓ Following' : '+ Follow'}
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
