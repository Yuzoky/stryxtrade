// Verre aux bords courbés : découpe calculée selon la taille, liseré nacré par-dessus.
// creux = { haut, droite, bas, gauche } en pixels : de combien ce côté rentre en son milieu.
let n = 0;
export function cheminVerre(L, H, r, { haut = 0, droite = 0, bas = 0, gauche = 0 } = {}) {
  r = Math.min(r, L / 2, H / 2); const f = (x) => x.toFixed(1);
  return `M${f(r)} 0 C${f(L * .35)} ${f(haut * 1.33)} ${f(L * .65)} ${f(haut * 1.33)} ${f(L - r)} 0 Q${f(L)} 0 ${f(L)} ${f(r)} C${f(L - droite * .5)} ${f(H * .3)} ${f(L - droite * 2.1)} ${f(H * .62)} ${f(L)} ${f(H - r)} Q${f(L)} ${f(H)} ${f(L - r)} ${f(H)} C${f(L * .65)} ${f(H - bas * 1.33)} ${f(L * .35)} ${f(H - bas * 1.33)} ${f(r)} ${f(H)} Q0 ${f(H)} 0 ${f(H - r)} C${f(gauche * 1.33)} ${f(H * .65)} ${f(gauche * 1.33)} ${f(H * .35)} 0 ${f(r)} Q0 0 ${f(r)} 0 Z`;
}
export function courber(el, { rayon = 26, creux = {} } = {}) {
  const id = `nacre${++n}`, lisere = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); lisere.setAttribute('class', 'lisere'); lisere.setAttribute('aria-hidden', 'true');
  lisere.innerHTML = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".3" stop-color="#d9c8ff" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity=".22"/><stop offset=".8" stop-color="#bff4ee" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient></defs><path fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="9"/><path fill="none" stroke="url(#${id})" stroke-width="2.4"/>`;
  el.append(lisere); const traits = lisere.querySelectorAll('path');
  const tailler = () => { const L = el.offsetWidth, H = el.offsetHeight; if (!L || !H) return; const p = cheminVerre(L, H, rayon, typeof creux === 'function' ? creux(L, H) : creux); el.style.clipPath = `path("${p}")`; lisere.setAttribute('viewBox', `0 0 ${L} ${H}`); traits.forEach((t) => t.setAttribute('d', p)); };
  new ResizeObserver(tailler).observe(el); tailler(); return tailler;
}
