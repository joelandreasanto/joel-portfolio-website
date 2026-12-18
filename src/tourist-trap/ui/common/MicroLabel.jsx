/** Monospace uppercase micro-label from the portfolio design system. */
export default function MicroLabel({ children, className = '', tone = 'muted' }) {
  const color = tone === 'accent' ? 'text-[#5EEAD4]' : tone === 'dim' ? 'text-[#64748B]' : 'text-[#94A3B8]';
  return <span className={`font-mono text-[10px] uppercase tracking-[0.18em] ${color} ${className}`}>{children}</span>;
}
