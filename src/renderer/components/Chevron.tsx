/** The one chevron for every select-like control. Decorative; the control carries the name. */
export function Chevron({ className }: { className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M1 1l4 4 4-4" />
      </svg>
    </span>
  );
}

export default Chevron;
