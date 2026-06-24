import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, CheckSquare, ArrowRight } from 'lucide-react';
import NewProjectModal from '../components/modals/NewProjectModal';

export default function ProjectsPage({ projects, onProjectCreated }) {
  const [modalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();

  const s = {
    page: { padding: '2rem', maxWidth: 1100, margin: '0 auto' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 },
    card: { background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', flexDirection: 'column', gap: 12 },
    cardTop: { display: 'flex', gap: 12, alignItems: 'flex-start' },
    colorBar: (c) => ({ width: 4, height: 48, borderRadius: 2, background: c, flexShrink: 0 }),
    memberStack: { display: 'flex' },
    memberAvatar: { width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 600, background: 'var(--purple-light)', color: 'var(--purple)', border: '2px solid #fff', marginLeft: -6, flexShrink: 0 },
    meta: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border)' },
    progress: { height: 4, background: 'var(--surface-3)', borderRadius: 2, marginTop: 6 },
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1>Projects</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{projects.length} project{projects.length !== 1 ? 's' : ''} total</p>
        </div>
        <button className="btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> New project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state" style={{ padding: '4rem' }}>
          <div style={{ fontSize: 48, marginBottom: '1rem' }}>📁</div>
          <h3 style={{ marginBottom: 8 }}>No projects yet</h3>
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>Create your first project to start collaborating.</p>
          <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> New project</button>
        </div>
      ) : (
        <div style={s.grid}>
          {projects.map(p => {
            const members = p.members || [];
            const taskCount = parseInt(p.task_count) || 0;
            const doneCount = parseInt(p.done_count) || 0;
            const pct = taskCount > 0 ? Math.round((doneCount / taskCount) * 100) : 0;

            return (
              <div key={p.id} style={s.card}
                onClick={() => navigate(`/projects/${p.id}`)}
                onMouseEnter={e => { e.currentTarget.style.borderColor = p.color; e.currentTarget.style.boxShadow = `0 4px 20px ${p.color}22`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}>

                <div style={s.cardTop}>
                  <div style={s.colorBar(p.color)} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{p.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{p.description || 'No description'}</div>
                  </div>
                </div>

                {/* Progress */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    <span>{doneCount}/{taskCount} tasks done</span>
                    <span style={{ fontWeight: 600, color: p.color }}>{pct}%</span>
                  </div>
                  <div style={s.progress}>
                    <div style={{ height: '100%', borderRadius: 2, background: p.color, width: `${pct}%`, transition: 'width 0.3s' }} />
                  </div>
                </div>

                <div style={s.meta}>
                  <div style={s.memberStack}>
                    {members.slice(0, 5).map((m, i) => (
                      <div key={m.id} style={{ ...s.memberAvatar, zIndex: 5 - i }} title={m.name}>{m.avatar}</div>
                    ))}
                    {members.length > 5 && (
                      <div style={{ ...s.memberAvatar, zIndex: 0, background: 'var(--surface-3)', color: 'var(--text-secondary)' }}>+{members.length - 5}</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text-secondary)', fontSize: 12 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={12} /> {members.length}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CheckSquare size={12} /> {taskCount}</span>
                    <ArrowRight size={14} color={p.color} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <NewProjectModal onClose={() => setModalOpen(false)}
          onCreated={(p) => { onProjectCreated(p); setModalOpen(false); navigate(`/projects/${p.id}`); }} />
      )}
    </div>
  );
}
