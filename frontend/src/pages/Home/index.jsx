import React, { useState, useEffect } from 'react';
import { BarChart2, Clock, FileText, Flame, Image as ImageIcon, PenSquare, Star } from 'lucide-react';
import { PostCard } from '../../components/post/PostCard';
import { postsApi, platformApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const Home = ({ onOpenCreatePost }) => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('latest');
  const [selectedTag, setSelectedTag] = useState('');
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    platformApi.getPublicConfig()
      .then((res) => {
        if (res?.success && res.data?.announcementEnabled && res.data?.announcementText) {
          setBanner(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = { sort: activeFilter };
      if (selectedTag) params.tag = selectedTag;
      const res = await postsApi.getAll(params);
      if (res.success && res.data) {
        setPosts(res.data);
      }
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [activeFilter, selectedTag]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Scholar';

  return (
    <div>
      {/* Campus Hero Banner (Matching PDF Home Page) */}
      <div
        className="gu-page-banner gu-home-hero"
        style={{
          padding: '22px 24px',
        }}
      >
        <div className="gu-page-banner-bg" style={{ width: '48%', opacity: 0.9 }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '62%' }}>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: 'var(--primary-text, var(--primary))',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '4px',
            }}
          >
            Geeta University
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.3rem, 2.2vw, 1.75rem)',
              fontWeight: 800,
              color: 'var(--text-main)',
              letterSpacing: '-0.02em',
              marginBottom: '6px',
            }}
          >
            Campus Discussion <span className="gu-home-hero-accent">Forum</span>
          </h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Ask • Discuss • Learn • Collaborate • Grow Together
          </p>
        </div>
      </div>

      {banner && (
        <div
          className={`badge ${banner.announcementTone === 'warning' ? 'badge-warning' : banner.announcementTone === 'success' ? 'badge-success' : 'badge-campus'}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '11px 16px',
            borderRadius: '12px',
            marginBottom: '14px',
            fontSize: '0.84rem',
          }}
        >
          <span>
            {banner.announcementTitle ? <strong>{banner.announcementTitle}: </strong> : null}
            {banner.announcementText}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            style={{ border: 'none', background: 'transparent', color: 'inherit', fontWeight: 800, cursor: 'pointer' }}
            aria-label="Dismiss announcement"
          >
            ×
          </button>
        </div>
      )}

      {/* Quick Post Trigger Bar (opens CreatePostModal on click) */}
      <div
        className="home-cta-card"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '12px 16px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <button
          type="button"
          onClick={() => onOpenCreatePost?.()}
          style={{
            flex: '1 1 220px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'var(--bg-muted)',
            border: '1px solid var(--border-color)',
            borderRadius: '999px',
            padding: '7px 14px',
            cursor: 'pointer',
            textAlign: 'left',
            color: 'var(--text-muted)',
          }}
        >
          <img
            src={
              user?.avatar ||
              `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(firstName)}`
            }
            alt={firstName}
            style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }}
          />
          <span style={{ fontSize: '0.86rem' }}>
            What&apos;s on your mind, {firstName}?
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn-icon"
            title="Attach Image"
            onClick={() => onOpenCreatePost?.()}
          >
            <ImageIcon size={18} />
          </button>
          <button
            type="button"
            className="btn-icon"
            title="Attach PDF, DOC, DOCX, or ZIP (Max 10 MB)"
            onClick={() => onOpenCreatePost?.()}
          >
            <FileText size={18} />
          </button>
          <button
            type="button"
            className="btn-icon"
            title="Create Poll"
            onClick={() => onOpenCreatePost?.()}
          >
            <BarChart2 size={18} />
          </button>

          <button
            id="home-create-post-trigger"
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenCreatePost?.()}
            style={{ padding: '8px 18px', borderRadius: '10px', gap: '7px' }}
          >
            <PenSquare size={15} />
            <span>Create Post</span>
          </button>
        </div>
      </div>

      {/* Feed Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
        <div className="gu-pill-tabs" style={{ marginBottom: 0 }}>
          {[
            { key: 'latest', label: 'Latest', icon: Clock },
            { key: 'trending', label: 'Trending', icon: Flame },
            { key: 'helpful', label: 'Most Helpful', icon: Star },
          ].map(({ key, label, icon: TabIcon }) => (
            <button
              key={key}
              type="button"
              className={`gu-pill-tab ${activeFilter === key ? 'active' : ''}`}
              onClick={() => setActiveFilter(key)}
            >
              <TabIcon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {selectedTag && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="badge badge-primary">Filtered: #{selectedTag}</span>
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.75rem', color: '#ef4444' }}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Post List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Loading discussions...
        </div>
      ) : posts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '2rem', marginBottom: '10px' }}>💬</div>
          <h3>No discussions found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '8px 0 16px' }}>
            Be the first to start a conversation in this topic!
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onOpenCreatePost?.()}>
            Create Post
          </button>
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            onPostUpdated={fetchPosts}
          />
        ))
      )}
    </div>
  );
};
