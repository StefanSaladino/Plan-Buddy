interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 42, className = '' }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
    >
      <rect width="64" height="64" rx="17" fill="currentColor" />
      <path
        d="M18 44c0-13 7-22 20-22h7"
        stroke="#f7f5ed"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="44" r="5" fill="#f7f5ed" />
      <circle cx="45" cy="22" r="6" fill="#e0ad56" />
    </svg>
  );
}
