// Les chances (classement mesuré), les leçons et les réglages.
import { Courbe, pourcent } from './courbe.js';
import * as A from './compte.js';
import { h, icone, verre, logo, mini, avatar, dire, attente, argent } from './ui.js';
import { aller, effets, entete, faits, fie, niveauEffets, panne, pastilles, rafraichir, surCent } from './commun.js';
import { SIGNAUX, DANGERS } from './mots.js';
import { chargerModele, M } from './modele.js';
import { classement } from './analyse.js';
import { LECONS } from './lecons.js';
import { chargerLongs } from './conseil.js';
import { fenetreCompte } from './ecran-jouer.js';

export function chances(E) {
  const z = h('div'); let fini = false; const longs = h('div'); E.append(entete('Les chances', 'D’après le passé'), h('button.bouton.plein', { style: { marginTop: '14px' }, onclick: () => aller('/avis') }, 'Voir ce que prévoient les pros'), longs, z);
  chargerLongs().then((D) => {
    const S = { sp500: 'Bourse américaine', or: 'Or', petrole: 'Pétrole', gaz: 'Gaz naturel', euro: 'Euro contre dollar', yen: 'Dollar contre yen' }, H = { '1a': '1 an', '5a': '5 ans', '10a': '10 ans' };
    longs.append(verre('section.feuille', {}, (L) => ({ haut: Math.min(24, L * .05) }), h('div.pile', h('div', h('h2', 'Et si on garde longtemps ?'), h('p.doux', 'Part des fois où le prix était plus haut après :')),
      h('table.durees', h('thead', h('tr', h('th', ''), Object.values(H).map((t) => h('th', t)))), h('tbody', Object.entries(S).map(([k, nom]) => h('tr', h('th', nom), Object.keys(H).map((x) => { const v = D[k].horizons[x].tout.monte; return h('td', { class: v >= .6 ? 'hausse' : v < .45 ? 'baisse' : '' }, surCent(v)); }))))),
      h('p.avis', `Même la bourse américaine a déjà perdu ${pourcent(-D.sp500.horizons['1a'].tout.pire, 0).replace('+', '')} en un an. Le passé ne promet rien.`),
      fie(() => ({ 'Les chiffres': 'Historiques publics, mois par mois : bourse américaine depuis 1926 avec les dividendes, or depuis 1971, pétrole depuis 1986, gaz depuis 1997, euro depuis 1999, yen depuis 1971.', 'Ce qui manque': 'La hausse des prix de la vie, les frais et les impôts ne sont pas retirés. Les cryptos sont trop jeunes pour ce tableau.' })))));
  }).catch(() => {});
  const rang = (x, sous, droite) => h('button.rang.quatre', { onclick: () => aller('/crypto/' + x.s) }, logo(x), h('span.place', h('b', x.nom), h('span.pale', sous)), mini(x.mini), h('span.d', droite));
  async function lancer() {
    const pas = h('p', '0 %'), a = attente('Je compare toutes les cryptos…'); a.append(pas); z.replaceChildren(a);
    try {
      const { liste } = await classement((p) => { pas.textContent = `${Math.round(p * 100)} %`; }); if (fini) return; if (liste.length < 30) throw new Error('trop peu de cryptos ont répondu');
      const K = M.chances[30].classement, dangers = liste.map((x) => [x, DANGERS.find((k) => x.sig.includes(k))]).filter(([, k]) => k), risque = new Set(dangers.map(([x]) => x.s));
      const haut = liste.filter((x) => x.groupe === 0 && !risque.has(x.s)), bas = liste.slice(-6).reverse(), note = (x) => h('b.note', String(x.note));
      z.replaceChildren(h('div.large',
        verre('section.feuille', {}, (L) => ({ haut: Math.min(24, L * .05) }), h('div.pile', h('div', h('h2', 'Cryptos : les mieux placées'), h('p.doux', 'Classement sur 100 pour les 30 prochains jours. 100 veut dire première, pas « 100 % de chance ».')), h('div', haut.map((x) => rang(x, x.s, note(x)))), h('h2', 'Les moins bien placées'), h('div', bas.map((x) => rang(x, x.s, note(x)))))),
        h('div',
          verre('section.feuille', {}, { haut: 10 }, h('div.pile', h('h2', 'Est-ce que ça marche ?'), h('p', 'Un peu, et seulement un peu. Résultats sur des années que le calcul n’avait jamais vues, 30 jours après :'),
            faits([['Les mieux placées, contre la moyenne', pourcent(K.groupes[0].mieux)], ['Les moins bien placées, contre la moyenne', pourcent(K.groupes[4].mieux)], ['Part des mieux placées qui ont monté', surCent(K.groupes[0].hausse)], ['Le Bitcoin, lui, avait monté dans', surCent(K.btc_hausse)]]),
            h('p.avis', 'Même les mieux placées baissent plus souvent qu’elles ne montent, et rien ne prouve qu’elles battent le simple Bitcoin. Ce n’est pas un conseil d’achat.'), fie(() => ({
              'La note': ['Elle compare les cryptos entre elles, chaque jour, avec 12 mesures : la hausse ou la baisse sur 7, 30 et 90 jours, la distance aux moyennes de 50 et 200 jours, le RSI, l’agitation, les échanges, et l’état du Bitcoin.', '100 veut dire première du classement, pas « 100 % de chance ».'],
              'La réussite': `Mesurée sur ${M.etude.cryptos} séries de prix, année par année, avec un calcul qui ne connaissait que les années d’avant.`,
              'Les prix': 'Binance, les 120 plus grosses cryptos avec plus d’un million de dollars échangés par jour.',
              'Ce que ça ne sait pas': 'Les nouvelles, les lois, les piratages. Et le passé peut ne pas se répéter.',
            })))),
          dangers.length > 0 && verre('section.feuille', {}, { haut: 10 }, h('div.pile', h('h2', 'À éviter aujourd’hui'), h('p.doux', 'Dans le passé, ces signaux ont fait nettement moins bien que la moyenne.'), h('div', dangers.slice(0, 10).map(([x, k]) => rang(x, SIGNAUX[k][0], h('b.baisse', pourcent(M.signaux[k][30].tout.mieux))))))))));
    } catch (e) { if (!fini) panne(z, e, lancer); }
  }
  lancer(); return () => { fini = true; };
}

