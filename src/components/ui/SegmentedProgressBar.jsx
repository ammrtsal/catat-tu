import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Progress bar bersegmen bergaya jendela downloading klasik,
 * dianimasikan secara bertahap menggunakan GSAP.
 */
export function SegmentedProgressBar({
  percentage = 0,
  segments = 16,
  label = 'Rasio Pengeluaran',
  sublabel = '',
  className = '',
}) {
  const containerRef = useRef(null);
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const activeCount = Math.round((clamped / 100) * segments);
  const isDanger = clamped >= 85;
  const fillColor = isDanger ? 'bg-[#F28B82]' : 'bg-[#D8C28A]';

  useEffect(() => {
    const container = containerRef.current;
    if (!container || activeCount <= 0) return;

    const activeSegments = container.querySelectorAll('[data-active="true"]');
    if (!activeSegments.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        activeSegments,
        { opacity: 0.2, scaleY: 0.45 },
        {
          opacity: 1,
          scaleY: 1,
          duration: 0.2,
          stagger: 0.025,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [activeCount, clamped]);

  return (
    <div className={className}>
      <div className="flex items-center justify-between text-[11px] mb-1.5">
        <span className="text-[#8FA39B] uppercase tracking-wider">{label}</span>
        <span
          className={`font-bold ${
            isDanger ? 'text-[#F28B82]' : 'text-[#D8C28A]'
          }`}
        >
          {clamped}%
        </span>
      </div>

      <div
        ref={containerRef}
        className="grid gap-1 p-1.5 bg-[#0F2A24] border-[1.5px] border-[#8FA39B] rounded-[2px]"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: segments }).map((_, index) => {
          const filled = index < activeCount;
          return (
            <div
              key={index}
              data-segment={index}
              data-active={filled ? 'true' : 'false'}
              className={`h-3.5 rounded-[1px] origin-bottom transition-colors ${
                filled
                  ? `${fillColor} border border-[#081814]`
                  : 'bg-[#173B32] border border-[#8FA39B]/25'
              }`}
            />
          );
        })}
      </div>

      {sublabel && (
        <p className="mt-1.5 text-[10px] text-[#8FA39B]">{sublabel}</p>
      )}
    </div>
  );
}
