import { useState, useRef, useEffect } from 'react';
import { useIdentify } from './hooks/useIdentify';
import { HistoryEntry, ConsolidatedContact } from './types';
import { api } from './services/api';
function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function TimeAgo({ date }: { date: Date }) {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return <span>{diff}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  return <span>{Math.floor(diff / 3600)}h ago</span>;
}

function ContactCard({ contact, animate }: { contact: ConsolidatedContact; animate?: boolean }) {
  return (
    <div className={`result-card ${animate ? 'animate-in' : ''}`}>
      <div className="result-header">
        <div className="result-badge">RESOLVED</div>
        <div className="primary-id">
          <span className="label">PRIMARY ID</span>
          <span className="id-value">#{contact.primaryContatctId}</span>
        </div>
      </div>

      <div className="result-grid">
        <div className="result-section">
          <div className="section-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            EMAILS
            <span className="count-badge">{contact.emails.length}</span>
          </div>
          <div className="tag-list">
            {contact.emails.length > 0
              ? contact.emails.map((e, i) => (
                  <span key={e} className={`tag email-tag ${i === 0 ? 'primary-tag' : ''}`}>
                    {i === 0 && <span className="primary-dot" />}
                    {e}
                  </span>
                ))
              : <span className="empty-tag">—</span>}
          </div>
        </div>

        <div className="result-section">
          <div className="section-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.1 19.79 19.79 0 0 1 1.61 4.5 2 2 0 0 1 3.58 2.34h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l1.73-1.84a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
            PHONE NUMBERS
            <span className="count-badge">{contact.phoneNumbers.length}</span>
          </div>
          <div className="tag-list">
            {contact.phoneNumbers.length > 0
              ? contact.phoneNumbers.map((p, i) => (
                  <span key={p} className={`tag phone-tag ${i === 0 ? 'primary-tag' : ''}`}>
                    {i === 0 && <span className="primary-dot" />}
                    {p}
                  </span>
                ))
              : <span className="empty-tag">—</span>}
          </div>
        </div>

        <div className="result-section full-width">
          <div className="section-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/>
              <path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/>
            </svg>
            SECONDARY CONTACT IDs
            <span className="count-badge">{contact.secondaryContactIds.length}</span>
          </div>
          <div className="tag-list">
            {contact.secondaryContactIds.length > 0
              ? contact.secondaryContactIds.map((id) => (
                  <span key={id} className="tag secondary-tag">#{id}</span>
                ))
              : <span className="empty-tag">No secondary contacts</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const { loading, error, result, identify } = useIdentify();
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function checkServer() {
      try {
        const res = await api.get('/health');
        setServerStatus(res.status === 200 ? 'online' : 'offline');
      } catch {
        setServerStatus('offline');
      }
    }
    checkServer();
    const interval = setInterval(checkServer, 10000);
    return () => clearInterval(interval);
  }, []);

  async function handleSubmit() {
    if (!email.trim() && !phone.trim()) return;
    const req = {
      email: email.trim() || undefined,
      phoneNumber: phone.trim() || undefined,
    };
    const contact = await identify(req);
    if (contact) {
      const entry: HistoryEntry = {
        id: generateId(),
        timestamp: new Date(),
        request: req,
        response: contact,
        isNew: true,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 20));
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) handleSubmit();
  }

  function loadFromHistory(entry: HistoryEntry) {
    setEmail(entry.request.email || '');
    setPhone(entry.request.phoneNumber || '');
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400;600;700;800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0a0a0f;
          --surface: #111118;
          --surface2: #16161f;
          --border: #1e1e2e;
          --border2: #252535;
          --accent: #6c63ff;
          --accent2: #ff6584;
          --accent3: #43e97b;
          --text: #e8e8f0;
          --text2: #8888aa;
          --text3: #555570;
          --mono: 'Space Mono', monospace;
          --sans: 'Syne', sans-serif;
        }

        body {
          background: var(--bg);
          color: var(--text);
          font-family: var(--sans);
          min-height: 100vh;
          overflow-x: hidden;
        }

        /* Animated background grid */
        body::before {
          content: '';
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(var(--border) 1px, transparent 1px),
            linear-gradient(90deg, var(--border) 1px, transparent 1px);
          background-size: 40px 40px;
          opacity: 0.4;
          pointer-events: none;
          z-index: 0;
        }

        .layout {
          position: relative;
          z-index: 1;
          max-width: 1100px;
          margin: 0 auto;
          padding: 0 24px 80px;
        }

        /* ── HEADER ── */
        .header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: 40px 0 48px;
          border-bottom: 1px solid var(--border);
          margin-bottom: 48px;
          gap: 16px;
          flex-wrap: wrap;
        }

        .header-left { display: flex; flex-direction: column; gap: 8px; }

        .logo-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .logo-icon {
          width: 36px;
          height: 36px;
          background: var(--accent);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--mono);
          font-size: 16px;
          font-weight: 700;
          color: white;
          flex-shrink: 0;
        }

        h1 {
          font-size: clamp(22px, 4vw, 30px);
          font-weight: 800;
          letter-spacing: -0.5px;
          color: var(--text);
          line-height: 1;
        }

        h1 span { color: var(--accent); }

        .subtitle {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--text3);
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .server-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: var(--mono);
          font-size: 11px;
          color: var(--text3);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 6px 14px;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--text3);
        }
        .status-dot.online { background: var(--accent3); box-shadow: 0 0 6px var(--accent3); animation: pulse 2s infinite; }
        .status-dot.offline { background: var(--accent2); }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        /* ── MAIN GRID ── */
        .main-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          align-items: start;
        }

        @media (max-width: 768px) {
          .main-grid { grid-template-columns: 1fr; }
        }

        /* ── PANEL ── */
        .panel {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          overflow: hidden;
        }

        .panel-header {
          padding: 18px 24px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--surface2);
        }

        .panel-title {
          font-family: var(--mono);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--text2);
        }

        .panel-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--accent);
          flex-shrink: 0;
        }

        .panel-body { padding: 24px; }

        /* ── FORM ── */
        .field { margin-bottom: 20px; }

        .field-label {
          display: block;
          font-family: var(--mono);
          font-size: 11px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text3);
          margin-bottom: 8px;
        }

        .field-label span { color: var(--accent); }

        .input-wrap { position: relative; }

        .input-wrap svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text3);
          pointer-events: none;
        }

        input {
          width: 100%;
          background: var(--bg);
          border: 1px solid var(--border2);
          border-radius: 10px;
          padding: 12px 14px 12px 42px;
          color: var(--text);
          font-family: var(--mono);
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        input::placeholder { color: var(--text3); }

        input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(108, 99, 255, 0.12);
        }

        .or-divider {
          text-align: center;
          margin: 4px 0 20px;
          font-family: var(--mono);
          font-size: 11px;
          color: var(--text3);
          letter-spacing: 0.1em;
          position: relative;
        }

        .or-divider::before, .or-divider::after {
          content: '';
          position: absolute;
          top: 50%;
          width: calc(50% - 24px);
          height: 1px;
          background: var(--border2);
        }
        .or-divider::before { left: 0; }
        .or-divider::after { right: 0; }

        .submit-btn {
          width: 100%;
          background: var(--accent);
          color: white;
          border: none;
          border-radius: 10px;
          padding: 14px;
          font-family: var(--sans);
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0.05em;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.1s, box-shadow 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 4px 20px rgba(108, 99, 255, 0.3);
        }

        .submit-btn:hover:not(:disabled) {
          opacity: 0.9;
          box-shadow: 0 6px 28px rgba(108, 99, 255, 0.45);
        }

        .submit-btn:active:not(:disabled) { transform: scale(0.98); }
        .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── RESULT / ERROR ── */
        .result-area { margin-top: 24px; }

        .error-box {
          background: rgba(255, 101, 132, 0.08);
          border: 1px solid rgba(255, 101, 132, 0.3);
          border-radius: 10px;
          padding: 16px;
          font-family: var(--mono);
          font-size: 12px;
          color: var(--accent2);
          display: flex;
          gap: 10px;
          align-items: flex-start;
        }

        /* ── RESULT CARD ── */
        .result-card {
          background: var(--bg);
          border: 1px solid var(--border2);
          border-radius: 12px;
          overflow: hidden;
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-in { animation: slideIn 0.35s ease forwards; }

        .result-header {
          padding: 14px 18px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: rgba(108, 99, 255, 0.06);
        }

        .result-badge {
          font-family: var(--mono);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.15em;
          color: var(--accent);
          background: rgba(108, 99, 255, 0.12);
          padding: 4px 10px;
          border-radius: 20px;
          border: 1px solid rgba(108, 99, 255, 0.25);
        }

        .primary-id {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
        }

        .primary-id .label {
          font-family: var(--mono);
          font-size: 9px;
          letter-spacing: 0.1em;
          color: var(--text3);
          text-transform: uppercase;
        }

        .primary-id .id-value {
          font-family: var(--mono);
          font-size: 20px;
          font-weight: 700;
          color: var(--text);
          line-height: 1;
        }

        .result-grid { padding: 16px; display: flex; flex-direction: column; gap: 16px; }

        .result-section { display: flex; flex-direction: column; gap: 8px; }

        .section-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-family: var(--mono);
          font-size: 10px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--text3);
        }

        .count-badge {
          margin-left: auto;
          background: var(--surface2);
          color: var(--text2);
          padding: 2px 7px;
          border-radius: 10px;
          font-size: 10px;
          border: 1px solid var(--border);
        }

        .tag-list { display: flex; flex-wrap: wrap; gap: 6px; }

        .tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-family: var(--mono);
          font-size: 12px;
          padding: 5px 10px;
          border-radius: 6px;
          border: 1px solid var(--border2);
          color: var(--text2);
          background: var(--surface);
        }

        .email-tag { border-color: rgba(108, 99, 255, 0.2); color: #a39dff; }
        .phone-tag { border-color: rgba(67, 233, 123, 0.2); color: #74e89b; }
        .secondary-tag { color: var(--text3); font-size: 11px; }
        .primary-tag { border-color: rgba(108, 99, 255, 0.4); }

        .primary-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--accent);
          flex-shrink: 0;
        }

        .empty-tag { font-family: var(--mono); font-size: 12px; color: var(--text3); }

        /* ── HISTORY PANEL ── */
        .history-list { display: flex; flex-direction: column; gap: 0; }

        .history-item {
          padding: 14px 24px;
          border-bottom: 1px solid var(--border);
          cursor: pointer;
          transition: background 0.15s;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .history-item:last-child { border-bottom: none; }
        .history-item:hover { background: var(--surface2); }

        .history-left { display: flex; flex-direction: column; gap: 4px; min-width: 0; }

        .history-req {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--text2);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .history-req strong { color: var(--text); }

        .history-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: var(--mono);
          font-size: 10px;
          color: var(--text3);
        }

        .history-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
          flex-shrink: 0;
        }

        .history-primary {
          font-family: var(--mono);
          font-size: 13px;
          font-weight: 700;
          color: var(--accent);
        }

        .history-secondary-count {
          font-family: var(--mono);
          font-size: 10px;
          color: var(--text3);
        }

        .empty-history {
          padding: 40px 24px;
          text-align: center;
          font-family: var(--mono);
          font-size: 12px;
          color: var(--text3);
          line-height: 1.8;
        }

        /* ── JSON PREVIEW ── */
        .json-toggle {
          margin-top: 16px;
          width: 100%;
          background: none;
          border: 1px solid var(--border2);
          border-radius: 8px;
          padding: 9px 14px;
          color: var(--text3);
          font-family: var(--mono);
          font-size: 11px;
          letter-spacing: 0.08em;
          cursor: pointer;
          text-align: left;
          transition: color 0.15s, border-color 0.15s;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .json-toggle:hover { color: var(--text2); border-color: var(--border2); }

        .json-pre {
          margin-top: 8px;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 14px;
          font-family: var(--mono);
          font-size: 11px;
          color: var(--text2);
          overflow-x: auto;
          line-height: 1.7;
          white-space: pre;
        }

        .json-key { color: #a39dff; }
        .json-string { color: #74e89b; }
        .json-number { color: #ffb347; }
      `}</style>

      <div className="layout">
        <header className="header">
          <div className="header-left">
            <div className="logo-row">
              <div className="logo-icon">BS</div>
              <h1>Bitespeed <span>Identity</span></h1>
            </div>
            <p className="subtitle">Identity Reconciliation Engine · /identify endpoint</p>
          </div>
          <div className="server-status">
            <div className={`status-dot ${serverStatus === 'checking' ? '' : serverStatus}`} />
            {serverStatus === 'checking' ? 'Connecting...' : serverStatus === 'online' ? 'Server Online' : 'Server Offline'}
          </div>
        </header>

        <div className="main-grid">
          {/* LEFT: Form + Result */}
          <div ref={formRef as React.RefObject<HTMLDivElement>}>
            <div className="panel">
              <div className="panel-header">
                <div className="panel-dot" />
                <span className="panel-title">POST /identify</span>
              </div>
              <div className="panel-body">
                <div className="field">
                  <label className="field-label">Email <span>?</span> string</label>
                  <div className="input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    <input
                      type="email"
                      placeholder="mcfly@hillvalley.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={handleKeyDown}
                    />
                  </div>
                </div>

                <div className="or-divider">OR</div>

                <div className="field">
                  <label className="field-label">Phone Number <span>?</span> string</label>
                  <div className="input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.1 19.79 19.79 0 0 1 1.61 4.5 2 2 0 0 1 3.58 2.34h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l1.73-1.84a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                    <input
                      type="text"
                      placeholder="123456"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onKeyDown={handleKeyDown}
                    />
                  </div>
                </div>

                <button
                  className="submit-btn"
                  onClick={handleSubmit}
                  disabled={loading || (!email.trim() && !phone.trim())}
                >
                  {loading ? (
                    <><div className="spinner" /> Identifying...</>
                  ) : (
                    <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                      </svg>
                      Identify Contact
                    </>
                  )}
                </button>

                {error && (
                  <div className="result-area">
                    <div className="error-box">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{flexShrink:0,marginTop:1}}>
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      {error}
                    </div>
                  </div>
                )}

                {result && (
                  <div className="result-area">
                    <ContactCard contact={result} animate />
                    <JsonPreview contact={result} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: History */}
          <div className="panel">
            <div className="panel-header">
              <div className="panel-dot" style={{background:'var(--accent2)'}} />
              <span className="panel-title">Request History</span>
              {history.length > 0 && (
                <span style={{marginLeft:'auto',fontFamily:'var(--mono)',fontSize:10,color:'var(--text3)'}}>
                  {history.length} entries
                </span>
              )}
            </div>
            <div className="history-list">
              {history.length === 0 ? (
                <div className="empty-history">
                  No requests yet.<br/>
                  Submit a request to see history here.
                </div>
              ) : (
                history.map((entry) => (
                  <div
                    key={entry.id}
                    className="history-item"
                    onClick={() => loadFromHistory(entry)}
                    title="Click to load this request"
                  >
                    <div className="history-left">
                      <div className="history-req">
                        {entry.request.email && <><strong>{entry.request.email}</strong></>}
                        {entry.request.email && entry.request.phoneNumber && ' · '}
                        {entry.request.phoneNumber && <>{entry.request.phoneNumber}</>}
                      </div>
                      <div className="history-meta">
                        <TimeAgo date={entry.timestamp} />
                        <span>·</span>
                        <span>{entry.response.emails.length}e {entry.response.phoneNumbers.length}p</span>
                      </div>
                    </div>
                    <div className="history-right">
                      <div className="history-primary">#{entry.response.primaryContatctId}</div>
                      <div className="history-secondary-count">
                        {entry.response.secondaryContactIds.length} secondary
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function JsonPreview({ contact }: { contact: ConsolidatedContact }) {
  const [open, setOpen] = useState(false);
  const json = JSON.stringify({ contact }, null, 2);

  const highlighted = json
    .replace(/("[\w]+"(?=:))/g, '<span class="json-key">$1</span>')
    .replace(/: (".*?")/g, ': <span class="json-string">$1</span>')
    .replace(/: (\d+)/g, ': <span class="json-number">$1</span>');

  return (
    <>
      <button className="json-toggle" onClick={() => setOpen(!open)}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points={open ? "18 15 12 9 6 15" : "6 9 12 15 18 9"} />
        </svg>
        {open ? 'Hide' : 'View'} raw JSON response
      </button>
      {open && (
        <pre className="json-pre" dangerouslySetInnerHTML={{ __html: highlighted }} />
      )}
    </>
  );
}
