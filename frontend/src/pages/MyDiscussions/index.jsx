import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Clock, MessagesSquare, Plus, Search, XCircle, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { postsApi } from '../../services/api';
import { PostCard } from '../../components/post/PostCard';

export const MyDiscussionsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'pending' | 'rejected'
  const [searchTerm, setSearchTerm] = useState('');

  const fetchMyPosts = async () => {
    if (!user?._id) return;
    setLoading(true);
    try {
      const res = await postsApi.getAll({ author: user._id });
      if (res.success && res.data) {
        setPosts(res.data);
      }
    } catch (err) {
      console.error('Failed to load my discussions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (user?._id) {
        fetchMyPosts();
      } else {
        setLoading(false);
      }
    }
  }, [user?._id, authLoading]);

  const counts = {
    all: posts.length,
    published: posts.filter((p) => p.status === 'published' || p.status === 'locked' || p.status === 'edited').length,
    pending: posts.filter((p) => p.status === 'pending').length,
    rejected: posts.filter((p) => p.status === 'rejected').length,
  };

  const totalComments = posts.reduce((acc, p) => acc + (p.commentsCount || 0), 0);
  const totalLikes = posts.reduce((acc, p) => acc + (p.likesCount ?? (p.likes?.length || 0)), 0);

  const filteredPosts = posts.filter((p) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'published'
        ? p.status === 'published' || p.status === 'locked' || p.status === 'edited'
        : p.status === statusFilter);
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p.title || '').toLowerCase().includes(q) ||
      (p.body || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <MessagesSquare size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">My Discussions</h1>
              <p className="gu-page-banner-sub">
                Manage, create and track all your discussions on the forum.
              </p>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '14px 16px', marginBottom: '16px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {[
              { id: 'all', label: `All Posts (${counts.all})` },
              { id: 'published', label: `Published (${counts.published})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'rejected', label: `Rejected (${counts.rejected})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`gu-pill-tab ${statusFilter === tab.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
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
              placeholder="Search your discussions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>Loading your discussions...</div>
        ) : !user ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <h3>Sign in to view your discussions</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '8px 0 16px' }}>
              Log in with your Geeta University account to track your published and pending posts.
            </p>
            <Link to="/login" className="btn btn-primary">
              Sign In
            </Link>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <h3>No discussions match this filter</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '8px 0 16px' }}>
              Ask a doubt or share a discussion with your peers!
            </p>
            <Link to="/create" className="btn btn-primary">
              + Create Post
            </Link>
          </div>
        ) : (
          filteredPosts.map((p) => (
            <PostCard key={p._id} post={p} onPostUpdated={fetchMyPosts} />
          ))
        )}
      </div>

      {/* Right Sidebar (PDF Page 8) */}
      <aside className="gu-side-stack">
        <Link to="/create" className="gu-side-cta-btn">
          <Plus size={18} />
          <span>Create New Post</span>
        </Link>

        {/* Your Discussion Stats */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '12px' }}>
            <BarChart3 size={16} color="var(--primary)" />
            <span>Your Discussion Stats</span>
          </div>

          <div className="gu-stats-grid-2x2">
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{counts.all}</span>
              <span className="gu-stat-label">Total Posts</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{counts.published}</span>
              <span className="gu-stat-label">Published</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{totalComments}</span>
              <span className="gu-stat-label">Total Comments</span>
            </div>
            <div className="gu-stat-tile">
              <span className="gu-stat-num">{totalLikes}</span>
              <span className="gu-stat-label">Total Likes</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Zap size={16} color="#d97706" />
            <span>Quick Actions</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <Link to="/create" className="gu-side-row-link">
              <span>✏️ Create New Post</span>
              <span>›</span>
            </Link>
            <button
              type="button"
              className="gu-side-row-link"
              onClick={() => setStatusFilter('pending')}
            >
              <span><Clock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Pending for Review ({counts.pending})</span>
              <span>›</span>
            </button>
            <button
              type="button"
              className="gu-side-row-link"
              onClick={() => setStatusFilter('rejected')}
            >
              <span><XCircle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Rejected Posts ({counts.rejected})</span>
              <span>›</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
