// Départ de l'appli : pages, menu en verre courbé, fond vivant, surveillance des paris.
import * as X from './donnees.js';
import * as A from './compte.js';
import { Paysage, formesDe } from './paysage.js';
import { courber } from './verre.js';
import { h, $, icone, avatar, dire, argent } from './ui.js';
import { niveauEffets, prixVus, rafraichir } from './commun.js';
import { marche, cto } from './ecran-marche.js';
import { crypto } from './ecran-crypto.js';
import { jouer, entrainement, fenetreCompte } from './ecran-jouer.js';
import { avis } from './ecran-avis.js';
import { chances, apprendre, lecon, reglages } from './ecran-apprendre.js';

const ROUTES = { marche, crypto, jeton: crypto, chances, apprendre, lecon, jouer, entrainement, cto, reglages, avis };
const PARENT = { crypto: 'marche', jeton: 'cto', lecon: 'apprendre' };
const MENU = [['marche', 'Marché'], ['avis', 'Avis des pros'], ['chances', 'Les chances'], ['jouer', 'Jouer', [['jouer', 'Mes paris'], ['entrainement', 'Devine la suite']]], ['apprendre', 'Apprendre'], ['cto', 'CTO et nouveaux']];
const E = $('#ecran'), panneau = $('#panneau'), barre = $('#barre'), voile = $('#voile'), paysage = new Paysage($('#paysage'));
const petit = () => innerWidth < 900, solde = () => argent(A.bilan((s) => prixVus.get(s)).total);
let ranger, page = '';

function lireAdresse() { return location.hash.slice(2).split('/').map((x) => { try { return decodeURIComponent(x); } catch { return ''; } }); }
function router() {
  const [p, ...reste] = lireAdresse(), vue = Object.hasOwn(ROUTES, p) ? p : 'marche';
  ranger?.(); document.querySelectorAll('dialog').forEach((d) => d.close()); E.replaceChildren(); scrollTo(0, 0); page = PARENT[vue] || vue; ouvrirMenu(false); peindreMenu();
  ranger = ROUTES[vue](E, reste);
  if (niveauEffets() === 'complet' && !matchMedia('(prefers-reduced-motion: reduce)').matches) E.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
}
const aller = (p) => { if (location.hash === '#/' + p) ouvrirMenu(false); else location.hash = '/' + p; };
function appliquerEffets() { const n = niveauEffets(); document.documentElement.classList.remove('e-net', 'e-doux'); if (n !== 'complet') document.documentElement.classList.add('e-' + n); paysage.effets = n === 'complet'; }
function ouvrirMenu(oui) { panneau.classList.toggle('ouvert', oui); voile.hidden = !oui; panneau.inert = petit() && !oui; }
function plier() { if (petit()) return ouvrirMenu(false); const oui = document.body.classList.toggle('plie'); return localStorage.setItem('plie', oui ? '1' : ''); }

