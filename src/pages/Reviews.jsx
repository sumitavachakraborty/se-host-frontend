// Reviews — everything guests have written about this host's listings, with a
// public reply box. Defaults to the unanswered filter, because that is the
// only view with anything to do in it.

import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Banner from '../components/Banner.jsx';
import StatCard from '../components/StatCard.jsx';
import RequireHost from '../components/RequireHost.jsx';
import { useConfigValue } from '../lib/ConfigContext.jsx';
import { fetchHostReviews, replyToReview, deleteReviewReply } from '../lib/api.js';



const monthYear = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '';

function Stars({ value }) {
  return (
    <span className="host-review-stars" aria-label={`${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} style={{ opacity: i < value ? 1 : 0.22 }}><Icon.Star size={13} /></span>
      ))}
    </span>
  );
}

function ReviewsInner() {
  const tabs = useConfigValue('review_filter_tabs', []);
  const reviewCategories = useConfigValue('review_categories', []);
  const labelFor = (key) => reviewCategories.find((c) => c.key === key)?.label || key;

  const [tab, setTab] = useState('unanswered');
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    fetchHostReviews({ filter: tab || undefined, items: 50 })
      .then(({ reviews: rows, summary: s }) => {
        setReviews(rows);
        setSummary(s);
      })
      .catch((err) => setBanner({ tone: 'error', title: "Couldn't load reviews", text: err.message }))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(load, [load]);

  async function postReply(review) {
    const text = (drafts[review.id] || '').trim();
    if (text.length < 2) {
      setBanner({ tone: 'warning', title: 'Write a reply before posting it' });
      return;
    }
    setBusyId(review.id);
    setBanner(null);
    try {
      await replyToReview(review.id, text);
      setDrafts((d) => ({ ...d, [review.id]: '' }));
      setBanner({ tone: 'success', title: `Reply posted under ${review.author}'s review` });
      load();
    } catch (err) {
      setBanner({ tone: 'error', title: "Reply didn't post", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function removeReply(review) {
    setBusyId(review.id);
    try {
      await deleteReviewReply(review.id);
      setBanner({ tone: 'success', title: 'Reply removed' });
      load();
    } catch (err) {
      setBanner({ tone: 'error', title: "Couldn't remove that", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app fade-in host-page">
      <div className="mono">Reviews</div>
      <h1 className="display host-page-title">What guests said.</h1>

      <div className="dashboard-stat-grid" style={{ marginTop: 28 }}>
        <StatCard
          label="Host rating"
          value={summary.average ? `${summary.average.toFixed(2)}★` : '—'}
          sub={summary.superhost ? 'Superhost status active' : ' 4.8★ over 5 reviews for Superhost'}
          tone={summary.superhost ? 'green' : 'default'}
        />
        <StatCard label="Total reviews" value={String(summary.count ?? 0)} sub="across all your listings" />
        <StatCard
          label="Awaiting a reply"
          value={String(summary.unanswered ?? 0)}
          sub="replies show publicly"
          tone={summary.unanswered ? 'coral' : 'default'}
        />
        <StatCard
          label="Best rated"
          value={summary.by_listing?.length ? `${(Math.max(...summary.by_listing.map((l) => l.average))).toFixed(2)}★` : '—'}
          sub={
            summary.by_listing?.length
              ? summary.by_listing.reduce((a, b) => (b.average > a.average ? b : a)).name
              : 'no reviews yet'
          }
        />
      </div>

      {banner && <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>{banner.text}</Banner>}

      <div className="host-tabs">
        {tabs.map((t) => (
          <button
            key={t.id || 'all'}
            className={`host-tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'unanswered' && summary.unanswered > 0 && (
              <span className="host-tab-count unread">{summary.unanswered}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="host-list">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="host-skeleton" />)}
        </div>
      ) : reviews.length === 0 ? (
        <div className="host-empty">
          <Icon.Star size={26} />
          <h2>{tab === 'unanswered' ? 'Every review has a reply' : 'No reviews yet'}</h2>
          <p>
            {tab === 'unanswered'
              ? 'Nothing waiting on you. Guests see your replies under their review.'
              : 'Once a guest finishes a stay they can review it, and it will appear here.'}
          </p>
        </div>
      ) : (
        <div className="host-list">
          {reviews.map((r) => (
            <article key={r.id} className="host-review">
              <header className="host-review-head">
                <span className="inbox-avatar">{r.author_initial}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="host-review-author">{r.author}</span>
                  <span className="host-review-meta">
                    {r.property.name} · stayed {monthYear(r.stayed_on || r.created_at)}
                  </span>
                </span>
                <Stars value={r.rating} />
              </header>

              <p className="host-review-body">{r.body}</p>

              {r.categories && Object.keys(r.categories).length > 0 && (
                <div className="review-chips">
                  {Object.entries(r.categories).map(([key, value]) => (
                    <span key={key} className="review-chip">{labelFor(key)} {value}</span>
                  ))}
                </div>
              )}

              {r.host_reply ? (
                <div className="host-review-reply">
                  <div className="host-review-reply-head">
                    Your reply · {monthYear(r.host_replied_at)}
                  </div>
                  <p>{r.host_reply}</p>
                  <button
                    className="listing-delete"
                    disabled={busyId === r.id}
                    onClick={() => removeReply(r)}
                  >
                    Remove reply
                  </button>
                </div>
              ) : (
                <div className="host-review-form">
                  <textarea
                    rows={3}
                    value={drafts[r.id] || ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                    placeholder={`Reply to ${r.author.split(' ')[0]} — this shows publicly under their review`}
                  />
                  <button
                    className="btn-primary listing-btn"
                    disabled={busyId === r.id || !(drafts[r.id] || '').trim()}
                    onClick={() => postReply(r)}
                  >
                    {busyId === r.id ? 'Posting…' : 'Post reply'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {summary.by_listing?.length > 1 && (
        <section className="earnings-panel">
          <h2 className="host-section-title">By listing</h2>
          <div className="host-list">
            {summary.by_listing.map((row) => (
              <div key={row.property_id} className="earnings-listing-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="earnings-listing-name">{row.name}</div>
                  <div className="earnings-listing-sub">{row.count} review{row.count === 1 ? '' : 's'}</div>
                </div>
                <div className="earnings-listing-amount">{row.average.toFixed(2)}★</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function Reviews() {
  return (
    <RequireHost>
      <ReviewsInner />
    </RequireHost>
  );
}
