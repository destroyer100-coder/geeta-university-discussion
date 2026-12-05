import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart2,
  Bold,
  Check,
  Clock,
  Code,
  FileText,
  FolderPlus,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Italic,
  Link2,
  List,
  Lock,
  Megaphone,
  MessageSquare,
  PenSquare,
  Quote,
  Send,
  Users,
  X,
} from 'lucide-react';
import { communitiesApi, postsApi, uploadsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { RequestToPostModal } from '../community/RequestToPostModal';
import './CreatePostModal.css';

const sanitizeCommunityId = (value) => (typeof value === 'string' ? value : '');

const postPolicyLabels = {
  EVERYONE: 'Open to all',
  MEMBERS: 'Members Only',
  APPROVED_USERS: 'Approved Users Only',
  HEAD_MODS: 'Head & Mods Only',
  CUSTOM: 'Custom (select users)',
};

const GLOBAL_PERMISSION_INFO = {
  community: null,
  permission: {
    allowed: true,
    requireApproval: false,
    reason: 'Campus-wide discussion: Open to all members',
  },
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.zip'];
const BLOCKED_MEDIA_EXTENSIONS = [
  '.mp4',
  '.webm',
  '.mov',
  '.avi',
  '.mkv',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.aac',
  '.flac',
];

const POST_TYPE_OPTIONS = [
  { id: 'discussion', label: 'Discussion', icon: MessageSquare },
  { id: 'question', label: 'Question', icon: HelpCircle },
  { id: 'announcement', label: 'Announcement', icon: Megaphone },
];

export const CreatePostModal = ({
  isOpen,
  onClose,
  initialCommunityId = null,
  onPostCreated,
  isInline = false,
}) => {
  const { user } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState(() =>
    sanitizeCommunityId(initialCommunityId)
  );
  const [permissionInfo, setPermissionInfo] = useState(() =>
    sanitizeCommunityId(initialCommunityId) ? null : GLOBAL_PERMISSION_INFO
  );
  const [checkingPermission, setCheckingPermission] = useState(false);
  const permissionRequestRef = useRef(0);

  // Post form state
  const [activeTab, setActiveTab] = useState('edit'); // 'edit' | 'preview'
  const [postType, setPostType] = useState('discussion');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [allowComments, setAllowComments] = useState(true);
  const [isQuestion, setIsQuestion] = useState(false);

  // Attachment Sub-panels
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkPreview, setLinkPreview] = useState(null);

  // Poll state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);

  // Staged multi-attachments
  const [attachments, setAttachments] = useState([]);
  const [folderPaths, setFolderPaths] = useState([]);
  const [poll, setPoll] = useState(null);

  // Hidden File Inputs
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Modals & submission state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const nextId = sanitizeCommunityId(initialCommunityId);
      setSelectedCommunityId(nextId);
      setPermissionInfo(nextId ? null : GLOBAL_PERMISSION_INFO);
      refreshPermission(nextId);
      communitiesApi
        .getAll()
        .then((res) => {
          if (res.success && res.data) {
            setCommunities(res.data);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, initialCommunityId]);

  const refreshPermission = async (communityId) => {
    const seq = ++permissionRequestRef.current;
    const targetId = sanitizeCommunityId(communityId);

    if (!targetId) {
      setCheckingPermission(false);
      setPermissionInfo(GLOBAL_PERMISSION_INFO);
      return;
    }

    setCheckingPermission(true);
    try {
      const res = await communitiesApi.getById(targetId);
      if (seq !== permissionRequestRef.current) return;
      if (res.success && res.data) {
        setPermissionInfo({
          community: res.data,
          permission: res.data.currentUserPermission || {
            allowed: false,
            reason: 'Not logged in',
          },
        });
      }
    } catch {
      if (seq !== permissionRequestRef.current) return;
      setPermissionInfo(null);
    } finally {
      if (seq === permissionRequestRef.current) setCheckingPermission(false);
    }
  };

  useEffect(() => {
    refreshPermission(selectedCommunityId);
  }, [selectedCommunityId, user]);

  const handleQuickJoin = async () => {
    if (!user) {
      setError('Please sign in first to join this community.');
      return;
    }
    if (!sanitizeCommunityId(selectedCommunityId)) return;
    try {
      const res = await communitiesApi.join(sanitizeCommunityId(selectedCommunityId));
      if (res.success) {
        if (res.pending) {
          alert(
            res.message ||
              'Your join request was sent to the community moderators for approval.'
          );
        }
        refreshPermission(selectedCommunityId);
      }
    } catch (err) {
      setError(err.message || 'Failed to join community');
      refreshPermission(selectedCommunityId);
    }
  };

  useEffect(() => {
    if (!isOpen || isInline) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (showRequestModal) setShowRequestModal(false);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isInline, showRequestModal, onClose]);

  if (!isOpen) return null;

  const handleSelectPostType = (typeId) => {
    setPostType(typeId);
    setIsQuestion(typeId === 'question');
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (t) => {
    setTags(tags.filter((item) => item !== t));
  };

  const handleFileUpload = async (e, forcedType) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    for (const file of files) {
      const lowerName = file.name.toLowerCase();
      const dotIndex = lowerName.lastIndexOf('.');
      const ext = dotIndex >= 0 ? lowerName.slice(dotIndex) : '';

      if (
        file.type.startsWith('video/') ||
        file.type.startsWith('audio/') ||
        BLOCKED_MEDIA_EXTENSIONS.includes(ext)
      ) {
        setError(
          'Video and audio uploads are not allowed. Only PDF, DOC, DOCX, ZIP (and post images) up to 10 MB are permitted.'
        );
        e.target.value = '';
        return;
      }

      if (forcedType === 'file' && !ALLOWED_DOC_EXTENSIONS.includes(ext)) {
        setError('Only PDF, DOC, DOCX, and ZIP files are allowed.');
        e.target.value = '';
        return;
      }

      if (forcedType === 'image' && !file.type.startsWith('image/')) {
        setError('Please select a valid image file.');
        e.target.value = '';
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 10 MB maximum file size limit.`);
        e.target.value = '';
        return;
      }
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    try {
      const res = await uploadsApi.uploadMultiple(formData);
      if (res.success && res.data) {
        const mapped = res.data.map((item) => ({
          type: forcedType || item.type,
          originalName: item.originalName,
          mimeType: item.mimeType,
          size: item.size,
          storageKey: item.filename,
          url: item.url,
          relativePath: item.originalName,
        }));
        setAttachments((prev) => [...prev, ...mapped]);
      }
    } catch (err) {
      setError(err.message || 'File upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveFolder = () => {
    const cleanFolder = folderNameInput.trim();
    if (cleanFolder && !folderPaths.includes(cleanFolder)) {
      setFolderPaths((prev) => [...prev, cleanFolder]);
    }
    setFolderNameInput('');
    setShowFolderInput(false);
  };

  const handleSaveLink = () => {
    if (linkUrl.trim()) {
      const formattedUrl = linkUrl.startsWith('http')
        ? linkUrl.trim()
        : `https://${linkUrl.trim()}`;
      setLinkPreview({
        url: formattedUrl,
        title: linkTitle.trim() || formattedUrl,
        description: 'External resource shared via Geeta University discussion forum.',
      });
      setShowLinkInput(false);
      setLinkUrl('');
      setLinkTitle('');
    }
  };

  const handleSavePoll = () => {
    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (pollQuestion.trim() && cleanOptions.length >= 2) {
      setPoll({
        question: pollQuestion.trim(),
        options: cleanOptions,
      });
      setShowPollBuilder(false);
      setPollQuestion('');
      setPollOptions(['', '']);
    } else {
      setError('Poll requires a question and at least 2 non-empty options.');
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !body.trim()) {
      setError('Please provide both a title and description for your discussion.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const targetCommunityId = sanitizeCommunityId(selectedCommunityId);
    const payload = {
      community: targetCommunityId || null,
      type: postType,
      title: title.trim(),
      body: body.trim(),
      tags,
      isAnonymous: false,
      allowComments,
      isQuestion,
      attachments,
      folderPaths,
      poll: poll && poll.question && poll.options?.length >= 2 ? poll : null,
      linkPreview,
    };

    try {
      const res = await postsApi.create(payload);
      if (res.success) {
        setTitle('');
        setBody('');
        setTags([]);
        setAttachments([]);
        setFolderPaths([]);
        setPoll(null);
        setLinkPreview(null);
        setPostType('discussion');
        setAllowComments(true);
        setIsQuestion(false);
        if (onPostCreated) onPostCreated(res.data);
        onClose();
      }
    } catch (err) {
      if (err.status === 403 && err.data?.canRequest) {
        setShowRequestModal(true);
      } else {
        setError(err.message || 'Failed to publish post');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isAllowed = permissionInfo?.permission?.allowed;
  const requireApproval = permissionInfo?.permission?.requireApproval;
  const currentComm = permissionInfo?.community;

  const composerCard = (
    <div className={`composer-modal-card${isInline ? ' composer-inline-card' : ''}`}>
      {/* Header */}
      <div className="composer-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div className="composer-header-icon">
            <PenSquare size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Create a Discussion
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Share ideas, ask questions, or attach study PDFs with Geeta University.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <div className="composer-segmented">
            <button
              type="button"
              className={`composer-seg-btn ${activeTab === 'edit' ? 'active' : ''}`}
              onClick={() => setActiveTab('edit')}
            >
              Write
            </button>
            <button
              type="button"
              className={`composer-seg-btn ${activeTab === 'preview' ? 'active' : ''}`}
              onClick={() => setActiveTab('preview')}
            >
              Preview
            </button>
          </div>
          {!isInline && (
            <button
              type="button"
              className="btn-icon"
              onClick={onClose}
              aria-label="Close composer"
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="composer-body">
        {/* Audience Selector & Permission Indicator */}
        <div className="composer-audience-box">
          <div style={{ minWidth: 0 }}>
            <label
              htmlFor="composer-community-select"
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '6px',
                display: 'block',
              }}
            >
              Post Destination
            </label>
            <select
              id="composer-community-select"
              className="form-control"
              value={selectedCommunityId}
              onChange={(e) => setSelectedCommunityId(e.target.value)}
              style={{ fontWeight: 600 }}
            >
              <option value="">Campus-Wide (Global Discussion • Open to all)</option>
              {communities.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}{' '}
                  {c.permissions?.visibility === 'MEMBERS_ONLY' ? '(Private)' : '(Public)'}
                </option>
              ))}
            </select>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Posting Permission
            </div>
            {checkingPermission ? (
              <span className="badge badge-muted">Checking policy...</span>
            ) : !selectedCommunityId ? (
              <span className="badge badge-success" style={{ gap: '6px' }}>
                <Globe size={12} />
                <span>Open to all</span>
              </span>
            ) : isAllowed ? (
              requireApproval ? (
                <span className="badge badge-warning" style={{ gap: '6px' }}>
                  <Clock size={12} />
                  <span>Pending Admin Approval</span>
                </span>
              ) : (
                <span className="badge badge-success" style={{ gap: '6px' }}>
                  <Check size={12} />
                  <span>Direct Publish Allowed</span>
                </span>
              )
            ) : (
              <span className="badge badge-danger" style={{ gap: '6px' }}>
                <Lock size={12} />
                <span>
                  {postPolicyLabels[currentComm?.permissions?.postPolicy] ||
                    currentComm?.permissions?.postPolicy ||
                    'Restricted'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Restricted Community Notice */}
        {!isAllowed && !checkingPermission && currentComm && (
          <div
            style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Info size={18} color="#d97706" />
              <div style={{ fontSize: '0.825rem', color: '#92400e' }}>
                <strong>
                  {postPolicyLabels[currentComm?.permissions?.postPolicy] ||
                    'Posting Restricted:'}{' '}
                </strong>
                {permissionInfo?.permission?.reason}
              </div>
            </div>
            {currentComm?.permissions?.postPolicy === 'HEAD_MODS' ? (
              currentComm?.permissions?.allowPostRequests && (
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  onClick={() => setShowRequestModal(true)}
                >
                  Request to Post
                </button>
              )
            ) : currentComm?.permissions?.status === 'rejected' ||
              currentComm?.currentUserMembership?.status === 'rejected' ? (
              <div style={{ color: '#991b1b', fontSize: '0.825rem', fontWeight: 600 }}>
                Join request rejected — you may request again
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleQuickJoin}
              >
                {currentComm?.permissions?.status === 'pending' ||
                currentComm?.currentUserMembership?.status === 'pending'
                  ? 'Request to Join'
                  : '+ Join Community to Post'}
              </button>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 12px',
              borderRadius: '10px',
              fontSize: '0.83rem',
            }}
          >
            {error}
          </div>
        )}

        {activeTab === 'edit' ? (
          <>
            {/* Post Type Pills */}
            <div>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: '8px',
                }}
              >
                Discussion Category
              </div>
              <div className="composer-type-row">
                {POST_TYPE_OPTIONS.map(({ id, label, icon: TypeIcon }) => (
                  <button
                    key={id}
                    type="button"
                    className={`composer-type-pill ${postType === id ? 'active' : ''}`}
                    onClick={() => handleSelectPostType(id)}
                  >
                    <TypeIcon size={15} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <input
                type="text"
                className="form-control"
                placeholder="Discussion title (e.g. Complete DSA Roadmap for Placements)..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ fontSize: '1.05rem', fontWeight: 700, padding: '12px 14px' }}
              />
            </div>

            {/* Rich Editor */}
            <div className="composer-editor-shell">
              <div className="composer-toolbar">
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setBody((prev) => `${prev}**Bold Text**`)}
                  title="Bold"
                >
                  <Bold size={15} />
                </button>
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setBody((prev) => `${prev}*Italic Text*`)}
                  title="Italic"
                >
                  <Italic size={15} />
                </button>
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setBody((prev) => `${prev}\n\`\`\`cpp\n// Code snippet\n\`\`\`\n`)}
                  title="Code Block"
                >
                  <Code size={15} />
                </button>
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setBody((prev) => `${prev}\n- Bullet point`)}
                  title="Bullet List"
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setBody((prev) => `${prev}\n> Quote\n`)}
                  title="Quote"
                >
                  <Quote size={15} />
                </button>
              </div>

              <textarea
                className="composer-textarea"
                rows={6}
                placeholder="Write your question, notes, or academic discussion..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            {/* Attachments Section (Video/Audio removed, PDF/DOC/DOCX/ZIP <= 10 MB enforced) */}
            <div className="composer-attachments-box">
              <div className="composer-attach-actions">
                <div className="composer-attach-btns">
                  <button
                    type="button"
                    className="composer-attach-pill"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImageIcon size={15} color="var(--primary-text, var(--primary))" />
                    <span>Image</span>
                  </button>
                  <button
                    type="button"
                    className="composer-attach-pill"
                    title="Upload PDF, DOC, DOCX, or ZIP (max 10 MB)"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileText size={15} color="var(--primary-text, var(--primary))" />
                    <span>Document</span>
                  </button>
                  <button
                    type="button"
                    className="composer-attach-pill"
                    onClick={() => setShowFolderInput((prev) => !prev)}
                  >
                    <FolderPlus size={15} color="var(--primary-text, var(--primary))" />
                    <span>Folder</span>
                  </button>
                  <button
                    type="button"
                    className="composer-attach-pill"
                    onClick={() => setShowLinkInput((prev) => !prev)}
                  >
                    <Link2 size={15} color="var(--primary-text, var(--primary))" />
                    <span>Link</span>
                  </button>
                  <button
                    type="button"
                    className="composer-attach-pill"
                    onClick={() => setShowPollBuilder((prev) => !prev)}
                  >
                    <BarChart2 size={15} color="var(--primary-text, var(--primary))" />
                    <span>Poll</span>
                  </button>
                </div>

                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {uploading
                    ? 'Uploading file...'
                    : 'Allowed: PDF, DOC, DOCX, ZIP & Images • Max 10 MB'}
                </span>
              </div>

              {/* Inline Folder Box */}
              {showFolderInput && (
                <div className="composer-subbox">
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '8px' }}>
                    Attach Code / Project Folder Label
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Lab_Manuals or DSA_Solutions"
                      value={folderNameInput}
                      onChange={(e) => setFolderNameInput(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveFolder}>
                      Add
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowFolderInput(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Inline Link Box */}
              {showLinkInput && (
                <div className="composer-subbox">
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '8px' }}>
                    Attach Web Link
                  </div>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://example.com/notes"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    style={{ marginBottom: '8px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Link title (optional)"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    style={{ marginBottom: '8px' }}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveLink}>
                      Attach Link
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowLinkInput(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Inline Poll Builder */}
              {showPollBuilder && (
                <div className="composer-subbox">
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '8px' }}>
                    Create Poll
                  </div>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Poll Question (e.g. Which topic should we revise next?)"
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    style={{ marginBottom: '8px' }}
                  />
                  {pollOptions.map((opt, i) => (
                    <div key={i} style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder={`Option ${i + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const updated = [...pollOptions];
                          updated[i] = e.target.value;
                          setPollOptions(updated);
                        }}
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setPollOptions(pollOptions.filter((_, idx) => idx !== i))
                          }
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                    {pollOptions.length < 6 && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setPollOptions([...pollOptions, ''])}
                      >
                        + Add Option
                      </button>
                    )}
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleSavePoll}>
                      Attach Poll
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowPollBuilder(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Staged Attachments Chips */}
              {(attachments.length > 0 || folderPaths.length > 0 || linkPreview || poll) && (
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Attached Items
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {attachments.map((att, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                        }}
                      >
                        {att.type === 'image' ? <ImageIcon size={14} /> : <FileText size={14} />}
                        <span>{att.originalName}</span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          ({(att.size / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments(attachments.filter((_, i) => i !== idx))
                          }
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            color: '#ef4444',
                            display: 'inline-flex',
                          }}
                          aria-label={`Remove ${att.originalName}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}

                    {folderPaths.map((fName, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <FolderPlus size={14} />
                        <span>{fName}/</span>
                        <button
                          type="button"
                          onClick={() =>
                            setFolderPaths(folderPaths.filter((_, i) => i !== idx))
                          }
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', display: 'inline-flex' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}

                    {linkPreview && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <Link2 size={14} />
                        <span>{linkPreview.title || linkPreview.url}</span>
                        <button
                          type="button"
                          onClick={() => setLinkPreview(null)}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', display: 'inline-flex' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}

                    {poll && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <BarChart2 size={14} />
                        <span>Poll: {poll.question}</span>
                        <button
                          type="button"
                          onClick={() => setPoll(null)}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', display: 'inline-flex' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Tags */}
            <div>
              <label className="form-label" style={{ marginBottom: '6px' }}>
                Tags <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>(optional)</span>
              </label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: tags.length ? '8px' : '0' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Add tag & press Enter (e.g. DSA, Placements)..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddTag}>
                  Add
                </button>
              </div>
              {tags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {tags.map((t) => (
                    <span key={t} className="tag-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      #{t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', display: 'inline-flex' }}
                        aria-label={`Remove tag ${t}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Post Options */}
            <div className="composer-options-row">
              <button
                type="button"
                role="switch"
                aria-checked={allowComments}
                className={`composer-toggle-chip ${allowComments ? 'is-on' : ''}`}
                onClick={() => setAllowComments((prev) => !prev)}
              >
                <span className="composer-switch-track" aria-hidden="true">
                  <span className="composer-switch-thumb" />
                </span>
                <span className="composer-toggle-copy">
                  <span className="composer-toggle-title">Allow Comments</span>
                  <span className="composer-toggle-sub">
                    {allowComments ? 'Members can reply' : 'Replies disabled'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={isQuestion}
                className={`composer-toggle-chip ${isQuestion ? 'is-on' : ''}`}
                onClick={() => setIsQuestion((prev) => !prev)}
              >
                <span className="composer-switch-track" aria-hidden="true">
                  <span className="composer-switch-thumb" />
                </span>
                <span className="composer-toggle-copy">
                  <span className="composer-toggle-title">Q&amp;A Mode</span>
                  <span className="composer-toggle-sub">
                    {isQuestion ? 'Marked as Question / Q&A' : 'Standard discussion'}
                  </span>
                </span>
              </button>
            </div>
          </>
        ) : (
          /* TAB: PREVIEW */
          <div
            style={{
              padding: '18px',
              background: 'var(--bg-muted)',
              borderRadius: '14px',
              border: '1px solid var(--border-color)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '10px',
              }}
            >
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                Live Preview
              </span>
              <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>
                {postType}
              </span>
            </div>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-main)' }}>
              {title || 'Untitled Discussion'}
            </h3>
            <div
              style={{
                fontSize: '0.92rem',
                color: 'var(--text-secondary)',
                whiteSpace: 'pre-line',
                marginBottom: '14px',
                lineHeight: 1.55,
              }}
            >
              {body || 'Discussion body content preview will appear here...'}
            </div>

            {tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                {tags.map((t) => (
                  <span key={t} className="tag-pill">#{t}</span>
                ))}
              </div>
            )}

            {attachments.length > 0 && (
              <div
                style={{
                  padding: '12px',
                  background: 'var(--bg-card)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  marginBottom: '12px',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px' }}>
                  Attachments ({attachments.length}):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {attachments.map((a, i) => (
                    <span key={i} className="file-item-pill" style={{ fontSize: '0.76rem', padding: '4px 8px' }}>
                      {a.originalName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {poll && (
              <div
                style={{
                  padding: '12px',
                  background: 'var(--bg-card)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                }}
              >
                <strong>{poll.question}</strong>
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {poll.options.map((opt, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '7px 10px',
                        background: 'var(--bg-muted)',
                        borderRadius: '6px',
                        fontSize: '0.82rem',
                      }}
                    >
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions (Keep Cancel and Post Discussion buttons) */}
      <div className="composer-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          {!isAllowed ? (
            currentComm?.permissions?.postPolicy === 'HEAD_MODS' ? (
              <button
                type="button"
                className="btn btn-secondary"
                disabled
                style={{ opacity: 0.65, cursor: 'not-allowed' }}
              >
                Head / Moderator Only
              </button>
            ) : currentComm?.permissions?.status === 'rejected' ||
              currentComm?.currentUserMembership?.status === 'rejected' ? (
              <div style={{ color: '#b91c1c', fontSize: '0.825rem', fontWeight: 600 }}>
                Join request rejected — you may request again
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleQuickJoin}
              >
                <Users size={15} />
                <span>
                  {currentComm?.permissions?.status === 'pending' ||
                  currentComm?.currentUserMembership?.status === 'pending'
                    ? 'Request to Join'
                    : '+ Join Community to Post'}
                </span>
              </button>
            )
          ) : (
            <button
              type="button"
              id="submit-post-btn"
              className="btn btn-primary"
              onClick={handlePublish}
              disabled={submitting}
              style={{ padding: '10px 22px', fontWeight: 700 }}
            >
              <Send size={15} />
              <span>
                {submitting
                  ? 'Publishing...'
                  : requireApproval
                    ? 'Submit for Approval'
                    : 'Post Discussion'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <input
        type="file"
        ref={imageInputRef}
        multiple
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, 'image')}
      />
      <input
        type="file"
        ref={fileInputRef}
        multiple
        accept=".pdf,.doc,.docx,.zip"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, 'file')}
      />

      {isInline ? (
        composerCard
      ) : (
        <div
          className="modal-overlay"
          id="create-post-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {composerCard}
        </div>
      )}

      <RequestToPostModal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        community={currentComm}
        initialTitle={title}
        initialBody={body}
        onSuccess={() => onClose()}
      />
    </>
  );
};
