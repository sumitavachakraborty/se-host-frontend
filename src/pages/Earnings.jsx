// Earnings — payout summary, a six-month bar chart, per-listing breakdown and
// the full payout ledger, all from GET /host/earnings.

import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Banner from '../components/Banner.jsx';
import StatCard from '../components/StatCard.jsx';
import RequireHost from '../components/RequireHost.jsx';
import { useConfigValue } from '../lib/ConfigContext.jsx';
import { fetchEarnings } from '../lib/api.js';

// Symbol lookup comes from the currencies config so it stays in one place.
const moneyWith = (currencies) => (n, code = 'INR') => {
  const symbol = currencies.find((c) => c.code === code)?.symbol || '';
  return `${symbol}${Number(n || 0).toLocaleString()}`;
};

const formatDate = (iso) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—';


function EarningsInner() {
  const statusTones = useConfigValue('status_tones', {});
  const currencies = useConfigValue('currencies', []);
  const money = moneyWith(currencies);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEarnings()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="app fade-in host-page">
        <div className="mono">Earnings</div>
        <h1 className="display host-page-title">Loading…</h1>
        <div className="host-list">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="host-skeleton" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app fade-in host-page">
        <Banner tone="error" title="Couldn't load earnings">{error}</Banner>
      </div>
    );
  }

  const { summary, months, payouts, by_listing: byListing } = data;
  const peak = Math.max(1, ...months.map((m) => m.gross));

  return (
    <div className="app fade-in host-page">
      <div className="mono">Earnings</div>
      <h1 className="display host-page-title">What you&apos;ve made.</h1>

      <div className="dashboard-stat-grid" style={{ marginTop: 28 }}>
        <StatCard label="Gross earnings" value={money(summary.gross, summary.currency)} sub={`${summary.bookings_count} confirmed stays`} tone="green" />
        <StatCard label="Awaiting confirmation" value={money(summary.pending, summary.currency)} sub="pending requests" tone="coral" />
        <StatCard label="Nights booked" value={String(summary.nights_booked)} sub={`across ${summary.listings_count} listings`} />
        <StatCard label="Average nightly" value={money(summary.average_nightly, summary.currency)} sub={`next payout ${formatDate(summary.next_payout_on)}`} />
      </div>

      {/* Six-month chart */}
      <section className="earnings-panel">
        <h2 className="host-section-title">Last six months</h2>
        <div className="earnings-chart">
          {months.map((m) => (
            <div key={m.month} className="earnings-bar-col">
              <div className="earnings-bar-value">{m.gross > 0 ? money(m.gross, summary.currency) : ''}</div>
              <div className="earnings-bar-track">
                <div
                  className={`earnings-bar${m.gross > 0 ? ' filled' : ''}`}
                  style={{ height: `${Math.max(2, (m.gross / peak) * 100)}%` }}
                  title={`${m.label}: ${money(m.gross, summary.currency)} · ${m.nights} nights`}
                />
              </div>
              <div className="earnings-bar-label">{m.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Per listing */}
      {byListing.length > 0 && (
        <section className="earnings-panel">
          <h2 className="host-section-title">By listing</h2>
          <div className="host-list">
            {byListing.map((row) => (
              <div key={row.property_id} className="earnings-listing-row">
                <div
                  className="listing-thumb small"
                  style={{ background: row.photo ? `url(${row.photo}) center/cover` : 'var(--c-stone)' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="earnings-listing-name">{row.name}</div>
                  <div className="earnings-listing-sub">{row.bookings} bookings · {row.nights} nights</div>
                </div>
                <div className="earnings-listing-amount">{money(row.gross, summary.currency)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ledger */}
      <section className="earnings-panel">
        <h2 className="host-section-title">Payout ledger</h2>
        {payouts.length === 0 ? (
          <div className="host-empty">
            <Icon.Trophy size={26} />
            <h2>No payouts yet</h2>
            <p>Once a guest completes a stay, the payout will show up here.</p>
          </div>
        ) : (
          <div className="ledger">
            <div className="ledger-head">
              <span>Stay</span><span>Guest</span><span>Dates</span><span>Status</span><span>Amount</span>
            </div>
            {payouts.map((row) => (
              <div key={row.id} className="ledger-row">
                <span className="ledger-property">{row.property.name}</span>
                <span>{row.guest}</span>
                <span>{formatDate(row.check_in)} → {formatDate(row.check_out)} <em>({row.nights}n)</em></span>
                <span><span className={`status ${statusTones.booking?.[row.status] || 'draft'}`}>{row.status}</span></span>
                <span className="ledger-amount">{money(row.total_amount, row.currency)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function Earnings() {
  return (
    <RequireHost>
      <EarningsInner />
    </RequireHost>
  );
}
