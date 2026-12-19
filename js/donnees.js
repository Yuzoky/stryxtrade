// Toutes les données viennent de services publics, sans compte ni clé. Rien n'est envoyé sur l'utilisateur.
import { MARCHES, estMarche } from './marches.js';
const MS = { '15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5, '1w': 6048e5 };
const HYPER = 'https://api.hyperliquid.xyz/info';
const BINANCE = 'https://data-api.binance.vision/api/v3/';
export const DUREES = { '15m': '15 min', '1h': '1 h', '4h': '4 h', '1d': '1 jour', '1w': '1 semaine' };
const SANS_INTERET = new Set('U USDT USDC DAI USDS USDE SUSDE FDUSD TUSD PYUSD BUSD USD1 USDP RLUSD EUR EURC EURI AEUR XUSD BFUSD WBTC WETH STETH WSTETH WBETH WEETH CBBTC RETH BNSOL PAXG XAUT USDG USDF USD0 GUSD SUSDS BSC-USD USDD USDX JITOSOL MSOL'.split(' '));
const nombre = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };

async function lire(url, ms = 12000, question) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), referrerPolicy: 'no-referrer', credentials: 'omit', ...(question && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(question) }) });
  if (!r.ok) throw new Error(r.status === 429 ? 'trop de demandes' : `réponse ${r.status}`);
  return r.json();
}
/** Garde la dernière réponse : l'appli s'ouvre tout de suite, même sans Internet. */
const MEMOIRE = new Map(); // les courbes restent en mémoire vive : elles rempliraient l'espace réservé au compte
async function garde(cle, secondes, chercher) {
  if (cle.startsWith('b:')) {
    const m = MEMOIRE.get(cle); if (m && Date.now() - m.t < secondes * 1000) return m.d.slice();
    try { const d = await chercher(); if (MEMOIRE.size > 160) MEMOIRE.delete(MEMOIRE.keys().next().value); MEMOIRE.set(cle, { t: Date.now(), d }); return d.slice(); } catch (e) { if (m) return m.d.slice(); throw e; }
  }
  let vieux; try { vieux = JSON.parse(localStorage.getItem('g:' + cle)); } catch { /* abîmé : on recharge */ }
  if (vieux && Date.now() - vieux.t < secondes * 1000) return vieux.d;
  try { const d = await chercher(); try { localStorage.setItem('g:' + cle, JSON.stringify({ t: Date.now(), d })); } catch { faireDeLaPlace(); } return d; }
  catch (e) { if (vieux) return vieux.d; throw e; }
}
faireDeLaPlace(); // enlève les courbes gardées par la toute première version
function faireDeLaPlace() { Object.keys(localStorage).filter((k) => k.startsWith('g:b:')).forEach((k) => localStorage.removeItem(k)); }
/** Une image ne peut venir que des trois sites connus. */
export const image = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && ['coin-images.coingecko.com', 'assets.coingecko.com', 'assets.geckoterminal.com', 'cdn.dexscreener.com'].includes(x.hostname) ? x.href : ''; } catch { return ''; } };

