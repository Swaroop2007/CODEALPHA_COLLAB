import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { Layout, LogIn } from 'lucide-react';

export default function AuthPage() {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: 'alex@company.com', password: 'password123' });
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === 'login') {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      } else {
        if (!form.name.trim()) { toast.error('Name is required'); return; }
        await register(form.name, form.email, form.password);
        toast.success('Account created!');
      }
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--surface-2)' },
    box: { width: '100%', maxWidth: 400 },
    logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: '2rem' },
    logoMark: { width: 40, height: 40, background: 'var(--purple)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' },
    logoText: { fontSize: 22, fontWeight: 700 },
    tabs: { display: 'flex', background: 'var(--surface-3)', borderRadius: 'var(--radius)', padding: 3, marginBottom: '1.5rem' },
    tab: (active) => ({
      flex: 1, padding: '7px', border: 'none', borderRadius: 6, fontWeight: 500, fontSize: 14, cursor: 'pointer',
      background: active ? '#fff' : 'transparent',
      color: active ? 'var(--text)' : 'var(--text-secondary)',
      boxShadow: active ? 'var(--shadow)' : 'none',
      transition: 'all 0.15s',
    }),
    hint: { fontSize: 12, color: 'var(--text-tertiary)', marginBottom: '1rem', lineHeight: 1.6, padding: '8px 12px', background: 'var(--surface-3)', borderRadius: 'var(--radius)' },
  };

  return (
    <div style={styles.page}>
      <div style={styles.box} className="card">
        <div style={styles.logo}>
          <div style={styles.logoMark}><Layout size={20} /></div>
          <span style={styles.logoText}>Collab</span>
        </div>
        <div style={styles.tabs}>
          <button style={styles.tab(tab === 'login')} onClick={() => setTab('login')}>Sign in</button>
          <button style={styles.tab(tab === 'register')} onClick={() => setTab('register')}>Create account</button>
        </div>
        {tab === 'login' && (
          <div style={styles.hint}>
            Demo: <strong>alex@company.com</strong> / password123
          </div>
        )}
        <form onSubmit={handleSubmit}>
          {tab === 'register' && (
            <div className="form-group">
              <label>Full name</label>
              <input value={form.name} onChange={set('name')} placeholder="Your name" autoFocus />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} placeholder="you@company.com" required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} placeholder="Min 6 characters" minLength={6} required />
          </div>
          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : <><LogIn size={16} />{tab === 'login' ? 'Sign in' : 'Create account'}</>}
          </button>
        </form>
      </div>
    </div>
  );
}
