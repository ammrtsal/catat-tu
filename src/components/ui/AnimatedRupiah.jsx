import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { formatRupiah } from '../../lib/format';

/**
 * Menampilkan nominal Rupiah dengan animasi counter (angka berjalan) via GSAP.
 * Saat Mode Privasi aktif (masked = true), langsung menampilkan "Rp ••••••".
 */
export function AnimatedRupiah({
  value = 0,
  masked = false,
  showSign = false,
  className = '',
}) {
  const spanRef = useRef(null);
  const currentValueRef = useRef(Number(value) || 0);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const target = Number(value) || 0;

    if (masked) {
      currentValueRef.current = target;
      el.textContent = formatRupiah(target, { showSign, masked: true });
      return;
    }

    // Pada render pertama, animasikan dari 0 jika nilai > 0, atau set langsung
    const startFrom = hasMountedRef.current ? currentValueRef.current : 0;
    hasMountedRef.current = true;

    if (startFrom === target) {
      el.textContent = formatRupiah(target, { showSign, masked: false });
      return;
    }

    const proxy = { val: startFrom };
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        val: target,
        duration: 0.65,
        ease: 'power2.out',
        onUpdate: () => {
          currentValueRef.current = proxy.val;
          if (spanRef.current) {
            spanRef.current.textContent = formatRupiah(Math.round(proxy.val), {
              showSign,
              masked: false,
            });
          }
        },
        onComplete: () => {
          currentValueRef.current = target;
          if (spanRef.current) {
            spanRef.current.textContent = formatRupiah(target, {
              showSign,
              masked: false,
            });
          }
        },
      });
    }, spanRef);

    return () => ctx.revert();
  }, [value, masked, showSign]);

  return (
    <span ref={spanRef} className={className}>
      {formatRupiah(value, { showSign, masked })}
    </span>
  );
}
