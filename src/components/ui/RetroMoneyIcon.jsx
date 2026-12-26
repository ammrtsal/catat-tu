/**
 * Ikon uang kertas bergaya pixel-art retro (Retro Forest OS).
 */
export function RetroMoneyIcon({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Bayangan retro uang */}
      <rect x="2" y="4" width="13" height="10" fill="#081814" />
      {/* Lembar uang luar */}
      <rect x="1" y="3" width="14" height="10" fill="#6EE7B7" />
      {/* Bingkai dalam */}
      <rect x="2" y="4" width="12" height="8" fill="#0F2A24" />
      <rect x="3" y="5" width="10" height="6" fill="#173B32" />
      {/* Aksen sudut uang */}
      <rect x="3" y="5" width="1" height="1" fill="#D8C28A" />
      <rect x="12" y="5" width="1" height="1" fill="#D8C28A" />
      <rect x="3" y="10" width="1" height="1" fill="#D8C28A" />
      <rect x="12" y="10" width="1" height="1" fill="#D8C28A" />
      {/* Emblem koin emas & oranye di tengah */}
      <rect x="6" y="6" width="4" height="4" fill="#D8C28A" />
      <rect x="7" y="7" width="2" height="2" fill="#FF9500" />
    </svg>
  );
}
