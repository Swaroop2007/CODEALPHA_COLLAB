import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotifContext';
import { Layout, Bell, LogOut, Users, Folder, LayoutDashboard, Plus, ChevronDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import NewProjectModal from '../modals/NewProjectModal';

export default function AppLayout({ projects, onProjectCreated }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const notifRef = useRef();
  const navigate = useNavigate();

  // Close notif panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const s = {
    shell: { display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' },
    topbar: { height: 52, background: '#fff', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 1rem', gap: 12, flexShrink: 0, zIndex: 100, position: 'relative' },
    brand: { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 17, color: 'var(--purple)', textDecoration: 'none', marginRight: 8 },
    logoMark: { width: 28, height: 28, background: 'var(--purple)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' },
    topRight: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 },
    notifWrap: { position: 'relative' },
    notifBtn: { position: 'relative', background: 'none', border: 'none', padding: 6, borderRadius: 8, color: 'var(--text-secondary)' },
    notifDot: { position: 'absolute', top: 0, right: 0, width: 18, height: 18, background: '#D85A30', color: '#fff', borderRadius: '50%', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' },
    notifPanel: { position: 'absolute', top: '100%', right: 0, width: 340, background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', zIndex: 200, maxHeight: 480, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.1)', marginTop: 6 },
    notifHead: { padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
    notifList: { overflowY: 'auto', flex: 1 },
    notifItem: (read) => ({ display: 'flex', gap: 10, padding: '12px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: read ? 'transparent' : '#EEEDFE22' }),
    main: { flex: 1, display: 'flex', overflow: 'hidden' },
    sidebar: { width: 220, background: '#fff', borderRight: '1px solid var(--border)', padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto', flexShrink: 0 },
    navItem: { display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 'var(--radius)', color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 500, transition: 'all 0.1s' },
    sectionLabel: { fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '12px 10px 4px' },
    projDot: (color) => ({ width: 9, height: 9, borderRadius: '50%', background: color, flexShrink: 0 }),
    content: { flex: 1, overflowY: 'auto' },
  };

  const navActiveStyle = { background: 'var(--purple-light)', color: 'var(--purple)' };

  return (
    <div style={s.shell}>
      <header style={s.topbar}>
        <NavLink to="/" style={s.brand}>
          <div style={s.logoMark}><Layout size={15} /></div>
          Collab
        </NavLink>

        <div style={s.topRight}>
          <div style={s.notifWrap} ref={notifRef}>
            <button style={s.notifBtn} onClick={() => setNotifOpen(o => !o)} aria-label="Notifications">
              <Bell size={18} />
              {unreadCount > 0 && <span style={s.notifDot}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>

            {notifOpen && (
              <div style={s.notifPanel}>
                <div style={s.notifHead}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>Notifications</span>
                  <button className="btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
                </div>
                <div style={s.notifList}>
                  {notifications.length === 0 && (
                    <div className="empty-state" style={{ padding: '2rem' }}>No notifications</div>
                  )}
                  {notifications.map(n => (
                    <div key={n.id} style={s.notifItem(n.is_read)} onClick={() => markRead(n.id)}>
                      {!n.is_read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--purple)', flexShrink: 0, marginTop: 5 }} />}
                      <div style={n.is_read ? { paddingLeft: 16 } : {}}>
                        <div style={{ fontSize: 13, lineHeight: 1.5 }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2 }}>
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{user?.avatar}</div>
            <span style={{ fontSize: 13, fontWeight: 500 }}>{user?.name?.split(' ')[0]}</span>
          </div>
          <button className="btn-ghost btn-sm" onClick={handleLogout} style={{ color: 'var(--text-secondary)' }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      <div style={s.main}>
        <nav style={s.sidebar}>
          <NavLink to="/" end style={({ isActive }) => ({ ...s.navItem, ...(isActive ? navActiveStyle : {}) })}>
            <LayoutDashboard size={16} /> Dashboard
          </NavLink>
          <NavLink to="/projects" style={({ isActive }) => ({ ...s.navItem, ...(isActive ? navActiveStyle : {}) })}>
            <Folder size={16} /> Projects
          </NavLink>
          <NavLink to="/members" style={({ isActive }) => ({ ...s.navItem, ...(isActive ? navActiveStyle : {}) })}>
            <Users size={16} /> Members
          </NavLink>

          <div style={s.sectionLabel}>My Projects</div>
          {projects.map(p => (
            <NavLink key={p.id} to={`/projects/${p.id}`}
              style={({ isActive }) => ({ ...s.navItem, ...(isActive ? navActiveStyle : {}) })}>
              <div style={s.projDot(p.color)} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
            </NavLink>
          ))}
          <button className="btn-ghost" style={{ justifyContent: 'flex-start', padding: '6px 10px', color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}
            onClick={() => setNewProjectOpen(true)}>
            <Plus size={14} /> New project
          </button>
        </nav>

        <main style={s.content}>
          <Outlet />
        </main>
      </div>

      {newProjectOpen && (
        <NewProjectModal onClose={() => setNewProjectOpen(false)} onCreated={(p) => { onProjectCreated(p); setNewProjectOpen(false); navigate(`/projects/${p.id}`); }} />
      )}
    </div>
  );
}
