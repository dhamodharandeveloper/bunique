import React, { useEffect, useState } from 'react';
import api from '../services/api';
import ConfirmModal from './ConfirmModal';
import { formatDateTime } from './utils';

const ContactMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/admin/contact-messages')
      .then((res) => { setMessages(res.data || []); setError(''); })
      .catch(() => setError('Unable to load contact messages.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleStatus = async (message) => {
    const nextStatus = message.status === 'new' ? 'read' : 'new';
    setBusyId(message.id);
    try {
      await api.put(`/admin/contact-messages/${message.id}/status`, { status: nextStatus });
      setMessages((current) => current.map((m) => (m.id === message.id ? { ...m, status: nextStatus } : m)));
      setError('');
    } catch (e) {
      setError('Could not update this message.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/contact-messages/${deleteTarget.id}`);
      setDeleteTarget(null);
      setNotice('Message deleted successfully.');
      load();
    } catch (e) {
      setDeleteTarget(null);
      setError('Could not delete this message.');
    }
  };

  const newCount = messages.filter((m) => m.status === 'new').length;

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h4 className="mb-0">Contact Messages</h4>
          <small className="text-muted">{messages.length} total &bull; {newCount} new</small>
        </div>
        <button type="button" className="btn-outline-gold" onClick={load}><i className="bi bi-arrow-clockwise me-1"></i>Refresh</button>
      </div>

      {error && <div className="alert alert-danger">{error} <button type="button" className="btn-close float-end" onClick={() => setError('')}></button></div>}
      {notice && <div className="alert alert-success">{notice} <button type="button" className="btn-close float-end" onClick={() => setNotice('')}></button></div>}

      <div className="ad-table-wrap">
        <table className="table ad-table">
          <thead>
            <tr><th>From</th><th>Subject / Message</th><th>Received</th><th>Status</th><th className="text-end">Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="text-center text-muted py-4">Loading…</td></tr>
            ) : messages.length === 0 ? (
              <tr><td colSpan="5" className="text-center text-muted py-4">No contact messages yet.</td></tr>
            ) : messages.map((m) => (
              <React.Fragment key={m.id}>
                <tr>
                  <td>
                    <div className="fw-semibold">{m.name}</div>
                    <a href={`mailto:${m.email}`} className="small">{m.email}</a>
                  </td>
                  <td style={{ maxWidth: 420 }}>
                    <div className="fw-semibold">{m.subject || '(no subject)'}</div>
                    <small className="text-muted d-block" style={{ whiteSpace: 'pre-wrap' }}>
                      {expandedId === m.id ? m.message : `${String(m.message || '').slice(0, 90)}${String(m.message || '').length > 90 ? '…' : ''}`}
                    </small>
                  </td>
                  <td className="text-nowrap">{formatDateTime(m.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className={`status-pill border-0 ${m.status === 'new' ? 'status-active' : 'status-inactive'}`}
                      disabled={busyId === m.id}
                      onClick={() => toggleStatus(m)}
                      title="Toggle read status"
                    >
                      {m.status === 'new' ? 'New' : 'Read'}
                    </button>
                  </td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn-outline-gold btn-sm me-1"
                      onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}
                      title={expandedId === m.id ? 'Hide message' : 'View message'}
                    >
                      <i className={`bi ${expandedId === m.id ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                    <a className="btn-outline-gold btn-sm me-1" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your enquiry'}`)}`} title="Reply by email">
                      <i className="bi bi-reply"></i>
                    </a>
                    <button type="button" className="btn-danger-ghost btn-sm" onClick={() => setDeleteTarget(m)} title="Delete message">
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
                {expandedId === m.id && (
                  <tr>
                    <td colSpan="5" style={{ background: '#faf7f2' }}>
                      <div className="small text-muted mb-1">Full message</div>
                      <div style={{ whiteSpace: 'pre-wrap' }}>{m.message}</div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        show={!!deleteTarget}
        message={`Delete the message from "${deleteTarget?.name || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
};

export default ContactMessages;
