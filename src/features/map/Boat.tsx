/** Petit voilier en pixels, centré sur son point d'ancrage quand il est placé dans un dessin. */
export function Boat({ size }: { size: number }) {
  return (
    <svg
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path fill="#eef3ef" d="M6 1h1v1h1v1h1v2h1v2H6z" />
      <path fill="#d2473d" d="M2 4h1V3h2v4H2z" />
      <path fill="#6d4a24" d="M5 0h1v9H5z" />
      <path fill="#a9793f" d="M0 8h12v1h-1v1h-1v1H2v-1H1V9H0z" />
      <path fill="#6d4a24" d="M2 10h8v1H2z" />
    </svg>
  );
}
