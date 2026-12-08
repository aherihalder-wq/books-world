/**
 * Built-in illustrations, drawn as SVG in code.
 * They act as placeholder artwork for covers and chapters until you upload your own.
 * Every illustration takes a 4-colour palette: [background, mid, accent, ink].
 */
import type { ArtKind, PaletteId } from "./types";

export const PALETTES: Record<PaletteId, [string, string, string, string]> = {
  dusk: ["#EADCC6", "#C98F6B", "#7D5A4F", "#3B2F2F"],
  sea: ["#DDE6E9", "#8FA5B8", "#3E5A6E", "#1F2E3A"],
  sage: ["#E8E7D6", "#A9B391", "#6E7F5E", "#33402C"],
  rose: ["#F3E3DC", "#D9A391", "#A25F55", "#4A2B28"],
  night: ["#2C3446", "#56658A", "#EBDDB0", "#151A24"],
  ochre: ["#F2E6C8", "#D9A441", "#8C5A2B", "#3A2614"],
  ink: ["#EEE9E0", "#A3A9AE", "#4A5560", "#1E242A"],
  plum: ["#ECE1E8", "#A5839B", "#5E4458", "#2B1F29"],
};

export const ART_KINDS: ArtKind[] = [
  "hills", "sea", "moon", "leaves", "window", "city", "birds",
  "geometric", "flower", "teacup", "rain", "lighthouse", "mountain", "paperbird",
];

export const ART_LABELS: Record<ArtKind, string> = {
  hills: "Rolling hills", sea: "Quiet sea", moon: "Moonlit night", leaves: "Falling leaves",
  window: "Train window", city: "Rooftops", birds: "Birds in flight", geometric: "Shapes",
  flower: "Wildflower", teacup: "Cup of tea", rain: "Monsoon", lighthouse: "Lighthouse",
  mountain: "Mountains", paperbird: "Paper bird",
};

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 400;
const H = 300;

