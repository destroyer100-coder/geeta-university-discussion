import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Calendar, MessageSquare, Search, Users } from 'lucide-react';
import { searchApi } from '../../services/api';
import { PostCard } from '../../components/post/PostCard';
import { useAuth } from '../../context/AuthContext';

export const SearchPage = () => {
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [results, setResults] = useState({ posts: [], communities: [], users: [], events: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults({ posts: [], communities: [], users: [], events: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    searchApi
      .search(trimmed)
      .then((res) => {
        if (res.success && res.data) {
          setResults({
            posts: res.data.posts || [],
            communities: res.data.communities || [],
            users: res.data.users || [],
            events: res.data.events || [],
          });
        }
      })
      .catch((err) => {
        setError(err.message || 'Search failed. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Search size={20} color="var(--primary-text, var(--primary))" />
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>
            {q.trim() ? `Search Results for "${q}"` : 'Search Geeta University'}
          </h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Discussions, communities, people, and campus events
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '0.86rem',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Searching discussions, communities, people, and events...
        </div>
      ) : !q.trim() ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
          Use the search bar above (`Ctrl + K`) to find discussions, communities, people, or events.
        </div>
      ) : (
        <>
          {/* People matched */}
          {results.users?.length > 0 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={16} />
                <span>People ({results.users.length})</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))', gap: '12px' }}>
                {results.users.map((person) => {
                  const isMe = currentUser && currentUser._id === person._id;
                  return (
                    <div
                      key={person._id}
                      className="card"
                      style={{ padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}
                    >
                      <Link
                        to={isMe ? '/profile/me' : `/profile/${person._id}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}
                      >
                        <img
                          src={
                            person.avatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(person.name)}`
                          }
                          alt={person.name}
                          style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {person.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {person.department || 'Geeta University'}
                          </div>
                        </div>
                      </Link>
                      {!isMe && currentUser && (
                        <Link to={`/messages/${person._id}`} className="btn btn-secondary btn-sm">
                          <MessageSquare size={13} />
                          <span>Message</span>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Communities matched */}
          {results.communities?.length > 0 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px' }}>
                Matching Communities ({results.communities.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: '12px' }}>
                {results.communities.map((c) => (
                  <Link
                    key={c._id}
                    to={`/communities/${c.slug || c._id}`}
                    className="card"
                    style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}
                  >
                    {c.avatar ? (
                      <img src={c.avatar} alt={c.name} style={{ width: 38, height: 38, borderRadius: '8px', objectFit: 'cover' }} />
                    ) : (
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '8px',
                          background: 'var(--primary)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                        }}
                      >
                        {(c.name || 'C').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{c.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.category || c.type}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Events matched */}
          {results.events?.length > 0 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={16} />
                <span>Events ({results.events.length})</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: '12px' }}>
                {results.events.map((ev) => (
                  <Link
                    key={ev._id}
                    to={`/events/${ev._id}`}
                    className="card"
                    style={{ padding: '14px', display: 'block' }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)', marginBottom: '4px' }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(ev.date).toLocaleDateString()} • {ev.venue}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Posts matched */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>
              Discussions ({results.posts?.length || 0})
            </h3>
            {results.posts?.length === 0 ? (
              <div className="card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No discussions matched &quot;{q}&quot;.
              </div>
            ) : (
              results.posts.map((p) => <PostCard key={p._id} post={p} />)
            )}
          </div>
        </>
      )}
    </div>
  );
};
