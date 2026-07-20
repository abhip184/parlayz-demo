'use client';

export function LogoIcon({ size = 28 }) {
  return (
    <img
      src="/logo.png"
      width={size}
      height={size}
      alt="Parleyz"
      style={{ borderRadius: Math.round(size * 0.22), display: 'block', objectFit: 'cover' }}
    />
  );
}

export function Logo({ size = 28, textSize = 20 }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoIcon size={size} />
      <span
        className="font-heading font-extrabold text-p-white tracking-[0.06em]"
        style={{ fontSize: textSize }}
      >
        PARLEYZ
      </span>
    </div>
  );
}
