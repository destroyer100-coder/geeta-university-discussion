import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Search, Send, Trash2 } from 'lucide-react';
import { io } from 'socket.io-client';
import { getAuthToken, messagesApi, usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import './Messages.css';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV
    ? 'http://localhost:5000'
    : 'https://geeta-university-discussion.onrender.com');

const avatarFor = (u) =>
  u?.avatar ||
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u?.name || 'User')}`;

export const MessagesPage = () => {
  const { userId: paramUserId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [peopleSearch, setPeopleSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const activePeerRef = useRef(paramUserId || '');
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    activePeerRef.current = paramUserId || '';
    setIsPeerTyping(false);
  }, [paramUserId]);

  const loadConversations = async () => {
    if (!user) return;
    try {
      const res = await messagesApi.getConversations();
      if (res.success) {
        setConversations(res.data || []);
      }
    } catch {
      // ignore transient poll errors
    } finally {
      setLoadingConvs(false);
    }
  };

  const loadMessages = async (targetUserId, showSpinner = false) => {
    if (!user || !targetUserId) return;
    if (showSpinner) setLoadingMsgs(true);
    try {
      const res = await messagesApi.getWithUser(targetUserId);
      if (res.success) {
        setMessages(res.data || []);
      }
    } catch (err) {
      setError(err.message || 'Could not load messages.');
    } finally {
      if (showSpinner) setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setLoadingConvs(false);
      return undefined;
    }

    loadConversations();

    const token = getAuthToken();
    if (!token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      loadConversations();
      if (activePeerRef.current) {
        loadMessages(activePeerRef.current, false);
      }
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('message:new', (msg) => {
      if (!msg?._id) return;
      const senderId = (msg.sender?._id || msg.sender || '').toString();
      const receiverId = (msg.receiver?._id || msg.receiver || '').toString();
      const activePeer = activePeerRef.current;

      if (activePeer && (senderId === activePeer || receiverId === activePeer)) {
        setMessages((prev) =>
          prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
        );
        if (senderId === activePeer) {
          setIsPeerTyping(false);
        }
      }

      loadConversations();
    });

    socket.on('message:deleted', ({ messageId } = {}) => {
      if (!messageId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? { ...m, isDeleted: true, body: '[Message deleted by sender]' }
            : m
        )
      );
      loadConversations();
    });

    socket.on('typing:start', ({ fromUserId } = {}) => {
      if (fromUserId && fromUserId === activePeerRef.current) {
        setIsPeerTyping(true);
      }
    });

    socket.on('typing:stop', ({ fromUserId } = {}) => {
      if (fromUserId && fromUserId === activePeerRef.current) {
        setIsPeerTyping(false);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [user?._id]);

  useEffect(() => {
    if (!user || !paramUserId) {
      if (!paramUserId) setSelectedUser(null);
      return;
    }

    const fromConv = conversations.find((c) => c.user?._id === paramUserId)?.user;
    if (fromConv) {
      setSelectedUser(fromConv);
    } else {
      usersApi
        .getProfile(paramUserId)
        .then((res) => {
          if (res?.success && res.data) {
            setSelectedUser(res.data);
          }
        })
        .catch(() => {});
    }

    loadMessages(paramUserId, true);
  }, [paramUserId, user, conversations.length]);

  useEffect(() => {
    const q = peopleSearch.trim();
    if (!user || !q) {
      setSearchResults([]);
      return undefined;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await usersApi.getAll({ search: q, limit: 8 });
        if (res?.success) {
          setSearchResults((res.data || []).filter((u) => u._id !== user._id));
        }
      } catch {
        setSearchResults([]);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [peopleSearch, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isPeerTyping]);

  if (!user) {
    return (
      <div className="card" style={{ padding: '40px 24px', textAlign: 'center' }}>
        <MessageCircle size={40} color="var(--primary-text, var(--primary))" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '6px' }}>
          Sign In to Message Members
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
          Connect and chat directly with Geeta University students and faculty.
        </p>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  const handleSelectUser = (u) => {
    if (!u?._id) return;
    setError('');
    setSelectedUser(u);
    setPeopleSearch('');
    setSearchResults([]);
    navigate(`/messages/${u._id}`);
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);

    const targetId = selectedUser?._id || paramUserId;
    if (!socketRef.current || !targetId) return;

    if (val.trim()) {
      socketRef.current.emit('typing:start', { toUserId: targetId });
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => {
        socketRef.current?.emit('typing:stop', { toUserId: targetId });
      }, 1500);
    } else {
      socketRef.current.emit('typing:stop', { toUserId: targetId });
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const targetId = selectedUser?._id || paramUserId;
    if (!targetId || !text.trim() || sending) return;
    setSending(true);
    setError('');
    window.clearTimeout(typingTimeoutRef.current);
    socketRef.current?.emit('typing:stop', { toUserId: targetId });

    try {
      const res = await messagesApi.send(targetId, text.trim());
      if (res.success && res.data) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data]
        );
        setText('');
        loadConversations();
      }
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteForMe = async (msgId) => {
    try {
      const res = await messagesApi.deleteForMe(msgId);
      if (res.success) {
        setMessages((prev) => prev.filter((m) => m._id !== msgId));
      }
    } catch (err) {
      setError(err.message || 'Could not delete message.');
    }
  };

  const handleDeleteForEveryone = async (msgId) => {
    try {
      const res = await messagesApi.deleteForEveryone(msgId);
      if (res.success) {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === msgId ? { ...m, isDeleted: true, body: '[Message deleted by sender]' } : m
          )
        );
        loadConversations();
      }
    } catch (err) {
      setError(err.message || 'Could not unsend message.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className={`card messages-shell${paramUserId ? ' has-active' : ''}`}>
        {/* Left Conversations & New Chat Sidebar */}
        <div className="messages-sidebar">
          <div className="messages-sidebar-head">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h1 style={{ fontSize: '1.08rem', fontWeight: 800, margin: 0 }}>
                Messages
              </h1>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: socketConnected ? '#16a34a' : 'var(--text-muted)',
                }}
                title={socketConnected ? 'Real-time Socket.IO connected' : 'Connecting...'}
              >
                {socketConnected ? '● Live' : '○ Connecting'}
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                className="form-control"
                placeholder="Start new chat (search people)..."
                value={peopleSearch}
                onChange={(e) => setPeopleSearch(e.target.value)}
                style={{ paddingLeft: '34px', fontSize: '0.82rem' }}
              />
            </div>

            {searchResults.length > 0 && (
              <div
                style={{
                  marginTop: '8px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  background: 'var(--bg-muted)',
                  maxHeight: '200px',
                  overflowY: 'auto',
                }}
              >
                {searchResults.map((person) => (
                  <button
                    key={person._id}
                    type="button"
                    className="messages-conv-item"
                    onClick={() => handleSelectUser(person)}
                  >
                    <img
                      src={avatarFor(person)}
                      alt={person.name}
                      style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {person.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {person.department || 'Geeta University'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="messages-conv-list">
            {loadingConvs ? (
              <div style={{ padding: '14px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: '18px 12px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No conversations yet. Search a member above or click Message on any profile!
              </div>
            ) : (
              conversations.map((conv) => {
                const other = conv.user;
                if (!other) return null;
                const isActive = paramUserId === other._id;
                return (
                  <button
                    key={conv._id}
                    type="button"
                    className={`messages-conv-item${isActive ? ' active' : ''}`}
                    onClick={() => handleSelectUser(other)}
                  >
                    <img
                      src={avatarFor(other)}
                      alt={other.name}
                      style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {other.name}
                        </strong>
                        {conv.unreadCount > 0 && (
                          <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {conv.lastMessage || 'Start chatting...'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Chat Thread */}
        <div className="messages-thread">
          {!paramUserId ? (
            <div style={{ margin: 'auto', textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
              <MessageCircle size={40} style={{ margin: '0 auto 10px', opacity: 0.7 }} />
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)', marginBottom: '4px' }}>
                Select a conversation
              </div>
              <div style={{ fontSize: '0.84rem' }}>
                Choose an existing chat or search a student/faculty member on the left.
              </div>
            </div>
          ) : (
            <>
              <div className="messages-thread-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => navigate('/messages')}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <img
                    src={avatarFor(selectedUser)}
                    alt={selectedUser?.name || 'Member'}
                    style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {selectedUser?.name || 'Member'}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: isPeerTyping ? '#16a34a' : 'var(--text-muted)', fontWeight: isPeerTyping ? 700 : 400 }}>
                      {isPeerTyping ? 'Typing...' : selectedUser?.department || 'Geeta University'}
                    </div>
                  </div>
                </div>

                {selectedUser?._id && (
                  <Link to={`/profile/${selectedUser._id}`} className="btn btn-secondary btn-sm">
                    View Profile
                  </Link>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    margin: '10px 14px 0',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                  }}
                >
                  {error}
                </div>
              )}

              <div className="messages-scroll">
                {loadingMsgs ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No messages yet. Say hello!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const senderId = msg.sender?._id || msg.sender;
                    const isMine = senderId?.toString() === user._id.toString();
                    return (
                      <div key={msg._id} className={`msg-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                        <div className="msg-bubble">{msg.body}</div>
                        <div className="msg-meta">
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteForMe(msg._id)}
                            title="Delete for me"
                            style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0 }}
                          >
                            <Trash2 size={11} />
                          </button>
                          {isMine && !msg.isDeleted && (
                            <button
                              type="button"
                              onClick={() => handleDeleteForEveryone(msg._id)}
                              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: '0.68rem', textDecoration: 'underline' }}
                            >
                              Unsend
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form className="msg-composer" onSubmit={handleSend}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Write a message..."
                  maxLength={2000}
                  value={text}
                  onChange={handleTextChange}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={sending || !text.trim()}
                  style={{ height: '38px', padding: '0 16px' }}
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
