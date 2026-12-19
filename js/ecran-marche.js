// Accueil : le Bitcoin en néon, l'humeur du marché, la liste en direct. Et la page des jetons « CTO ».
import { Courbe, prix, pourcent } from './courbe.js';
import * as X from './donnees.js';
import * as A from './compte.js';
import { h, icone, verre, logo, mini, attente, grand, chargerLogos } from './ui.js';
import { aller, chiffre, couleur, effets, entete, fie, montant, panne, pastilles, prixVus } from './commun.js';
import { FAMILLES } from './marches.js';

const VEDETTES = { cryptos: ['BTC', 'Bitcoin'], matieres: ['xyz:GOLD', 'Or'], actions: ['xyz:NVDA', 'Nvidia'], indices: ['xyz:SP500', 'S&P 500'], monnaies: ['xyz:EUR', 'Euro'], taux: ['para:10Y', 'Taux américain 10 ans'], levier: ['xyz:TQQQ', 'Tech × 3'] };

export function marche(E, [choix]) {
  const famille = Object.hasOwn(VEDETTES, choix || '') ? choix : 'cryptos', crypto = famille === 'cryptos', [V1, nomV] = VEDETTES[famille];
  const toile = h('canvas', { role: 'img', 'aria-label': `Cours sur 7 jours : ${nomV}` });
  const P = h('span.gros', '…'), V = h('b'), humeur = h('div.pile.humeur'), liste = h('div', attente());
  const champ = h('input', { type: 'search', placeholder: crypto ? 'Chercher une crypto' : 'Chercher', 'aria-label': 'Chercher', oninput: () => peindre() });
  let tous = [], filtre = 'tout', lignes = new Map(), fini = false;

  E.append(
    h('div.familles', pastilles({ cryptos: 'Cryptos', ...FAMILLES }, famille, (k) => aller('/marche/' + k), 'Choisir un marché')),
    h('section.heros', h('button', { onclick: () => aller('/crypto/' + V1), 'aria-label': `Ouvrir : ${nomV}` }, h('div.ligne', h('h1', nomV), icone('droite')), h('div.prix', P, V)), toile),
    humeur,
    verre('section.feuille', {}, (L) => ({ haut: Math.min(26, L * .05) }), h('div.pile',
      h('label.recherche', icone('chercher'), champ),
      pastilles({ tout: 'Tout', favoris: 'Favoris', montent: 'Montent', baissent: 'Baissent' }, 'tout', (k) => { filtre = k; peindre(); }, 'Filtrer'),
      liste)));
  const c = new Courbe(toile, { axe: false, temps: false, volume: false, gestes: false, mode: 'neon', marge: 1.5, effets: effets() });
  const ficheV = () => tous.find((x) => x.s === V1);

  const jour = (x) => x.prix / x.ouv - 1;
  const tete = (p, ouv) => { P.textContent = montant(p, ficheV()); V.textContent = `${pourcent(p / ouv - 1)} sur 24 h`; V.className = couleur(p / ouv - 1); };

  function rang(x) {
    const p = h('b', montant(x.prix, x)), v = h('span', { class: couleur(jour(x)) }, pourcent(jour(x)));
    const courbe = h('span.petite', crypto ? mini(x.mini) : mini()); if (!crypto) X.petite(x.s, (m) => !fini && courbe.replaceChildren(mini(m)));
    const r = h('button.rang', { onclick: () => aller('/crypto/' + x.s) }, logo(x), h('span.place', h('b', x.nom), h('span.pale', x.quoi || x.s)), courbe, h('span.d', p, v));
    r.dataset.s = x.s; lignes.set(x.s, { x, p, v }); yeux.observe(r); return r;
  }
  function peindre() {
    const q = champ.value.trim().toLowerCase(), fav = A.compte().favoris, grosses = tous.slice(0, 200);
    let l = tous;
    if (filtre === 'favoris') l = l.filter((x) => fav.includes(x.s));
    if (filtre === 'montent') l = grosses.filter((x) => jour(x) > 0).sort((a, b) => jour(b) - jour(a));
    if (filtre === 'baissent') l = grosses.filter((x) => jour(x) < 0).sort((a, b) => jour(a) - jour(b));
    if (q) l = l.filter((x) => x.nom.toLowerCase().includes(q) || x.s.toLowerCase().includes(q) || x.quoi?.toLowerCase().includes(q));
    yeux.disconnect(); vus.clear(); X.oublierFile(); lignes = new Map(); liste.replaceChildren(...l.slice(0, 100).map(rang));
    if (!l.length && tous.length) liste.replaceChildren(h('div.attente', h('p', filtre === 'favoris' && !q ? 'Touche le cœur sur une page pour la retrouver ici.' : 'Rien trouvé ici. Regarde aussi dans les autres marchés, en haut.')));
  }

  // Le direct ne suit que les lignes visibles : peu de données sur le téléphone
  const vus = new Set();
  const yeux = new IntersectionObserver((l) => { for (const e of l) e.isIntersecting ? vus.add(e.target.dataset.s) : vus.delete(e.target.dataset.s); suivre(); });
  function suivre() {
    if (fini) return;
    const suivis = [...new Set([V1, ...vus])].filter((s) => tous.find((x) => x.s === s)?.direct).slice(0, 40);
    X.direct.suivre('marche', suivis.map(X.fluxPrix), recevoir);
  }
  function recevoir(d) {
    const s = d.s.slice(0, -4), p = +d.c, ouv = +d.o; prixVus.set(s, p);
    if (s === V1) { tete(p, ouv); const b = c.bougies.at(-1); if (b) c.vivre({ ...b, c: p, h: Math.max(b.h, p), l: Math.min(b.l, p) }); }
    const l = lignes.get(s); if (!l || l.x.prix === p) return;
    l.p.className = p > l.x.prix ? 'eclat-h' : 'eclat-b'; setTimeout(() => { l.p.className = ''; }, 120);
    l.x.prix = p; l.x.ouv = ouv; l.p.textContent = montant(p, l.x); l.v.textContent = pourcent(p / ouv - 1); l.v.className = couleur(p / ouv - 1);
  }

  function charger() {
    liste.replaceChildren(attente());
    (crypto ? X.cryptos() : Promise.all([X.marches(), chargerLogos().catch(() => {})]).then(([l]) => l.filter((x) => x.famille === famille))).then((l) => { if (fini) return; tous = l; l.forEach((x) => prixVus.set(x.s, x.prix)); const b = l.find((x) => x.s === V1); if (b) tete(b.prix, b.ouv); peindre(); suivre(); }).catch((e) => !fini && panne(liste, e, charger));
    X.bougies(V1, '1h', 168).then((B) => !fini && c.charger(B, { visibles: B.length + 4 })).catch(() => {});
  }
  charger();
  if (famille === 'actions') humeur.append(h('button.bouton', { onclick: () => aller('/avis/france') }, 'Société Générale, LVMH, Total : les avis'));
  if (!crypto) humeur.append(h('p.pale', { taux: 'Ce sont des taux d’intérêt, pas des choses qu’on achète, sauf « Obligations longues », qui est un fonds. Quand ils montent, la bourse, l’or et les cryptos ont souvent plus de mal.', levier: 'Ces fonds multiplient chaque mouvement du jour, dans les deux sens. Ils s’usent avec le temps et peuvent presque tout perdre.' }[famille] || 'La bourse ferme la nuit et le week-end. Ces prix continuent quand même : ils viennent de contrats échangés jour et nuit, qui suivent le vrai prix de très près.'), fie(() => ({ 'Les prix': 'Hyperliquid, une plateforme publique, en direct. Un prix à plus de 3 % de son prix de référence n’est pas affiché.', 'Attention': 'La nuit et le week-end, ces prix peuvent s’éloigner un peu de celui qui sera affiché à la réouverture de la bourse.', 'Les petites courbes': 'Les 7 derniers jours.' })));
  if (crypto) Promise.all([X.humeur().catch(() => null), X.marche().catch(() => null)]).then(([u, m]) => {
    if (fini || !u) return;
    const n = u[0], mot = n < 25 ? 'Les gens ont très peur' : n < 45 ? 'Les gens ont peur' : n < 56 ? 'Les gens sont partagés' : n < 75 ? 'Les gens ont confiance' : 'Les gens s’emballent';
    humeur.append(h('div.ligne.bout', h('span', mot), h('b', `${n} sur 100`)), h('div.jauge', h('i', { style: { left: `${n}%` } })), m && h('p.pale', `Toutes les cryptos valent ${grand(m.cap)}. Le Bitcoin en pèse ${Math.round(m.btc * 100)} %.`), fie(() => ({ 'La peur ou la confiance': 'L’indice « Fear & Greed » d’alternative.me, publié une fois par jour : 0 = peur extrême, 100 = confiance extrême. Il dit l’humeur, pas la suite du prix.', 'Les prix': 'Binance en direct, et Kraken si Binance ne répond pas.', 'La valeur totale': 'CoinPaprika.' })));
  });
  return () => { fini = true; c.detruire(); yeux.disconnect(); X.oublierFile(); X.direct.suivre('marche', []); };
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
