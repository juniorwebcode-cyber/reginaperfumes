import { useState } from 'react';
import { motion } from 'motion/react';
import type { BottleSize } from '../../types/index.ts';

interface BottleShowcaseProps {
  bottleUrl: string;
  logoUrl: string;
  size: BottleSize;
  productName: string;
  compact?: boolean;
}

export function BottleShowcase({
  bottleUrl,
  logoUrl,
  size,
  productName,
  compact = false,
}: BottleShowcaseProps) {
  const [bottleError, setBottleError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const scaleClass =
    size === '30ml'
      ? 'scale-[0.86]'
      : size === '50ml'
        ? 'scale-[0.98]'
        : 'scale-[1.12]';

  const containerHeight = compact ? 'h-64' : 'h-[360px] md:h-[440px]';

  return (
    <div
      className={`relative ${containerHeight} w-full flex items-center justify-center overflow-hidden select-none`}
    >
      {/* Warm sunlit alabaster studio glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            size === '100ml'
              ? 'radial-gradient(circle at 50% 50%, rgba(197,160,89,0.22) 0%, rgba(255,255,255,0.45) 45%, transparent 72%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.75) 0%, rgba(218,205,182,0.18) 52%, transparent 72%)',
        }}
      />

      {/* Soft natural studio floor shadow */}
      <div className="pointer-events-none absolute bottom-5 w-32 h-3 rounded-full bg-[#3D352B]/20 blur-md" />

      <motion.div
        key={`${size}-${bottleUrl}`}
        initial={{ opacity: 0.75, y: 5, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`relative flex items-center justify-center transition-transform duration-500 ease-out group-hover:-translate-y-1.5 ${scaleClass}`}
      >
        {!bottleError && bottleUrl ? (
          <img
            src={bottleUrl}
            alt={`${productName} - Frasco ${size}`}
            referrerPolicy="no-referrer"
            onError={() => setBottleError(true)}
            className={`${compact ? 'h-48' : 'h-72 md:h-84'} w-auto object-contain mix-blend-multiply drop-shadow-[0_14px_24px_rgba(24,21,18,0.14)] transition-transform duration-500`}
          />
        ) : (
          <svg
            viewBox="0 0 140 220"
            className={`${compact ? 'h-48' : 'h-72'} w-auto drop-shadow-[0_14px_24px_rgba(24,21,18,0.16)]`}
            aria-label={`${productName} ${size}`}
          >
            <defs>
              <linearGradient id="goldCapLight" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E6CF96" />
                <stop offset="50%" stopColor="#B89347" />
                <stop offset="100%" stopColor="#8B6B2E" />
              </linearGradient>
              <linearGradient id="glassBodyLight" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                <stop offset="50%" stopColor="rgba(218,195,145,0.28)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.55)" />
              </linearGradient>
            </defs>
            <rect x="48" y="18" width="44" height="32" rx="6" fill="url(#goldCapLight)" />
            <rect x="55" y="50" width="30" height="12" fill="#B89347" opacity="0.85" />
            <rect
              x="22"
              y="62"
              width="96"
              height="136"
              rx="14"
              fill="url(#glassBodyLight)"
              stroke="rgba(184,147,71,0.55)"
              strokeWidth="1.5"
            />
          </svg>
        )}

        {/* Transparent PNG Logo adhered directly onto the crystal bottle with zero opaque background */}
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 flex flex-col items-center justify-center bg-transparent ${
            compact ? 'top-[53%] w-16' : 'top-[53%] w-24 md:w-28'
          }`}
        >
          {!logoError && logoUrl ? (
            <img
              src={logoUrl}
              alt="Regina Profumi"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className={`${compact ? 'max-h-9' : 'max-h-14'} w-auto object-contain bg-transparent drop-shadow-[0_1px_2px_rgba(255,255,255,0.65)]`}
            />
          ) : (
            <span className="font-serif text-[10px] tracking-widest uppercase text-[#181512]">
              Regina
            </span>
          )}
          <span
            className={`${compact ? 'text-[8px]' : 'text-[10px]'} font-mono tabular-nums tracking-[0.2em] uppercase text-[#4A4137] mt-0.5`}
          >
            {size}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
