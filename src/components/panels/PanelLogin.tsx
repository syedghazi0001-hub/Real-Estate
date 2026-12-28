import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { UserRole } from '../../types';
import { loginRole } from '../../lib/api';

interface Props {
  mode: 'live' | 'local';
  role: UserRole;
  brandName: string;
  onSuccess: () => void;
  onBackHome: () => void;
}

export const PanelLogin: React.FC<Props> = ({ mode, role, brandName, onSuccess, onBackHome }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lockSec, setLockSec] = useState(0);

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = window.setInterval(() => setLockSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [lockSec]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || lockSec > 0) return;
    setError('');
    setLoading(true);
    const res = await loginRole(mode, role, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      if (res.retryAfterSec) setLockSec(res.retryAfterSec);
      return;
    }
    onSuccess();
  };

  const isDev = role === 'dev';

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg)', padding: 20 }}>
      <div className="panel-card" style={{ width: '100%', maxWidth: 430, padding: 34, margin: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 'var(--radius-sm)',
              background: isDev ? 'var(--dark-band)' : 'var(--accent)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            {isDev ? <ShieldCheck size={20} /> : <Lock size={19} />}
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-dark)', fontWeight: 700 }}>
              {isDev ? 'Developer CMS (/dev-panel)' : 'Owner Portal (/control)'}
            </div>
            <h1 className="display-h3" style={{ fontSize: '1.55rem' }}>{brandName}</h1>
          </div>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)', margin: '0 0 22px' }}>
          {isDev
            ? 'Restricted developer panel to edit site copy, hero slides, branches, properties, room videos, and storage pools.'
            : 'Client dashboard to track incoming WhatsApp inquiries, visit requests, and property availability.'}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label className="field-label">Access Password</label>
            <input
              type="password"
              className="input"
              required
              disabled={lockSec > 0 || loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div style={{ background: 'var(--status-sold-bg)', color: 'var(--status-sold)', padding: '10px 12px', borderRadius: 4, fontSize: '0.84rem' }}>
              {error}
              {lockSec > 0 && <strong style={{ display: 'block', marginTop: 4 }}>Locked for {formatTimer(lockSec)}</strong>}
            </div>
          )}

          <button className="btn btn--primary" type="submit" disabled={loading || lockSec > 0}>
            {lockSec > 0 ? `Retry in ${formatTimer(lockSec)}` : loading ? 'Verifying...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          <button
            onClick={onBackHome}
            style={{ background: 'transparent', border: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--ink-soft)' }}
          >
            <ArrowLeft size={14} /> Back to Website
          </button>
          <span className="badge badge--neutral">{mode === 'live' ? 'Live D1 Auth' : 'Local Preview'}</span>
        </div>
      </div>
    </div>
  );
};