export function apprendre(E) {
  const C = A.compte(), faites = LECONS.filter((l) => C.lecons[l.id]).length; let groupe = '', zone;
  E.append(entete('Apprendre', faites ? `${faites} leçons finies sur ${LECONS.length}` : `${LECONS.length} leçons courtes, avec des courbes animées`));
  LECONS.forEach((l, i) => {
    if (l.groupe !== groupe) { groupe = l.groupe; zone = h('div'); E.append(verre('section.feuille', {}, { haut: 12 }, h('h2', groupe), zone)); }
    const oui = !!C.lecons[l.id]; zone.append(h('button.lecon', { class: oui ? 'faite' : '', onclick: () => aller('/lecon/' + l.id) }, h('span.num', oui ? icone('valide') : h('b', String(i + 1))), h('span.place', h('h3', l.titre), h('span.pale', l.court)), icone('droite')));
  });
}

export function lecon(E, [id]) {
  const l = LECONS.find((x) => x.id === id) || LECONS[0], suivante = LECONS[LECONS.indexOf(l) + 1]; let n = 0;
  const toile = h('canvas', { role: 'img', 'aria-label': 'Courbe de la leçon' }), c = new Courbe(toile, { effets: effets(), axe: false, temps: false, volume: false, gestes: false, marge: 3 }), barres = h('div.etapes', l.etapes.map(() => h('i'))), cadre = verre('section.cadre.tableau', {}, { bas: 12 }, toile), zone = h('div.pile.texte');
  E.append(h('div.ligne', h('button.case', { 'aria-label': 'Retour aux leçons', onclick: () => aller('/apprendre') }, icone('retour')), h('h1.moyen', l.titre)), barres, h('div.large', cadre, zone));
  function finir() { A.compte().lecons[l.id] = Date.now(); A.garder(); dire('Leçon finie'); aller(suivante ? '/lecon/' + suivante.id : '/apprendre'); }
  function montrer() {
    const e = l.etapes[n], d = e.courbe?.() || {}; [...barres.children].forEach((b, i) => b.classList.toggle('vu', i <= n));
    cadre.hidden = !d.bougies;
    if (d.bougies) {
      Object.assign(c.o, { mode: d.mode || '', volume: !!d.volume }); c.lignes = d.lignes || []; const apres = d.bandes?.[0].length || 0;
      c.charger(d.bougies, { visibles: d.bougies.length + apres + 4 }); c.droite = apres + 2; c.prevoir(d.bandes ? { bandes: d.bandes } : null);
    }
    c.dessiner(d.dessins || []);
    const suite = h('button.bouton.blanc.plein', { onclick: () => (++n < l.etapes.length ? montrer() : finir()) }, n < l.etapes.length - 1 ? 'Continuer' : 'Finir la leçon');
    if (!e.choix) return zone.replaceChildren(h('h2', e.titre), ...[e.texte].flat().map((t) => h('p', t)), e.avis ? h('p.avis', e.avis) : '', suite);
    const reponse = h('div'), choix = h('div.choix', e.choix.map((t, i) => h('button.bouton', { onclick: () => {
      [...choix.children].forEach((b, k) => { b.disabled = true; if (k === e.juste) b.classList.add('juste'); else if (k === i) b.classList.add('faux'); });
      if (e.apres) c.dessiner(e.apres()); reponse.replaceChildren(h('div.pile', h('p', h('b', i === e.juste ? 'Oui. ' : 'Non. '), e.pourquoi), suite));
    } }, t)));
    return zone.replaceChildren(h('h2', e.titre), choix, reponse);
  }
  montrer(); return () => c.detruire();
}

