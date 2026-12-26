const idrFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format angka ke mata uang Rupiah (contoh: Rp 150.000).
 * Mendukung mode privasi dan tanda +/-.
 */
export function formatRupiah(amount, { showSign = false, masked = false } = {}) {
  if (masked) {
    return 'Rp ••••••';
  }

  const numeric = Number(amount) || 0;
  const absValue = Math.abs(Math.round(numeric));
  const formatted = idrFormatter.format(absValue);

  if (showSign && numeric > 0) {
    return `+Rp ${formatted}`;
  }

  if (numeric < 0) {
    return `-Rp ${formatted}`;
  }

  return `Rp ${formatted}`;
}

/**
 * Format tanggal singkat lokal Indonesia (contoh: 26 Des 2026).
 */
export function formatShortDate(dateInput) {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Format jam lokal (contoh: 09:30).
 */
export function formatTime(dateInput) {
  if (!dateInput) return '--:--';
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
