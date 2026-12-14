/**
 * Illustrations vectorielles légères (SVG inline, ~1 Ko chacune).
 * Choix d'écoconception : aucune image à télécharger, rendu net à toute taille.
 */
type ArtProps = { className?: string };

const Svg = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 120 100" role="img" aria-label={label} className={className} xmlns="http://www.w3.org/2000/svg">
    {children}
  </svg>
);

const ART: Record<string, (label: string, c?: string) => JSX.Element> = {
  tomate: (l, c) => (
    <Svg label={l} className={c}>
      <circle cx="60" cy="55" r="29" fill="#E5483A" />
      <circle cx="50" cy="47" r="6" fill="#fff" opacity=".25" />
      <path d="M44 32q16 8 32 0-6 12-16 8-10 4-16-8z" fill="#2E7D32" />
    </Svg>
  ),
  carotte: (l, c) => (
    <Svg label={l} className={c}>
      <path d="M26 74 80 40q10-6 12 4L42 82q-14 6-16-8z" fill="#F28C28" />
      <path d="M48 62l8-5M62 54l7-4M38 70l6-4" stroke="#C96A12" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M84 38l12-14M90 44l14-8M80 34l4-16" stroke="#2E7D32" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  ),
  plantain: (l, c) => (
    <Svg label={l} className={c}>
      <path d="M22 56Q50 92 100 36 96 66 62 80 34 88 22 56z" fill="#F2C94C" stroke="#C99A1C" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M98 36l6-8" stroke="#6B5B1E" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  ),
  chou: (l, c) => (
    <Svg label={l} className={c}>
      <circle cx="60" cy="54" r="30" fill="#7CB342" />
      <path d="M60 24Q42 54 60 84M60 24Q78 54 60 84" fill="none" stroke="#558B2F" strokeWidth="3" />
      <circle cx="60" cy="54" r="14" fill="#9CCC65" opacity=".7" />
    </Svg>
  ),
  avocat: (l, c) => (
    <Svg label={l} className={c}>
      <path id="av" d="M60 16C80 16 90 44 90 58 90 74 77 86 60 86 43 86 30 74 30 58 30 44 40 16 60 16z" fill="#4E7D3A" />
      <g transform="translate(60 54) scale(.78) translate(-60 -54)">
        <path d="M60 16C80 16 90 44 90 58 90 74 77 86 60 86 43 86 30 74 30 58 30 44 40 16 60 16z" fill="#C5E08A" />
      </g>
      <circle cx="60" cy="62" r="12" fill="#8B5A2B" />
    </Svg>
  ),
  ananas: (l, c) => (
    <Svg label={l} className={c}>
      <ellipse cx="60" cy="62" rx="23" ry="27" fill="#F2B134" />
      <path d="M44 48l32 28M76 48L44 76M60 36v52" stroke="#C98A12" strokeWidth="2" />
      <path d="M60 36 50 14l9 10 1-14 1 14 9-10z" fill="#2E7D32" />
    </Svg>
  ),
  feuille: (l, c) => (
    <Svg label={l} className={c}>
      <path d="M26 74C24 36 62 22 94 26 94 62 64 88 26 74z" fill="#2E8B57" />
      <path d="M30 72Q58 52 88 32" stroke="#E8F3EC" strokeWidth="3" fill="none" />
    </Svg>
  ),
};

export function ProductArt({ name, className = "h-24 w-auto" }: { name: string } & ArtProps) {
  const n = name.toLowerCase();
  const key = n.includes("tomate") ? "tomate" : n.includes("carotte") ? "carotte" : n.includes("plantain") ? "plantain"
    : n.includes("chou") ? "chou" : n.includes("avocat") ? "avocat" : n.includes("ananas") ? "ananas" : "feuille";
  return ART[key](name, className);
}

const Wheel = ({ cx, cy = 78, r = 10 }: { cx: number; cy?: number; r?: number }) => (
  <g><circle cx={cx} cy={cy} r={r} fill="#153629" /><circle cx={cx} cy={cy} r={r / 2.4} fill="#E8F3EC" /></g>
);

export function VehicleArt({ type, className = "h-24 w-auto" }: { type: string } & ArtProps) {
  const t = type.toLowerCase();
  if (t.includes("tricycle")) {
    return (
      <svg viewBox="0 0 160 100" role="img" aria-label="Tricycle" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="68" y="42" width="72" height="30" rx="3" fill="#F4A62A" />
        <path d="M22 74V54l14-14h22v34z" fill="#1F6F43" />
        <path d="M34 46h18v12H30z" fill="#E8F3EC" />
        <path d="M14 44h12" stroke="#153629" strokeWidth="4" strokeLinecap="round" />
        <Wheel cx={30} r={9} /><Wheel cx={92} /><Wheel cx={124} />
      </svg>
    );
  }
  if (t.includes("camionnette") || t.includes("camion")) {
    return (
      <svg viewBox="0 0 160 100" role="img" aria-label="Camionnette" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="26" width="86" height="48" rx="4" fill="#1F6F43" />
        <path d="M98 74V42h24l18 18v14z" fill="#2E8B57" />
        <path d="M104 46h15l12 14h-27z" fill="#E8F3EC" />
        <rect x="24" y="38" width="62" height="6" rx="3" fill="#E8F3EC" opacity=".6" />
        <Wheel cx={38} /><Wheel cx={120} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 100" role="img" aria-label="Pick-up" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect x="22" y="38" width="20" height="14" rx="2" fill="#F4A62A" />
      <rect x="46" y="34" width="22" height="18" rx="2" fill="#F4A62A" />
      <path d="M12 76V54h64v-8h28l16 14h24v16z" fill="#1F6F43" />
      <path d="M82 52h18l10 8H82z" fill="#E8F3EC" />
      <Wheel cx={36} /><Wheel cx={118} />
    </svg>
  );
}
