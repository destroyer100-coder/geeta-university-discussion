import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bookmark, Search, Zap } from 'lucide-react';
import { usersApi } from '../../services/api';
import { PostCard } from '../../components/post/PostCard';

export const SavedPage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const loadSaved = () => {
    setLoading(true);
    usersApi
      .getSaved()
      .then((res) => {
        if (res.success && res.data) setPosts(res.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const discussionCount = posts.filter((p) => p.type === 'discussion').length;
  const questionCount = posts.filter((p) => p.type === 'question' || p.isQuestion).length;
  const announcementCount = posts.filter((p) => p.type === 'announcement').length;

  const filteredPosts = posts.filter((p) => {
    const matchesType =
      typeFilter === 'all' ||
      (typeFilter === 'question' ? p.type === 'question' || p.isQuestion : p.type === typeFilter);
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p.title || '').toLowerCase().includes(q) ||
      (p.body || '').toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <Bookmark size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">Saved</h1>
              <p className="gu-page-banner-sub">
                Your bookmarked discussions, questions, and important campus posts.
              </p>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '14px 16px', marginBottom: '16px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {[
              { id: 'all', label: `All Saved (${posts.length})` },
              { id: 'discussion', label: `Discussions (${discussionCount})` },
              { id: 'question', label: `Questions (${questionCount})` },
              { id: 'announcement', label: `Announcements (${announcementCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`gu-pill-tab ${typeFilter === tab.id ? 'active' : ''}`}
                onClick={() => setTypeFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', maxWidth: '420px' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search in saved..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>Loading saved posts...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '2rem', marginBottom: '10px' }}>🔖</div>
            <h3>No saved discussions</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Click the &quot;Save&quot; button on any post to keep it here for quick revision.
            </p>
          </div>
        ) : (
          filteredPosts.map((p) => (
            <PostCard key={p._id} post={p} onPostUpdated={loadSaved} />
          ))
        )}
      </div>

      {/* Right Sidebar (PDF Page 15) */}
      <aside className="gu-side-stack">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '12px' }}>
            <BarChart3 size={16} color="var(--primary)" />
            <span>Saved Overview</span>
          </div>

          <div className="gu-stats-grid-2x2">
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{posts.length}</span>
              <span className="gu-stat-label">Total Saved</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{discussionCount}</span>
              <span className="gu-stat-label">Discussions</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{questionCount}</span>
              <span className="gu-stat-label">Questions</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{announcementCount}</span>
              <span className="gu-stat-label">Notices</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Zap size={16} color="#d97706" />
            <span>Quick Actions</span>
          </div>

          <Link to="/explore" className="gu-side-row-link">
            <span>🧭 Explore Discussions</span>
            <span>›</span>
          </Link>
          <Link to="/my-discussions" className="gu-side-row-link">
            <span>💬 My Discussions</span>
            <span>›</span>
          </Link>
        </div>
      </aside>
    </div>
  );
};
