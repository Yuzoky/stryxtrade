// Les chances de monter et l'éventail de la suite. Poids et mesures : modele.json, fabriqué par etude/modele.py.
import { moyenne, rsi } from './signaux.js';
export let M = null; export const chargerModele = async () => M ??= await (await fetch('modele.json')).json();
const borne = (x) => Math.max(-4, Math.min(4, x));
function agitation(lc, n, i) { let m = 0, s = 0; for (let k = i - n + 1; k <= i; k++) m += (lc[k] - lc[k - 1]) / n; for (let k = i - n + 1; k <= i; k++) s += (lc[k] - lc[k - 1]) ** 2 / n; return Math.sqrt(Math.max(s - m * m, 1e-8)); }
export function traits(B, i = B.length - 1) {
  if (i < 200) return null; B = B.slice(0, i + 1); const c = B.map((b) => b.c), lc = c.map(Math.log), v = B.map((b) => b.v), s = Math.max(agitation(lc, 60, i), .004), d = (n) => (lc[i] - lc[i - n]) / s / Math.sqrt(n), moy = (n) => Math.log(moyenne(c.slice(-n), n)[n - 1]), vol = (n) => Math.max(1, v.slice(-n).reduce((a, b) => a + b, 0) / n);
  return { s, v30: vol(30), x: [d(7), d(30), d(90), (lc[i] - moy(50)) / s / 5, (lc[i] - moy(200)) / s / 10, (rsi(c)[i] - 50) / 15, Math.log(agitation(lc, 20, i) / s) * 2, Math.log(vol(7) / vol(60))].map(borne) };
}
/** Bandes 5 %, 25 %, 50 %, 75 %, 95 % pour chacun des jours à venir. */
export function eventail(prix, s, jours = 30) {
  const H = Object.keys(M.eventail).map(Number), r = [[], [], [], [], []];
  for (let j = 1; j <= jours; j++) { const b = H.find((h) => h >= j) ?? H.at(-1), a = [...H].reverse().find((h) => h <= j) ?? H[0], f = a === b ? 0 : (j - a) / (b - a); for (let k = 0; k < 5; k++) { const z = M.eventail[a].z[k] * (1 - f) + M.eventail[b].z[k] * f; r[k].push(prix * Math.exp(z * s * Math.sqrt(j))); } } return r;
}
