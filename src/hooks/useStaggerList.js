import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Memberikan efek stagger (muncul berurutan) via GSAP pada elemen [data-tx-item]
 * di dalam container ref setiap kali dependensi berubah.
 */
export function useStaggerList(depsKey) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const items = container.querySelectorAll('[data-tx-item]');
    if (!items.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.26,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [depsKey]);

  return containerRef;
}
