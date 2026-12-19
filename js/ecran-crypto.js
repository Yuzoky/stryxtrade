// La page d'une crypto : grande courbe en direct, figures dessinées, suite probable, et bouton pour parier (argent fictif).
import { Courbe, prix, pourcent } from './courbe.js';
import * as X from './donnees.js';
import * as A from './compte.js';
import { h, icone, verre, logo, dire, grand, argent, chargerLogos } from './ui.js';
import { chargerLongs, methode, mouvement, point } from './conseil.js';
import { aller, chiffre, couleur, effets, faits, fie, montant, pastilles, prixVus, surCent } from './commun.js';
import { estMarche, ficheMarche } from './marches.js';
import { avisSur, chargerAvis, explique, unAvis, uneRegle } from './ecran-avis.js';
import { SIGNAUX, verdict } from './mots.js';
import { chargerModele, M } from './modele.js';
import { ressemblants, histoires, zone, SUITE } from './suite.js';
import { signaux, moyenne } from './signaux.js';
import { dessins } from './analyse.js';
import { fenetrePari } from './ecran-jouer.js';

const age = (j) => (j < 1 ? `${Math.max(1, Math.round(j * 24))} heures` : j < 60 ? `${Math.round(j)} jours` : `${Math.round(j / 30)} mois`);
const MESURES = {}; const chargerMesures = async (f) => (MESURES[f] ??= await (await fetch(f)).json());
const SUJETS = { BTC: ['btc', 'cryptos'], ETH: ['eth', 'cryptos'], SOL: ['sol', 'cryptos'] };
const bloc = (titre, ...x) => verre('section.feuille', {}, { haut: 10 }, h('div.pile', h('h2', titre), ...x));

