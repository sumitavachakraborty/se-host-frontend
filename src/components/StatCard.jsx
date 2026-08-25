// StatCard — one analytics tile on the Host dashboard and Earnings pages.
// tone: 'default' | 'coral' | 'green'
//
// Class-based rather than inline-styled: the figure and captions have to shrink
// when these sit two-to-a-row on a phone, and inline styles cannot be reached
// by a media query.
export default function StatCard({ label, value, sub, tone = 'default' }) {
  return (
    <div className={`stat-card${tone !== 'default' ? ` ${tone}` : ''}`}>
      <div className="mono stat-label">{label}</div>
      <div className="display stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}
