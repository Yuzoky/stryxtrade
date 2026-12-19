// Accueil : le Bitcoin en néon, l'humeur du marché, la liste en direct. Et la page des jetons « CTO ».
import { Courbe, prix, pourcent } from './courbe.js';
import * as X from './donnees.js';
import * as A from './compte.js';
import { h, icone, verre, logo, mini, attente, grand } from './ui.js';
import { aller, couleur, effets, entete, fie, panne, pastilles, prixVus } from './commun.js';

export function marche(E) {
  const toile = h('canvas', { role: 'img', 'aria-label': 'Cours du Bitcoin sur 7 jours' });
  const P = h('span.gros', '…'), V = h('b'), humeur = h('div.pile.humeur'), liste = h('div', attente());
  const champ = h('input', { type: 'search', placeholder: 'Chercher une crypto', 'aria-label': 'Chercher une crypto', oninput: () => peindre() });
  let tous = [], filtre = 'tout', lignes = new Map(), fini = false;

  E.append(
    h('section.heros', h('button', { onclick: () => aller('/crypto/BTC'), 'aria-label': 'Ouvrir le Bitcoin' }, h('div.ligne', h('h1', 'Bitcoin'), icone('droite')), h('div.prix', P, V)), toile),
    humeur,
    verre('section.feuille', {}, (L) => ({ haut: Math.min(26, L * .05) }), h('div.pile',
      h('label.recherche', icone('chercher'), champ),
      pastilles({ tout: 'Tout', favoris: 'Favoris', montent: 'Montent', baissent: 'Baissent' }, 'tout', (k) => { filtre = k; peindre(); }, 'Filtrer'),
      liste)));
  const c = new Courbe(toile, { axe: false, temps: false, volume: false, gestes: false, mode: 'neon', marge: 1.5, effets: effets() });

  const jour = (x) => x.prix / x.ouv - 1;
  const tete = (p, ouv) => { P.textContent = `${prix(p)} $`; V.textContent = `${pourcent(p / ouv - 1)} sur 24 h`; V.className = couleur(p / ouv - 1); };

  function rang(x) {
    const p = h('b', `${prix(x.prix)} $`), v = h('span', { class: couleur(jour(x)) }, pourcent(jour(x)));
    const r = h('button.rang', { onclick: () => aller('/crypto/' + x.s) }, logo(x), h('span.place', h('b', x.nom), h('span.pale', x.s)), mini(x.mini), h('span.d', p, v));
    r.dataset.s = x.s; lignes.set(x.s, { x, p, v }); yeux.observe(r); return r;
  }
  function peindre() {
    const q = champ.value.trim().toLowerCase(), fav = A.compte().favoris, grosses = tous.slice(0, 200);
    let l = tous;
    if (filtre === 'favoris') l = l.filter((x) => fav.includes(x.s));
    if (filtre === 'montent') l = grosses.filter((x) => jour(x) > 0).sort((a, b) => jour(b) - jour(a));
    if (filtre === 'baissent') l = grosses.filter((x) => jour(x) < 0).sort((a, b) => jour(a) - jour(b));
    if (q) l = l.filter((x) => x.nom.toLowerCase().includes(q) || x.s.toLowerCase().includes(q));
    yeux.disconnect(); vus.clear(); lignes = new Map(); liste.replaceChildren(...l.slice(0, 100).map(rang));
    if (!l.length && tous.length) liste.replaceChildren(h('div.attente', h('p', filtre === 'favoris' && !q ? 'Touche le cœur sur la page d’une crypto pour la retrouver ici.' : 'Aucune crypto trouvée.')));
  }

  // Le direct ne suit que les lignes visibles : peu de données sur le téléphone
  const vus = new Set();
  const yeux = new IntersectionObserver((l) => { for (const e of l) e.isIntersecting ? vus.add(e.target.dataset.s) : vus.delete(e.target.dataset.s); suivre(); });
  function suivre() {
    if (fini) return;
    const suivis = [...new Set(['BTC', ...vus])].filter((s) => tous.find((x) => x.s === s)?.direct).slice(0, 40);
    X.direct.suivre('marche', suivis.map(X.fluxPrix), recevoir);
  }
  function recevoir(d) {
    const s = d.s.slice(0, -4), p = +d.c, ouv = +d.o; prixVus.set(s, p);
    if (s === 'BTC') { tete(p, ouv); const b = c.bougies.at(-1); if (b) c.vivre({ ...b, c: p, h: Math.max(b.h, p), l: Math.min(b.l, p) }); }
    const l = lignes.get(s); if (!l || l.x.prix === p) return;
    l.p.className = p > l.x.prix ? 'eclat-h' : 'eclat-b'; setTimeout(() => { l.p.className = ''; }, 120);
    l.x.prix = p; l.x.ouv = ouv; l.p.textContent = `${prix(p)} $`; l.v.textContent = pourcent(p / ouv - 1); l.v.className = couleur(p / ouv - 1);
  }

  function charger() {
    liste.replaceChildren(attente());
    X.cryptos().then((l) => { if (fini) return; tous = l; l.forEach((x) => prixVus.set(x.s, x.prix)); const b = l.find((x) => x.s === 'BTC'); if (b) tete(b.prix, b.ouv); peindre(); suivre(); }).catch((e) => !fini && panne(liste, e, charger));
    X.bougies('BTC', '1h', 168).then((B) => !fini && c.charger(B, { visibles: B.length + 4 })).catch(() => {});
  }
  charger();
  Promise.all([X.humeur().catch(() => null), X.marche().catch(() => null)]).then(([u, m]) => {
    if (fini || !u) return;
    const n = u[0], mot = n < 25 ? 'Les gens ont très peur' : n < 45 ? 'Les gens ont peur' : n < 56 ? 'Les gens sont partagés' : n < 75 ? 'Les gens ont confiance' : 'Les gens s’emballent';
    humeur.append(h('div.ligne.bout', h('span', mot), h('b', `${n} sur 100`)), h('div.jauge', h('i', { style: { left: `${n}%` } })), m && h('p.pale', `Toutes les cryptos valent ${grand(m.cap)}. Le Bitcoin en pèse ${Math.round(m.btc * 100)} %.`), fie(() => ({ 'La peur ou la confiance': 'L’indice « Fear & Greed » d’alternative.me, publié une fois par jour : 0 = peur extrême, 100 = confiance extrême. Il dit l’humeur, pas la suite du prix.', 'Les prix': 'Binance en direct, et Kraken si Binance ne répond pas.', 'La valeur totale': 'CoinPaprika.' })));
  });
  return () => { fini = true; c.detruire(); yeux.disconnect(); X.direct.suivre('marche', []); };
}

