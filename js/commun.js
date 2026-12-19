// Petites choses partagées par tous les écrans.
import { h, icone, fenetre } from './ui.js';
import { prix } from './courbe.js';

export const prixVus = new Map(); // derniers prix connus, pour valoriser les paris
export const niveauEffets = () => localStorage.getItem('effets') || 'complet';
export const effets = () => niveauEffets() !== 'net';
export const aller = (u) => { location.hash = u; };
export const rafraichir = () => dispatchEvent(new HashChangeEvent('hashchange'));
export const couleur = (x) => (x >= 0 ? 'hausse' : 'baisse');
export const surCent = (x) => `${Math.round(x * 100)} %`; // une chance ou une réussite, en pourcentage
/** Un prix avec la bonne unité : dollars, points d'indice, yens ou pour cent. */
export const chiffre = (p, x) => { const u = x?.u || '$'; return p == null || !isFinite(p) ? '–' : x?.famille === 'monnaies' && u === '$' ? p.toLocaleString('fr-FR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : x?.famille === 'taux' && u === '%' ? p.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : prix(p); };
export const unite = (x) => ({ pts: 'points' }[x?.u] || x?.u || '$');
export const montant = (p, x) => `${chiffre(p, x)} ${unite(x)}`;
export const lien = (url, texte) => { let ok = false; try { ok = new URL(url).protocol === 'https:'; } catch { /* pas une adresse */ } return ok ? h('a.source', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texte) : h('span', texte); };
export const faits = (paires) => h('dl.faits', paires.filter(Boolean).flatMap(([a, b]) => [h('dt', a), h('dd', b)]));
export const entete = (titre, sous) => h('header', h('h1', titre), sous && h('p.doux', sous));

/** Une rangée de choix, un seul actif. choix = { cle: texte } ou liste de paires. */
export function pastilles(choix, actif, f, nom) {
  const paires = Array.isArray(choix) ? choix : Object.entries(choix);
  const boutons = paires.map(([k, t]) => h('button.pastille', { class: k === actif ? 'actif' : '', 'aria-pressed': String(k === actif), onclick: () => { boutons.forEach((b, i) => { const oui = paires[i][0] === k; b.classList.toggle('actif', oui); b.setAttribute('aria-pressed', String(oui)); }); f(k); } }, t));
  return h('div.pastilles', { role: 'group', 'aria-label': nom }, boutons);
}
/** Bouton « À quoi ça se fie ? » : ouvre l'explication. parties = { titre: texte ou liste } (calculées au moment du clic). */
export const fie = (parties) => h('button.pastille.fie', { onclick: () => fenetre(h('div.pile', Object.entries(parties()).filter(([, t]) => t).map(([titre, t]) => h('div', h('h3', titre), [t].flat().map((x) => h('p.doux', x))))), 'À quoi ça se fie ?') }, icone('question'), 'À quoi ça se fie ?');
export function panne(zone, e, refaire) {
  zone.replaceChildren(h('div.attente', h('p', navigator.onLine ? `Les prix n’arrivent pas (${e.message}).` : 'Pas d’Internet pour le moment.'), h('button.bouton', { onclick: refaire }, 'Réessayer')));
}
