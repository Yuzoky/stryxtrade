// Le fond : de grandes vagues grises et brillantes, qui ont la vraie forme du cours du Bitcoin.
// Chaque vague est une durée (toute l'histoire, 1 an, 3 mois, 7 jours). Dessiné une fois, puis immobile : rien à payer en batterie.
function forme(cours, points = 6) {
  const g = []; for (let i = 0; i < points; i++) { const a = Math.floor(i * cours.length / points), b = Math.max(a + 1, Math.floor((i + 1) * cours.length / points)); let s = 0; for (let k = a; k < b; k++) s += Math.log(cours[k]); g.push(s / (b - a)); }
  const bas = Math.min(...g), haut = Math.max(...g); return g.map((x) => (x - bas) / (haut - bas || 1));
}
function courbe(p, pts) { p.moveTo(...pts[0]); for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }

export const FORMES_DEPART = [[0, .2, .45, .5, .8, .7], [.5, .9, .8, .6, .3, 0], [1, .8, .7, .35, .1, .15], [.2, .1, .5, .5, 1, .9]];
export const formesDe = (jours, heures) => [forme(jours), forme(jours.slice(-365)), forme(jours.slice(-90)), forme(heures?.length > 20 ? heures : jours.slice(-21))];

export class Paysage {
  constructor(toile) { this.t = toile; this.f = FORMES_DEPART; this.effets = true; new ResizeObserver(() => this.peindre()).observe(toile); }
  mettre(formes) {
    const avant = this.f; if (!this.effets) { this.f = formes; return this.peindre(); } const t0 = performance.now();
    const pas = (t) => { const p = Math.min(1, (t - t0) / 1600), e = 1 - (1 - p) ** 4; this.f = formes.map((v, k) => v.map((x, i) => avant[k][i] + (x - avant[k][i]) * e)); this.peindre(); if (p < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas);
  }
  peindre() {
    const L = this.t.clientWidth, H = this.t.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5); if (!L) return;
    if (this.t.width !== Math.round(L * d) || this.t.height !== Math.round(H * d)) { this.t.width = Math.round(L * d); this.t.height = Math.round(H * d); }
    const c = this.t.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    let g = c.createLinearGradient(0, 0, L, H * .5); g.addColorStop(0, '#5d5b64'); g.addColorStop(1, '#3b3941'); c.fillStyle = g; c.fillRect(0, 0, L, H);
    // [hauteur, creux, clair près du bord, sombre en bas, éclat du bord]
    const couches = [[.06, .17, '#1b191f', '#2a2830', .55], [.25, .13, '#67656f', '#2c2a31', .9], [.47, .15, '#121016', '#0b0a0e', .95], [.78, .11, '#34323a', '#0d0c10', .5]];
    couches.forEach(([y, amp, clair, sombre, eclat], k) => {
      const v = this.f[k], pts = v.map((x, i) => [L * (-.04 + 1.08 * i / (v.length - 1)), H * (y + amp * (1 - x))]), p = new Path2D(); courbe(p, pts); const bord = new Path2D(p); p.lineTo(L * 1.1, H); p.lineTo(-L * .1, H); p.closePath();
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.shadowOffsetY = -8; g = c.createLinearGradient(0, H * y, L * .25, H * Math.min(1, y + .5)); g.addColorStop(0, clair); g.addColorStop(1, sombre); c.fillStyle = g; c.fill(p); c.restore();
      g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, `rgba(255,255,255,${eclat * .25})`); g.addColorStop(.35 + .1 * k, `rgba(255,255,255,${eclat})`); g.addColorStop(1, `rgba(255,255,255,${eclat * .35})`);
      c.strokeStyle = g; c.lineWidth = 7; c.globalAlpha = .10; c.stroke(bord); c.lineWidth = 1.4; c.globalAlpha = .9; c.stroke(bord); c.globalAlpha = 1;
    });
  }
}
