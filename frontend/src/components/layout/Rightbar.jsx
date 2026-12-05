import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Megaphone, MessageSquare, Search, UserPlus, Zap } from 'lucide-react';
import { eventsApi } from '../../services/api';

export const Rightbar = () => {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    eventsApi
      .getAll()
      .then((res) => {
        if (res.success && res.data) {
          setEvents(res.data.slice(0, 3));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <aside className="right-sidebar">
      {/* Upcoming Events (PDF Page 5) */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} color="var(--primary)" />
            <span>Upcoming Events</span>
          </div>
          <Link to="/events" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
            View All →
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {events.length > 0 ? (
            events.map((ev, idx) => {
              const d = new Date(ev.date);
              const day = d.getDate();
              const month = d.toLocaleString('en-US', { month: 'short' });

              return (
                <Link
                  key={ev._id || idx}
                  to="/events"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    textDecoration: 'none',
                    color: 'inherit',
                    padding: '4px 0',
                  }}
                >
                  <div
                    style={{
                      background: 'var(--primary-light)',
                      border: '1px solid var(--primary-border)',
                      borderRadius: '10px',
                      width: '44px',
                      height: '44px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      {month}
                    </span>
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                      {day}
                    </span>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {ev.venue || 'Geeta Campus'} • {ev.time || '10:00 AM'}
                    </div>
                  </div>
                  <ChevronRight size={15} color="var(--text-light)" style={{ flexShrink: 0 }} />
                </Link>
              );
            })
          ) : (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No upcoming events scheduled.</div>
          )}
        </div>
      </div>

      {/* Quick Actions (PDF Page 5 — real routes only, no Resource Library) */}
      <div className="card">
        <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Zap size={16} color="#d97706" />
          <span>Quick Actions</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <Link
            to="/communities/create"
            className="btn btn-secondary btn-sm"
            style={{ flexDirection: 'column', padding: '12px 8px', height: 'auto', textAlign: 'center', gap: '6px' }}
          >
            <UserPlus size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.74rem' }}>Create a Community</span>
          </Link>
          <Link
            to="/people"
            className="btn btn-secondary btn-sm"
            style={{ flexDirection: 'column', padding: '12px 8px', height: 'auto', textAlign: 'center', gap: '6px' }}
          >
            <Search size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.74rem' }}>Find People</span>
          </Link>
          <Link
            to="/events"
            className="btn btn-secondary btn-sm"
            style={{ flexDirection: 'column', padding: '12px 8px', height: 'auto', textAlign: 'center', gap: '6px' }}
          >
            <Calendar size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.74rem' }}>Campus Events</span>
          </Link>
          <Link
            to="/my-discussions"
            className="btn btn-secondary btn-sm"
            style={{ flexDirection: 'column', padding: '12px 8px', height: 'auto', textAlign: 'center', gap: '6px' }}
          >
            <MessageSquare size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.74rem' }}>My Discussions</span>
          </Link>
        </div>
      </div>

      {/* Campus Announcements (PDF Page 5) */}
      <div className="card gu-announcements-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Megaphone size={17} color="#f59e0b" />
          <span style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Campus Announcements
          </span>
        </div>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '12px' }}>
          Stay updated with the latest university notices, announcements, and opportunities.
        </p>
        <Link
          to="/explore?type=announcement"
          className="btn btn-sm gu-announcements-btn"
        >
          View Announcements →
        </Link>
      </div>
    </aside>
  );
};
