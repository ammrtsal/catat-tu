import { motion } from 'motion/react';
import { History, Home, Smartphone, Wallet } from 'lucide-react';

export const NAV_TABS = [
  { id: 'home', path: '/', label: 'Beranda', icon: Home },
  { id: 'saku', path: '/saku', label: 'Saku', icon: Wallet },
  { id: 'mobile', path: '/mobile', label: 'Mobile', icon: Smartphone },
  { id: 'riwayat', path: '/riwayat', label: 'Riwayat', icon: History },
];

/**
 * Bottom Navigation bergaya taskbar Retro Forest OS (4 tab utama).
 */
export function BottomNav({ activeTab, onChangeTab }) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="sticky bottom-0 z-30 bg-[#112E27] border-t-[1.5px] border-[#8FA39B] px-2 py-2"
    >
      <div className="grid grid-cols-4 gap-1.5">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.08 }}
              onClick={() => onChangeTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-[2px] border-[1.5px] transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#D8C28A] text-[#0F2A24] border-[#081814] retro-shadow-sm font-bold'
                  : 'bg-[#173B32] text-[#8FA39B] border-[#8FA39B]/50 hover:text-[#F2EEE3] hover:border-[#8FA39B]'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2.2]" />
              <span className="text-[10px] uppercase tracking-wider leading-none">
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
