'use client';

export function SpeakRipples({ speaking, level, color }) {
  if (!speaking || level < 0.04) return null;
  const intensity = Math.min(level * 2.2, 1);
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ opacity: intensity }}>
      {[0, 0.38, 0.76].map((delay, i) => (
        <div
          key={i}
          className="absolute top-1/2 left-1/2 w-[72px] h-[72px] rounded-full pointer-events-none animate-speak-ripple"
          style={{ border: `2.5px solid ${color}`, animationDelay: `${delay}s`, animationFillMode: 'backwards' }}
        />
      ))}
    </div>
  );
}
