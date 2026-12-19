// La suite possible d'une courbe : on cherche dans le passé les moments qui lui ressemblent le plus, et on regarde ce qui s'est passé APRÈS.
// Rien n'est inventé : chaque chemin dessiné est la vraie suite d'un vrai moment, remise à l'échelle de la crypto regardée.
// Réussite mesurée par tests/mesurer-suite.mjs avec CE code (résultats dans suite.json).
export const AVANT = 60, SUITE = 30, COMBIEN = 20;
const POINTS = 20, PAS = AVANT / POINTS;

function preparer(B) {
  const lc = B.map((b) => Math.log(b.c)), n = lc.length, s1 = new Float64Array(n + 1), s2 = new Float64Array(n + 1);
  for (let i = 1; i < n; i++) { const r = lc[i] - lc[i - 1]; s1[i + 1] = s1[i] + r; s2[i + 1] = s2[i] + r * r; }
  const agite = (i) => { const m = (s1[i + 1] - s1[i + 1 - AVANT]) / AVANT; return Math.sqrt(Math.max((s2[i + 1] - s2[i + 1 - AVANT]) / AVANT - m * m, 1e-12)); };
  return { lc, agite };
}

/**
 * B : bougies FINIES de la courbe regardée. series : [{ nom, B }] où chercher (la courbe elle-même comprise).
 * Rend { agite, moments: [{ nom, quand, ecart, chemin: [multiplicateurs] }] }, du plus ressemblant au moins ressemblant.
 */
export function ressemblants(B, series, combien = COMBIEN) {
  const n = B.length - 1; if (n < AVANT) return null;
  const moi = preparer(B), s = moi.agite(n), forme = [], tous = [], ecartT = B[n].t - B[n - 1].t;
  for (let k = 0; k < POINTS; k++) forme.push((moi.lc[n - AVANT + k * PAS] - moi.lc[n]) / s / Math.sqrt(AVANT));
  for (const serie of series) {
    const { lc, agite } = preparer(serie.B);
    for (let i = AVANT; i + SUITE < serie.B.length; i++) {
      if (serie.B[i + SUITE].t > B[n].t) break; // sa suite doit être finie avant le moment regardé
      const a = agite(i); if (a < 1e-5) continue; let d = 0;
      for (let k = 0; k < POINTS; k++) d += ((lc[i - AVANT + k * PAS] - lc[i]) / a / Math.sqrt(AVANT) - forme[k]) ** 2;
      tous.push({ serie, i, a, d, lc, t: serie.B[i].t });
    }
  }
  tous.sort((x, y) => x.d - y.d); const pris = [];
  for (const x of tous) { // jamais deux fois la même époque, sinon une seule chute compterait plusieurs fois
    if (pris.some((p) => Math.abs(p.t - x.t) < 10 * ecartT)) continue;
    pris.push(x); if (pris.length >= combien) break;
  }
  if (pris.length < combien) return null;
  return { agite: s, moments: pris.map((x) => ({ nom: x.serie.nom, quand: x.t, ecart: Math.sqrt(x.d / POINTS), chemin: Array.from({ length: SUITE }, (_, k) => Math.exp((x.lc[x.i + k + 1] - x.lc[x.i]) / x.a * s)) })) };
}

/** Deux histoires possibles : le vrai chemin le plus typique parmi ceux qui ont monté, et parmi ceux qui ont baissé. */
export function histoires(R) {
  const typique = (l) => {
    if (!l.length) return null; const moyen = l[0].chemin.map((_, k) => l.reduce((a, m) => a + Math.log(m.chemin[k]), 0) / l.length);
    return l.map((m) => [m.chemin.reduce((a, x, k) => a + (Math.log(x) - moyen[k]) ** 2, 0), m]).sort((a, b) => a[0] - b[0])[0][1];
  };
  const monte = R.moments.filter((m) => m.chemin.at(-1) > 1), baisse = R.moments.filter((m) => m.chemin.at(-1) <= 1);
  return { total: R.moments.length, montent: monte.length, monte: typique(monte), baisse: typique(baisse) };
}

const Z = [.05, .25, .5, .75, .95];
/** Éventail à partir des écarts mesurés (table[h] = 5 quantiles, en agitations habituelles). */
export function zone(prix, agite, table) {
  const H = Object.keys(table).map(Number).sort((a, b) => a - b), bandes = Z.map(() => []);
  for (let j = 1; j <= SUITE; j++) {
    const b = H.find((h) => h >= j) ?? H.at(-1), a = H.filter((h) => h <= j).at(-1) ?? b, f = a === b ? 0 : (j - a) / (b - a);
    Z.forEach((_, q) => bandes[q].push(prix * Math.exp((table[a][q] * (1 - f) + table[b][q] * f) * agite * Math.sqrt(j))));
  }
  return bandes;
}