export function cto(E) {
  const LISTES = { cto: X.reprises, nouveaux: X.nouveaux }, z = h('div');
  let quoi = 'cto', fini = false;
  const ligne = (x) => h('button.rang.trois', { onclick: () => aller(`/jeton/${encodeURIComponent(x.reseau)}/${encodeURIComponent(x.pool)}`) }, logo(x),
    h('span.place', h('b', x.nom), h('span.pale', { class: x.liquide < 5e4 ? 'baisse' : '' }, `${grand(x.liquide)} pour échanger`)),
    h('span.d', h('b', `${prix(x.prix)} $`), h('span', { class: couleur(x.j1) }, pourcent(x.j1 || 0, 0))));
  function charger() {
    const q = quoi; z.replaceChildren(attente('Je cherche les jetons…'));
    LISTES[q]().then((l) => { if (!fini && q === quoi) z.replaceChildren(...(l.length ? l.map(ligne) : [h('p.doux', 'Rien pour le moment.')])); }).catch((e) => !fini && panne(z, e, charger));
  }
  E.append(entete('CTO et nouveaux jetons'),
    h('p.avis.danger', { style: { marginTop: '14px' } }, 'La zone la plus dangereuse des cryptos. La plupart de ces jetons finissent à zéro. À regarder pour comprendre, pas pour y mettre de l’argent.'),
    verre('section.feuille', {}, { haut: 14 }, h('div.pile',
      pastilles({ cto: 'Repris par leur communauté', nouveaux: 'À la mode' }, 'cto', (k) => { quoi = k; charger(); }, 'Liste'),
      h('p.doux', '« CTO » veut dire « community takeover » : le créateur est parti, des acheteurs ont repris le jeton. Attention, cette « communauté » peut aussi être un groupe qui veut revendre plus cher.'), fie(() => ({ 'La liste CTO': 'Les reprises déclarées sur DexScreener. N’importe qui peut faire une demande : ce n’est pas une preuve de sérieux.', 'À la mode': 'Les jetons les plus regardés sur GeckoTerminal. Une place peut être gonflée par des robots.', 'Les prix et l’argent disponible': 'DexScreener et GeckoTerminal, qui lisent directement la blockchain.' })), z)));
  charger(); return () => { fini = true; };
}
