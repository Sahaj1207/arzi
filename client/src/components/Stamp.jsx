// A simple, static "reviewed by an advocate" mark: a circle with a tick.
// (Replaced the old ring of "ADVOCATE VERIFIED" text: no slogans or claims, only
// the fact that an advocate reviewed the document — Bar Council of India Rule 36.)
export default function Stamp({ size = 40, label = 'Reviewed by an advocate', className = '' }) {
  return (
    <svg className={`stamp ${className}`} width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={label}>
      <circle cx="20" cy="20" r="18" fill="currentColor" opacity="0.12" />
      <path d="M12.5 20.5l5 5 10-11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
