// Le compte : pseudo, argent FICTIF limité, paris sur les vrais prix. Tout reste sur l'appareil ; aucun vrai argent, jamais.
export const FRAIS = .001, GLISSE = .0005, MIN = 10; // 0,1 % de frais et 0,05 % d'écart de prix, à l'ouverture et à la fermeture
const CLE = 'compte'; let C, changer = () => {};
export const quandChange = (f) => { changer = f; };
const neuf = () => ({ v: 1, pseudo: '', avatar: 0, depart: 10000, argent: 10000, ne: Date.now(), positions: [], passe: [], recommence: 0, btc: null, lecons: {}, entrainement: { bons: 0, total: 0, toujoursBas: 0 }, favoris: ['BTC', 'ETH', 'SOL'], previsions: [] });
export function charger() { let l = null; try { l = JSON.parse(localStorage.getItem(CLE)); } catch { /* abîmé : compte neuf */ } C = { ...neuf(), ...(l && typeof l === 'object' && l.v === 1 ? l : {}) }; return C; }
export const compte = () => C ?? charger();
export function garder() {
  const ecrire = () => localStorage.setItem(CLE, JSON.stringify(C));
  try { ecrire(); } catch { try { Object.keys(localStorage).filter((k) => k.startsWith('g:')).forEach((k) => localStorage.removeItem(k)); ecrire(); } catch { /* stockage interdit : on garde en mémoire */ } } // le compte passe avant tout le reste
  changer();
}
export const creer = (pseudo, avatar, depart) => { C = { ...compte(), pseudo: String(pseudo).trim().slice(0, 18) || 'Trader', avatar, depart, argent: depart, positions: [], passe: [], ne: Date.now(), btc: null }; garder(); };
export function recommencer() { Object.assign(C, { argent: C.depart, positions: [], passe: [], ne: Date.now(), btc: null, recommence: C.recommence + 1 }); garder(); }

/** Ce que vaut un pari si on le ferme maintenant, frais de sortie compris. sens : 1 = ça monte, −1 = ça baisse. Jamais moins que 0. */
export const valeur = (p, prix) => Math.max(0, p.net * (1 + p.sens * (prix * (1 - p.sens * GLISSE) / p.entree - 1)) * (1 - FRAIS));
export function ouvrir({ s, nom, sens, mise, prix, stop = null, but = null, fin = null }, quand = Date.now()) {
  if (!(prix > 0)) throw new Error('Le prix n’est pas encore arrivé.'); if (!(mise >= MIN)) throw new Error(`Il faut miser au moins ${MIN} $ fictifs.`); if (mise > C.argent + 1e-9) throw new Error('Tu n’as pas assez d’argent fictif.');
  if (stop != null && sens * (prix - stop) <= 0) throw new Error(sens > 0 ? 'Le stop doit être sous le prix.' : 'Le stop doit être au-dessus du prix.'); if (but != null && sens * (but - prix) <= 0) throw new Error(sens > 0 ? 'L’objectif doit être au-dessus du prix.' : 'L’objectif doit être sous le prix.');
  const p = { id: quand.toString(36) + C.positions.length, s, nom, sens, mise, net: mise * (1 - FRAIS), entree: prix * (1 + sens * GLISSE), quand, vu: quand, stop, but, fin }; C.argent -= mise; C.positions.push(p); garder(); return p;
}
export function fermer(id, prix, raison = 'fermé par toi', quand = Date.now()) {
  const i = C.positions.findIndex((p) => p.id === id); if (i < 0 || !(prix > 0)) return null; const [p] = C.positions.splice(i, 1), recu = valeur(p, prix);
  C.argent += recu; const f = { ...p, sortie: prix, recu, gain: recu - p.mise, ferme: quand, raison }; C.passe.unshift(f); C.passe.length = Math.min(C.passe.length, 300); garder(); return f;
}
/** Prix en direct : stop, objectif ou fin atteints ? */
export function surveiller(s, prix, quand = Date.now()) { return C.positions.filter((p) => p.s === s).map((p) => p.fin && quand >= p.fin ? fermer(p.id, prix, 'durée finie', quand) : p.stop != null && p.sens * (prix - p.stop) <= 0 ? fermer(p.id, prix, 'stop touché', quand) : p.but != null && p.sens * (prix - p.but) >= 0 ? fermer(p.id, p.but, 'objectif atteint', quand) : null).filter(Boolean); }
/** Ce qui s'est passé pendant que l'appli était fermée. Si le stop et l'objectif sont dans la même bougie, on compte le stop. */
export function rattraper(p, bougies) {
  for (const b of bougies) {
    if (b.t < p.vu - 36e5) continue; if (p.fin && b.t >= p.fin) return fermer(p.id, b.o, 'durée finie', p.fin); if (b.t < p.vu) continue;
    const pire = p.sens > 0 ? b.l : b.h, mieux = p.sens > 0 ? b.h : b.l; if (p.stop != null && p.sens * (pire - p.stop) <= 0) return fermer(p.id, p.sens * (b.o - p.stop) < 0 ? b.o : p.stop, 'stop touché', b.t); if (p.but != null && p.sens * (mieux - p.but) >= 0) return fermer(p.id, p.but, 'objectif atteint', b.t);
  }
  p.vu = Date.now(); return null;
}
export function bilan(prixDe) {
  const enjeu = C.positions.reduce((t, p) => t + valeur(p, prixDe(p.s) || p.entree), 0), total = C.argent + enjeu, gagnes = C.passe.filter((p) => p.gain > 0).length; let creux = 0, haut = C.depart, x = C.depart;
  for (const p of [...C.passe].reverse()) { x += p.gain; haut = Math.max(haut, x); creux = Math.max(creux, 1 - x / haut); }
  return { total, enjeu, argent: C.argent, gain: total / C.depart - 1, gagnes, finis: C.passe.length, chute: creux, frais: [...C.passe, ...C.positions].reduce((t, p) => t + p.mise * FRAIS + (p.recu ?? 0) * FRAIS, 0), btc: C.btc && prixDe('BTC') ? prixDe('BTC') / C.btc - 1 : null };
}
/** Mise conseillée pour ne perdre que « risque » (1 % par défaut) de son argent si le stop est touché. */
export const miseRaisonnable = (total, prix, stop, risque = .01) => { const perte = Math.abs(prix - stop) / prix + 2 * (FRAIS + GLISSE); return Math.min(total, total * risque / perte); };
export const reussiteMini = (gain, perte) => perte / (gain + perte);