// Le bouton « Mettre à jour » : dans l'appli Android il télécharge la version publiée, sur le web il recharge la page.
function miseAJour() {
  const texte = h('p.pale', 'L’appli regarde aussi toute seule quand tu l’ouvres.'), bouton = h('button.bouton', { onclick: chercher }, 'Mettre à jour');
  const lire = async (u) => (await (await fetch(u, { cache: 'no-store' })).json()).version, joli = (v) => v.replace(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)\d\d$/, 'du $3/$2/$1 à $4 h $5');
  let ici = null; lire('version.json').then((v) => { ici = v; texte.textContent = `Ta version est celle ${joli(v)}. L’appli regarde aussi toute seule quand tu l’ouvres.`; }).catch(() => {});
  async function chercher() {
    bouton.disabled = true; bouton.textContent = 'Je regarde…'; const P = window.Capacitor?.Plugins?.MiseAJour;
    try {
      const etat = P ? (await P.chercher()).etat : (await lire('version.json')) === ici ? 'a-jour' : 'prete';
      if (etat === 'prete') { texte.textContent = 'Nouvelle version trouvée, je l’ouvre.'; return setTimeout(() => P ? P.appliquer() : location.reload(), 900); }
      texte.textContent = etat === 'a-jour' ? `Tu as déjà la dernière version${ici ? ', celle ' + joli(ici) : ''}.` : 'La mise à jour n’a pas pu se télécharger. Vérifie Internet, puis réessaie.';
    } catch { texte.textContent = 'La mise à jour n’a pas pu se télécharger. Vérifie Internet, puis réessaie.'; }
    bouton.disabled = false; bouton.textContent = 'Mettre à jour';
  }
  return [h('h2', 'Mises à jour'), texte, bouton];
}

export function reglages(E) {
  const C = A.compte(), etude = h('p.doux');
  E.append(entete('Réglages'),
    verre('section.feuille', {}, { haut: 12 }, h('div.pile', h('h2', 'Mon compte'), h('div.ligne', avatar(C.avatar, 48), h('div.place', h('b', C.pseudo || 'Pas encore de compte'), C.pseudo && h('p.pale', `${argent(C.depart)} fictifs au départ`)), h('button.bouton', { onclick: () => fenetreCompte(rafraichir) }, C.pseudo ? 'Modifier' : 'Créer')),
      ...miseAJour(), h('h2', 'Effets'), pastilles({ net: 'Net', doux: 'Doux', complet: 'Complet' }, niveauEffets(), (k) => { localStorage.setItem('effets', k); dispatchEvent(new Event('effets')); }, 'Effets'), h('p.pale', 'Net enlève le flou, la transparence et les animations. Plus léger pour la batterie.'))),
    verre('section.feuille', {}, { haut: 10 }, h('div.pile', h('h2', 'D’où viennent les chiffres'), h('p.doux', 'Prix en direct : Binance, et Kraken en secours. Noms et logos : CoinGecko. Marché : CoinPaprika. Humeur : alternative.me. Jetons : GeckoTerminal et DexScreener.'), etude,
      h('p.avis', 'Cette appli sert à apprendre. Elle ne donne pas de conseil personnel, n’achète rien et ne se connecte à aucun compte. Une crypto peut perdre toute sa valeur : n’y mets jamais d’argent dont tu as besoin.'))));
  chargerModele().then((m) => { const jour = (d) => new Date(d).toLocaleDateString('fr-FR'); etude.textContent = `Chances : ${m.etude.cryptos} séries de prix du ${jour(m.etude.du)} au ${jour(m.etude.au)}, dont ${m.etude.retirees} qui n’existent plus, frais compris.`; }).catch(() => {});
}
