// HostDashboard — the "Today" view.
// Analytics stat cards, Quality Check queue, Listings grid, Rewards rail.
// All data fetched from API with static fallback.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import StatCard from '../components/StatCard.jsx';
import QualityQueue from '../components/QualityQueue.jsx';
import RewardsRail from '../components/RewardsRail.jsx';
import {
  getHostAnalytics,
  getHostListings,
  getHostQualityChecks,
} from '../lib/api.js';
import Banner from '../components/Banner.jsx';
import { useAuth } from '../lib/AuthContext.jsx';
import RequireHost from '../components/RequireHost.jsx';

function HostDashboardInner() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [listings, setListings] = useState([]);
  const [checks, setChecks] = useState([]);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    getHostAnalytics().then(setAnalytics).catch((err) => setLoadError(err));
    getHostListings().then(setListings).catch(() => setListings([]));
    getHostQualityChecks().then(setChecks).catch(() => setChecks([]));
  }, []);

  const stats = analytics || {};
  const rewards = analytics?.rewards || [];
  const rewardsPoints = analytics?.rewardsPoints ?? 0;
  const rewardsDelta = analytics?.rewardsDelta || '';

  const displayListings = listings;
  const displayChecks = checks;

  return (
    <div className="app fade-in" style={{ minHeight: '100vh' }}>
      {loadError && (
        <Banner tone="error" title="We can't reach the stay and eat API">
          {loadError.message}
        </Banner>
      )}

      {/* Hero greeting */}
      <div className="dashboard-greeting">
        <div className="mono" style={{ marginBottom: 12 }}>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
        <h1 className="display dashboard-greeting-h1" style={{ margin: 0, letterSpacing: '-0.03em' }}>
          Good morning, {(user?.name || 'there').split(' ')[0]}.<br />
          <em style={{ fontStyle: 'normal', color: 'var(--c-slate)' }}>
            {displayChecks.length} {displayChecks.length === 1 ? 'stay needs' : 'stays need'} a Quality Check.
          </em>
        </h1>
      </div>

      {/* Stat cards */}
      <div className="dashboard-stat-grid">
        <StatCard
          label="Confirmed bookings"
          value={String(stats.confirmedBookings)}
          sub={stats.confirmedBookingsDelta}
          tone="default"
        />
        <StatCard
          label="Quality Checks pending"
          value={String(stats.qualityChecksPending)}
          sub={stats.qualityChecksNext}
          tone="coral"
        />
        <StatCard
          label="Avg approval time"
          value={stats.avgApprovalTime}
          sub={stats.avgApprovalRank}
          tone="default"
        />
        <StatCard
          label="March payout"
          value={stats.marchPayout}
          sub={stats.marchPayoutDate}
          tone="green"
        />
      </div>

      {/* Main content: queue + rewards */}
      <div className="dashboard-main">
        {/* Left: Quality Check queue + Listings */}
        <div>
          <QualityQueue checks={displayChecks} />

          {/* Your listings */}
          <div style={{ marginTop: 40 }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 8,
            }}>
              <h2 className="display" style={{ fontSize: 32, margin: 0, letterSpacing: '-0.02em' }}>
                Your listings
              </h2>
              <Link to="/listings" className="btn-secondary">Manage all {displayListings.length}</Link>
            </div>
            <div className="dashboard-listings-grid">
              {displayListings.slice(0, 4).map((p) => (
                <div key={p.id} style={{
                  border: '1px solid var(--c-hairline)',
                  borderRadius: 16,
                  overflow: 'hidden',
                  display: 'flex',
                }}>
                  <div style={{
                    width: 120,
                    flexShrink: 0,
                    background: p.photos?.[0]
                      ? `url(${p.photos[0]}) center/cover`
                      : 'var(--c-stone)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }} />
                  <div style={{ padding: 14, flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </div>
                      <span className="status live" style={{ flexShrink: 0 }}>
                        <Icon.Shield size={10} /> Verified
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--c-slate)', marginTop: 4 }}>{p.place}</div>
                    <div style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: 'var(--c-slate)',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Icon.Star size={11} /> {p.rating} · {p.reviews}
                      </span>
                      <span style={{ fontWeight: 600, color: 'var(--c-near-black)' }}>
                        ${p.price}/n
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Rewards + Review */}
        <div className="dashboard-rewards-col">
          <div>
            <RewardsRail
              rewards={rewards}
              points={rewardsPoints}
              delta={rewardsDelta}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HostDashboard() {
  return (
    <RequireHost>
      <HostDashboardInner />
    </RequireHost>
  );
}
