import { Minus, Square, X } from 'lucide-react';

/**
 * Kartu/Panel bergaya jendela OS klasik (Retro Forest OS)
 * dengan title bar #D8C28A dan 3 kontrol jendela (-, □, ×).
 */
export function RetroWindow({
  title,
  icon: Icon,
  children,
  className = '',
  bodyClassName = 'p-3.5',
  headerRight = null,
  onClose = null,
  stacked = false,
  showControls = true,
  uppercaseTitle = true,
}) {
  return (
    <section
      className={`bg-[#173B32] retro-border rounded-[2px] ${
        stacked ? 'retro-stacked' : 'retro-shadow'
      } ${className}`}
    >
      {/* Title bar klasik */}
      <header className="flex items-center justify-between gap-2 bg-[#D8C28A] text-[#0F2A24] px-2.5 py-1.5 border-b-[1.5px] border-[#8FA39B]">
        <div className="flex items-center gap-1.5 min-w-0">
          {Icon && <Icon className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" />}
          <h2
            className={`text-[11px] font-bold tracking-wider truncate ${
              uppercaseTitle ? 'uppercase' : ''
            }`}
          >
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {headerRight}
          {showControls && (
            <div className="flex items-center gap-1" aria-hidden={!onClose}>
              <span className="w-4 h-4 flex items-center justify-center border border-[#0F2A24]/60 bg-[#E4D09E] text-[#0F2A24]">
                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
              </span>
              <span className="w-4 h-4 flex items-center justify-center border border-[#0F2A24]/60 bg-[#E4D09E] text-[#0F2A24]">
                <Square className="w-2 h-2 stroke-[2.5]" />
              </span>
              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup jendela"
                  className="w-4 h-4 flex items-center justify-center border border-[#0F2A24] bg-[#F28B82] text-[#0F2A24] hover:brightness-105 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
              ) : (
                <span className="w-4 h-4 flex items-center justify-center border border-[#0F2A24]/60 bg-[#E4D09E] text-[#0F2A24]">
                  <X className="w-2.5 h-2.5 stroke-[2.5]" />
                </span>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Isi jendela */}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
