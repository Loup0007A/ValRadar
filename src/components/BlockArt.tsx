/** Un bloc flottant au centre d'un radar isométrique, clin d'œil au OneBlock. Purement décoratif. */
export function BlockArt({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 480 360" aria-hidden>
      <g fill="none" stroke="var(--line)" strokeWidth="1.5">
        <path d="M240 75 450 190 240 305 30 190z" />
        <path d="M240 113 380 190 240 267 100 190z" />
        <path d="M240 151 310 190 240 229 170 190z" />
        <path d="M135 132.500 345 247.500M345 132.500 135 247.500" />
      </g>
      <path d="M240 190 345 132.500 450 190z" fill="var(--good)" opacity="0.12" />

      <path d="M240 172 282 195 240 218 198 195z" fill="#000" opacity="0.45" />
      <path d="M240 40 306 76 240 112 174 76z" fill="#5fcf8e" />
      <path d="M174 76 240 112V188L174 152z" fill="#a8733a" />
      <path d="M306 76 240 112V188L306 152z" fill="#7c5127" />
      <path d="M174 76 240 112V130L223 121V130L207 121V108L190 99V107L174 98z" fill="#43a870" />
      <path d="M306 76 240 112V130L257 121V126L273 117V108L290 99V103L306 94z" fill="#338558" />

      <g fill="var(--gold)">
        <path d="M352 160 366 168 352 176 338 168z" />
        <path d="M128 200 142 208 128 216 114 208z" />
        <path d="M262 262 276 270 262 278 248 270z" />
      </g>
    </svg>
  );
}
