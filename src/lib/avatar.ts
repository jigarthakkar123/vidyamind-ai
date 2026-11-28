export function getDefaultAvatarSvgDataUrl(seed: string, name: string): string {
  const cleanName = (name || "S").trim();
  const parts = cleanName.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const palettes = [
    { bg: "#111111", fg: "#FFFFFF", accent: "#FF4F00" },
    { bg: "#FF4F00", fg: "#FFFFFF", accent: "#111111" },
    { bg: "#1E293B", fg: "#FFFFFF", accent: "#FF4F00" },
    { bg: "#F7F7F8", fg: "#111111", accent: "#FF4F00" },
  ];
  const p = palettes[hash % palettes.length];
  const barX = (hash % 4) * 16;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" fill="${p.bg}"/>
    <rect x="${barX}" y="0" width="16" height="10" fill="${p.accent}"/>
    <rect x="0" y="86" width="96" height="10" fill="${p.accent}"/>
    <text x="48" y="57" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="32" font-weight="700" fill="${p.fg}">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
