import { useState, useEffect, useCallback } from 'react';
import ResumeViewer from './components/ResumeViewer.jsx';
import Controls from './components/Controls.jsx';
import ProgressBar from './components/ProgressBar.jsx';

export default function App() {
  const [resumes, setResumes] = useState([]);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [approved, setApproved] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [animating, setAnimating] = useState(null); // 'yes' | 'no' | null
  const [done, setDone] = useState(false);
  const [history, setHistory] = useState([]); // [{ file, action }]

  useEffect(() => {
    fetch('/api/resumes')
      .then(r => r.json())
      .then(files => {
        setResumes(files);
        setTotal(files.length);
        if (files.length === 0) setDone(true);
      });
  }, []);

  const decide = useCallback(async (action) => {
    if (animating || resumes.length === 0) return;
    const file = resumes[0];
    setAnimating(action);

    await fetch(`/api/${action}/${encodeURIComponent(file)}`, { method: 'POST' });

    setTimeout(() => {
      if (action === 'approve') setApproved(a => a + 1);
      else setRejected(r => r + 1);

      setHistory(h => [...h, { file, action }]);
      const next = resumes.slice(1);
      setResumes(next);
      setIndex(i => i + 1);
      setAnimating(null);
      if (next.length === 0) setDone(true);
    }, 350);
  }, [animating, resumes]);

  const undo = useCallback(async () => {
    if (animating || history.length === 0) return;
    const last = history[history.length - 1];
    await fetch('/api/undo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(last),
    });
    if (last.action === 'approve') setApproved(a => a - 1);
    else setRejected(r => r - 1);
    setHistory(h => h.slice(0, -1));
    setResumes(r => [last.file, ...r]);
    setIndex(i => i - 1);
    setDone(false);
  }, [animating, history]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'y' || e.key === 'Y') decide('approve');
      if (e.key === 'ArrowLeft' || e.key === 'n' || e.key === 'N') decide('reject');
      if (e.key === 'z' || e.key === 'Z') undo();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [decide, undo]);

  if (done) {
    return (
      <div className="done-screen">
        <div className="done-card">
          <div className="done-emoji">🎉</div>
          <h1>All done!</h1>
          <p>You reviewed <strong>{total}</strong> resumes</p>
          <div className="done-stats">
            <div className="stat stat-yes">
              <span className="stat-num">{approved}</span>
              <span className="stat-label">Approved</span>
            </div>
            <div className="stat stat-no">
              <span className="stat-num">{rejected}</span>
              <span className="stat-label">Rejected</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (resumes.length === 0 && total === 0) {
    return <div className="loading">Loading resumes…</div>;
  }

  const current = resumes[0];

  return (
    <div className="app">
      <ProgressBar current={index + 1} total={total} />

      <div className="header">
        <span className="resume-name">{current?.replace(/\.(pdf|docx)$/i, '')}</span>
        <span className="counter">{index + 1} / {total}</span>
      </div>

      <div className={`card-wrap ${animating === 'approve' ? 'fly-right' : animating === 'reject' ? 'fly-left' : ''}`}>
        {current && <ResumeViewer filename={current} key={current} />}
      </div>

      <Controls onApprove={() => decide('approve')} onReject={() => decide('reject')} onUndo={undo} canUndo={history.length > 0} disabled={!!animating} />
    </div>
  );
}
