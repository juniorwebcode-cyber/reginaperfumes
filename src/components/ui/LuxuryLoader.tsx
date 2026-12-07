import { motion } from 'motion/react';
import { OFFICIAL_LOGO_URL } from '../../data/initialData.ts';

export function LuxuryLoader({ label = 'Preparando a Coleção...' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 py-20 bg-[#FAF8F4]">
      <div className="relative flex flex-col items-center">
        <div className="relative h-24 w-24 flex items-center justify-center mb-5">
          <motion.div
            animate={{
              y: [0, 26, 34],
              opacity: [0, 1, 0],
              scale: [0.6, 1, 0.4],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-3 h-4 bg-gradient-to-b from-[#E5C158] via-[#B89347] to-[#9E7830] shadow-[0_4px_14px_rgba(158,120,48,0.35)]"
            style={{ borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%' }}
          />
          <motion.div
            animate={{
              scale: [0.4, 1.5],
              opacity: [0.6, 0],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              delay: 0.9,
              ease: 'easeOut',
            }}
            className="absolute bottom-2 w-12 h-3 rounded-full border border-[#9E7830]/50"
          />
        </div>
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Regina Perfumes"
          referrerPolicy="no-referrer"
          className="h-14 w-auto object-contain bg-transparent mb-4"
        />
        <p className="text-xs tracking-[0.22em] uppercase text-[#6E655B]">
          {label}
        </p>
      </div>
    </div>
  );
}
