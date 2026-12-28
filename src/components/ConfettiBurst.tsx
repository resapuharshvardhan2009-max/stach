import { useEffect, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { CONFETTI_PALETTE } from '../utils/constants';

interface ConfettiBurstProps {
  active: boolean;
  onComplete: () => void;
}

interface Piece {
  id: number;
  color: string;
  tx: number;
  ty: number;
  rot: number;
  delay: number;
  dur: number;
  width: number;
  height: number;
  round: boolean;
}

export function ConfettiBurst({ active, onComplete }: ConfettiBurstProps) {
  const pieces = useMemo<Piece[]>(() => {
    if (!active) return [];
    const list: Piece[] = [];
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42 + (i % 3) * 0.08;
      const spread = 110 + ((i * 37) % 190);
      const tx = Math.cos(angle) * spread;
      const ty = Math.sin(angle) * spread - 120;
      list.push({
        id: i,
        color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
        tx,
        ty,
        rot: (i % 2 === 0 ? 1 : -1) * (240 + ((i * 53) % 420)),
        delay: (i % 6) * 28,
        dur: 900 + ((i * 71) % 450),
        width: i % 3 === 0 ? 10 : 8,
        height: i % 3 === 0 ? 10 : 14,
        round: i % 4 === 0,
      });
    }
    return list;
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(onComplete, 1650);
    return () => window.clearTimeout(timer);
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center overflow-hidden"
    >
      <div className="relative h-0 w-0">
        {pieces.map((p) => {
          const style = {
            backgroundColor: p.color,
            width: `${p.width}px`,
            height: `${p.height}px`,
            borderRadius: p.round ? '9999px' : '4px',
            '--tx': `${p.tx.toFixed(0)}px`,
            '--ty': `${p.ty.toFixed(0)}px`,
            '--rot': `${p.rot.toFixed(0)}deg`,
            '--delay': `${p.delay}ms`,
            '--dur': `${p.dur}ms`,
          } as CSSProperties;
          return (
            <span
              key={p.id}
              className="confetti-piece absolute left-0 top-0"
              style={style}
            />
          );
        })}
      </div>

      <div className="animate-note-pop fixed bottom-24 md:bottom-10 left-1/2 -translate-x-1/2 rounded-full bg-[#1c1824] dark:bg-white px-5 py-2.5 text-sm font-semibold text-white dark:text-[#1c1824] shadow-xl">
        First stash saved! 🎉
      </div>
    </div>
  );
}
