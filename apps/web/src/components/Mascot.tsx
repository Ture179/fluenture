/** The app's own character: a speech bubble with a face (ADR 0004). Decorative. */
export function Mascot({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 132 132" aria-hidden="true">
      <circle cx="66" cy="66" r="58" className="fill-primary-light" />
      <path
        d="M38 40h52a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14H62l-16 14V94h-8a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14z"
        fill="#FFFFFF"
      />
      <circle cx="54" cy="66" r="6" fill="#1B1F2A" />
      <circle cx="76" cy="66" r="6" fill="#1B1F2A" />
      <circle cx="56" cy="64" r="2" fill="#FFFFFF" />
      <circle cx="78" cy="64" r="2" fill="#FFFFFF" />
      <path
        d="M58 80c4 4 12 4 16 0"
        stroke="#1B1F2A"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="44" cy="78" r="4" fill="#FF8A6B" />
      <circle cx="88" cy="78" r="4" fill="#FF8A6B" />
    </svg>
  );
}
