// Moteur de courbes maison : bougies, volume, lignes, dessins animés, éventail de la suite. Aucune bibliothèque.
// Il ne redessine que si quelque chose bouge (batterie). Une bougie = { t, o, h, l, c, v } (t en millisecondes).
export const COULEURS = {
  hausse: '#12b886', baisse: '#ff3b52', texte: '#f4f5f7', doux: '#8b90a0', grille: 'rgba(255,255,255,.045)',
  ambre: '#ffc060', cyan: '#5fe3f0', rose: '#ff7297', violet: '#b69cff', vert: '#5fdfc3', bleu: '#7f9bff', blanc: '#ffffff',
};
const POLICE = 'Inter, "Segoe UI Variable Display", "Segoe UI", Roboto, system-ui, sans-serif';
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const adouci = (x) => 1 - (1 - x) ** 3;

export function prix(x) {
  if (x == null || !isFinite(x)) return '–';
  const a = Math.abs(x);
  const chiffres = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a === 0 ? 0 : Math.min(12, 3 - Math.floor(Math.log10(a)));
  return x.toLocaleString('fr-FR', { minimumFractionDigits: chiffres, maximumFractionDigits: chiffres });
}
export const pourcent = (x, n = 1) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n })} %`;

export class Courbe {
  constructor(toile, options = {}) {
    this.toile = toile; this.c = toile.getContext('2d', { alpha: true });
    this.o = { axe: true, temps: true, volume: true, gestes: true, log: false, effets: true, marge: 10, ...options };
    this.bougies = []; this.lignes = []; this.dessins = []; this.eventail = null; this.viseur = null;
    this.largeur = 9; this.droite = 0; // largeur d'une bougie en pixels ; place de la dernière bougie affichée (en bougies, + = vide à droite)
    this.ecoutes = {}; this.doigts = new Map(); this.elan = 0;
    this.taille = new ResizeObserver(() => this.mesurer()); this.taille.observe(toile);
    if (this.o.gestes) this.brancher();
    this.mesurer();
  }
  detruire() { this.taille.disconnect(); cancelAnimationFrame(this.image); this.fini = true; }
  sur(nom, f) { this.ecoutes[nom] = f; return this; }

  mesurer() {
    const r = this.toile.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5);
    if (!r.width || !r.height) return;
    this.L = r.width; this.H = r.height; this.toile.width = Math.round(r.width * d); this.toile.height = Math.round(r.height * d);
    this.c.setTransform(d, 0, 0, d, 0, 0); this.demander();
  }
  charger(bougies, { garder = false, visibles } = {}) {
    this.bougies = bougies;
    if (!garder) { this.droite = this.o.marge; this.elan = 0; this.bas = this.haut = null; if (this.L) this.largeur = borne((this.L - this.axeL) / (visibles || 70), 2.5, 26); else this.voulu = visibles; }
    this.demander();
  }
  /** Prix en direct : remplace la dernière bougie ou en ajoute une. */
  vivre(b) {
    const d = this.bougies.at(-1);
    if (!d || b.t < d.t) return;
    if (b.t === d.t) this.bougies[this.bougies.length - 1] = b; else this.bougies.push(b);
    this.flash = performance.now(); this.sens = !d || b.c >= d.c ? 1 : -1; this.demander();
  }
  /** Dessins posés sur la courbe ; ils s'animent l'un après l'autre (attente, durée en millisecondes). */
  dessiner(liste, { animer = true } = {}) {
    const t = performance.now(); this.dessins = liste.map((d) => ({ duree: 700, attente: 0, ...d, debut: animer && this.o.effets ? t : -1e9 })); this.demander();
  }
  prevoir(e) { this.eventail = e && { ...e, debut: this.o.effets ? performance.now() : -1e9 }; this.demander(); }
  /** Glisse jusqu'à montrer les bougies de a à b. */
  montrer(a, b, duree = 900) {
    const n = b - a + 1, l = borne((this.L - this.axeL) / n, 2, 34), d = b - (this.bougies.length - 1);
    if (!this.o.effets || !duree) { this.largeur = l; this.droite = d; return this.demander(); }
    this.voyage = { l0: this.largeur, d0: this.droite, l, d, debut: performance.now(), duree }; this.demander();
  }

  get axeL() { return this.o.axe ? 58 : 0; }
  get axeH() { return this.o.temps ? 22 : 0; }
  get zoneH() { return this.H - this.axeH; }
  get prixH() { return this.o.volume ? this.zoneH * .86 : this.zoneH; }
  x(i) { return this.L - this.axeL - (this.bougies.length - 1 + this.droite - i + .5) * this.largeur; }
  indice(x) { return Math.round(this.bougies.length - 1 + this.droite + .5 - (this.L - this.axeL - x) / this.largeur); }
  ech(p) { return this.o.log ? Math.log(Math.max(p, 1e-12)) : p; }
  y(p) { return 14 + (1 - (this.ech(p) - this.bas) / (this.haut - this.bas || 1)) * (this.prixH - 28); }
  prixA(y) { const v = this.bas + (1 - (y - 14) / (this.prixH - 28)) * (this.haut - this.bas); return this.o.log ? Math.exp(v) : v; }

  demander() { if (!this.image && !this.fini) this.image = requestAnimationFrame((t) => { this.image = 0; this.peindre(t); }); }

  peindre(t) {
    const { c, L, H } = this; if (!L || !this.bougies.length) { if (L) c.clearRect(0, 0, L, H); return; }
    let encore = false;
    if (this.voulu) { this.largeur = borne((L - this.axeL) / this.voulu, 2.5, 26); this.voulu = 0; }
    if (this.voyage) {
      const v = this.voyage, p = borne((t - v.debut) / v.duree, 0, 1), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      this.largeur = v.l0 * (v.l / v.l0) ** e; this.droite = v.d0 + (v.d - v.d0) * e; if (p < 1) encore = true; else this.voyage = null;
    }
    if (Math.abs(this.elan) > .02 && !this.doigts.size) { this.droite = this.limite(this.droite - this.elan); this.elan *= .93; encore = true; }
    const n = this.bougies.length, a = Math.max(0, this.indice(0) - 1), b = Math.min(n - 1, this.indice(L - this.axeL) + 1);
    let bas = Infinity, haut = -Infinity, vmax = 0;
    for (let i = a; i <= b; i++) { const k = this.bougies[i]; if (k.l < bas) bas = k.l; if (k.h > haut) haut = k.h; if (k.v > vmax) vmax = k.v; }
    for (const d of this.dessins) if (d.p1 && (d.i2 ?? d.i1) >= a && d.i1 <= b) { bas = Math.min(bas, d.p1, d.p2 ?? d.p1); haut = Math.max(haut, d.p1, d.p2 ?? d.p1); }
    if (this.eventail && b === n - 1 && this.droite > 2) { const k = Math.min(this.eventail.bandes[0].length, Math.ceil(this.droite)); bas = Math.min(bas, this.eventail.bandes[0][k - 1]); haut = Math.max(haut, this.eventail.bandes.at(-1)[k - 1]); for (const x of this.eventail.histoires || []) { bas = Math.min(bas, ...x.prix); haut = Math.max(haut, ...x.prix); } }
    if (bas === Infinity) { bas = this.bougies.at(-1).l; haut = this.bougies.at(-1).h; }
    bas = this.ech(bas); haut = this.ech(haut); const air = (haut - bas) * .06 || Math.abs(haut) * .01 || 1; bas -= air; haut += air;
    // L'échelle glisse au lieu de sauter
    if (this.bas == null || !this.o.effets) { this.bas = bas; this.haut = haut; }
    else { this.bas += (bas - this.bas) * .22; this.haut += (haut - this.haut) * .22; if (Math.abs(bas - this.bas) + Math.abs(haut - this.haut) > (haut - bas) * .002) encore = true; else { this.bas = bas; this.haut = haut; } }

    c.clearRect(0, 0, L, H); this.fond(a, b);
    c.save(); c.beginPath(); c.rect(0, 0, L - this.axeL, this.zoneH); c.clip();
    if (this.eventail) encore = this.peindreEventail(t) || encore;
    this.o.mode === 'neon' ? this.peindreNeon(a, b, vmax) : this.peindreBougies(a, b, vmax); this.peindreLignes(a, b);
    for (const d of this.dessins) encore = this.peindreDessin(d, t) || encore;
    c.restore();
    encore = this.dernier(t) || encore; if (this.viseur) this.peindreViseur();
    if (encore) this.demander();
  }

  fond(a, b) {
    const { c, L } = this, l = L - this.axeL; c.font = `500 11px ${POLICE}`; c.textBaseline = 'middle'; c.lineWidth = 1; c.strokeStyle = COULEURS.grille; c.fillStyle = COULEURS.doux;
    if (this.o.axe) {
      const bas = this.prixA(this.prixH - 14), haut = this.prixA(14), voulu = (haut - bas) / Math.max(2, this.prixH / 62), dix = 10 ** Math.floor(Math.log10(voulu)), pas = [1, 2, 2.5, 5, 10].map((k) => k * dix).find((k) => k >= voulu);
      c.textAlign = 'left';
      for (let p = Math.ceil(bas / pas) * pas; p < haut; p += pas) { const y = Math.round(this.y(p)) + .5; c.beginPath(); c.moveTo(0, y); c.lineTo(l, y); c.stroke(); c.fillText((this.o.ecrire || prix)(p), l + 8, y); }
    }
    if (!this.o.temps) return;
    const saut = Math.max(1, Math.round(92 / this.largeur)), duree = this.bougies.length > 1 ? this.bougies[1].t - this.bougies[0].t : 864e5; c.textAlign = 'center';
    for (let i = Math.ceil(a / saut) * saut; i <= b; i += saut) {
      const x = Math.round(this.x(i)) + .5; if (x < 26 || x > l - 16) continue; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, this.zoneH); c.stroke();
      const d = new Date(this.bougies[i].t); c.fillText(duree * saut < 864e5 ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : duree * saut > 864e5 * 45 ? d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }) : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), x, this.H - 10);
    }
  }
  peindreBougies(a, b, vmax) {
    const { c } = this, corps = Math.max(1, this.largeur * .64), rond = corps > 5 ? Math.min(2, corps * .16) : 0, volH = this.zoneH * .12;
    for (const sens of [1, -1]) { // deux couleurs, deux passes : bien plus rapide
      c.beginPath(); const meches = new Path2D(), volumes = new Path2D(), w = Math.max(1, Math.min(1.6, corps * .2));
      for (let i = a; i <= b; i++) {
        const k = this.bougies[i]; if ((k.c >= k.o ? 1 : -1) !== sens) continue;
        const x = this.x(i), yo = this.y(k.o), yc = this.y(k.c), h = Math.max(1, Math.abs(yo - yc)), yh = this.y(k.h);
        meches.rect(x - w / 2, yh, w, Math.max(1, this.y(k.l) - yh));
        if (rond) c.roundRect(x - corps / 2, Math.min(yo, yc), corps, h, rond); else c.rect(x - corps / 2, Math.min(yo, yc), corps, h);
        if (this.o.volume && vmax) { const v = k.v / vmax * volH; volumes.rect(x - corps / 2, this.zoneH - v, corps, v); }
      }
      c.fillStyle = sens > 0 ? COULEURS.hausse : COULEURS.baisse; c.fill(meches); c.fill(); c.globalAlpha = .3; c.fill(volumes); c.globalAlpha = 1;
    }
  }
  /** Ligne néon : plusieurs traits superposés (bien plus léger qu'un flou). */
  peindreNeon(a, b) {
    const { c } = this, B = this.bougies, p = new Path2D(), k = this.o.teinte || (B[b].c >= B[Math.max(a, 0)].c ? '#1cf2a4' : '#ff3d68'), pas = Math.max(1, Math.floor(1.2 / this.largeur));
    let der; for (let i = a; i <= b; i += pas) { der = [this.x(i), this.y(B[i].c)]; i === a ? p.moveTo(...der) : p.lineTo(...der); } if (b === B.length - 1) { der = [this.x(b), this.y(B[b].c)]; p.lineTo(...der); }
    const s = new Path2D(p); s.lineTo(der[0], this.zoneH); s.lineTo(this.x(a), this.zoneH); s.closePath(); const g = c.createLinearGradient(0, 0, 0, this.zoneH); g.addColorStop(0, k + '4d'); g.addColorStop(1, k + '00'); c.fillStyle = g; c.fill(s);
    c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = k; if (this.o.effets) { c.globalCompositeOperation = 'lighter'; for (const [w, f] of [[18, .05], [11, .09], [6, .2]]) { c.lineWidth = w; c.globalAlpha = f; c.stroke(p); } } c.globalAlpha = 1; c.lineWidth = 2.4; c.stroke(p);
    if (this.o.effets) { c.strokeStyle = '#fff'; c.globalAlpha = .6; c.lineWidth = .9; c.stroke(p); } c.restore();
    if (b === B.length - 1) { this.etincelle(...der, k); c.fillStyle = '#fff'; c.beginPath(); c.arc(...der, 3, 0, 7); c.fill(); }
  }
  peindreLignes(a, b) {
    const { c } = this; c.lineJoin = 'round';
    for (const l of this.lignes) { c.beginPath(); let trait = false; for (let i = a; i <= b; i++) { const v = l.valeurs[i]; if (v == null || isNaN(v)) { trait = false; continue; } trait ? c.lineTo(this.x(i), this.y(v)) : c.moveTo(this.x(i), this.y(v)); trait = true; } c.strokeStyle = l.couleur; c.lineWidth = l.epais || 1.6; c.globalAlpha = l.force || .9; c.stroke(); c.globalAlpha = 1; }
  }

  /** Éventail : bandes = quantiles du plus bas au plus haut, une valeur par bougie à venir. */
  peindreEventail(t) {
    const { c } = this, e = this.eventail, p = adouci(borne((t - e.debut) / 1400, 0, 1)), n = this.bougies.length - 1, depart = this.bougies[n].c, k = e.bandes[0].length * p, m = (e.bandes.length - 1) / 2;
    const trace = (q, envers) => { const pts = [[this.x(n), this.y(depart)]]; for (let i = 1; i <= Math.ceil(k); i++) { const f = i > k ? k - (i - 1) : 1, av = i > 1 ? q[i - 2] : depart, v = av + (q[i - 1] - av) * f; pts.push([this.x(n + i - 1 + f), this.y(v)]); } return envers ? pts.reverse() : pts; };
    for (let j = 0; j < m; j++) {
      c.beginPath(); [...trace(e.bandes[e.bandes.length - 1 - j]), ...trace(e.bandes[j], true)].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
      const g = c.createLinearGradient(0, this.y(e.bandes.at(-1).at(-1)), 0, this.y(e.bandes[0].at(-1))); g.addColorStop(0, 'rgba(18,184,134,.34)'); g.addColorStop(.5, 'rgba(127,155,255,.20)'); g.addColorStop(1, 'rgba(255,59,82,.34)'); c.globalAlpha = (.45 + .2 * j) * (e.histoires ? .55 : 1); c.fillStyle = g; c.fill(); c.globalAlpha = 1;
    }
    if (e.histoires) return this.peindreHistoires(e, t) || p < 1;
    const milieu = trace(e.bandes[m]); c.beginPath(); milieu.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]);
    if (p < 1) this.etincelle(...milieu.at(-1), COULEURS.blanc);
    return p < 1;
  }

  /** Les suites possibles : chemins fantômes (tous les moments ressemblants), puis une histoire en néon par sens, avec son étiquette. */
  peindreHistoires(e, t) {
    const { c } = this, n = this.bougies.length - 1, depart = this.bougies[n].c, effets = this.o.effets; let encore = false;
    const trace = (q, k) => { const p = new Path2D(); let der = [this.x(n), this.y(depart)]; p.moveTo(...der); for (let i = 1; i <= Math.ceil(k); i++) { const f = i > k ? k - (i - 1) : 1, av = i > 1 ? q[i - 2] : depart; der = [this.x(n + i - 1 + f), this.y(av + (q[i - 1] - av) * f)]; p.lineTo(...der); } return [p, der]; };
    c.save(); c.lineJoin = c.lineCap = 'round'; const pf = adouci(borne((t - e.debut) / 1100, 0, 1)); if (pf < 1) encore = true;
    c.lineWidth = 1; for (const f of e.fantomes) { c.strokeStyle = f.at(-1) > depart ? '#1cf2a4' : '#ff3d68'; c.globalAlpha = .17; c.stroke(trace(f, f.length * pf)[0]); }
    const poses = [];
    e.histoires.forEach((x, k) => {
      const brut = (t - e.debut - 500 - k * 700) / 1300, p = effets ? adouci(borne(brut, 0, 1)) : 1; if (p < 1) encore = true; if (p <= 0) return;
      const [l, der] = trace(x.prix, x.prix.length * p); c.strokeStyle = x.couleur;
      if (effets) { c.globalCompositeOperation = 'lighter'; for (const [w, a] of [[13, .05], [7, .13]]) { c.lineWidth = w; c.globalAlpha = a; c.stroke(l); } c.globalCompositeOperation = 'source-over'; }
      c.globalAlpha = x.fort ? 1 : .8; c.lineWidth = x.fort ? 2.6 : 1.7; c.stroke(l); if (p < 1) this.etincelle(...der, x.couleur); else poses.push([der, x]);
    });
    c.restore();
    for (const [der, x] of poses) { const voisin = poses.find(([, v]) => v !== x), colle = voisin && Math.abs(voisin[0][1] - der[1]) < 30 ? (der[1] < voisin[0][1] ? -15 : 15) : 0; c.fillStyle = x.couleur; c.beginPath(); c.arc(...der, 3.5, 0, 7); c.fill(); c.font = `600 12px ${POLICE}`; const l = c.measureText(x.texte).width / 2 + 11; this.pastille(Math.min(der[0], this.L - this.axeL - l), borne(der[1] + (x.sens > 0 ? -20 : 20) + colle, 14, this.prixH - 12), x.texte, x.couleur, 1); }
    return encore;
  }

  etincelle(x, y, couleur) {
    const { c } = this; if (!this.o.effets) return; const g = c.createRadialGradient(x, y, 0, x, y, 18);
    g.addColorStop(0, '#fff'); g.addColorStop(.18, couleur); g.addColorStop(1, 'transparent'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - 18, y - 18, 36, 36); c.restore();
  }
  /** type : ligne (i1,p1,i2,p2,pointille,texte) | zone (i1,p1,i2,p2,texte) | note (i1,p1,texte,cote) | point (i1,p1) | chemin (points) */
  peindreDessin(d, t) {
    const { c } = this, brut = (t - d.debut - d.attente) / d.duree; if (brut <= 0) return true;
    const p = adouci(borne(brut, 0, 1)), k = COULEURS[d.couleur] || d.couleur || COULEURS.ambre, x1 = this.x(d.i1), y1 = this.y(d.p1 ?? 0); c.save();
    if (d.type === 'ligne') {
      const x2 = x1 + (this.x(d.i2) - x1) * p, y2 = y1 + (this.y(d.p2 ?? d.p1) - y1) * p;
      if (this.o.effets) { c.shadowColor = k; c.shadowBlur = 10; } c.strokeStyle = k; c.lineWidth = d.epais || 2; if (d.pointille) c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.shadowBlur = 0; c.setLineDash([]);
      if (d.texte) { c.globalAlpha = borne(brut * 2 - 1, 0, 1); c.translate((x1 + x2) / 2, (y1 + y2) / 2); let g = Math.atan2(y2 - y1, x2 - x1); c.rotate(g); c.fillStyle = k; c.font = `600 12px ${POLICE}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(d.texte, 0, d.dessous ? 16 : -7); c.setTransform(this.toile.width / this.L, 0, 0, this.toile.height / this.H, 0, 0); c.globalAlpha = 1; }
      if (brut < 1) this.etincelle(x2, y2, k);
    } else if (d.type === 'zone') {
      const x2 = x1 + (this.x(d.i2) - x1) * p, y2 = this.y(d.p2), h = Math.abs(y2 - y1), y = Math.min(y1, y2);
      c.fillStyle = k; c.globalAlpha = .13; c.fillRect(x1, y, x2 - x1, h); c.globalAlpha = .75; c.strokeStyle = k; c.lineWidth = 1.2; c.strokeRect(x1, y, x2 - x1, h); if (d.texte) this.pastille((x1 + this.x(d.i2)) / 2, y - 14, d.texte, k, borne(brut * 2 - 1, 0, 1)); if (brut < 1) this.etincelle(x2, y + h / 2, k);
    } else if (d.type === 'point') {
      const o = this.o.effets ? (t - d.debut) / 1500 % 1 : .4; c.strokeStyle = k; c.globalAlpha = 1 - o; c.lineWidth = 1.5; c.beginPath(); c.arc(x1, y1, 5 + o * 15, 0, 7); c.stroke(); c.globalAlpha = 1; c.fillStyle = k; c.beginPath(); c.arc(x1, y1, 4.5 * p, 0, 7); c.fill(); c.restore(); return this.o.effets;
    } else if (d.type === 'note') {
      const haut = d.cote !== 'bas', y = y1 + (haut ? -26 : 26); c.strokeStyle = k; c.globalAlpha = .8 * p; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1, y1 + (y - y1) * p); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; this.pastille(x1, y + (haut ? -8 : 8), d.texte, k, p);
    } else if (d.type === 'chemin') {
      const pts = d.points.map(([i, v]) => [this.x(i), this.y(v)]), reste = p * (pts.length - 1); if (this.o.effets) { c.shadowColor = k; c.shadowBlur = 12; } c.strokeStyle = k; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); let fin = pts[0];
      for (let i = 1; i < pts.length; i++) { const f = borne(reste - i + 1, 0, 1); if (!f) break; fin = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; c.lineTo(...fin); } c.stroke(); c.shadowBlur = 0; if (brut < 1) this.etincelle(...fin, k);
    }
    c.restore(); return brut < 1;
  }
  pastille(x, y, texte, k, p = 1) {
    const { c } = this; c.save(); c.font = `650 12px ${POLICE}`; const w = c.measureText(texte).width + 20; x = borne(x, w / 2 + 4, this.L - this.axeL - w / 2 - 4); y = borne(y, 14, this.prixH - 12);
    c.globalAlpha = p; c.translate(x, y); c.scale(.7 + .3 * p, .7 + .3 * p); if (this.o.effets) { c.shadowColor = k; c.shadowBlur = 16; } c.fillStyle = k; c.beginPath(); c.roundRect(-w / 2, -11, w, 22, 11); c.fill(); c.shadowBlur = 0; c.fillStyle = '#0b0c12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texte, 0, .5); c.restore();
  }
  dernier(t) {
    const { c, L } = this, k = this.bougies.at(-1), y = this.y(k.c), l = L - this.axeL, coul = k.c >= k.o ? COULEURS.hausse : COULEURS.baisse, f = this.flash ? borne(1 - (t - this.flash) / 600, 0, 1) : 0;
    if (!this.o.axe || y < 0 || y > this.prixH) return false;
    c.strokeStyle = coul; c.globalAlpha = .55; c.setLineDash([2, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(0, y); c.lineTo(l, y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    if (f && this.o.effets) { c.shadowColor = coul; c.shadowBlur = 18 * f; } c.fillStyle = coul; c.beginPath(); c.roundRect(l + 2, y - 10, this.axeL - 4, 20, 5); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = `650 11px ${POLICE}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText((this.o.ecrire || prix)(k.c), l + 7, y + .5); return f > 0 && this.o.effets;
  }
  peindreViseur() {
    const { c, L } = this, i = borne(this.indice(this.viseur.x), 0, this.bougies.length - 1), x = this.x(i), y = borne(this.viseur.y, 0, this.prixH), l = L - this.axeL; c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([3, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, this.zoneH); c.moveTo(0, y); c.lineTo(l, y); c.stroke(); c.setLineDash([]);
    if (this.o.axe) { c.fillStyle = '#2a2d3a'; c.beginPath(); c.roundRect(l + 2, y - 10, this.axeL - 4, 20, 5); c.fill(); c.fillStyle = '#fff'; c.font = `600 11px ${POLICE}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText((this.o.ecrire || prix)(this.prixA(y)), l + 7, y + .5); }
  }

  limite(d) { const vus = (this.L - this.axeL) / this.largeur; return borne(d, -(this.bougies.length - Math.min(8, vus / 2)), vus * .6); }
  brancher() {
    const e = this.toile; e.style.touchAction = 'pan-y'; let dernier = 0, appui;
    const ici = (ev) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }, viser = (p) => { this.viseur = p; this.ecoutes.viser?.(p ? this.bougies[borne(this.indice(p.x), 0, this.bougies.length - 1)] : null); this.demander(); };
    e.addEventListener('pointerdown', (ev) => { const p = ici(ev); e.setPointerCapture(ev.pointerId); this.doigts.set(ev.pointerId, p); this.elan = 0; this.voyage = null; this.bouge = 0; clearTimeout(appui); if (ev.pointerType !== 'mouse') appui = setTimeout(() => { if (this.doigts.size === 1 && this.bouge < 6) { this.viseFixe = true; viser(p); navigator.vibrate?.(8); } }, 320); });
    e.addEventListener('pointermove', (ev) => {
      const p = ici(ev), av = this.doigts.get(ev.pointerId); if (!av) { if (ev.pointerType === 'mouse') viser(p); return; }
      if (this.viseFixe) { this.doigts.set(ev.pointerId, p); viser(p); return; }
      if (this.doigts.size === 2) { const autre = [...this.doigts].find(([id]) => id !== ev.pointerId)[1], d0 = Math.hypot(av.x - autre.x, av.y - autre.y), d1 = Math.hypot(p.x - autre.x, p.y - autre.y); if (d0 > 8) this.zoomer(d1 / d0, (p.x + autre.x) / 2); }
      else { const dx = p.x - av.x; this.bouge += Math.abs(dx) + Math.abs(p.y - av.y); this.elan = dx / this.largeur; dernier = ev.timeStamp; this.droite = this.limite(this.droite - dx / this.largeur); if (ev.pointerType === 'mouse') viser(p); }
      this.doigts.set(ev.pointerId, p); this.demander();
    });
    const fin = (ev) => { clearTimeout(appui); this.doigts.delete(ev.pointerId); if (this.viseFixe) { this.viseFixe = false; viser(null); } if (ev.timeStamp - dernier > 60 || !this.o.effets) this.elan = 0; this.demander(); };
    e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin); e.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && !this.doigts.size) viser(null); });
    e.addEventListener('wheel', (ev) => { ev.preventDefault(); this.voyage = null; if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { this.droite = this.limite(this.droite + ev.deltaX / this.largeur); this.demander(); } else this.zoomer(Math.exp(-ev.deltaY * .0014), ici(ev).x); }, { passive: false });
  }
  zoomer(f, x) { const l = borne(this.largeur * f, 1.2, 60), d = (this.L - this.axeL - x); this.droite = this.limite(this.droite + d / l - d / this.largeur); this.largeur = l; this.demander(); }
}
