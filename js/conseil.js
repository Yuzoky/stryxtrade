// « Le point du moment » : les signes pour et les signes contre, avec leur chiffre. Un résumé général, jamais un conseil personnel.
import { moyenne } from './signaux.js';
import { pourcent } from './courbe.js';
import { surCent } from './commun.js';
import { SIGNAUX, DANGERS } from './mots.js';
import { recent } from './ecran-avis.js';

let L = null; export const chargerLongs = async () => L ??= await (await fetch('marches.json')).json();
const agite = (f, n) => { const r = f.slice(-n - 1).map((x, i, t) => i && Math.log(x / t[i - 1])).slice(1); return Math.sqrt(r.reduce((s, x) => s + x * x, 0) / r.length); };
export const mouvement = (J) => agite(J.map((b) => b.c), Math.min(30, J.length - 2));

/** Rend { mot, signes: [[sens, texte]] }. sens : 1 pour, −1 contre, 0 à savoir. */
export function point({ fiche, sigle, J, sig = [], avis = [], fonds, humeur, M }) {
  const f = J.map((b) => b.c), p = f.at(-1), m = f.length >= 200 ? moyenne(f, 200).at(-1) : null, S = [], mesure = fiche?.long && (L[fiche.long + '_prix'] || L[fiche.long]), haut = Math.max(...J.slice(-365).map((b) => b.h));
  if (m) {
    const dessus = p > m, ou = `Le prix est ${pourcent(Math.abs(p / m - 1), 0).replace('+', '')} ${dessus ? 'au-dessus' : 'en dessous'} de sa moyenne des 200 derniers jours`;
    if (mesure) { const x = mesure.horizons['1a'][dessus ? 'dessus' : 'dessous'].monte; S.push([x > .58 ? 1 : x < .48 ? -1 : 0, `${ou}. Depuis ${mesure.du.slice(0, 4)}, dans ce cas, il était plus haut un an après ${surCent(x)} du temps.`]); }
    else if (fiche) S.push([dessus ? 1 : -1, `${ou} : la tendance est à la ${dessus ? 'hausse' : 'baisse'}.`]);
    else S.push([0, `${ou}. Sur les cryptos, nos mesures ne montrent aucun avantage à suivre ce signe.`]);
  }
  if (!fiche) { const btc = sigle === 'BTC', x = btc ? M.chances[30].classement.btc_hausse : M.signaux.au_hasard[30].tout.hausse; S.push([x > .55 ? 1 : x < .45 ? -1 : 0, `Dans le passé, ${btc ? 'le Bitcoin' : 'une crypto prise au hasard'} avait monté 30 jours après ${surCent(x)} du temps.`]); }
  // Dollar contre yen : un avis « le yen monte » veut dire que cette courbe-là descend. Même chose pour les paris des fonds.
  const I = !!fiche?.inverse, du = I ? ' du dollar' : '', compte = (s) => A.filter((a) => a.sens === s).length, A = avis.filter((a) => recent(a) && a.marche !== 'cryptos'), n = A.length, monte = compte(I ? 'baisse' : 'hausse'), contre = compte(I ? 'hausse' : 'baisse'); if (fonds && I) fonds = { ...fonds, part: 1 - fonds.part };
  if (n) S.push([monte > n / 2 ? 1 : contre > n / 2 ? -1 : 0, `${n} avis de pros récent${n > 1 ? 's' : ''} : ${[[monte, 'pour une hausse' + du], [contre, 'pour une baisse' + du], [n - monte - contre, 'sans choisir de camp']].filter(([x]) => x).map(([x, t]) => `${x} ${t}`).join(', ')}.`]);
  if (J.length > 120) { const x = agite(f, 20) / agite(f, Math.min(250, J.length - 2)); if (x > 1.3) S.push([-1, `Ça bouge ${x.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} fois plus que d’habitude : les pertes peuvent aller plus vite.`]); else if (x < .7) S.push([0, 'C’est plus calme que d’habitude. Le calme ne dure pas toujours.']); }
  for (const k of DANGERS) if (sig.includes(k)) S.push([-1, `${SIGNAUX[k][0]} : dans le passé, la suite a été moins bonne que la moyenne.`]);
  if (p / haut < .8) S.push([0, `Il vaut ${pourcent(1 - p / haut, 0).replace('+', '')} de moins que son plus haut ${J.length > 300 ? 'd’un an' : 'depuis le début de la courbe'}. Déjà bas ne veut pas dire fini de baisser.`]);
  if (fonds) S.push([0, `Chez les gros fonds, ${surCent(fonds.part)} des paris sont à la hausse${du} (déclaration du ${new Date(fonds.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}).${fonds.part > .8 ? ' Quand presque tout le monde est d’accord, un retournement peut être brutal.' : ''}`]);
  if (humeur != null) S.push([0, `L’humeur du marché est à ${humeur} sur 100. C’est une ambiance, pas une prévision.`]);
  if (fiche?.famille === 'levier') S.push([-1, 'Ce fonds multiplie chaque mouvement du jour. Il s’use avec le temps, même si la bourse finit au même niveau.']);
  if (fiche?.famille === 'actions') S.push([0, 'Une seule société peut chuter même quand la bourse monte. Un fonds en regroupe des centaines.']);
  const t = S.reduce((s, [x]) => s + x, 0); return { mot: t >= 2 ? 'Plus de signes pour que contre' : t <= -2 ? 'Plus de signes contre que pour' : 'Signes partagés', signes: S.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]) || b[0] - a[0]) };
}

