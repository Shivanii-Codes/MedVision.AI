import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronRight, X } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}


const SLIDES = [
  {
    id: 0,
    title: 'AI Scan Detection',
    subtitle: 'Upload any medical scan and let our AI instantly detect anomalies, lesions, and conditions with clinical-grade precision.',
    accent: '#00D9FF',
    label: '01 / 04',
  },
  {
    id: 1,
    title: 'Real-time Diagnosis',
    subtitle: 'Receive disease probability scores, highlighted affected regions, and confidence ratings within seconds of upload.',
    accent: '#00FF9F',
    label: '02 / 04',
  },
  {
    id: 2,
    title: 'Smart Consultation',
    subtitle: 'Connect with doctors, share reports securely, schedule appointments, and get AI-assisted treatment recommendations.',
    accent: '#FF9F00',
    label: '03 / 04',
  },
  {
    id: 3,
    title: 'Secure Cloud Reports',
    subtitle: 'Every analysis is saved, encrypted, and accessible anywhere. Generate professional reports with QR verification instantly.',
    accent: '#BF7FFF',
    label: '04 / 04',
  },
];

const ILLUSTRATIONS = [ScanIllustration, DiagnosisIllustration, ConsultIllustration, CloudIllustration];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [displayed, setDisplayed] = useState(0);

  const slide = SLIDES[displayed];
  const Illustration = ILLUSTRATIONS[displayed];

  function transition(next: number, direction: 'forward' | 'back') {
    if (phase !== 'in') return;
    setDir(direction);
    setPhase('out');
    setTimeout(() => {
      setDisplayed(next);
      setCurrent(next);
      setPhase('in');
    }, 320);
  }

  function goNext() {
    if (current < SLIDES.length - 1) transition(current + 1, 'forward');
    else onComplete();
  }

  const translateOut = dir === 'forward' ? '-40px' : '40px';
  const translateIn  = phase === 'in' ? '0' : translateOut;
  const opacity      = phase === 'in' ? 1 : 0;

  return (
    <div className="fixed inset-0 z-[9998] flex flex-col overflow-hidden"
      style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 25%, #060e1c 0%, #0D0F12 55%, #040507 100%)' }}>

      {/* Ambient glow (color-matched to current slide) */}
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
        <div style={{
          position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)',
          width: 600, height: 600, borderRadius: '50%',
          background: `radial-gradient(circle, ${slide.accent}14 0%, transparent 65%)`,
          transition: 'background 0.6s ease',
        }} />
      </div>

      {/* Skip */}
      <div className="relative z-10 flex justify-between items-center px-5 pt-5">
        <span className="text-[10px] font-montserrat tracking-[0.2em] uppercase"
          style={{ color: `${slide.accent}70` }}>{slide.label}</span>
        <Button variant="ghost" size="sm" onClick={onComplete}
          className="text-muted-foreground gap-1 font-montserrat text-xs tracking-wide h-8">
          <X className="h-3 w-3" />Skip
        </Button>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 pb-4">
        {/* Illustration with parallax fade */}
        <div
          style={{
            opacity, transform: `translateY(${phase === 'in' ? '0' : '16px'})`,
            transition: 'opacity 0.32s ease, transform 0.32s ease',
            marginBottom: 40,
            filter: `drop-shadow(0 0 32px ${slide.accent}50)`,
          }}
        >
          <Illustration accent={slide.accent} />
        </div>

        {/* Text */}
        <div
          className="text-center max-w-sm space-y-3"
          style={{
            opacity, transform: `translateX(${translateIn})`,
            transition: 'opacity 0.32s ease, transform 0.32s ease',
          }}
        >
          <h2 className="font-montserrat font-bold text-balance" style={{
            fontSize: 'clamp(1.4rem,5vw,1.9rem)',
            background: `linear-gradient(135deg, rgba(255,255,255,0.95) 0%, ${slide.accent} 100%)`,
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          }}>
            {slide.title}
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            {slide.subtitle}
          </p>
        </div>
      </div>

      {/* Bottom */}
      <div className="relative z-10 flex flex-col items-center gap-5 px-8 pb-12">
        {/* Progress dots */}
        <div className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button key={s.id} onClick={() => i !== current && transition(i, i > current ? 'forward' : 'back')}
              className="rounded-full transition-all duration-400"
              style={{
                width: i === current ? 24 : 6,
                height: 6,
                background: i === current ? slide.accent : 'rgba(255,255,255,0.12)',
                boxShadow: i === current ? `0 0 8px ${slide.accent}80` : 'none',
              }}
            />
          ))}
        </div>

        {/* CTA button */}
        {current < SLIDES.length - 1 ? (
          <Button onClick={goNext}
            className="w-full max-w-xs font-montserrat font-medium gap-2 h-11 text-sm"
            style={{
              background: `linear-gradient(135deg, ${slide.accent}e0, ${slide.accent}b0)`,
              color: '#0D0F12', border: 'none',
              boxShadow: `0 0 20px ${slide.accent}40`,
            }}>
            Continue <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={onComplete}
            className="w-full max-w-xs font-montserrat font-semibold gap-2 h-11 text-sm"
            style={{
              background: `linear-gradient(135deg, #00D9FF, ${slide.accent})`,
              color: '#0D0F12', border: 'none',
              boxShadow: '0 0 28px rgba(0,217,255,0.3)',
            }}>
            Get Started
          </Button>
        )}
      </div>

      <style>{`
        @keyframes ob-float {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-8px); }
        }
        @keyframes ob-pulse {
          0%, 100% { opacity: 0.5; }
          50%       { opacity: 1; }
        }
        @keyframes ob-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes ob-scan {
          0%   { transform: translateY(0); }
          50%  { transform: translateY(80px); }
          100% { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

/* ── Illustration 1: AI Scan Detection ── */
function ScanIllustration({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 220 220" width="240" height="240">
      {/* Outer glow ring */}
      <circle cx="110" cy="110" r="100" fill="none" stroke={`${accent}15`} strokeWidth="1" />
      <circle cx="110" cy="110" r="86" fill="none" stroke={`${accent}20`} strokeWidth="1" style={{ animation: 'ob-spin 12s linear infinite' }} />
      {/* Scan frame */}
      <rect x="40" y="40" width="140" height="140" rx="10"
        fill={`${accent}05`} stroke={`${accent}35`} strokeWidth="1.5" />
      <rect x="50" y="50" width="120" height="120" rx="7"
        fill={`${accent}04`} />
      {/* Corner brackets */}
      {[[40,40],[180,40],[40,180],[180,180]].map(([x,y], i) => (
        <g key={i}>
          <line x1={x} y1={y} x2={x+(x<110?14:-14)} y2={y} stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <line x1={x} y1={y} x2={x} y2={y+(y<110?14:-14)} stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      {/* Animated scan line */}
      <rect x="50" y="92" width="120" height="2" rx="1"
        fill={accent} opacity="0.7"
        style={{ animation: 'ob-scan 2.2s ease-in-out infinite', transformOrigin: '110px 50px' }}>
      </rect>
      {/* Medical cross */}
      <rect x="100" y="74" width="20" height="56" rx="4" fill="none" stroke={`${accent}50`} strokeWidth="1.5" />
      <rect x="80" y="94" width="60" height="20" rx="4" fill="none" stroke={`${accent}50`} strokeWidth="1.5" />
      {/* Neural dots */}
      {[[80,80],[140,80],[80,140],[140,140],[110,65],[110,155]].map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="2.5" fill={accent} opacity="0.7"
          style={{ animation: `ob-pulse ${1.5 + i * 0.3}s ${i * 0.2}s ease-in-out infinite` }} />
      ))}
      {/* Detection box hint */}
      <rect x="88" y="82" width="44" height="44" rx="3" fill="none" stroke={`${accent}60`} strokeWidth="1"
        strokeDasharray="4 3" style={{ animation: 'ob-pulse 2s ease-in-out infinite' }} />
      <text x="110" y="202" textAnchor="middle" fill={`${accent}70`} fontSize="9" fontFamily="Montserrat, sans-serif">
        SCAN · DETECT · ANALYZE
      </text>
    </svg>
  );
}

/* ── Illustration 2: Real-time Diagnosis ── */
function DiagnosisIllustration({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 220 220" width="240" height="240">
      {/* Brain */}
      <path d="M110 42 C88 42 70 58 70 78 C70 90 76 100 86 106 C84 112 85 120 90 122 C92 130 98 134 104 132 C106 135 114 135 116 132 C122 134 128 130 130 122 C135 120 136 112 134 106 C144 100 150 90 150 78 C150 58 132 42 110 42 Z"
        fill="none" stroke={`${accent}60`} strokeWidth="1.5"
        style={{ animation: 'ob-pulse 3s ease-in-out infinite' }} />
      <path d="M82 78 C90 74 104 78 108 76" fill="none" stroke={`${accent}35`} strokeWidth="1" />
      <path d="M112 76 C116 78 130 74 138 78" fill="none" stroke={`${accent}35`} strokeWidth="1" />
      <path d="M86 92 C92 88 100 92 106 90" fill="none" stroke={`${accent}28`} strokeWidth="1" />
      {/* Neural nodes */}
      {[[82,78],[110,62],[138,78],[90,106],[130,106],[110,120]].map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill={accent} opacity="0.75"
          style={{ animation: `ob-pulse ${1.8 + i * 0.25}s ${i * 0.15}s ease-in-out infinite` }} />
      ))}
      {[[82,78,110,62],[110,62,138,78],[82,78,90,106],[138,78,130,106],[90,106,110,120],[130,106,110,120]].map(([x1,y1,x2,y2],i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`${accent}25`} strokeWidth="1.2" />
      ))}
      {/* Confidence ring */}
      <circle cx="168" cy="60" r="24" fill="none" stroke={`${accent}18`} strokeWidth="3" />
      <circle cx="168" cy="60" r="24" fill="none" stroke={accent} strokeWidth="3"
        strokeDasharray="104 47" strokeDashoffset="28" strokeLinecap="round" opacity="0.8" />
      <text x="168" y="57" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700">94%</text>
      <text x="168" y="68" textAnchor="middle" fill={`${accent}60`} fontSize="7">CONF</text>
      {/* Prediction bars */}
      {[['Pneumonia', 0.82], ['Nodule', 0.56], ['Normal', 0.91]].map(([label, pct], i) => (
        <g key={i} transform={`translate(30, ${148 + i * 18})`}>
          <text x="0" y="0" fill="rgba(255,255,255,0.45)" fontSize="8">{label}</text>
          <rect x="56" y="-10" width="100" height="7" rx="3.5" fill="rgba(255,255,255,0.06)" />
          <rect x="56" y="-10" width={100 * (pct as number)} height="7" rx="3.5" fill={`${accent}90`} />
          <text x="160" y="-3" fill={`${accent}80`} fontSize="7">{Math.round((pct as number) * 100)}%</text>
        </g>
      ))}
    </svg>
  );
}

/* ── Illustration 3: Smart Consultation ── */
function ConsultIllustration({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 220 220" width="240" height="240">
      {/* Video window */}
      <rect x="20" y="28" width="180" height="110" rx="12"
        fill={`${accent}06`} stroke={`${accent}35`} strokeWidth="1.5" />
      {/* Live dot */}
      <circle cx="36" cy="42" r="4" fill={accent} style={{ animation: 'ob-pulse 1.2s ease-in-out infinite' }} />
      <text x="46" y="46" fill={`${accent}80`} fontSize="8" fontWeight="600">LIVE</text>
      {/* Doctor avatar */}
      <circle cx="80" cy="75" r="20" fill={`${accent}12`} stroke={`${accent}40`} strokeWidth="1.5" />
      <circle cx="80" cy="70" r="9" fill={`${accent}20`} stroke={`${accent}45`} strokeWidth="1" />
      <path d="M60 103 Q80 88 100 103" fill={`${accent}10`} stroke={`${accent}30`} strokeWidth="1" />
      {/* Patient avatar */}
      <circle cx="148" cy="75" r="20" fill={`${accent}08`} stroke={`${accent}22`} strokeWidth="1.5" />
      <circle cx="148" cy="70" r="9" fill={`${accent}12`} stroke={`${accent}25`} strokeWidth="1" />
      <path d="M128 103 Q148 88 168 103" fill={`${accent}06`} stroke={`${accent}18`} strokeWidth="1" />
      {/* Control bar */}
      <rect x="20" y="146" width="180" height="30" rx="0"
        fill={`${accent}08`} />
      {[48,80,110,140,172].map((x,i) => (
        <circle key={i} cx={x} cy="161" r="9"
          fill={i === 2 ? `${accent}30` : `${accent}10`}
          stroke={i === 2 ? accent : `${accent}30`} strokeWidth="1" />
      ))}
      {/* Chat bubbles */}
      <rect x="30" y="186" width="70" height="14" rx="7"
        fill={`${accent}20`} stroke={`${accent}40`} strokeWidth="1" />
      <text x="65" y="196" textAnchor="middle" fill={`${accent}80`} fontSize="7">Good morning…</text>
      <rect x="120" y="186" width="70" height="14" rx="7"
        fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <text x="155" y="196" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="7">AI suggestion</text>
    </svg>
  );
}

/* ── Illustration 4: Secure Cloud Reports ── */
function CloudIllustration({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 220 220" width="240" height="240">
      {/* Cloud shape */}
      <path d="M152 98 C152 82 139 69 123 69 C120 69 117 70 114 71 C110 59 100 51 87 51 C70 51 57 64 57 81 C57 82 57 83 57 84 C48 87 42 96 42 106 C42 119 53 130 66 130 L152 130 C165 130 176 119 176 106 C176 104 152 98 152 98 Z"
        fill={`${accent}08`} stroke={`${accent}45`} strokeWidth="1.5"
        style={{ animation: 'ob-float 4s ease-in-out infinite' }} />
      {/* Upload arrow */}
      <line x1="109" y1="155" x2="109" y2="115" stroke={`${accent}70`} strokeWidth="2" strokeLinecap="round" />
      <polyline points="97,126 109,115 121,126" fill="none" stroke={`${accent}70`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Shield */}
      <path d="M109 62 L126 68 L126 81 C126 90 118 96 109 99 C100 96 92 90 92 81 L92 68 Z"
        fill={`${accent}10`} stroke={`${accent}55`} strokeWidth="1.5" />
      <circle cx="109" cy="80" r="5" fill={accent} opacity="0.7" />
      <line x1="109" y1="80" x2="109" y2="89" stroke={accent} strokeWidth="1.5" />
      {/* Report lines */}
      {[162, 174, 186, 198].map((y, i) => (
        <rect key={i} x={32 + i * 4} y={y} width={156 - i * 8} height="4" rx="2"
          fill={`${accent}${i === 0 ? '30' : '15'}`} />
      ))}
      {/* QR hint */}
      <rect x="160" y="155" width="30" height="30" rx="3"
        fill="none" stroke={`${accent}35`} strokeWidth="1" />
      {[0,1,2].map(r => [0,1,2].map(c => (
        <rect key={`${r}-${c}`}
          x={162 + c * 9} y={157 + r * 9} width="7" height="7" rx="1"
          fill={(r + c) % 2 === 0 ? `${accent}50` : 'transparent'} />
      )))}
      {/* Encryption badge */}
      <rect x="54" y="155" width="68" height="16" rx="8"
        fill={`${accent}10`} stroke={`${accent}30`} strokeWidth="1" />
      <text x="88" y="166" textAnchor="middle" fill={`${accent}80`} fontSize="7.5" fontWeight="600">
        AES-256 Encrypted
      </text>
    </svg>
  );
}


