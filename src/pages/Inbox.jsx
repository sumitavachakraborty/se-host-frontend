// Inbox — guest messages plus the booking requests waiting on a reply.
// Two tabs so the host can act on requests without leaving the page.

import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Banner from '../components/Banner.jsx';
import RequireHost from '../components/RequireHost.jsx';
import {
  fetchMessages,
  readMessage,
  replyToMessage,
  fetchHostBookings,
  confirmBooking,
  declineBooking,
} from '../lib/api.js';

const relative = (iso) => {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 90) return 'just now';
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)} hr ago`;
  if (diff < 604800) return `${Math.round(diff / 86400)} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const formatDate = (iso) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

function InboxInner() {
  const [tab, setTab] = useState('messages');
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([fetchMessages('inbox'), fetchHostBookings({ status: 'pending' })])
      .then(([msg, bk]) => {
        setMessages(msg.messages);
        setUnread(msg.unreadCount);
        setRequests(bk.bookings);
      })
      .catch((err) => setBanner({ tone: 'error', title: "Couldn't load your inbox", text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  async function open(message) {
    setSelected(message);
    setReply('');
    if (!message.read) {
      try {
        await readMessage(message.id);
        setMessages((list) => list.map((m) => (m.id === message.id ? { ...m, read: true } : m)));
        setUnread((n) => Math.max(0, n - 1));
      } catch {
        /* marking read is best-effort */
      }
    }
  }

  async function sendReply(e) {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    setBusyId(selected.id);
    try {
      await replyToMessage({
        recipient_id: selected.sender.id,
        property_id: selected.property?.id,
        subject: selected.subject ? `Re: ${selected.subject}` : undefined,
        body: reply.trim(),
      });
      setBanner({ tone: 'success', title: `Reply sent to ${selected.sender.name}` });
      setReply('');
      load();
    } catch (err) {
      setBanner({ tone: 'error', title: "Reply didn't send", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function decide(booking, action, verb) {
    setBusyId(booking.id);
    setBanner(null);
    try {
      await action();
      setBanner({ tone: 'success', title: `Booking ${verb}`, text: `${booking.guest.name} has been notified.` });
      load();
    } catch (err) {
      setBanner({ tone: 'error', title: "That didn't work", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app fade-in host-page">
      <div className="mono">Inbox</div>
      <h1 className="display host-page-title">Messages &amp; requests.</h1>

      {banner && <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>{banner.text}</Banner>}

      <div className="host-tabs">
        <button className={`host-tab${tab === 'messages' ? ' active' : ''}`} onClick={() => setTab('messages')}>
          Messages
          {unread > 0 && <span className="host-tab-count unread">{unread}</span>}
        </button>
        <button className={`host-tab${tab === 'requests' ? ' active' : ''}`} onClick={() => setTab('requests')}>
          Booking requests
          {requests.length > 0 && <span className="host-tab-count unread">{requests.length}</span>}
        </button>
      </div>

      {loading ? (
        <div className="host-list">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="host-skeleton" />)}
        </div>
      ) : tab === 'messages' ? (
        messages.length === 0 ? (
          <div className="host-empty">
            <Icon.Menu size={26} />
            <h2>No messages yet</h2>
            <p>When a guest asks a question about one of your places, it lands here.</p>
          </div>
        ) : (
          <div className="inbox-layout">
            <div className="inbox-list">
              {messages.map((m) => (
                <button
                  key={m.id}
                  className={`inbox-item${selected?.id === m.id ? ' selected' : ''}${m.read ? '' : ' unread'}`}
                  onClick={() => open(m)}
                >
                  <span className="inbox-avatar">{m.sender.initial}</span>
                  <span className="inbox-item-body">
                    <span className="inbox-item-top">
                      <strong>{m.sender.name}</strong>
                      <em>{relative(m.created_at)}</em>
                    </span>
                    {m.subject && <span className="inbox-subject">{m.subject}</span>}
                    <span className="inbox-preview">{m.body}</span>
                    {m.property && <span className="inbox-property">{m.property.name}</span>}
                  </span>
                  {!m.read && <span className="inbox-unread-dot" aria-label="Unread" />}
                </button>
              ))}
            </div>

            <div className="inbox-reader">
              {selected ? (
                <>
                  <div className="inbox-reader-head">
                    <div>
                      <div className="inbox-reader-from">{selected.sender.name}</div>
                      {selected.property && <div className="inbox-reader-sub">About {selected.property.name}</div>}
                    </div>
                    <span className="mono">{relative(selected.created_at)}</span>
                  </div>
                  {selected.subject && <h3 className="inbox-reader-subject">{selected.subject}</h3>}
                  <p className="inbox-reader-body">{selected.body}</p>

                  <form onSubmit={sendReply} className="inbox-reply">
                    <label className="mono" htmlFor="reply">Reply</label>
                    <textarea
                      id="reply"
                      rows={4}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder={`Hi ${selected.sender.name.split(' ')[0]} —`}
                    />
                    <button type="submit" className="btn-primary" disabled={!reply.trim() || busyId === selected.id}>
                      {busyId === selected.id ? 'Sending…' : 'Send reply'} <Icon.ArrowRight size={14} />
                    </button>
                  </form>
                </>
              ) : (
                <div className="inbox-placeholder">Pick a message to read and reply.</div>
              )}
            </div>
          </div>
        )
      ) : requests.length === 0 ? (
        <div className="host-empty">
          <Icon.Check size={26} />
          <h2>Nothing waiting on you</h2>
          <p>Every booking request has been answered. New ones will appear here.</p>
        </div>
      ) : (
        <div className="host-list">
          {requests.map((b) => (
            <article key={b.id} className="request-row">
              <div
                className="listing-thumb small"
                style={{ background: b.property.photo ? `url(${b.property.photo}) center/cover` : 'var(--c-stone)' }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="request-head">
                  <h3>{b.property.name}</h3>
                  <span className="status pending"><span className="dot" /> awaiting reply</span>
                </div>
                <div className="request-meta">
                  {b.guest.name} · {formatDate(b.check_in)} → {formatDate(b.check_out)} · {b.nights} nights · {b.guests} guests
                </div>
                {b.guest_message && <p className="request-note">“{b.guest_message}”</p>}
                <div className="request-amount">{b.currency} {Number(b.total_amount).toLocaleString()}</div>
              </div>
              <div className="request-actions">
                <button
                  className="btn-primary listing-btn"
                  disabled={busyId === b.id}
                  onClick={() => decide(b, () => confirmBooking(b.id), 'confirmed')}
                >
                  Accept
                </button>
                <button
                  className="pill-outline listing-btn"
                  disabled={busyId === b.id}
                  onClick={() => decide(b, () => declineBooking(b.id), 'declined')}
                >
                  Decline
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Inbox() {
  return (
    <RequireHost>
      <InboxInner />
    </RequireHost>
  );
}