export function crypto(E, [a, pool]) {
  const jeton = !!pool, sigle = jeton ? null : estMarche(a) ? a : String(a || 'BTC').toUpperCase(), fiche = jeton ? null : ficheMarche(sigle), durees = jeton ? { '15m': '15 min', '1h': '1 h', '4h': '4 h', '1d': '1 jour' } : X.DUREES;
  let duree = jeton ? '1h' : fiche ? '4h' : '1d', suite = null, B = [], info = fiche || { s: sigle, nom: sigle || 'Jeton', logo: '' }, mesures = null, demande = 0, fini = false;
  const voir = { dessins: true, suite: true, moyennes: false, neon: localStorage.getItem('mode') === 'neon' };

  const toile = h('canvas', { role: 'img', 'aria-label': 'Courbe du prix' }), P = h('span.gros', '…'), V = h('b'), lecture = h('div.lecture'), titre = h('h1', info.nom), image = h('span'), cote = h('div');
  const coeur = h('button.case', { 'aria-label': 'Favori', onclick: () => { const f = A.compte().favoris, i = f.indexOf(sigle); if (i < 0) f.push(sigle); else f.splice(i, 1); A.garder(); marquer(); } }, icone('coeur'));
  const marquer = () => { const oui = A.compte().favoris.includes(sigle); coeur.classList.toggle('aime', oui); coeur.setAttribute('aria-pressed', String(oui)); };
  marquer();

  const c = new Courbe(toile, { mode: voir.neon ? 'neon' : '', effets: effets(), marge: 8, ecrire: (p) => chiffre(p, fiche) });
  const jours = () => duree === '1d' || duree === '1w';
  c.sur('viser', (b) => {
    if (!b) return lecture.replaceChildren(h('span', voir.suite && suite ? 'À droite : les suites possibles et leur chance.' : 'Garde le doigt appuyé pour lire une bougie.'));
    const quand = new Date(b.t).toLocaleString('fr-FR', jours() ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    lecture.replaceChildren(h('span', quand), h('span', `Haut ${chiffre(b.h, fiche)}`), h('span', `Bas ${chiffre(b.l, fiche)}`), h('span', `Fin ${chiffre(b.c, fiche)}`), h('span', { class: couleur(b.c - b.o) }, pourcent(b.c / b.o - 1)));
  });

  const choixDuree = h('div.place');
  const poserDuree = () => choixDuree.replaceChildren(pastilles(durees, duree, (k) => { duree = k; charger(); }, 'Durée d’une bougie'));
  poserDuree();
  function bascule(k, texte, ic) {
    const b = h('button.pastille', { onclick: () => { voir[k] = !voir[k]; peindre(); if (k === 'neon') { localStorage.setItem('mode', voir.neon ? 'neon' : 'bougies'); c.o.mode = voir.neon ? 'neon' : ''; c.demander(); } else decorer(true); } }, icone(ic), texte);
    const peindre = () => { b.classList.toggle('actif', voir[k]); b.setAttribute('aria-pressed', String(voir[k])); }; peindre(); return b;
  }
  const parier = (sens) => (B.length ? fenetrePari(info, sens, () => prixVus.get(sigle) || B.at(-1).c) : dire('Le prix arrive, une seconde.'));

  E.append(
    h('div.ligne', h('button.case', { 'aria-label': 'Retour', onclick: () => (history.length > 1 ? history.back() : aller('/marche')) }, icone('retour')), image, h('div.place', titre), sigle && coeur),
    h('div.prix', P, V), fiche ? h('p.doux', { style: { marginTop: '6px' } }, fiche.quoi) : '',
    h('div.large', h('div',
      verre('section.cadre', {}, (L) => ({ haut: Math.min(14, L * .02), bas: Math.min(18, L * .03) }),
        h('div.outils', choixDuree), toile, lecture,
        h('div.outils', h('div.pastilles.libre', bascule('neon', 'Néon', 'marche'), bascule('dessins', 'Figures', 'crayon'), bascule('suite', 'La suite', 'avenir'), bascule('moyennes', 'Moyennes', 'moyennes')))),
      sigle && h('div.deux.colle', h('button.bouton.vert', { onclick: () => parier(1) }, icone('haut'), 'Ça va monter'), h('button.bouton.rouge', { onclick: () => parier(-1) }, icone('bas'), 'Ça va baisser'))), cote));
  c.ecoutes.viser(null);

  function tete(p, ouv) {
    P.textContent = montant(p, fiche); document.title = `${montant(p, fiche)} ${info.nom}`;
    if (ouv) { V.textContent = `${pourcent(p / ouv - 1)} sur 24 h`; V.className = couleur(p / ouv - 1); }
  }
  function decorer(animer) {
    const D = voir.dessins && B.length > 40 ? dessins(B) : [], n = B.length - 1;
    for (const p of sigle ? A.compte().positions.filter((x) => x.s === sigle) : []) {
      const i = Math.max(0, B.findLastIndex((b) => b.t <= p.quand)), trait = (y, texte, couleur2) => D.push({ type: 'ligne', i1: i, p1: y, i2: n, couleur: couleur2, pointille: true, texte, epais: 1.3 });
      D.push({ type: 'note', i1: i, p1: p.entree, texte: p.sens > 0 ? 'Ton pari : hausse' : 'Ton pari : baisse', couleur: 'blanc', cote: p.sens > 0 ? 'bas' : 'haut' });
      if (p.stop) trait(p.stop, 'Stop', 'rose'); if (p.but) trait(p.but, 'Objectif', 'vert');
    }
    c.dessiner(D, { animer });
    const f = B.map((b) => b.c); c.lignes = voir.moyennes ? [{ valeurs: moyenne(f, 50), couleur: '#7f9bff' }, { valeurs: moyenne(f, 200), couleur: '#ffc060' }] : [];
    const t = voir.suite && suite; c.prevoir(t ? dessinSuite() : null);
    if (animer && c.L) { const avant = Math.min(95, Math.round(c.L / 6.5)); c.largeur = Math.min(26, (c.L - c.axeL) / (avant + (t ? 32 : 6))); c.droite = t ? 31 : 5; }
    c.demander(); c.ecoutes.viser(null);
  }

  /** Prépare la suite possible : les vrais moments du passé qui ressemblent le plus à la courbe affichée. */
  async function prevoir(moi) {
    const finies = B.slice(0, -1), mesure = mesures?.[duree]; suite = null; if (!mesure) return;
    const autres = await Promise.all((fiche ? ['xyz:GOLD', 'xyz:SP500', 'xyz:CL'] : ['BTC', 'ETH']).filter((x) => x !== sigle).map((x) => X.bougies(x, duree, 1000).then((b) => ({ nom: ficheMarche(x)?.nom || x, B: b.slice(0, -1) })).catch(() => null))); if (fini || moi !== demande) return;
    const R = ressemblants(finies, [{ nom: fiche?.nom || sigle || info.nom, B: finies }, ...autres.filter(Boolean)]); if (R) suite = { R, H: histoires(R), mesure };
  }
  /** Chance que ça monte : mesurée sur le passé (tests/mesurer-suite.mjs). Rien si on a trop peu de périodes pour le savoir. */
  const chance = () => { const { H, mesure: m } = suite; return m.epoques < 50 ? null : m.chance.base + m.chance.poids * H.montent / H.total; };
  function dessinSuite() {
    const p = B.at(-1).c, { R, H, mesure } = suite, p1 = chance(), chemin = (m) => m.chemin.map((x) => x * p);
    const histoire = (m, sens, nb) => m && { prix: chemin(m), sens, fort: true, couleur: sens > 0 ? '#1cf2a4' : '#ff5c80', texte: `${sens > 0 ? 'Monte' : 'Baisse'}${nb == null ? '' : ` : ${surCent(nb)}`}` };
    const l = [histoire(H.monte, 1, p1), histoire(H.baisse, -1, p1 == null ? null : 1 - p1)].filter(Boolean);
    return { bandes: zone(p, R.agite, mesure.z), fantomes: R.moments.map(chemin), histoires: l };
  }

  const trouver = jeton ? Promise.all([X.reprises().catch(() => []), X.nouveaux().catch(() => [])]).then((l) => l.flat().find((x) => x.pool === pool)) : (fiche ? Promise.all([X.marches(), chargerLogos().catch(() => {})]).then(([l]) => l) : X.cryptos()).then((l) => l.find((x) => x.s === sigle));
  async function charger() {
    const moi = ++demande; lecture.replaceChildren(h('span', 'Je charge la courbe…')); X.direct.suivre('crypto', []);
    try {
      const [b, , m] = await Promise.all([jeton ? trouver.catch(() => null).then((x) => X.bougiesJeton(a, pool, duree, x?.adresse)) : X.bougies(sigle, duree, 1000), chargerModele(), chargerMesures(fiche ? 'suite-marches.json' : 'suite.json'), chargerAvis()]); mesures = m;
      if (fini || moi !== demande) return; if (!b.length) throw new Error('aucune bougie'); B = b; await prevoir(moi).catch(() => {}); if (fini || moi !== demande) return;
    } catch (e) {
      if (!fini && moi === demande) lecture.replaceChildren(h('span', `Cette courbe n’arrive pas (${e.message}).`), h('button.lien', { onclick: charger }, 'Réessayer')); return;
    }
    c.charger(B); if (!jeton) { prixVus.set(sigle, B.at(-1).c); tete(B.at(-1).c); } decorer(true); raconter().catch(() => {});
    if (sigle) X.direct.suivre('crypto', [X.fluxBougie(sigle, duree), X.fluxPrix(sigle)], (d) => {
      if (d.e === 'kline') { if (d.k.i !== duree) return; const avant = B.length; c.vivre(X.lireBougie(d)); if (B.length !== avant) { const moi = demande; prevoir(moi).then(() => { if (moi === demande) { decorer(false); raconter().catch(() => {}); } }); } } else { prixVus.set(sigle, +d.c); tete(+d.c, +d.o); }
    });
  }

  function blocSuite() {
    if (!suite) return bloc('La suite possible', h('p.doux', mesures?.[duree] ? 'Cette courbe est trop récente : il faut plus de passé pour chercher des moments ressemblants.' : 'Sur cette durée, il n’y a pas encore assez de passé pour mesurer une chance sérieuse. Essaie 15 min, 1 h ou 4 h.'));
    const { R, H, mesure: m } = suite, p1 = chance(), z = zone(B.at(-1).c, R.agite, m.z), bout = B.at(-1).t + SUITE * (B.at(-1).t - B.at(-2).t), long = duree === '1d' || duree === '1w', quand = (t, o) => new Date(t).toLocaleString('fr-FR', o);
    const fin = quand(bout, long ? { day: 'numeric', month: 'long' } : { weekday: 'long', hour: '2-digit', minute: '2-digit' }), creux = (x) => { const k = x.chemin.indexOf(Math.min(1, ...x.chemin)); return k; };
    const k = H.monte ? creux(H.monte) : -1, rebond = k >= 0 && B.at(-1).t + (k + 1) * (B.at(-1).t - B.at(-2).t);
    return bloc('La suite possible',
      h('p', p1 == null ? 'Pas assez de passé sur cette durée pour donner une chance sérieuse.' : h('b', `Chance que ça monte : ${surCent(p1)}. Que ça baisse : ${surCent(1 - Math.round(p1 * 100) / 100)}.`)),
      h('p.doux', 'Les chemins dessinés sont la vraie suite des 20 moments du passé qui ressemblent le plus à cette courbe.'),
      faits([[`Le ${fin}, à ${surCent(m.dans_90)} de chance`, `de ${chiffre(z[0].at(-1), fiche)} à ${montant(z[4].at(-1), fiche)}`], H.monte && ['Si ça monte', `${montant(H.monte.chemin.at(-1) * B.at(-1).c, fiche)} (${pourcent(H.monte.chemin.at(-1) - 1)})`], rebond && ['Dans ce cas, le creux serait vers', quand(rebond, long ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })], H.baisse && ['Si ça baisse', `${montant(H.baisse.chemin.at(-1) * B.at(-1).c, fiche)} (${pourcent(H.baisse.chemin.at(-1) - 1)})`]]),
      h('p.avis', `Testé sur ${m.cas.toLocaleString('fr-FR')} moments passés. En moyenne, ${fiche ? 'tous marchés mélangés' : 'toutes cryptos mélangées'}, la zone de prix était bonne dans ${surCent(m.dans_90)} des cas. Deviner le sens avec les moments ressemblants n’a réussi que dans ${surCent(m.sens_juste)} des cas, comme à pile ou face.`),
      fie(() => ({
        'Les prix': `Les ${B.length.toLocaleString('fr-FR')} dernières bougies de ${info.nom}${jeton ? ' (GeckoTerminal)' : fiche ? ' sur Hyperliquid, en direct' : ' sur Binance, en direct'}, plus celles ${fiche ? 'de l’or, du S&P 500 et du pétrole' : 'du Bitcoin et de l’Ethereum'}.`,
        'Les chemins': `L’appli compare la forme des 60 dernières bougies avec ${duree === '1w' ? 'les semaines' : 'les moments'} du passé. Elle garde les 20 plus proches, jamais deux de la même époque, et dessine leur vraie suite.`,
        'La chance': p1 == null ? 'Elle n’est pas donnée ici : il n’y a pas assez de passé pour la mesurer sérieusement.' : `${surCent(m.monte)} des ${m.cas.toLocaleString('fr-FR')} moments testés sur cette durée ont fini plus haut. Les moments ressemblants changent ce chiffre ${m.chance.poids > .01 ? 'un tout petit peu' : 'de zéro'}, parce que dans nos tests ils n’aidaient ${m.chance.poids > .01 ? 'presque pas' : 'pas'} à deviner.`,
        'La zone': `C’est de combien la courbe bouge d’habitude, calculé sur ses 60 dernières bougies. Elle contenait le vrai prix dans ${surCent(m.dans_90)} des cas, sur une période jamais vue par le calcul.`,
        'Ce que ça ne sait pas': 'Les nouvelles, les lois, les piratages, les gros acheteurs. Un seul message peut tout changer.',
      })),
      h('p.pale', `Les plus ressemblants : ${R.moments.slice(0, 3).map((x) => `${x.nom} ${quand(x.quand, long ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' })} (${pourcent(x.chemin.at(-1) - 1, 0)} après)`).join(', ')}.`));
  }
  function blocPros() {
    const sujets = fiche ? fiche.avis : SUJETS[sigle] || ['cryptos'], { avis: l, regles } = avisSur(sujets); if (!l.length && !regles.length) return '';
    return bloc('Ce que disent les pros', h('div', l.slice(0, 6).map(unAvis)), regles.length > 0 && h('div', h('h3', 'Ce que montrent les études'), regles.slice(0, 4).map(uneRegle)), h('p.avis', 'Des avis, pas des certitudes, et pas un conseil fait pour toi.'), explique());
  }
  /** Le point du moment : toujours calculé sur les jours, quelle que soit la durée affichée. */
  async function blocPoint(J, sig) {
    const [, gros, humeur] = await Promise.all([chargerLongs(), fiche?.fonds && ['matieres', 'monnaies'].includes(fiche.famille) ? X.fonds(fiche.fonds, fiche.famille === 'matieres').then((l) => l[0]).catch(() => null) : null, fiche ? null : X.humeur().then((l) => l[0]).catch(() => null)]);
    const regles = h('div.pile', methode(fiche).map(([t, x]) => h('div', h('h3', t), h('p.doux', x))));
    if (fiche?.famille === 'taux' && fiche.u === '%') return bloc('À quoi ça sert', regles);
    const sujets = fiche ? fiche.avis : SUJETS[sigle] || ['cryptos'], R = point({ fiche, sigle, J, sig, avis: avisSur(sujets.slice(0, 1)).avis, fonds: gros, humeur, M }), C = A.compte(), p = J.at(-1).c, recul = Math.min(.5, Math.max(.01, 2 * mouvement(J) * Math.sqrt(5)));
    const compte = [1, 0, -1].flatMap((s) => R.signes.filter(([x]) => x === s).map(() => h('i', { class: s > 0 ? 'h' : s < 0 ? 'b' : '' })));
    return bloc('Le point du moment', h('b', R.mot), h('div.balance', { 'aria-hidden': 'true' }, compte),
      h('div.pile', R.signes.map(([s, t]) => h('div.point', h('span', { class: s > 0 ? 'hausse' : s < 0 ? 'baisse' : 'doux', title: s > 0 ? 'Pour' : s < 0 ? 'Contre' : 'À savoir' }, icone(s > 0 ? 'haut' : s < 0 ? 'bas' : 'question')), h('p.doux', t)))), regles,
      C.pseudo && h('div', h('h3', 'Pour t’entraîner'), h('p.doux', `Avec tes ${argent(C.argent)} fictifs, miser ${argent(Math.floor(A.miseRaisonnable(C.argent, p, p * (1 - recul))))} avec un stop à ${pourcent(-recul, 0)} ne risque qu’environ 1 % de ton argent.`)),
      h('p.avis', 'Un résumé général pour apprendre, pas un conseil fait pour toi. N’investis jamais d’argent dont tu as besoin.'),
      fie(() => ({ 'Les flèches': 'Verte : un signe pour. Rouge : un signe contre. Le point d’interrogation : bon à savoir, mais ça ne dit pas le sens.', 'La moyenne de 200 jours': 'Calculée sur les vraies bougies d’un jour.', 'Les pourcentages du passé': fiche ? 'Historiques publics : bourse américaine depuis 1926, or depuis 1971, pétrole depuis 1986, gaz depuis 1997, euro depuis 1999.' : 'Nos mesures sur Binance, frais compris.', 'Les gros fonds': gros && 'Les déclarations obligatoires à la CFTC, l’organisme public américain, une fois par semaine.', 'Ce qui n’est pas prouvé': 'Additionner ces signes n’a pas été testé sur le passé. C’est une façon de tout voir d’un coup, pas une machine à deviner.' })));
  }
  async function raconter() {
    if (fiche) { const moi = demande, J = await X.bougies(sigle, '1d', 1000).catch(() => []), p = J.length > 5 ? await blocPoint(J, []).catch(() => '') : ''; if (!fini && moi === demande) cote.replaceChildren(p, blocPros(), blocSuite()); return; }
    if (jeton) return cote.replaceChildren(bloc('Avant d’y croire', h('p.avis.danger', 'Ce jeton n’est sur aucune grande plateforme. Son prix peut tomber à zéro en quelques secondes, et parfois on ne peut même pas le revendre.'),
      info.liquide != null && faits([['Argent disponible pour échanger', grand(info.liquide)], ['Échangé en 24 h', grand(info.volume)], info.age != null && ['Âge', age(info.age)], ['Achats et ventes en 24 h', `${info.achats} et ${info.ventes}`]])), blocSuite());
    const moi = demande, J = duree === '1d' ? B : await X.bougies(sigle, '1d', 1000); if (fini || moi !== demande) return;
    const sig = signaux(J.slice(0, -1)), hasard = M.signaux.au_hasard[30].tout.hausse;
    const pt = await blocPoint(J, sig).catch(() => ''); if (fini || moi !== demande) return;
    cote.replaceChildren(pt, blocPros(), blocSuite(),
      bloc('Ce qu’on voit aujourd’hui', ...(sig.length ? sig.map((k) => {
        const m = M.signaux[k]?.[30].tout, [mot, cl] = verdict(m);
        return h('div.signal', h('h3', SIGNAUX[k][0]), h('p.doux', SIGNAUX[k][1]), m && h('p.pale', h('b', { class: cl }, `30 jours après : ${mot}.`), ` Le prix avait monté dans ${surCent(m.hausse)} des ${m.cas.toLocaleString('fr-FR')} cas.`));
      }) : [h('p.doux', 'Aucun signal connu sur la dernière bougie terminée.')]), h('p.avis', `Pour comparer : un jour pris au hasard, le prix a monté 30 jours après dans ${surCent(hasard)} des cas, frais payés.`), fie(() => ({
        'Les signaux': 'Des règles de calcul fixes, appliquées à la dernière bougie d’un jour terminée. La bougie d’aujourd’hui n’est jamais utilisée.',
        'La réussite': `${M.etude.cryptos} séries de prix de Binance, du ${new Date(M.etude.du).toLocaleDateString('fr-FR')} au ${new Date(M.etude.au).toLocaleDateString('fr-FR')}, dont ${M.etude.retirees} qui n’existent plus. Les frais sont comptés.`,
        '« Pas d’avantage prouvé »': 'Après ce signal, le prix n’a pas fait mieux que la moyenne des autres cryptos le même jour, ou l’écart peut venir du hasard.',
      }))));
  }

  trouver.then((x) => {
    if (!x || fini) return; info = x; titre.textContent = x.nom; image.replaceChildren(logo(x));
    if (jeton) { tete(x.prix, x.j1 ? x.prix / (1 + x.j1) : 0); raconter(); } else tete(prixVus.get(sigle) || x.prix, x.ouv);
  }).catch(() => {});
  charger();
  const maj = () => B.length && decorer(false); addEventListener('compte', maj);
  return () => { fini = true; document.title = 'STRYXTRADE'; c.detruire(); X.direct.suivre('crypto', []); removeEventListener('compte', maj); };
}
