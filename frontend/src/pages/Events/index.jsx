import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Flame, MapPin, Plus, Search, X } from 'lucide-react';
import { communitiesApi, eventsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const EVENT_CATEGORIES = ['All', 'Workshop', 'Hackathon', 'Seminar', 'Tech Talk', 'Meetup', 'Cultural', 'Sports'];

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const EventsPage = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [manageableCommunities, setManageableCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'upcoming' | 'past' | 'my'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState(''); // 'YYYY-MM-DD'
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [rsvpLoadingId, setRsvpLoadingId] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    community: '',
    title: '',
    date: '',
    time: '10:00 AM',
    venue: 'Main Auditorium',
    category: 'Workshop',
    description: '',
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const loadEvents = async () => {
    try {
      const res = await eventsApi.getAll();
      if (res.success && res.data) {
        setEvents(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!user) {
      setManageableCommunities([]);
      return;
    }
    communitiesApi
      .getAll()
      .then((res) => {
        if (res?.success && res.data) {
          const allowed = res.data.filter(
            (c) => Boolean(c.canModerate) || c.owner?._id === user._id
          );
          setManageableCommunities(allowed);
          if (allowed.length > 0) {
            setCreateForm((prev) => (prev.community ? prev : { ...prev, community: allowed[0]._id }));
          }
        }
      })
      .catch(() => {});
  }, [user]);

  const handleRSVP = async (eventObj) => {
    if (!user) {
      alert('Please sign in to register for campus events.');
      return;
    }

    const eventId = eventObj._id;
    if (rsvpLoadingId === eventId) return;
    setRsvpLoadingId(eventId);

    const isAttending = (eventObj.attendees || []).some(
      (uid) => (uid._id || uid).toString() === user._id.toString()
    );

    setEvents((prevEvents) =>
      prevEvents.map((ev) => {
        if (ev._id === eventId) {
          const updatedAttendees = isAttending
            ? ev.attendees.filter((uid) => (uid._id || uid).toString() !== user._id.toString())
            : [...(ev.attendees || []), user._id];
          return { ...ev, attendees: updatedAttendees };
        }
        return ev;
      })
    );

    try {
      const res = await eventsApi.rsvp(eventId);
      if (res.success && res.data) {
        setEvents((prev) => prev.map((ev) => (ev._id === eventId ? res.data : ev)));
      }
    } catch (err) {
      alert(err.message || 'Failed to update RSVP');
      loadEvents();
    } finally {
      setRsvpLoadingId(null);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const res = await eventsApi.create(createForm);
      if (res.success) {
        setShowCreateModal(false);
        setCreateForm((prev) => ({ ...prev, title: '', date: '', description: '' }));
        loadEvents();
      }
    } catch (err) {
      setCreateError(err.message || 'Could not create event.');
    } finally {
      setCreating(false);
    }
  };

  const toDateKey = (dateObj) => {
    const d = new Date(dateObj);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const eventDateKeys = new Set(events.map((ev) => toDateKey(ev.date)).filter(Boolean));

  const now = new Date();
  const filteredEvents = events.filter((ev) => {
    const matchesCat =
      selectedCategory === 'All' ||
      (ev.category || '').toLowerCase() === selectedCategory.toLowerCase();

    const evDate = new Date(ev.date);
    const isAttending = Boolean(
      user && (ev.attendees || []).some((uid) => (uid._id || uid).toString() === user._id.toString())
    );
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'upcoming' && evDate >= now) ||
      (activeTab === 'past' && evDate < now) ||
      (activeTab === 'my' && isAttending);

    const matchesDate = !selectedDateFilter || toDateKey(ev.date) === selectedDateFilter;

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (ev.title || '').toLowerCase().includes(q) ||
      (ev.venue || '').toLowerCase().includes(q) ||
      (ev.description || '').toLowerCase().includes(q);

    return matchesCat && matchesTab && matchesDate && matchesSearch;
  });

  // Mini Calendar grid
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const upcomingHighlights = events.filter((ev) => new Date(ev.date) >= now).slice(0, 3);

  return (
    <div className="gu-split-grid">
      {/* Left Main Content */}
      <div>
        <div className="gu-page-banner">
          <div className="gu-page-banner-bg" />
          <div className="gu-page-banner-content">
            <div className="gu-page-banner-icon">
              <Calendar size={24} />
            </div>
            <div>
              <h1 className="gu-page-banner-title">Events</h1>
              <p className="gu-page-banner-sub">
                Discover and participate in campus events, workshops, talks and more.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreateModal(true)}
            style={{ position: 'relative', zIndex: 1 }}
          >
            <Plus size={16} />
            <span>Create Event</span>
          </button>
        </div>

        {/* Tabs & Search/Category Bar */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
          <div className="gu-pill-tabs" style={{ marginBottom: '12px' }}>
            {[
              { id: 'all', label: 'All Events' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Past' },
              ...(user ? [{ id: 'my', label: 'My Events' }] : []),
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`gu-pill-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '36px' }}
              />
            </div>

            <select
              className="form-control"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: 'auto', minWidth: '150px' }}
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            {selectedDateFilter && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedDateFilter('')}
              >
                Date: {selectedDateFilter} ✕
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            Loading campus events...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📅</div>
            <h3>No events found</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '6px' }}>
              No events match this filter right now.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredEvents.map((ev) => {
              const d = new Date(ev.date);
              const isAttending = Boolean(
                user &&
                  (ev.attendees || []).some(
                    (uid) => (uid._id || uid).toString() === user._id.toString()
                  )
              );
              const attendeesCount = ev.attendees?.length || 0;

              return (
                <div
                  key={ev._id}
                  className="card"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(130px, 165px) minmax(0, 1fr)',
                    gap: '16px',
                    padding: '16px',
                    border: isAttending ? '1.5px solid var(--primary-border)' : '1px solid var(--border-color)',
                    alignItems: 'center',
                  }}
                >
                  {/* Left Event Poster Tile (PDF Page 3) */}
                  <div
                    style={{
                      height: '108px',
                      borderRadius: '12px',
                      padding: '12px',
                      background: 'linear-gradient(135deg, #06441e 0%, #0b5d2a 100%)',
                      color: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#bbf7d0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {ev.category || 'Campus Event'}
                    </span>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', lineHeight: 1.25, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {ev.title}
                    </div>
                  </div>

                  {/* Right Event Info & Register Button */}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                      <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                        {ev.category || 'Event'}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {attendeesCount} registered
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.06rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
                      {ev.title}
                    </h3>

                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '10px', lineHeight: 1.45 }}>
                      {ev.description || 'Join fellow Geeta University students and faculty for this session.'}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        <span>📅 {d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        <span>⏰ {ev.time || '10:00 AM'}</span>
                        <span><MapPin size={12} style={{ verticalAlign: 'middle' }} /> {ev.venue || 'Campus'}</span>
                      </div>

                      <button
                        type="button"
                        className={`btn btn-sm ${isAttending ? 'btn-secondary' : 'btn-primary'}`}
                        style={{
                          borderRadius: '10px',
                          padding: '6px 14px',
                          fontWeight: 700,
                          background: isAttending ? 'var(--primary-light)' : undefined,
                          color: isAttending ? 'var(--primary)' : undefined,
                          borderColor: isAttending ? 'var(--primary-border)' : undefined,
                        }}
                        onClick={() => handleRSVP(ev)}
                        disabled={rsvpLoadingId === ev._id}
                      >
                        {rsvpLoadingId === ev._id
                          ? 'Updating...'
                          : isAttending
                            ? '✓ Registered'
                            : 'Register →'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar (PDF Page 3) */}
      <aside className="gu-side-stack">
        <button
          type="button"
          className="gu-side-cta-btn"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={18} />
          <span>Create an Event</span>
        </button>

        {/* Event Calendar */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '12px' }}>
            <Calendar size={16} color="var(--primary)" />
            <span>Event Calendar</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setCalendarCursor(new Date(year, month - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <strong style={{ fontSize: '0.86rem' }}>
              {calendarCursor.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </strong>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setCalendarCursor(new Date(year, month + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            {WEEK_DAYS.map((wd) => (
              <div key={wd} style={{ fontWeight: 600 }}>{wd}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>
            {calendarCells.map((dayNum, idx) => {
              if (!dayNum) return <div key={`empty-${idx}`} />;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const hasEvent = eventDateKeys.has(dateKey);
              const isSelected = selectedDateFilter === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDateFilter(isSelected ? '' : dateKey)}
                  style={{
                    height: '28px',
                    borderRadius: '50%',
                    border: 'none',
                    fontSize: '0.76rem',
                    fontWeight: hasEvent || isSelected ? 800 : 500,
                    cursor: 'pointer',
                    background: isSelected
                      ? 'var(--primary)'
                      : hasEvent
                        ? 'var(--primary-light)'
                        : 'transparent',
                    color: isSelected
                      ? '#ffffff'
                      : hasEvent
                        ? 'var(--primary)'
                        : 'var(--text-main)',
                  }}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming Highlights */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', marginBottom: '10px' }}>
            <Flame size={16} color="#f59e0b" />
            <span>Upcoming Highlights</span>
          </div>

          {upcomingHighlights.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              No upcoming event highlights right now.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {upcomingHighlights.map((ev) => {
                const d = new Date(ev.date);
                return (
                  <div key={ev._id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '10px',
                        background: 'var(--primary-light)',
                        border: '1px solid var(--primary-border)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <span style={{ fontSize: '0.6rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                        {d.toLocaleString('en-US', { month: 'short' })}
                      </span>
                      <span style={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1 }}>
                        {d.getDate()}
                      </span>
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {ev.title}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {ev.venue || 'Campus'} • {ev.time || '10:00 AM'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowCreateModal(false); }}>
          <div className="modal-content" style={{ maxWidth: '520px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Create Campus Event</h2>
              <button type="button" className="btn-icon" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>

            {!user ? (
              <div style={{ textAlign: 'center', padding: '16px 8px' }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  Please sign in with your Geeta University account to create a campus event.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <Link to="/login" className="btn btn-primary" onClick={() => setShowCreateModal(false)}>
                    Sign In
                  </Link>
                </div>
              </div>
            ) : manageableCommunities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '16px 8px' }}>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
                  Only community heads and moderators can publish official events. Create a community or ask a community head for moderator access.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Close
                  </button>
                  <Link to="/communities/create" className="btn btn-primary" onClick={() => setShowCreateModal(false)}>
                    Create a Community
                  </Link>
                </div>
              </div>
            ) : (
            <>
            {createError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '14px' }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateEvent}>
              <div className="form-group">
                <label className="form-label">Host Community</label>
                <select
                  className="form-control"
                  value={createForm.community}
                  onChange={(e) => setCreateForm({ ...createForm, community: e.target.value })}
                  required
                >
                  {manageableCommunities.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Event Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Tech Talk: AI in Real World"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 10:00 AM - 1:00 PM"
                    value={createForm.time}
                    onChange={(e) => setCreateForm({ ...createForm, time: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Venue</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Main Auditorium"
                    value={createForm.venue}
                    onChange={(e) => setCreateForm({ ...createForm, venue: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  >
                    {EVENT_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={3}
                  className="form-control"
                  placeholder="Share agenda, speakers, eligibility, or registration instructions..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Publish Event'}
                </button>
              </div>
            </form>
            </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
