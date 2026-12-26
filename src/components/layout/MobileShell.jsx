/**
 * Kerangka utama mobile-first (maksimal 430px di desktop, penuh 100% di HP).
 */
export function MobileShell({ children }) {
  return (
    <div className="min-h-dvh w-full flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-[#0F2A24] sm:border-x-[1.5px] sm:border-[#8FA39B]/50 flex flex-col relative">
        {children}
      </div>
    </div>
  );
}
