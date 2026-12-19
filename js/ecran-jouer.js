// Le compte, les paris en argent FICTIF sur les vrais prix, et le jeu « devine la suite ».
import { Courbe, prix, pourcent } from './courbe.js';
import * as X from './donnees.js';
import * as A from './compte.js';
import { h, icone, verre, avatar, dire, fenetre, argent } from './ui.js';
import { couleur, effets, entete, faits, montant, pastilles, prixVus, rafraichir, surCent } from './commun.js';
import { ficheMarche } from './marches.js';

const prixDe = (s) => prixVus.get(s), FRAIS_TOTAL = 2 * (A.FRAIS + A.GLISSE);

export function fenetreCompte(apres) {
  const C = A.compte(), existe = !!C.pseudo; let image = C.avatar, depart = C.depart;
  const nom = h('input', { value: C.pseudo, maxLength: 18, placeholder: 'Ton pseudo', 'aria-label': 'Pseudo', autocomplete: 'off' }), rangee = h('div.ligne.bout');
  const peindre = () => rangee.replaceChildren(...Array.from({ length: 6 }, (_, i) => h('button.visage', { class: i === image ? 'actif' : '', 'aria-label': `Image ${i + 1}`, 'aria-pressed': String(i === image), onclick: () => { image = i; peindre(); } }, avatar(i, 44))));
  peindre();
  const valider = () => {
    if (existe) { C.pseudo = nom.value.trim().slice(0, 18) || C.pseudo; C.avatar = image; A.garder(); } else A.creer(nom.value, image, depart);
    f.close(); dire(existe ? 'Compte enregistré' : `Bienvenue ${A.compte().pseudo}, voici ${argent(depart)} fictifs`); apres?.();
  };
  const f = fenetre(h('div.pile', h('label.recherche', nom), rangee,
    !existe && h('div.champ', h('span.doux', 'Argent fictif au départ'), pastilles({ 1000: '1 000 $', 10000: '10 000 $', 50000: '50 000 $' }, String(depart), (k) => { depart = +k; }, 'Départ'), h('p.pale', 'C’est une somme limitée. Si tu perds tout, tu recommences, et l’appli s’en souvient.')),
    h('button.bouton.blanc.plein', { onclick: valider }, existe ? 'Enregistrer' : 'Créer mon compte'), h('p.pale', 'Pas de mot de passe ni d’adresse : ton compte reste sur cet appareil.')), existe ? 'Mon compte' : 'Créer mon compte');
}

/** Choisir sa mise, sa durée, son stop. x = { s, nom } ; sens : 1 hausse, −1 baisse. */
export function fenetrePari(x, sens, lirePrix) {
  const C = A.compte(); if (!C.pseudo) return fenetreCompte(() => fenetrePari(x, sens, lirePrix));
  if (C.argent < A.MIN) return dire('Il ne te reste plus assez d’argent fictif. Ferme un pari ou recommence.');
  const total = A.bilan(prixDe).total; let mise = Math.max(A.MIN, Math.round(C.argent * .05)), heures = 0, stop = 0, but = 0;
  const champ = h('input.somme', { type: 'text', inputMode: 'decimal', value: mise, 'aria-label': 'Mise en dollars fictifs' }), glisse = h('input', { type: 'range', min: 0, max: 100, value: 5, 'aria-label': 'Part de ton argent' }), resume = h('div');
  const ok = h('button.bouton.plein', { class: sens > 0 ? 'vert' : 'rouge', onclick: lancer }, sens > 0 ? 'Parier sur la hausse' : 'Parier sur la baisse');
  function peindre() {
    const perte = mise * (stop / 100 + FRAIS_TOTAL), gain = mise * (but / 100 - FRAIS_TOTAL); ok.disabled = !(mise >= A.MIN && mise <= C.argent);
    resume.replaceChildren(faits([['Prix maintenant', montant(lirePrix(), ficheMarche(x.s))], ['Frais, aller et retour', argent(mise * FRAIS_TOTAL)],
      stop && ['Si le stop est touché', `${argent(-perte)} (${(perte / total * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % de ton argent)`], but && ['Si l’objectif est atteint', argent(gain, true)], stop && but && ['Paris à gagner pour ne pas perdre', surCent(A.reussiteMini(gain, perte))]]));
  }
  champ.oninput = () => { mise = +champ.value.replace(/[^\d.,]/g, '').replace(',', '.') || 0; glisse.value = Math.round(mise / C.argent * 100); peindre(); };
  glisse.oninput = () => { mise = Math.floor(C.argent * glisse.value / 100); champ.value = mise; peindre(); };
  function lancer() {
    try {
      const p = lirePrix(); if (!C.btc && prixDe('BTC')) C.btc = prixDe('BTC');
      A.ouvrir({ s: x.s, nom: x.nom, sens, mise, prix: p, stop: stop ? p * (1 - sens * stop / 100) : null, but: but ? p * (1 + sens * but / 100) : null, fin: heures ? Date.now() + heures * 36e5 : null });
      d.close(); dire(`Pari lancé : ${argent(mise)} fictifs`);
    } catch (e) { dire(e.message); }
  }
  const pas = (texte, choix, f) => h('div.champ', h('span.doux', texte), pastilles(choix, '0', f, texte));
  const d = fenetre(h('div.pile', h('div.champ', h('span.doux', `Ta mise, sur ${argent(C.argent)} fictifs`), champ, glisse),
    pas('Fermer le pari', { 0: 'Quand je veux', 1: 'Dans 1 heure', 24: 'Dans 24 heures', 168: 'Dans 7 jours' }, (k) => { heures = +k; }),
    pas('Stop : fermer tout seul si je me trompe de', { 0: 'Aucun', 2: '2 %', 5: '5 %', 10: '10 %', 20: '20 %' }, (k) => { stop = +k; peindre(); }),
    pas('Objectif : fermer tout seul si j’ai raison de', { 0: 'Aucun', 5: '5 %', 10: '10 %', 20: '20 %', 40: '40 %' }, (k) => { but = +k; peindre(); }),
    resume, ok, h('p.pale', 'Argent fictif, vrais prix. Rien n’est acheté pour de vrai.')), `${x.nom} : ${sens > 0 ? 'ça va monter' : 'ça va baisser'}`);
  peindre();
}

