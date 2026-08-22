/**
 * The stay and eat lockup for the host app: mark + Stay&Eat wordmark + a
 * "host" tag so it is obvious which side of the product you are on.
 *
 * The mark is a roof over a rule with a bowl beneath it — stay above,
 * eat below. Roof and rule are near-black, the bowl carries the coral.
 *
 * Below 768px the wordmark is hidden (see .logo-wordmark in responsive.css)
 * so phones get the mark alone. The "host" tag stays: it is a label, not
 * part of the logo, and dropping it would leave the two apps looking
 * identical on a phone. The swap is CSS, so there is no re-render on resize.
 */
export default function Logo({ size = 28, suffix = 'host' }) {
  return (
    <span className="logo-lockup">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {/* roof */}
        <path
          d="M5.5 16.2 16 5.6l10.5 10.6"
          stroke="#17171c"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* rule */}
        <path d="M3 16.2h26" stroke="#17171c" strokeWidth="2" strokeLinecap="round" />
        {/* bowl */}
        <path
          d="M8.8 16.2a7.2 7.2 0 0 0 14.4 0"
          stroke="#ff7759"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <span className="logo-wordmark">
        Stay<span className="logo-amp">&amp;</span>Eat
      </span>

      {suffix ? <span className="logo-suffix">{suffix}</span> : null}
    </span>
  );
}