function peindreMenu() {
  const C = A.compte(), cristal = (hauteur) => h('img', { src: 'icones/boussole.svg', alt: '', style: { height: hauteur } });
  const entree = (id, texte, dessin) => { const ici = page === id; return h('button.entree', { class: ici ? 'actif' : '', 'aria-current': ici ? 'page' : null, title: texte, onclick: () => aller(id) }, dessin && h('span.case', icone(dessin)), h('span.mot', texte)); };
  const lignes = MENU.flatMap(([id, texte, sous]) => { const e = entree(id, texte, id), dedans = sous?.some(([x]) => x === page); if (dedans) e.classList.add('actif'); return dedans ? [e, h('div.sous', sous.map(([x, t]) => entree(x, t)))] : [e]; });
  const lisere = $('.lisere', panneau);
  panneau.replaceChildren(
    h('div.tete', h('span.case.sceau', cristal('28px')), h('b', 'STRYXTRADE'), h('button.case', { 'aria-label': 'Replier ou ouvrir le menu', onclick: plier }, icone('plier'))),
    h('button.profil', { onclick: () => (C.pseudo ? aller('jouer') : fenetreCompte(rafraichir)) }, avatar(C.avatar, 50), h('span.mot', h('b', C.pseudo || 'Créer mon compte'), h('span.pale', { id: 'solde' }, C.pseudo ? `${solde()} fictifs` : 'Argent fictif offert'))),
    ...lignes,
    h('button.affiche', { onclick: () => aller('entrainement') }, h('span.clair', h('b', 'Devine la suite'), h('span', 'Une vraie courbe, dix jours à deviner')), cristal('96px')),
    entree('reglages', 'Réglages', 'reglages'), lisere || '');
  if (!lisere) courber(panneau, { rayon: 26, creux: (L) => ({ droite: L > 120 ? 15 : 3 }) });
  for (const b of barre.querySelectorAll('.b')) { const ici = b.dataset.p === page || (b.dataset.p === 'jouer' && page === 'entrainement'); b.classList.toggle('actif', ici); if (ici) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
}
function faireBarre() {
  const fond = h('span.fond.verre'), b = (p, texte) => { const e = h('button.b', { onclick: () => aller(p) }, h('span.t', icone(p)), texte); e.dataset.p = p; return e; };
  barre.append(fond, b('marche', 'Marché'), b('chances', 'Chances'), h('button.b', { onclick: () => ouvrirMenu(true) }, h('span.t', icone('menu')), 'Menu'), b('jouer', 'Jouer'), b('apprendre', 'Apprendre'));
  courber(fond, { rayon: 24, creux: { haut: 11 } });
}

// Paris : surveillés sur toutes les pages, et rattrapés à l'ouverture de l'appli
const annoncer = (f) => dire(`${f.nom || f.s} : ${f.raison}, ${argent(f.gain, true)} fictifs`, 5000);
function surveiller() {
  const flux = [...new Set(A.compte().positions.map((p) => X.fluxPrix(p.s)))];
  X.direct.suivre('paris', flux, (d) => { const s = d.s.slice(0, -4), p = +d.c; prixVus.set(s, p); A.surveiller(s, p).forEach(annoncer); });
}
async function rattraper() {
  for (const p of [...A.compte().positions]) {
    try { const B = await X.bougies(p.s, '1h', Math.min(1000, Math.ceil((Date.now() - p.vu) / 36e5) + 2)); prixVus.set(p.s, B.at(-1).c); const f = A.rattraper(p, B); if (f) annoncer(f); } catch { /* pas d'Internet : on réessaiera à la prochaine ouverture */ }
  }
  if (A.compte().positions.length) A.garder();
}

A.charger(); faireBarre(); if (localStorage.getItem('plie')) document.body.classList.add('plie');
A.quandChange(() => { dispatchEvent(new Event('compte')); const s = $('#solde'); if (s && A.compte().pseudo) s.textContent = `${solde()} fictifs`; surveiller(); });
voile.onclick = () => ouvrirMenu(false);
addEventListener('keydown', (e) => { if (e.key === 'Escape') ouvrirMenu(false); });
addEventListener('hashchange', router);
addEventListener('resize', () => { if (!panneau.classList.contains('ouvert') || !petit()) ouvrirMenu(false); });
addEventListener('effets', () => { appliquerEffets(); router(); });
appliquerEffets(); router(); surveiller(); rattraper();
Promise.all([X.bougies('BTC', '1d', 1000), X.bougies('BTC', '1h', 168)]).then(([j, u]) => paysage.mettre(formesDe(j.map((b) => b.c), u.map((b) => b.c)))).catch(() => {});
const enLigne = location.protocol === 'https:' && location.hostname !== 'localhost';
if ('serviceWorker' in navigator && enLigne) navigator.serviceWorker.register('sw.js').catch(() => {});

// Nouvelle version publiée : l'appli se recharge seule quand on y revient, ou propose un bouton si on est en train de s'en servir
let version = null, prete = false;
async function chercherVersion() {
  if (!enLigne) return; let v; try { v = (await (await fetch('version.json', { cache: 'no-store' })).json()).version; } catch { return; }
  if (!version) { version = v; return; } if (v === version || prete) return; prete = true;
  if (document.hidden) return location.reload();
  document.body.append(h('button.nouvelle', { onclick: () => location.reload() }, 'Nouvelle version prête. Touche pour l’ouvrir'));
}
chercherVersion(); setInterval(chercherVersion, 300000);
document.addEventListener('visibilitychange', () => { if (prete && document.hidden) location.reload(); else if (!document.hidden) chercherVersion(); });

// Le bouton « Installer » du navigateur, montré dans l'appli
let installer = null; const deja = matchMedia('(display-mode: standalone)').matches;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); if (deja || installer) return; installer = h('button.nouvelle', { onclick: async () => { installer.remove(); await e.prompt(); } }, 'Installer l’appli sur cet appareil'); document.body.append(installer);
});
addEventListener('appinstalled', () => { installer?.remove(); dire('Appli installée'); });