/** Quand, combien, combien de temps : les règles générales, avec leurs chiffres. */
export function methode(fiche) {
  const x = (k, h) => surCent(L[k].horizons[h].tout.monte), T = L.petit;
  if (!fiche) return [['Combien', 'BlackRock parle de 1 à 2 % de ses placements au plus pour le Bitcoin. Morgan Stanley dit 0 % pour les gens prudents.'], ['Combien de temps', 'Aucune durée n’est sûre. Les trois grandes chutes passées du Bitcoin ont dépassé 75 %.'], ['Quand', 'Personne ne sait trouver le bon jour. Acheter en plusieurs fois adoucit les pires chutes, sans rapporter plus en moyenne.']];
  if (fiche.famille === 'taux' && fiche.u !== '%') return [['Comment ça bouge', 'Ce fonds regroupe des prêts à l’État américain. Quand les taux montent, son prix baisse. Quand ils descendent, il monte. Plus les prêts sont longs, plus il bouge.']];
  if (fiche.famille === 'matieres' && fiche.avis.includes('or')) return [['Combien', 'UBS parle d’environ 5 % de ses placements, pour ceux qui aiment l’or.'], ['Combien de temps', `Depuis 1971, l’or était plus haut un an après ${x('or', '1a')} du temps, et dix ans après ${x('or', '10a')} du temps.`], ['Quand', 'L’or a tendance à baisser quand les taux d’intérêt montent plus vite que les prix.']];
  if (fiche.famille === 'matieres' && !fiche.societe) return [['Combien', 'Une matière seule bouge très fort. Le pétrole a déjà perdu plus de 80 % en un an.'], ['Combien de temps', `Garder longtemps n’aide pas toujours : dix ans après, le gaz était plus haut seulement ${x('gaz', '10a')} du temps, le pétrole ${x('petrole', '10a')}.`], ['Quand', 'Des réserves qui se remplissent poussent plutôt le prix vers le bas.']];
  if (fiche.famille === 'monnaies') return [['Combien de temps', `Une monnaie ne monte pas toute seule avec les années. Un an après, l’euro était plus haut contre le dollar ${x('euro', '1a')} du temps.`], ['Attention', 'Les offres sur les monnaies utilisent souvent un levier. En Europe, 74 à 89 % des comptes de CFD perdent de l’argent.']];
  if (fiche.famille === 'taux') return [['Ce que ça change', 'Un taux ne s’achète pas. Quand il monte, les prêts coûtent plus cher, et les actions comme les obligations déjà émises ont souvent plus de mal.']];
  if (fiche.famille === 'levier') return [['Combien de temps', 'Ces fonds sont faits pour un seul jour. Les garder longtemps peut faire perdre, même si tu as raison sur le sens.']];
  return [['Combien de temps', `La bourse américaine était plus haute un an après ${x('sp500', '1a')} du temps, cinq ans après ${x('sp500', '5a')}, dix ans après ${x('sp500', '10a')}, dividendes compris. Pour une seule société, c’est bien moins sûr.`], ['Quand', 'Attendre un creux n’a en général pas battu le fait de rester investi. Tout de suite a gagné environ 3 fois sur 4 contre petit à petit, mais petit à petit a limité la pire chute.'], ['Combien', 'Seulement de l’argent dont on n’a pas besoin pendant des années, et réparti entre beaucoup de sociétés.']];
}
