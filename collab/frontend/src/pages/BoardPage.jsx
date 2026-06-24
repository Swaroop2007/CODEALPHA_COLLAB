import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../services/api';
import { joinProject, leaveProject, emitTaskMove, getSocket } from '../services/socket';
import { Plus, MessageSquare, Calendar } from 'lucide-react';
import TaskModal from '../components/modals/TaskModal';
import NewTaskModal from '../components/modals/NewTaskModal';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const COLUMNS = [
  { id: 'todo', label: 'To do', color: '#888780' },
  { id: 'in-progress', label: 'In progress', color: '#533AB7' },
  { id: 'review', label: 'In review', color: '#BA7517' },
  { id: 'done', label: 'Done', color: '#3B6D11' },
];

export default function BoardPage({ projects, onProjectsChange }) {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [newTaskStatus, setNewTaskStatus] = useState(null);

  const project_ = projects.find(p => p.id === projectId);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await api.get(`/projects/${projectId}/tasks`);
      setTasks(res.data.tasks);
    } catch { toast.error('Failed to load tasks'); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    setProject(project_);
    setLoading(true);
    fetchTasks();
    joinProject(projectId);

    const socket = getSocket();
    if (socket) {
      const onMoved = (data) => {
        setTasks(prev => prev.map(t => t.id === data.taskId ? { ...t, status: data.status } : t));
      };
      const onUpdated = () => fetchTasks();
      socket.on('task:moved', onMoved);
      socket.on('task:updated', onUpdated);
      socket.on('comment:added', onUpdated);
      return () => {
        socket.off('task:moved', onMoved);
        socket.off('task:updated', onUpdated);
        socket.off('comment:added', onUpdated);
        leaveProject(projectId);
      };
    }
  }, [projectId, project_, fetchTasks]);

  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const { draggableId, source, destination } = result;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const newStatus = destination.droppableId;
    setTasks(prev => prev.map(t => t.id === draggableId ? { ...t, status: newStatus } : t));

    try {
      await api.patch(`/projects/${projectId}/tasks/${draggableId}/move`, {
        status: newStatus, position: destination.index
      });
      emitTaskMove({ taskId: draggableId, status: newStatus, position: destination.index, projectId });
    } catch {
      toast.error('Failed to move task');
      fetchTasks();
    }
  };

  const getColumnTasks = (colId) =>
    tasks.filter(t => t.status === colId).sort((a, b) => a.position - b.position);

  const s = {
    page: { padding: '1.5rem', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
    header: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.25rem', flexShrink: 0 },
    colorDot: { width: 12, height: 12, borderRadius: '50%', background: project_?.color || 'var(--purple)', flexShrink: 0 },
    cols: { display: 'flex', gap: 14, flex: 1, overflowX: 'auto', alignItems: 'flex-start', paddingBottom: '1rem' },
    col: { background: 'var(--surface-3)', borderRadius: 'var(--radius-lg)', padding: 10, width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column', maxHeight: 'calc(100vh - 180px)' },
    colHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, padding: '0 2px' },
    colTitle: { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 },
    count: { background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '1px 7px', fontSize: 11, color: 'var(--text-secondary)' },
    taskList: { flex: 1, overflowY: 'auto', minHeight: 60 },
    taskCard: { background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 12, marginBottom: 8, cursor: 'pointer', transition: 'border-color 0.15s, box-shadow 0.15s' },
    addBtn: { width: '100%', background: 'none', border: '1px dashed var(--border-dark)', borderRadius: 'var(--radius)', padding: 8, color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, justifyContent: 'center' },
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={s.colorDot} />
        <div>
          <h1 style={{ fontSize: 20 }}>{project_?.name}</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{project_?.description}</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button className="btn-primary" onClick={() => setNewTaskStatus('todo')}>
            <Plus size={16} /> Add task
          </button>
        </div>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div style={s.cols}>
          {COLUMNS.map(col => {
            const colTasks = getColumnTasks(col.id);
            return (
              <div key={col.id} style={s.col}>
                <div style={s.colHead}>
                  <div style={s.colTitle}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                    {col.label}
                    <span style={s.count}>{colTasks.length}</span>
                  </div>
                </div>
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.droppableProps} style={{ ...s.taskList, background: snapshot.isDraggingOver ? 'rgba(83,58,183,0.04)' : 'transparent', borderRadius: 8, transition: 'background 0.15s' }}>
                      {colTasks.map((task, i) => (
                        <Draggable key={task.id} draggableId={task.id} index={i}>
                          {(prov, snap) => (
                            <div ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps}
                              style={{ ...s.taskCard, ...prov.draggableProps.style, opacity: snap.isDragging ? 0.85 : 1, boxShadow: snap.isDragging ? '0 4px 16px rgba(0,0,0,0.12)' : 'none', borderColor: snap.isDragging ? 'var(--purple)' : 'var(--border)' }}
                              onClick={() => setSelectedTask(task)}>
                              <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 8, lineHeight: 1.4 }}>{task.title}</div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                                {(task.tags || []).map(tag => <span key={tag} className={`badge badge-${tag}`}>{tag}</span>)}
                                <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {task.assignee_avatar && (
                                    <div className="avatar" style={{ width: 22, height: 22, fontSize: 9 }}>{task.assignee_avatar}</div>
                                  )}
                                  {task.comment_count > 0 && (
                                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 3 }}>
                                      <MessageSquare size={11} /> {task.comment_count}
                                    </span>
                                  )}
                                </div>
                                {task.due_date && (
                                  <span style={{ fontSize: 11, color: new Date(task.due_date) < new Date() && task.status !== 'done' ? 'var(--danger)' : 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 3 }}>
                                    <Calendar size={11} /> {format(new Date(task.due_date), 'MMM d')}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
                <button style={s.addBtn} onClick={() => setNewTaskStatus(col.id)}>
                  <Plus size={14} /> Add task
                </button>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {selectedTask && (
        <TaskModal taskId={selectedTask.id} projectId={projectId} onClose={() => setSelectedTask(null)}
          onUpdated={() => { fetchTasks(); setSelectedTask(null); }} />
      )}
      {newTaskStatus && (
        <NewTaskModal projectId={projectId} defaultStatus={newTaskStatus}
          onClose={() => setNewTaskStatus(null)}
          onCreated={(task) => { setTasks(prev => [...prev, task]); setNewTaskStatus(null); }} />
      )}
    </div>
  );
}