export function jouer(E) {
  const C = A.compte();
  if (!C.pseudo) {
    E.append(entete('Jouer sans rien risquer'), verre('section.feuille', {}, { haut: 12 }, h('div.pile', h('p', 'Tu reçois une somme limitée d’argent fictif. Tu paries sur les vrais prix, en direct, avec des frais comme en vrai.'), h('button.bouton.blanc.plein', { onclick: () => fenetreCompte(rafraichir) }, 'Créer mon compte'))));
    return undefined;
  }
  const T = h('span.gros'), G = h('b'), bilan = h('div'), ouverts = h('div'), finis = h('div'), toile = h('canvas', { role: 'img', 'aria-label': 'Ton argent au fil des paris' });
  const c = new Courbe(toile, { axe: false, temps: false, volume: false, gestes: false, mode: 'neon', marge: 1.5, effets: effets() });
  const recommencer = () => { const f = fenetre(h('div.pile', h('p', `Tes paris seront effacés et tu repartiras avec ${argent(C.depart)} fictifs. L’appli comptera une fois de plus.`), h('button.bouton.rouge.plein', { onclick: () => { A.recommencer(); f.close(); } }, 'Oui, recommencer')), 'Recommencer à zéro ?'); };
  E.append(h('section.heros', h('h1', C.pseudo), h('div.prix', T, G), toile),
    h('div.large', verre('section.feuille', {}, { haut: 14 }, h('div.pile', h('h2', 'Paris en cours'), ouverts, h('h2', 'Paris finis'), finis)), verre('section.feuille', {}, { haut: 10 }, h('div.pile', h('h2', 'Ton bilan'), bilan, h('button.bouton.plein', { onclick: recommencer }, 'Recommencer à zéro')))));

  const ligne = (p, sous, ...droite) => h('div.rang.trois', h('span.logo', { class: p.sens > 0 ? 'monte' : 'descend' }, icone(p.sens > 0 ? 'haut' : 'bas')), h('span.place', h('b', p.nom || p.s), h('span.pale', sous)), h('span.ligne', ...droite));
  function fermer(p) { const f = A.fermer(p.id, prixDe(p.s)); dire(f ? `Pari fermé : ${argent(f.gain, true)} fictifs` : 'Le prix n’est pas encore arrivé.'); }
  function ouvert(p) {
    const q = prixDe(p.s), gain = q ? A.valeur(p, q) - p.mise : 0, fin = p.fin ? `, fin ${new Date(p.fin).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : '';
    return ligne(p, `${p.sens > 0 ? 'Hausse' : 'Baisse'} depuis ${montant(p.entree, ficheMarche(p.s))}${fin}`, h('span.d', h('b', { class: couleur(gain) }, q ? argent(gain, true) : '…'), h('span.pale', `mise ${argent(p.mise)}`)), h('button.case', { 'aria-label': `Fermer le pari ${p.nom}`, onclick: () => fermer(p) }, icone('fermer')));
  }
  function chiffres() {
    const b = A.bilan(prixDe); T.textContent = argent(b.total); G.textContent = `${pourcent(b.gain)} depuis le début`; G.className = couleur(b.gain);
    bilan.replaceChildren(faits([['Argent disponible', argent(b.argent)], ['Paris gagnés', b.finis ? `${b.gagnes} sur ${b.finis}` : 'aucun fini'], ['Frais déjà payés', argent(b.frais)], b.btc != null && ['Si tu avais juste gardé du Bitcoin', pourcent(b.btc)], C.recommence > 0 && ['Recommencé', `${C.recommence} fois`]]));
    if (!ouverts.contains(document.activeElement)) ouverts.replaceChildren(...(C.positions.length ? C.positions.map(ouvert) : [h('p.doux', 'Ouvre une crypto, l’or ou une action, et choisis « ça va monter » ou « ça va baisser ».')]));
  }
  function tout() {
    ouverts.replaceChildren(); chiffres();
    finis.replaceChildren(...(C.passe.length ? C.passe.slice(0, 30).map((p) => ligne(p, `${p.raison}, ${new Date(p.ferme).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`, h('span.d', h('b', { class: couleur(p.gain) }, argent(p.gain, true))))) : [h('p.doux', 'Rien de fini pour le moment.')]));
    let x = C.depart; const pts = [x, x, ...[...C.passe].reverse().map((p) => (x += p.gain)), A.bilan(prixDe).total]; c.charger(pts.map((v, t) => ({ t, o: v, h: v, l: v, c: v, v: 0 })), { visibles: pts.length + 1 });
  }
  tout(); const rythme = setInterval(chiffres, 1000); addEventListener('compte', tout);
  return () => { clearInterval(rythme); c.detruire(); removeEventListener('compte', tout); };
}

const AVANT = 90, APRES = 10, CIBLES = 'BTC ETH SOL XRP ADA DOGE LTC LINK AVAX DOT BNB TRX ATOM XLM UNI AAVE NEAR ETC FIL ALGO'.split(' ');
export function entrainement(E) {
  const C = A.compte(), toile = h('canvas', { role: 'img', 'aria-label': 'Courbe mystère' }), c = new Courbe(toile, { effets: effets(), temps: false, marge: APRES + 1 }), texte = h('p'), boutons = h('div.deux'), score = h('p.doux'); let q, fini = false;
  E.append(entete('Devine la suite', 'Une vraie courbe du passé. Dix jours plus tard, plus haut ou plus bas ?'), verre('section.cadre', {}, { bas: 10 }, toile), h('div.pile', { style: { marginTop: '16px' } }, texte, boutons, score));
  const points = () => { const e = C.entrainement; score.textContent = e.total ? `${e.bons} bonnes réponses sur ${e.total}. En répondant toujours « plus bas », tu en aurais ${e.toujoursBas}.` : ''; };
  async function nouvelle() {
    texte.textContent = 'Je choisis une courbe…'; boutons.replaceChildren(); points();
    try {
      const s = CIBLES[Math.floor(Math.random() * CIBLES.length)], B = await X.bougies(s, '1d', 1000); if (fini) return;
      const i = AVANT + Math.floor(Math.random() * (B.length - AVANT - APRES - 2)), k = 100 / B[i].c, ramener = (b) => ({ t: b.t, o: b.o * k, h: b.h * k, l: b.l * k, c: b.c * k, v: b.v });
      q = { s, quand: B[i].t, suite: B.slice(i + 1, i + 1 + APRES).map(ramener) }; c.dessiner([]); c.charger(B.slice(i - AVANT + 1, i + 1).map(ramener), { visibles: AVANT + APRES + 2 });
      texte.textContent = 'Le nom et la date sont cachés. Le prix est ramené à 100.';
      boutons.replaceChildren(h('button.bouton.vert', { onclick: () => repondre(1) }, icone('haut'), 'Plus haut'), h('button.bouton.rouge', { onclick: () => repondre(-1) }, icone('bas'), 'Plus bas'));
    } catch (e) { if (!fini) { texte.textContent = `La courbe n’arrive pas (${e.message}).`; boutons.replaceChildren(h('button.bouton', { onclick: nouvelle }, 'Réessayer')); } }
  }
  async function repondre(sens) {
    boutons.replaceChildren();
    for (const b of q.suite) { await new Promise((r) => setTimeout(r, effets() ? 190 : 0)); if (fini) return; c.droite--; c.vivre(b); }
    const r = q.suite.at(-1).c / 100 - 1, bon = r * sens > 0, e = C.entrainement; e.total++; if (bon) e.bons++; if (r < 0) e.toujoursBas++; A.garder(); points();
    c.dessiner([{ type: 'note', i1: AVANT - 1, p1: 100, texte: sens > 0 ? 'Tu as dit plus haut' : 'Tu as dit plus bas', couleur: 'blanc', cote: sens > 0 ? 'haut' : 'bas' }, { type: 'point', i1: AVANT + APRES - 1, p1: 100 * (1 + r), couleur: r > 0 ? 'vert' : 'rose' }]);
    texte.replaceChildren(h('b', { class: bon ? 'hausse' : 'baisse' }, bon ? 'Bien vu. ' : 'Raté. '), `C’était ${q.s}, le ${new Date(q.quand).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} : ${pourcent(r)} en dix jours.`);
    boutons.replaceChildren(h('button.bouton.blanc.entier', { onclick: nouvelle }, 'Une autre'));
  }
  nouvelle(); return () => { fini = true; c.detruire(); };
}
