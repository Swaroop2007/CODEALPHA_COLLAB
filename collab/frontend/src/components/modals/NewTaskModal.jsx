import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { X, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUSES = [
  { id: 'todo', label: 'To do' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'review', label: 'In review' },
  { id: 'done', label: 'Done' },
];
const TAGS = ['feature', 'bug', 'design'];

export default function NewTaskModal({ projectId, defaultStatus = 'todo', onClose, onCreated }) {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', status: defaultStatus,
    priority: 'medium', assigneeId: user.id,
    dueDate: '', tags: [],
  });

  useEffect(() => {
    api.get(`/projects/${projectId}`)
      .then(r => setMembers(r.data.project?.members || []))
      .catch(() => {});

    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [projectId, onClose]);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleTag = (tag) => setForm(f => ({
    ...f,
    tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag],
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    try {
      const res = await api.post(`/projects/${projectId}/tasks`, {
        title: form.title.trim(),
        description: form.description,
        status: form.status,
        priority: form.priority,
        assigneeId: form.assigneeId || null,
        dueDate: form.dueDate || null,
        tags: form.tags,
      });
      toast.success('Task created');
      onCreated(res.data.task);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create task');
    }
    setSaving(false);
  };

  const s = {
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
    modal: { background: '#fff', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: 520, border: '1px solid var(--border)' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' },
    body: { padding: '1.5rem' },
    footer: { padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8 },
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={s.header}>
          <h3>New task</h3>
          <button className="btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={s.body}>
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={set('title')} placeholder="What needs to be done?" autoFocus required />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description} onChange={set('description')} placeholder="Optional details…" style={{ minHeight: 72 }} />
            </div>
            <div className="form-row" style={{ marginBottom: '1rem' }}>
              <div>
                <label>Status</label>
                <select value={form.status} onChange={set('status')}>
                  {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label>Priority</label>
                <select value={form.priority} onChange={set('priority')}>
                  {['low', 'medium', 'high'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label>Assignee</label>
                <select value={form.assigneeId} onChange={set('assigneeId')}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label>Due date</label>
                <input type="date" value={form.dueDate} onChange={set('dueDate')} />
              </div>
            </div>
            <div>
              <label>Tags</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                {TAGS.map(tag => (
                  <span key={tag} className={`badge badge-${tag}`}
                    onClick={() => toggleTag(tag)}
                    style={{ cursor: 'pointer', padding: '5px 12px', opacity: form.tags.includes(tag) ? 1 : 0.35, transition: 'opacity 0.15s', userSelect: 'none' }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div style={s.footer}>
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <span className="spinner" /> : <><Plus size={15} /> Create task</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
