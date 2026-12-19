// Mêmes règles que etude/signaux.py (vérifiées l'une contre l'autre : tests/signaux.mjs). Le jour t ne regarde jamais après t.
const vide = (n) => new Float64Array(n).fill(NaN);
export function moyenne(x, n) { const r = vide(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) r[i] = s / n; } return r; }
export function lissage(x, n, a = 2 / (n + 1)) { const r = vide(x.length); if (x.length < n) return r; let v = 0; for (let i = 0; i < n; i++) v += x[i] / n; r[n - 1] = v; for (let i = n; i < x.length; i++) { v += a * (x[i] - v); r[i] = v; } return r; }
export function ecart(x, n) { const r = vide(x.length); for (let i = n - 1; i < x.length; i++) { let m = 0, s = 0; for (let k = i - n + 1; k <= i; k++) m += x[k] / n; for (let k = i - n + 1; k <= i; k++) s += (x[k] - m) ** 2; r[i] = Math.sqrt(s / n); } return r; }
const borneSur = (x, n, f) => { const r = vide(x.length); for (let i = n - 1; i < x.length; i++) { let m = x[i]; for (let k = i - n + 1; k < i; k++) m = f(m, x[k]); r[i] = m; } return r; };
export const plusHaut = (x, n) => borneSur(x, n, Math.max), plusBas = (x, n) => borneSur(x, n, Math.min);
export function rsi(c, n = 14) { const g = [], p = []; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g.push(Math.max(d, 0)); p.push(Math.max(-d, 0)); } const G = lissage(g, n, 1 / n), P = lissage(p, n, 1 / n), r = vide(c.length); for (let i = 1; i < c.length; i++) r[i] = 100 - 100 / (1 + G[i - 1] / P[i - 1]); return r; }
export function macd(c) { const a = lissage(c, 12), b = lissage(c, 26), m = vide(c.length), s = vide(c.length); for (let i = 0; i < c.length; i++) m[i] = a[i] - b[i]; if (c.length > 34) s.set(lissage(m.slice(25), 9), 25); return { m, s }; }
export function pivots(h, l, w = 5) { const H = [], B = []; for (let i = w; i < h.length - w; i++) { let a = true, b = true; for (let k = i - w; k <= i + w; k++) { if (h[k] > h[i]) a = false; if (l[k] < l[i]) b = false; } if (a) H.push(i); if (b) B.push(i); } return { H, B }; }

/** Figures reconnues, avec les points pour les dessiner. t = jour où la figure est confirmée. */
export function figures(h, l, c, w = 5) {
  const n = c.length, P = pivots(h, l, w), H = [], B = [], r = [], fait = {}; let ih = 0, ib = 0, casse = null;
  const entre = (x, a, b, f) => { let m = x[a + 1]; for (let k = a + 2; k < b; k++) m = f(m, x[k]); return m; }, mn = (x, y) => x < y ? x : y, mx = (x, y) => x > y ? x : y;
  const dire = (k, t, cle, d) => { if (fait[k] === cle) return; fait[k] = cle; r.push({ k, t, ...d }); };
  for (let t = 2 * w + 1; t < n; t++) {
    while (ih < P.H.length && P.H[ih] + w <= t) H.push(P.H[ih++]); while (ib < P.B.length && P.B[ib] + w <= t) B.push(P.B[ib++]);
    const monte = (x) => c[t] > x && x >= c[t - 1], baisse = (x) => c[t] < x && x <= c[t - 1];
    if (B.length >= 2) { const [a, b] = B.slice(-2); if (b - a >= 10 && b - a <= 60 && t - b <= 40 && Math.abs(l[b] / l[a] - 1) <= .04) { const cou = entre(h, a, b, mx); if (cou >= 1.1 * mx(l[a], l[b]) && monte(cou)) dire('double_creux', t, b, { pts: [a, b], cou }); } }
    if (H.length >= 2) { const [a, b] = H.slice(-2); if (b - a >= 10 && b - a <= 60 && t - b <= 40 && Math.abs(h[b] / h[a] - 1) <= .04) { const cou = entre(l, a, b, mn); if (cou <= .9 * mn(h[a], h[b]) && baisse(cou)) dire('double_sommet', t, b, { pts: [a, b], cou }); } }
    if (B.length >= 3) { const [a, b, d] = B.slice(-3); if (d - a <= 100 && t - d <= 40 && l[b] < .96 * mn(l[a], l[d]) && Math.abs(l[d] / l[a] - 1) <= .08) { const cou = (entre(h, a, b, mx) + entre(h, b, d, mx)) / 2; if (monte(cou)) dire('tete_epaules_inversee', t, d, { pts: [a, b, d], cou }); } }
    if (H.length >= 3) { const [a, b, d] = H.slice(-3); if (d - a <= 100 && t - d <= 40 && h[b] > 1.04 * mx(h[a], h[d]) && Math.abs(h[d] / h[a] - 1) <= .08) { const cou = (entre(l, a, b, mn) + entre(l, b, d, mn)) / 2; if (baisse(cou)) dire('tete_epaules', t, d, { pts: [a, b, d], cou }); } }
    if (H.length >= 2 && B.length >= 2) { const [ha, hb] = H.slice(-2), [ba, bb] = B.slice(-2); if (t - mn(ha, ba) <= 90 && t - mx(hb, bb) <= 30) { const haut = mx(h[ha], h[hb]), bas = mn(l[ba], l[bb]);
      if (Math.abs(h[hb] / h[ha] - 1) <= .03 && l[bb] > 1.03 * l[ba] && monte(haut)) dire('triangle_ascendant', t, hb, { H: [ha, hb], B: [ba, bb], cou: haut }); if (Math.abs(l[bb] / l[ba] - 1) <= .03 && h[hb] < .97 * h[ha] && baisse(bas)) dire('triangle_descendant', t, bb, { H: [ha, hb], B: [ba, bb], cou: bas }); } }
    if (B.length) { const s = B.at(-1); if (baisse(l[s]) && fait.support_casse !== s) { dire('support_casse', t, s, { pts: [s], cou: l[s] }); casse = [l[s], t, s]; } }
    if (casse && t > casse[1]) { if (t - casse[1] > 10) casse = null; else if (c[t] > casse[0]) { r.push({ k: 'support_repris', t, pts: [casse[2]], cou: casse[0] }); casse = null; } }
  }
  return r;
}

