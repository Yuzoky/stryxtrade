// Tout ce qui n'est pas une crypto : or, métaux, énergie, indices, actions, monnaies, taux.
// Prix : contrats Hyperliquid qui suivent le vrai prix (noms vérifiés dans leurs fiches officielles le 19/12/2026). Service public, sans compte ni clé.
export const FAMILLES = { matieres: 'Or et matières', actions: 'Actions', indices: 'Indices et fonds', monnaies: 'Monnaies', taux: 'Taux', levier: 'Avec levier' };
const L = (famille, lignes) => lignes.trim().split('\n').map((l) => { const [id, nom, quoi, plus = ''] = l.split('|').map((x) => x.trim()), o = { s: id.includes(':') ? id : 'xyz:' + id, nom, famille, quoi, u: '$', avis: [] }; for (const p of plus.split(' ').filter(Boolean)) { const [k, v] = p.split('='); if (k === 'avis') o.avis = v.split(','); else o[k] = v.replaceAll('_', ' '); } return o; });
// avis = sujets d'avis de pros ; long = historique long mesuré (marches.json) ; fonds = code CFTC des positions des gros fonds ; u = unité
export const MARCHES = [
  ...L('matieres', `
GOLD|Or|Une once d’or, 31,1 grammes|avis=or long=or fonds=088691
SILVER|Argent|Une once d’argent|avis=argent fonds=084691
PLATINUM|Platine|Une once de platine : pots catalytiques, bijoux|avis=platine fonds=076651
PALLADIUM|Palladium|Une once de palladium : surtout pour les voitures|avis=palladium fonds=075651
COPPER|Cuivre|Une livre de cuivre, 454 grammes : câbles, voitures, usines|avis=cuivre fonds=085692
CL|Pétrole américain|Un baril de WTI, 159 litres|avis=petrole long=petrole fonds=067651
BRENTOIL|Pétrole Brent|Un baril de Brent, la référence en Europe|avis=petrole long=brent
NATGAS|Gaz naturel|Le gaz américain, référence Henry Hub|avis=gaz long=gaz fonds=023651
HO|Diesel|Un gallon de diesel, 3,8 litres, à New York|avis=petrole
URNM|Mines d’uranium|Un fonds de sociétés qui extraient l’uranium|avis=uranium societe=1
para:GDX|Mines d’or|Un fonds de sociétés qui extraient l’or|avis=or
USAR|USA Rare Earth|Terres rares et aimants|societe=1`),
  ...L('indices', `
SP500|S&P 500|Les 500 plus grosses sociétés américaines|avis=sp500,indices long=sp500 fonds=13874A u=pts
XYZ100|100 géants de la tech|Cent très grosses sociétés cotées aux États-Unis, surtout la tech|avis=nasdaq,techno fonds=209742 u=pts
JP225|Japon 225|Les 225 grandes sociétés du Japon|avis=japon u=pts
KR200|Corée 200|Les 200 grandes sociétés de Corée du Sud|avis=coree u=pts
NIFTY|Inde, Nifty 50|Les 50 grandes sociétés d’Inde|avis=emergents u=pts
MAGS|Les 7 magnifiques|Apple, Microsoft, Nvidia, Google, Amazon, Meta et Tesla à parts égales|avis=techno
SMH|Puces électroniques|Un fonds des fabricants de puces|avis=techno
DRAM|Mémoires d’ordinateur|Un fonds des fabricants de mémoire|avis=techno
para:IGV|Logiciels|Un fonds des éditeurs de logiciels américains|avis=techno
XLE|Pétrolières américaines|Un fonds des grandes sociétés d’énergie|avis=petrole
XBI|Biotechnologies|Un fonds de sociétés de biotechnologie|
KRE|Banques régionales|Un fonds de banques régionales américaines|
EWY|Corée du Sud|Un fonds d’actions coréennes|avis=coree
EWJ|Japon|Un fonds d’actions japonaises|avis=japon
EWT|Taïwan|Un fonds d’actions de Taïwan|avis=emergents
EWZ|Brésil|Un fonds d’actions brésiliennes|avis=emergents
KSTR|Chine, STAR 50|Un fonds de 50 sociétés de la tech chinoise|avis=emergents
NCLD|Nuages pour l’IA|Un fonds de loueurs de puissance de calcul|avis=techno
LYTE|Fibre et lumière|Un fonds de sociétés d’optique|avis=techno`),
  ...L('actions', `
NVDA|Nvidia|Puces pour l’IA et les cartes graphiques|avis=nvda,techno
AAPL|Apple|iPhone, Mac et services|avis=aapl,techno
MSFT|Microsoft|Windows, Xbox, nuage et IA|avis=msft,techno
GOOGL|Alphabet (Google)|Recherche, YouTube, Android|avis=googl,techno
AMZN|Amazon|Boutique en ligne et serveurs|avis=amzn,techno
META|Meta|Instagram, WhatsApp, Facebook|avis=meta,techno
TSLA|Tesla|Voitures électriques, batteries, robots|avis=tsla,techno
SPCX|SpaceX|Fusées et Internet Starlink|
RBLX|Roblox|La plateforme de jeux|
TTWO|Take-Two|GTA, Red Dead, NBA 2K|
NFLX|Netflix|Films et séries|
AMD|AMD|Processeurs et cartes graphiques|avis=techno
INTC|Intel|Processeurs|avis=techno
AVGO|Broadcom|Puces et logiciels|avis=techno
QCOM|Qualcomm|Puces de téléphones|avis=techno
ARM|Arm|Plans de processeurs|avis=techno
TSM|TSMC|Le plus gros fabricant de puces du monde|avis=techno
ASML|ASML|Machines qui gravent les puces|avis=techno
AMAT|Applied Materials|Machines pour faire les puces|avis=techno
LRCX|Lam Research|Machines pour faire les puces|avis=techno
MU|Micron|Mémoires|avis=techno
SNDK|Sandisk|Mémoires et cartes SD|avis=techno
WDC|Western Digital|Disques durs|avis=techno
MRVL|Marvell|Puces de réseau|avis=techno
SMSN|Samsung|Téléphones, écrans et mémoires|avis=coree,techno
SKHX|SK hynix|Mémoires pour l’IA, Corée|avis=coree,techno
KIOXIA|Kioxia|Mémoires, Japon|avis=japon,techno
CBRS|Cerebras|Puces géantes pour l’IA|avis=techno
ANT|Anthropic|IA, famille Claude|avis=techno
ORCL|Oracle|Bases de données et serveurs|avis=techno
IBM|IBM|Informatique d’entreprise|avis=techno
PLTR|Palantir|Analyse de données|avis=techno
DELL|Dell|Ordinateurs et serveurs|avis=techno
CRWV|CoreWeave|Loue des puces pour l’IA|avis=techno
NBIS|Nebius|Loue des puces pour l’IA|avis=techno
SNOW|Snowflake|Données dans le nuage|avis=techno
NOW|ServiceNow|Logiciels d’entreprise|avis=techno
APP|AppLovin|Publicité dans les jeux mobiles|avis=techno
NET|Cloudflare|Protège et accélère les sites|avis=techno
CRWD|CrowdStrike|Sécurité informatique|avis=techno
PANW|Palo Alto Networks|Sécurité informatique|avis=techno
QNT|Quantinuum|Ordinateurs quantiques|avis=techno
COST|Costco|Supermarchés|
EBAY|eBay|Vente entre particuliers|
BABA|Alibaba|Boutique en ligne chinoise|avis=emergents
SHEIN|Shein|Mode en ligne|avis=emergents
RDDT|Reddit|Forums|
ZM|Zoom|Appels vidéo|
DKNG|DraftKings|Paris sportifs|
GME|GameStop|Magasins de jeux vidéo|
NOK|Nokia|Réseaux de téléphone|
BB|BlackBerry|Logiciels de sécurité et de voiture|
RIVN|Rivian|Voitures électriques|
HYUNDAI|Hyundai|Voitures, Corée|avis=coree
UNITREE|Unitree|Robots, Chine|avis=emergents
RKLB|Rocket Lab|Fusées|
LLY|Eli Lilly|Médicaments|
MRNA|Moderna|Vaccins|
HIMS|Hims & Hers|Santé en ligne|
CVX|Chevron|Pétrole|avis=petrole
GEV|GE Vernova|Centrales et réseaux électriques|
BE|Bloom Energy|Piles à combustible|
para:VST|Vistra|Électricité|
BX|Blackstone|Gère de l’argent et des immeubles|avis=immobilier
ICE|Intercontinental Exchange|La société de la Bourse de New York|
ACN|Accenture|Conseil aux entreprises|
SOFTBANK|SoftBank|Investisseur dans la tech, Japon|avis=japon
RELIANCE|Reliance|Énergie, magasins et télécoms, Inde|avis=emergents
COIN|Coinbase|Plateforme de cryptos|avis=cryptos
HOOD|Robinhood|Application de bourse|
CRCL|Circle|Crée le jeton USDC|avis=cryptos
MSTR|Strategy|Société remplie de Bitcoin|avis=btc,cryptos
BMNR|BitMine|Société remplie d’Ethereum|avis=eth,cryptos`),
  ...L('monnaies', `
EUR|Euro|Combien de dollars pour un euro|avis=euro long=euro fonds=099741
GBP|Livre anglaise|Combien de dollars pour une livre|avis=livre long=livre fonds=096742
JPY|Dollar contre yen|Combien de yens pour un dollar. Si ça monte, le yen s’affaiblit|avis=yen long=yen fonds=097741 u=¥ inverse=1`),
  ...L('taux', `
para:10Y|Taux américain 10 ans|L’intérêt que paie l’État américain sur 10 ans|avis=obligations u=%
para:2Y|Taux américain 2 ans|L’intérêt que paie l’État américain sur 2 ans|avis=obligations u=%
para:30Y|Taux américain 30 ans|L’intérêt que paie l’État américain sur 30 ans|avis=obligations u=%
TLT|Obligations longues|Un fonds de prêts à l’État américain. Il baisse quand les taux montent|avis=obligations,etf`),
  ...L('levier', `
TQQQ|Tech × 3|Trois fois la hausse ou la baisse du jour de la tech|avis=techno
SOXL|Puces × 3|Trois fois la hausse ou la baisse du jour des puces|avis=techno
SOXS|Puces × −3|Gagne quand les puces baissent, trois fois par jour|avis=techno
KORU|Corée × 3|Trois fois la hausse ou la baisse du jour de la Corée|avis=coree
MUU|Micron × 2|Deux fois la hausse ou la baisse du jour de Micron|avis=techno`),
];
/** Une pastille de couleur avec le sigle, à la place du logo : on ne copie pas les logos des marques. */
const TEINTES = { matieres: '#ffc060', actions: '#8fb0ff', indices: '#1cf2a4', monnaies: '#58b8ff', taux: '#c9a6ff', levier: '#ff5c80' };
for (const m of MARCHES) m.teinte = TEINTES[m.famille];
const PAR = new Map(MARCHES.map((m) => [m.s, m]));
export const estMarche = (s) => PAR.has(s);
export const ficheMarche = (s) => PAR.get(s);
