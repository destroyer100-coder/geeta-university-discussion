import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Search, Star, UserCheck } from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '../../context/AuthContext';
import { usersApi } from '../../services/api';

export const PeoplePage = () => {
  const { user, switchPersona } = useAuth();
  const isDevelopment = import.meta.env.DEV;
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [followingMap, setFollowingMap] = useState({});

  const fetchPeople = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (roleFilter !== 'All') params.role = roleFilter.toLowerCase();

      const res = await usersApi.getAll(params);
      if (res.success && Array.isArray(res.data)) {
        setPeople(res.data);
        const nextMap = {};
        res.data.forEach((p) => {
          if (p._id) nextMap[p._id] = Boolean(p.isFollowing);
        });
        setFollowingMap(nextMap);
      } else {
        setPeople([]);
      }
    } catch (err) {
      console.error('Failed to load people:', err);
      setPeople([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPeople();
  }, [searchQuery, roleFilter, user?._id]);

  const toggleFollow = async (person) => {
    if (!user) {
      alert('Please sign in to follow members.');
      return;
    }
    const key = person._id || person.email;
    const prevState = Boolean(followingMap[key]);
    setFollowingMap((prev) => ({ ...prev, [key]: !prevState }));

    if (person._id) {
      try {
        const res = await usersApi.toggleFollow('user', person._id);
        if (res?.success) {
          setFollowingMap((prev) => ({ ...prev, [key]: Boolean(res.following) }));
        }
      } catch (err) {
        setFollowingMap((prev) => ({ ...prev, [key]: prevState }));
        alert(err.message || 'Failed to update follow status.');
      }
    }
  };

  const departments = ['All', ...Array.from(new Set(people.map((p) => p.department).filter(Boolean)))];
  const years = ['All', ...Array.from(new Set(people.map((p) => p.year).filter(Boolean)))];

  const visiblePeople = people.filter((p) => {
    const matchesDept = departmentFilter === 'All' || p.department === departmentFilter;
    const matchesYear = yearFilter === 'All' || p.year === yearFilter;
    return matchesDept && matchesYear;
  });

  const peopleYouMayKnow = people.filter((p) => p._id && p._id !== user?._id).slice(0, 4);

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <UserCheck size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">People</h1>
              <p className="gu-page-banner-sub">
                Find and connect with students, seniors, faculty and community members.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs & Search */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {['All', 'Student', 'Faculty'].map((role) => (
              <button
                key={role}
                type="button"
                className={`gu-pill-tab ${roleFilter === role ? 'active' : ''}`}
                onClick={() => setRoleFilter(role)}
              >
                {role === 'All' ? 'All People' : `${role}s`}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search people by name, department, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>
        </div>

        {/* Member List Rows (PDF Page 13) */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            Loading university members...
          </div>
        ) : visiblePeople.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
            <h3>No people found</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
              Try searching with a different name or resetting the filters.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {visiblePeople.map((person) => {
              const isMe =
                user?.email === person.email ||
                (user?._id && person._id && user._id.toString() === person._id.toString());
              const key = person._id || person.email;
              const isFollowing = !!followingMap[key];
              const profileLink = isMe ? '/profile/me' : `/profile/${person._id || person.email}`;
              const isDemoUser = isDevelopment && !user && DEMO_ACCOUNTS.some((d) => d.email === person.email);

              return (
                <div
                  key={key}
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                    padding: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: '1 1 240px' }}>
                    <img
                      src={
                        person.avatar ||
                        `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(person.name || 'User')}`
                      }
                      alt={person.name}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid var(--primary-border)',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <Link to={profileLink} style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-main)' }}>
                          {person.name}
                        </Link>
                        {person.verified && (
                          <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>✓ Verified</span>
                        )}
                        <span
                          className={`badge ${person.role === 'faculty' ? 'badge-primary' : person.role === 'admin' ? 'badge-warning' : 'badge-muted'}`}
                          style={{ fontSize: '0.68rem', textTransform: 'capitalize' }}
                        >
                          {person.role || 'student'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {person.department || 'Geeta University'}{person.year ? ` • ${person.year}` : ''}
                      </div>
                      {person.bio && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '420px' }}>
                          {person.bio}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {isMe ? (
                      <Link to="/profile/me" className="btn btn-primary btn-sm">
                        My Profile
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`btn btn-sm ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                          onClick={() => toggleFollow(person)}
                          style={{ borderRadius: '10px', padding: '6px 14px' }}
                        >
                          {isFollowing ? '✓ Following' : '+ Follow'}
                        </button>
                        {person.role !== 'admin' && (
                          <Link to={`/messages/${person._id}`} className="btn btn-secondary btn-sm">
                            Message
                          </Link>
                        )}
                        <Link to={profileLink} className="btn btn-outline btn-sm">
                          Profile
                        </Link>
                        {isDemoUser && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => switchPersona(person.email)}
                            title="Development demo login"
                          >
                            Login As
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar (PDF Page 13) */}
      <aside className="gu-side-stack">
        {/* Filter People Card */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '12px' }}>
            <Filter size={16} color="var(--primary)" />
            <span>Filter People</span>
          </div>

          <div className="form-group" style={{ marginBottom: '10px' }}>
            <label className="form-label" style={{ fontSize: '0.76rem' }}>Department</label>
            <select
              className="form-control"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '10px' }}>
            <label className="form-label" style={{ fontSize: '0.76rem' }}>Year</label>
            <select
              className="form-control"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              {years.map((y) => (
                <option key={y} value={y}>{y === 'All' ? 'All Years' : y}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label className="form-label" style={{ fontSize: '0.76rem' }}>Role</label>
            <select
              className="form-control"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              {['All', 'Student', 'Faculty'].map((r) => (
                <option key={r} value={r}>{r === 'All' ? 'All Roles' : r}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
            onClick={() => {
              setDepartmentFilter('All');
              setYearFilter('All');
              setRoleFilter('All');
              setSearchQuery('');
            }}
          >
            Clear All
          </button>
        </div>

        {/* People You May Know */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '12px' }}>
            <Star size={16} color="#eab308" />
            <span>People You May Know</span>
          </div>

          {peopleYouMayKnow.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No suggestions available.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {peopleYouMayKnow.map((p) => {
                const key = p._id || p.email;
                const isFollowing = !!followingMap[key];
                return (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                      className={`btn btn-sm ${isFollowing ? 'btn-secondary' : 'btn-outline'}`}
                      onClick={() => toggleFollow(p)}
                      style={{ borderRadius: '999px', padding: '4px 10px', fontSize: '0.73rem' }}
                    >
                      {isFollowing ? '✓' : '+ Follow'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