function draw(kind: ArtKind, p: [string, string, string, string]): string {
  const [bg, mid, acc, ink] = p;
  const r = rng(kind.length * 97 + bg.charCodeAt(1) * 13);
  switch (kind) {
    case "hills": {
      const trees = Array.from({ length: 7 }, (_, i) => {
        const x = 40 + i * 48 + r() * 20;
        const y = 214 + Math.sin(i) * 6;
        return `<path d="M${x} ${y} l7 -22 l7 22z" fill="${ink}" opacity=".75"/>`;
      }).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <circle cx="292" cy="104" r="38" fill="${mid}" opacity=".9"/>
        <path d="M0 186 C80 146 140 166 200 181 C260 196 330 156 400 171 V300 H0Z" fill="${mid}" opacity=".5"/>
        <path d="M0 220 C70 195 150 232 230 214 C300 200 350 224 400 208 V300 H0Z" fill="${acc}" opacity=".85"/>
        ${trees}
        <path d="M0 258 C90 236 180 268 260 252 C320 241 360 259 400 250 V300 H0Z" fill="${ink}"/>`;
    }
    case "sea": {
      const waves = Array.from({ length: 9 }, (_, i) => {
        const y = 186 + i * 13;
        const off = (i % 2) * 22;
        let d = `M${-20 + off} ${y}`;
        for (let x = -20 + off; x < 420; x += 44) d += ` q11 -6 22 0 t22 0`;
        return `<path d="${d}" stroke="${i < 4 ? mid : acc}" stroke-width="2" fill="none" opacity="${0.4 + i * 0.06}"/>`;
      }).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <circle cx="120" cy="150" r="46" fill="${mid}" opacity=".55"/>
        <rect y="172" width="${W}" height="128" fill="${bg}"/>
        <line x1="0" y1="172" x2="400" y2="172" stroke="${acc}" stroke-width="1.5"/>
        ${waves}
        <path d="M262 164 h44 l-8 10 h-30z" fill="${ink}"/><path d="M284 164 v-38 l20 32z" fill="${acc}"/>`;
    }
    case "moon": {
      const stars = Array.from({ length: 40 }, () =>
        `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * 170).toFixed(1)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="${acc}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`
      ).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>${stars}
        <circle cx="300" cy="86" r="34" fill="${acc}"/><circle cx="312" cy="78" r="30" fill="${bg}" opacity=".9"/>
        <path d="M0 230 C90 196 170 216 250 204 C320 194 360 210 400 200 V300 H0Z" fill="${mid}" opacity=".6"/>
        <path d="M0 256 C100 236 200 262 300 246 C350 238 380 248 400 244 V300 H0Z" fill="${ink}"/>
        <rect x="88" y="214" width="40" height="34" fill="${ink}"/><path d="M82 216 l26 -22 l26 22z" fill="${ink}"/>
        <rect x="102" y="224" width="10" height="10" fill="${acc}"/>`;
    }
    case "leaves": {
      const leaves = Array.from({ length: 22 }, () => {
        const x = r() * W, y = r() * H, rot = r() * 360, s = 0.6 + r() * 0.9;
        const c = [mid, acc, ink][Math.floor(r() * 3)];
        return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)}) scale(${s.toFixed(2)})">
          <path d="M0 -22 C14 -10 14 10 0 22 C-14 10 -14 -10 0 -22Z" fill="${c}" opacity=".85"/>
          <line x1="0" y1="-20" x2="0" y2="26" stroke="${bg}" stroke-width="1.2" opacity=".7"/></g>`;
      }).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>${leaves}`;
    }
    case "window":
      return `<rect width="${W}" height="${H}" fill="${ink}"/>
        <rect x="70" y="40" width="260" height="200" rx="26" fill="${bg}"/>
        <clipPath id="w"><rect x="70" y="40" width="260" height="200" rx="26"/></clipPath>
        <g clip-path="url(#w)">
          <circle cx="270" cy="100" r="24" fill="${mid}"/>
          <path d="M60 170 C130 140 200 170 340 150 V260 H60Z" fill="${mid}" opacity=".7"/>
          <path d="M60 200 C150 180 230 210 340 190 V260 H60Z" fill="${acc}"/>
          <line x1="60" y1="214" x2="340" y2="214" stroke="${ink}" stroke-width="3" stroke-dasharray="14 10"/>
        </g>
        <rect x="70" y="40" width="260" height="200" rx="26" fill="none" stroke="${acc}" stroke-width="10"/>
        <rect x="0" y="250" width="${W}" height="50" fill="${acc}" opacity=".5"/>`;
    case "city": {
      let x = 0;
      const bldg: string[] = [];
      while (x < W) {
        const w = 30 + r() * 40, h = 70 + r() * 120;
        bldg.push(`<rect x="${x.toFixed(0)}" y="${(H - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${r() > 0.5 ? acc : ink}"/>`);
        for (let wy = H - h + 12; wy < H - 14; wy += 18)
          for (let wx = x + 7; wx < x + w - 8; wx += 12)
            if (r() > 0.55) bldg.push(`<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="5" height="7" fill="${mid}"/>`);
        x += w + 2;
      }
      return `<rect width="${W}" height="${H}" fill="${bg}"/><circle cx="90" cy="80" r="30" fill="${mid}" opacity=".8"/>${bldg.join("")}`;
    }
    case "birds": {
      const birds = Array.from({ length: 11 }, (_, i) => {
        const bx = 60 + i * 26 + r() * 20, by = 70 + Math.abs(i - 5) * 12 + r() * 14, s = 0.7 + r() * 0.6;
        return `<path d="M${bx} ${by} q${6 * s} ${-7 * s} ${12 * s} 0 q${6 * s} ${-7 * s} ${12 * s} 0" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      }).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <ellipse cx="90" cy="200" rx="80" ry="22" fill="#fff" opacity=".55"/><ellipse cx="310" cy="236" rx="100" ry="26" fill="#fff" opacity=".45"/>
        <ellipse cx="300" cy="150" rx="60" ry="16" fill="${mid}" opacity=".35"/>${birds}`;
    }
    case "geometric":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <circle cx="150" cy="140" r="90" fill="${mid}"/>
        <path d="M230 300 V170 a60 60 0 0 1 120 0 V300Z" fill="${acc}"/>
        <path d="M40 300 a70 70 0 0 1 140 0Z" fill="${ink}"/>
        <line x1="20" y1="40" x2="380" y2="40" stroke="${ink}" stroke-width="2"/>
        <circle cx="330" cy="80" r="14" fill="${ink}"/>`;
    case "flower":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <path d="M200 300 C196 240 210 190 200 128" stroke="${ink}" stroke-width="3" fill="none"/>
        <path d="M201 230 C230 210 256 214 266 196 C238 192 214 204 201 230Z" fill="${acc}"/>
        <path d="M199 262 C170 244 146 246 134 228 C164 224 186 238 199 262Z" fill="${acc}" opacity=".8"/>
        ${Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2;
          return `<ellipse cx="${200 + Math.cos(a) * 22}" cy="${112 + Math.sin(a) * 22}" rx="18" ry="11" transform="rotate(${(a * 180) / Math.PI} ${200 + Math.cos(a) * 22} ${112 + Math.sin(a) * 22})" fill="${mid}"/>`;
        }).join("")}
        <circle cx="200" cy="112" r="11" fill="${ink}"/>`;
    case "teacup":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <rect y="232" width="${W}" height="68" fill="${mid}" opacity=".35"/>
        <ellipse cx="200" cy="236" rx="96" ry="14" fill="${acc}"/>
        <path d="M134 156 H266 C264 206 238 230 200 230 C162 230 136 206 134 156Z" fill="${mid}"/>
        <path d="M264 170 c30 0 30 36 -6 38" stroke="${mid}" stroke-width="9" fill="none"/>
        <ellipse cx="200" cy="157" rx="66" ry="9" fill="${acc}" opacity=".7"/>
        ${[170, 200, 230].map((x, i) => `<path d="M${x} 136 c-12 -16 12 -26 0 -44 c-10 -14 6 -24 4 -32" stroke="${ink}" stroke-width="2.5" fill="none" opacity="${0.35 + i * 0.1}" stroke-linecap="round"/>`).join("")}`;
    case "rain": {
      const drops = Array.from({ length: 70 }, () => {
        const x = r() * 440, y = r() * 300;
        return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 8).toFixed(0)}" y2="${(y + 18).toFixed(0)}" stroke="${acc}" stroke-width="1.4" opacity=".45"/>`;
      }).join("");
      return `<rect width="${W}" height="${H}" fill="${bg}"/>${drops}
        <ellipse cx="210" cy="270" rx="120" ry="12" fill="${mid}" opacity=".5"/>
        <path d="M120 160 a90 70 0 0 1 180 0 q-15 -10 -30 0 q-15 -10 -30 0 q-15 -10 -30 0 q-15 -10 -30 0 q-15 -10 -30 0 q-15 -10 -30 0Z" fill="${mid}"/>
        <path d="M210 92 V250 q0 14 -14 14 q-12 0 -12 -12" stroke="${ink}" stroke-width="4" fill="none"/>`;
    }
    case "lighthouse":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <path d="M232 88 L400 40 V140Z" fill="${acc}" opacity=".25"/>
        <rect y="200" width="${W}" height="100" fill="${mid}"/>
        <path d="M120 300 L150 212 C190 200 260 204 300 220 L330 300Z" fill="${ink}"/>
        <path d="M200 210 L208 96 H236 L244 210Z" fill="#FBF7EF"/>
        <path d="M204.5 150 H239.5 L241.6 180 H202.4Z" fill="${acc}"/><path d="M206.6 118 H237.4 L238.6 134 H205.4Z" fill="${acc}"/>
        <rect x="206" y="76" width="32" height="20" fill="${ink}"/><rect x="212" y="80" width="20" height="14" fill="#F5D98A"/>
        <path d="M202 76 l20 -16 l20 16z" fill="${ink}"/>`;
    case "mountain":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <path d="M0 240 L90 120 L150 190 L230 70 L330 200 L370 160 L400 190 V300 H0Z" fill="${acc}"/>
        <path d="M230 70 L258 108 L244 104 L232 116 L218 102 L204 106Z" fill="#FBF7EF"/>
        <path d="M90 120 L108 144 L96 140 L84 150 L74 142Z" fill="#FBF7EF"/>
        <path d="M0 270 C80 240 180 262 260 244 C330 230 370 248 400 240 V300 H0Z" fill="${ink}"/>
        <circle cx="320" cy="70" r="20" fill="${mid}"/>`;
    case "paperbird":
      return `<rect width="${W}" height="${H}" fill="${bg}"/>
        <path d="M110 190 L210 150 L180 210Z" fill="${mid}"/>
        <path d="M210 150 L300 92 L250 186Z" fill="${acc}"/>
        <path d="M210 150 L250 186 L180 210Z" fill="${ink}" opacity=".85"/>
        <path d="M300 92 L326 100 L296 108Z" fill="${ink}"/>
        <path d="M60 250 C140 236 260 262 340 244" stroke="${ink}" stroke-width="1.5" fill="none" stroke-dasharray="4 6" opacity=".5"/>`;
  }
}

export function artSvg(kind: ArtKind, palette: PaletteId): string {
  const body = draw(kind, PALETTES[palette] ?? PALETTES.dusk);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
}

const cache = new Map<string, string>();
export function artUri(kind: ArtKind, palette: PaletteId): string {
  const key = `${kind}:${palette}`;
  let v = cache.get(key);
  if (!v) {
    v = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artSvg(kind, palette))}`;
    cache.set(key, v);
  }
  return v;
}
