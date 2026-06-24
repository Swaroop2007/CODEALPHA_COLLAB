import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { CheckCircle, Clock, Folder, ListTodo } from 'lucide-react';

export default function Dashboard({ projects }) {
  const { user } = useAuth();
  const [myTasks, setMyTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyTasks = async () => {
      try {
        const all = [];
        for (const p of projects) {
          const res = await api.get(`/projects/${p.id}/tasks`, { params: { assignee: user.id } });
          all.push(...res.data.tasks.map(t => ({ ...t, projectName: p.name, projectColor: p.color })));
        }
        setMyTasks(all.sort((a, b) => new Date(a.due_date) - new Date(b.due_date)));
      } catch {}
      setLoading(false);
    };
    if (projects.length) fetchMyTasks();
    else setLoading(false);
  }, [projects, user.id]);

  const allTasks = projects.flatMap(() => []);
  const totalTasks = myTasks.length;
  const doneTasks = myTasks.filter(t => t.status === 'done').length;
  const inProgress = myTasks.filter(t => t.status === 'in-progress').length;
  const overdue = myTasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done').length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const s = {
    page: { padding: '2rem', maxWidth: 1000, margin: '0 auto' },
    greeting: { fontSize: 22, fontWeight: 700, marginBottom: 4 },
    sub: { color: 'var(--text-secondary)', marginBottom: '1.5rem' },
    metrics: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: '1.5rem' },
    metric: { background: 'var(--surface-3)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' },
    metricNum: { fontSize: 28, fontWeight: 700 },
    metricLbl: { fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 },
    grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
    projGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 },
    projCard: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px', borderRadius: 'var(--radius)', border: '1px solid var(--border)', cursor: 'pointer', background: '#fff', transition: 'border-color 0.15s' },
  };

  const openTasks = myTasks.filter(t => t.status !== 'done');

  return (
    <div style={s.page}>
      <div style={s.greeting}>{greeting}, {user.name.split(' ')[0]}!</div>
      <div style={s.sub}>Here's an overview of your work.</div>

      <div style={s.metrics}>
        {[
          { num: projects.length, lbl: 'Projects', icon: <Folder size={18} color="var(--purple)" />, color: 'var(--purple-light)' },
          { num: totalTasks, lbl: 'My tasks', icon: <ListTodo size={18} color="#185FA5" />, color: '#E6F1FB' },
          { num: inProgress, lbl: 'In progress', icon: <Clock size={18} color="#854F0B" />, color: '#FAEEDA' },
          { num: doneTasks, lbl: 'Completed', icon: <CheckCircle size={18} color="var(--success)" />, color: 'var(--success-bg)' },
        ].map(m => (
          <div key={m.lbl} style={{ ...s.metric, background: m.color }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>{m.icon}</div>
            <div style={s.metricNum}>{m.num}</div>
            <div style={s.metricLbl}>{m.lbl}</div>
          </div>
        ))}
      </div>

      <div style={s.grid}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>My open tasks</h3>
          {loading && <div className="spinner" />}
          {!loading && openTasks.length === 0 && <div className="empty-state"><p>All caught up! ✓</p></div>}
          {openTasks.slice(0, 8).map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
              onClick={() => navigate(`/projects/${t.project_id}`)}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.status === 'in-progress' ? 'var(--purple)' : 'var(--text-tertiary)', flexShrink: 0 }} />
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{t.projectName}</div>
              </div>
              <span className={`badge badge-${t.priority}`}>{t.priority}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Projects</h3>
          <div style={s.projGrid}>
            {projects.map(p => {
              const ptasks = myTasks.filter(t => t.project_id === p.id);
              const done = ptasks.filter(t => t.status === 'done').length;
              const pct = ptasks.length ? Math.round(done / ptasks.length * 100) : 0;
              return (
                <div key={p.id} style={s.projCard} onClick={() => navigate(`/projects/${p.id}`)}
                  onMouseEnter={e => e.currentTarget.style.borderColor = p.color}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                    <div style={{ height: 3, background: 'var(--surface-3)', borderRadius: 2, marginTop: 5 }}>
                      <div style={{ height: '100%', borderRadius: 2, background: p.color, width: `${pct}%`, transition: 'width 0.3s' }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
