import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { BarChart3, CalendarDays, Flame } from 'lucide-react';
import { RetroWindow } from '../ui/RetroWindow';
import { computeWeekdayExpenseAnalysis } from '../../lib/finance';
import { formatRupiah } from '../../lib/format';

/**
 * Grafik batang retro 7 hari (Senin-Minggu) untuk menganalisis hari paling sering
 * dan paling besar pengeluaran pada filter Riwayat yang aktif.
 */
export function WeekdayExpenseCard({
  transactions = [],
  categoriesById = {},
  periodFilter = 'month',
  privacyMode = false,
}) {
  const [metricMode, setMetricMode] = useState('count'); // 'count' | 'amount'
  const [selectedDayIndex, setSelectedDayIndex] = useState(null);
  const barsContainerRef = useRef(null);

  const analysis = useMemo(
    () => computeWeekdayExpenseAnalysis(transactions, categoriesById),
    [transactions, categoriesById]
  );

  const peakDay =
    metricMode === 'count' ? analysis.mostFrequentDay : analysis.highestSpendDay;

  const activeDay = useMemo(() => {
    if (selectedDayIndex !== null) {
      return analysis.days[selectedDayIndex] || null;
    }
    return peakDay;
  }, [selectedDayIndex, analysis.days, peakDay]);

  // Reset pilihan hari ketika mode atau daftar berubah sehingga default menyorot hari puncak
  useEffect(() => {
    setSelectedDayIndex(null);
  }, [metricMode, transactions.length, periodFilter]);

  // Animasi batang grafik via GSAP
  useEffect(() => {
    const container = barsContainerRef.current;
    if (!container || analysis.totalExpenseCount === 0) return;

    const bars = container.querySelectorAll('[data-weekday-bar="true"]');
    if (!bars.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleY: 0, opacity: 0.35 },
        {
          scaleY: 1,
          opacity: 1,
          duration: 0.32,
          stagger: 0.035,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }, barsContainerRef);

    return () => ctx.revert();
  }, [metricMode, analysis]);

  const maxValue = metricMode === 'count' ? analysis.maxCount : analysis.maxAmount;

  return (
    <RetroWindow
      title="Analisis Hari"
      icon={BarChart3}
      headerRight={
        analysis.totalExpenseCount > 0 && (
          <span className="text-[10px] font-bold text-[#0F2A24] mr-1">
            {analysis.totalExpenseCount}× Keluar
          </span>
        )
      }
    >
      {analysis.totalExpenseCount === 0 ? (
        <div className="py-3 text-center space-y-1.5">
          <p className="text-xs text-[#8FA39B]">
            Belum ada transaksi pengeluaran pada filter ini untuk dianalisis.
          </p>
          {periodFilter === 'today' && (
            <p className="text-[10px] text-[#D8C28A]">
              Tip: Pilih periode <strong>Minggu Ini</strong>, <strong>Bulan Ini</strong>, atau{' '}
              <strong>Semua</strong> untuk melihat pola hari.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Ringkasan Insight Otomatis */}
          <div className="p-2.5 bg-[#0F2A24] border border-[#8FA39B]/70 rounded-[2px] flex items-start gap-2">
            <Flame className="w-4 h-4 text-[#F28B82] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-[#F2EEE3]">
              Paling sering keluar uang hari{' '}
              <strong className="text-[#D8C28A]">
                {analysis.mostFrequentDay?.fullLabel} ({analysis.mostFrequentDay?.count}×)
              </strong>
              {analysis.highestSpendDay && (
                <>
                  , dan nominal terbesar hari{' '}
                  <strong className="text-[#F28B82]">
                    {analysis.highestSpendDay.fullLabel} (
                    {formatRupiah(analysis.highestSpendDay.totalAmount, {
                      masked: privacyMode,
                    })}
                    )
                  </strong>
                  .
                </>
              )}
            </p>
          </div>

          {/* Toggle Mode Frekuensi vs Nominal */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0F2A24] border border-[#8FA39B]/60 rounded-[2px]">
            <button
              type="button"
              onClick={() => setMetricMode('count')}
              className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                metricMode === 'count'
                  ? 'bg-[#D8C28A] text-[#0F2A24]'
                  : 'text-[#8FA39B] hover:text-[#F2EEE3]'
              }`}
            >
              Frekuensi (×)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('amount')}
              className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                metricMode === 'amount'
                  ? 'bg-[#D8C28A] text-[#0F2A24]'
                  : 'text-[#8FA39B] hover:text-[#F2EEE3]'
              }`}
            >
              Nominal (Rp)
            </button>
          </div>

          {/* Grafik Batang Retro 7 Hari (Sen-Min) */}
          <div
            ref={barsContainerRef}
            className="grid grid-cols-7 gap-1.5 pt-2 px-1.5 pb-2 bg-[#0F2A24] border border-[#8FA39B]/60 rounded-[2px]"
          >
            {analysis.days.map((day) => {
              const rawVal = metricMode === 'count' ? day.count : day.totalAmount;
              const heightPct =
                maxValue > 0 && rawVal > 0
                  ? Math.max(14, Math.round((rawVal / maxValue) * 100))
                  : 0;
              const isPeak = peakDay?.index === day.index && rawVal > 0;
              const isSelected = activeDay?.index === day.index;

              return (
                <button
                  key={day.index}
                  type="button"
                  onClick={() => setSelectedDayIndex(day.index)}
                  className={`flex flex-col items-center gap-1 p-1 rounded-[2px] transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#173B32] ring-1 ring-[#D8C28A]' : 'hover:bg-[#173B32]/60'
                  }`}
                >
                  <span className="text-[9px] font-bold text-[#8FA39B] h-3 leading-none">
                    {metricMode === 'count'
                      ? day.count > 0
                        ? `${day.count}×`
                        : '-'
                      : day.totalAmount > 0
                        ? privacyMode
                          ? '••'
                          : `${Math.round(day.totalAmount / 1000)}k`
                        : '-'}
                  </span>

                  <div className="w-full h-20 flex items-end justify-center px-1">
                    {heightPct > 0 ? (
                      <div
                        data-weekday-bar="true"
                        style={{ height: `${heightPct}%` }}
                        className={`w-full origin-bottom border rounded-[1px] ${
                          isPeak
                            ? 'bg-[#F28B82] border-[#081814]'
                            : 'bg-[#D8C28A] border-[#081814]'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-[3px] bg-[#173B32] border border-[#8FA39B]/25 rounded-[1px]" />
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-bold ${
                      isPeak
                        ? 'text-[#F28B82]'
                        : isSelected
                          ? 'text-[#D8C28A]'
                          : 'text-[#8FA39B]'
                    }`}
                  >
                    {day.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detail Hari Terpilih */}
          {activeDay && (
            <div className="flex items-center justify-between px-2.5 py-2 bg-[#0F2A24] border border-[#8FA39B]/50 rounded-[2px] text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#D8C28A] font-bold">
                <CalendarDays className="w-3.5 h-3.5" />
                {activeDay.fullLabel}: {activeDay.count}× keluar
              </span>
              <span className="font-bold text-[#F28B82]">
                {formatRupiah(activeDay.totalAmount, { masked: privacyMode })}
              </span>
            </div>
          )}

          {/* Top 3 Kategori Pengeluaran */}
          {analysis.topCategories.length > 0 && (
            <div className="pt-2 border-t border-[#8FA39B]/30">
              <span className="block text-[10px] uppercase tracking-wider text-[#8FA39B] mb-1.5">
                Top Kategori Pengeluaran
              </span>
              <div className="flex flex-wrap gap-1.5">
                {analysis.topCategories.map((cat) => (
                  <span
                    key={cat.name}
                    className="text-[10px] px-2 py-1 bg-[#0F2A24] border border-[#8FA39B]/60 rounded-[2px] text-[#F2EEE3]"
                  >
                    <strong className="text-[#D8C28A]">{cat.name}</strong> {cat.percentage}% (
                    {cat.count}×)
                  </span>
                ))}
              </div>
            </div>
          )}

          {periodFilter === 'today' && (
            <p className="text-[10px] text-[#8FA39B]">
              Tip: Ubah periode ke <strong>Minggu Ini</strong>, <strong>Bulan Ini</strong>, atau{' '}
              <strong>Semua</strong> untuk membandingkan pola antar hari.
            </p>
          )}
        </div>
      )}
    </RetroWindow>
  );
}
