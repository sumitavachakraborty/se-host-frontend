// Inline status banner. tone: 'error' | 'warning' | 'success' | 'info'

const TONES = {
  error:   { bg: '#fff0f0', border: '#f5c0c0', color: '#b30000', icon: '⚠' },
  warning: { bg: '#fff8ec', border: '#f3dcae', color: '#8a5a00', icon: '!' },
  success: { bg: '#edfce9', border: '#bfe6b4', color: '#1c6b2e', icon: '✓' },
  info:    { bg: '#f1f5ff', border: '#c8d8fb', color: '#1a4fa8', icon: 'i' },
};

export default function Banner({ tone = 'info', title, children, onDismiss }) {
  const t = TONES[tone] || TONES.info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        padding: '11px 14px',
        background: t.bg,
        border: `1px solid ${t.border}`,
        borderRadius: 12,
        fontSize: 13,
        color: t.color,
        lineHeight: 1.45,
        margin: '16px 0',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0, width: 18, height: 18, borderRadius: '50%',
          background: t.color, color: t.bg, display: 'grid', placeItems: 'center',
          fontSize: 11, fontWeight: 700, marginTop: 1,
        }}
      >
        {t.icon}
      </span>
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: 600, marginBottom: children ? 2 : 0 }}>{title}</div>}
        {children}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Dismiss"
          style={{ background: 'none', border: 0, cursor: 'pointer', color: t.color, fontSize: 16, lineHeight: 1, padding: 0 }}
        >
          ×
        </button>
      )}
    </div>
  );
}
