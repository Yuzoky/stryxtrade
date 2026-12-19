// Classement de tout le marché, et dessins automatiques sur une courbe.
import { bougies, cryptos } from './donnees.js';
import { signaux, figures, pivots } from './signaux.js';
import { traits, M, chargerModele } from './modele.js';
import { SIGNAUX } from './mots.js';

const CLE = 'g:classement', VERSION = 4;
const borne = (x) => Math.max(-4, Math.min(4, x));
const finies = (B) => B.slice(0, -1); // la bougie du jour n'est pas terminée : jamais utilisée pour un signal

/** Note d'une crypto : mêmes traits et mêmes poids que etude/modele.py. */
function noter(t, btc, h) {
  const x = [...t.x, btc.x[1], btc.x[4], borne(Math.log(t.s / btc.s)), borne(Math.log10(t.v30 / btc.v30))];
  const p = M.chances[h].poids;
  return 1 / (1 + Math.exp(-x.reduce((somme, v, k) => somme + v * p[k + 1], p[0])));
}

/** Compare les 120 plus grosses cryptos. Le résultat est gardé jusqu'au lendemain. */
export async function classement(avance) {
  await chargerModele();
  const jour = Math.floor(Date.now() / 864e5);
  try { const g = JSON.parse(localStorage.getItem(CLE)); if (g?.jour === jour && g.v === VERSION) return g; } catch { /* abîmé : on refait */ }
  const btc = traits(finies(await bougies('BTC', '1d', 400)));
  const tous = (await cryptos()).filter((c) => c.direct && c.volume > 1e6).slice(0, 120), liste = [], file = [...tous];
  let faites = 0;
  const ouvrier = async () => {
    for (let c; (c = file.shift());) {
      try {
        const B = await bougies(c.s, '1d', 400), F = finies(B), t = traits(F); // agitation trop faible = monnaie stable, rien à gagner
        if (t && t.s > .006) liste.push({ s: c.s, nom: c.nom, logo: c.logo, force: noter(t, btc, 30), sig: signaux(F), mini: F.slice(-30).map((b) => +b.c.toPrecision(5)) });
      } catch { /* une crypto en panne n'arrête pas les autres */ }
      avance?.(++faites / tous.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, ouvrier));
  liste.sort((a, b) => b.force - a.force);
  liste.forEach((x, i) => { x.groupe = Math.min(4, Math.floor(i / liste.length * 5)); x.note = Math.round(100 * (1 - i / Math.max(1, liste.length - 1))); });
  const g = { v: VERSION, jour, liste };
  if (liste.length >= 30) try { localStorage.setItem(CLE, JSON.stringify(g)); } catch { /* plus de place : tant pis */ }
  return g;
}

const TEINTES = { double_creux: 'vert', tete_epaules_inversee: 'vert', triangle_ascendant: 'cyan', support_repris: 'vert', double_sommet: 'rose', tete_epaules: 'rose', triangle_descendant: 'rose', support_casse: 'rose' };

/** Dernières figures reconnues, plus le support et le plafond les plus proches du prix. */
export function dessins(B, depuis = B.length - 110) {
  const h = B.map((b) => b.h), l = B.map((b) => b.l), c = B.map((b) => b.c), n = B.length - 1, D = [];
  let attente = 0;
  const plus = (d) => D.push({ attente: (attente += 240), ...d });
  const F = figures(h, l, c).filter((f) => f.t >= depuis), P = pivots(h, l);
  const choisies = [...F.filter((f) => f.k.startsWith('support')).slice(-1), ...F.filter((f) => !f.k.startsWith('support')).slice(-2)];

  for (const f of choisies) {
    const couleur = TEINTES[f.k], nom = SIGNAUX[f.k][0], enHaut = f.k === 'double_sommet' || f.k === 'tete_epaules';
    if (f.H) { // triangles : deux lignes qui se rapprochent
      const droite = ([a, b], y) => plus({ type: 'ligne', i1: a, p1: y[a], i2: f.t, p2: y[a] + (y[b] - y[a]) * (f.t - a) / (b - a), couleur });
      droite(f.H, h); droite(f.B, l);
      plus({ type: 'note', i1: f.t, p1: h[f.t], texte: nom, couleur, cote: 'haut' });
    } else if (f.pts.length > 1) { // creux ou sommets reliés en zigzag, puis la ligne à casser
      const y = enHaut ? h : l, points = [];
      f.pts.forEach((p, q) => {
        if (q) {
          let m = f.pts[q - 1] + 1;
          for (let i = m; i < p; i++) if (enHaut ? l[i] < l[m] : h[i] > h[m]) m = i;
          points.push([m, enHaut ? l[m] : h[m]]);
        }
        points.push([p, y[p]]);
      });
      points.push([f.t, c[f.t]]);
      plus({ type: 'chemin', points, i1: points[0][0], couleur, duree: 1100 });
      plus({ type: 'ligne', i1: f.pts[0], p1: f.cou, i2: f.t, couleur, pointille: true, epais: 1.4 });
      const m = f.pts[Math.floor(f.pts.length / 2)];
      plus({ type: 'note', i1: m, p1: y[m], texte: nom, couleur, cote: enHaut ? 'haut' : 'bas' });
    } else {
      plus({ type: 'ligne', i1: f.pts[0], p1: f.cou, i2: f.t, couleur, pointille: true, epais: 1.6 });
      plus({ type: 'note', i1: f.t, p1: f.cou, texte: nom, couleur, cote: f.k === 'support_casse' ? 'haut' : 'bas' });
    }
  }
  const proche = (liste, y, garde, trie) => liste.filter((i) => i >= depuis && garde(y[i])).sort((a, b) => trie(y[a], y[b]))[0];
  const S = proche(P.B, l, (p) => p < c[n], (a, b) => b - a), R = proche(P.H, h, (p) => p > c[n], (a, b) => a - b);
  if (S != null) plus({ type: 'ligne', i1: S, p1: l[S], i2: n, couleur: 'bleu', texte: n - S > 14 ? 'Support' : '', dessous: true, epais: 1.5 });
  if (R != null) plus({ type: 'ligne', i1: R, p1: h[R], i2: n, couleur: 'ambre', texte: n - R > 14 ? 'Plafond' : '', dessous: true, epais: 1.5 });
  return D;
}