/** Les cryptos, de la plus grosse à la plus petite : noms, logos, 7 derniers jours (CoinGecko) + prix en direct (Binance). */
export async function cryptos() {
  const bruts = await garde('liste', 600, async () => {
    const [a, b, paires] = await Promise.all([1, 2].map((p) => lire(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=200&page=${p}&sparkline=true&price_change_percentage=7d,30d`)).concat(lire(BINANCE + 'ticker/24hr?type=MINI&symbolStatus=TRADING')));
    const prixB = new Map(paires.filter((p) => p.symbol.endsWith('USDT')).map((p) => [p.symbol.slice(0, -4), p])), vus = new Set();
    return [...a, ...b].flatMap((c) => {
      const s = String(c.symbol).toUpperCase(); if (vus.has(s) || SANS_INTERET.has(s) || !(c.current_price > 0)) return []; vus.add(s);
      const p = prixB.get(s), direct = p && Math.abs(p.lastPrice / c.current_price - 1) < .03; // même sigle, autre jeton : écarté
      const m = c.sparkline_in_7d?.price || [], f = []; for (let i = 0; i < m.length; i += 4) f.push(+m[i].toPrecision(5)); if (m.length) f.push(c.current_price);
      return [{ s, nom: c.name, logo: image(c.image), prix: direct ? +p.lastPrice : c.current_price, ouv: direct ? +p.openPrice : c.current_price / (1 + (c.price_change_percentage_24h || 0) / 100), cap: c.market_cap, volume: c.total_volume, j7: c.price_change_percentage_7d_in_currency / 100, j30: c.price_change_percentage_30d_in_currency / 100, sommet: c.ath, jourSommet: c.ath_date, mini: f, direct: !!direct, id: c.id }];
    });
  });
  return bruts;
}

const kraken = (s) => ({ BTC: 'XBT', DOGE: 'XDG' }[s] || s) + 'USD', MINUTES = { '15m': 15, '1h': 60, '4h': 240, '1d': 1440, '1w': 10080 };
const enBougie = (k) => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[7] });
/** Or, actions, indices, monnaies… Un prix trop loin du prix de référence est écarté : mieux vaut un trou qu'un faux prix. */
export const marches = () => garde('marches', 20, async () => {
  const lots = await Promise.all([...new Set(MARCHES.map((m) => m.s.split(':')[0]))].map((dex) => lire(HYPER, 12000, { type: 'metaAndAssetCtxs', dex })));
  const vus = new Map(lots.flatMap(([m, x]) => m.universe.map((u, i) => [u.name, u.isDelisted ? null : x[i]])));
  return MARCHES.flatMap((m) => {
    const x = vus.get(m.s), p = +x?.markPx, ref = +x?.oraclePx; if (!(p > 0) || !(ref > 0) || Math.abs(p / ref - 1) > .03) return [];
    return [{ ...m, prix: p, ouv: +x.prevDayPx || p, volume: +x.dayNtlVlm || 0, direct: true }];
  });
});
/** Une action divisée (1 devient 10) fait une fausse chute énorme : on ne garde que les bougies d'après. */
const sansSaut = (B) => { for (let i = B.length - 1; i > 0; i--) { const b = B[i], x = B[i - 1].c / b.c; if (x > 2.4 || x < .42) return [{ ...b, o: b.c, h: b.c, l: b.c }, ...B.slice(i + 1)]; } return B; };
const bougiesMarche = async (s, duree, combien) => sansSaut((await lire(HYPER, 15000, { type: 'candleSnapshot', req: { coin: s, interval: duree, startTime: Math.floor(Date.now() - combien * MS[duree]), endTime: Date.now() } })).map((k) => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v * +k.c })));
/** Petites courbes de la liste : gardées une heure, demandées une par une pour ne pas fatiguer le service. */
const file = []; let enRoute = false, rafale = 12; setInterval(() => { rafale = Math.min(12, rafale + 1); }, 4000);
export function petite(s, f) {
  let l = {}; try { l = JSON.parse(localStorage.getItem('g:petites')) || {}; } catch { /* vide */ }
  if (l[s] && Date.now() - l[s].t < 36e5) return f(l[s].v); file.push([s, f]); if (!enRoute) vider();
}
async function vider() {
  enRoute = true;
  while (file.length) {
    if (rafale < 1) { await new Promise((r) => setTimeout(r, 800)); continue; } const [s, f, n = 0] = file.shift(); rafale--;
    try { const v = (await bougiesMarche(s, '4h', 42)).map((b) => b.c); let l = {}; try { l = JSON.parse(localStorage.getItem('g:petites')) || {}; } catch { /* vide */ } l[s] = { t: Date.now(), v }; try { localStorage.setItem('g:petites', JSON.stringify(l)); } catch { /* plus de place */ } f(v); } catch { if (n < 1) file.push([s, f, n + 1]); }
  }
  enRoute = false;
}
export const oublierFile = () => { file.length = 0; };
/** Ce que font vraiment les gros fonds : déclarations obligatoires à la CFTC, l'organisme public américain, une fois par semaine. */
export const fonds = (code, matiere) => garde(`fonds:${code}`, 21600, async () => {
  const [jeu, plus, moins] = matiere ? ['72hh-3qpy', 'm_money_positions_long_all', 'm_money_positions_short_all'] : ['gpe5-46if', 'lev_money_positions_long', 'lev_money_positions_short'];
  const r = await lire(`https://publicreporting.cftc.gov/resource/${jeu}.json?$select=report_date_as_yyyy_mm_dd,${plus},${moins}&$where=cftc_contract_market_code='${code}'&$order=report_date_as_yyyy_mm_dd DESC&$limit=5`.replaceAll(' ', '%20'));
  const l = r.map((x) => ({ date: x.report_date_as_yyyy_mm_dd.slice(0, 10), part: +x[plus] / (+x[plus] + +x[moins]) })).filter((x) => x.part >= 0); if (!l.length) throw new Error('rien'); return l;
});

/** Une courbe morte ou celle d'un autre jeton du même sigle est refusée : Binance continue de servir les courbes des cryptos qu'il a retirées. */
async function surs(s, duree, B, kr) {
  const pas = MS[duree]; if (Date.now() - B.at(-1).t > 2.5 * pas) throw new Error('la dernière valeur est trop vieille');
  if (kr && !B.slice(-20).some((b) => b.v > 0)) throw new Error('plus personne ne l’échange');
  const x = s === 'BTC' || s === 'ETH' ? null : (await cryptos()).find((c) => c.s === s); if (x && !x.direct && Math.abs(B.at(-1).c / x.prix - 1) > .05) throw new Error('les sources ne sont pas d’accord sur le prix');
  return B;
}
/** Bougies, de la plus vieille à la plus récente. Binance d'abord, Kraken en secours. */
export async function bougies(s, duree = '1d', combien = 1000, age = 0) {
  if (estMarche(s)) return garde(`b:${s}:${duree}:${combien}`, age || (duree === '1d' ? 300 : 30), () => bougiesMarche(s, duree, combien));
  return garde(`b:${s}:${duree}:${combien}`, duree === '1d' ? 300 : 30, async () => {
    const connu = s === 'BTC' || s === 'ETH' || (await cryptos()).find((c) => c.s === s)?.direct;
    try {
      if (!connu) throw new Error('pas de courbe sûre pour cette crypto'); let tout = [], fin = '';
      while (tout.length < combien) { const n = Math.min(1000, combien - tout.length), lot = (await lire(`${BINANCE}klines?symbol=${encodeURIComponent(s)}USDT&interval=${duree}&limit=${n}${fin}`)).map(enBougie); tout = lot.concat(tout); if (lot.length < n) break; fin = `&endTime=${lot[0].t - 1}`; }
      if (!tout.length) throw new Error('aucune bougie'); return await surs(s, duree, tout);
    } catch (e) {
      const r = await lire(`https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(kraken(s))}&interval=${MINUTES[duree]}`); const liste = r.result && Object.values(r.result).find(Array.isArray);
      if (!liste) throw e; return surs(s, duree, liste.map((k) => ({ t: k[0] * 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[6] * +k[5] })), true);
    }
  });
}
/** Bougies d'un jeton échangé hors des grandes plateformes (GeckoTerminal). */
export const bougiesJeton = (reseau, pool, duree = '1h', adresse = '') => garde(`b:${reseau}:${pool}:${duree}`, 60, async () => {
  const [g, a] = { '15m': ['minute', 15], '1h': ['hour', 1], '4h': ['hour', 4], '1d': ['day', 1] }[duree] || ['day', 1];
  const r = await lire(`https://api.geckoterminal.com/api/v2/networks/${encodeURIComponent(reseau)}/pools/${encodeURIComponent(pool)}/ohlcv/${g}?aggregate=${a}&limit=500&currency=usd${adresse ? '&token=' + encodeURIComponent(adresse) : ''}`);
  return r.data.attributes.ohlcv_list.map((k) => ({ t: k[0] * 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] })).reverse();
});
const ligneJeton = (p) => ({ reseau: p.chainId, pool: p.pairAddress, adresse: String(p.baseToken?.address || ''), nom: String(p.baseToken?.name || '?').slice(0, 40), s: String(p.baseToken?.symbol || '?').slice(0, 14), logo: image(p.info?.imageUrl), prix: nombre(p.priceUsd), j1: nombre(p.priceChange?.h24) / 100, liquide: nombre(p.liquidity?.usd) || 0, volume: nombre(p.volume?.h24) || 0, age: p.pairCreatedAt ? (Date.now() - p.pairCreatedAt) / 864e5 : null, achats: p.txns?.h24?.buys || 0, ventes: p.txns?.h24?.sells || 0 });
/** « CTO » : jetons abandonnés par leur créateur puis repris par leur communauté (DexScreener). */
export const reprises = () => garde('cto', 180, async () => {
  const l = (await lire('https://api.dexscreener.com/community-takeovers/latest/v1')).slice(0, 30), par = {}; for (const x of l) (par[x.chainId] ??= new Set()).add(x.tokenAddress);
  const r = await Promise.all(Object.entries(par).map(([r, a]) => lire(`https://api.dexscreener.com/tokens/v1/${encodeURIComponent(r)}/${[...a].slice(0, 30).map(encodeURIComponent).join(',')}`).catch(() => [])));
  const vus = new Set(); return r.flat().sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0)).filter((p) => p.baseToken && !vus.has(p.baseToken.address) && vus.add(p.baseToken.address)).map(ligneJeton);
});
export const nouveaux = () => garde('nouveaux', 120, async () => {
  const r = await lire('https://api.geckoterminal.com/api/v2/networks/trending_pools?page=1&include=base_token'), jetons = new Map((r.included || []).map((x) => [x.id, x.attributes]));
  return r.data.map((p) => { const a = p.attributes, b = jetons.get(p.relationships?.base_token?.data?.id) || {}; return { reseau: p.relationships?.network?.data?.id || p.id.split('_')[0], pool: a.address, adresse: String(b.address || ''), nom: String(b.name || a.name).slice(0, 40), s: String(b.symbol || a.name.split(' ')[0]).slice(0, 14), logo: image(b.image_url), prix: nombre(a.base_token_price_usd), j1: nombre(a.price_change_percentage?.h24) / 100, liquide: nombre(a.reserve_in_usd) || 0, volume: nombre(a.volume_usd?.h24) || 0, age: a.pool_created_at ? (Date.now() - Date.parse(a.pool_created_at)) / 864e5 : null, achats: a.transactions?.h24?.buys || 0, ventes: a.transactions?.h24?.sells || 0 }; });
});
export const humeur = () => garde('humeur', 1800, async () => { const r = await lire('https://api.alternative.me/fng/?limit=31'); return r.data.map((x) => +x.value); });
export const marche = () => garde('marche', 600, async () => { const r = await lire('https://api.coinpaprika.com/v1/global'); return { cap: r.market_cap_usd, btc: r.bitcoin_dominance_percentage / 100, jour: r.market_cap_change_24h / 100 }; });

/** Prix en direct : une seule connexion, seulement pour ce qui est à l'écran, coupée quand l'appli est cachée. */
class Direct {
  constructor(fil) { this.fil = fil; this.voulu = new Map(); this.actifs = new Set(); this.n = 0; this.attente = 1000; document.addEventListener('visibilitychange', () => document.hidden ? this.couper() : this.accorder()); addEventListener('online', () => this.accorder()); }
  suivre(qui, flux, f) { flux.length ? this.voulu.set(qui, { flux, f }) : this.voulu.delete(qui); clearTimeout(this.bientot); this.bientot = setTimeout(() => this.accorder(), 120); }
  couper() { clearTimeout(this.reprise); this.ws && (this.ws.onclose = null, this.ws.close()); this.ws = null; this.actifs.clear(); this.surEtat?.(false); }
  accorder() {
    if (document.hidden) return; const tous = new Set([...this.voulu.values()].flatMap((v) => v.flux)); if (!tous.size) return this.couper();
    if (!this.ws) return this.ouvrir(); if (this.ws.readyState !== 1) return;
    const plus = [...tous].filter((x) => !this.actifs.has(x)), moins = [...this.actifs].filter((x) => !tous.has(x)); this.actifs = tous;
    this.fil.demander(this.ws, plus, moins, ++this.n);
  }
  ouvrir() {
    clearTimeout(this.reprise); const w = this.ws = new WebSocket(this.fil.adresse); w.onopen = () => { this.attente = 1000; this.actifs.clear(); this.surEtat?.(true); this.accorder(); };
    w.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const [flux, d] = this.fil.lire(m); if (!flux) return; for (const v of this.voulu.values()) if (v.flux.includes(flux)) v.f(d); };
    clearInterval(this.coeur); if (this.fil.coeur) this.coeur = setInterval(() => w.readyState === 1 && w.send(this.fil.coeur), 45000);
    w.onclose = () => { this.ws = null; this.actifs.clear(); this.surEtat?.(false); this.reprise = setTimeout(() => this.accorder(), this.attente = Math.min(this.attente * 2, 30000)); };
  }
}
const envoyer = (w, m) => w.send(JSON.stringify(m));
const cryptosDirect = new Direct({ adresse: 'wss://data-stream.binance.vision/stream', lire: (m) => [m.stream, m.data],
  demander: (w, plus, moins, id) => { if (moins.length) envoyer(w, { method: 'UNSUBSCRIBE', params: moins, id }); if (plus.length) envoyer(w, { method: 'SUBSCRIBE', params: plus, id }); } });
