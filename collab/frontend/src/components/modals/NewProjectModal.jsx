import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { X, FolderPlus } from 'lucide-react';
import toast from 'react-hot-toast';

const COLORS = ['#533AB7', '#1D9E75', '#D85A30', '#D4537E', '#185FA5', '#639922', '#BA7517', '#8B5CF6'];

export default function NewProjectModal({ onClose, onCreated }) {
  const { user } = useAuth();
  const [allUsers, setAllUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: COLORS[0], memberIds: [] });

  useEffect(() => {
    api.get('/users').then(r => setAllUsers(r.data.users.filter(u => u.id !== user.id))).catch(() => {});
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, user.id]);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleMember = (id) => setForm(f => ({
    ...f,
    memberIds: f.memberIds.includes(id) ? f.memberIds.filter(m => m !== id) : [...f.memberIds, id],
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Project name required'); return; }
    setSaving(true);
    try {
      const res = await api.post('/projects', {
        name: form.name.trim(),
        description: form.description,
        color: form.color,
        memberIds: form.memberIds,
      });
      toast.success('Project created!');
      onCreated(res.data.project);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    }
    setSaving(false);
  };

  const s = {
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
    modal: { background: '#fff', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: 480, border: '1px solid var(--border)' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' },
    body: { padding: '1.5rem' },
    footer: { padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8 },
    colorRow: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 },
    colorDot: (c, selected) => ({
      width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer',
      border: `3px solid ${selected ? c : 'transparent'}`,
      outline: selected ? `2px solid #fff` : 'none',
      outlineOffset: -4,
      boxShadow: selected ? `0 0 0 3px ${c}44` : 'none',
      transition: 'all 0.15s',
    }),
    memberRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' },
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={s.header}>
          <h3>New project</h3>
          <button className="btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={s.body}>
            <div className="form-group">
              <label>Project name *</label>
              <input value={form.name} onChange={set('name')} placeholder="e.g. Q3 Campaign" autoFocus required />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description} onChange={set('description')} placeholder="What's this project about?" style={{ minHeight: 72 }} />
            </div>
            <div className="form-group">
              <label>Color</label>
              <div style={s.colorRow}>
                {COLORS.map(c => (
                  <div key={c} style={s.colorDot(c, form.color === c)} onClick={() => setForm(f => ({ ...f, color: c }))} title={c} />
                ))}
              </div>
            </div>
            {allUsers.length > 0 && (
              <div className="form-group">
                <label>Invite members</label>
                <div style={{ marginTop: 8, maxHeight: 180, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '4px 12px' }}>
                  {allUsers.map(u => (
                    <div key={u.id} style={s.memberRow} onClick={() => toggleMember(u.id)}>
                      <input type="checkbox" readOnly checked={form.memberIds.includes(u.id)} style={{ width: 'auto', accentColor: 'var(--purple)' }} />
                      <div className="avatar" style={{ width: 26, height: 26, fontSize: 10 }}>{u.avatar}</div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{u.email}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div style={s.footer}>
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <span className="spinner" /> : <><FolderPlus size={15} /> Create project</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
