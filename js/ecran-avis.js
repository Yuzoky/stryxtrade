// Ce que disent les vrais professionnels : nom, date, avis et lien vers la source. avis.json vient de recherche/8 à 11, contrôlé deux fois.
import { h, verre, attente } from './ui.js';
import { entete, fie, lien, panne, pastilles } from './commun.js';

let A = null; export const chargerAvis = async () => A ??= await (await fetch('avis.json')).json();
export const NOMS = { gle: 'Société Générale', bnp: 'BNP Paribas', aca: 'Crédit Agricole', mc: 'LVMH', rms: 'Hermès', or_fr: 'L’Oréal', tte: 'TotalEnergies', air: 'Airbus', san: 'Sanofi', ai: 'Air Liquide', su: 'Schneider Electric', saf: 'Safran', stla: 'Stellantis', rno: 'Renault', ubi: 'Ubisoft', cac40: 'CAC 40',
  btc: 'Bitcoin', eth: 'Ethereum', sol: 'Solana', cryptos: 'Toutes les cryptos', or: 'Or', argent: 'Argent', platine: 'Platine', palladium: 'Palladium', cuivre: 'Cuivre', petrole: 'Pétrole', gaz: 'Gaz naturel', uranium: 'Uranium', agricole: 'Blé, maïs, café, cacao',
  nvda: 'Nvidia', aapl: 'Apple', msft: 'Microsoft', googl: 'Alphabet (Google)', amzn: 'Amazon', meta: 'Meta', tsla: 'Tesla', techno: 'La tech et l’IA', indices: 'La bourse en général', sp500: 'S&P 500', nasdaq: 'Nasdaq', europe: 'Bourse européenne', japon: 'Bourse japonaise', coree: 'Bourse coréenne', emergents: 'Pays émergents', etf: 'Fonds et ETF', immobilier: 'Immobilier',
  euro: 'Euro', livre: 'Livre anglaise', yen: 'Yen', obligations: 'Obligations et taux' };
const GROUPES = { france: ['Actions françaises', 'gle bnp aca mc rms or_fr tte air san ai su saf stla rno ubi cac40'], cryptos: ['Cryptos', 'btc eth sol cryptos'], matieres: ['Or et matières', 'or argent platine palladium cuivre petrole gaz uranium agricole'], actions: ['Actions américaines', 'nvda aapl msft googl amzn meta tsla techno'], bourse: ['Bourse et fonds', 'indices sp500 nasdaq europe japon coree emergents etf immobilier'], monnaies: ['Monnaies et taux', 'euro livre yen obligations'] };
const SENS = { hausse: ['Voit une hausse', 'hausse'], baisse: ['Voit une baisse', 'baisse'], stable: ['Voit peu de changement', 'stable'], prudence: ['Prudent', 'prudence'] };
const DE = { yen: ' du yen', obligations: ' des obligations' };
const age = (d) => (Date.now() - Date.parse(d)) / 864e5, jour = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
export const recent = (a) => age(a.date) < 200;

export const unAvis = (a) => h('div.pro', h('div.ligne.bout', h('h3', a.qui), h('span.sens', { class: SENS[a.sens][1] }, SENS[a.sens][0] + (a.sens === 'hausse' || a.sens === 'baisse' ? DE[a.marche] || '' : ''))), h('p.doux', a.dit), h('p.pale', `${jour(a.date)}${recent(a) ? '' : ', avis ancien'}${a.horizon ? `. Pour : ${a.horizon}` : ''}. `, lien(a.url, 'Lire la source')));
export const uneRegle = (x) => h('div.pro', h('h3', x.regle), h('p.doux', x.preuve), h('p.pale', `Limite : ${x.limite} `, lien(x.url, 'Lire la source')));
export const avisSur = (sujets) => ({ avis: sujets.flatMap((s) => A.avis.filter((a) => a.marche === s)).sort((a, b) => recent(b) - recent(a)), regles: sujets.flatMap((s) => A.regles.filter((x) => x.marche === s)) });
export const explique = () => fie(() => ({ 'D’où viennent ces avis': 'De banques, d’organismes publics et de bureaux d’analyse connus. Chaque page en lien a été ouverte et relue le 19/12/2026. Souvent, c’est un article de presse qui rapporte l’avis. Les influenceurs et les forums sont exclus.', 'Les pros se trompent souvent': 'En juin 2026, une grande banque voyait l’or à 6 000 $ pour la fin de l’année. Un mois après, elle disait 4 500 $. En novembre, il valait environ 3 630 $.', 'Ils ont parfois un intérêt': 'Une banque ou un fonds peut vendre ce dont il parle. Compare toujours plusieurs avis, surtout ceux qui se contredisent.', 'Quand c’est mis à jour': 'Ces avis arrivent avec les mises à jour de l’appli. Regarde toujours la date.' }));

export function avis(E, [groupe, sujet]) {
  let g = Object.hasOwn(GROUPES, groupe || '') ? groupe : 'france', fini = false; const z = h('div', attente('Je cherche les avis…'));
  E.append(entete('Avis des pros', 'Ce qu’ils voient monter ou baisser'), h('div', { style: { marginTop: '14px' } }, pastilles(Object.fromEntries(Object.entries(GROUPES).map(([k, [t]]) => [k, t])), g, (k) => { g = k; sujet = null; peindre(); }, 'Choisir un marché')), h('div', { style: { marginTop: '12px' } }, explique()), z);
  function peindre() {
    const l = GROUPES[g][1].split(' ').filter((s) => A.avis.some((a) => a.marche === s) || A.regles.some((x) => x.marche === s));
    z.replaceChildren(h('p.avis', { style: { marginTop: '14px' } }, 'Ce sont leurs avis, pas des certitudes, ni un conseil fait pour toi.'), ...l.map((s) => { const { avis: a, regles } = avisSur([s]), b = verre('section.feuille', {}, { haut: 12 }, h('div.pile', h('h2', NOMS[s] || s), h('div', a.map(unAvis)), regles.length > 0 && h('div', h('h3', 'Ce que montrent les études'), regles.map(uneRegle)))); b.dataset.s = s; return b; }));
    if (sujet) requestAnimationFrame(() => z.querySelector(`[data-s="${CSS.escape(sujet)}"]`)?.scrollIntoView());
  }
  const charger = () => chargerAvis().then(() => !fini && peindre()).catch((e) => !fini && panne(z, e, charger)); charger();
  return () => { fini = true; };
}
