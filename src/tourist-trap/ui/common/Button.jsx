const VARIANTS = {
  primary:
    'bg-[#5EEAD4] text-[#0B0D11] hover:bg-[#7FF0DF] shadow-[0_0_24px_-6px_rgba(94,234,212,0.55)] disabled:bg-[#2A303B] disabled:text-[#64748B] disabled:shadow-none',
  secondary: 'bg-[#1E2229] text-[#F1F5F9] border border-[#2A303B] hover:border-[#5EEAD4]/60 hover:text-white disabled:opacity-40',
  ghost: 'bg-transparent text-[#CBD5E1] hover:bg-[#1E2229] hover:text-white disabled:opacity-40',
  danger: 'bg-[#3B1D22] text-[#FCA5A5] border border-[#7F1D1D] hover:bg-[#4C1F25] disabled:opacity-40',
  gold: 'bg-[#E8B75A] text-[#1A1206] hover:bg-[#F2C978] disabled:bg-[#2A303B] disabled:text-[#64748B]',
};

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs rounded-lg',
  md: 'px-3.5 py-2 text-sm rounded-xl',
  lg: 'px-5 py-3 text-base rounded-xl',
};

export default function Button({ variant = 'secondary', size = 'md', className = '', children, ...rest }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