/** Les signaux présents sur la bougie i (la dernière par défaut). */
export function signaux(B, i = B.length - 1) {
  B = B.slice(0, i + 1); const n = B.length, o = B.map((b) => b.o), h = B.map((b) => b.h), l = B.map((b) => b.l), c = B.map((b) => b.c), v = B.map((b) => b.v), t = n - 1, S = [], si = (k, x) => x && S.push(k);
  if (n < 30) return S; for (const f of figures(h, l, c)) if (f.t === t) S.push(f.k);
  const corps = Math.abs(c[t] - o[t]), taille = h[t] - l[t], bm = Math.min(o[t], c[t]) - l[t], hm = h[t] - Math.max(o[t], c[t]), b7 = (k) => c[k] < .9 * c[k - 7], h7 = (k) => c[k] > 1.1 * c[k - 7];
  si('marteau', b7(t) && bm >= 2 * corps && hm <= .3 * corps + .05 * taille && corps > .05 * taille); si('etoile_filante', h7(t) && hm >= 2 * corps && bm <= .3 * corps + .05 * taille && corps > .05 * taille);
  si('avalement_haussier', b7(t - 1) && c[t - 1] < o[t - 1] && c[t] > o[t - 1] && o[t] <= c[t - 1] * 1.001 && c[t] > o[t]); si('avalement_baissier', h7(t - 1) && c[t - 1] > o[t - 1] && c[t] < o[t - 1] && o[t] >= c[t - 1] * .999 && c[t] < o[t]);
  si('etoile_du_matin', c[t - 2] < o[t - 2] * .97 && Math.abs(c[t - 1] - o[t - 1]) < .3 * Math.abs(c[t - 2] - o[t - 2]) && c[t] > (o[t - 2] + c[t - 2]) / 2 && c[t] > o[t]);
  si('trois_soldats', c[t] > o[t] && c[t - 1] > o[t - 1] && c[t - 2] > o[t - 2] && c[t] > c[t - 1] && c[t - 1] > c[t - 2] && c[t] > 1.06 * o[t - 2]); si('doji', corps <= .05 * taille && taille > .02 * c[t]);
  const m20 = moyenne(c, 20), m50 = moyenne(c, 50), m200 = moyenne(c, 200), R = rsi(c), M = macd(c), e = ecart(c, 20), passe = (a, b) => a[t] > b[t] && a[t - 1] <= b[t - 1];
  si('croisement_dore', passe(m50, m200)); si('croisement_de_la_mort', passe(m200, m50)); si('au_dessus_moyenne_200', c[t] > m200[t]); si('sous_moyenne_200', c[t] < m200[t]); si('passe_dessus_moyenne_50', passe(c, m50));
  si('rsi_sous_30', R[t] < 30); si('rsi_remonte_30', R[t] > 30 && R[t - 1] <= 30); si('rsi_sur_70', R[t] > 70); si('macd_monte', passe(M.m, M.s)); si('macd_baisse', passe(M.s, M.m));
  si('sous_bande_bollinger', c[t] < m20[t] - 2 * e[t]); si('sur_bande_bollinger', c[t] > m20[t] + 2 * e[t]);
  if (n > 141) { const large = (k) => 4 * e[k] / m20[k]; let mini = true; for (let k = t - 120; k < t; k++) if (large(k) < large(t - 1)) mini = false; si('bollinger_serre_puis_monte', mini && c[t] > m20[t] + 2 * e[t]); }
  const haut = (n2, f = t - 1) => Math.max(...h.slice(f - n2 + 1, f + 1)); si('record_20_jours', n > 20 && c[t] > haut(20)); si('record_55_jours', n > 55 && c[t] > haut(55)); si('creux_20_jours', n > 20 && c[t] < Math.min(...l.slice(t - 20, t)));
  si('chute_20_en_un_jour', c[t] < .8 * c[t - 1]); si('moitie_du_sommet_90j', n >= 90 && c[t] < .5 * haut(90, t)); si('monte_30_en_7j', c[t] > 1.3 * c[t - 7]);
  const v20 = moyenne(v, 20)[t - 1]; si('volume_x3_en_hausse', v[t] > 3 * v20 && c[t] > 1.03 * o[t]); si('volume_x3_en_baisse', v[t] > 3 * v20 && c[t] < .97 * o[t]); return S;
}
