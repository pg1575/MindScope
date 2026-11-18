/** MindScope mark: a lens with ruled lines (notebook + scope). */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M8.5 12.5h15M7.5 17h17M9.5 21.5h13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <path d="M21 6.5a11 11 0 0 1 4.5 6" fill="none" stroke="var(--margin)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
