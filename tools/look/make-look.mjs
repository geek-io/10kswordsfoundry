// Draws the sheet's own shapes (assets/look/*.svg) and writes styles/ink-jobs.css: each Advanced Job's colours, taken from the feel of its
// chapter in the 2.2 book. Line colours are worked out so text in them reads at 4.5:1 or better on the dark and the light ground.
import {writeFileSync, mkdirSync} from "node:fs";
mkdirSync("assets/look", {recursive: true});
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
// Moves only the lightness, so a line keeps its Job's hue instead of going grey.
const hsl = h => { const [r, g, b] = rgb(h).map(v => v / 255), x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (!d) return [0, 0, l];
  return [60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4), d / (1 - Math.abs(2 * l - 1)), l]; };
const fromHsl = ([h, s, l]) => hex([0, 8, 4].map(n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }));
const until = (from, to, ground, need) => { const [h, s, l] = hsl(from), up = to === "#ffffff"; for (let v = l; v >= 0 && v <= 1; v += up ? .01 : -.01) { const c = fromHsl([h, s, v]); if (contrast(c, ground) >= need) return c; } return to; };
// fill, second colour, highlight
const JOBS = {"": ["#b0003a", "#7d0029", "#ffc27a"], Asuri: ["#1f3390", "#8c1220", "#ff5a4a"], Aswang: ["#b0003a", "#7d0029", "#ffc27a"], Bidadari: ["#17408f", "#0f3f8f", "#ffd98a"],
  Dracontine: ["#9fcdf0", "#a51420", "#ffffff"], Eskatonian: ["#540cf0", "#33109c", "#ffffff"], Fangshi: ["#0b7a4b", "#075a38", "#bff5d4"], Houyi: ["#c23c08", "#8a2c06", "#ffb63d"],
  Immanent: ["#efece8", "#4a4648", "#ffffff"], Jyotisha: ["#fccc84", "#1f3fbf", "#ffffff"], Katalonan: ["#f7a3b8", "#8c2c47", "#ffffff"], Luciferian: ["#74421f", "#4c2410", "#ffb070"],
  Mendicant: ["#fce40c", "#6b6000", "#ffffff"], Metomian: ["#cc1245", "#5e0a26", "#ff8fb0"], Nezha: ["#c81e1e", "#8a0c0c", "#ffd91a"], "Sapphire Star": ["#1547c4", "#17307a", "#ffb63d"],
  "Sword Dialectician": ["#9c1f33", "#4a1018", "#e8dcc8"], Techgnostic: ["#84f5cc", "#0a5f94", "#ffffff"], Ultramystic: ["#9a0c48", "#33235c", "#f5b7ff"], Wukong: ["#0a735a", "#8c3512", "#ffd020"],
  Zhongkui: ["#2b6797", "#1b3f63", "#ff6a5a"]};
const css = Object.entries(JOBS).map(([job, [fill, riot, pop]]) => {
  const on = contrast(fill, "#ffffff") >= 4.5 ? "#ffffff" : "#0b0a0c"; if (contrast(fill, on) < 4.5) throw new Error(job);
  const dark = until(fill, "#ffffff", "#14101a", 5.4), light = until(fill, "#000000", "#ffffff", 5.4), older = {Immanent: "Imma", Ultramystic: "Ultra Mystic"}[job] /* 2.1 spelling */, at = !job ? "" : older ? `:is([data-job="${job}"], [data-job="${older}"])` : `[data-job="${job}"]`;
  return `.tenk${at} { --job: ${fill}; --onjob: ${on}; --jobdark: ${dark}; --joblight: ${light}; --riotdark: ${mix(riot, "#0b0a0c", .12)}; --riotlight: ${mix(riot, "#f6f3f1", .68)}; --pop: ${pop}; }`;
}).join("\n");
writeFileSync("styles/ink-jobs.css", `/* Written by tools/look/make-look.mjs: a colour set per Advanced Job. Do not edit by hand. */\n${css}\n`);
let blades = ""; const n = 16;
for (let i = 0; i < n; i++) blades += `<path transform="rotate(${i * 360 / n} 100 100)" d="M100 58Q${i % 2 ? 112 : 108} ${i % 2 ? 34 : 42} 100 ${i % 2 ? 4 : 20}Q${i % 2 ? 96 : 95} 34 91 60Z"/>`;
// Used as a mask: only the opacity counts.
writeFileSync("assets/look/wheel.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><mask id="m"><rect width="200" height="200" fill="#fff"/><g fill="none" stroke="#000" stroke-width="2.6"><circle cx="100" cy="100" r="28"/><path d="M100 80v40M80 100h40M86 86l28 28M114 86l-28 28"/></g></mask><g mask="url(#m)">${blades}<circle cx="100" cy="100" r="36"/></g></svg>`);
writeFileSync("assets/look/riot.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 760" preserveAspectRatio="xMidYMid slice"><path d="M0 0H700L610 70 690 92 520 150 660 178 380 250 0 180Z" opacity=".8"/><path d="M700 330 560 372 700 400 470 470 700 505V760H190L330 640 120 690 300 560 40 600 420 440Z" opacity=".6"/><path d="M0 330 130 352 40 380 210 420 0 455Z" opacity=".45"/></svg>`);