// Les autres marchés : mêmes messages que ceux de Binance une fois traduits ici, pour que les écrans n'aient qu'une seule façon de lire
const sujet = (x) => { const [type, coin, interval] = x.split('|'); return interval ? { type, coin, interval } : { type, coin }; };
const marchesDirect = new Direct({ adresse: 'wss://api.hyperliquid.xyz/ws', coeur: '{"method":"ping"}',
  demander: (w, plus, moins) => { for (const x of moins) envoyer(w, { method: 'unsubscribe', subscription: sujet(x) }); for (const x of plus) envoyer(w, { method: 'subscribe', subscription: sujet(x) }); },
  lire: ({ channel, data: d }) => (channel === 'candle' ? [`candle|${d.s}|${d.i}`, { e: 'kline', s: d.s + 'USDT', k: { i: d.i, t: d.t, o: d.o, h: d.h, l: d.l, c: d.c, q: d.v * d.c } }]
    : channel === 'activeAssetCtx' && Math.abs(d.ctx.markPx / d.ctx.oraclePx - 1) <= .03 ? [`activeAssetCtx|${d.coin}`, { e: 'prix', s: d.coin + 'USDT', c: d.ctx.markPx, o: d.ctx.prevDayPx }] : []) });
export const direct = { suivre(qui, flux, f) { cryptosDirect.suivre(qui, flux.filter((x) => !x.includes('|')), f); marchesDirect.suivre(qui, flux.filter((x) => x.includes('|')), f); } };
export const fluxPrix = (s) => (estMarche(s) ? `activeAssetCtx|${s}` : `${s.toLowerCase()}usdt@miniTicker`), fluxBougie = (s, d) => (estMarche(s) ? `candle|${s}|${d}` : `${s.toLowerCase()}usdt@kline_${d}`);
export const lireBougie = (d) => ({ t: d.k.t, o: +d.k.o, h: +d.k.h, l: +d.k.l, c: +d.k.c, v: +d.k.q });
