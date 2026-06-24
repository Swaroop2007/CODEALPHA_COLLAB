import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { UserPlus, Search, X, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MembersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({ name: '', email: '', role: 'member' });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.users);
    } catch { toast.error('Failed to load members'); }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!invite.name.trim() || !invite.email.trim()) { toast.error('Name and email required'); return; }
    setSaving(true);
    try {
      // In a real app this would email an invite; here we create the user directly
      const res = await api.post('/auth/register', {
        name: invite.name,
        email: invite.email,
        password: 'TempPass123!', // auto-generated in real app
      });
      toast.success(`Invite sent to ${invite.name}`);
      setInviteOpen(false);
      setInvite({ name: '', email: '', role: 'member' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to invite');
    }
    setSaving(false);
  };

  const roleColor = (role) => role === 'admin' ? { background: 'var(--purple-light)', color: 'var(--purple)' } : { background: 'var(--surface-3)', color: 'var(--text-secondary)' };

  const s = {
    page: { padding: '2rem', maxWidth: 900, margin: '0 auto' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' },
    toolbar: { display: 'flex', gap: 10, marginBottom: '1rem' },
    searchWrap: { position: 'relative', flex: 1, maxWidth: 320 },
    searchIcon: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)' },
    th: { padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--border)', background: 'var(--surface-3)' },
    td: { padding: '12px 16px', borderBottom: '1px solid var(--border)', verticalAlign: 'middle' },
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
    modal: { background: '#fff', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: 420, border: '1px solid var(--border)' },
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1>Team members</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{users.length} member{users.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={() => setInviteOpen(true)}>
          <UserPlus size={16} /> Invite member
        </button>
      </div>

      <div style={s.toolbar}>
        <div style={s.searchWrap}>
          <Search size={14} style={s.searchIcon} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search members…" style={{ paddingLeft: 34 }} />
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Member</th>
              <th style={s.th}>Email</th>
              <th style={s.th}>Role</th>
              <th style={s.th}>Joined</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id} style={{ transition: 'background 0.1s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-3)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={s.td}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{u.avatar}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>
                        {u.name} {u.id === user.id && <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>(you)</span>}
                      </div>
                    </div>
                  </div>
                </td>
                <td style={{ ...s.td, color: 'var(--text-secondary)', fontSize: 13 }}>{u.email}</td>
                <td style={s.td}>
                  <span className="badge" style={roleColor(u.role)}>{u.role}</span>
                </td>
                <td style={{ ...s.td, fontSize: 13, color: 'var(--text-secondary)' }}>
                  {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} style={{ ...s.td, textAlign: 'center', color: 'var(--text-tertiary)', padding: '2rem' }}>No members found</td></tr>
            )}
          </tbody>
        </table>
      )}

      {/* Invite modal */}
      {inviteOpen && (
        <div style={s.overlay} onClick={() => setInviteOpen(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <h3>Invite team member</h3>
              <button className="btn-ghost btn-sm" onClick={() => setInviteOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleInvite}>
              <div style={{ padding: '1.5rem' }}>
                <div className="form-group">
                  <label>Full name *</label>
                  <input value={invite.name} onChange={e => setInvite(i => ({ ...i, name: e.target.value }))} placeholder="Jane Smith" autoFocus required />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input type="email" value={invite.email} onChange={e => setInvite(i => ({ ...i, email: e.target.value }))} placeholder="jane@company.com" required />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select value={invite.role} onChange={e => setInvite(i => ({ ...i, role: e.target.value }))}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', background: 'var(--surface-3)', borderRadius: 'var(--radius)', padding: '8px 12px' }}>
                  In production, the user will receive an email with a link to set their own password.
                </div>
              </div>
              <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" onClick={() => setInviteOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : <><Send size={14} /> Send invite</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
