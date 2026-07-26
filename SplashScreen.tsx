import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<'enter' | 'hold' | 'exit'>('enter');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('hold'), 350);
    const t2 = setTimeout(() => setPhase('exit'), 2300);
    const t3 = setTimeout(() => onComplete(), 2900);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  const visible = phase !== 'enter';

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white overflow-hidden"
      style={{
        opacity: phase === 'exit' ? 0 : 1,
        transition: phase === 'exit' ? 'opacity 0.55s cubic-bezier(0.4,0,1,1)' : 'none',
      }}
    >
      {/* ── Hairline horizontal rule — center accent ── */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 320, height: 1,
          background: 'linear-gradient(90deg, transparent 0%, #2563EB18 30%, #2563EB30 50%, #2563EB18 70%, transparent 100%)',
          transition: 'opacity 0.6s',
          opacity: visible ? 1 : 0,
        }}
      />

      {/* ── Main content ── */}
      <div
        className="flex flex-col items-center gap-10"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 0.7s cubic-bezier(0.16,1,0.3,1), transform 0.7s cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Logo mark */}
        <div className="flex flex-col items-center gap-5">
          <MinimalMark />
          <div className="text-center space-y-2">
            <h1
              className="font-montserrat font-semibold tracking-tight text-foreground"
              style={{ fontSize: 'clamp(1.5rem,4vw,2rem)', letterSpacing: '-0.02em', color: '#111827' }}
            >
              MedScan AI
            </h1>
            <p
              className="font-montserrat tracking-[0.22em] uppercase"
              style={{ fontSize: 10, color: '#9CA3AF' }}
            >
              Precision Medical Intelligence
            </p>
          </div>
        </div>

        {/* Loading indicator */}
        <div
          style={{
            opacity: phase === 'hold' ? 1 : 0,
            transition: 'opacity 0.5s 0.3s',
          }}
          className="flex flex-col items-center gap-3"
        >
          <div
            className="overflow-hidden rounded-full"
            style={{ width: 120, height: 1.5, background: '#F3F4F6' }}
          >
            <div
              style={{
                height: '100%', borderRadius: 9999, background: '#2563EB',
                animation: 'splash-line 1.4s ease-in-out infinite',
              }}
            />
          </div>
          <p
            className="font-montserrat tracking-[0.18em] uppercase"
            style={{ fontSize: 9, color: '#D1D5DB' }}
          >
            Loading
          </p>
        </div>
      </div>

      {/* ── Version — bottom ── */}
      <div
        className="absolute bottom-8 font-montserrat"
        style={{
          opacity: phase === 'hold' ? 0.35 : 0,
          transition: 'opacity 0.5s 0.5s',
          fontSize: 9, letterSpacing: '0.14em', color: '#9CA3AF', textTransform: 'uppercase',
        }}
      >
        v20 · HIPAA Compliant
      </div>

      <style>{`
        @keyframes splash-line {
          0%   { width: 0%; margin-left: 0; }
          50%  { width: 60%; margin-left: 20%; }
          100% { width: 0%; margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}

/* ── Minimal logo mark ── */
function MinimalMark() {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" fill="none">
      {/* Outer square */}
      <rect x="1" y="1" width="62" height="62" rx="14" stroke="#E5E7EB" strokeWidth="1" />
      {/* Inner cross — medical */}
      <rect x="28" y="16" width="8" height="32" rx="2" fill="#2563EB" opacity="0.12" />
      <rect x="16" y="28" width="32" height="8" rx="2" fill="#2563EB" opacity="0.12" />
      {/* Bold cross center */}
      <rect x="29.5" y="18" width="5" height="28" rx="1.5" fill="#2563EB" />
      <rect x="18" y="29.5" width="28" height="5" rx="1.5" fill="#2563EB" />
      {/* Corner dots */}
      <circle cx="16" cy="16" r="1.5" fill="#2563EB" opacity="0.3" />
      <circle cx="48" cy="16" r="1.5" fill="#2563EB" opacity="0.3" />
      <circle cx="16" cy="48" r="1.5" fill="#2563EB" opacity="0.3" />
      <circle cx="48" cy="48" r="1.5" fill="#2563EB" opacity="0.3" />
    </svg>
  );
}
