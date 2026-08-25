// Earnings — payout summary, a chart over a selectable range, per-listing
// breakdown, and a filtered, paginated payout ledger. All from GET
// /host/earnings?range=…

import { useEffect, useMemo, useState } from 'react';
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

// Fallback list, only used if a response somehow arrives without `ranges`.
const FALLBACK_RANGES = [
  { id: '3d', label: 'Last 3 days' },
  { id: '1w', label: 'Last week' },
  { id: '3m', label: 'Last 3 months' },
  { id: '6m', label: 'Last 6 months' },
  { id: '1y', label: 'Last year' },
  { id: '5y', label: 'Last 5 years' },
  { id: 'all', label: 'Till date' },
];

const PER_PAGE = 10;

function EarningsInner() {
  const statusTones = useConfigValue('status_tones', {});
  const currencies = useConfigValue('currencies', []);
  const money = moneyWith(currencies);

  const [range, setRange] = useState('6m');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Ledger controls
  const [statusFilter, setStatusFilter] = useState('all');
  const [listingFilter, setListingFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    // Keep the previous numbers on screen while the new range loads; blanking
    // the page on every range tap makes the control feel broken.
    setLoading(true);
    setError(null);
    fetchEarnings(range)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [range]);

  // Any change of range or filter invalidates the current page number.
  useEffect(() => { setPage(1); }, [range, statusFilter, listingFilter]);

  const payouts = data?.payouts ?? [];

  const statuses = useMemo(
    () => [...new Set(payouts.map((p) => p.status))].sort(),
    [payouts],
  );
  const listings = useMemo(() => {
    const seen = new Map();
    payouts.forEach((p) => { if (p.property) seen.set(p.property.id, p.property.name); });
    return [...seen].map(([id, name]) => ({ id, name }));
  }, [payouts]);

  const filtered = useMemo(() => payouts.filter((p) => (
    (statusFilter === 'all' || p.status === statusFilter)
    && (listingFilter === 'all' || String(p.property?.id) === String(listingFilter))
  )), [payouts, statusFilter, listingFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  if (loading && !data) {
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

  if (error && !data) {
    return (
      <div className="app fade-in host-page">
        <Banner tone="error" title="Couldn't load earnings">{error}</Banner>
      </div>
    );
  }

  const { summary, series = [], by_listing: byListing = [] } = data;
  const ranges = data.ranges?.length ? data.ranges : FALLBACK_RANGES;
  const peak = Math.max(1, ...series.map((s) => s.gross));

  return (
    <div className="app fade-in host-page">
      <div className="mono">Earnings</div>
      <h1 className="display host-page-title">What you&apos;ve made.</h1>

      {error && <Banner tone="warning" title="Showing the last figures loaded">{error}</Banner>}

      <div className="dashboard-stat-grid" style={{ marginTop: 28 }}>
        <StatCard label="Gross earnings" value={money(summary.gross, summary.currency)} sub={`${summary.bookings_count} confirmed stays`} tone="green" />
        <StatCard label="Awaiting confirmation" value={money(summary.pending, summary.currency)} sub="pending requests" tone="coral" />
        <StatCard label="Nights booked" value={String(summary.nights_booked)} sub={`across ${summary.listings_count} listings`} />
        <StatCard label="Average nightly" value={money(summary.average_nightly, summary.currency)} sub={`next payout ${formatDate(summary.next_payout_on)}`} />
      </div>

      {/* ── Chart over a selectable range ─────────────────────────── */}
      <section className="earnings-panel">
        <div className="panel-head">
          <h2 className="host-section-title" style={{ margin: 0 }}>{data.range_label || 'Earnings'}</h2>
          {loading && <span className="mono">Updating…</span>}
        </div>

        <div className="range-row" role="group" aria-label="Time range">
          {ranges.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`range-btn${range === r.id ? ' active' : ''}`}
              aria-pressed={range === r.id}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>

        {series.length === 0 ? (
          <p className="pu-hint">Nothing booked in this period.</p>
        ) : (
          <div className="earnings-chart">
            {series.map((s) => (
              <div key={s.key} className="earnings-bar-col">
                <div className="earnings-bar-value">{s.gross > 0 ? money(s.gross, summary.currency) : ''}</div>
                <div className="earnings-bar-track">
                  <div
                    className={`earnings-bar${s.gross > 0 ? ' filled' : ''}`}
                    style={{ height: `${Math.max(2, (s.gross / peak) * 100)}%` }}
                    title={`${s.label}: ${money(s.gross, summary.currency)} · ${s.nights} nights`}
                  />
                </div>
                <div className="earnings-bar-label">{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Per listing ───────────────────────────────────────────── */}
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

      {/* ── Ledger: filter + paginate ─────────────────────────────── */}
      <section className="earnings-panel">
        <h2 className="host-section-title">Payout ledger</h2>

        {payouts.length > 0 && (
          <div className="ledger-toolbar">
            <label className="visually-hidden" htmlFor="ledger-status">Filter by status</label>
            <select
              id="ledger-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {listings.length > 1 && (
              <>
                <label className="visually-hidden" htmlFor="ledger-listing">Filter by listing</label>
                <select
                  id="ledger-listing"
                  value={listingFilter}
                  onChange={(e) => setListingFilter(e.target.value)}
                >
                  <option value="all">All listings</option>
                  {listings.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </>
            )}

            <span className="ledger-count">
              {filtered.length} of {payouts.length} payout{payouts.length === 1 ? '' : 's'}
            </span>
          </div>
        )}

        {payouts.length === 0 ? (
          <div className="host-empty">
            <Icon.Trophy size={26} />
            <h2>No payouts yet</h2>
            <p>Once a guest completes a stay, the payout will show up here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="host-empty">
            <Icon.Trophy size={26} />
            <h2>Nothing matches those filters</h2>
            <p>Try another status, listing or time range.</p>
          </div>
        ) : (
          <>
            <div className="ledger">
              <div className="ledger-head">
                <span>Stay</span><span>Guest</span><span>Dates</span><span>Status</span><span>Amount</span>
              </div>
              {pageRows.map((row) => (
                <div key={row.id} className="ledger-row">
                  <span className="ledger-property">{row.property.name}</span>
                  <span>{row.guest}</span>
                  <span>{formatDate(row.check_in)} → {formatDate(row.check_out)} <em>({row.nights}n)</em></span>
                  <span><span className={`status ${statusTones.booking?.[row.status] || 'draft'}`}>{row.status}</span></span>
                  <span className="ledger-amount">{money(row.total_amount, row.currency)}</span>
                </div>
              ))}
            </div>

            {pageCount > 1 && (
              <div className="pager">
                <span className="pager-info">
                  Page {safePage} of {pageCount}
                </span>
                <div className="pager-btns">
                  <button
                    type="button"
                    className="pager-btn"
                    onClick={() => setPage((n) => Math.max(1, n - 1))}
                    disabled={safePage === 1}
                  >
                    <Icon.ChevronLeft size={14} /> Previous
                  </button>
                  <button
                    type="button"
                    className="pager-btn"
                    onClick={() => setPage((n) => Math.min(pageCount, n + 1))}
                    disabled={safePage === pageCount}
                  >
                    Next <Icon.ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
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
