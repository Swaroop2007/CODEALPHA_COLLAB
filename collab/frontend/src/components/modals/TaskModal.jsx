import React, { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { emitNewComment, emitTypingStart, emitTypingStop, emitTaskUpdate, getSocket } from '../../services/socket';
import { X, Send, Trash2, Calendar, Tag } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const STATUSES = [
  { id: 'todo', label: 'To do' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'review', label: 'In review' },
  { id: 'done', label: 'Done' },
];
const PRIORITIES = ['low', 'medium', 'high'];
const TAGS = ['feature', 'bug', 'design'];

export default function TaskModal({ taskId, projectId, onClose, onUpdated }) {
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [members, setMembers] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimer = useRef(null);
  const commentRef = useRef();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [taskRes, membersRes] = await Promise.all([
          api.get(`/projects/${projectId}/tasks/${taskId}`),
          api.get(`/projects/${projectId}`),
        ]);
        setTask(taskRes.data.task);
        setComments(taskRes.data.comments);
        setMembers(membersRes.data.project?.members || []);
      } catch { toast.error('Failed to load task'); onClose(); }
    };
    fetchAll();
  }, [taskId, projectId, onClose]);

  // Real-time: new comments & typing indicators
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onComment = (data) => {
      if (data.taskId === taskId) {
        setComments(prev => [...prev, data.comment]);
        setTypingUsers(prev => prev.filter(u => u.userId !== data.author?.id));
      }
    };
    const onTyping = (data) => {
      if (data.taskId === taskId && data.user.id !== user.id) {
        setTypingUsers(prev => {
          if (prev.find(u => u.userId === data.user.id)) return prev;
          return [...prev, { userId: data.user.id, name: data.user.name }];
        });
      }
    };
    const onStopTyping = (data) => {
      if (data.taskId === taskId) {
        setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
      }
    };
    socket.on('comment:added', onComment);
    socket.on('user:typing', onTyping);
    socket.on('user:stopped-typing', onStopTyping);
    return () => {
      socket.off('comment:added', onComment);
      socket.off('user:typing', onTyping);
      socket.off('user:stopped-typing', onStopTyping);
    };
  }, [taskId, user.id]);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const updateField = async (field, value) => {
    if (!task) return;
    const prev = task[field];
    setTask(t => ({ ...t, [field]: value }));
    try {
      await api.put(`/projects/${projectId}/tasks/${taskId}`, { [field]: value });
      emitTaskUpdate({ taskId, [field]: value, projectId });
    } catch {
      setTask(t => ({ ...t, [field]: prev }));
      toast.error('Failed to update');
    }
  };

  const toggleTag = async (tag) => {
    const current = task.tags || [];
    const next = current.includes(tag) ? current.filter(t => t !== tag) : [...current, tag];
    setTask(t => ({ ...t, tags: next }));
    try {
      await api.put(`/projects/${projectId}/tasks/${taskId}`, { tags: next });
    } catch { toast.error('Failed to update tags'); }
  };

  const postComment = async () => {
    if (!commentText.trim()) return;
    setPosting(true);
    clearTimeout(typingTimer.current);
    emitTypingStop({ taskId, projectId });
    try {
      const res = await api.post(`/projects/${projectId}/tasks/${taskId}/comments`, { content: commentText });
      const comment = res.data.comment;
      setComments(prev => [...prev, comment]);
      emitNewComment({ taskId, projectId, comment });
      setCommentText('');
    } catch { toast.error('Failed to post comment'); }
    setPosting(false);
  };

  const handleTyping = (e) => {
    setCommentText(e.target.value);
    emitTypingStart({ taskId, projectId });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTypingStop({ taskId, projectId }), 2000);
  };

  const deleteTask = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${projectId}/tasks/${taskId}`);
      onUpdated();
      toast.success('Task deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const s = {
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 300, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '2rem 1rem', overflowY: 'auto' },
    modal: { background: '#fff', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: 700, border: '1px solid var(--border)', marginTop: 20 },
    header: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' },
    body: { padding: '1.5rem' },
    metaGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '1.25rem' },
    metaLabel: { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 },
    section: { marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' },
    comment: { display: 'flex', gap: 10, marginBottom: '1rem' },
    commentBody: { flex: 1, background: 'var(--surface-3)', borderRadius: 'var(--radius)', padding: '10px 12px' },
    inputRow: { display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: '1rem' },
    typing: { fontSize: 12, color: 'var(--text-tertiary)', fontStyle: 'italic', minHeight: 18, marginTop: 4 },
  };

  if (!task) return (
    <div style={s.overlay} onClick={onClose}>
      <div style={{ ...s.modal, display: 'flex', justifyContent: 'center', padding: '3rem' }} onClick={e => e.stopPropagation()}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    </div>
  );

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={s.header}>
          <div style={{ flex: 1 }}>
            <input
              defaultValue={task.title}
              onBlur={e => updateField('title', e.target.value)}
              style={{ fontSize: 18, fontWeight: 700, border: 'none', outline: 'none', width: '100%', padding: 0, background: 'transparent' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn-danger btn-sm" onClick={deleteTask}><Trash2 size={14} /></button>
            <button className="btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
          </div>
        </div>

        <div style={s.body}>
          {/* Meta fields */}
          <div style={s.metaGrid}>
            <div>
              <div style={s.metaLabel}>Status</div>
              <select value={task.status} onChange={e => updateField('status', e.target.value)}>
                {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <div style={s.metaLabel}>Priority</div>
              <select value={task.priority} onChange={e => updateField('priority', e.target.value)}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <div style={s.metaLabel}>Assignee</div>
              <select value={task.assignee_id || ''} onChange={e => updateField('assignee_id', e.target.value || null)}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <div style={s.metaLabel}><Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />Due date</div>
              <input type="date" value={task.due_date ? task.due_date.slice(0, 10) : ''} onChange={e => updateField('due_date', e.target.value || null)} />
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label>Description</label>
            <textarea defaultValue={task.description || ''} onBlur={e => updateField('description', e.target.value)} placeholder="Add a description..." style={{ minHeight: 80 }} />
          </div>

          {/* Tags */}
          <div>
            <label><Tag size={12} style={{ display: 'inline', marginRight: 4 }} />Tags</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              {TAGS.map(tag => (
                <span key={tag} className={`badge badge-${tag}`}
                  onClick={() => toggleTag(tag)}
                  style={{ cursor: 'pointer', padding: '4px 12px', opacity: (task.tags || []).includes(tag) ? 1 : 0.35, transition: 'opacity 0.15s', userSelect: 'none' }}>
                  {(task.tags || []).includes(tag) ? '✓ ' : ''}{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div style={s.section}>
            <h3 style={{ marginBottom: '1rem' }}>Comments ({comments.length})</h3>

            {comments.map(c => (
              <div key={c.id} style={s.comment}>
                <div className="avatar" style={{ width: 28, height: 28, fontSize: 10 }}>{c.author_avatar}</div>
                <div style={s.commentBody}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{c.author_name}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                      {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{c.content}</div>
                </div>
              </div>
            ))}

            {comments.length === 0 && <div style={{ color: 'var(--text-tertiary)', fontSize: 13, marginBottom: '1rem' }}>No comments yet. Be the first!</div>}

            <div style={s.typing}>
              {typingUsers.length > 0 && `${typingUsers.map(u => u.name).join(', ')} ${typingUsers.length === 1 ? 'is' : 'are'} typing…`}
            </div>

            <div style={s.inputRow}>
              <div className="avatar" style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0 }}>{user.avatar}</div>
              <textarea ref={commentRef} value={commentText} onChange={handleTyping}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) postComment(); }}
                placeholder="Add a comment… (Ctrl+Enter to send)"
                style={{ minHeight: 42, height: 42, flex: 1 }} />
              <button className="btn-primary" onClick={postComment} disabled={posting || !commentText.trim()} style={{ flexShrink: 0 }}>
                {posting ? <span className="spinner" /> : <Send size={14} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
