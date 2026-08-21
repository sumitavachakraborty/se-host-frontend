// Listings — the host's inventory. Filter by state, publish/pause, edit price
// inline, and soft-delete. Every action writes straight through to the API.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Banner from '../components/Banner.jsx';
import RequireHost from '../components/RequireHost.jsx';
import { useConfigValue } from '../lib/ConfigContext.jsx';
import {
  fetchListings,
  activateListing,
  pauseListing,
  deleteListing,
  updateListing,
} from '../lib/api.js';



function ListingsInner() {
  const tabs = useConfigValue('listing_status_tabs', []);
  const statusTones = useConfigValue('status_tones', {});

  const [tab, setTab] = useState('');
  const [listings, setListings] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null); // { id, price }

  const load = useCallback(() => {
    setLoading(true);
    fetchListings(tab ? { status: tab } : {})
      .then(({ listings: rows, counts: c }) => {
        setListings(rows);
        setCounts(c);
      })
      .catch((err) => setBanner({ tone: 'error', title: "Couldn't load listings", text: err.message }))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(load, [load]);

  async function run(id, action, label) {
    setBusyId(id);
    setBanner(null);
    try {
      await action();
      setBanner({ tone: 'success', title: label });
      load();
    } catch (err) {
      setBanner({ tone: 'error', title: "That didn't work", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function savePrice(listing) {
    const price = Number(editing.price);
    if (!price || price <= 0) {
      setBanner({ tone: 'warning', title: 'Enter a price above zero' });
      return;
    }
    setEditing(null);
    await run(
      listing.id,
      () => updateListing(listing.id, { price, base_price: price }),
      `${listing.name} is now $${price}/night`,
    );
  }

  return (
    <div className="app fade-in host-page">
      <div className="host-page-head">
        <div>
          <div className="mono">Listings</div>
          <h1 className="display host-page-title">Your places.</h1>
        </div>
        <Link to="/new-listing" style={{ textDecoration: 'none' }}>
          <button className="btn-primary"><Icon.Plus size={14} /> New listing</button>
        </Link>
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
            {t.id && counts[t.id] !== undefined && <span className="host-tab-count">{counts[t.id]}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="host-list">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="host-skeleton" />)}
        </div>
      ) : listings.length === 0 ? (
        <div className="host-empty">
          <Icon.Home size={26} />
          <h2>{tab ? `No ${tab} listings` : 'No listings yet'}</h2>
          <p>Publish your first place and it will appear here alongside its bookings.</p>
          <Link to="/new-listing" style={{ textDecoration: 'none' }}>
            <button className="btn-primary">Create a listing</button>
          </Link>
        </div>
      ) : (
        <div className="host-list">
          {listings.map((l) => (
            <article key={l.id} className="listing-row">
              <div
                className="listing-thumb"
                style={{ background: l.photos?.[0] ? `url(${l.photos[0]}) center/cover` : 'var(--c-stone)' }}
              />

              <div className="listing-main">
                <div className="listing-head">
                  <h3>{l.name}</h3>
                  <span className={`status ${statusTones.listing?.[l.status] || 'draft'}`}>
                    <span className="dot" /> {l.status}
                  </span>
                </div>
                <div className="listing-place">{l.place}</div>

                <div className="listing-facts">
                  <span><Icon.Star size={11} /> {l.rating || '—'} · {l.reviews || 0} reviews</span>
                  <span>{l.bedrooms || 0} bd · {l.beds || 0} beds · {l.baths || 0} ba</span>
                  {l.upcoming_bookings > 0 && <span>{l.upcoming_bookings} upcoming</span>}
                  {l.pending_bookings > 0 && <span className="listing-pending">{l.pending_bookings} awaiting reply</span>}
                </div>
              </div>

              <div className="listing-side">
                {editing?.id === l.id ? (
                  <div className="listing-price-edit">
                    <input
                      type="number"
                      min="1"
                      autoFocus
                      value={editing.price}
                      onChange={(e) => setEditing({ id: l.id, price: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') savePrice(l);
                        if (e.key === 'Escape') setEditing(null);
                      }}
                    />
                    <button className="btn-primary listing-btn" onClick={() => savePrice(l)}>Save</button>
                    <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                ) : (
                  <button className="listing-price" onClick={() => setEditing({ id: l.id, price: l.price })}>
                    <strong>${l.price}</strong> / night
                    <span className="listing-price-edit-hint">Edit</span>
                  </button>
                )}

                <div className="listing-actions">
                  {l.can_activate && (
                    <button
                      className="pill-outline listing-btn"
                      disabled={busyId === l.id}
                      onClick={() => run(l.id, () => activateListing(l.id), `${l.name} is live`)}
                    >
                      Publish
                    </button>
                  )}
                  {l.can_pause && (
                    <button
                      className="pill-outline listing-btn"
                      disabled={busyId === l.id}
                      onClick={() => run(l.id, () => pauseListing(l.id), `${l.name} is paused`)}
                    >
                      Pause
                    </button>
                  )}
                  <button
                    className="listing-delete"
                    disabled={busyId === l.id}
                    onClick={() => {
                      if (window.confirm(`Remove “${l.name}” from your listings? Guests will no longer see it.`)) {
                        run(l.id, () => deleteListing(l.id), `${l.name} removed`);
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Listings() {
  return (
    <RequireHost>
      <ListingsInner />
    </RequireHost>
  );
}
