'use strict';
/* Glyphonyx — jeu TCG en ligne (fangame non officiel et gratuit).
   Comptes pseudo+mot de passe, inscription par e-mail vérifié ou Discord,
   état joueur dans Supabase (players/offers), économie et tirages côté
   serveur. Aucun secret dans ce fichier : SUPABASE_URL,
   SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY), ADMIN_CODE,
   DISCORD_CLIENT_ID/SECRET et la clé d'envoi e-mail (BREVO_API_KEY ou
   RESEND_API_KEY) viennent uniquement des variables d'environnement.
   Voir AUTH-SETUP.md pour la configuration et l'activation obligatoire. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, ROOT = __dirname;
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog.json'), 'utf8'));
/* Version du site : empreinte du code servi, change à chaque déploiement.
   Le client la surveille pour proposer la mise à jour sans forcer. */
const APP_VERSION = (() => {
  try {
    const h = crypto.createHash('sha256');
    h.update(fs.readFileSync(path.join(ROOT, 'public/index.html')));
    h.update(fs.readFileSync(__filename));
    return h.digest('hex').slice(0, 16);
  } catch { return 'dev'; }
})();
let SETS = catalog.sets.slice();
const CARDS = catalog.cards;
const byId = new Map(), bySet = new Map();
for (const c of CARDS) { byId.set(c.id, c); if (!bySet.has(c.setId)) bySet.set(c.setId, []); bySet.get(c.setId).push(c); }
/* Cartes légendaires secrètes (demande Nyx 20/12) : les 3 Mew RGB du
   30ᵉ Anniversaire et le Dracaufeu 1re édition du Set de Base sont les
   cartes les plus rares du jeu. Elles sont exclues de tous les
   emplacements normaux d'un booster (communes, peu communes, rare
   garantie, emplacement pondéré, pity, booster typé) et ne peuvent
   tomber que via un tirage séparé de 0,1 % par carte et par booster
   (1 booster sur 1 000 pour une carte précise ; 0,3 % pour un Mew RGB
   quelconque). C'est volontairement très en dessous des 1 % demandés :
   les autres cartes les plus rares de ces extensions tombent à
   ≈ 1,9 % par carte dans le 30ᵉ Anniversaire (emplacements de repli,
   faute de Peu commune) et ≈ 3,2 % dans le Set de Base, donc à 0,1 %
   les légendaires sont environ 20 à 30 fois plus rares que tout le
   reste. Rang 8, au-dessus des Hyper rares. */
const LEGENDARY_PULL_RARITY = {
  '30th-R': 'RGB Rare — Légendaire secrète',
  '30th-G': 'RGB Rare — Légendaire secrète',
  '30th-B': 'RGB Rare — Légendaire secrète',
  'base1-4': '1re édition — Légendaire secrète'
};
const LEGENDARY_PULL_CHANCE = 0.001; /* 0,1 % par carte et par booster */
const isLegendaryPull = c => !!(c && LEGENDARY_PULL_RARITY[c.id]);
function normalizeLegendaryPull(c) {
  if (isLegendaryPull(c)) c.rarity = LEGENDARY_PULL_RARITY[c.id];
  return c;
}
CARDS.forEach(normalizeLegendaryPull);
/* Extensions complètes : toutes les cartes ont une image affichable (FR ou EN
   déjà résolue dans le catalogue). Les extensions incomplètes restent
   connues pour la collection/album des joueurs qui les ont.
   Les 9 extensions « rares » ci-dessous sont réservées au pass : pas de
   vente en boutique, pas de pioche mystère, pas de récompense normale
   (quotidien, quêtes, album). Toutes les autres extensions complètes,
   y compris celles récupérées de la version Discord débuguée (McDonald's,
   promos, POP, kits, classiques, galeries, spéciales), sont en boutique. */
const RARE_SET_IDS = new Set([
  'mee', 'basep', 'dc1', 'xy0', 'dpp', 'base3', 'base2', 'neo3', 'sm115'
]);
/* Prix spéciaux boutique, après audit des 194 extensions : certaines
   contiennent presque uniquement des cartes de rang élevé, revendables
   bien au-delà du prix normal d'un booster (400). Sans prix spécial,
   acheter puis revendre les doublons générerait des pièces en boucle.
   Les prix ci-dessous restent au-dessus de la valeur moyenne de revente
   d'un booster classique et typé, promo week-end −20 % incluse
   (coffres ≈ 14 200-14 850, galeries ≈ 800-3 250, Célébrations ≈ 1 190,
   30ᵉ Anniversaire ≈ 690, Détective Pikachu ≈ 545, Pokémon GO ≈ 465,
   Destinées de Paldea ≈ 520 le week-end). */
const SPECIAL_PACK_PRICES = {
  sma: 20000, 'swsh4.5sv': 20000,
  swsh9tg: 4500, swsh10tg: 4500, swsh11tg: 4500, swsh12tg: 4500, 'swsh12.5gg': 4500,
  cel25: 1600, '30th': 1000, det1: 800, 'swsh10.5': 700,
  'sv04.5': 700, 'swsh3.5': 600, 'sm3.5': 600, xy10: 600
};
const COMPLETE_SETS = SETS.filter(x => { const a = bySet.get(x.id) || []; return a.length > 0 && a.every(c => c.image); });
const COMPLETE_IDS = new Set(COMPLETE_SETS.map(x => x.id));
const NORMAL_SETS = COMPLETE_SETS.filter(x => !RARE_SET_IDS.has(x.id));
const NORMAL_IDS = new Set(NORMAL_SETS.map(x => x.id));
SETS.forEach(x => {
  x.complete = COMPLETE_IDS.has(x.id);
  x.rare = RARE_SET_IDS.has(x.id);
  x.shopAvailable = NORMAL_IDS.has(x.id);
  x.packPrice = SPECIAL_PACK_PRICES[x.id] || 400;
  x.count = (bySet.get(x.id) || []).length || x.count;
});
/* Logos manquants dans le catalogue mais existants chez TCGdex (vérifiés en
   réel, FR/EN webp/png). Règne Delta (me06) et Méga-Évolution Énergie (mee)
   n'ont aucun logo chez TCGdex (FR/EN, webp/png, logo et symbol testés en
   404) : on utilise une carte phare de l'extension comme image, recadrée
   côté client (logoCard), plutôt qu'un badge initiales. */
const LOGO_FIX = {
  '30th': 'https://assets.tcgdex.net/fr/me/30th/logo.png',
  base1: 'https://assets.tcgdex.net/en/base/base1/logo.webp',
  basep: 'https://assets.tcgdex.net/en/base/basep/logo.png',
  dpp: 'https://assets.tcgdex.net/en/dp/dpp/logo.webp'
};
/* Cartes phares : Méga-Rayquaza-ex de Règne Delta, Énergie Feu de
   Méga-Évolution Énergie, Ancient Mew pour Promos diverses (scan Scrydex,
   aucune image TCGdex/Pokécardex/Pokedexia disponible pour miscp). */
const LOGO_CARD_FIX = {
  me06: 'https://assets.tcgdex.net/fr/me/me06/084/low.webp',
  mee: 'https://assets.tcgdex.net/fr/swsh/swsh12.5/153/low.webp',
  miscp: 'https://images.scrydex.com/pokemon/miscp_ja-101/large'
};
SETS.forEach(x => {
  if (!x.logo && LOGO_FIX[x.id]) x.logo = LOGO_FIX[x.id];
  if (!x.logo && LOGO_CARD_FIX[x.id]) { x.logo = LOGO_CARD_FIX[x.id]; x.logoCard = true; }
});
/* Extensions sans logo propre (McDonald's, kits, promos, galeries,
   coffres, classiques...) : logo de l'extension parente quand il existe,
   sinon vraie carte phare de l'extension comme image de booster,
   plutôt qu'un badge initiales. */
const LOGO_PARENT = {
  '30th-c': '30th', cel25cc: 'cel25', sma: 'sm115', 'swsh4.5sv': 'swsh4.5',
  swsh9tg: 'swsh9', swsh10tg: 'swsh10', swsh11tg: 'swsh11',
  swsh12tg: 'swsh12', 'swsh12.5gg': 'swsh12.5', sve: 'sv01', svp: 'sv01',
  mep: 'mee'
};
SETS.forEach(x => {
  if (x.logo) return;
  const parent = SETS.find(s => s.id === LOGO_PARENT[x.id]);
  if (parent && parent.logo && !parent.logoCard) { x.logo = parent.logo; return; }
  const cards = (bySet.get(x.id) || []).filter(c => c.image);
  const card = cards.find(c => /pikachu/i.test(c.name))
    || cards.find(c => /ex|vmax|vstar|shiny|illustration/i.test(c.name + ' ' + (c.rarity || '')))
    || cards[0];
  if (card) {
    x.logo = card.image.includes('assets.tcgdex.net') && !/\.(webp|png|jpe?g)$/i.test(card.image)
      ? card.image + '/low.webp' : card.image;
    x.logoCard = true;
  }
});
/* Vraies images de boosters par extension (recherche 21/12) :
   - Scrydex (images.scrydex.com, produits scellés) : 125 extensions,
     vérifiées une à une (image réelle, pas le placeholder Scrydex ;
     coffrets/ETB/blisters écartés : cel25, me06, xy0, mep, si1, miscp, basep).
   - Bulbagarden Archives (miniatures 400px) : 19 extensions sans image
     Scrydex (Set de Base FR, Jungle, Fossile, Team Rocket, Gym, Neo,
     Legendary Collection, Célébrations, 30e Anniversaire, McDonald's
     2021-2024, Poké Card Creator, Règne Delta).
   - Galeries/coffres/classiques : booster de l'extension parente
     (même pochette physique) : 9 extensions.
   Total : 153/203 extensions, 148/194 en boutique. Sans booster réel
   connu (repli logo côté client) : promos, kits dresseur, McDonald's
   2011-2019, Southern Islands, Rumble, Futsal, énergies, Best of Game,
   My First Battle, Yellow A, Zarbi, Bienvenue à Kalos. */
const BOOSTER_SCRYDEX_IDS = new Set(["base4", "bw1", "bw10", "bw11", "bw2", "bw3", "bw4", "bw5", "bw6", "bw7", "bw8", "bw9", "col1", "dc1", "det1", "dp1", "dp2", "dp3", "dp4", "dp5", "dp6", "dp7", "dv1", "ecard1", "ecard2", "ecard3", "ex1", "ex10", "ex11", "ex12", "ex13", "ex14", "ex15", "ex16", "ex2", "ex3", "ex4", "ex5", "ex6", "ex7", "ex8", "ex9", "g1", "hgss1", "hgss2", "hgss3", "hgss4", "pl1", "pl2", "pl3", "pl4", "pop1", "pop2", "pop3", "pop4", "pop5", "pop6", "pop7", "pop8", "pop9", "sm1", "sm10", "sm11", "sm115", "sm12", "sm2", "sm3", "sm4", "sm5", "sm6", "sm7", "sm8", "sm9", "sv10", "swsh1", "swsh10", "swsh11", "swsh12", "swsh2", "swsh3", "swsh4", "swsh5", "swsh6", "swsh7", "swsh8", "swsh9", "xy1", "xy10", "xy11", "xy12", "xy2", "xy3", "xy4", "xy5", "xy6", "xy7", "xy8", "xy9"]);
const BOOSTER_SCRYDEX_ALIAS = {
  "me01": "me1",
  "me02": "me2",
  "me02.5": "me2pt5",
  "me03": "me3",
  "me04": "me4",
  "me05": "me5",
  "sm3.5": "sm35",
  "sm7.5": "sm75",
  "sv01": "sv1",
  "sv02": "sv2",
  "sv03": "sv3",
  "sv03.5": "sv3pt5",
  "sv04": "sv4",
  "sv04.5": "sv4pt5",
  "sv05": "sv5",
  "sv06": "sv6",
  "sv06.5": "sv6pt5",
  "sv07": "sv7",
  "sv08": "sv8",
  "sv08.5": "sv8pt5",
  "sv09": "sv9",
  "sv10.5b": "zsv10pt5",
  "sv10.5w": "rsv10pt5",
  "swsh10.5": "pgo",
  "swsh12.5": "swsh12pt5",
  "swsh3.5": "swsh35",
  "swsh4.5": "swsh45"
};
const BOOSTER_BULBA = {
  "2021swsh": "https://archives.bulbagarden.net/media/upload/thumb/c/c3/McDonalds_Collection_2021_Booster.jpg/400px-McDonalds_Collection_2021_Booster.jpg",
  "2022swsh": "https://archives.bulbagarden.net/media/upload/thumb/5/5a/McDonalds_Collection_2022_Booster.jpg/400px-McDonalds_Collection_2022_Booster.jpg",
  "2023sv": "https://archives.bulbagarden.net/media/upload/thumb/7/78/McDonalds_Collection_2023_Booster.jpg/400px-McDonalds_Collection_2023_Booster.jpg",
  "2024sv": "https://archives.bulbagarden.net/media/upload/b/b1/McDonalds_Collection_2024_Booster.jpg",
  "30th": "https://archives.bulbagarden.net/media/upload/thumb/4/47/30th_Celebration_Booster.png/400px-30th_Celebration_Booster.png",
  "base1": "https://archives.bulbagarden.net/media/upload/thumb/4/4d/Base_Set_Booster_Charizard_FR.jpg/400px-Base_Set_Booster_Charizard_FR.jpg",
  "base2": "https://archives.bulbagarden.net/media/upload/thumb/c/c4/Jungle_Booster_Flareon.jpg/400px-Jungle_Booster_Flareon.jpg",
  "base3": "https://archives.bulbagarden.net/media/upload/1/1b/Fossil_Booster_Zapdos.jpg",
  "base5": "https://archives.bulbagarden.net/media/upload/thumb/1/1c/Team_Rocket_Booster_Giovanni.jpg/400px-Team_Rocket_Booster_Giovanni.jpg",
  "cel25": "https://archives.bulbagarden.net/media/upload/thumb/b/b9/Celebrations_Booster.jpg/400px-Celebrations_Booster.jpg",
  "ex5.5": "https://archives.bulbagarden.net/media/upload/8/8e/Pok%C3%A9_Card_Creator_Pack_front.png",
  "gym1": "https://archives.bulbagarden.net/media/upload/thumb/4/4b/Gym_Heroes_Booster_Brock.jpg/400px-Gym_Heroes_Booster_Brock.jpg",
  "gym2": "https://archives.bulbagarden.net/media/upload/8/8a/Gym_Challenge_Booster_Giovanni.jpg",
  "lc": "https://archives.bulbagarden.net/media/upload/d/d9/Legendary_Collection_Booster_Mewtwo.jpg",
  "me06": "https://archives.bulbagarden.net/media/upload/thumb/9/9c/ME6_Booster_Mega_Rayquaza.png/400px-ME6_Booster_Mega_Rayquaza.png",
  "neo1": "https://archives.bulbagarden.net/media/upload/8/80/Neo_Genesis_Booster_Lugia.jpg",
  "neo2": "https://archives.bulbagarden.net/media/upload/7/7a/Neo_Discovery_Booster_Umbreon.jpg",
  "neo3": "https://archives.bulbagarden.net/media/upload/thumb/5/56/Neo_Revelation_Booster_Suicune.jpg/400px-Neo_Revelation_Booster_Suicune.jpg",
  "neo4": "https://archives.bulbagarden.net/media/upload/e/e0/Neo_Destiny_Booster_Tyranitar.jpg"
};
const BOOSTER_PARENT = {
  "30th-c": "30th",
  "cel25cc": "cel25",
  "sma": "sm115",
  "swsh10tg": "swsh10",
  "swsh11tg": "swsh11",
  "swsh12.5gg": "swsh12.5",
  "swsh12tg": "swsh12",
  "swsh4.5sv": "swsh4.5",
  "swsh9tg": "swsh9"
};
SETS.forEach(x => {
  if (BOOSTER_BULBA[x.id]) x.booster = BOOSTER_BULBA[x.id];
  else if (BOOSTER_SCRYDEX_ALIAS[x.id]) x.booster = 'https://images.scrydex.com/pokemon/' + BOOSTER_SCRYDEX_ALIAS[x.id] + '-s1/medium';
  else if (BOOSTER_SCRYDEX_IDS.has(x.id)) x.booster = 'https://images.scrydex.com/pokemon/' + x.id + '-s1/medium';
  else x.booster = null;
});
SETS.forEach(x => {
  if (!x.booster && BOOSTER_PARENT[x.id]) {
    const p = SETS.find(y => y.id === BOOSTER_PARENT[x.id]);
    if (p && p.booster) x.booster = p.booster;
  }
});
const SB = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const localFile = path.join(ROOT, 'data/local-db.json');
let local = { players: [], offers: [] };
try { local = JSON.parse(fs.readFileSync(localFile, 'utf8')); } catch {}
const saveLocal = () => { if (!SB) { try { fs.writeFileSync(localFile, JSON.stringify(local)); } catch {} } };

const readCache = { players: null, offers: null };
function invalidateReadCache() { readCache.players = null; readCache.offers = null; }
async function cachedRead(kind, loader) {
  const now = Date.now();
  const hit = readCache[kind];
  if (hit && now - hit.at < 1200) return structuredClone(await hit.promise);
  const promise = loader();
  readCache[kind] = { at: now, promise };
  try { return structuredClone(await promise); }
  catch (e) { if (readCache[kind] && readCache[kind].promise === promise) readCache[kind] = null; throw e; }
}
async function sb(table, method = 'GET', body, query = '') {
  if (method !== 'GET') invalidateReadCache();
  const r = await fetch(`${SB}/rest/v1/${table}${query}`, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation,resolution=merge-duplicates' },
    body: body ? JSON.stringify(body) : undefined
  });
  const t = await r.text();
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : [];
}
async function getPlayers() {
  const a = SB ? await cachedRead('players', () => sb('players', 'GET', null, '?select=*')) : local.players;
  a.forEach(p => migrate(p)); return a;
}
async function getPlayer(u) {
  const a = SB ? await sb('players', 'GET', null, `?username=eq.${encodeURIComponent(u)}&select=*`) : local.players.filter(p => p.username === u);
  if (a[0]) migrate(a[0]);
  return a[0];
}
async function putPlayer(p) {
  migrate(p); p.score = score(p.state); p.updated_at = new Date().toISOString();
  if (SB) await sb('players', 'POST', p, '?on_conflict=username');
  else { const i = local.players.findIndex(x => x.username === p.username); i < 0 ? local.players.push(p) : local.players[i] = p; saveLocal(); }
}
async function getOffers() { return SB ? cachedRead('offers', () => sb('offers', 'GET', null, '?select=*&order=created_at.desc')) : local.offers; }
/* offers.id est un uuid côté Supabase : tout id déterministe doit être
   formaté en uuid valide (version 5, variante RFC 4122), sinon
   Postgres rejette l'insert (22P02) et bloque même la connexion. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function deterministicUuid(seed) {
  const h = crypto.createHash('sha256').update(String(seed)).digest('hex').slice(0, 32).split('');
  h[12] = '5'; /* version */
  h[16] = '89ab'[parseInt(h[16], 16) & 3]; /* variante */
  const s = h.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
async function putOffer(o) {
  if (!UUID_RE.test(String(o.id || ''))) o = { ...o, id: deterministicUuid(o.id || crypto.randomUUID()) };
  if (SB) { const a = await sb('offers', 'POST', o, '?on_conflict=id'); return a[0]; }
  const i = local.offers.findIndex(x => x.id === o.id); i < 0 ? local.offers.unshift(o) : local.offers[i] = o; saveLocal(); return o;
}
/* Insert sans upsert : sert de verrou anti-double (ex. créneau de guerre
   déjà résolu par une autre instance). Renvoie false si l'id existe déjà. */
async function insertOfferOnce(o) {
  if (!UUID_RE.test(String(o.id || ''))) o = { ...o, id: deterministicUuid(o.id || crypto.randomUUID()) };
  if (!SB) {
    if (local.offers.some(x => x.id === o.id)) return false;
    local.offers.unshift(o); saveLocal(); return true;
  }
  invalidateReadCache();
  const r = await fetch(`${SB}/rest/v1/offers`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(o)
  });
  if (r.status === 409) return false;
  const t = await r.text();
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + t.slice(0, 200));
  return true;
}
/* Supprime un verrou créé par la requête en cours (rollback d'un
   « Tout récupérer » abandonné parce qu'un élément était déjà en cours
   de réclamation ailleurs) : sans cela, les verrous déjà pris
   bloqueraient définitivement des récompenses jamais accordées. */
async function deleteOffer(id) {
  if (!SB) {
    const i = local.offers.findIndex(x => x.id === id);
    if (i >= 0) { local.offers.splice(i, 1); saveLocal(); }
    return;
  }
  invalidateReadCache();
  const r = await fetch(`${SB}/rest/v1/offers?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
  });
  const t = await r.text();
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + t.slice(0, 200));
}

/* ---------- Thème global du jeu (choix ADM) ----------
   Persisté dans offers (kind='gamesettings', id déterministe) : aucune
   migration Supabase. Défaut 'noel' tant que l'ADM n'a rien choisi. */
const GAME_THEMES = ['noel', 'nouvelan', 'saintvalentin', 'paques', 'printemps', 'ete', 'rentree', 'halloween', 'blackfriday', 'normal'];
const GAME_THEME_LABELS = { noel: '🎄 Noël', nouvelan: '🎆 Nouvel An', saintvalentin: '💘 Saint-Valentin', paques: '🐣 Pâques', printemps: '🌸 Printemps', ete: '🏖️ Été / Plage', rentree: '🎒 Rentrée', halloween: '🎃 Halloween', blackfriday: '🏷️ Black Friday', normal: '✨ Normal' };
function gameSettingsFromOffers(offers) {
  const rec = (offers || []).find(o => o.kind === 'gamesettings' && o.to_user === 'global');
  return (rec && rec.payload && typeof rec.payload === 'object') ? rec.payload : {};
}
function themeFromOffers(offers) {
  const t = gameSettingsFromOffers(offers).theme;
  return GAME_THEMES.includes(t) ? t : 'noel';
}
async function getGameSettings() {
  try { return gameSettingsFromOffers(await getOffers()); } catch { return {}; }
}
async function getGameTheme() {
  const settings = await getGameSettings();
  return GAME_THEMES.includes(settings.theme) ? settings.theme : 'noel';
}
/* Fusionne le réglage modifié dans le payload existant : changer le thème
   ne doit pas effacer la date simulée ADM, et inversement. */
async function saveGameSettings(patch, by) {
  const current = await getGameSettings();
  const payload = { ...current, ...patch, updatedAt: Date.now(), updatedBy: by || null };
  await putOffer({
    id: deterministicUuid('gamesettings:global'),
    from_user: by || 'admin', to_user: 'global', kind: 'gamesettings', status: 'active',
    payload,
    created_at: new Date().toISOString()
  });
  return payload;
}
async function setGameTheme(theme, by) {
  return saveGameSettings({ theme }, by);
}

const hash = (p, s) => crypto.scryptSync(String(p), s, 32).toString('hex');
const SECRET = KEY || process.env.ADMIN_CODE || 'princyx-dev';
const mkToken = u => Buffer.from(u).toString('base64url') + '.' + crypto.createHmac('sha256', SECRET).update(u).digest('base64url');
const readToken = t => {
  try {
    const [u, sig] = String(t).split('.'); if (!u || !sig) return null;
    const name = Buffer.from(u, 'base64url').toString();
    const expect = crypto.createHmac('sha256', SECRET).update(name).digest('base64url');
    return sig.length === expect.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect)) ? name : null;
  } catch { return null; }
};

/* ---------- Inscription e-mail vérifié / Discord ----------
   Aucune nouvelle table : l'identité liée vit dans state.auth du joueur
   (jamais exposée aux autres joueurs) et les codes e-mail temporaires
   dans offers (kind='emailcode', code haché, expiration courte).
   Comptes existants : connexion pseudo+mot de passe inchangée, liaison
   e-mail/Discord proposée dans les Paramètres, sans blocage.
   Activation obligatoire des NOUVELLES inscriptions : mettre
   AUTH_REQUIRE_VERIFIED=1 une fois au moins un fournisseur configuré.
   Sans ce réglage, l'ancien formulaire continue de fonctionner, ce qui
   évite de bloquer le jeu si le code est déployé avant la configuration. */
const AUTH_SECRET = process.env.AUTH_SECRET || SECRET;
const APP_URL = String(process.env.APP_URL || '').replace(/\/+$/, '');
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID || '';
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || '';
const AUTH_EMAIL_FROM = String(process.env.AUTH_EMAIL_FROM || '').trim();
const AUTH_EMAIL_FROM_NAME = String(process.env.AUTH_EMAIL_FROM_NAME || 'Glyphonyx').trim() || 'Glyphonyx';
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
/* Mode code visible réservé au développement local sans Supabase :
   impossible à activer sur la production (SB présent). */
const emailDevMode = () => process.env.AUTH_EMAIL_DEV_MODE === '1' && !SB;
const emailAuthConfigured = () => emailDevMode() || !!(AUTH_EMAIL_FROM && (BREVO_API_KEY || RESEND_API_KEY));
const discordAuthConfigured = () => !!(DISCORD_CLIENT_ID && DISCORD_CLIENT_SECRET);
const authRequired = () => process.env.AUTH_REQUIRE_VERIFIED === '1';
const authConfigView = () => ({
  /* Inscription obligatoire par e-mail (sans confirmation) ou Discord. */
  email: true,
  emailVerified: emailAuthConfigured(),
  discord: discordAuthConfigured(),
  required: true
});
const normalizeEmail = v => String(v || '').trim().toLowerCase();
const isValidEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(v)) && normalizeEmail(v).length <= 254;
const emailKey = email => crypto.createHash('sha256').update(normalizeEmail(email)).digest('hex');
const authOf = player => (player && player.state && player.state.auth && typeof player.state.auth === 'object')
  ? player.state.auth : {};
function normalizeAuthState(state) {
  const raw = (state && state.auth && typeof state.auth === 'object' && !Array.isArray(state.auth)) ? state.auth : {};
  const email = isValidEmail(raw.email) ? normalizeEmail(raw.email) : null;
  state.auth = {
    email,
    emailVerifiedAt: email && Number.isFinite(+raw.emailVerifiedAt) && +raw.emailVerifiedAt > 0 ? +raw.emailVerifiedAt : null,
    discordId: /^\d{5,30}$/.test(String(raw.discordId || '')) ? String(raw.discordId) : null,
    discordUsername: raw.discordUsername ? String(raw.discordUsername).slice(0, 64) : null,
    discordLinkedAt: Number.isFinite(+raw.discordLinkedAt) && +raw.discordLinkedAt > 0 ? +raw.discordLinkedAt : null,
    provider: ['email', 'discord', 'legacy'].includes(raw.provider) ? raw.provider : (email ? 'email' : 'legacy'),
    /* Les anciens comptes et les comptes e-mail ont un mot de passe ;
       un compte créé par Discord n'en a pas tant qu'il n'en définit pas. */
    hasPassword: raw.hasPassword !== false
  };
  return state.auth;
}
const usernameTakenCI = (players, username, except) => (players || []).some(x =>
  x.username !== except && x.username.toLowerCase() === String(username || '').trim().toLowerCase());
const playerByEmail = (players, email) => (players || []).find(x => authOf(x).email === normalizeEmail(email)) || null;
const playerByDiscordId = (players, discordId) => (players || []).find(x => authOf(x).discordId === String(discordId)) || null;
function authError(message, status = 400) {
  const e = new Error(message); e.status = status; return e;
}
async function sendAuthEmailCode(email, code) {
  if (emailDevMode()) return;
  const subject = 'Ton code Glyphonyx : ' + code;
  const text = 'Bienvenue sur Glyphonyx !\n\nTon code de vérification est : ' + code +
    '\nIl expire dans 10 minutes. Si tu n\'as pas demandé ce code, ignore ce message.';
  const html = '<p>Bienvenue sur <b>Glyphonyx</b> !</p><p>Ton code de vérification est :</p>' +
    '<p style="font-size:28px;font-weight:800;letter-spacing:4px">' + code + '</p>' +
    '<p>Il expire dans 10 minutes. Si tu n\'as pas demandé ce code, ignore ce message.</p>';
  let r;
  if (BREVO_API_KEY) {
    const base = !SB && process.env.AUTH_EMAIL_API_BASE ? process.env.AUTH_EMAIL_API_BASE.replace(/\/+$/, '') : 'https://api.brevo.com';
    r = await fetch(base + '/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: AUTH_EMAIL_FROM_NAME, email: AUTH_EMAIL_FROM },
        to: [{ email }],
        subject, textContent: text, htmlContent: html
      }),
      signal: AbortSignal.timeout(10000)
    });
  } else {
    const base = !SB && process.env.AUTH_EMAIL_API_BASE ? process.env.AUTH_EMAIL_API_BASE.replace(/\/+$/, '') : 'https://api.resend.com';
    r = await fetch(base + '/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: AUTH_EMAIL_FROM_NAME + ' <' + AUTH_EMAIL_FROM + '>',
        to: [email], subject, text, html
      }),
      signal: AbortSignal.timeout(10000)
    });
  }
  if (!r.ok) throw authError('Impossible d\'envoyer le code e-mail pour le moment, réessaie dans quelques minutes.', 502);
}
const emailCodeRecordId = (purpose, email) => deterministicUuid('emailcode:' + purpose + ':' + emailKey(email));
async function requestEmailCode(email, purpose) {
  email = normalizeEmail(email);
  if (!isValidEmail(email)) throw authError('Entre une adresse e-mail valide.');
  if (!emailAuthConfigured()) throw authError('L\'inscription par e-mail n\'est pas encore configurée.', 503);
  const players = await getPlayers();
  const existing = playerByEmail(players, email);
  if (existing && purpose === 'register')
    throw authError('Cette adresse e-mail est déjà liée à un compte. Connecte-toi ou utilise Discord.', 409);
  const now = Date.now();
  const offers = await getOffers();
  const previous = offers.find(o => o.id === emailCodeRecordId(purpose, email));
  if (previous && previous.payload && now - (+previous.payload.sentAt || 0) < 60000)
    throw authError('Un code vient d\'être envoyé : attends une minute avant d\'en redemander un.', 429);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const record = {
    id: emailCodeRecordId(purpose, email),
    from_user: 'glyphonyx-auth', to_user: emailKey(email), kind: 'emailcode', status: 'pending',
    payload: {
      purpose,
      codeHash: crypto.createHmac('sha256', AUTH_SECRET).update(purpose + ':' + email + ':' + code).digest('hex'),
      sentAt: now, expiresAt: now + 10 * 60 * 1000, attempts: 0
    },
    created_at: new Date(now).toISOString()
  };
  await putOffer(record);
  try { await sendAuthEmailCode(email, code); }
  catch (e) { await deleteOffer(record.id).catch(() => {}); throw e; }
  return { ok: true, expiresIn: 600, ...(emailDevMode() ? { devCode: code } : {}) };
}
async function verifyEmailCode(email, code, purpose) {
  email = normalizeEmail(email);
  code = String(code || '').trim();
  if (!isValidEmail(email) || !/^\d{6}$/.test(code))
    throw authError('Entre l\'adresse e-mail et le code à 6 chiffres reçu.');
  const id = emailCodeRecordId(purpose, email);
  const offers = await getOffers();
  const record = offers.find(o => o.id === id && o.kind === 'emailcode');
  if (!record || !record.payload || Date.now() > (+record.payload.expiresAt || 0)) {
    if (record) await deleteOffer(id).catch(() => {});
    throw authError('Code expiré ou introuvable : demande un nouveau code.');
  }
  if ((+record.payload.attempts || 0) >= 5) {
    await deleteOffer(id).catch(() => {});
    throw authError('Trop d\'essais avec ce code : demande un nouveau code.', 429);
  }
  const expected = crypto.createHmac('sha256', AUTH_SECRET)
    .update(purpose + ':' + email + ':' + code).digest('hex');
  const given = String(record.payload.codeHash || '');
  const ok = given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) {
    record.payload.attempts = (+record.payload.attempts || 0) + 1;
    await putOffer(record);
    throw authError('Code e-mail incorrect.');
  }
  await deleteOffer(id);
  return true;
}
function appBase(req) {
  if (APP_URL) return APP_URL;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:' + PORT).split(',')[0].trim();
  return proto + '://' + host;
}
const discordRedirectUri = req => appBase(req) + '/api/auth/discord/callback';
function signDiscordState(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}
function readDiscordState(state) {
  try {
    const [data, sig] = String(state || '').split('.');
    if (!data || !sig) return null;
    const expect = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
    if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (!payload || Date.now() > (+payload.exp || 0)) return null;
    return payload;
  } catch { return null; }
}
function discordAuthorizeUrl(req, payload) {
  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: discordRedirectUri(req),
    response_type: 'code',
    scope: 'identify email',
    state: signDiscordState(payload)
  });
  const base = !SB && process.env.DISCORD_OAUTH_BASE
    ? process.env.DISCORD_OAUTH_BASE.replace(/\/+$/, '') : 'https://discord.com';
  return base + '/oauth2/authorize?' + params.toString();
}
async function discordApi(pathname, options = {}) {
  const base = !SB && process.env.DISCORD_API_BASE
    ? process.env.DISCORD_API_BASE.replace(/\/+$/, '') : 'https://discord.com/api';
  const r = await fetch(base + pathname, { ...options, signal: AbortSignal.timeout(10000) });
  const t = await r.text();
  let data = null;
  try { data = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) throw authError('Discord a refusé la connexion, réessaie.', 502);
  return data;
}
function uniqueDiscordUsername(players, discordUser, desired) {
  let base = String(desired || discordUser.global_name || discordUser.username || 'Joueur')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '').slice(0, 20);
  if (base.length < 3) base = 'Joueur' + String(discordUser.id || '').slice(-4);
  let candidate = base, n = 2;
  while (usernameTakenCI(players, candidate)) {
    const suffix = '-' + n++;
    candidate = base.slice(0, 24 - suffix.length) + suffix;
  }
  return candidate;
}
function redirectAuth(res, req, params) {
  const hash = new URLSearchParams(params).toString();
  res.writeHead(302, { Location: appBase(req) + '/#' + hash, 'Cache-Control': 'no-store' });
  return res.end();
}

/* ---------- Règles du jeu (V3) ---------- */
const TYPES = ['Feu', 'Eau', 'Plante', 'Électrique', 'Psy', 'Combat', 'Obscurité', 'Métal', 'Dragon', 'Fée', 'Incolore'];
const SELL = [5, 12, 30, 80, 250, 600, 1500, 4000, 10000];
const RARITY_LABELS = ['Commune', 'Peu commune', 'Rare', 'Holo', 'ex / Double rare', 'Ultra / Illustration', 'Spéciale / Chromatique', 'Hyper / Or', 'Légendaire secrète'];
const RARITY_ICONS = ['⚪', '🟢', '🔵', '🟣', '🔥', '💎', '🌈', '👑', '🌟'];
const SEASON_PTS = [1, 2, 5, 12, 30, 70, 150, 300, 400];
const PITY_AT = 25;
const PRICE = 400, PRICE_TYPED = 500;
/* Admins du jeu (demande Nyx 21/12) : pseudo bleu partout.
   Basé sur le nom de COMPTE (unique), jamais sur le pseudo affiché
   modifiable, pour éviter toute usurpation de la distinction. */
const GAME_ADMIN_USERNAMES = new Set(['nyx', 'princeleonidas', 'test123']);
const isGameAdminUsername = u => !!u && GAME_ADMIN_USERNAMES.has(String(u).trim().toLowerCase());
/* Glyphonyx+ (test, sans paiement) : accès direct pour les admins du jeu,
   déblocage d'un joueur uniquement par la commande ADM (code serveur).
   Avantages ACTIFS pour les débloqués/admins : badge + pseudo doré,
   cadre de profil, chat coloré, récompense quotidienne à réclamer
   (pièces + 1 booster, une fois par jour Europe/Paris), cadeau
   hebdomadaire déposé dans la boîte notifications (une fois par
   semaine Europe/Paris), Pass premium gratuit + 1 000 points de
   pass offerts une fois par saison (automatique, anti-double ;
   pass déjà payé = 50 000 pièces remboursées, points quand même),
   +20 % de chances shiny (rang Chromatique, cumulable avec le
   week-end ×2) et −10 % en boutique. Aucun achat : « Bientôt... »
   pour les autres. */
const PLUS_DAILY_COINS = 500, PLUS_WEEKLY_COINS = 2500, PLUS_WEEKLY_PACKS = 2, PLUS_PASS_POINTS = 1000;
const PLUS_SHINY_MULT = 1.2, PLUS_SHOP_MULT = 0.9;
const glyphonyxPlusGranted = state => !!(state && state.glyphonyxPlus && state.glyphonyxPlus.unlocked === true);
const hasGlyphonyxPlus = player => !!player &&
  (isGameAdminUsername(player.username) || glyphonyxPlusGranted(player.state));
const glyphonyxPlusNames = players => new Set((players || []).filter(hasGlyphonyxPlus).map(x => x.username));
/* Personnalisation Glyphonyx+ : couleur de bulle chat (hex libre validé)
   + cadre/icône autour de la PDP (liste fermée). Réservé débloqués/admins,
   recalculé côté serveur à l'affichage : visible par les autres, et
   disparaît si le joueur est reverrouillé. */
const PLUS_FRAMES = new Set(['crown','rainbow','galaxy','fire','ice','nature','lightning','heart','star','pokeball']);
const normalizePlusColor = v => /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : '#ffcb05';
const normalizePlusFrame = v => PLUS_FRAMES.has(String(v || '')) ? String(v) : 'crown';
const plusStyle = player => {
  if (!hasGlyphonyxPlus(player)) return null;
  const g = (player.state && player.state.glyphonyxPlus) || {};
  return { chatColor: normalizePlusColor(g.chatColor), frame: normalizePlusFrame(g.frame) };
};
const glyphonyxPlusView = player => {
  const adminAccess = isGameAdminUsername(player && player.username);
  const granted = glyphonyxPlusGranted(player && player.state);
  const active = adminAccess || granted;
  const g = (player && player.state && player.state.glyphonyxPlus) || {};
  const date = parisDateKey(), week = parisWeekKey();
  const dailyClaimed = active && g.dailyClaimedDate === date;
  const dailySet = dailyClaimed && g.dailySetId ? SETS.find(x => x.id === g.dailySetId) : null;
  return { test: true, unlocked: active, active, adminAccess, granted,
    style: active ? plusStyle(player) : null,
    chatColor: active ? normalizePlusColor(g.chatColor) : null,
    frame: active ? normalizePlusFrame(g.frame) : null,
    grantedAt: granted && Number.isFinite(+g.grantedAt) ? +g.grantedAt : null,
    grantedBy: granted && g.grantedBy ? String(g.grantedBy) : null,
    daily: { date, coins: PLUS_DAILY_COINS, packCount: 1,
      available: active && !dailyClaimed, claimed: dailyClaimed,
      set: dailySet ? holidayGiftSetView(dailySet) : null },
    weekly: { week, coins: PLUS_WEEKLY_COINS, packCount: PLUS_WEEKLY_PACKS,
      giftSent: active && g.weeklyGiftWeek === week },
    pass: { seasonId: passSeason().id, seasonName: passSeason().name,
      premiumFree: active, points: PLUS_PASS_POINTS,
      granted: active && g.passSeasonId === passSeason().id,
      refundCoins: active && g.passRefundSeasonId === passSeason().id
        ? Math.max(0, Math.floor(+g.passRefundCoins || 0)) : 0,
      premiumActive: active && hasPremiumPass(player && player.state) } };
};
const GRADES = [[0, 'Débutant'], [500, 'Collectionneur'], [2000, 'Chasseur de rares'], [6000, 'Expert TCG'], [15000, 'Maître collectionneur'], [40000, 'Légende Glyphonyx']];
/* Avatars : vraies cartes TCGdex FR où le Pokémon est bien centré, recadrées
   sur l'illustration (pos = centre du Pokémon dans la carte, zoom) pour un
   cercle propre sans bouts de carte ni texte. Vérifiées visuellement. */
const AVATARS = [
  { id: 'bulbizarre', name: 'Bulbizarre', image: 'https://assets.tcgdex.net/fr/sv/sv03.5/001', pos: [0.5, 0.3], zoom: 1.9 },
  { id: 'dracaufeu', name: 'Dracaufeu', image: 'https://assets.tcgdex.net/fr/bw/bw8/136', pos: [0.46, 0.27], zoom: 2.15 },
  { id: 'tortank', name: 'Tortank', image: 'https://assets.tcgdex.net/fr/bw/bw8/137', pos: [0.6, 0.26], zoom: 2.2 },
  { id: 'pikachu', name: 'Pikachu', image: 'https://assets.tcgdex.net/fr/swsh/swsh7/49', pos: [0.55, 0.29], zoom: 1.9 },
  { id: 'evoli', name: 'Évoli', image: 'https://assets.tcgdex.net/fr/me/me06/114', pos: [0.62, 0.3], zoom: 2 },
  { id: 'ectoplasma', name: 'Ectoplasma', image: 'https://assets.tcgdex.net/fr/swsh/swsh11/066', pos: [0.58, 0.28], zoom: 1.9 },
  { id: 'ronflex', name: 'Ronflex', image: 'https://assets.tcgdex.net/fr/swsh/swsh6/224', pos: [0.55, 0.285], zoom: 2.05 },
  { id: 'mewtwo', name: 'Mewtwo', image: 'https://assets.tcgdex.net/fr/swsh/swsh12.5/059', pos: [0.47, 0.29], zoom: 2.1 },
  { id: 'mew', name: 'Mew', image: 'https://assets.tcgdex.net/fr/swsh/cel25/11', pos: [0.48, 0.28], zoom: 2.1 },
  { id: 'dracolosse', name: 'Dracolosse', image: 'https://assets.tcgdex.net/fr/swsh/swsh12/131', pos: [0.56, 0.29], zoom: 2.15 },
  { id: 'm-mime', name: 'M. Mime', image: 'https://assets.tcgdex.net/fr/sv/sv05/063', pos: [0.49, 0.29], zoom: 2 },
  { id: 'spinda', name: 'Spinda', image: 'https://assets.tcgdex.net/fr/swsh/swsh12/141', pos: [0.52, 0.31], zoom: 2 },
  { id: 'sulfura', name: 'Sulfura', image: 'https://assets.tcgdex.net/fr/sv/sv03.5/146', pos: [0.52, 0.28], zoom: 2 },
  { id: 'electhor', name: 'Électhor', image: 'https://assets.tcgdex.net/fr/me/30th/055', pos: [0.5, 0.3], zoom: 2 },
  { id: 'artikodin', name: 'Artikodin', image: 'https://assets.tcgdex.net/fr/sv/sv03.5/144', pos: [0.52, 0.29], zoom: 2 },
  { id: 'goinfrex', name: 'Goinfrex', image: 'https://assets.tcgdex.net/fr/sm/sm11/173', pos: [0.68, 0.31], zoom: 2.1 },
  { id: 'zekrom', name: 'Zekrom', image: 'https://assets.tcgdex.net/fr/sv/sv04/066', pos: [0.5, 0.29], zoom: 2 },
  { id: 'reshiram', name: 'Reshiram', image: 'https://assets.tcgdex.net/fr/swsh/swsh4.5/17', pos: [0.5, 0.3], zoom: 2 },
  { id: 'dialga', name: 'Dialga', image: 'https://assets.tcgdex.net/fr/me/me01/095', pos: [0.5, 0.29], zoom: 2 },
  { id: 'palkia', name: 'Palkia', image: 'https://assets.tcgdex.net/fr/sv/sv08/136', pos: [0.52, 0.29], zoom: 2 }
];

function rank(r = '') {
  r = String(r).toLowerCase();
  if (r.includes('légendaire secrète')) return 8;
  if (r.includes('hyper') || r.includes('secr')) return 7;
  if (r.includes('illustration spéciale') || r.includes('chromatique') || r.includes('shiny') || r.includes('radieux') || r.includes('rainbow')) return 6;
  if (r.includes('ultra') || r.includes('illustration') || r.includes('magnifique') || r.includes('high-tech') || r.includes('légende')) return 5;
  if (r.includes('double') || r.includes(' ex') || r.endsWith('ex') || r.includes(' v') || r.includes('vmax') || r.includes('vstar') || r.includes('prime') || r.includes('lv.x')) return 4;
  if (r.includes('holo')) return 3;
  if (r.includes('rare')) return 2;
  if (r.includes('peu')) return 1;
  return 0;
}
/* Doublons par rareté : aperçu et vente sélective (garde 1 exemplaire) */
function sellPreview(s) {
  const byRank = RARITY_LABELS.map((label, r) => ({ rank: r, label, icon: RARITY_ICONS[r], value: SELL[r], count: 0, gain: 0, distinct: 0 }));
  let count = 0, gain = 0;
  for (const [id, n] of Object.entries(s.collection || {})) {
    if (!(n > 1)) continue;
    const r = rank(byId.get(id)?.rarity);
    byRank[r].count += n - 1; byRank[r].gain += SELL[r] * (n - 1); byRank[r].distinct++;
    count += n - 1; gain += SELL[r] * (n - 1);
  }
  return { count, gain, byRank: byRank.filter(x => x.count > 0) };
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const isWeekend = (d = new Date()) => [0, 6].includes(d.getDay());
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);
function weekKey(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - day); return t.toISOString().slice(0, 10); }
function seeded(str) { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; }; }

const QUEST_POOL = [
  { id: 'open1', label: 'Ouvre 1 booster', target: 1, coins: 120, packs: 0, metric: 'open' },
  { id: 'open3', label: 'Ouvre 3 boosters', target: 3, coins: 300, packs: 1, metric: 'open' },
  { id: 'new5', label: 'Obtiens 5 nouvelles cartes', target: 5, coins: 240, packs: 0, metric: 'new' },
  { id: 'holo1', label: 'Tire 1 carte Holo ou mieux', target: 1, coins: 250, packs: 0, metric: 'holo' },
  { id: 'ex1', label: 'Tire 1 carte ex / Double rare ou mieux', target: 1, coins: 400, packs: 1, metric: 'ex' },
  { id: 'draw1', label: 'Fais la pioche mystère', target: 1, coins: 150, packs: 0, metric: 'draw' },
  { id: 'sell5', label: 'Vends 5 doublons', target: 5, coins: 180, packs: 0, metric: 'sell' },
  { id: 'buy2', label: 'Achète 2 boosters', target: 2, coins: 150, packs: 0, metric: 'buy' },
  { id: 'daily1', label: 'Récupère ton quotidien', target: 1, coins: 100, packs: 0, metric: 'daily' },
  { id: 'type3', label: 'Tire 3 cartes du type du jour', target: 3, coins: 300, packs: 0, metric: 'type' },
  { id: 'duel1', label: 'Gagne 1 duel', target: 1, coins: 350, packs: 1, metric: 'duel' },
  { id: 'trade1', label: 'Fais 1 échange', target: 1, coins: 300, packs: 0, metric: 'trade' }
];
const WEEKLY_POOL = [
  { id: 'w_open15', label: 'Ouvre 15 boosters cette semaine', target: 15, coins: 1400, packs: 2, metric: 'open' },
  { id: 'w_new30', label: 'Obtiens 30 nouvelles cartes cette semaine', target: 30, coins: 1200, packs: 2, metric: 'new' },
  { id: 'w_duel5', label: 'Gagne 5 duels cette semaine', target: 5, coins: 1400, packs: 2, metric: 'duel' },
  { id: 'w_holo5', label: 'Tire 5 cartes Holo ou mieux cette semaine', target: 5, coins: 1100, packs: 1, metric: 'holo' }
];
function dailyQuests() {
  const rnd = seeded('daily-' + dayKey()); const pool = QUEST_POOL.slice(); const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
function weeklyQuest() { const rnd = seeded('weekly-' + weekKey()); return WEEKLY_POOL[Math.floor(rnd() * WEEKLY_POOL.length)]; }

const ACHIEVEMENTS = [
  ['first_pack', 'Premier booster', 'Ouvre ton premier booster', s => s.opened, 1, 100],
  ['packs25', 'Ouvre-boîtes', 'Ouvre 25 boosters', s => s.opened, 25, 500],
  ['packs100', 'Machine à boosters', 'Ouvre 100 boosters', s => s.opened, 100, 2000],
  ['cards50', 'Collectionneur', '50 cartes différentes', s => distinct(s), 50, 400],
  ['cards200', 'Grande collection', '200 cartes différentes', s => distinct(s), 200, 1500],
  ['cards500', 'Musée vivant', '500 cartes différentes', s => distinct(s), 500, 4000],
  ['first_holo', 'Ça brille', 'Première carte Holo ou mieux', s => s.stats.bestRank >= 3 ? 1 : 0, 1, 200],
  ['first_ex', 'Puissance ex', 'Première carte ex / Double rare ou mieux', s => s.stats.bestRank >= 4 ? 1 : 0, 1, 400],
  ['first_ultra', 'Ultra rare', 'Première Ultra rare ou mieux', s => s.stats.bestRank >= 5 ? 1 : 0, 1, 800],
  ['first_special', 'Illustration spéciale', 'Première Illustration spéciale / Chromatique ou mieux', s => s.stats.bestRank >= 6 ? 1 : 0, 1, 1500],
  ['first_hyper', 'La couronne', 'Première Hyper rare', s => s.stats.bestRank >= 7 ? 1 : 0, 1, 3000],
  ['ultra3', 'Trio ultra', 'Possède 3 cartes Ultra ou mieux', s => countRank(s, 5), 3, 1000],
  ['duels10', 'Duelliste', 'Gagne 10 duels', s => s.duelsWon, 10, 1000],
  ['trades5', 'Marchand', 'Fais 5 échanges', s => s.trades, 5, 800],
  ['streak7', 'Fidèle', 'Série quotidienne de 7 jours', s => s.streak, 7, 700],
  ['streak30', 'Inarrêtable', 'Série quotidienne de 30 jours', s => s.streak, 30, 3000],
  ['album100', 'Album complet', 'Complète une extension à 100 %', s => Object.values(s.albumRewards || {}).some(t => t.includes(100)) ? 1 : 0, 1, 2500],
  ['quests20', 'Travailleur', 'Termine 20 quêtes', s => s.questsDone, 20, 1000],
  ['wish5', 'Vœu exaucé', '5 souhaits exaucés', s => s.stats.wishesGranted, 5, 1000],
  ['draws10', 'Chanceux', 'Fais 10 pioches mystères', s => s.draws, 10, 800]
];
function distinct(s) { return Object.keys(s.collection || {}).filter(id => s.collection[id] > 0).length; }
function totalCards(s) { return Object.values(s.collection || {}).reduce((a, n) => a + n, 0); }
function countRank(s, min) { return Object.keys(s.collection || {}).filter(id => s.collection[id] > 0 && rank(byId.get(id)?.rarity) >= min).length; }
function score(s) { return totalCards(s) * 10 + (s.season || 0); }
function grade(s) { const sc = score(s); let g = GRADES[0][1]; for (const [min, name] of GRADES) if (sc >= min) g = name; return g; }
/* ---------- Système XP joueur ---------- */
const xpForLevel = level => 50 * level * (level - 1);
function xpLevel(xp) { let level = 1; while (xpForLevel(level + 1) <= Math.max(0, xp || 0)) level++; return level; }
function grantXp(p, amount, events) {
  if (!amount) return;
  const before = xpLevel(p.state.xp || 0);
  p.state.xp = Math.max(0, (p.state.xp || 0) + amount);
  const after = xpLevel(p.state.xp);
  if (events && after > before) events.push(`⭐ Niveau ${after} atteint !`);
}

/* ---------- Titres de profil ----------
   Choisis dans le Profil selon l'avancement. Les déblocages sont persistants
   (state.unlockedTitles) : vendre des cartes ou changer de saison ne fait
   pas perdre un titre déjà gagné. Le titre « Admin » est réservé : il ne
   s'obtient et ne se rééquipe que depuis le panneau ADM, jamais depuis le
   Profil, même après l'avoir porté. */
const TITLES = [
  { id: 'none', label: 'Aucun titre', icon: '🚫', category: 'Libre', target: 0, unit: '', condition: 'Ne rien afficher à côté de ton pseudo', metric: () => 0 },
  { id: 'debutant', label: 'Dresseur débutant', icon: '🌱', category: 'Grade', target: 0, unit: 'score', condition: 'Titre de départ, disponible dès la création du compte', metric: s => score(s) },
  { id: 'collectionneur', label: 'Collectionneur passionné', icon: '📚', category: 'Grade', target: 500, unit: 'score', condition: 'Atteindre 500 de score (grade Collectionneur)', metric: s => score(s) },
  { id: 'chasseur-rares', label: 'Chasseur de rares', icon: '🔎', category: 'Grade', target: 2000, unit: 'score', condition: 'Atteindre 2 000 de score (grade Chasseur de rares)', metric: s => score(s) },
  { id: 'expert-tcg', label: 'Expert TCG', icon: '🧠', category: 'Grade', target: 6000, unit: 'score', condition: 'Atteindre 6 000 de score (grade Expert TCG)', metric: s => score(s) },
  { id: 'maitre-collectionneur', label: 'Maître collectionneur', icon: '🏛️', category: 'Grade', target: 15000, unit: 'score', condition: 'Atteindre 15 000 de score (grade Maître collectionneur)', metric: s => score(s) },
  { id: 'legende-princyx', label: 'Légende Glyphonyx', icon: '👑', category: 'Grade', target: 40000, unit: 'score', condition: 'Atteindre 40 000 de score (grade Légende Glyphonyx)', metric: s => score(s) },
  { id: 'explorateur-cartes', label: 'Explorateur de cartes', icon: '🧭', category: 'Cartes', target: 50, unit: 'cartes différentes', condition: 'Posséder 50 cartes différentes', metric: s => distinct(s) },
  { id: 'archiviste', label: 'Archiviste', icon: '🗄️', category: 'Cartes', target: 200, unit: 'cartes différentes', condition: 'Posséder 200 cartes différentes', metric: s => distinct(s) },
  { id: 'musee-vivant', label: 'Musée vivant', icon: '🖼️', category: 'Cartes', target: 500, unit: 'cartes différentes', condition: 'Posséder 500 cartes différentes', metric: s => distinct(s) },
  { id: 'bibliotheque-vivante', label: 'Bibliothèque vivante', icon: '📖', category: 'Cartes', target: 1000, unit: 'cartes différentes', condition: 'Posséder 1 000 cartes différentes', metric: s => distinct(s) },
  { id: 'chasseur-succes', label: 'Chasseur de succès', icon: '🏅', category: 'Succès', target: 5, unit: 'succès', condition: 'Débloquer 5 succès', metric: s => (s.achievements || []).length },
  { id: 'veteran-succes', label: 'Vétéran des succès', icon: '🎖️', category: 'Succès', target: 10, unit: 'succès', condition: 'Débloquer 10 succès', metric: s => (s.achievements || []).length },
  { id: 'maitre-succes', label: 'Maître des succès', icon: '🏆', category: 'Succès', target: 15, unit: 'succès', condition: 'Débloquer 15 succès', metric: s => (s.achievements || []).length },
  { id: 'legende-succes', label: 'Légende des succès', icon: '🌟', category: 'Succès', target: 20, unit: 'succès', condition: 'Débloquer les 20 succès', metric: s => (s.achievements || []).length },
  { id: 'duelliste', label: 'Duelliste', icon: '⚔️', category: 'Arène', target: 1, unit: 'duels gagnés', condition: 'Gagner 1 duel en arène', metric: s => s.duelsWon || 0 },
  { id: 'combattant-confirme', label: 'Combattant confirmé', icon: '🛡️', category: 'Arène', target: 10, unit: 'duels gagnés', condition: 'Gagner 10 duels en arène', metric: s => s.duelsWon || 0 },
  { id: 'champion-arene', label: 'Champion d’arène', icon: '🥇', category: 'Arène', target: 25, unit: 'duels gagnés', condition: 'Gagner 25 duels en arène', metric: s => s.duelsWon || 0 },
  { id: 'maitre-arene', label: 'Maître d’arène', icon: '🔥', category: 'Arène', target: 50, unit: 'duels gagnés', condition: 'Gagner 50 duels en arène', metric: s => s.duelsWon || 0 },
  { id: 'legende-arene', label: 'Légende de l’arène', icon: '🐉', category: 'Arène', target: 100, unit: 'duels gagnés', condition: 'Gagner 100 duels en arène', metric: s => s.duelsWon || 0 },
  { id: 'etoile-saison', label: 'Étoile de la saison', icon: '⭐', category: 'Saison', target: 100, unit: 'pts de saison', condition: 'Atteindre 100 points dans une saison', metric: s => s.season || 0 },
  { id: 'heros-saison', label: 'Héros de la saison', icon: '💫', category: 'Saison', target: 500, unit: 'pts de saison', condition: 'Atteindre 500 points dans une saison', metric: s => s.season || 0 },
  { id: 'souverain-saison', label: 'Souverain de la saison', icon: '👑', category: 'Saison', target: 1500, unit: 'pts de saison', condition: 'Atteindre 1 500 points dans une saison', metric: s => s.season || 0 },
  { id: 'legende-saison', label: 'Légende de la saison', icon: '🌠', category: 'Saison', target: 5000, unit: 'pts de saison', condition: 'Atteindre 5 000 points dans une saison', metric: s => s.season || 0 },
  { id: 'pass-etincelle', label: 'Étincelle', icon: '✨', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 5', passOnly: true, metric: () => 0 },
  { id: 'pass-flamme-naissante', label: 'Flamme naissante', icon: '🔥', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 10', passOnly: true, metric: () => 0 },
  { id: 'pass-dresseur-feu', label: 'Dresseur de feu', icon: '🧯', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 15', passOnly: true, metric: () => 0 },
  { id: 'pass-brasier', label: 'Brasier', icon: '🌋', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 20', passOnly: true, metric: () => 0 },
  { id: 'pass-seigneur-flammes', label: 'Seigneur des flammes', icon: '👑', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 25', passOnly: true, metric: () => 0 },
  { id: 'pass-coeur-volcanique', label: 'Cœur volcanique', icon: '❤️‍🔥', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 30', passOnly: true, metric: () => 0 },
  { id: 'pass-phenix', label: 'Phénix', icon: '🦅', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 35', passOnly: true, metric: () => 0 },
  { id: 'pass-maitre-brasier', label: 'Maître du brasier', icon: '🐲', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 40', passOnly: true, metric: () => 0 },
  { id: 'pass-legende-ardente', label: 'Légende ardente', icon: '☀️', category: 'Pass Feu', target: null, unit: '', condition: 'Pass de saison Feu premium, niveau 45', passOnly: true, metric: () => 0 },
  { id: 'admin', label: 'Admin', icon: '🛠️', category: 'Réservé', target: null, unit: '', condition: 'Titre réservé, attribuable uniquement depuis le panneau ADM', adminOnly: true, metric: () => 0 }
];
const titleById = id => TITLES.find(t => t.id === String(id || '')) || null;
function refreshTitleUnlocks(s) {
  if (!Array.isArray(s.unlockedTitles)) s.unlockedTitles = [];
  const valid = new Set(TITLES.filter(t => !t.adminOnly).map(t => t.id));
  s.unlockedTitles = [...new Set(s.unlockedTitles.filter(id => valid.has(id)))];
  for (const t of TITLES) {
    if (t.adminOnly || t.passOnly) continue;
    if ((t.metric(s) || 0) >= t.target && !s.unlockedTitles.includes(t.id)) s.unlockedTitles.push(t.id);
  }
  if (!s.unlockedTitles.includes('debutant')) s.unlockedTitles.push('debutant');
  if (!s.unlockedTitles.includes('none')) s.unlockedTitles.push('none');
  const current = titleById(s.title);
  if (!current || (!current.adminOnly && !s.unlockedTitles.includes(current.id))) s.title = 'debutant';
  return s;
}
function titleSummary(s) {
  const t = titleById(s && s.title) || titleById('debutant');
  return t.id === 'none' ? null : { id: t.id, label: t.label, icon: t.icon, adminOnly: !!t.adminOnly };
}
function titleView(s) {
  if (!Array.isArray(s.guildNotices)) s.guildNotices = [];
  s.guildNotices = s.guildNotices.filter(n => n && typeof n === 'object' && typeof n.id === 'string' && typeof n.message === 'string').slice(-10);
  s.ban = normalizeGameBan(s.ban);
  refreshTitleUnlocks(s);
  return TITLES.map(t => ({
    id: t.id, label: t.label, icon: t.icon, category: t.category,
    condition: t.condition, target: t.target, unit: t.unit,
    progress: (t.adminOnly || t.passOnly) ? null : Math.min(t.target, t.metric(s) || 0),
    current: (t.adminOnly || t.passOnly) ? null : (t.metric(s) || 0),
    unlocked: !t.adminOnly && s.unlockedTitles.includes(t.id),
    adminOnly: !!t.adminOnly, passOnly: !!t.passOnly,
    selected: s.title === t.id
  }));
}
const typeOfDay = () => TYPES[new Date().getDate() % TYPES.length];

/* ---------- Pass de saison Feu ----------
   50 niveaux, 1 niveau = 100 points, chaque quête de pass réclamée = 100
   points. 15 quêtes au lancement (5 faciles, 5 moyennes, 5 difficiles),
   puis 20 nouvelles chaque dimanche à 9 h (Europe/Paris). Premier pass
   temporaire du 20 au 31 décembre 2026, ensuite du 1er à la fin de chaque
   mois. Premium : 50 000 pièces, une fois par saison. Voie gratuite :
   une récompense tous les deux niveaux (niveaux pairs uniquement) :
   pièces 100-400 (+ pack Méga-Évolution Énergie aux niveaux 10, 20,
   30, 40 et 50). Les récompenses gratuites impaires déjà réclamées
   avant ce changement restent réclamées (legacy), sans nouvelle
   réclamation possible sur les niveaux impairs.
   Voie premium : Salamèche AR au niveau 1, titres feu, pièces 100-400,
   boosters des extensions rares réservées au pass (hors Énergie),
   pack Énergie tous les 5 niveaux en plus, et au niveau 50 la Dracaufeu
   la plus rare du catalogue (Hyper rare).
   Rareté conservée : toujours 24 boosters rares premium par saison,
   uniquement parmi les 8 extensions rares d'origine hors Énergie. */
const PASS_PRICE = 50000, PASS_LEVELS = 50, PASS_POINTS_PER_LEVEL = 100, PASS_QUEST_POINTS = 100;
const PASS_FIRST_CARD_ID = 'sv03.5-168'; /* Salamèche Illustration rare, extension 151 */
const PASS_FINAL_CARD_ID = 'sv03-228'; /* Dracaufeu-ex Hyper rare, Flammes Obsidiennes */
const PASS_RARE_BOOSTERS = ['basep', 'dc1', 'xy0', 'dpp', 'base3', 'base2', 'neo3', 'sm115'];
const PASS_RARE_LEVELS = [2, 4, 7, 9, 11, 12, 14, 17, 19, 21, 22, 24, 27, 29, 31, 32, 34, 37, 39, 41, 42, 44, 47, 49];
const PASS_TITLES_BY_LEVEL = { 5: 'pass-etincelle', 10: 'pass-flamme-naissante', 15: 'pass-dresseur-feu', 20: 'pass-brasier', 25: 'pass-seigneur-flammes', 30: 'pass-coeur-volcanique', 35: 'pass-phenix', 40: 'pass-maitre-brasier', 45: 'pass-legende-ardente' };
const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function parisParts(date) {
  const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const o = {}; for (const x of parts) o[x.type] = +x.value;
  return o;
}
function parisToUtc(y, m, d, h = 0) {
  let guess = Date.UTC(y, m - 1, d, h);
  for (let i = 0; i < 3; i++) {
    const p = parisParts(new Date(guess));
    const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const want = Date.UTC(y, m - 1, d, h);
    if (seen === want) break;
    guess += want - seen;
  }
  return guess;
}
/* ---------- Cadeau quotidien des fêtes ----------
   Chaque jour de décembre jusqu'au 3 janvier inclus (Europe/Paris),
   à la première connexion du jour : 1 pack McDonald's au hasard offert
   dans le sac, une seule fois par jour et par compte. Le tirage et le
   verrou anti-double sont côté serveur (marqueur dans l'état + insert
   unique dans offers, comme les guerres de guildes). */
const HOLIDAY_GIFT_SETS = COMPLETE_SETS.filter(x => /mcdonald/i.test(x.name || ''));
function holidayGiftDate(now = new Date()) {
  const p = parisParts(now);
  if (p.month !== 12 && !(p.month === 1 && p.day <= 3)) return null;
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}
function holidayGiftSetView(set) {
  return set ? { id: set.id, name: set.name, logo: set.logo || null, logoCard: !!set.logoCard, booster: set.booster || null, count: set.count || (bySet.get(set.id) || []).length } : null;
}
function holidayGiftView(s, now = new Date()) {
  const date = holidayGiftDate(now);
  if (!date || !HOLIDAY_GIFT_SETS.length) return { active: false, available: false, date: null };
  const claimed = !!(s.holidayGift && s.holidayGift.date === date);
  const set = claimed ? SETS.find(x => x.id === s.holidayGift.setId) : null;
  return { active: true, date, available: !claimed, claimed, set: holidayGiftSetView(set) };
}
/* ---------- Cadeau du Nouvel An + calendrier simulé ADM ----------
   Le 1er janvier 2027 (Europe/Paris), chaque joueur reçoit une seule fois
   un cadeau 🎉 contenant 3 cartes GX shiny de Destinées Occultes Coffre
   Étincelant (sma), face cachée à révéler dans le jeu :
   Amphinobi-GX SV56, Artikodin-GX SV54 et Altaria-GX SV77.
   Anti-double : marqueur dans l'état (conservé au reset du compte) +
   insert unique dans offers, comme le cadeau des fêtes.
   Calendrier simulé : l'ADM peut avancer la date pour tester le cadeau,
   puis revenir à la date normale. La simulation est persistée serveur
   dans gamesettings, mais elle ne s'applique qu'au compte ADM qui l'a
   réglée : les autres joueurs ne reçoivent rien en avance, et le reste
   du jeu (quotidien, pass, quêtes…) garde la vraie date. Attention : un
   cadeau réclamé pendant le test est réel et compte pour le 1er janvier. */
const NEW_YEAR_GIFT_DATE = '2027-01-01';
const NEW_YEAR_GIFT_CARD_IDS = ['sma-SV56', 'sma-SV54', 'sma-SV77'];
function parisDateKey(now = new Date()) {
  const p = parisParts(now);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}
function validDateKey(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 2026 || y > 2035 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}
function simulatedDateFor(username, settings) {
  if (!settings || settings.simulatedBy !== username) return null;
  return validDateKey(settings.simulatedDate) ? settings.simulatedDate : null;
}
function calendarView(username, settings = {}, now = new Date()) {
  const realDate = parisDateKey(now);
  const simulatedDate = simulatedDateFor(username, settings);
  return { realDate, simulatedDate, simulated: !!simulatedDate, effectiveDate: simulatedDate || realDate };
}
function newYearGiftView(s, username, settings = {}, now = new Date()) {
  const cal = calendarView(username, settings, now);
  const claimed = !!(s.newYearGift && typeof s.newYearGift === 'object');
  const active = cal.effectiveDate >= NEW_YEAR_GIFT_DATE;
  return {
    active, available: active && !claimed, claimed,
    date: NEW_YEAR_GIFT_DATE, effectiveDate: cal.effectiveDate, simulated: cal.simulated,
    cardCount: NEW_YEAR_GIFT_CARD_IDS.length
  };
}
function passSeason(now = new Date()) {
  const firstStart = parisToUtc(2026, 12, 20), firstEnd = parisToUtc(2027, 1, 1);
  if (now.getTime() < firstEnd) {
    return { id: '2026-12-feu', name: 'Pass Feu — décembre 2026', temporary: true,
      startAt: firstStart, endAt: firstEnd, startLocal: [2026, 12, 20], endLocal: [2027, 1, 1] };
  }
  const p = parisParts(now);
  const ny = p.month === 12 ? p.year + 1 : p.year, nm = p.month === 12 ? 1 : p.month + 1;
  return { id: `${p.year}-${String(p.month).padStart(2, '0')}-feu`,
    name: `Pass Feu — ${MONTHS_FR[p.month - 1]} ${p.year}`, temporary: false,
    startAt: parisToUtc(p.year, p.month, 1), endAt: parisToUtc(ny, nm, 1),
    startLocal: [p.year, p.month, 1], endLocal: [ny, nm, 1] };
}
function passRareBooster(level) {
  const ordinal = PASS_RARE_LEVELS.indexOf(level);
  const pool = PASS_RARE_BOOSTERS.filter(id => COMPLETE_IDS.has(id));
  if (ordinal < 0 || !pool.length) return null;
  return pool[ordinal % pool.length];
}
const passQuest = (id, difficulty, label, target, metric) => ({ id, difficulty, label, target, metric, points: PASS_QUEST_POINTS });
function passInitialQuests() {
  return [
    passQuest('initial-e1', 'Facile', 'Ouvre 1 booster', 1, 'open'),
    passQuest('initial-e2', 'Facile', 'Récupère ton quotidien', 1, 'daily'),
    passQuest('initial-e3', 'Facile', 'Achète 1 booster', 1, 'buy'),
    passQuest('initial-e4', 'Facile', 'Fais la pioche mystère', 1, 'draw'),
    passQuest('initial-e5', 'Facile', 'Vends 1 doublon', 1, 'sell'),
    passQuest('initial-m1', 'Moyenne', 'Ouvre 5 boosters', 5, 'open'),
    passQuest('initial-m2', 'Moyenne', 'Gagne 2 duels', 2, 'duel'),
    passQuest('initial-m3', 'Moyenne', 'Obtiens 10 nouvelles cartes', 10, 'new'),
    passQuest('initial-m4', 'Moyenne', 'Vends 10 doublons', 10, 'sell'),
    passQuest('initial-m5', 'Moyenne', 'Fais 1 échange avec un joueur', 1, 'trade'),
    passQuest('initial-h1', 'Difficile', 'Ouvre 15 boosters', 15, 'open'),
    passQuest('initial-h2', 'Difficile', 'Gagne 5 duels', 5, 'duel'),
    passQuest('initial-h3', 'Difficile', 'Obtiens 30 nouvelles cartes', 30, 'new'),
    passQuest('initial-h4', 'Difficile', 'Tire 3 cartes ex / Double rare ou mieux', 3, 'ex'),
    passQuest('initial-h5', 'Difficile', 'Achète 10 boosters', 10, 'buy')
  ];
}
function passWeeklyQuests(batch) {
  const n = batch; /* 1, 2, 3… : objectifs qui montent doucement */
  const q = (i, difficulty, label, target, metric) => passQuest(`sunday${n}-${i}`, difficulty, label, target, metric);
  return [
    q(1, 'Facile', `Ouvre ${2 + n} boosters`, 2 + n, 'open'),
    q(2, 'Facile', 'Récupère ton quotidien', 1, 'daily'),
    q(3, 'Facile', `Achète ${1 + n} boosters`, 1 + n, 'buy'),
    q(4, 'Facile', 'Fais la pioche mystère', 1, 'draw'),
    q(5, 'Facile', `Vends ${2 + n} doublons`, 2 + n, 'sell'),
    q(6, 'Facile', `Obtiens ${4 + n} nouvelles cartes`, 4 + n, 'new'),
    q(7, 'Facile', 'Joue 1 duel (bot ou online)', 1, 'duelPlay'),
    q(8, 'Facile', 'Tire 3 cartes du type du jour', 3, 'type'),
    q(9, 'Moyenne', `Ouvre ${5 + n} boosters`, 5 + n, 'open'),
    q(10, 'Moyenne', `Achète ${4 + n} boosters`, 4 + n, 'buy'),
    q(11, 'Moyenne', `Obtiens ${10 + 2 * n} nouvelles cartes`, 10 + 2 * n, 'new'),
    q(12, 'Moyenne', `Vends ${8 + 2 * n} doublons`, 8 + 2 * n, 'sell'),
    q(13, 'Moyenne', 'Gagne 2 duels', 2, 'duel'),
    q(14, 'Moyenne', 'Tire 3 cartes Holo ou mieux', 3, 'holo'),
    q(15, 'Moyenne', 'Fais 1 échange avec un joueur', 1, 'trade'),
    q(16, 'Difficile', `Ouvre ${12 + 3 * n} boosters`, 12 + 3 * n, 'open'),
    q(17, 'Difficile', `Obtiens ${25 + 5 * n} nouvelles cartes`, 25 + 5 * n, 'new'),
    q(18, 'Difficile', 'Gagne 5 duels', 5, 'duel'),
    q(19, 'Difficile', 'Tire 3 cartes ex / Double rare ou mieux', 3, 'ex'),
    q(20, 'Difficile', `Achète ${10 + 2 * n} boosters`, 10 + 2 * n, 'buy')
  ];
}
function passBatches(season) {
  const batches = [{ id: 'initial', availableAt: season.startAt, quests: passInitialQuests() }];
  let [y, m, d] = season.startLocal;
  const endUtcDay = Date.UTC(season.endLocal[0], season.endLocal[1] - 1, season.endLocal[2]);
  let batch = 0;
  for (let day = Date.UTC(y, m - 1, d) + 86400000; day < endUtcDay; day += 86400000) {
    const dt = new Date(day);
    if (dt.getUTCDay() !== 0) continue; /* dimanche, heure de Paris */
    const availableAt = parisToUtc(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), 9);
    if (availableAt >= season.endAt) continue;
    batch++;
    batches.push({ id: 'sunday' + batch, availableAt, quests: passWeeklyQuests(batch) });
  }
  return batches;
}
function passAvailableQuests(season, now = Date.now()) {
  return passBatches(season).filter(b => b.availableAt <= now).flatMap(b => b.quests.map(q => ({ ...q, batch: b.id, availableAt: b.availableAt })));
}
function newPassState(season) {
  return { seasonId: season.id, points: 0, premium: false, claimedFree: [], claimedPremium: [], questProgress: {}, claimedQuests: [] };
}
function ensurePass(s, now = new Date()) {
  const season = passSeason(now);
  if (!s.pass || typeof s.pass !== 'object' || s.pass.seasonId !== season.id) s.pass = newPassState(season);
  const p = s.pass;
  if (!Number.isFinite(p.points) || p.points < 0) p.points = 0;
  p.premium = p.premium === true;
  /* Origine du premium : 'paid' (50 000 pièces), 'gift' (cadeau ADM),
     'plus' (offert Glyphonyx+), null = ancien premium sans trace. */
  p.premiumSource = ['paid', 'gift', 'plus'].includes(p.premiumSource) ? p.premiumSource : null;
  for (const k of ['claimedFree', 'claimedPremium', 'claimedQuests']) if (!Array.isArray(p[k])) p[k] = [];
  p.claimedFree = [...new Set(p.claimedFree.filter(x => Number.isInteger(x) && x >= 1 && x <= PASS_LEVELS))];
  p.claimedPremium = [...new Set(p.claimedPremium.filter(x => Number.isInteger(x) && x >= 1 && x <= PASS_LEVELS))];
  p.claimedQuests = [...new Set(p.claimedQuests.filter(x => typeof x === 'string'))];
  if (!p.questProgress || typeof p.questProgress !== 'object' || Array.isArray(p.questProgress)) p.questProgress = {};
  return { season, pass: p };
}
function hasPremiumPass(state, now = new Date()) {
  return !!(state && state.pass && typeof state.pass === 'object' &&
    state.pass.seasonId === passSeason(now).id && state.pass.premium === true);
}
const passLevel = points => Math.min(PASS_LEVELS, Math.floor((points || 0) / PASS_POINTS_PER_LEVEL));
function passReward(level, track, season = passSeason()) {
  const energyPack = level % 5 === 0 ? [{ setId: 'mee', qty: 1 }] : [];
  if (track === 'free') {
    /* Gratuit tous les deux niveaux : niveaux pairs seulement. */
    if (level % 2 !== 0) return null;
    const coins = level === PASS_LEVELS ? 400 : 100 + ((level - 1) % 7) * 50;
    return { coins, packs: energyPack, cardId: null, titleId: null };
  }
  if (level === 1) return { coins: 0, packs: [], cardId: PASS_FIRST_CARD_ID, titleId: null };
  if (level === PASS_LEVELS) return { coins: 0, packs: energyPack, cardId: PASS_FINAL_CARD_ID, titleId: null };
  if (PASS_TITLES_BY_LEVEL[level]) return { coins: 0, packs: energyPack, cardId: null, titleId: PASS_TITLES_BY_LEVEL[level] };
  if (PASS_RARE_LEVELS.includes(level)) {
    const setId = passRareBooster(level, season);
    return { coins: 0, packs: setId ? [{ setId, qty: 1 }] : [], cardId: null, titleId: null };
  }
  if (level % 5 === 3) return { coins: 200 + Math.floor(level / 10) * 50, packs: [], cardId: null, titleId: null };
  /* niveaux 6, 11, 16… 46 : gros paquet de pièces, booster rare un sur deux */
  return { coins: 300 + Math.floor(level / 10) * 25, packs: [], cardId: null, titleId: null };
}
function passLegacyFreeReward(level) {
  /* Ancienne récompense gratuite (avant le passage aux niveaux pairs),
     uniquement pour afficher/rester « réclamée » si déjà prise. */
  const coins = level === PASS_LEVELS ? 400 : 100 + ((level - 1) % 7) * 50;
  return { coins, packs: level % 5 === 0 ? [{ setId: 'mee', qty: 1 }] : [], cardId: null, titleId: null };
}
function passRewardLabel(r) {
  if (!r) return 'Aucune récompense';
  const bits = [];
  if (r.cardId) { const c = byId.get(r.cardId); bits.push(`🃏 ${c ? c.name : r.cardId}${c ? ` (${c.rarity}, ${c.setName})` : ''}`); }
  if (r.titleId) { const t = titleById(r.titleId); bits.push(`🏷️ Titre ${t ? t.icon + ' ' + t.label : r.titleId}`); }
  for (const pk of r.packs || []) bits.push(`🎒 Booster ${SETS.find(x => x.id === pk.setId)?.name || pk.setId}${pk.qty > 1 ? ' ×' + pk.qty : ''}`);
  if (r.coins) bits.push(`🪙 ${r.coins} pièces`);
  return bits.join(' + ') || 'Récompense';
}
function passRewardView(s, level, track) {
  const { season, pass } = ensurePass(s);
  const claimed = (track === 'free' ? pass.claimedFree : pass.claimedPremium).includes(level);
  let r = passReward(level, track, season);
  if (!r) {
    /* Niveau impair gratuit : rien, sauf si déjà réclamé avant le
       changement — dans ce cas on l'affiche toujours comme réclamé. */
    if (!claimed) return null;
    r = passLegacyFreeReward(level);
  }
  const reached = pass.points >= level * PASS_POINTS_PER_LEVEL;
  const locked = track === 'premium' && !pass.premium;
  return {
    ...r, label: passRewardLabel(r),
    card: r.cardId ? publicCard(byId.get(r.cardId)) : null,
    title: r.titleId ? (() => { const t = titleById(r.titleId); return t ? { id: t.id, label: t.label, icon: t.icon } : null; })() : null,
    packDetails: (r.packs || []).map(pk => { const st = SETS.find(x => x.id === pk.setId);
      return { ...pk, setName: st?.name || pk.setId, logo: st?.logo || null, logoCard: !!st?.logoCard, booster: st?.booster || null }; }),
    legacy: track === 'free' && level % 2 !== 0,
    claimed, reached, locked, claimable: reached && !claimed && !locked
  };
}
function passView(s, now = new Date()) {
  const { season, pass } = ensurePass(s, now);
  const batches = passBatches(season);
  const available = passAvailableQuests(season, now.getTime());
  const nextBatch = batches.find(b => b.availableAt > now.getTime()) || null;
  const level = passLevel(pass.points);
  return {
    season: { id: season.id, name: season.name, temporary: season.temporary, startAt: season.startAt, endAt: season.endAt },
    price: PASS_PRICE, premium: pass.premium, points: pass.points, level,
    pointsInLevel: level >= PASS_LEVELS ? PASS_POINTS_PER_LEVEL : pass.points % PASS_POINTS_PER_LEVEL,
    pointsPerLevel: PASS_POINTS_PER_LEVEL, maxLevel: PASS_LEVELS,
    nextBatchAt: nextBatch ? nextBatch.availableAt : null,
    quests: available.map(q => {
      const progress = Math.min(q.target, pass.questProgress[q.id] || 0);
      const claimed = pass.claimedQuests.includes(q.id);
      return { ...q, progress, claimed, done: progress >= q.target, claimable: progress >= q.target && !claimed };
    }),
    levels: Array.from({ length: PASS_LEVELS }, (_, i) => ({
      level: i + 1, pointsRequired: (i + 1) * PASS_POINTS_PER_LEVEL,
      free: passRewardView(s, i + 1, 'free'), premium: passRewardView(s, i + 1, 'premium')
    }))
  };
}
function passProgress(p, metric, amount, events) {
  if (!amount) return;
  const { season, pass } = ensurePass(p.state);
  for (const q of passAvailableQuests(season)) {
    if (q.metric !== metric || pass.claimedQuests.includes(q.id)) continue;
    const before = pass.questProgress[q.id] || 0;
    if (before >= q.target) continue;
    pass.questProgress[q.id] = Math.min(q.target, before + amount);
    if (pass.questProgress[q.id] >= q.target && events)
      events.push(`🔥 Quête de pass terminée : ${q.label} — réclame tes +${PASS_QUEST_POINTS} points dans le Pass de saison !`);
  }
}
function grantPassReward(p, level, track, events) {
  const s = p.state;
  const { season } = ensurePass(s);
  const r = passReward(level, track, season);
  if (r.coins) s.coins += r.coins;
  for (const pk of r.packs || []) s.packs[pk.setId] = (s.packs[pk.setId] || 0) + pk.qty;
  if (r.cardId && byId.has(r.cardId)) addCards(p, [byId.get(r.cardId)], events);
  if (r.titleId) {
    if (!Array.isArray(s.unlockedTitles)) s.unlockedTitles = [];
    if (!s.unlockedTitles.includes(r.titleId)) s.unlockedTitles.push(r.titleId);
  }
  return passRewardLabel(r);
}
/* Verrou anti-double d'un élément du pass (quête ou récompense) :
   un seul insert gagne, même en double clic, sur deux appareils, ou
   entre « Tout récupérer » et une réclamation individuelle simultanée.
   Renvoie l'id du verrou si on l'a pris, null s'il existait déjà. */
async function lockPassClaim(p, season, key) {
  const id = deterministicUuid(`pass-claim:${season.id}:${p.username}:${key}`);
  const locked = await insertOfferOnce({
    id, from_user: p.username, to_user: p.username, kind: 'passclaim',
    payload: { seasonId: season.id, key }, status: 'claimed',
    created_at: new Date().toISOString()
  });
  return locked ? id : null;
}
function passClaimAllMessage(summary) {
  const bits = [];
  if (summary.questsClaimed)
    bits.push(`${summary.questsClaimed} quête${summary.questsClaimed > 1 ? 's' : ''} (+${summary.questPoints.toLocaleString('fr')} points)`);
  if (summary.rewardsClaimed)
    bits.push(`${summary.rewardsClaimed} récompense${summary.rewardsClaimed > 1 ? 's' : ''}`);
  const gains = [];
  if (summary.coins) gains.push(`+${summary.coins.toLocaleString('fr')} pièces`);
  if (summary.packCount) gains.push(`+${summary.packCount} booster${summary.packCount > 1 ? 's' : ''}`);
  for (const c of summary.cards) gains.push(`🃏 ${c.name}`);
  for (const t of summary.titles) gains.push(`🏷️ Titre ${t.icon} ${t.label}`);
  let msg = `🎁 Tout récupéré : ${bits.join(' et ')}`;
  if (gains.length) msg += ` · ${gains.join(' · ')}`;
  if (summary.levelAfter > summary.levelBefore) msg += ` — niveau ${summary.levelAfter} atteint ! 🔥`;
  return msg;
}

/* ---------- Boîte notifications / cadeaux ADM ----------
   Chaque cadeau est un enregistrement offers kind='mailgift' adressé à
   un joueur (to_user) : aucun nouvel accès ni migration Supabase.
   L'ADM peut envoyer à un joueur ou à tous ; le joueur lit puis
   accepte/réclame dans sa boîte. L'historique joueur et l'historique
   ADM relisent ces mêmes enregistrements (envoyé, lu, accepté). */
const MAIL_GIFT_KIND = 'mailgift';
function normalizeMailRewards(raw) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const coins = Math.max(0, Math.min(10000000, Math.floor(+r.coins || 0)));
  const packMap = new Map();
  for (const pk of Array.isArray(r.packs) ? r.packs.slice(0, 20) : []) {
    const setId = String((pk && pk.setId) || '');
    const qty = Math.max(0, Math.min(1000, Math.floor(+(pk && pk.qty) || 0)));
    if (COMPLETE_IDS.has(setId) && qty) packMap.set(setId, Math.min(1000, (packMap.get(setId) || 0) + qty));
  }
  const cardMap = new Map();
  for (const c of Array.isArray(r.cards) ? r.cards.slice(0, 40) : []) {
    const cardId = String((c && (c.cardId || c.id)) || '');
    const qty = Math.max(0, Math.min(100, Math.floor(+(c && c.qty) || 0)));
    if (byId.has(cardId) && qty) cardMap.set(cardId, Math.min(100, (cardMap.get(cardId) || 0) + qty));
  }
  const title = r.titleId ? titleById(r.titleId) : null;
  return {
    coins,
    packs: [...packMap].map(([setId, qty]) => ({ setId, qty })),
    cards: [...cardMap].map(([cardId, qty]) => ({ cardId, qty })),
    passPremium: r.passPremium === true,
    passPoints: Math.max(0, Math.min(5000, Math.floor(+r.passPoints || 0))),
    titleId: title && title.id !== 'none' ? title.id : null
  };
}
function mailRewardsLabel(rewards) {
  const r = normalizeMailRewards(rewards), bits = [];
  if (r.passPremium) bits.push('🔥 Pass premium offert');
  if (r.passPoints) bits.push(`🔥 ${r.passPoints.toLocaleString('fr')} points de pass`);
  if (r.coins) bits.push(`🪙 ${r.coins.toLocaleString('fr')} pièces`);
  for (const pk of r.packs) bits.push(`🎒 ${pk.qty} booster${pk.qty > 1 ? 's' : ''} ${SETS.find(x => x.id === pk.setId)?.name || pk.setId}`);
  for (const c of r.cards) {
    const card = byId.get(c.cardId);
    bits.push(`🃏 ${c.qty} × ${card ? card.name : c.cardId}${card ? ` (${card.setName || card.setId})` : ''}`);
  }
  if (r.titleId) { const t = titleById(r.titleId); if (t) bits.push(`🏷️ Titre ${t.icon} ${t.label}`); }
  return bits.join(' + ') || '💌 Message de l’équipe Glyphonyx';
}
function mailGiftView(o, playersByName) {
  const payload = o.payload && typeof o.payload === 'object' ? o.payload : {};
  const rewards = normalizeMailRewards(payload.rewards);
  const sender = playersByName && playersByName.get(o.from_user);
  const recipient = playersByName && playersByName.get(o.to_user);
  const claimed = o.status === 'claimed';
  return {
    id: o.id,
    from: o.from_user,
    fromDisplayName: payload.fromDisplayName || (sender && (sender.state.displayName || sender.username)) || o.from_user,
    to: o.to_user,
    toDisplayName: payload.toDisplayName || (recipient && (recipient.state.displayName || recipient.username)) || o.to_user,
    title: String(payload.title || '🎁 Cadeau Glyphonyx').slice(0, 100),
    message: String(payload.message || '').slice(0, 500),
    rewards: {
      ...rewards,
      packs: rewards.packs.map(pk => {
        const set = SETS.find(x => x.id === pk.setId);
        return { ...pk, setName: set?.name || pk.setId, logo: set?.logo || null, logoCard: !!set?.logoCard, booster: set?.booster || null };
      }),
      cards: rewards.cards.map(c => ({ ...c, card: publicCard(byId.get(c.cardId)) })),
      title: rewards.titleId ? (() => { const t = titleById(rewards.titleId); return t ? { id: t.id, label: t.label, icon: t.icon } : null; })() : null
    },
    label: payload.label || mailRewardsLabel(rewards),
    audience: payload.audience === 'all' ? 'all' : 'one',
    source: payload.source ? String(payload.source) : null,
    week: payload.week ? String(payload.week) : null,
    batchId: payload.batchId || null,
    status: claimed ? 'claimed' : 'pending',
    read: !!(payload.readAt || claimed),
    sentAt: Number(payload.sentAt) || Date.parse(o.created_at) || 0,
    created_at: o.created_at,
    readAt: Number(payload.readAt) || null,
    claimedAt: Number(payload.claimedAt) || null
  };
}
function mailboxView(offers, username, playersByName) {
  const allItems = (offers || []).filter(o => o.kind === MAIL_GIFT_KIND && o.to_user === username)
    .map(o => mailGiftView(o, playersByName))
    .sort((a, b) => b.sentAt - a.sentAt || String(b.id).localeCompare(String(a.id)));
  const items = allItems.slice(0, 100);
  const pendingItems = allItems.filter(x => x.status === 'pending');
  return {
    items,
    pending: pendingItems.length,
    unread: pendingItems.filter(x => !x.read).length,
    badge: pendingItems.length,
    claimed: allItems.filter(x => x.status === 'claimed').length
  };
}
function adminGiftHistoryView(offers, playersByName) {
  const allItems = (offers || []).filter(o => o.kind === MAIL_GIFT_KIND)
    .map(o => mailGiftView(o, playersByName))
    .sort((a, b) => b.sentAt - a.sentAt || String(b.id).localeCompare(String(a.id)));
  return {
    items: allItems.slice(0, 200),
    total: allItems.length,
    pending: allItems.filter(x => x.status === 'pending').length,
    claimed: allItems.filter(x => x.status === 'claimed').length,
    unread: allItems.filter(x => x.status === 'pending' && !x.read).length
  };
}
function grantMailRewards(p, rewards, events) {
  const s = p.state, r = normalizeMailRewards(rewards);
  if (r.coins) s.coins += r.coins;
  for (const pk of r.packs) s.packs[pk.setId] = (s.packs[pk.setId] || 0) + pk.qty;
  let addedCards = [];
  if (r.cards.length) {
    const cards = r.cards.flatMap(c => Array.from({ length: c.qty }, () => byId.get(c.cardId)));
    addedCards = addCards(p, cards, events);
  }
  if (r.passPremium || r.passPoints) {
    const { pass } = ensurePass(s);
    if (r.passPremium) { if (!pass.premium) pass.premiumSource = 'gift'; pass.premium = true; }
    if (r.passPoints) pass.points += r.passPoints;
  }
  if (r.titleId) {
    if (!Array.isArray(s.unlockedTitles)) s.unlockedTitles = [];
    if (!s.unlockedTitles.includes(r.titleId)) s.unlockedTitles.push(r.titleId);
  }
  return { label: mailRewardsLabel(r), cards: addedCards };
}
/* Récompense hebdo Glyphonyx+ : déposée une fois par semaine
   (Europe/Paris) dans la boîte notifications des débloqués/admins,
   à accepter là-bas comme les autres cadeaux. Anti-double :
   marqueur weeklyGiftWeek dans l'état + id déterministe unique
   dans offers (même si l'état est réinitialisé, le marqueur est
   conservé au reset et l'id bloque tout second dépôt). */
async function ensurePlusWeeklyGift(p, offers) {
  if (!hasGlyphonyxPlus(p) || isGameBanned(p)) return false;
  const week = parisWeekKey();
  if (p.state.glyphonyxPlus.weeklyGiftWeek === week) return false;
  const id = deterministicUuid(`plus-weekly:${p.username}:${week}`);
  if (!(offers || []).some(o => o.id === id)) {
    const packMap = new Map();
    for (let i = 0; i < PLUS_WEEKLY_PACKS; i++) {
      const setId = pick(NORMAL_SETS).id;
      packMap.set(setId, (packMap.get(setId) || 0) + 1);
    }
    const rewards = { coins: PLUS_WEEKLY_COINS,
      packs: [...packMap].map(([setId, qty]) => ({ setId, qty })) };
    const gift = {
      id, from_user: 'glyphonyx-plus', to_user: p.username,
      kind: MAIL_GIFT_KIND, status: 'pending',
      payload: { title: '👑 Récompense hebdo Glyphonyx+',
        message: 'Ton cadeau de la semaine Glyphonyx+ (test) : accepte-le pour recevoir tes pièces et tes boosters.',
        rewards, label: mailRewardsLabel(rewards), audience: 'one',
        source: 'glyphonyxPlusWeekly', week,
        fromDisplayName: 'Glyphonyx+', sentAt: Date.now() },
      created_at: new Date().toISOString()
    };
    /* En local, offers est le tableau vivant déjà mis à jour par
       insertOfferOnce : ne pas ajouter le cadeau une seconde fois. */
    if (await insertOfferOnce(gift) && offers && !offers.some(o => o.id === id)) offers.unshift(gift);
  }
  p.state.glyphonyxPlus.weeklyGiftWeek = week;
  await putPlayer(p);
  return true;
}
/* Pass premium Glyphonyx+ : offert aux débloqués/admins, avec
   1 000 points de pass gratuits, une seule fois par saison.
   Octroi automatique (connexion/rafraîchissement, déblocage ADM,
   avant tout achat/réclamation de pass pour ne jamais faire payer
   un premium déjà offert). Anti-double : marqueur passSeasonId
   dans l'état (conservé au reset, au reverrouillage et au
   redéblocage) + insert unique dans offers. Si le verrou existe
   déjà sans marqueur (requête concurrente en cours, ou plantage
   entre le verrou et la sauvegarde), on n'écrase pas l'état de
   l'autre requête : premium affiché tout de suite, et les points
   ne sont accordés que si le verrou est ancien (> 2 min), donc
   qu'aucune autre requête ne peut encore être en train de sauver. */
/* Premium reçu en cadeau ADM (trace dans offers) : pas de
   remboursement, le joueur n'a rien payé. */
async function premiumWasGifted(p, offers) {
  const list = offers || await getOffers().catch(() => []);
  return (list || []).some(o => o.kind === MAIL_GIFT_KIND && o.to_user === p.username &&
    o.status === 'claimed' && o.payload && o.payload.rewards && o.payload.rewards.passPremium === true);
}
async function ensurePlusPass(p, offers) {
  if (!hasGlyphonyxPlus(p) || isGameBanned(p)) return false;
  const { season, pass } = ensurePass(p.state);
  const g = p.state.glyphonyxPlus;
  if (g.passSeasonId === season.id) {
    let changed = false;
    if (!pass.premium) { pass.premium = true; changed = true; }
    /* Rétroactif (demande Nyx 21/12) : premium + 1 000 points déjà
       offerts cette saison avant le remboursement, alors que le pass
       avait déjà été payé -> on rend les 50 000 pièces, une seule
       fois (marqueur passRefundSeasonId, conservé au reset et au
       reverrouillage/redéblocage). Aucune trace d'achat n'existait
       avant : seul un premium offert par cadeau ADM (trace offers)
       est exclu. */
    if (g.passRefundSeasonId !== season.id) {
      const refund = pass.premiumSource === 'gift' || await premiumWasGifted(p, offers) ? 0 : PASS_PRICE;
      if (refund) { p.state.coins += refund; g.passRefundedAt = Date.now(); }
      g.passRefundCoins = refund;
      g.passRefundSeasonId = season.id;
      changed = true;
    }
    if (changed) { await putPlayer(p); return true; }
    return false;
  }
  const id = deterministicUuid(`plus-pass:${p.username}:${season.id}`);
  const locked = await insertOfferOnce({
    id, from_user: p.username, to_user: p.username,
    kind: 'glyphonyxpluspass',
    payload: { seasonId: season.id, premium: true, points: PLUS_PASS_POINTS },
    status: 'claimed', created_at: new Date().toISOString()
  });
  if (!locked) {
    const existing = (offers || []).find(o => o.id === id);
    const age = existing ? Date.now() - Date.parse(existing.created_at || '') : NaN;
    if (!(age > 120000)) {
      /* Octroi déjà en cours ailleurs : premium visible dès cette
         réponse, sans sauvegarder un état possiblement périmé. */
      pass.premium = true;
      g.passSeasonId = season.id;
      return false;
    }
    /* Verrou ancien sans marqueur : l'octroi précédent n'a jamais
       été sauvegardé, on l'applique maintenant (une seule fois,
       le marqueur ci-dessous bloque ensuite tout nouvel octroi). */
  }
  /* Pass déjà payé avant le Glyphonyx+ : remboursement des
     50 000 pièces, et les 1 000 points sont quand même ajoutés.
     Premium offert par cadeau ADM : pas de remboursement. */
  const hadPremium = pass.premium === true;
  const refund = hadPremium && pass.premiumSource !== 'gift' && !(await premiumWasGifted(p, offers))
    ? PASS_PRICE : 0;
  if (refund) { p.state.coins += refund; g.passRefundedAt = Date.now(); }
  if (!hadPremium) pass.premiumSource = 'plus';
  pass.premium = true;
  pass.points += PLUS_PASS_POINTS;
  g.passSeasonId = season.id;
  g.passGrantedAt = Date.now();
  g.passRefundCoins = refund;
  g.passRefundSeasonId = season.id;
  await putPlayer(p);
  return true;
}

/* ---------- Bannissement du jeu (ADM) ---------- */
function normalizeGameBan(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const until = raw.until === null || raw.until === undefined ? null : Number(raw.until);
  if (until !== null && (!Number.isFinite(until) || until <= Date.now())) return null; /* expiré : débanni auto */
  return {
    reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 200) : '',
    until,
    at: Number.isFinite(+raw.at) ? +raw.at : Date.now(),
    by: typeof raw.by === 'string' ? raw.by.slice(0, 24) : 'ADM'
  };
}
const activeGameBan = state => normalizeGameBan(state && state.ban);
/* Joueurs bannis du jeu : invisibles partout pour les autres joueurs
   (classement, amis et demandes d'amis, recherche, profils publics,
   échanges, PvP, guildes et chat, souhaits, plus beaux tirages).
   Seule exception : la liste des bannis du panneau ADM (débannir).
   Le filtrage est fait côté serveur, jamais seulement côté client. */
const isGameBanned = x => !!activeGameBan(x && x.state);
const visiblePlayers = players => (players || []).filter(x => !isGameBanned(x));
const bannedUsernameSet = players => new Set((players || []).filter(isGameBanned).map(x => x.username));
function gameBanMessage(ban) {
  const when = ban.until
    ? `jusqu’au ${new Date(ban.until).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} (heure de Paris)`
    : 'définitivement';
  return `🚫 Ton compte est banni du jeu ${when}.${ban.reason ? ' Raison : ' + ban.reason : ''} Tu ne peux pas te connecter ni jouer pendant le bannissement.`;
}
const gameBanView = (x) => {
  const ban = activeGameBan(x.state);
  return ban ? { username: x.username, displayName: x.state.displayName || x.username, avatar: x.state.avatar || 'pikachu', guild: x.state.guild || null, reason: ban.reason, until: ban.until, at: ban.at, by: ban.by } : null;
};
async function bannedPlayersView() {
  return (await getPlayers()).map(gameBanView).filter(Boolean)
    .sort((a, b) => (a.until === null ? Infinity : a.until) - (b.until === null ? Infinity : b.until) || a.username.localeCompare(b.username, 'fr'));
}

/* ---------- Réglages joueur conservés sur le compte ----------
   Décoration/cadre avatar, affichage mobile/ordinateur, musique et
   accordéons : sauvegardés dans l'état joueur (state.settings), donc
   retrouvés après déconnexion/reconnexion et sur un autre appareil.
   Avant, ils n'existaient qu'en localStorage du navigateur : perdus
   dès que les données du site étaient effacées ou l'appareil changé.
   Seules les clés connues et valides sont gardées ; une clé absente
   veut dire « pas encore réglé » (migration douce depuis le local). */
function cleanSettings(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (['a', 'b', 'c', 'd', 'none'].includes(raw.deco)) out.deco = raw.deco;
  if (['mobile', 'desktop'].includes(raw.view)) out.view = raw.view;
  if (typeof raw.passQuestsOpen === 'boolean') out.passQuestsOpen = raw.passQuestsOpen;
  if (typeof raw.bagBoostersOpen === 'boolean') out.bagBoostersOpen = raw.bagBoostersOpen;
  if (raw.music && typeof raw.music === 'object' && !Array.isArray(raw.music)) {
    const m = {};
    if (typeof raw.music.enabled === 'boolean') m.enabled = raw.music.enabled;
    if (typeof raw.music.buttonVisible === 'boolean') m.buttonVisible = raw.music.buttonVisible;
    if (Number.isFinite(+raw.music.volume)) m.volume = Math.max(0, Math.min(100, Math.round(+raw.music.volume)));
    if (Number.isFinite(+raw.music.trackIndex)) m.trackIndex = Math.max(0, Math.min(20, Math.floor(+raw.music.trackIndex)));
    if (Object.keys(m).length) out.music = m;
  }
  return out;
}

/* ---------- État joueur + migration douce ---------- */
function newState() {
  return {
    coins: 300, packs: {}, collection: {}, wishlist: [], lastDaily: 0, streak: 0, lastDraw: 0,
    opened: 0, team: [], guildTeam: [], guild: null, guildLeader: null, guildRole: null, season: 0, seasonKey: monthKey(), discount: 0, event: null,
    pity: 0, displayName: '', avatar: 'pikachu', frameBg: 'theme', title: 'debutant', unlockedTitles: ['none', 'debutant'], friends: [], lastSeen: 0, lastPvp: 0, tutorialRewardClaimed: false, holidayGift: null, newYearGift: null,
    settings: {},
    xp: 0, duelsWon: 0, duelsLost: 0, pvpRewardDay: '', pvpRewardCount: 0, trades: 0, draws: 0, questsDone: 0, globalChatRulesAcceptedAt: 0,
    quests: { date: dayKey(), week: weekKey(), progress: {}, weeklyProgress: 0, claimed: [] },
    achievements: [], albumRewards: {}, bestPull: null, pulls: [], pass: null,
    stats: { bestRank: 0, wishesGranted: 0 }, guildNotices: [], ban: null,
    auth: { email: null, emailVerifiedAt: null, discordId: null, discordUsername: null, discordLinkedAt: null, provider: 'legacy', hasPassword: true },
    glyphonyxPlus: { unlocked: false, grantedAt: null, grantedBy: null, dailyClaimedDate: null, dailySetId: null, weeklyGiftWeek: null, passSeasonId: null, passGrantedAt: null, passRefundSeasonId: null, passRefundCoins: 0, passRefundedAt: null, chatColor: '#ffcb05', frame: 'crown' }
  };
}
function migrate(p) {
  if (!p.state || typeof p.state !== 'object') p.state = newState();
  const d = newState(), s = p.state;
  if (s.xp === undefined) s.xp = score(s); /* anciens joueurs : XP de départ = score actuel */
  if (!Number.isFinite(s.xp) || s.xp < 0) s.xp = 0;
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  if (!s.stats || typeof s.stats !== 'object') s.stats = d.stats;
  if (s.stats.bestRank === undefined) s.stats.bestRank = 0;
  if (s.stats.wishesGranted === undefined) s.stats.wishesGranted = 0;
  if (!s.quests || typeof s.quests !== 'object' || Array.isArray(s.quests)) s.quests = d.quests;
  if (!s.quests.progress) s.quests.progress = {};
  if (!Array.isArray(s.quests.claimed)) s.quests.claimed = [];
  if (!Array.isArray(s.achievements)) s.achievements = [];
  if (!Array.isArray(s.wishlist)) s.wishlist = [];
  if (!Array.isArray(s.team)) s.team = [];
  s.team = [...new Set(s.team.filter(id => typeof id === 'string' && id))].slice(0, 3);
  s.guildTeam = normalizeGuildTeam(s.guildTeam);
  if (!s.guild) { s.guildLeader = null; s.guildRole = null; }
  if (!['leader', 'deputy', 'member'].includes(s.guildRole)) s.guildRole = s.guild ? (s.guildLeader === p.username ? 'leader' : 'member') : null;
  if (!AVATARS.some(a => a.id === s.avatar)) s.avatar = 'pikachu';
  s.frameBg = frameBgOf(s);
  normalizeAuthState(s);
  if (!Array.isArray(s.friends)) s.friends = [];
  s.friends = [...new Set(s.friends.filter(u => typeof u === 'string' && u && u !== p.username))];
  if (!Number.isFinite(s.lastSeen)) s.lastSeen = 0;
  if (!Number.isFinite(s.lastPvp)) s.lastPvp = 0;
  s.tutorialRewardClaimed = s.tutorialRewardClaimed === true;
  if (!s.glyphonyxPlus || typeof s.glyphonyxPlus !== 'object' || Array.isArray(s.glyphonyxPlus))
    s.glyphonyxPlus = { unlocked: false, grantedAt: null, grantedBy: null };
  s.glyphonyxPlus = { unlocked: s.glyphonyxPlus.unlocked === true,
    grantedAt: Number.isFinite(+s.glyphonyxPlus.grantedAt) && +s.glyphonyxPlus.grantedAt > 0 ? +s.glyphonyxPlus.grantedAt : null,
    grantedBy: s.glyphonyxPlus.grantedBy ? String(s.glyphonyxPlus.grantedBy).slice(0, 24) : null,
    dailyClaimedDate: /^\d{4}-\d{2}-\d{2}$/.test(s.glyphonyxPlus.dailyClaimedDate || '') ? s.glyphonyxPlus.dailyClaimedDate : null,
    dailySetId: s.glyphonyxPlus.dailySetId ? String(s.glyphonyxPlus.dailySetId).slice(0, 40) : null,
    weeklyGiftWeek: /^\d{4}-\d{2}-\d{2}$/.test(s.glyphonyxPlus.weeklyGiftWeek || '') ? s.glyphonyxPlus.weeklyGiftWeek : null,
    passSeasonId: typeof s.glyphonyxPlus.passSeasonId === 'string' && s.glyphonyxPlus.passSeasonId ? s.glyphonyxPlus.passSeasonId.slice(0, 40) : null,
    passGrantedAt: Number.isFinite(+s.glyphonyxPlus.passGrantedAt) && +s.glyphonyxPlus.passGrantedAt > 0 ? +s.glyphonyxPlus.passGrantedAt : null,
    passRefundSeasonId: typeof s.glyphonyxPlus.passRefundSeasonId === 'string' && s.glyphonyxPlus.passRefundSeasonId ? s.glyphonyxPlus.passRefundSeasonId.slice(0, 40) : null,
    passRefundCoins: Number.isFinite(+s.glyphonyxPlus.passRefundCoins) && +s.glyphonyxPlus.passRefundCoins > 0 ? Math.floor(+s.glyphonyxPlus.passRefundCoins) : 0,
    passRefundedAt: Number.isFinite(+s.glyphonyxPlus.passRefundedAt) && +s.glyphonyxPlus.passRefundedAt > 0 ? +s.glyphonyxPlus.passRefundedAt : null,
    chatColor: normalizePlusColor(s.glyphonyxPlus.chatColor),
    frame: normalizePlusFrame(s.glyphonyxPlus.frame) };
  if (!s.holidayGift || typeof s.holidayGift !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(s.holidayGift.date || '') || typeof s.holidayGift.setId !== 'string') s.holidayGift = null;
  if (!s.newYearGift || typeof s.newYearGift !== 'object' || Array.isArray(s.newYearGift) || !Number.isFinite(+s.newYearGift.at)) s.newYearGift = null;
  if (!Array.isArray(s.pulls)) s.pulls = [];
  if (!s.albumRewards || typeof s.albumRewards !== 'object') s.albumRewards = {};
  if (!s.packs || typeof s.packs !== 'object') s.packs = {};
  if (!s.collection || typeof s.collection !== 'object') s.collection = {};
  if (!Number.isFinite(s.duelsWon)) s.duelsWon = 0;
  if (!Number.isFinite(s.duelsLost)) s.duelsLost = 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.pvpRewardDay || '')) s.pvpRewardDay = '';
  if (!Number.isFinite(s.pvpRewardCount) || s.pvpRewardCount < 0) s.pvpRewardCount = 0;
  s.settings = cleanSettings(s.settings);
  if (!Number.isFinite(s.globalChatRulesAcceptedAt)) s.globalChatRulesAcceptedAt = 0;
  if (!Number.isFinite(s.season)) s.season = 0;
  refreshTitleUnlocks(s);
  ensurePass(s); /* nouveau pass à chaque saison, progression de l'ancienne effacée */
  // Nouvelle saison mensuelle : les points repartent à zéro (titres déjà gagnés conservés).
  if (s.seasonKey !== monthKey()) { s.seasonKey = monthKey(); s.season = 0; }
  // Quêtes du jour / de la semaine.
  if (s.quests.date !== dayKey()) { s.quests.date = dayKey(); s.quests.progress = {}; s.quests.claimed = s.quests.claimed.filter(id => id.startsWith('w_')); }
  if (s.quests.week !== weekKey()) { s.quests.week = weekKey(); s.quests.weeklyProgress = 0; s.quests.claimed = s.quests.claimed.filter(id => !id.startsWith('w_')); }
  if (s.event && s.event.until && Date.now() > s.event.until) s.event = null;
  return p;
}
function priceFor(s, typed, setId, plus = false) {
  const special = SPECIAL_PACK_PRICES[setId];
  let price = special ? (typed ? special * 1.25 : special) : (typed ? PRICE_TYPED : PRICE);
  if (isWeekend()) price *= 0.8;
  if (plus) price *= PLUS_SHOP_MULT; /* Glyphonyx+ : −10 % boutique, cumulable */
  if (s.discount) price *= 1 - Math.min(90, Math.max(0, s.discount)) / 100;
  return Math.round(price);
}
function eventsList(s, username, settings) {
  const ev = [];
  if (isWeekend()) ev.push({ label: 'Week-end Chromatique', desc: 'Chances Chromatique / Radieux ×2 et boutique −20 % tout le week-end.' });
  ev.push({ label: 'Type du jour : ' + typeOfDay(), desc: 'Le quotidien offre un booster ' + typeOfDay() + ' en plus.' });
  const nyg = newYearGiftView(s, username, settings);
  if (nyg.available) ev.push({ label: 'Cadeau du Nouvel An', desc: '🎉 Ton cadeau du 1er janvier t’attend : 3 cartes GX shiny face cachée à révéler !' });
  const hg = holidayGiftView(s);
  if (hg.active) ev.push({ label: 'Cadeau des fêtes', desc: hg.available ? 'Un pack McDonald’s au hasard t’attend aujourd’hui : déballe ton cadeau !' : 'Pack McDonald’s du jour déjà récupéré, reviens demain pour le prochain cadeau.' });
  if (s.discount) ev.push({ label: 'Remise −' + s.discount + ' %', desc: 'Remise active à la boutique.' });
  if (s.event) ev.push({ label: s.event.label || 'Événement spécial', desc: s.event.desc || '' });
  return ev;
}
function questView(s) {
  const view = dailyQuests().map(q => ({
    id: q.id, label: q.label, target: q.target, progress: Math.min(q.target, s.quests.progress[q.metric] || 0),
    rewardCoins: q.coins, rewardPacks: q.packs, weekly: false, done: s.quests.claimed.includes(q.id)
  }));
  const w = weeklyQuest();
  view.push({
    id: w.id, label: w.label, target: w.target, progress: Math.min(w.target, s.quests.weeklyProgress || 0),
    rewardCoins: w.coins, rewardPacks: w.packs, weekly: true, done: s.quests.claimed.includes(w.id)
  });
  return view;
}
function achievementView(s) {
  return ACHIEVEMENTS.map(([id, label, desc, fn, target, coins]) => ({
    id, label, desc, target, progress: Math.min(target, fn(s) || 0),
    done: s.achievements.includes(id), rewardCoins: coins
  }));
}
/* ---------- Présence, avatars, résumés publics ---------- */
const isOnline = x => !!x && (x.state.lastSeen || 0) > 0 && Date.now() - x.state.lastSeen < 120000;
async function touchPresence(p, force = false) {
  const now = Date.now(), prev = p.state.lastSeen || 0;
  p.state.lastSeen = now;
  if (force || now - prev > 30000) await putPlayer(p);
}
/* ---------- Guildes : registre, motifs, rôles, guerre ----------
   Le registre d'une guilde vit dans la table offers existante
   (kind='guild', id déterministe, to_user = nom de la guilde) : aucune
   migration Supabase. Il porte motif, mode d'adhésion, bras droits,
   points de guerre (total + semaine), victoires, honneurs de fin de
   semaine et l'équipe GDG partagée. Les membres restent dans
   state.guild de chaque joueur. */
const GUILD_MOTIFS = [
  { id: 'dragon', label: 'Dragon', icon: '🐉', color: '#7c4dff', color2: '#311b92' },
  { id: 'flamme', label: 'Flamme', icon: '🔥', color: '#ff5722', color2: '#7f1d1d' },
  { id: 'vague', label: 'Vague', icon: '🌊', color: '#2196f3', color2: '#0d2a5c' },
  { id: 'foret', label: 'Forêt', icon: '🌿', color: '#43a047', color2: '#123d1e' },
  { id: 'foudre', label: 'Foudre', icon: '⚡', color: '#f9a825', color2: '#6d4c00' },
  { id: 'lune', label: 'Lune', icon: '🌙', color: '#5c6bc0', color2: '#171a4d' },
  { id: 'etoile', label: 'Étoile', icon: '⭐', color: '#ffb300', color2: '#5d4037' },
  { id: 'bouclier', label: 'Bouclier', icon: '🛡️', color: '#78909c', color2: '#263238' },
  { id: 'couronne', label: 'Couronne', icon: '👑', color: '#ffca28', color2: '#6a1b9a' },
  { id: 'fantome', label: 'Fantôme', icon: '👻', color: '#9575cd', color2: '#24143d' },
  { id: 'cristal', label: 'Cristal', icon: '💎', color: '#26c6da', color2: '#123a5c' },
  { id: 'patte', label: 'Patte', icon: '🐾', color: '#ff8a65', color2: '#4e2600' }
];
const GUILD_JOIN_MODES = [
  { id: 'open', label: 'Ouverte', icon: '🔓', desc: 'Tout le monde peut rejoindre directement (2 000 pièces)' },
  { id: 'request', label: 'Sur demande', icon: '✉️', desc: 'Le chef ou un bras droit doit accepter la demande (2 000 pièces à l’acceptation)' },
  { id: 'closed', label: 'Fermée', icon: '🔒', desc: 'Personne ne peut rejoindre pour le moment' }
];
const guildMotifById = id => GUILD_MOTIFS.find(m => m.id === id) || GUILD_MOTIFS[0];
const guildJoinModeById = id => GUILD_JOIN_MODES.find(m => m.id === id) || GUILD_JOIN_MODES[0];
const GUILD_JOIN_COST = 2000, GUILD_CREATE_COST = 50000;
/* Remise à zéro unique des compteurs de guerre (2026-12-20) : avant le
   correctif, les victoires d'arène alimentaient warPoints/victories,
   donc les totaux existants sont faussés. Chaque registre porte
   statsResetVersion ; syncGuilds zéro les compteurs des registres
   d'une version antérieure, une seule fois, puis marque la version.
   Les guildes créées après naissent déjà à la version courante. */
const GUILD_STATS_RESET_VERSION = 1;
function resetGuildWarStats(payload) {
  payload.warPoints = 0;
  payload.weeklyWarPoints = 0;
  payload.weekKey = parisWeekKey();
  payload.victories = 0;
  /* Les honneurs viennent des points de guerre de la semaine écoulée :
     eux aussi sont faussés, on repart de zéro. */
  payload.honors = 0;
  payload.honorWeeks = [];
  payload.warHistory = [];
  payload.statsResetVersion = GUILD_STATS_RESET_VERSION;
  return payload;
}
/* Semaine de guerre : lundi -> dimanche, heure Europe/Paris. */
function parisWeekKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(date);
  const get = type => (parts.find(x => x.type === type) || {}).value;
  const d = new Date(Date.UTC(+get('year'), +get('month') - 1, +get('day')));
  const offset = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[get('weekday')] || 0;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}
/* Même hash qu'avant (sha256 du nom), formaté en uuid valide :
   l'ancien 'guild-<hash>' était rejeté par Supabase (id uuid, 22P02). */
/* Guerres de guildes automatiques toutes les 6 h : 00 h, 06 h, 12 h,
   18 h (Europe/Paris). Sans cron externe : résolution paresseuse dans
   syncGuilds, au premier appel après le créneau, un seul créneau à la
   fois (le plus récent), anti-double par lastWarSlot dans chaque
   registre + verrou insertOfferOnce par créneau. */
const GUILD_WAR_HOURS = [0, 6, 12, 18];
function guildWarSlot(date = new Date()) {
  const p = parisParts(date);
  const hour = Math.floor(p.hour / 6) * 6;
  const key = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}T${String(hour).padStart(2, '0')}`;
  return { key, hour, at: parisToUtc(p.year, p.month, p.day, hour) };
}
function guildWarSchedule(now = new Date()) {
  const current = guildWarSlot(now);
  const p = parisParts(now);
  const nextLocal = new Date(Date.UTC(p.year, p.month - 1, p.day, current.hour + 6));
  const nextAt = parisToUtc(nextLocal.getUTCFullYear(), nextLocal.getUTCMonth() + 1, nextLocal.getUTCDate(), nextLocal.getUTCHours());
  return { hours: GUILD_WAR_HOURS.slice(), timezone: 'Europe/Paris', currentSlot: current.key, currentAt: current.at, nextAt };
}
function normalizeWarHistory(v) {
  if (!Array.isArray(v)) return [];
  return v.filter(x => x && typeof x === 'object' && typeof x.slot === 'string')
    .slice(0, 20).map(x => ({
      slot: x.slot, at: Number.isFinite(+x.at) ? +x.at : null,
      opponent: typeof x.opponent === 'string' ? x.opponent : null,
      opponentMotif: x.opponentMotif && typeof x.opponentMotif === 'object' ? x.opponentMotif : null,
      bot: x.bot === true,
      result: ['win', 'loss', 'draw', 'skipped'].includes(x.result) ? x.result : 'skipped',
      points: Number.isFinite(+x.points) ? Math.trunc(+x.points) : 0,
      reason: typeof x.reason === 'string' ? x.reason : null,
      myTeam: Array.isArray(x.myTeam) ? x.myTeam.filter(n => typeof n === 'string').slice(0, 3) : [],
      oppTeam: Array.isArray(x.oppTeam) ? x.oppTeam.filter(n => typeof n === 'string').slice(0, 3) : []
    }));
}
const guildRecordId = name => deterministicUuid(name);
const guildMembersOf = (players, name) => players.filter(x => x.state.guild === name);
function guildRoleOf(record, username) {
  if (!record || !username) return null;
  const pl = record.payload || {};
  if (pl.leader === username) return 'leader';
  if (Array.isArray(pl.deputies) && pl.deputies.includes(username)) return 'deputy';
  return 'member';
}
const isGuildManager = (record, username) => ['leader', 'deputy'].includes(guildRoleOf(record, username));
/* Expulsion / bannissement de guilde : le chef peut expulser ou bannir
   membres et bras droits ; un bras droit seulement les membres simples ;
   personne ne peut expulser/bannir le chef ni soi-même. */
function canGuildKick(actorRole, targetRole) {
  if (targetRole === 'leader') return false;
  if (actorRole === 'leader') return targetRole === 'deputy' || targetRole === 'member';
  if (actorRole === 'deputy') return targetRole === 'member';
  return false;
}
function normalizeGuildBanned(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set(), out = [];
  for (const x of raw) {
    const username = x && typeof x.username === 'string' ? x.username.trim() : '';
    if (!username || seen.has(username.toLowerCase())) continue;
    seen.add(username.toLowerCase());
    out.push({
      username,
      displayName: typeof x.displayName === 'string' && x.displayName ? x.displayName.slice(0, 24) : username,
      by: typeof x.by === 'string' ? x.by.slice(0, 24) : '',
      at: Number.isFinite(+x.at) ? +x.at : null
    });
  }
  return out.slice(0, 200);
}
const guildBanOf = (record, username) => normalizeGuildBanned(record && record.payload && record.payload.banned)
  .find(x => x.username.toLowerCase() === String(username || '').toLowerCase()) || null;
function pushGuildNotice(state, kind, guild, by, message) {
  if (!Array.isArray(state.guildNotices)) state.guildNotices = [];
  state.guildNotices.push({ id: crypto.randomUUID(), kind, guild, by, at: Date.now(), message });
  state.guildNotices = state.guildNotices.slice(-10);
}
function freshGuildPayload(name, leader, motif, joinMode) {
  return {
    name, leader, deputies: [], motif: guildMotifById(motif).id,
    joinMode: guildJoinModeById(joinMode).id,
    warPoints: 0, weeklyWarPoints: 0, weekKey: parisWeekKey(),
    victories: 0, honors: 0, honorWeeks: [], guildTeam: [],
    lastWarSlot: guildWarSlot().key, warHistory: [], banned: [],
    statsResetVersion: GUILD_STATS_RESET_VERSION,
    createdAt: new Date().toISOString()
  };
}
function normalizeGuildPayload(raw, name, members) {
  const pl = (raw && typeof raw === 'object') ? raw : {};
  const usernames = members.map(x => x.username);
  let leader = usernames.includes(pl.leader) ? pl.leader : null;
  if (!leader) { const marked = members.find(x => x.state.guildLeader === x.username); leader = marked ? marked.username : (usernames[0] || null); }
  const byName = new Map(members.map(x => [x.username, x]));
  const num = v => Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0;
  /* Points de guerre signés : une défaite vaut -3, le total et le
     compteur de la semaine peuvent passer en négatif. */
  const signed = v => Number.isFinite(+v) ? Math.trunc(+v) : 0;
  return {
    name, leader,
    deputies: [...new Set((Array.isArray(pl.deputies) ? pl.deputies : []).filter(u => usernames.includes(u) && u !== leader))],
    motif: guildMotifById(pl.motif).id,
    joinMode: guildJoinModeById(pl.joinMode).id,
    warPoints: signed(pl.warPoints), weeklyWarPoints: signed(pl.weeklyWarPoints),
    weekKey: /^\d{4}-\d{2}-\d{2}$/.test(pl.weekKey || '') ? pl.weekKey : parisWeekKey(),
    victories: num(pl.victories), honors: num(pl.honors),
    honorWeeks: [...new Set((Array.isArray(pl.honorWeeks) ? pl.honorWeeks : []).filter(w => typeof w === 'string'))].slice(-104),
    guildTeam: normalizeGuildTeam(pl.guildTeam).filter(pick => {
      const owner = byName.get(pick.owner);
      return owner && !isGameBanned(owner) && owner.state.collection[pick.cardId] > 0 && byId.has(pick.cardId);
    }),
    /* Registre d'avant les guerres auto : on part du créneau en cours,
       la première guerre sera au prochain créneau (pas de rattrapage). */
    lastWarSlot: /^\d{4}-\d{2}-\d{2}T(00|06|12|18)$/.test(pl.lastWarSlot || '') ? pl.lastWarSlot : guildWarSlot().key,
    warHistory: normalizeWarHistory(pl.warHistory),
    banned: normalizeGuildBanned(pl.banned).filter(x => x.username !== leader),
    /* Conservé tel quel : syncGuilds compare à la version courante
       pour zéro les anciens compteurs une seule fois. */
    statsResetVersion: Number.isFinite(+pl.statsResetVersion) && +pl.statsResetVersion > 0
      ? Math.floor(+pl.statsResetVersion) : 0,
    createdAt: pl.createdAt || new Date().toISOString()
  };
}
/* Comparaison insensible à l'ordre des clés : le payload relu depuis
   Supabase (jsonb) ne garde pas l'ordre d'écriture, donc un simple
   JSON.stringify déclarait chaque registre « modifié » à chaque sync
   et le réécrivait en permanence. Ces réécritures constantes, depuis
   des copies lues avant une résolution de guerre, pouvaient écraser
   points/historique/lastWarSlot fraîchement résolus par une autre
   instance : la guerre disparaissait et le créneau était consommé. */
function stableStringify(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  if (v && typeof v === 'object')
    return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
/* Registres de guildes + verrou du créneau de guerre en cours, lus de
   façon ciblée : getOffers() est plafonné par Supabase (1 000 lignes,
   les plus récentes d'abord), donc un registre ancien finit par sortir
   de la liste quand le chat/trades remplissent offers. syncGuilds le
   croyait alors absent et recréait un payload neuf (points et
   historique à zéro, lastWarSlot = créneau en cours) par-dessus
   l'ancien : guerres perdues. La lecture ciblée par kind ne dépend
   pas du volume des autres offers. En cas d'échec, on retombe sur la
   liste générale plutôt que de casser le jeu. */
async function getGuildWarOffers(slotKey) {
  if (!SB) return local.offers.filter(o => o.kind === 'guild' || (o.kind === 'guildwar' && o.to_user === slotKey));
  try {
    const [guilds, claims] = await Promise.all([
      sb('offers', 'GET', null, '?select=*&kind=eq.guild&order=created_at.desc'),
      sb('offers', 'GET', null, `?select=*&kind=eq.guildwar&to_user=eq.${encodeURIComponent(slotKey)}`)
    ]);
    return [...guilds, ...claims];
  } catch (e) {
    console.error('Lecture ciblée guildes/guerre impossible, repli liste générale :', e && e.message);
    return [];
  }
}
let guildSyncChain = Promise.resolve();
/* Synchronise les registres : crée ceux des guildes existantes, nettoie
   chef/bras droits/équipe, dissout les guildes sans membre et attribue
   l'honneur de fin de semaine (paresseusement, au premier appel après
   la fin de la semaine, une seule fois par semaine grâce à honorWeeks).
   Sérialisé dans le processus pour éviter les doubles attributions.
   players doit contenir TOUS les joueurs. */
function syncGuilds(players) {
  const run = async () => {
    const warSlot = guildWarSlot();
    const offers = await getOffers();
    /* Fusion lecture ciblée (registres + verrou du créneau) : elle fait
       foi pour ces lignes, même si elles sont sorties des 1 000 offers
       les plus récentes relues par getOffers(). */
    for (const row of await getGuildWarOffers(warSlot.key)) {
      const i = offers.findIndex(o => o.id === row.id);
      if (i >= 0) offers[i] = row; else offers.unshift(row);
    }
    /* Verrou de guerre déjà pris par une autre instance et encore
       « en cours » : les guildes dues à ce créneau sont protégées,
       ce sync ne doit ni les réécrire depuis sa copie d'avant
       résolution, ni consommer leur créneau à la place du résolveur. */
    const existingClaim = offers.find(o => o.kind === 'guildwar' && o.to_user === warSlot.key) || null;
    const claimClaimedAt = existingClaim
      ? ((existingClaim.payload && +existingClaim.payload.claimedAt) || Date.parse(existingClaim.created_at) || 0) : 0;
    const claimInFlight = !!existingClaim && existingClaim.status === 'resolving' &&
      Date.now() - claimClaimedAt < 120000;
    const warProtected = new Set();
    if (claimInFlight) for (const o of offers)
      if (o.kind === 'guild' && o.to_user && ((o.payload || {}).lastWarSlot || '') < warSlot.key)
        warProtected.add(o.to_user);
    const byGuild = new Map();
    for (const x of players) if (x.state.guild) {
      if (!byGuild.has(x.state.guild)) byGuild.set(x.state.guild, []);
      byGuild.get(x.state.guild).push(x);
    }
    const records = new Map();
    for (const o of offers) if (o.kind === 'guild' && o.to_user && !records.has(o.to_user)) records.set(o.to_user, o);
    const upsert = async record => {
      const saved = await putOffer(record);
      const i = offers.findIndex(o => o.id === record.id);
      if (i >= 0) offers[i] = saved || record; else offers.unshift(saved || record);
      records.set(record.to_user, saved || record);
      return saved || record;
    };
    /* Guildes sans membre : dissoutes (stats conservées dans le registre,
       réinitialisées si le nom est recréé). */
    for (const [name, record] of [...records]) {
      if (!byGuild.has(name)) {
        const needsReset = !((record.payload || {}).statsResetVersion >= GUILD_STATS_RESET_VERSION);
        if (record.status === 'active' || needsReset) {
          record.status = 'dissolved';
          record.payload = { ...(record.payload || {}), deputies: [], guildTeam: [] };
          if (needsReset) resetGuildWarStats(record.payload);
          await upsert(record);
        }
      }
    }
    for (const [name, members] of byGuild) {
      const existing = records.get(name);
      const payload = normalizeGuildPayload(existing && existing.status === 'active' ? existing.payload : null, name, members);
      /* Équipe GDG héritée : celle du chef si le registre n'en a pas encore. */
      if (!payload.guildTeam.length) {
        const leader = members.find(x => x.username === payload.leader);
        if (leader) payload.guildTeam = normalizeGuildTeam(leader.state.guildTeam).filter(pick => {
          const owner = members.find(x => x.username === pick.owner);
          return owner && !isGameBanned(owner) && owner.state.collection[pick.cardId] > 0 && byId.has(pick.cardId);
        });
      }
      /* Remise à zéro unique des compteurs faussés par l'arène :
         membres, motif, mode, bras droits et équipe GDG intacts. */
      if (!(payload.statsResetVersion >= GUILD_STATS_RESET_VERSION)) resetGuildWarStats(payload);
      const changed = !existing || existing.status !== 'active' ||
        stableStringify(existing.payload || {}) !== stableStringify(payload) ||
        existing.from_user !== payload.leader;
      const record = existing && existing.id ? existing : { id: guildRecordId(name), created_at: new Date().toISOString() };
      record.from_user = payload.leader; record.to_user = name; record.kind = 'guild';
      record.payload = payload; record.status = 'active';
      /* Guilde due protégée (guerre en cours de résolution ailleurs) :
         affichage avec la copie locale, aucune réécriture. */
      records.set(name, changed && !warProtected.has(name) ? await upsert(record) : record);
    }
    /* Honneur de fin de semaine : la guilde première en points de guerre
       de la semaine écoulée gagne 1 honneur, puis les compteurs hebdo
       repartent à zéro. */
    const currentWeek = parisWeekKey();
    const active = [...byGuild.keys()].filter(name => byGuild.get(name).some(x => !isGameBanned(x))).map(name => records.get(name)).filter(Boolean);
    const old = active.filter(r => r.payload.weekKey < currentWeek);
    if (old.length) {
      for (const week of [...new Set(old.map(r => r.payload.weekKey))].sort()) {
        const candidates = old.filter(r => r.payload.weekKey === week && r.payload.weeklyWarPoints > 0 &&
          !r.payload.honorWeeks.includes(week));
        if (candidates.length) {
          candidates.sort((a, b) => (b.payload.weeklyWarPoints - a.payload.weeklyWarPoints) ||
            (b.payload.warPoints - a.payload.warPoints) || (b.payload.victories - a.payload.victories) ||
            a.to_user.localeCompare(b.to_user, 'fr'));
          candidates[0].payload.honors += 1;
          candidates[0].payload.honorWeeks.push(week);
        }
      }
      for (const r of old) {
        r.payload.weeklyWarPoints = 0; r.payload.weekKey = currentWeek;
        if (!warProtected.has(r.to_user)) await upsert(r);
      }
    }
    /* Guerres automatiques toutes les 6 h (00/06/12/18 Paris) :
       résolution paresseuse du créneau le plus récent, au premier
       appel après celui-ci. Appariement par points de guerre proches
       (semaine puis total), guilde impaire ou seule contre un bot.
       Vainqueur +3 points de guerre et +1 victoire totale, perdant
       -3 (semaine et total, négatif possible), égalité +1 chacun.
       Sans équipe GDG complète (3 cartes) :
       pas de guerre. Anti-double : lastWarSlot par guilde + verrou
       insertOfferOnce sur le créneau + sérialisation du processus.
       Le verrou naît « resolving » et ne passe « resolved » qu'après
       écriture des résultats. Une instance qui trouve le verrou pris
       ne consomme JAMAIS le créneau à la place du résolveur (ancien
       bug : elle marquait lastWarSlot sans appliquer la guerre, et
       pouvait écraser les résultats par sa copie d'avant résolution).
       Si le verrou est périmé (résolveur mort, ou ancien verrou
       « resolved » avec des guildes encore dues parce que leurs
       résultats ont été écrasés), ce sync reprend la résolution :
       les payloads écrits sont absolus (ancien total + points), donc
       une reprise ne double pas les points. */
    const due = active.filter(r => (r.payload.lastWarSlot || '') < warSlot.key);
    if (due.length && !claimInFlight) {
      const claim = existingClaim || {
        id: deterministicUuid('guildwar:' + warSlot.key), from_user: 'system',
        to_user: warSlot.key, kind: 'guildwar', status: 'resolving',
        payload: { slot: warSlot.key, at: warSlot.at, claimedAt: Date.now() },
        created_at: new Date().toISOString()
      };
      let claimed = !!existingClaim;
      try {
        if (!existingClaim) claimed = await insertOfferOnce(claim);
      } catch (e) {
        /* Verrou non pris (erreur transitoire) : créneau non consommé,
           le prochain sync réessaiera au lieu de perdre la guerre. */
        console.error('Verrou de guerre de guildes impossible :', e && e.message);
        claimed = false;
      }
      if (claimed && !offers.some(o => o.id === claim.id)) offers.unshift(claim);
      if (claimed) {
        const teamCards = r => normalizeGuildTeam(r.payload.guildTeam)
          .map(pick => byId.get(pick.cardId)).filter(Boolean);
        const eligible = due.filter(r => teamCards(r).length >= 3)
          .sort((a, b) => (b.payload.weeklyWarPoints - a.payload.weeklyWarPoints) ||
            (b.payload.warPoints - a.payload.warPoints) ||
            (b.payload.victories - a.payload.victories) ||
            a.to_user.localeCompare(b.to_user, 'fr'));
        const applyWar = (record, opponentName, opponentMotif, bot, result, points, myCards, oppCards) => {
          record.payload.warPoints += points;
          record.payload.weeklyWarPoints += points;
          if (result === 'win') record.payload.victories += 1;
          record.payload.warHistory = [{
            slot: warSlot.key, at: warSlot.at, opponent: opponentName,
            opponentMotif: opponentMotif || null, bot: !!bot, result, points,
            reason: null,
            myTeam: myCards.map(c => c.name), oppTeam: oppCards.map(c => c.name)
          }, ...normalizeWarHistory(record.payload.warHistory)].slice(0, 20);
        };
        for (let i = 0; i < eligible.length; i += 2) {
          const a = eligible[i], b = eligible[i + 1] || null;
          const aCards = teamCards(a).slice(0, 3);
          if (!b) {
            const botCards = botTeam(aCards);
            const battle = simulateBattle(aCards, botCards, a.to_user, 'Guilde sauvage', { allowDraw: true });
            const result = battle.draw ? 'draw' : battle.win ? 'win' : 'loss';
            applyWar(a, 'Guilde sauvage', null, true, result, result === 'win' ? 3 : result === 'loss' ? -3 : 1, aCards, botCards);
          } else {
            const bCards = teamCards(b).slice(0, 3);
            const battle = simulateBattle(aCards, bCards, a.to_user, b.to_user, { allowDraw: true });
            const aResult = battle.draw ? 'draw' : battle.win ? 'win' : 'loss';
            const bResult = battle.draw ? 'draw' : battle.win ? 'loss' : 'win';
            applyWar(a, b.to_user, guildMotifById(b.payload.motif), false, aResult, aResult === 'win' ? 3 : aResult === 'loss' ? -3 : 1, aCards, bCards);
            applyWar(b, a.to_user, guildMotifById(a.payload.motif), false, bResult, bResult === 'win' ? 3 : bResult === 'loss' ? -3 : 1, bCards, aCards);
          }
        }
        for (const r of due) {
          if (!eligible.includes(r)) {
            r.payload.warHistory = [{
              slot: warSlot.key, at: warSlot.at, opponent: null, opponentMotif: null,
              bot: false, result: 'skipped', points: 0,
              reason: 'Pas d’équipe GDG complète (3 cartes) : guerre manquée. Le chef ou un bras droit doit composer l’équipe.',
              myTeam: teamCards(r).map(c => c.name), oppTeam: []
            }, ...normalizeWarHistory(r.payload.warHistory)].slice(0, 20);
          }
        }
        /* Créneau consommé uniquement par le résolveur, après calcul
           des résultats : jamais par une instance qui a seulement vu
           le verrou pris. */
        for (const r of due) { r.payload.lastWarSlot = warSlot.key; await upsert(r); }
        claim.status = 'resolved';
        claim.payload = { ...(claim.payload || {}), slot: warSlot.key, at: warSlot.at, resolvedAt: Date.now() };
        try { await putOffer(claim); } catch (e) {
          /* Résultats déjà écrits ; un verrou resté « resolving »
             périmera et la reprise ne trouvera plus de guilde due. */
          console.error('Clôture du verrou de guerre impossible :', e && e.message);
        }
      }
    }
    return { offers, records: new Map(active.map(r => [r.to_user, r])) };
  };
  const result = guildSyncChain.then(run, run);
  guildSyncChain = result.catch(() => {});
  return result;
}
async function saveGuildRecord(record) {
  record.payload = { ...record.payload };
  return putOffer(record);
}
function guildSummary(record, members, viewer, offers, bannedNames) {
  members = visiblePlayers(members);
  const hidden = bannedNames || new Set();
  const pl = record.payload || {};
  const motif = guildMotifById(pl.motif), mode = guildJoinModeById(pl.joinMode);
  const leader = members.find(x => x.username === pl.leader) || null;
  const myRole = viewer && members.some(x => x.username === viewer) ? guildRoleOf(record, viewer) : null;
  const pendingMine = viewer && offers ? offers.find(o => o.kind === 'guildjoin' && o.status === 'pending' &&
    o.from_user === viewer && o.to_user === record.to_user) : null;
  return {
    name: record.to_user, motif, motifId: motif.id,
    joinMode: mode.id, joinModeLabel: mode.label, joinModeIcon: mode.icon, joinModeDesc: mode.desc,
    leader: leader ? leader.username : null, leaderName: leader ? (leader.state.displayName || leader.username) : null, leaderGameAdmin: leader ? isGameAdminUsername(leader.username) : false,
    leaderGlyphonyxPlus: leader ? hasGlyphonyxPlus(leader) : false, leaderPlusStyle: leader ? plusStyle(leader) : null,
    avatar: leader ? (leader.state.avatar || 'pikachu') : 'pikachu',
    deputies: (pl.deputies || []).filter(u => !hidden.has(u) && members.some(x => x.username === u)),
    members: members.length, membersOnline: members.filter(isOnline).length,
    warPoints: pl.warPoints || 0, weeklyWarPoints: pl.weeklyWarPoints || 0, weekKey: pl.weekKey,
    victories: pl.victories || 0, honors: pl.honors || 0,
    level: 1 + [10, 30, 75, 150, 300, 600, 1000].filter(t => (pl.warPoints || 0) >= t).length,
    badges: [
      ...((pl.honors || 0) > 0 ? [`🏅 ${pl.honors} honneur${pl.honors > 1 ? 's' : ''}`] : []),
      ...((pl.victories || 0) >= 25 ? ['⚔️ Combattante'] : []),
      ...(members.length >= 5 ? ['👥 Guilde active'] : [])
    ],
    guildTeam: normalizeGuildTeam(pl.guildTeam).filter(pick => !hidden.has(pick.owner) && members.some(x => x.username === pick.owner)),
    warReady: normalizeGuildTeam(pl.guildTeam).filter(pick => !hidden.has(pick.owner) && members.some(x => x.username === pick.owner)).length >= 3,
    lastWarSlot: pl.lastWarSlot || null,
    warHistory: normalizeWarHistory(pl.warHistory),
    mine: !!myRole, myRole, isLeader: myRole === 'leader', isDeputy: myRole === 'deputy',
    canManage: myRole === 'leader' || myRole === 'deputy',
    banned: (myRole === 'leader' || myRole === 'deputy') ? normalizeGuildBanned(pl.banned).filter(x => !hidden.has(x.username)) : [],
    viewerBanned: !myRole && !!guildBanOf(record, viewer),
    myRequestPending: !!pendingMine, myRequestId: pendingMine ? pendingMine.id : null,
    season: members.reduce((a, x) => a + (x.state.season || 0), 0),
    score: members.reduce((a, x) => a + score(x.state), 0),
    cards: members.reduce((a, x) => a + distinct(x.state), 0),
    duelsWon: members.reduce((a, x) => a + (x.state.duelsWon || 0), 0)
  };
}
const guildRoleRank = r => r === 'leader' ? 0 : r === 'deputy' ? 1 : 2;
function guildMemberSummaries(record, members) {
  return visiblePlayers(members).map(x => ({ ...playerSummary(x, record), role: guildRoleOf(record, x.username) }))
    .sort((a, b) => (guildRoleRank(a.role) - guildRoleRank(b.role)) || byOnlineThenName(a, b));
}
function guildRequestView(o, byName, records) {
  const from = byName.get(o.from_user);
  return {
    id: o.id, from_user: o.from_user, to_user: o.to_user, guild: o.to_user,
    status: o.status, created_at: o.created_at,
    from: from ? playerSummary(from, records && from.state.guild ? records.get(from.state.guild) : null) : fallbackSummary(o.from_user)
  };
}
function guildProfile(record, members, viewer, offers, players) {
  const bannedNames = bannedUsernameSet(players || members);
  const summary = guildSummary(record, members, viewer, offers, bannedNames);
  const byName = new Map(visiblePlayers(players || members).map(x => [x.username, x]));
  const requests = summary.canManage && offers
    ? offers.filter(o => o.kind === 'guildjoin' && o.status === 'pending' && o.to_user === record.to_user && !bannedNames.has(o.from_user))
        .map(o => guildRequestView(o, byName, null))
    : [];
  return { ...summary, membersList: guildMemberSummaries(record, members), requests };
}
async function cancelGuildJoinRequests(offers, predicate) {
  for (const o of offers) {
    if (o.kind === 'guildjoin' && o.status === 'pending' && predicate(o)) {
      o.status = 'cancelled'; await putOffer(o);
    }
  }
}
/* Départ d'une guilde : transfert du rôle de chef (bras droit d'abord),
   dissolution si dernier membre, nettoyage équipe/demandes. players doit
   contenir tous les joueurs, avec p à jour. Renvoie un message. */
async function leaveGuildInternal(p, players, offers, records) {
  const name = p.state.guild;
  if (!name) return null;
  const record = records.get(name);
  const others = guildMembersOf(players, name).filter(x => x.username !== p.username);
  p.state.guild = null; p.state.guildLeader = null; p.state.guildRole = null; p.state.guildTeam = [];
  if (record) {
    record.payload.deputies = (record.payload.deputies || []).filter(u => u !== p.username);
    record.payload.guildTeam = normalizeGuildTeam(record.payload.guildTeam).filter(pick => pick.owner !== p.username);
    if (!others.length) {
      record.status = 'dissolved';
      record.payload.deputies = []; record.payload.guildTeam = [];
      await saveGuildRecord(record);
      await cancelGuildJoinRequests(offers, o => o.to_user === name);
      return `Tu as quitté « ${name} », la guilde est dissoute.`;
    }
    if (record.payload.leader === p.username) {
      const visibleOthers = visiblePlayers(others);
      const next = visibleOthers.find(x => record.payload.deputies.includes(x.username)) || visibleOthers[0] || others[0];
      record.payload.leader = next.username;
      record.payload.deputies = record.payload.deputies.filter(u => u !== next.username);
      record.from_user = next.username;
      next.state.guildLeader = next.username; next.state.guildRole = 'leader';
      next.state.guildTeam = record.payload.guildTeam;
      await putPlayer(next);
      await saveGuildRecord(record);
      return isGameBanned(next) ? `Tu as quitté « ${name} ».` : `Tu as quitté « ${name} ». ${next.state.displayName || next.username} devient chef de la guilde.`;
    }
    await saveGuildRecord(record);
  }
  return `Tu as quitté « ${name} ».`;
}
function playerSummary(x, record) {
  if (!x) return null;
  const motif = record ? guildMotifById(record.payload && record.payload.motif) : null;
  return {
    username: x.username, displayName: x.state.displayName || x.username,
    avatar: x.state.avatar || 'pikachu', frameBg: frameBgOf(x.state), title: titleSummary(x.state), online: isOnline(x), lastSeen: x.state.lastSeen || 0,
    guild: x.state.guild || null,
    guildMotif: motif, guildRole: record ? guildRoleOf(record, x.username) : (x.state.guildRole || null),
    cards: distinct(x.state), grade: grade(x.state), passPremium: hasPremiumPass(x.state), gameAdmin: isGameAdminUsername(x.username), glyphonyxPlus: hasGlyphonyxPlus(x), plusStyle: plusStyle(x)
  };
}
/* Fonds du cadre de profil (bannière) : liste fermée, choix du
   joueur dans son profil, visible par les autres. */
const FRAME_BGS = new Set(['theme','noel','noel-scene','nouvelan','saintvalentin','paques','printemps','ete','rentree','halloween','blackfriday']);
const frameBgOf = state => FRAME_BGS.has(state && state.frameBg) ? state.frameBg : 'theme';
const fallbackSummary = u => ({ username: u, displayName: u, avatar: 'pikachu', title: titleSummary({ title: 'debutant' }), online: false, lastSeen: 0, guild: null, guildMotif: null, guildRole: null, cards: 0, grade: GRADES[0][1], passPremium: false, gameAdmin: isGameAdminUsername(u), glyphonyxPlus: isGameAdminUsername(u), plusStyle: isGameAdminUsername(u) ? { chatColor: '#ffcb05', frame: 'crown' } : null });
const byOnlineThenName = (a, b) => (b.online - a.online) || String(a.displayName).localeCompare(String(b.displayName), 'fr');
/* Profil ACTUEL de l'auteur pour les chats : les anciens messages suivent
   immédiatement un changement d'avatar, de pseudo, de titre, de couleur
   ou de cadre Glyphonyx+ (le payload du message n'est qu'un repli). */
function chatProfiles(players, records) {
  return new Map((players || []).map(x => {
    const guild = x.state.guild || null;
    const record = guild && records ? records.get(guild) : null;
    return [x.username, {
      displayName: x.state.displayName || x.username,
      avatar: x.state.avatar || 'pikachu',
      title: titleSummary(x.state),
      guild,
      guildMotif: record ? guildMotifById(record.payload && record.payload.motif) : null,
      guildRole: record ? guildRoleOf(record, x.username) : (x.state.guildRole || null),
      glyphonyxPlus: hasGlyphonyxPlus(x),
      plusStyle: plusStyle(x)
    }];
  }));
}
function guildChatView(offers, guild, bannedNames, profiles) {
  if (!guild) return [];
  const hidden = bannedNames || new Set();
  return offers.filter(o => o.kind === 'guildchat' && o.to_user === guild && !hidden.has(o.from_user))
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    .slice(-50)
    .map(o => {
      const profile = profiles ? profiles.get(o.from_user) : null;
      return {
        id: o.id, from_user: o.from_user, to_user: o.to_user, guild: o.to_user,
        text: (o.payload && o.payload.text) || '', message: (o.payload && o.payload.text) || '',
        displayName: (profile && profile.displayName) || (o.payload && o.payload.displayName) || o.from_user,
        avatar: (profile && profile.avatar) || (o.payload && o.payload.avatar) || 'pikachu',
        title: (profile && profile.title) || (o.payload && o.payload.title) || null,
        gameAdmin: isGameAdminUsername(o.from_user),
        glyphonyxPlus: profile ? profile.glyphonyxPlus
          : !!((o.payload && o.payload.glyphonyxPlus) || isGameAdminUsername(o.from_user)),
        plusStyle: profile ? profile.plusStyle
          : ((o.payload && o.payload.plusStyle) || (isGameAdminUsername(o.from_user) ? { chatColor: '#ffcb05', frame: 'crown' } : null)),
        guildMotif: (profile && profile.guildMotif) || (o.payload && o.payload.guildMotif) || null,
        guildRole: profile ? profile.guildRole : ((o.payload && o.payload.guildRole) || null),
        clientId: (o.payload && o.payload.clientId) || null,
        created_at: o.created_at
      };
    });
}
/* Chat global du jeu : messages dans offers (kind='globalchat',
   to_user='global', id uuid), comme le chat de guilde. Les bannis du
   jeu sont invisibles, les messages supprimés par l'ADM aussi. */
const GLOBAL_CHAT_MAX = 30; // seuls les 30 derniers messages sont visibles
const GLOBAL_CHAT_RULES = [
  'Langage respectueux avec tous les joueurs',
  'Pas d’insultes ni de harcèlement',
  'Pas de spam ni de messages répétés',
  'Pas de pub ni de liens',
  'Pas d’infos personnelles (nom, adresse, école, téléphone…)'
];
function globalChatView(offers, bannedNames, profiles) {
  const hidden = bannedNames || new Set();
  return (offers || []).filter(o => o.kind === 'globalchat' && o.status !== 'deleted' &&
      !(o.payload && o.payload.deleted) && !hidden.has(o.from_user))
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    .slice(-GLOBAL_CHAT_MAX)
    .map(o => {
      const profile = profiles ? profiles.get(o.from_user) : null;
      const guild = profile ? profile.guild : ((o.payload && o.payload.guild) || null);
      return {
        id: o.id, from_user: o.from_user,
        text: (o.payload && o.payload.text) || '', message: (o.payload && o.payload.text) || '',
        displayName: (profile && profile.displayName) || (o.payload && o.payload.displayName) || o.from_user,
        avatar: (profile && profile.avatar) || (o.payload && o.payload.avatar) || 'pikachu',
        title: (profile && profile.title) || (o.payload && o.payload.title) || null,
        gameAdmin: isGameAdminUsername(o.from_user),
        glyphonyxPlus: profile ? profile.glyphonyxPlus
          : !!((o.payload && o.payload.glyphonyxPlus) || isGameAdminUsername(o.from_user)),
        plusStyle: profile ? profile.plusStyle
          : ((o.payload && o.payload.plusStyle) || (isGameAdminUsername(o.from_user) ? { chatColor: '#ffcb05', frame: 'crown' } : null)),
        guild,
        guildMotif: (profile && profile.guildMotif)
          || (guild && o.payload && guild === o.payload.guild ? o.payload.guildMotif : null)
          || null,
        clientId: (o.payload && o.payload.clientId) || null,
        created_at: o.created_at
      };
    });
}
async function globalChatPayload(p) {
  const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
  if (!players.some(x => x.username === p.username)) players.push(p);
  const offers = await getOffers();
  const records = new Map();
  for (const o of offers) if (o.kind === 'guild' && o.to_user && !records.has(o.to_user)) records.set(o.to_user, o);
  return {
    globalChat: globalChatView(offers, bannedUsernameSet(players), chatProfiles(players, records)),
    rules: GLOBAL_CHAT_RULES,
    rulesAccepted: true, // accès direct : règles acceptées à l’inscription, comptes existants sans re-acceptation
    online: visiblePlayers(players).filter(isOnline).length,
    serverTime: Date.now()
  };
}
async function buildSocial(p) {
  const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
  if (!players.some(x => x.username === p.username)) players.push(p);
  const { offers, records } = await syncGuilds(players);
  const bannedNames = bannedUsernameSet(players);
  const visible = visiblePlayers(players);
  const byName = new Map(visible.map(x => [x.username, x]));
  const summaryOf = u => {
    const x = byName.get(u);
    return x ? playerSummary(x, x.state.guild ? records.get(x.state.guild) : null) : fallbackSummary(u);
  };
  /* Amis et demandes d'amis : un banni du jeu n'apparaît ni dans la
     liste d'amis, ni dans les demandes reçues/envoyées. */
  const friends = (p.state.friends || []).filter(u => byName.has(u)).map(summaryOf).sort(byOnlineThenName);
  const pendingFriend = offers.filter(o => o.kind === 'friend' && o.status === 'pending' &&
    !bannedNames.has(o.from_user) && !bannedNames.has(o.to_user));
  const requestsIn = pendingFriend.filter(o => o.to_user === p.username)
    .map(o => ({ id: o.id, from_user: o.from_user, from: summaryOf(o.from_user), created_at: o.created_at, status: o.status }));
  const requestsOut = pendingFriend.filter(o => o.from_user === p.username)
    .map(o => ({ id: o.id, to_user: o.to_user, to: summaryOf(o.to_user), created_at: o.created_at, status: o.status }));
  const playersList = visible.filter(x => x.username !== p.username)
    .map(x => ({ ...summaryOf(x.username), isFriend: (p.state.friends || []).includes(x.username) }))
    .sort((a, b) => (b.online - a.online) || (b.cards - a.cards) || byOnlineThenName(a, b));
  const guild = p.state.guild || null;
  const record = guild ? records.get(guild) : null;
  const members = guild ? guildMembersOf(visible, guild) : [];
  const guildMembers = record ? guildMemberSummaries(record, members) : [];
  const myGuild = record ? guildProfile(record, members, p.username, offers, players) : null;
  if (myGuild) {
    p.state.guildRole = myGuild.myRole;
    p.state.guildLeader = myGuild.leader;
    p.state.guildTeam = myGuild.guildTeam;
  }
  const guildRequestsIn = myGuild && myGuild.canManage ? myGuild.requests : [];
  const guildRequestsOut = offers.filter(o => o.kind === 'guildjoin' && o.status === 'pending' && o.from_user === p.username)
    .map(o => guildRequestView(o, byName, records));
  return {
    friends, requestsIn, requestsOut, players: playersList,
    guildChat: guildChatView(offers, guild, bannedNames, chatProfiles(players, records)), globalChat: globalChatView(offers, bannedNames, chatProfiles(players, records)), globalChatRulesAccepted: true, guildMembers,
    guild: myGuild, myGuild, guildRequestsIn, guildRequestsOut,
    guildMotifs: GUILD_MOTIFS, guildJoinModes: GUILD_JOIN_MODES,
    guildWar: guildWarSchedule()
  };
}
function enrichOffer(o, byName, records) {
  const give = o.payload && o.payload.give ? publicCard(byId.get(o.payload.give)) : null;
  const want = o.payload && o.payload.want ? publicCard(byId.get(o.payload.want)) : null;
  const sum = u => {
    const x = byName.get(u);
    return x ? playerSummary(x, records && x.state.guild ? records.get(x.state.guild) : null) : fallbackSummary(u);
  };
  return { ...o, from: sum(o.from_user), to: sum(o.to_user), giveCard: give, wantCard: want, cards: { give, want } };
}

const pvpPointsOf = st => (st.duelsWon || 0) * 3 - (st.duelsLost || 0);
async function meta(p) {
  const s = p.state;
  const players = (await getPlayers().catch(() => [p])).map(x => x.username === p.username ? p : x);
  if (!players.some(x => x.username === p.username)) players.push(p);
  const { offers, records } = await syncGuilds(players);
  await ensurePlusWeeklyGift(p, offers); /* cadeau hebdo Glyphonyx+ dans la boîte */
  await ensurePlusPass(p, offers); /* Pass premium + 1 000 points Glyphonyx+, 1 fois/saison */
  const bannedNames = bannedUsernameSet(players);
  const visible = visiblePlayers(players);
  const summaryOf = x => playerSummary(x, x.state.guild ? records.get(x.state.guild) : null);
  const allRanked = visible.map(x => ({
    ...summaryOf(x), score: score(x.state), season: x.state.season || 0,
    duelsWon: x.state.duelsWon || 0, duelsLost: x.state.duelsLost || 0, pvpPoints: pvpPointsOf(x.state)
  }));
  const leaderboard = allRanked.slice().sort((a, b) => b.score - a.score).slice(0, 100);
  const pvpBoardAll = allRanked.slice().sort((a, b) => (b.pvpPoints - a.pvpPoints) || (b.duelsWon - a.duelsWon) ||
    (((b.duelsWon + b.duelsLost) ? b.duelsWon / (b.duelsWon + b.duelsLost) : 0) - ((a.duelsWon + a.duelsLost) ? a.duelsWon / (a.duelsWon + a.duelsLost) : 0)) ||
    String(a.displayName || a.username).localeCompare(String(b.displayName || b.username), 'fr'));
  const pvpLeaderboard = pvpBoardAll.slice(0, 100);
  const pvpRank = pvpBoardAll.findIndex(x => x.username === p.username) + 1 || null;
  const seasonBoard = leaderboard.slice().sort((a, b) => b.season - a.season);
  /* Classement des guildes : points de guerre de la semaine d'abord
     (l'honneur du dimanche va à la première), puis total de guerre,
     victoires totales et membres. Plus les points des joueurs. */
  const guildBoard = [...records.values()]
    .filter(record => guildMembersOf(visible, record.to_user).length > 0)
    .map(record => {
      const members = guildMembersOf(visible, record.to_user);
      return guildSummary(record, members, p.username, offers, bannedNames);
    }).sort((a, b) => (b.weeklyWarPoints - a.weeklyWarPoints) || (b.warPoints - a.warPoints) ||
    (b.victories - a.victories) || (b.members - a.members) || a.name.localeCompare(b.name, 'fr'));
  guildBoard.forEach((g, i) => { g.rank = i + 1; });
  const myRecord = s.guild ? records.get(s.guild) : null;
  const myGuild = myRecord ? guildProfile(myRecord, guildMembersOf(visible, s.guild), p.username, offers, players) : null;
  if (myGuild) {
    const ranked = guildBoard.find(g => g.name === s.guild);
    if (ranked) myGuild.rank = ranked.rank;
    s.guildRole = myGuild.myRole;
    s.guildLeader = myGuild.leader;
    s.guildTeam = myGuild.guildTeam;
  } else if (s.guild) {
    /* Guilde sans registre (ne devrait pas arriver après sync) : on garde l'état. */
  } else { s.guildRole = null; s.guildLeader = null; }
  const topPulls = visible.filter(x => x.state.bestPull)
    .map(x => ({ ...summaryOf(x), card: x.state.bestPull.card, score: x.state.bestPull.score, at: x.state.bestPull.at }))
    .sort((a, b) => b.score - a.score).slice(0, 10);
  const ends = new Date(); ends.setMonth(ends.getMonth() + 1, 1); ends.setHours(0, 0, 0, 0);
  const result = {
    grade: grade(s), gameAdmin: isGameAdminUsername(p.username), glyphonyxPlus: glyphonyxPlusView(p), quests: questView(s), achievements: achievementView(s),
    season: { key: s.seasonKey, points: s.season || 0, rank: seasonBoard.findIndex(x => x.username === p.username) + 1 || null, endsAt: ends.getTime() },
    events: eventsList(s, p.username, gameSettingsFromOffers(offers)),
    dailyAvailableAt: (s.lastDaily || 0) + 20 * 3600e3, drawAvailableAt: (s.lastDraw || 0) + 12 * 3600e3,
    typeOfDay: typeOfDay(), weekend: isWeekend(),
    discountPct: Math.round(100 * (1 - (isWeekend() ? 0.8 : 1) *
      (hasGlyphonyxPlus(p) ? PLUS_SHOP_MULT : 1) *
      (1 - Math.min(90, Math.max(0, s.discount || 0)) / 100))),
    priceNormal: priceFor(s, false, null, hasGlyphonyxPlus(p)), priceTyped: priceFor(s, true, null, hasGlyphonyxPlus(p)),
    specialPrices: Object.fromEntries(Object.keys(SPECIAL_PACK_PRICES).map(id => [id, priceFor(s, false, id, hasGlyphonyxPlus(p))])),
    specialPricesTyped: Object.fromEntries(Object.keys(SPECIAL_PACK_PRICES).map(id => [id, priceFor(s, true, id, hasGlyphonyxPlus(p))])),
    counts: { distinct: distinct(s), total: totalCards(s), packs: Object.values(s.packs).reduce((a, n) => a + n, 0) },
    albumRewards: s.albumRewards, topPulls, leaderboard, pvpLeaderboard, pvpRank,
    guilds: guildBoard, guildLeaderboard: guildBoard, myGuild,
    guildMotifs: GUILD_MOTIFS, guildJoinModes: GUILD_JOIN_MODES,
    guildWar: guildWarSchedule(),
    guildWeekKey: parisWeekKey(),
    avatars: AVATARS, titles: titleView(s), title: titleSummary(s), pass: passView(s), holidayGift: holidayGiftView(s),
    newYearGift: newYearGiftView(s, p.username, gameSettingsFromOffers(offers)),
    calendar: calendarView(p.username, gameSettingsFromOffers(offers)),
    mailbox: mailboxView(offers, p.username, new Map(players.map(x => [x.username, x]))),
    theme: themeFromOffers(offers),
    version: APP_VERSION, serverTime: Date.now(),
    team: s.team || [], guildTeam: (s.guildTeam || []).filter(pick => !bannedNames.has(pick.owner))
  };
  Object.defineProperty(result, '_bannedNames', { value: bannedNames, enumerable: false });
  return result;
}
async function publicState(p, extra = {}) {
  const m = await meta(p);
  const hidden = m._bannedNames || new Set();
  /* Copie expurgée de l'état renvoyé : aucun pseudo de banni du jeu
     (amis, équipe GDG, chef de guilde, notifications de guilde).
     L'état sauvegardé, lui, n'est pas modifié : au débannissement,
     le joueur réapparaît partout, amis compris. */
  const state = { ...p.state,
    friends: (p.state.friends || []).filter(u => !hidden.has(u)),
    guildTeam: (p.state.guildTeam || []).filter(pick => !hidden.has(pick.owner)),
    guildLeader: hidden.has(p.state.guildLeader) ? null : p.state.guildLeader,
    guildNotices: (p.state.guildNotices || []).filter(n => !hidden.has(n.by))
  };
  return { username: p.username, state, score: score(p.state), meta: m, ...extra };
}

/* ---------- Progression : quêtes, succès, album ---------- */
function grantPacks(s, n) { if (!n) return; const set = pick(NORMAL_SETS).id; s.packs[set] = (s.packs[set] || 0) + n; }
function progress(p, metric, amount, events) {
  const s = p.state; if (!amount) return;
  passProgress(p, metric, amount, events);
  s.quests.progress[metric] = (s.quests.progress[metric] || 0) + amount;
  const w = weeklyQuest();
  if (w.metric === metric) s.quests.weeklyProgress = (s.quests.weeklyProgress || 0) + amount;
  for (const q of dailyQuests()) {
    if (!s.quests.claimed.includes(q.id) && (s.quests.progress[q.metric] || 0) >= q.target) {
      s.quests.claimed.push(q.id); s.questsDone++; s.coins += q.coins; grantPacks(s, q.packs); s.season += 20; grantXp(p, 50, events);
      events.push(`✅ Quête terminée : ${q.label} (+${q.coins} pièces${q.packs ? `, +${q.packs} booster` : ''})`);
    }
  }
  if (!s.quests.claimed.includes(w.id) && (s.quests.weeklyProgress || 0) >= w.target) {
    s.quests.claimed.push(w.id); s.questsDone++; s.coins += w.coins; grantPacks(s, w.packs); s.season += 60; grantXp(p, 150, events);
    events.push(`🏆 Quête hebdo terminée : ${w.label} (+${w.coins} pièces, +${w.packs} boosters)`);
  }
}
function checkAchievements(p, events) {
  const s = p.state;
  for (const [id, label, , fn, target, coins] of ACHIEVEMENTS) {
    if (!s.achievements.includes(id) && (fn(s) || 0) >= target) {
      s.achievements.push(id); s.coins += coins; s.season += 50;
      events.push(`🏅 Succès débloqué : ${label} (+${coins} pièces)`);
    }
  }
}
const ALBUM_TIERS = [[25, 200, 0], [50, 400, 1], [75, 800, 2], [100, 2500, 5]];
function checkAlbum(p, setId, events) {
  const s = p.state; const cards = bySet.get(setId) || []; if (!cards.length) return;
  const owned = cards.filter(c => s.collection[c.id] > 0).length;
  const pct = Math.floor(owned / cards.length * 100);
  const done = s.albumRewards[setId] || (s.albumRewards[setId] = []);
  for (const [tier, coins, packs] of ALBUM_TIERS) {
    if (pct >= tier && !done.includes(tier)) {
      done.push(tier); s.coins += coins; grantPacks(s, packs);
      const setName = SETS.find(x => x.id === setId)?.name || setId;
      events.push(`📖 Album ${setName} : palier ${tier} % atteint (+${coins} pièces${packs ? `, +${packs} booster(s)` : ''})`);
    }
  }
}
/* Annonce Discord des plus beaux tirages (salon best-pull) via webhook.
   L'URL du webhook se met dans la variable d'environnement Vercel
   DISCORD_BEST_PULL_WEBHOOK, jamais dans le code. Sans elle, rien ne part.
   Seuil : rang 6+ (Spéciale/Chromatique, Hyper/Or) ou raretés RGB /
   Futuristic, hors coffres étincelants où tout est Shiny (anti-spam).
   Une seule annonce par ouverture : la meilleure carte. */
const DISCORD_BEST_PULL_WEBHOOK = process.env.DISCORD_BEST_PULL_WEBHOOK || '';
function isBestPull(c) {
  if (['sma', 'swsh4.5sv'].includes(c.setId)) return false;
  const rar = String(c.rarity || '').toLowerCase();
  return rank(c.rarity) >= 6 || rar.includes('rgb') || rar.includes('futuristic');
}
function announceBestPull(p, c) {
  if (!DISCORD_BEST_PULL_WEBHOOK || !c) return;
  let img = c.image || '';
  if (img.includes('assets.tcgdex.net') && !/\.(webp|png|jpe?g)$/i.test(img)) img += '/high.webp';
  const setName = c.setName || SETS.find(x => x.id === c.setId)?.name || c.setId;
  const body = {
    username: 'Glyphonyx',
    embeds: [{
      title: `🌟 ${c.name} — ${c.rarity || ''}`,
      description: `**${p.username}** vient de tirer cette carte sur Glyphonyx !\nExtension : **${setName}**`,
      color: 0xffcb05,
      image: img ? { url: img } : undefined,
      footer: { text: 'Glyphonyx — plus beaux tirages' },
      timestamp: new Date().toISOString()
    }]
  };
  fetch(DISCORD_BEST_PULL_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
}
function addCards(p, cards, events) {
  const s = p.state; let newCount = 0, holo = 0, ex = 0, typeCount = 0, bestCandidate = null;
  const out = cards.map(c => {
    const isNew = !(s.collection[c.id] > 0);
    s.collection[c.id] = (s.collection[c.id] || 0) + 1;
    const r = rank(c.rarity);
    s.season += SEASON_PTS[r];
    if (isNew) newCount++;
    if (r >= 3) holo++;
    if (r >= 4) ex++;
    if ((c.types || []).includes(typeOfDay())) typeCount++;
    if (r > s.stats.bestRank) s.stats.bestRank = r;
    if (s.wishlist.includes(c.id)) { s.wishlist = s.wishlist.filter(id => id !== c.id); s.stats.wishesGranted++; events.push(`💫 Souhait exaucé : ${c.name} !`); }
    if (r >= 3) {
      const pullScore = Math.round(SEASON_PTS[r] * (r >= 6 ? 1.25 : 1));
      s.pulls.unshift({ card: publicCard(c), score: pullScore, at: Date.now() });
      s.pulls = s.pulls.slice(0, 20);
      if (!s.bestPull || pullScore > s.bestPull.score) s.bestPull = { card: publicCard(c), score: pullScore, at: Date.now() };
    }
    if (isBestPull(c) && (!bestCandidate || rank(c.rarity) > rank(bestCandidate.rarity))) bestCandidate = c;
    return { ...publicCard(c), isNew };
  });
  if (bestCandidate) announceBestPull(p, bestCandidate);
  progress(p, 'new', newCount, events);
  progress(p, 'holo', holo, events);
  progress(p, 'ex', ex, events);
  progress(p, 'type', typeCount, events);
  [...new Set(cards.map(c => c.setId))].forEach(setId => checkAlbum(p, setId, events));
  return out;
}
function publicCard(c) {
  if (!c) return null;
  const r = rank(c.rarity);
  return { id: c.id, name: c.name, rarity: c.rarity || 'Commune', image: c.image || null, hp: c.hp || null, types: c.types || [], setId: c.setId, setName: c.setName || SETS.find(x => x.id === c.setId)?.name || c.setId, localId: c.localId, rank: r, sellValue: SELL[r] };
}

/* ---------- Tirages boosters (10 cartes, pity 25) ---------- */
async function ensureSet(id) {
  if (bySet.has(id) && bySet.get(id).length) return bySet.get(id);
  const r = await fetch(`https://api.tcgdex.net/v2/fr/sets/${encodeURIComponent(id)}`);
  if (!r.ok) throw new Error('Extension introuvable');
  const d = await r.json();
  /* Certaines extensions n'ont pas d'images FR chez TCGdex (ex. sm115
     Destinées Occultes, dp1-dp7, col1) : repli sur les images EN,
     et chemins d'assets spéciaux pour sm3.5/sm7.5 (sm35/sm75). */
  let enImages = {};
  if ((d.cards || []).some(c => !c.image)) {
    try {
      const er = await fetch(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(id)}`);
      if (er.ok) { const ed = await er.json(); (ed.cards || []).forEach(c => { if (c.image) enImages[c.id] = c.image; }); }
    } catch {}
  }
  const specialAsset = { 'sm3.5': 'https://assets.tcgdex.net/en/sm/sm35/', 'sm7.5': 'https://assets.tcgdex.net/en/sm/sm75/' }[id];
  const cards = (d.cards || []).map(c => normalizeLegendaryPull({ id: c.id, name: c.name, rarity: c.rarity || 'Commune', image: c.image || enImages[c.id] || (specialAsset ? specialAsset + c.localId : null), hp: c.hp, types: c.types || [], setId: id, setName: d.name, localId: c.localId }));
  bySet.set(id, cards); cards.forEach(c => byId.set(c.id, c));
  return cards;
}
function weightedPick(cards, shinyMult, rankWeights = [0, 0, 58, 24, 9, 3.5, 1.2, 0.8, 0]) {
  /* shinyMult : multiplicateur du poids Chromatique/shiny (rang 6).
     Week-end/événement ×2, Glyphonyx+ ×1,2 (+20 %), cumulables. */
  const mult = shinyMult === true ? 2 : (Number(shinyMult) > 0 ? Number(shinyMult) : 1);
  const weights = cards.map(c => {
    if (isLegendaryPull(c)) return 0; /* jamais via un emplacement pondéré */
    const r = rank(c.rarity);
    let w = rankWeights[r] || 0;
    if (r === 6) w *= mult;
    return w;
  });
  let x = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cards.length; i++) { x -= weights[i]; if (x <= 0) return cards[i]; }
  return cards[cards.length - 1];
}
async function drawPack(p, setId, type) {
  const s = p.state;
  const cards = await ensureSet(setId);
  if (!cards.length) throw new Error('Extension vide');
  /* Les légendaires secrètes ne sortent d'aucun emplacement normal,
     y compris les replis quand un rang est absent de l'extension
     (ex. pas de Peu commune dans le 30ᵉ Anniversaire). */
  const ordinaryCards = cards.filter(c => !isLegendaryPull(c));
  const pool = r => ordinaryCards.filter(c => rank(c.rarity) === r);
  const out = [];
  const add = (arr, n) => { for (let i = 0; i < n && arr.length; i++) out.push(pick(arr)); };
  add(pool(0).length ? pool(0) : ordinaryCards, 5);
  add(pool(1).length ? pool(1) : ordinaryCards, 3);
  add(pool(2).length ? pool(2) : ordinaryCards, 1);
  // Emplacement rare pondéré, avec garantie (pity) au bout de 25 boosters sans rang ≥ 4.
  const shinyBoost = ((isWeekend() || (s.event && s.event.kind === 'shiny')) ? 2 : 1) *
    (hasGlyphonyxPlus(p) ? PLUS_SHINY_MULT : 1); /* Glyphonyx+ : +20 % shiny */
  let rarePool = ordinaryCards.filter(c => rank(c.rarity) >= 2);
  if ((s.pity || 0) >= PITY_AT - 1) {
    const guaranteed = ordinaryCards.filter(c => rank(c.rarity) >= 4);
    if (guaranteed.length) rarePool = guaranteed;
  }
  let chosen = rarePool.length ? weightedPick(rarePool, shinyBoost) : pick(ordinaryCards);
  out.push(chosen);
  if (type) {
    const t = ordinaryCards.filter(c => (c.types || []).includes(type));
    /* Tirage typé pondéré par rareté : un tirage uniforme parmi les cartes
       du type donnait trop souvent les cartes les plus chères des types
       rares dans l'extension, et rendait le booster typé rentable en
       revente sur une trentaine d'extensions. */
    if (t.length && Math.random() < 0.6) out[9] = weightedPick(t, shinyBoost, [45, 25, 18, 7, 3, 1.2, 0.5, 0.3, 0]);
  }
  /* Tirage légendaire séparé, après tout le reste : 0,1 % par carte
     légendaire de l'extension et par booster, ni boosté par le
     week-end chromatique ni par la pity. Si ça tombe, la légendaire
     prend le dernier emplacement (le booster reste à 10 cartes) et
     la pity repart à zéro comme pour une ex ou mieux. */
  const legendary = cards.filter(isLegendaryPull);
  if (legendary.length && out.length && Math.random() < LEGENDARY_PULL_CHANCE * legendary.length) {
    out[out.length - 1] = pick(legendary);
  }
  const best = Math.max(...out.map(c => rank(c.rarity)));
  s.pity = best >= 4 ? 0 : (s.pity || 0) + 1;
  return out.slice(0, 10);
}
async function openPacks(p, packKey, qty, events) {
  const s = p.state;
  if ((s.packs[packKey] || 0) < qty) throw Object.assign(new Error('Pas assez de boosters dans ton sac'), { status: 400 });
  const [setId, type] = String(packKey).split('|');
  let got = [];
  const packSizes = [];
  for (let i = 0; i < qty; i++) {
    const pack = await drawPack(p, setId, type);
    packSizes.push(pack.length);
    got.push(...pack);
  }
  s.packs[packKey] -= qty; if (!s.packs[packKey]) delete s.packs[packKey];
  s.opened += qty;
  const cards = addCards(p, got, events);
  /* Origine de chaque carte, pour que le client puisse regrouper et
     étiqueter la révélation et le bilan booster par booster. */
  const packSetName = SETS.find(x => x.id === setId)?.name || cards[0]?.setName || setId;
  let offset = 0;
  packSizes.forEach((size, packIndex) => {
    for (let packCardIndex = 0; packCardIndex < size; packCardIndex++) {
      Object.assign(cards[offset + packCardIndex], {
        packIndex,
        packCount: qty,
        packCardIndex,
        packCardCount: size,
        packKey,
        packSetId: setId,
        packSetName,
        packType: type || null,
      });
    }
    offset += size;
  });
  grantXp(p, qty * 10 + got.reduce((a, c) => a + Math.max(0, rank(c.rarity) - 3) * 5, 0), events);
  progress(p, 'open', qty, events);
  checkAchievements(p, events);
  return cards;
}

/* ---------- PvP (simulation serveur manche par manche) ---------- */
const cardPower = c => (c.hp || 50) + rank(c.rarity) * 20;
function strongestCards(state, exclude = new Set()) {
  return Object.keys(state.collection || {})
    .filter(id => state.collection[id] > 0 && !exclude.has(id) && byId.has(id))
    .map(id => byId.get(id))
    .sort((a, b) => cardPower(b) - cardPower(a));
}
function battleTeam(state) {
  const seen = new Set(), team = [];
  for (const id of state.team || []) {
    if (team.length >= 3) break;
    if (!seen.has(id) && state.collection[id] > 0 && byId.has(id)) { seen.add(id); team.push(byId.get(id)); }
  }
  if (team.length < 3) for (const c of strongestCards(state, seen)) { if (team.length >= 3) break; team.push(c); }
  return team;
}
/* ---------- Sélecteur d'équipe global (PvP + guerre de guildes) ----------
   state.team : ids de mes cartes (PvP, compat). state.guildTeam :
   [{cardId, owner}] où owner est le username du propriétaire (GDG). */
function normalizeGuildTeam(v) {
  if (!Array.isArray(v)) return [];
  const seen = new Set(), out = [];
  for (const pick of v) {
    if (!pick || typeof pick !== 'object') continue;
    const cardId = typeof pick.cardId === 'string' ? pick.cardId : '';
    const owner = typeof pick.owner === 'string' ? pick.owner : '';
    if (!cardId || !owner) continue;
    const key = owner + '\0' + cardId;
    if (seen.has(key)) continue;
    seen.add(key); out.push({ cardId, owner });
    if (out.length >= 3) break;
  }
  return out;
}
/* Candidats du sélecteur : une entrée par (owner, cardId) distinct,
   même carte gardée chez plusieurs propriétaires, meilleurs d'abord. */
function teamCandidates(p, owners) {
  const seen = new Set(), out = [];
  for (const owner of owners) {
    for (const [cardId, n] of Object.entries(owner.state.collection || {})) {
      if (!(n > 0)) continue;
      const key = owner.username + '\0' + cardId;
      if (seen.has(key)) continue;
      seen.add(key);
      const c = byId.get(cardId);
      if (!c) continue;
      out.push({
        card: publicCard(c), owner: owner.username,
        ownerName: owner.state.displayName || owner.username,
        avatar: owner.state.avatar || 'pikachu', glyphonyxPlus: hasGlyphonyxPlus(owner), plusStyle: plusStyle(owner),
        mine: owner.username === p.username, power: cardPower(c)
      });
    }
  }
  out.sort((a, b) => (b.power - a.power) || (b.card.rank - a.card.rank) ||
    ((b.card.hp || 0) - (a.card.hp || 0)) ||
    a.card.name.localeCompare(b.card.name, 'fr') ||
    a.ownerName.localeCompare(b.ownerName, 'fr'));
  return out.slice(0, 900);
}
/* Équipe actuelle du mode, revalidée (propriétaire toujours membre de
   la guilde et carte toujours possédée), sans modifier l'état. */
function validatedSelected(p, mode, members) {
  if (mode === 'pvp')
    return [...new Set(p.state.team || [])]
      .filter(id => p.state.collection[id] > 0 && byId.has(id))
      .slice(0, 3).map(cardId => ({ cardId, owner: p.username }));
  const byName = new Map((members || []).map(x => [x.username, x]));
  const out = [];
  for (const pick of normalizeGuildTeam(p.state.guildTeam)) {
    const owner = byName.get(pick.owner);
    if (!owner || !(owner.state.collection[pick.cardId] > 0) || !byId.has(pick.cardId)) continue;
    out.push(pick);
    if (out.length >= 3) break;
  }
  return out;
}
const WEAK = {
  'Feu': ['Plante', 'Métal'], 'Eau': ['Feu'], 'Plante': ['Eau'], 'Électrique': ['Eau'],
  'Psy': ['Combat'], 'Combat': ['Incolore', 'Obscurité', 'Métal'], 'Obscurité': ['Psy'],
  'Métal': ['Fée'], 'Dragon': ['Dragon'], 'Fée': ['Dragon', 'Combat', 'Obscurité'], 'Incolore': []
};
function botTeam(myTeam) {
  const target = myTeam.reduce((a, c) => a + cardPower(c), 0) / Math.max(1, myTeam.length);
  const pool = CARDS.filter(c => c.hp && c.image && (c.types || []).length);
  let near = pool.filter(c => cardPower(c) >= target * 0.65 && cardPower(c) <= target * 1.35);
  if (near.length < 30) near = pool.slice().sort((a, b) => Math.abs(cardPower(a) - target) - Math.abs(cardPower(b) - target)).slice(0, 200);
  const team = [], used = new Set();
  while (team.length < 3 && near.length) {
    const c = pick(near);
    if (!used.has(c.id)) { used.add(c.id); team.push(c); }
  }
  return team;
}
function simulateBattle(myCards, oppCards, myName, oppName, opts = {}) {
  const mk = cards => cards.map(c => ({ card: c, maxHp: c.hp || 60, hp: c.hp || 60 }));
  const mine = mk(myCards), opp = mk(oppCards), log = [];
  let i = 0, j = 0, round = 1;
  const dmg = (att, def) => {
    let d = 18 + rank(att.card.rarity) * 7 + (att.card.hp || 60) / 12 + Math.random() * 12;
    const weak = (att.card.types || []).some(t => (WEAK[t] || []).some(w => (def.card.types || []).includes(w)));
    if (weak) d *= 1.35;
    return { amount: Math.max(5, Math.round(d)), weak };
  };
  while (i < mine.length && j < opp.length) {
    const a = mine[i], b = opp[j];
    log.push(`⚔️ Manche ${round} : ${a.card.name} (${a.hp} PV, ${myName}) contre ${b.card.name} (${b.hp} PV, ${oppName})`);
    let myTurn = Math.random() < 0.5, guard = 0;
    while (a.hp > 0 && b.hp > 0 && guard++ < 60) {
      const att = myTurn ? a : b, def = myTurn ? b : a;
      const { amount, weak } = dmg(att, def);
      def.hp = Math.max(0, def.hp - amount);
      log.push(`💥 ${att.card.name} attaque ${def.card.name} : −${amount} PV${weak ? ' (faiblesse de type !)' : ''} — il reste ${def.hp} PV à ${def.card.name}.`);
      myTurn = !myTurn;
    }
    if (a.hp <= 0 && b.hp <= 0) { log.push('🤝 Double K.O. !'); i++; j++; }
    else if (b.hp <= 0) { log.push(`🏆 ${a.card.name} remporte la manche ${round} !`); j++; }
    else { log.push(`🏆 ${b.card.name} remporte la manche ${round} !`); i++; }
    round++;
  }
  const mineHp = mine.reduce((x, f) => x + f.hp, 0), oppHp = opp.reduce((x, f) => x + f.hp, 0);
  const draw = !!opts.allowDraw && ((i >= mine.length && j >= opp.length) || mineHp === oppHp);
  const win = draw ? false : j >= opp.length && i < mine.length ? true : i >= mine.length && j < opp.length ? false : mineHp >= oppHp;
  log.push(draw ? '🤝 Égalité !' : win ? `🎉 Victoire de ${myName} !` : `😖 Victoire de ${oppName}.`);
  return { win, draw, log, mineHp, oppHp };
}

/* ---------- HTTP ---------- */
function send(res, code, obj, cache) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache || 'no-store' }); res.end(JSON.stringify(obj)); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (s.length > 1e6) throw new Error('Requête trop grande'); } return s ? JSON.parse(s) : {}; }
async function auth(req) { const t = (req.headers.authorization || '').replace('Bearer ', ''); const u = readToken(t); return u ? getPlayer(u) : null; }
const clampQty = (v, max) => Math.max(1, Math.min(max, Math.floor(+v) || 1));

async function handleDiscordCallback(req, res, url) {
  try {
    if (!discordAuthConfigured()) throw authError('La connexion Discord n\'est pas encore configurée.', 503);
    if (url.searchParams.get('error')) throw authError('Connexion Discord annulée.');
    const code = url.searchParams.get('code');
    const state = readDiscordState(url.searchParams.get('state'));
    if (!code || !state || !['register', 'login', 'link'].includes(state.purpose))
      throw authError('Lien Discord expiré : recommence la connexion.');
    const tokenData = await discordApi('/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: discordRedirectUri(req)
      }).toString()
    });
    if (!tokenData || !tokenData.access_token) throw authError('Discord a refusé la connexion, réessaie.', 502);
    const discordUser = await discordApi('/users/@me', {
      headers: { Authorization: 'Bearer ' + tokenData.access_token }
    });
    if (!discordUser || !/^\d{5,30}$/.test(String(discordUser.id || '')))
      throw authError('Compte Discord introuvable, réessaie.', 502);
    const players = await getPlayers();
    const linked = playerByDiscordId(players, discordUser.id);
    const discordEmail = discordUser.verified === true && isValidEmail(discordUser.email)
      ? normalizeEmail(discordUser.email) : null;

    if (state.purpose === 'link') {
      const player = players.find(x => x.username === state.linkUsername);
      if (!player) throw authError('Compte Glyphonyx introuvable : reconnecte-toi puis réessaie.');
      if (linked && linked.username !== player.username)
        throw authError('Ce compte Discord est déjà lié à un autre compte Glyphonyx.', 409);
      const authState = normalizeAuthState(player.state);
      authState.discordId = String(discordUser.id);
      authState.discordUsername = String(discordUser.username || '').slice(0, 64) || null;
      authState.discordLinkedAt = Date.now();
      if (!authState.email && discordEmail && !playerByEmail(players, discordEmail)) {
        authState.email = discordEmail;
        authState.emailVerifiedAt = Date.now();
      }
      await putPlayer(player);
      return redirectAuth(res, req, { authLinked: 'discord' });
    }

    if (linked) {
      const ban = activeGameBan(linked.state);
      if (ban) throw authError(gameBanMessage(ban), 403);
      await touchPresence(linked, true);
      return redirectAuth(res, req, { authToken: mkToken(linked.username) });
    }
    if (state.purpose === 'login')
      throw authError('Aucun compte Glyphonyx n\'est lié à ce Discord. Crée un compte avec Discord ou lie-le depuis les Paramètres.');
    if (state.acceptRules !== true)
      throw authError('Coche l\'acceptation des règles du chat pour créer ton compte.');
    const desired = String(state.username || '').trim();
    if (desired && (desired.length < 3 || desired.length > 24))
      throw authError('Pseudo de 3 à 24 caractères.');
    if (desired && usernameTakenCI(players, desired))
      throw authError('Pseudo déjà pris : recommence avec un autre pseudo.', 409);
    const username = uniqueDiscordUsername(players, discordUser, desired);
    const salt = crypto.randomBytes(16).toString('hex');
    const player = {
      username, salt,
      pass_hash: hash(crypto.randomBytes(32).toString('hex'), salt),
      state: newState()
    };
    player.state.globalChatRulesAcceptedAt = Date.now();
    player.state.displayName = String(discordUser.global_name || username).trim().slice(0, 24) || username;
    player.state.lastSeen = Date.now();
    player.state.auth = {
      email: discordEmail && !playerByEmail(players, discordEmail) ? discordEmail : null,
      emailVerifiedAt: discordEmail && !playerByEmail(players, discordEmail) ? Date.now() : null,
      discordId: String(discordUser.id),
      discordUsername: String(discordUser.username || '').slice(0, 64) || null,
      discordLinkedAt: Date.now(),
      provider: 'discord',
      hasPassword: false
    };
    await putPlayer(player);
    return redirectAuth(res, req, { authToken: mkToken(username), authNew: '1' });
  } catch (e) {
    return redirectAuth(res, req, { authError: e.message || 'Connexion Discord impossible.' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith('/api/')) {
      const file = url.pathname === '/' ? '/index.html' : url.pathname;
      const fp = path.join(ROOT, 'public', file);
      if (!fp.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('404'); }
      const contentType = fp.endsWith('.html') ? 'text/html; charset=utf-8'
        : fp.endsWith('.css') ? 'text/css; charset=utf-8'
        : fp.endsWith('.js') ? 'text/javascript; charset=utf-8'
        : fp.endsWith('.webp') ? 'image/webp'
        : fp.endsWith('.png') ? 'image/png'
        : /\.jpe?g$/i.test(fp) ? 'image/jpeg'
        : 'text/plain; charset=utf-8';
      const st = fs.statSync(fp);
      const etag = '"' + st.size + '-' + Math.floor(st.mtimeMs) + '"';
      /* Images/CSS : cache navigateur 1 jour + revalidation en arrière-plan
         (pas immutable : un fond ou le logo peuvent être remplacés).
         Page HTML : no-cache mais ETag, donc 304 sans retélécharger ~550 Ko
         quand rien n'a changé. */
      const asset = /\.(webp|png|jpe?g|css|js|webmanifest)$/i.test(file);
      const cacheControl = asset ? 'public, max-age=86400, stale-while-revalidate=604800' : 'no-cache';
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { 'Cache-Control': cacheControl, ETag: etag });
        return res.end();
      }
      res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheControl, ETag: etag, 'Content-Length': st.size });
      return fs.createReadStream(fp).pipe(res);
    }
    if (url.pathname === '/api/auth/config') return send(res, 200, authConfigView());
    if (url.pathname === '/api/auth/discord/callback') return handleDiscordCallback(req, res, url);
    if (url.pathname === '/api/version') return send(res, 200, { version: APP_VERSION, serverTime: Date.now() });
    if (url.pathname === '/api/theme') return send(res, 200, { theme: await getGameTheme(), serverTime: Date.now() });
    if (url.pathname === '/api/catalog') return send(res, 200, { sets: SETS }, 'public, max-age=300, stale-while-revalidate=3600');
    if (url.pathname === '/api/cards') {
      const q = (url.searchParams.get('q') || '').toLowerCase(), set = url.searchParams.get('set');
      let a = set ? await ensureSet(set) : CARDS;
      if (q) a = a.filter(c => c.name.toLowerCase().includes(q));
      return send(res, 200, { cards: a.slice(0, 300).map(publicCard) });
    }
    if (url.pathname === '/api/showcase') {
      const setId = url.searchParams.get('set') || NORMAL_SETS[0].id;
      const cards = (await ensureSet(setId)).slice().sort((a, b) => rank(b.rarity) - rank(a.rarity)).slice(0, 6);
      return send(res, 200, { set: SETS.find(x => x.id === setId) || { id: setId, name: setId }, cards: cards.map(publicCard) });
    }
    if (url.pathname === '/api/leaderboard') {
      const ps = await getPlayers();
      const { records } = await syncGuilds(ps);
      const ranked = visiblePlayers(ps).map(x => ({ ...playerSummary(x, x.state.guild ? records.get(x.state.guild) : null), score: score(x.state), season: x.state.season || 0, duelsWon: x.state.duelsWon || 0, duelsLost: x.state.duelsLost || 0, pvpPoints: pvpPointsOf(x.state) }));
      return send(res, 200, { players: ranked.slice().sort((a, b) => b.score - a.score).slice(0, 100), pvp: ranked.slice().sort((a, b) => (b.pvpPoints - a.pvpPoints) || (b.duelsWon - a.duelsWon)).slice(0, 100) });
    }
    const b = req.method === 'POST' ? await body(req) : {};
    if (url.pathname === '/api/auth/email-code') {
      const purpose = b.purpose === 'link' ? 'link' : 'register';
      if (purpose === 'link') {
        const current = await auth(req);
        if (!current) return send(res, 401, { error: 'Connecte-toi pour lier ton e-mail.' });
        if (activeGameBan(current.state)) return send(res, 403, { error: 'Compte banni.' });
        const owner = playerByEmail(await getPlayers(), b.email);
        if (owner && owner.username !== current.username)
          return send(res, 409, { error: 'Cette adresse e-mail est déjà liée à un autre compte.' });
      }
      return send(res, 200, await requestEmailCode(b.email, purpose));
    }
    if (url.pathname === '/api/auth/discord/start') {
      if (!discordAuthConfigured())
        return send(res, 503, { error: 'La connexion Discord n\'est pas encore configurée.' });
      const mode = ['register', 'login', 'link'].includes(b.mode) ? b.mode : 'login';
      const payload = { purpose: mode, exp: Date.now() + 10 * 60 * 1000, nonce: crypto.randomBytes(12).toString('hex') };
      if (mode === 'link') {
        const current = await auth(req);
        if (!current) return send(res, 401, { error: 'Connecte-toi pour lier ton Discord.' });
        if (activeGameBan(current.state)) return send(res, 403, { error: 'Compte banni.' });
        payload.linkUsername = current.username;
      }
      if (mode === 'register') {
        if (b.acceptRules !== true && b.rulesAccepted !== true)
          return send(res, 400, { error: 'Coche l\'acceptation des règles du chat pour créer ton compte.' });
        const desired = String(b.username || '').trim();
        if (desired && (desired.length < 3 || desired.length > 24))
          return send(res, 400, { error: 'Pseudo de 3 à 24 caractères.' });
        if (desired && usernameTakenCI(await getPlayers(), desired))
          return send(res, 409, { error: 'Pseudo déjà pris.' });
        payload.username = desired;
        payload.acceptRules = true;
      }
      return send(res, 200, { url: discordAuthorizeUrl(req, payload) });
    }
    if (url.pathname === '/api/cards-by-ids') {
      const ids = Array.isArray(b.ids) ? b.ids.slice(0, 1000) : [];
      const cards = [];
      for (const id of ids) {
        let c = byId.get(id);
        if (!c) { try { await ensureSet(String(id).split('-')[0]); c = byId.get(id); } catch {} }
        cards.push(c ? publicCard(c) : { id, name: id, rarity: '', image: null, types: [], setId: String(id).split('-')[0], setName: '', rank: 0, sellValue: SELL[0] });
      }
      return send(res, 200, { cards });
    }
    if (url.pathname === '/api/register') {
      const u = String(b.username || '').trim();
      if (u.length < 3 || u.length > 24 || String(b.password || '').length < 6) return send(res, 400, { error: 'Pseudo de 3 à 24 caractères et mot de passe de 6 caractères minimum' });
      if (b.acceptRules !== true && b.rulesAccepted !== true && b.accept !== true)
        return send(res, 400, { error: 'Coche l’acceptation des règles du chat pour créer ton compte' });
      const players = await getPlayers();
      if (usernameTakenCI(players, u)) return send(res, 409, { error: 'Pseudo déjà pris' });
      const email = normalizeEmail(b.email);
      let verifiedEmail = null;
      let emailVerified = false;
      if (!isValidEmail(email))
        return send(res, 400, { error: 'Inscription par e-mail ou Discord obligatoire : entre ton adresse e-mail, ou continue avec Discord.' });
      if (playerByEmail(players, email))
        return send(res, 409, { error: 'Cette adresse e-mail est déjà liée à un compte.' });
      if (b.emailCode) {
        await verifyEmailCode(email, b.emailCode, 'register');
        emailVerified = true;
      }
      verifiedEmail = email;
      const salt = crypto.randomBytes(16).toString('hex');
      const p = { username: u, salt, pass_hash: hash(b.password, salt), state: newState() };
      p.state.globalChatRulesAcceptedAt = Date.now(); // règles du chat acceptées à l’inscription
      p.state.displayName = u;
      p.state.lastSeen = Date.now();
      if (verifiedEmail) {
        p.state.auth = { email: verifiedEmail, emailVerifiedAt: emailVerified ? Date.now() : null, discordId: null,
          discordUsername: null, discordLinkedAt: null, provider: 'email', hasPassword: true };
      }
      await putPlayer(p);
      return send(res, 200, { token: mkToken(u), ...(await publicState(p)) });
    }
    if (url.pathname === '/api/login') {
      const identifier = String(b.username || b.identifier || '').trim();
      let p = await getPlayer(identifier);
      if (!p) {
        const players = await getPlayers();
        p = identifier.includes('@')
          ? playerByEmail(players, identifier)
          : players.find(x => x.username.toLowerCase() === identifier.toLowerCase()) || null;
      }
      if (!p || authOf(p).hasPassword === false || hash(String(b.password || ''), p.salt) !== p.pass_hash)
        return send(res, 401, { error: 'Identifiants incorrects' });
      const loginBan = activeGameBan(p.state);
      if (loginBan) return send(res, 403, { error: gameBanMessage(loginBan), banned: true, ban: loginBan });
      await touchPresence(p, true);
      return send(res, 200, { token: mkToken(p.username), ...(await publicState(p)) });
    }
    const p = await auth(req);
    if (!p) return send(res, 401, { error: 'Connecte-toi' });
    const currentBan = activeGameBan(p.state);
    /* Banni du jeu : aucune action, sauf le panneau ADM avec le code
       (pour pouvoir débannir). Le code reste vérifié dans la route ADM. */
    if (currentBan && url.pathname !== '/api/admin' && url.pathname !== '/api/admin/verify')
      return send(res, 403, { error: gameBanMessage(currentBan), banned: true, ban: currentBan });
    await touchPresence(p);
    const s = p.state, events = [];
    const done = async (extra = {}) => { await putPlayer(p); return send(res, 200, await publicState(p, { events, ...extra })); };
    /* Réponse légère pour les changements visuels optimistes (avatar,
       personnalisation) : pas de publicState complet (joueurs, guildes,
       classements…) à reconstruire, le client a déjà appliqué le choix. */
    const doneLight = async (extra = {}) => { await putPlayer(p); return send(res, 200, { ok: true, ...extra }); };

    if (url.pathname === '/api/me') return send(res, 200, await publicState(p));
    if (url.pathname === '/api/auth/link-email') {
      const email = normalizeEmail(b.email);
      const owner = playerByEmail(await getPlayers(), email);
      if (owner && owner.username !== p.username)
        return send(res, 409, { error: 'Cette adresse e-mail est déjà liée à un autre compte.' });
      if (!isValidEmail(email)) return send(res, 400, { error: 'Entre une adresse e-mail valide.' });
      if (b.emailCode) await verifyEmailCode(email, b.emailCode, 'link');
      const authState = normalizeAuthState(s);
      authState.email = email;
      authState.emailVerifiedAt = b.emailCode ? Date.now() : null;
      if (authState.provider === 'legacy') authState.provider = 'email';
      return done({ message: '📧 E-mail vérifié et lié à ton compte !' });
    }
    if (url.pathname === '/api/auth/set-password') {
      const authState = normalizeAuthState(s);
      if (authState.hasPassword !== false)
        return send(res, 400, { error: 'Ton compte a déjà un mot de passe.' });
      if (String(b.password || '').length < 6)
        return send(res, 400, { error: 'Mot de passe de 6 caractères minimum.' });
      p.salt = crypto.randomBytes(16).toString('hex');
      p.pass_hash = hash(b.password, p.salt);
      authState.hasPassword = true;
      return done({ message: '🔒 Mot de passe défini : tu pourras aussi te connecter avec ton pseudo ou ton e-mail.' });
    }
    if (url.pathname === '/api/avatar') {
      const av = AVATARS.find(a => a.id === String(b.avatar || ''));
      if (!av) return send(res, 400, { error: 'Avatar inconnu' });
      s.avatar = av.id;
      return doneLight({ avatar: av.id, message: `Avatar ${av.name} choisi !` });
    }
    if (url.pathname === '/api/settings') {
      /* Réglages joueur (décoration, affichage, musique, accordéons) :
         fusion partielle validée, les autres réglages sont conservés. */
      const patch = cleanSettings(b.settings || b);
      const cur = cleanSettings(s.settings);
      s.settings = { ...cur, ...patch, music: { ...(cur.music || {}), ...(patch.music || {}) } };
      if (!Object.keys(s.settings.music).length) delete s.settings.music;
      return doneLight({ settings: s.settings });
    }
    if (url.pathname === '/api/frame-bg') {
      if (!FRAME_BGS.has(String(b.frameBg || '')))
        return send(res, 400, { error: 'Fond inconnu : choisis un fond dans la liste.' });
      s.frameBg = String(b.frameBg);
      return doneLight({ frameBg: s.frameBg, message: '🖼️ Fond du cadre de profil enregistré !' });
    }
    if (url.pathname === '/api/title') {
      const t = titleById(b.titleId || b.title);
      if (!t) return send(res, 400, { error: 'Titre inconnu' });
      if (t.adminOnly) return send(res, 403, { error: 'Le titre Admin est réservé : il ne peut être attribué que depuis le panneau ADM' });
      refreshTitleUnlocks(s);
      if (!s.unlockedTitles.includes(t.id))
        return send(res, 403, { error: t.passOnly ? `Titre verrouillé : ${t.condition}` : `Titre verrouillé : ${t.condition} (${(t.metric(s) || 0).toLocaleString('fr')} / ${t.target.toLocaleString('fr')} ${t.unit})` });
      s.title = t.id;
      return doneLight({ title: t.id, message: t.id === 'none' ? 'Titre retiré : rien ne s’affichera à côté de ton pseudo.' : `Titre ${t.icon} ${t.label} équipé !` });
    }
    if (url.pathname === '/api/social') return send(res, 200, await buildSocial(p));
    if (url.pathname === '/api/friend') {
      const action = String(b.action || '');
      if (action === 'request') {
        const to = await getPlayer(String(b.username || '').trim());
        if (!to || isGameBanned(to)) return send(res, 404, { error: 'Joueur introuvable' });
        if (to.username === p.username) return send(res, 400, { error: 'Tu ne peux pas t’ajouter toi-même' });
        if ((s.friends || []).includes(to.username)) return send(res, 409, { error: 'Vous êtes déjà amis' });
        const offers = await getOffers();
        if (offers.some(o => o.kind === 'friend' && o.status === 'pending' &&
          ((o.from_user === p.username && o.to_user === to.username) || (o.from_user === to.username && o.to_user === p.username))))
          return send(res, 409, { error: 'Une demande d’ami est déjà en attente entre vous' });
        await putOffer({ id: crypto.randomUUID(), from_user: p.username, to_user: to.username, kind: 'friend', payload: {}, status: 'pending', created_at: new Date().toISOString() });
        await putPlayer(p);
        return doneLight({ message: `Demande d’ami envoyée à ${to.state.displayName || to.username} !`, friendAction: action, username: to.username });
      }
      if (action === 'accept' || action === 'refuse') {
        const offers = await getOffers();
        const o = offers.find(x => x.kind === 'friend' && x.status === 'pending' && x.to_user === p.username &&
          (b.id ? x.id === b.id : x.from_user === String(b.username || '').trim()));
        if (!o) return send(res, 400, { error: 'Demande d’ami invalide' });
        const from = await getPlayer(o.from_user);
        if (from && isGameBanned(from)) return send(res, 400, { error: 'Demande d’ami invalide' });
        if (action === 'accept') {
          if (!from) return send(res, 404, { error: 'Joueur introuvable' });
          if (!s.friends.includes(from.username)) s.friends.push(from.username);
          if (!from.state.friends.includes(p.username)) from.state.friends.push(p.username);
          await putPlayer(from);
          o.status = 'accepted';
        } else o.status = 'refused';
        await putOffer(o);
        await putPlayer(p);
        return doneLight({ message: action === 'accept' ? `🤝 ${from ? (from.state.displayName || from.username) : o.from_user} est maintenant ton ami !` : 'Demande refusée', friendAction: action, username: o.from_user });
      }
      if (action === 'remove') {
        const other = await getPlayer(String(b.username || '').trim());
        if (!other || isGameBanned(other)) return send(res, 404, { error: 'Joueur introuvable' });
        if (!(s.friends || []).includes(other.username)) return send(res, 400, { error: 'Ce joueur n’est pas dans tes amis' });
        s.friends = s.friends.filter(u => u !== other.username);
        other.state.friends = (other.state.friends || []).filter(u => u !== p.username);
        await putPlayer(other);
        await putPlayer(p);
        return doneLight({ message: `${other.state.displayName || other.username} retiré de tes amis`, friendAction: action, username: other.username });
      }
      return send(res, 400, { error: 'Action ami inconnue' });
    }
    if (url.pathname === '/api/player') {
      const target = await getPlayer(String(url.searchParams.get('username') || '').trim());
      if (!target || isGameBanned(target)) return send(res, 404, { error: 'Joueur introuvable' });
      const ts = target.state;
      const collection = Object.entries(ts.collection || {})
        .filter(([id, n]) => n > 0 && byId.has(id))
        .map(([id, n]) => ({ card: byId.get(id), count: n }))
        .sort((a, b2) => (rank(b2.card.rarity) - rank(a.card.rarity)) || ((b2.card.hp || 0) - (a.card.hp || 0)) || a.card.name.localeCompare(b2.card.name, 'fr'))
        .slice(0, 600)
        .map(({ card, count }) => ({ ...publicCard(card), count }));
      const allPlayers = (await getPlayers()).map(x => x.username === p.username ? p : x.username === target.username ? target : x);
      const { offers, records } = await syncGuilds(allPlayers);
      const guildRecord = ts.guild ? records.get(ts.guild) : null;
      const pending = offers.find(o => o.kind === 'friend' && o.status === 'pending' &&
        ((o.from_user === p.username && o.to_user === target.username) || (o.from_user === target.username && o.to_user === p.username)));
      return send(res, 200, { player: {
        username: target.username, displayName: ts.displayName || target.username,
        avatar: ts.avatar || 'pikachu', frameBg: frameBgOf(ts), title: titleSummary(ts), online: isOnline(target), lastSeen: ts.lastSeen || 0,
        grade: grade(ts), score: score(ts), season: ts.season || 0,
        cards: distinct(ts), total: totalCards(ts), guild: ts.guild || null,
        guildMotif: guildRecord ? guildMotifById(guildRecord.payload.motif) : null,
        guildRole: guildRecord ? guildRoleOf(guildRecord, target.username) : null,
        guildSummary: guildRecord ? guildSummary(guildRecord, guildMembersOf(visiblePlayers(allPlayers), ts.guild), p.username, offers, bannedUsernameSet(allPlayers)) : null,
        bestPull: ts.bestPull || null,
        wishlist: (ts.wishlist || []).filter(id => byId.has(id)).map(id => publicCard(byId.get(id))),
        collection,
        team: [...new Set(ts.team || [])].filter(id => ts.collection[id] > 0 && byId.has(id)).slice(0, 3).map(id => publicCard(byId.get(id))),
        isFriend: (s.friends || []).includes(target.username),
        friendPending: pending ? (pending.from_user === p.username ? 'out' : 'in') : null,
        duelsWon: ts.duelsWon || 0, duelsLost: ts.duelsLost || 0, passPremium: hasPremiumPass(ts), gameAdmin: isGameAdminUsername(target.username), glyphonyxPlus: hasGlyphonyxPlus(target), plusStyle: plusStyle(target)
      } });
    }
    if (url.pathname === '/api/guild/chat') {
      const text = String(b.message || '').trim();
      if (!s.guild) return send(res, 400, { error: 'Rejoins une guilde pour discuter' });
      if (text.length < 1 || text.length > 300) return send(res, 400, { error: 'Message de 1 à 300 caractères' });
      /* Réponse légère : le client affiche déjà le message en optimiste,
         pas besoin de reconstruire joueurs/guildes/chat complet. */
      const chatId = crypto.randomUUID();
      const chatAt = new Date().toISOString();
      const clientId = typeof b.clientId === 'string' ? b.clientId.slice(0, 64) : null;
      await putOffer({ id: chatId, from_user: p.username, to_user: s.guild, kind: 'guildchat', payload: { text, clientId, displayName: s.displayName || p.username, avatar: s.avatar || 'pikachu', title: titleSummary(s), glyphonyxPlus: hasGlyphonyxPlus(p), plusStyle: plusStyle(p) }, status: 'sent', created_at: chatAt });
      progress(p, 'guildchat', 1, events);
      return doneLight({ message: 'Message envoyé dans le chat de guilde', events, chatMessage: {
        id: chatId, from_user: p.username, to_user: s.guild, guild: s.guild,
        text, message: text, displayName: s.displayName || p.username,
        avatar: s.avatar || 'pikachu', title: titleSummary(s),
        gameAdmin: isGameAdminUsername(p.username),
        glyphonyxPlus: hasGlyphonyxPlus(p), plusStyle: plusStyle(p),
        clientId, created_at: chatAt } });
    }
    if (url.pathname === '/api/chat/rules' && req.method === 'POST') {
      /* Compatibilité anciens clients : plus aucun blocage, les règles
         s’acceptent à l’inscription et restent consultables dans le chat. */
      if (!s.globalChatRulesAcceptedAt) { s.globalChatRulesAcceptedAt = Date.now(); await putPlayer(p); }
      return send(res, 200, { message: 'Règles du chat', ...(await globalChatPayload(p)) });
    }
    if (url.pathname === '/api/chat' && req.method === 'GET') {
      return send(res, 200, await globalChatPayload(p));
    }
    if (url.pathname === '/api/chat' && req.method === 'POST') {
      /* Aucun blocage d’acceptation : règles acceptées à l’inscription,
         comptes existants en accès direct. Anti-spam/bannis inchangés. */
      const text = String(b.message || b.text || '').trim().replace(/\s+/g, ' ');
      if (text.length < 1 || text.length > 300) return send(res, 400, { error: 'Message de 1 à 300 caractères' });
      if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|fr|net|org|io|gg|xyz)\b)/i.test(text))
        return send(res, 400, { error: 'Pas de pub ni de liens dans le chat du jeu.' });
      const offersBefore = await getOffers();
      /* Anti-spam simple : 0,7 s entre deux messages, 8 par minute,
         pas le même message répété dans les 5 s. Le client envoie en
         file séquentielle et affiche chaque message tout de suite. */
      const nowMs = Date.now();
      const mine = offersBefore.filter(o => o.kind === 'globalchat' && o.from_user === p.username && o.status !== 'deleted')
        .sort((a, b2) => String(b2.created_at).localeCompare(String(a.created_at)));
      const lastAt = mine.length ? Date.parse(mine[0].created_at) || 0 : 0;
      if (nowMs - lastAt < 700)
        return send(res, 429, { error: 'Doucement ! Attends un instant entre deux messages.' });
      if (mine.filter(o => nowMs - (Date.parse(o.created_at) || 0) < 60000).length >= 8)
        return send(res, 429, { error: 'Trop de messages : attends un peu avant de réécrire.' });
      if (mine.some(o => nowMs - (Date.parse(o.created_at) || 0) < 5000 &&
          String((o.payload && o.payload.text) || '').toLowerCase() === text.toLowerCase()))
        return send(res, 429, { error: 'Message déjà envoyé à l’instant.' });
      /* Réponse légère : confirmation du seul message envoyé, le client
         l'a déjà affiché en optimiste (clientId = correspondance exacte). */
      const chatId = crypto.randomUUID();
      const chatAt = new Date().toISOString();
      const clientId = typeof b.clientId === 'string' ? b.clientId.slice(0, 64) : null;
      await putOffer({
        id: chatId, from_user: p.username, to_user: 'global', kind: 'globalchat',
        payload: {
          text, clientId, displayName: s.displayName || p.username, avatar: s.avatar || 'pikachu',
          title: titleSummary(s), glyphonyxPlus: hasGlyphonyxPlus(p), plusStyle: plusStyle(p), guild: s.guild || null
        },
        status: 'sent', created_at: chatAt
      });
      return send(res, 200, { ok: true, message: 'Message envoyé', chatMessage: {
        id: chatId, from_user: p.username, text, message: text,
        displayName: s.displayName || p.username, avatar: s.avatar || 'pikachu',
        title: titleSummary(s), gameAdmin: isGameAdminUsername(p.username),
        glyphonyxPlus: hasGlyphonyxPlus(p), plusStyle: plusStyle(p),
        guild: s.guild || null, clientId, created_at: chatAt } });
    }
    if (url.pathname === '/api/pvp') {
      const mode = b.mode === 'online' ? 'online' : b.mode === 'bot' ? 'bot' : null;
      if (!mode) return send(res, 400, { error: 'Mode PvP inconnu (bot ou online)' });
      const now = Date.now();
      if (now - (s.lastPvp || 0) < 20000)
        return send(res, 429, { error: `Attends encore ${Math.ceil((20000 - (now - s.lastPvp)) / 1000)} s avant le prochain duel récompensé` });
      const myTeam = battleTeam(s);
      if (!myTeam.length) return send(res, 400, { error: 'Il te faut au moins une carte pour combattre : ouvre un booster !' });
      let oppTeam, opponent, message;
      if (mode === 'bot') {
        const names = ['Dresseur Léo', 'Dresseuse Mia', 'Dresseur Hugo', 'Dresseuse Jade', 'Dresseur Noah', 'Dresseuse Lina'];
        const name = pick(names);
        oppTeam = botTeam(myTeam);
        opponent = { username: null, displayName: name, avatar: pick(AVATARS).id, title: null, online: false, botSubstitute: false };
        message = `🤖 Duel contre ${name} (IA) !`;
      } else {
        const opp = await getPlayer(String(b.opponent || '').trim());
        if (!b.opponent) return send(res, 400, { error: 'Choisis un adversaire' });
        if (!opp || isGameBanned(opp)) return send(res, 404, { error: 'Joueur introuvable' });
        if (opp.username === p.username) return send(res, 400, { error: 'Choisis un autre joueur' });
        oppTeam = battleTeam(opp.state);
        if (!oppTeam.length) return send(res, 400, { error: 'Cet adversaire n’a pas encore de cartes' });
        const online = isOnline(opp);
        opponent = { username: opp.username, displayName: opp.state.displayName || opp.username, avatar: opp.state.avatar || 'pikachu', title: titleSummary(opp.state), online, botSubstitute: !online, gameAdmin: isGameAdminUsername(opp.username), glyphonyxPlus: hasGlyphonyxPlus(opp), plusStyle: plusStyle(opp) };
        message = online
          ? `⚔️ Duel contre ${opponent.displayName} (en ligne) !`
          : `🤖 ${opponent.displayName} est hors ligne : un bot joue à sa place avec son équipe.`;
      }
      if (!oppTeam.length) return send(res, 400, { error: 'Adversaire sans équipe' });
      const { win, log } = simulateBattle(myTeam, oppTeam, s.displayName || p.username, opponent.displayName);
      s.lastPvp = now;
      /* Récompenses duel (règles Sonayoh 2026-12-22) : victoire 20 pièces,
         défaite 0 pièce, seuls les 10 premiers duels du jour (Europe/Paris)
         sont récompensés en argent et points de saison ; au-delà, les duels
         comptent toujours au classement PvP mais sans argent ni saison. */
      const rewardDay = parisDateKey();
      if (s.pvpRewardDay !== rewardDay) { s.pvpRewardDay = rewardDay; s.pvpRewardCount = 0; }
      const rewarded = (s.pvpRewardCount || 0) < 10;
      if (rewarded) s.pvpRewardCount = (s.pvpRewardCount || 0) + 1;
      const reward = { coins: win && rewarded ? 20 : 0, season: win && rewarded ? 10 : 0,
        rewarded, rewardCount: s.pvpRewardCount, rewardLimit: 10 };
      s.coins += reward.coins; s.season += reward.season;
      progress(p, 'duelPlay', 1, events);
      if (win) {
        s.duelsWon = (s.duelsWon || 0) + 1; grantXp(p, 30, events); progress(p, 'duel', 1, events);
        /* Arène PvP : aucun point de guilde. Seules les guerres
           automatiques entre guildes (00/06/12/18) donnent des
           points de guerre et des victoires de guilde. */
      } else { s.duelsLost = (s.duelsLost || 0) + 1; grantXp(p, 10, events); }
      checkAchievements(p, events);
      message += win ? (rewarded ? ` Victoire : +${reward.coins} pièces, +${reward.season} pts de saison ! (duel récompensé ${reward.rewardCount}/10 aujourd'hui)` : ` Victoire ! Limite des 10 duels récompensés du jour atteinte : pas d'argent ni de points de saison, mais la victoire compte au classement PvP.`) : (rewarded ? ` Défaite : aucune pièce attribuée, 0 pt de saison (duel récompensé ${reward.rewardCount}/10 aujourd'hui).` : ` Défaite : aucune pièce attribuée, 0 pt de saison. Limite des 10 duels récompensés du jour atteinte, mais la défaite compte au classement PvP.`);
      return done({ message, battle: { mode, opponent, win, log, myTeam: myTeam.map(publicCard), oppTeam: oppTeam.map(publicCard), reward } });
    }
    if (url.pathname === '/api/album') {
      const setId = url.searchParams.get('set') || NORMAL_SETS[0].id;
      const cards = await ensureSet(setId);
      const ownedDistinct = cards.filter(c => s.collection[c.id] > 0).length;
      return send(res, 200, {
        set: SETS.find(x => x.id === setId) || { id: setId, name: setId },
        cards: cards.map(c => ({ ...publicCard(c), owned: s.collection[c.id] || 0 })),
        ownedDistinct, total: cards.length,
        percent: cards.length ? Math.floor(ownedDistinct / cards.length * 100) : 0,
        tiers: ALBUM_TIERS.map(t => t[0])
      });
    }
    if (url.pathname === '/api/sell-preview') {
      return send(res, 200, sellPreview(s));
    }
    if (url.pathname === '/api/new-year-gift/claim') {
      const settings = await getGameSettings();
      const view = newYearGiftView(s, p.username, settings);
      if (!view.active)
        return send(res, 400, { error: 'Le cadeau du Nouvel An arrive le 1er janvier 🎉', newYearGift: view });
      if (view.claimed)
        return send(res, 409, { error: 'Cadeau du Nouvel An déjà récupéré 🎉', newYearGift: view });
      const cards = NEW_YEAR_GIFT_CARD_IDS.map(id => byId.get(id)).filter(Boolean);
      if (cards.length !== NEW_YEAR_GIFT_CARD_IDS.length)
        return send(res, 503, { error: 'Cadeau du Nouvel An indisponible pour le moment', newYearGift: view });
      /* Verrou anti-double : un seul insert gagne, même en cas de double
         clic ou de deux appareils connectés en même temps. */
      const locked = await insertOfferOnce({
        id: `newyear-gift:${p.username}`, from_user: p.username, to_user: p.username,
        kind: 'newyeargift',
        payload: { date: NEW_YEAR_GIFT_DATE, effectiveDate: view.effectiveDate, simulated: view.simulated, cardIds: NEW_YEAR_GIFT_CARD_IDS },
        status: 'claimed', created_at: new Date().toISOString()
      });
      if (!locked)
        return send(res, 409, { error: 'Cadeau du Nouvel An déjà récupéré 🎉', newYearGift: newYearGiftView(s, p.username, settings) });
      const added = addCards(p, cards, events);
      s.newYearGift = { date: NEW_YEAR_GIFT_DATE, effectiveDate: view.effectiveDate, simulated: view.simulated, cardIds: NEW_YEAR_GIFT_CARD_IDS.slice(), at: Date.now() };
      return done({
        message: '🎉 Bonne année ! Tes 3 cartes GX shiny sont dans ta collection !',
        cards: added, newYearGift: newYearGiftView(s, p.username, settings)
      });
    }
    if (url.pathname === '/api/holiday-gift/claim') {
      const date = holidayGiftDate();
      if (!date) return send(res, 400, { error: 'Le cadeau des fêtes n’est disponible qu’en décembre et jusqu’au 3 janvier' });
      if (!HOLIDAY_GIFT_SETS.length) return send(res, 503, { error: 'Aucun pack McDonald’s disponible pour le moment' });
      if (s.holidayGift && s.holidayGift.date === date) {
        const already = SETS.find(x => x.id === s.holidayGift.setId);
        return send(res, 409, { error: 'Cadeau des fêtes déjà récupéré aujourd’hui, reviens demain !', holidayGift: holidayGiftView(s), set: holidayGiftSetView(already) });
      }
      const set = pick(HOLIDAY_GIFT_SETS);
      /* Verrou anti-double : un seul insert gagne, même en cas de double
         clic ou de deux appareils connectés en même temps. */
      const locked = await insertOfferOnce({
        id: `holiday-gift:${p.username}:${date}`, from_user: p.username, to_user: p.username,
        kind: 'holidaygift', payload: { date, setId: set.id }, status: 'claimed',
        created_at: new Date().toISOString()
      });
      if (!locked) return send(res, 409, { error: 'Cadeau des fêtes déjà récupéré aujourd’hui, reviens demain !', holidayGift: holidayGiftView(s) });
      s.packs[set.id] = (s.packs[set.id] || 0) + 1;
      s.holidayGift = { date, setId: set.id, at: Date.now() };
      return done({
        message: `🎁 Cadeau des fêtes : +1 pack ${set.name} dans ton sac !`,
        holidayGift: holidayGiftView(s), set: holidayGiftSetView(set)
      });
    }
    if (url.pathname === '/api/mailbox/read') {
      const offers = await getOffers();
      const now = Date.now();
      let changed = 0;
      for (const o of offers) {
        if (o.kind !== MAIL_GIFT_KIND || o.to_user !== p.username || o.status === 'claimed') continue;
        o.payload = o.payload && typeof o.payload === 'object' ? o.payload : {};
        if (!o.payload.readAt) { o.payload.readAt = now; await putOffer(o); changed++; }
      }
      return doneLight({ mailboxRead: changed });
    }
    if (url.pathname === '/api/mailbox/claim') {
      const id = String(b.id || b.giftId || '').trim();
      if (!id) return send(res, 400, { error: 'Cadeau introuvable' });
      const offers = await getOffers();
      const gift = offers.find(o => o.id === id && o.kind === MAIL_GIFT_KIND && o.to_user === p.username);
      if (!gift) return send(res, 404, { error: 'Cadeau introuvable dans ta boîte' });
      if (gift.status === 'claimed')
        return send(res, 409, { error: 'Cadeau déjà accepté 🎁', mailbox: mailboxView(offers, p.username) });
      /* Cadeau hebdo Glyphonyx+ : réservé aux comptes encore débloqués/admins. */
      if (gift.payload && gift.payload.source === 'glyphonyxPlusWeekly' && !hasGlyphonyxPlus(p))
        return send(res, 403, { error: '👑 Ce cadeau est réservé aux membres Glyphonyx+ (test).' });
      /* Verrou anti-double : un seul insert gagne, même en cas de double
         clic ou de deux appareils connectés en même temps. */
      const locked = await insertOfferOnce({
        id: `mailgift-claim:${gift.id}:${p.username}`,
        from_user: p.username, to_user: p.username, kind: 'mailgiftclaim',
        payload: { giftId: gift.id }, status: 'claimed', created_at: new Date().toISOString()
      });
      if (!locked)
        return send(res, 409, { error: 'Cadeau déjà accepté ou en cours de réclamation 🎁' });
      const granted = grantMailRewards(p, gift.payload && gift.payload.rewards, events);
      const now = Date.now();
      gift.status = 'claimed';
      gift.payload = { ...(gift.payload || {}), readAt: (gift.payload && gift.payload.readAt) || now, claimedAt: now };
      await putOffer(gift);
      checkAchievements(p, events);
      return done({
        message: `🎁 Cadeau accepté : ${granted.label}`,
        cards: granted.cards,
        mailboxClaimed: mailGiftView(gift)
      });
    }
    if (url.pathname === '/api/plus/style' || url.pathname === '/api/glyphonyx-plus/style') {
      /* Personnalisation Glyphonyx+ : couleur bulle chat + cadre PDP.
         Débloqués/admins uniquement ; validation stricte serveur. */
      if (!hasGlyphonyxPlus(p))
        return send(res, 403, { error: '👑 La personnalisation est réservée aux membres Glyphonyx+ : 🔒 Bientôt...' });
      if (b.chatColor !== undefined) {
        if (!/^#[0-9a-f]{6}$/i.test(String(b.chatColor || '')))
          return send(res, 400, { error: 'Couleur invalide : choisis une couleur dans la palette.' });
        s.glyphonyxPlus.chatColor = normalizePlusColor(b.chatColor);
      }
      if (b.frame !== undefined) {
        if (!PLUS_FRAMES.has(String(b.frame || '')))
          return send(res, 400, { error: 'Cadre inconnu : choisis un cadre dans la liste.' });
        s.glyphonyxPlus.frame = normalizePlusFrame(b.frame);
      }
      return doneLight({ message: '👑 Personnalisation Glyphonyx+ enregistrée !', plusStyle: plusStyle(p) });
    }
    if (url.pathname === '/api/plus/claim-daily' || url.pathname === '/api/glyphonyx-plus/claim-daily') {
      /* Récompense quotidienne Glyphonyx+ (test) : 500 pièces + 1 booster
         au hasard, une fois par jour (Europe/Paris), débloqués/admins
         uniquement, sans paiement. Anti-double : marqueur dans l'état
         (conservé au reset) + insert unique dans offers. */
      if (!hasGlyphonyxPlus(p))
        return send(res, 403, { error: '👑 Glyphonyx+ est encore en préparation : 🔒 Bientôt...' });
      const date = parisDateKey();
      if (s.glyphonyxPlus.dailyClaimedDate === date)
        return send(res, 409, { error: '👑 Récompense Glyphonyx+ du jour déjà récupérée, reviens demain !', glyphonyxPlus: glyphonyxPlusView(p) });
      const set = pick(NORMAL_SETS);
      const locked = await insertOfferOnce({
        id: `plus-daily:${p.username}:${date}`, from_user: p.username, to_user: p.username,
        kind: 'glyphonyxplusdaily', payload: { date, coins: PLUS_DAILY_COINS, setId: set.id },
        status: 'claimed', created_at: new Date().toISOString()
      });
      if (!locked)
        return send(res, 409, { error: '👑 Récompense Glyphonyx+ du jour déjà récupérée, reviens demain !', glyphonyxPlus: glyphonyxPlusView(p) });
      s.coins += PLUS_DAILY_COINS;
      s.packs[set.id] = (s.packs[set.id] || 0) + 1;
      s.glyphonyxPlus.dailyClaimedDate = date;
      s.glyphonyxPlus.dailySetId = set.id;
      checkAchievements(p, events);
      return done({
        message: `👑 Glyphonyx+ du jour : +${PLUS_DAILY_COINS.toLocaleString('fr')} pièces et +1 booster ${set.name} dans ton sac !`,
        plusDaily: { date, coins: PLUS_DAILY_COINS, set: holidayGiftSetView(set) }
      });
    }
    if (url.pathname === '/api/daily') {
      const now = Date.now();
      if (now - (s.lastDaily || 0) < 20 * 3600e3) return send(res, 400, { error: 'Quotidien déjà récupéré, reviens plus tard' });
      s.streak = (now - (s.lastDaily || 0) < 48 * 3600e3) ? (s.streak || 0) + 1 : 1;
      s.lastDaily = now;
      const coins = (s.event && s.event.kind === 'coins') ? 350 : 175;
      s.coins += coins;
      const set = pick(NORMAL_SETS).id, type = typeOfDay();
      s.packs[set] = (s.packs[set] || 0) + 2;
      s.packs[set + '|' + type] = (s.packs[set + '|' + type] || 0) + 1;
      if (s.streak % 7 === 0) { s.packs[set]++; events.push('🎁 Bonus de série 7 jours : +1 booster !'); }
      if (s.event && s.event.kind === 'packs') { s.packs[set]++; events.push('🎁 Événement : +1 booster offert !'); }
      grantXp(p, 25, events); progress(p, 'daily', 1, events); checkAchievements(p, events);
      return done({ message: `+${coins} pièces, 2 boosters + 1 booster ${type} (série ${s.streak} jour${s.streak > 1 ? 's' : ''})` });
    }
    if (url.pathname === '/api/buy') {
      const qty = clampQty(b.qty, 100);
      const setId = String(b.setId || '');
      if (!NORMAL_IDS.has(setId)) return send(res, 400, { error: 'Extension non disponible en boutique' });
      let type = b.type ? String(b.type) : null;
      if (type === 'Électrik') type = 'Électrique';
      if (type && !TYPES.includes(type)) return send(res, 400, { error: 'Type inconnu' });
      const price = priceFor(s, !!type, setId, hasGlyphonyxPlus(p)) * qty;
      if (s.coins < price) return send(res, 400, { error: `Pas assez de pièces (${price.toLocaleString('fr')} nécessaires)` });
      s.coins -= price;
      const k = setId + (type ? '|' + type : '');
      s.packs[k] = (s.packs[k] || 0) + qty;
      progress(p, 'buy', qty, events);
      if (b.open) {
        const cards = await openPacks(p, k, qty, events);
        return done({ message: `${qty} booster(s) achetés et ouverts`, cards });
      }
      checkAchievements(p, events);
      return done({ message: `${qty} booster(s) dans ton sac 🎒` });
    }
    if (url.pathname === '/api/open') {
      const qty = clampQty(b.qty, 100);
      try {
        const cards = await openPacks(p, String(b.packKey || ''), qty, events);
        return done({ cards });
      } catch (e) { return send(res, e.status || 400, { error: e.message }); }
    }
    if (url.pathname === '/api/draw') {
      const now = Date.now();
      if (now - (s.lastDraw || 0) < 12 * 3600e3) return send(res, 400, { error: 'Pioche mystère déjà utilisée, reviens dans moins de 12 h' });
      const set = pick(NORMAL_SETS).id;
      const cards = await ensureSet(set);
      /* Pioche mystère : pas de légendaire secrète, elles ne tombent
         qu'au tirage séparé des boosters. */
      const ordinaryCards = cards.filter(c => !isLegendaryPull(c));
      const rares = ordinaryCards.filter(c => rank(c.rarity) >= 2);
      const five = Array.from({ length: 5 }, () => pick(rares.length ? rares : ordinaryCards));
      const chosen = five[Math.max(0, Math.min(4, +b.choice || 0))];
      s.lastDraw = now; s.draws = (s.draws || 0) + 1;
      const added = addCards(p, [chosen], events);
      progress(p, 'draw', 1, events); checkAchievements(p, events);
      return done({ cards: five.map(publicCard), chosen: added[0], message: `🔮 Tu as gagné ${chosen.name} !` });
    }
    if (url.pathname === '/api/sell') {
      /* {ranks:[0,1,2]} = vendre seulement ces raretés ; sans ranks = tout (compat) */
      let ranks = null;
      if (b.ranks !== undefined) {
        if (!Array.isArray(b.ranks) || !b.ranks.length)
          return send(res, 400, { error: 'Choisis au moins une rareté à vendre' });
        ranks = new Set();
        for (const r of b.ranks) {
          const n = Number(r);
          if (!Number.isInteger(n) || n < 0 || n > 8)
            return send(res, 400, { error: 'Rareté invalide' });
          ranks.add(n);
        }
      }
      let gain = 0, count = 0;
      for (const [id, n] of Object.entries(s.collection)) {
        if (!(n > 1)) continue;
        const r = rank(byId.get(id)?.rarity);
        if (ranks && !ranks.has(r)) continue;
        gain += SELL[r] * (n - 1); count += n - 1; s.collection[id] = 1;
      }
      if (!count) return send(res, 400, { error: ranks ? 'Aucun doublon de ces raretés à vendre' : 'Aucun doublon à vendre' });
      s.coins += gain;
      progress(p, 'sell', count, events); checkAchievements(p, events);
      return done({ message: `${count} doublon(s) vendu(s) : +${gain.toLocaleString('fr')} pièces`, sold: { count, gain, ranks: ranks ? [...ranks] : null } });
    }
    if (url.pathname === '/api/sell-card') {
      /* Vente carte par carte : mode one (1 exemplaire, garde ≥1),
         dupes (tous les doublons, garde 1), all (tout, choix explicite) */
      const id = String(b.cardId || '');
      const mode = String(b.mode || 'one');
      if (!['one', 'dupes', 'all'].includes(mode))
        return send(res, 400, { error: 'Mode de vente inconnu' });
      const owned = s.collection[id] || 0;
      if (!owned || !byId.has(id)) return send(res, 400, { error: 'Tu ne possèdes pas cette carte' });
      let qty = mode === 'all' ? owned : mode === 'dupes' ? owned - 1 : 1;
      if (mode !== 'all' && owned < 2)
        return send(res, 400, { error: 'Tu n’as qu’un exemplaire : choisis « tout vendre » pour le vendre aussi' });
      if (qty < 1) return send(res, 400, { error: 'Aucun exemplaire à vendre de cette façon' });
      const card = byId.get(id);
      const gain = SELL[rank(card.rarity)] * qty;
      s.collection[id] = owned - qty;
      if (s.collection[id] <= 0) {
        delete s.collection[id];
        s.team = (s.team || []).filter(x => x !== id);
        s.guildTeam = (s.guildTeam || []).filter(x => !(x.cardId === id && x.owner === p.username));
      }
      s.coins += gain;
      progress(p, 'sell', qty, events); checkAchievements(p, events);
      return done({
        message: `${qty} × ${card.name} vendu(s) : +${gain.toLocaleString('fr')} pièces`,
        sold: { cardId: id, qty, gain, remaining: s.collection[id] || 0 }
      });
    }
    if (url.pathname === '/api/wishlist') {
      const id = String(b.cardId || '');
      if (!byId.has(id)) return send(res, 400, { error: 'Carte inconnue' });
      s.wishlist = s.wishlist.includes(id) ? s.wishlist.filter(x => x !== id) : [...s.wishlist, id].slice(0, 25);
      return doneLight({ message: s.wishlist.includes(id) ? '💫 Ajoutée à tes souhaits' : 'Retirée de tes souhaits', wishlist: s.wishlist });
    }
    if (url.pathname === '/api/team-pool') {
      const mode = url.searchParams.get('mode') || 'pvp';
      if (mode !== 'pvp' && mode !== 'gdg') return send(res, 400, { error: 'Mode d’équipe inconnu (pvp ou gdg)' });
      if (mode === 'pvp')
        return send(res, 200, { mode, guild: s.guild || null, candidates: teamCandidates(p, [p]), selected: validatedSelected(p, 'pvp') });
      if (!s.guild) return send(res, 400, { error: 'Rejoins une guilde pour choisir ton équipe de guerre de guildes' });
      const allP = (await getPlayers()).map(x => x.username === p.username ? p : x);
      if (!allP.some(x => x.username === p.username)) allP.push(p);
      const { records } = await syncGuilds(allP);
      const record = records.get(s.guild);
      const members = guildMembersOf(visiblePlayers(allP), s.guild);
      const shared = record ? normalizeGuildTeam(record.payload.guildTeam) : [];
      const probe = { username: p.username, state: { ...s, guildTeam: shared } };
      return send(res, 200, {
        mode, guild: s.guild, candidates: teamCandidates(p, members),
        selected: validatedSelected(probe, 'gdg', members),
        canManage: record ? isGuildManager(record, p.username) : false,
        myRole: record ? guildRoleOf(record, p.username) : null
      });
    }
    if (url.pathname === '/api/team') {
      // Nouveau format du sélecteur global : {mode:'pvp'|'gdg', picks:[{cardId,owner}]}
      if (b.mode !== undefined || b.picks !== undefined) {
        const mode = b.mode;
        if (mode !== 'pvp' && mode !== 'gdg') return send(res, 400, { error: 'Mode d’équipe inconnu (pvp ou gdg)' });
        if (!Array.isArray(b.picks)) return send(res, 400, { error: 'Équipe invalide : picks doit être un tableau' });
        if (b.picks.length > 3) return send(res, 400, { error: 'Équipe de 3 cartes maximum' });
        const picks = [];
        const seen = new Set();
        for (const raw of b.picks) {
          if (!raw || typeof raw !== 'object' || typeof raw.cardId !== 'string' || !raw.cardId)
            return send(res, 400, { error: 'Équipe invalide : chaque carte doit avoir un cardId' });
          const owner = typeof raw.owner === 'string' && raw.owner ? raw.owner : p.username;
          const key = owner + '\0' + raw.cardId;
          if (seen.has(key)) return send(res, 400, { error: 'Carte en double dans l’équipe' });
          seen.add(key);
          picks.push({ cardId: raw.cardId, owner });
        }
        if (mode === 'pvp') {
          for (const pick of picks) {
            if (pick.owner !== p.username) return send(res, 400, { error: 'En PvP, tu ne peux choisir que tes propres cartes' });
            if (!byId.has(pick.cardId) || !(s.collection[pick.cardId] > 0))
              return send(res, 400, { error: 'Tu ne possèdes pas une des cartes choisies' });
          }
          s.team = picks.map(x => x.cardId);
          return doneLight({ message: '⚔️ Équipe PvP mise à jour' });
        }
        if (!s.guild) return send(res, 400, { error: 'Rejoins une guilde pour choisir ton équipe de guerre de guildes' });
        const allP = (await getPlayers()).map(x => x.username === p.username ? p : x);
        if (!allP.some(x => x.username === p.username)) allP.push(p);
        const { records } = await syncGuilds(allP);
        const record = records.get(s.guild);
        if (!record || !isGuildManager(record, p.username))
          return send(res, 403, { error: 'Seuls le chef et les bras droits peuvent choisir les Pokémon de la guilde (équipe GDG)' });
        const members = guildMembersOf(visiblePlayers(allP), s.guild);
        const byName = new Map(members.map(x => [x.username, x]));
        for (const pick of picks) {
          const owner = byName.get(pick.owner);
          if (!owner) return send(res, 400, { error: 'En guerre de guildes, les cartes doivent appartenir à un membre de ta guilde' });
          if (!byId.has(pick.cardId) || !(owner.state.collection[pick.cardId] > 0))
            return send(res, 400, { error: 'Un membre de ta guilde ne possède pas une des cartes choisies' });
        }
        record.payload.guildTeam = picks;
        await saveGuildRecord(record);
        s.guildTeam = picks;
        return doneLight({ message: '🏰 Équipe de guerre de guildes mise à jour pour toute la guilde' });
      }
      // Ancien format, inchangé : {cardIds}
      s.team = (Array.isArray(b.cardIds) ? b.cardIds : []).filter(id => s.collection[id] > 0).slice(0, 3);
      return doneLight({ message: '⚔️ Équipe mise à jour' });
    }
    if (url.pathname === '/api/guild' && req.method === 'GET') {
      const name = String(url.searchParams.get('name') || '').trim().slice(0, 24);
      if (!name) return send(res, 400, { error: 'Nom de guilde manquant' });
      const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
      const { offers, records } = await syncGuilds(players);
      const record = records.get(name);
      const visible = visiblePlayers(players);
      if (!record || !guildMembersOf(visible, name).length) return send(res, 404, { error: 'Guilde introuvable' });
      const profile = guildProfile(record, guildMembersOf(visible, name), p.username, offers, players);
      const board = [...records.values()]
        .filter(r => guildMembersOf(visible, r.to_user).length > 0)
        .map(r => guildSummary(r, guildMembersOf(visible, r.to_user), p.username, offers, bannedUsernameSet(players)))
        .sort((a, b) => (b.weeklyWarPoints - a.weeklyWarPoints) || (b.warPoints - a.warPoints) ||
          (b.victories - a.victories) || (b.members - a.members) || a.name.localeCompare(b.name, 'fr'));
      profile.rank = board.findIndex(g => g.name === name) + 1 || null;
      return send(res, 200, { guild: profile, guildMotifs: GUILD_MOTIFS, guildJoinModes: GUILD_JOIN_MODES });
    }
    if (url.pathname === '/api/guild') {
      const action = String(b.action || '');
      const name = String(b.name || '').trim().slice(0, 24);
      const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
      if (!players.some(x => x.username === p.username)) players.push(p);
      const { offers, records } = await syncGuilds(players);
      const myRecord = s.guild ? records.get(s.guild) : null;
      const requireManager = () => {
        if (!s.guild || !myRecord) return 'Tu n’es pas dans une guilde';
        if (name && name !== s.guild) return 'Tu ne peux gérer que ta propre guilde';
        if (!isGuildManager(myRecord, p.username)) return 'Seuls le chef et les bras droits peuvent faire ça';
        return null;
      };
      const requireLeader = () => {
        if (!s.guild || !myRecord) return 'Tu n’es pas dans une guilde';
        if (name && name !== s.guild) return 'Tu ne peux gérer que ta propre guilde';
        if (guildRoleOf(myRecord, p.username) !== 'leader') return 'Seul le chef de la guilde peut faire ça';
        return null;
      };
      if (action === 'create') {
        if (name.length < 3) return send(res, 400, { error: 'Nom de guilde : 3 caractères minimum' });
        if (s.guild) return send(res, 400, { error: 'Tu es déjà dans une guilde' });
        if (records.has(name) || players.some(x => x.state.guild === name))
          return send(res, 409, { error: 'Cette guilde existe déjà' });
        if (b.motif !== undefined && !GUILD_MOTIFS.some(m => m.id === b.motif))
          return send(res, 400, { error: 'Motif inconnu' });
        if (b.joinMode !== undefined && !GUILD_JOIN_MODES.some(m => m.id === b.joinMode))
          return send(res, 400, { error: 'Mode d’adhésion inconnu (open, request ou closed)' });
        if (s.coins < GUILD_CREATE_COST) return send(res, 400, { error: 'Création de guilde : 50 000 pièces' });
        s.coins -= GUILD_CREATE_COST;
        s.guild = name; s.guildLeader = p.username; s.guildRole = 'leader'; s.guildTeam = [];
        const record = {
          id: guildRecordId(name), from_user: p.username, to_user: name, kind: 'guild',
          payload: freshGuildPayload(name, p.username, b.motif, b.joinMode),
          status: 'active', created_at: new Date().toISOString()
        };
        await putOffer(record);
        await cancelGuildJoinRequests(offers, o => o.from_user === p.username);
        const motif = guildMotifById(record.payload.motif);
        return doneLight({ message: `🏰 Guilde ${motif.icon} « ${name} » créée, tu en es le chef !` });
      }
      if (action === 'join' || action === 'request') {
        if (s.guild) return send(res, 400, { error: 'Tu es déjà dans une guilde' });
        const record = records.get(name);
        if (!record || !guildMembersOf(visiblePlayers(players), name).length) return send(res, 404, { error: 'Guilde introuvable' });
        const mode = record.payload.joinMode;
        if (guildBanOf(record, p.username))
          return send(res, 403, { error: `🚫 Tu es banni de la guilde « ${name} » : tu ne peux ni la rejoindre ni demander à la rejoindre.` });
        if (mode === 'closed')
          return send(res, 403, { error: `🔒 La guilde « ${name} » est fermée : impossible de la rejoindre pour le moment` });
        if (s.coins < GUILD_JOIN_COST)
          return send(res, 400, { error: 'Entrée dans une guilde : 2 000 pièces' });
        if (mode === 'request' || action === 'request') {
          if (mode !== 'request')
            return send(res, 400, { error: `La guilde « ${name} » est ouverte : rejoins-la directement` });
          if (offers.some(o => o.kind === 'guildjoin' && o.status === 'pending' &&
              o.from_user === p.username && o.to_user === name))
            return send(res, 409, { error: `Ta demande pour « ${name} » est déjà en attente` });
          await putOffer({
            id: crypto.randomUUID(), from_user: p.username, to_user: name, kind: 'guildjoin',
            payload: { guild: name, displayName: s.displayName || p.username, avatar: s.avatar || 'pikachu' },
            status: 'pending', created_at: new Date().toISOString()
          });
          return doneLight({ message: `✉️ Demande envoyée à « ${name} » : le chef ou un bras droit doit l’accepter (2 000 pièces à l’acceptation).` });
        }
        s.coins -= GUILD_JOIN_COST;
        s.guild = name; s.guildLeader = record.payload.leader; s.guildRole = 'member';
        s.guildTeam = normalizeGuildTeam(record.payload.guildTeam);
        await cancelGuildJoinRequests(offers, o => o.from_user === p.username);
        return doneLight({ message: `🏰 Tu as rejoint ${guildMotifById(record.payload.motif).icon} « ${name} » !` });
      }
      if (action === 'cancelRequest') {
        const o = offers.find(x => x.kind === 'guildjoin' && x.status === 'pending' &&
          x.from_user === p.username && (!name || x.to_user === name) && (!b.id || x.id === b.id));
        if (!o) return send(res, 400, { error: 'Aucune demande en attente pour cette guilde' });
        o.status = 'cancelled'; await putOffer(o);
        return doneLight({ message: `Demande pour « ${o.to_user} » annulée.` });
      }
      if (action === 'acceptRequest' || action === 'refuseRequest') {
        const err = requireManager();
        if (err) return send(res, 403, { error: err });
        const o = offers.find(x => x.kind === 'guildjoin' && x.status === 'pending' &&
          x.to_user === s.guild && (b.id ? x.id === b.id : x.from_user === String(b.username || '').trim()));
        if (!o) return send(res, 400, { error: 'Demande introuvable ou déjà traitée' });
        const applicant = players.find(x => x.username === o.from_user) || await getPlayer(o.from_user);
        if (applicant && isGameBanned(applicant)) return send(res, 400, { error: 'Demande introuvable ou déjà traitée' });
        if (action === 'refuseRequest') {
          o.status = 'refused'; await putOffer(o);
          return doneLight({ message: `Demande de ${applicant ? (applicant.state.displayName || applicant.username) : o.from_user} refusée.` });
        }
        if (!applicant) return send(res, 404, { error: 'Joueur introuvable' });
        if (applicant.state.guild) {
          o.status = 'cancelled'; await putOffer(o);
          return send(res, 409, { error: 'Ce joueur est déjà dans une guilde, demande annulée' });
        }
        if (guildBanOf(myRecord, applicant.username)) {
          o.status = 'cancelled'; await putOffer(o);
          return send(res, 403, { error: '🚫 Ce joueur est banni de ta guilde, demande annulée' });
        }
        if (applicant.state.coins < GUILD_JOIN_COST)
          return send(res, 400, { error: `Ce joueur n’a pas les 2 000 pièces d’entrée (il en a ${(applicant.state.coins || 0).toLocaleString('fr')})` });
        applicant.state.coins -= GUILD_JOIN_COST;
        applicant.state.guild = s.guild;
        applicant.state.guildLeader = myRecord.payload.leader;
        applicant.state.guildRole = 'member';
        applicant.state.guildTeam = normalizeGuildTeam(myRecord.payload.guildTeam);
        await putPlayer(applicant);
        o.status = 'accepted'; await putOffer(o);
        await cancelGuildJoinRequests(offers, x => x.from_user === applicant.username);
        return doneLight({ message: `✅ ${applicant.state.displayName || applicant.username} rejoint « ${s.guild} » !` });
      }
      if (action === 'setMotif') {
        const err = requireManager();
        if (err) return send(res, 403, { error: err });
        const motif = GUILD_MOTIFS.find(m => m.id === String(b.motif || ''));
        if (!motif) return send(res, 400, { error: 'Motif inconnu' });
        myRecord.payload.motif = motif.id;
        await saveGuildRecord(myRecord);
        return doneLight({ message: `${motif.icon} Motif de la guilde : ${motif.label}` });
      }
      if (action === 'setJoinMode') {
        const err = requireLeader();
        if (err) return send(res, 403, { error: err });
        const mode = GUILD_JOIN_MODES.find(m => m.id === String(b.joinMode || ''));
        if (!mode) return send(res, 400, { error: 'Mode d’adhésion inconnu (open, request ou closed)' });
        myRecord.payload.joinMode = mode.id;
        await saveGuildRecord(myRecord);
        if (mode.id === 'closed') await cancelGuildJoinRequests(offers, o => o.to_user === s.guild);
        return doneLight({ message: `${mode.icon} Guilde « ${s.guild} » : ${mode.label.toLowerCase()}. ${mode.desc}` });
      }
      if (action === 'appointDeputy' || action === 'removeDeputy') {
        const err = requireLeader();
        if (err) return send(res, 403, { error: err });
        const targetName = String(b.username || '').trim();
        const target = players.find(x => x.username === targetName) ||
          players.find(x => x.username.toLowerCase() === targetName.toLowerCase());
        if (!target || isGameBanned(target) || target.state.guild !== s.guild)
          return send(res, 404, { error: 'Ce joueur n’est pas membre de ta guilde' });
        if (target.username === p.username)
          return send(res, 400, { error: 'Tu es déjà le chef de la guilde' });
        const deputies = myRecord.payload.deputies || [];
        if (action === 'appointDeputy') {
          if (deputies.includes(target.username))
            return send(res, 409, { error: `${target.state.displayName || target.username} est déjà bras droit` });
          myRecord.payload.deputies = [...deputies, target.username];
          target.state.guildRole = 'deputy';
          await saveGuildRecord(myRecord);
          await putPlayer(target);
          return doneLight({ message: `🛡️ ${target.state.displayName || target.username} devient bras droit de « ${s.guild} » !` });
        }
        if (!deputies.includes(target.username))
          return send(res, 400, { error: `${target.state.displayName || target.username} n’est pas bras droit` });
        myRecord.payload.deputies = deputies.filter(u => u !== target.username);
        target.state.guildRole = 'member';
        await saveGuildRecord(myRecord);
        await putPlayer(target);
        return doneLight({ message: `${target.state.displayName || target.username} n’est plus bras droit.` });
      }
      if (action === 'kickMember' || action === 'kick' || action === 'expelMember' ||
          action === 'banMember' || action === 'guildBan') {
        const ban = action === 'banMember' || action === 'guildBan';
        if (!s.guild || !myRecord) return send(res, 403, { error: 'Tu n’es pas dans une guilde' });
        if (name && name !== s.guild) return send(res, 403, { error: 'Tu ne peux gérer que ta propre guilde' });
        const actorRole = guildRoleOf(myRecord, p.username);
        if (!['leader', 'deputy'].includes(actorRole))
          return send(res, 403, { error: ban ? 'Seuls le chef et les bras droits peuvent bannir un membre' : 'Seuls le chef et les bras droits peuvent expulser un membre' });
        const targetName = String(b.username || '').trim();
        if (!targetName) return send(res, 400, { error: 'Pseudo du membre manquant' });
        const target = players.find(x => x.username === targetName) ||
          players.find(x => x.username.toLowerCase() === targetName.toLowerCase());
        if (!target || isGameBanned(target) || target.state.guild !== s.guild)
          return send(res, 404, { error: 'Ce joueur n’est pas membre de ta guilde' });
        if (target.username === p.username)
          return send(res, 400, { error: ban ? 'Tu ne peux pas te bannir toi-même : utilise Quitter pour partir de la guilde' : 'Tu ne peux pas t’expulser toi-même : utilise Quitter pour partir de la guilde' });
        const targetRole = guildRoleOf(myRecord, target.username);
        if (targetRole === 'leader')
          return send(res, 403, { error: ban ? 'Personne ne peut bannir le chef de la guilde' : 'Personne ne peut expulser le chef de la guilde' });
        if (!canGuildKick(actorRole, targetRole))
          return send(res, 403, { error: ban ? 'Un bras droit ne peut bannir qu’un membre simple (pas un autre bras droit)' : 'Un bras droit ne peut expulser qu’un membre simple (pas un autre bras droit)' });
        const guildName = s.guild;
        const targetDisplay = target.state.displayName || target.username;
        const actorDisplay = s.displayName || p.username;
        /* Retrait complet : guilde, rôle, équipe GDG (ses cartes), chat
           (plus d’accès sans guilde), demandes en attente. */
        target.state.guild = null; target.state.guildLeader = null;
        target.state.guildRole = null; target.state.guildTeam = [];
        pushGuildNotice(target.state, ban ? 'guild-ban' : 'guild-kick', guildName, p.username,
          ban ? `🚫 Tu as été banni de la guilde « ${guildName} » par ${actorDisplay}. Tu ne peux plus la rejoindre ni demander à la rejoindre.`
              : `🚪 Tu as été expulsé de la guilde « ${guildName} » par ${actorDisplay}.`);
        myRecord.payload.deputies = (myRecord.payload.deputies || []).filter(u => u !== target.username);
        myRecord.payload.guildTeam = normalizeGuildTeam(myRecord.payload.guildTeam)
          .filter(pick => pick.owner !== target.username);
        if (ban) {
          myRecord.payload.banned = [
            ...normalizeGuildBanned(myRecord.payload.banned)
              .filter(x => x.username.toLowerCase() !== target.username.toLowerCase()),
            { username: target.username, displayName: targetDisplay, by: p.username, at: Date.now() }
          ];
        }
        s.guildTeam = myRecord.payload.guildTeam;
        await putPlayer(target);
        await saveGuildRecord(myRecord);
        await cancelGuildJoinRequests(offers, o => o.from_user === target.username && o.to_user === guildName);
        return doneLight({
          message: ban ? `🚫 ${targetDisplay} a été banni de « ${guildName} » : il ne pourra plus la rejoindre ni demander à la rejoindre.`
                       : `🚪 ${targetDisplay} a été expulsé de « ${guildName} ».`,
          kicked: target.username, bannedFromGuild: ban ? target.username : null
        });
      }
      if (action === 'unbanMember' || action === 'guildUnban') {
        const err = requireManager();
        if (err) return send(res, 403, { error: err });
        const targetName = String(b.username || '').trim();
        if (!targetName) return send(res, 400, { error: 'Pseudo du joueur à débannir manquant' });
        const banned = normalizeGuildBanned(myRecord.payload.banned);
        const entry = banned.find(x => x.username.toLowerCase() === targetName.toLowerCase());
        const entryPlayer = entry ? players.find(x => x.username === entry.username) : null;
        if (!entry || (entryPlayer && isGameBanned(entryPlayer))) return send(res, 404, { error: 'Ce joueur n’est pas banni de ta guilde' });
        myRecord.payload.banned = banned.filter(x => x !== entry);
        await saveGuildRecord(myRecord);
        return doneLight({ message: `✅ ${entry.displayName || entry.username} n’est plus banni de « ${s.guild} » : il peut de nouveau la rejoindre.`, unbannedFromGuild: entry.username });
      }
      if (action === 'leave') {
        if (!s.guild) return send(res, 400, { error: 'Tu n’es pas dans une guilde' });
        const message = await leaveGuildInternal(p, players, offers, records);
        return doneLight({ message: message || 'Tu as quitté ta guilde' });
      }
      return send(res, 400, { error: 'Action de guilde inconnue' });
    }
    if (url.pathname === '/api/guilds') {
      const m = await meta(p);
      return send(res, 200, { guilds: m.guilds, guildLeaderboard: m.guildLeaderboard, myGuild: m.myGuild, guildMotifs: GUILD_MOTIFS, guildJoinModes: GUILD_JOIN_MODES });
    }
    if (url.pathname === '/api/offers' && req.method === 'GET') {
      const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
      const { offers: a, records } = await syncGuilds(players);
      const bannedNames = bannedUsernameSet(players);
      const byName = new Map(visiblePlayers(players).map(x => [x.username, x]));
      return send(res, 200, { offers: a.filter(o => (o.kind === 'trade' || o.kind === 'duel' || !o.kind) && (o.from_user === p.username || o.to_user === p.username) && !bannedNames.has(o.from_user) && !bannedNames.has(o.to_user)).slice(0, 50).map(o => enrichOffer(o, byName, records)) });
    }
    if (url.pathname === '/api/offer') {
      const to = await getPlayer(String(b.to || '').trim());
      if (!to || isGameBanned(to)) return send(res, 404, { error: 'Joueur introuvable' });
      if (to.username === p.username) return send(res, 400, { error: 'Choisis un autre joueur' });
      const kind = b.kind === 'duel' ? 'duel' : 'trade';
      if (kind === 'trade') {
        if (!b.give || !(s.collection[b.give] > 0)) return send(res, 400, { error: 'Tu ne possèdes pas la carte proposée' });
        if (!b.want) return send(res, 400, { error: 'Choisis la carte que tu veux recevoir' });
        if (b.give === b.want) return send(res, 400, { error: 'Choisis deux cartes différentes' });
        if (!(to.state.collection[b.want] > 0)) return send(res, 400, { error: 'Ce joueur ne possède pas la carte demandée' });
        const existing = await getOffers();
        if (existing.some(o => o.kind === 'trade' && o.status === 'pending' && o.from_user === p.username && o.to_user === to.username &&
          o.payload && o.payload.give === b.give && o.payload.want === b.want))
          return send(res, 409, { error: 'Cette proposition d’échange est déjà en attente' });
      }
      const o = { id: crypto.randomUUID(), from_user: p.username, to_user: to.username, kind, payload: { give: b.give || null, want: b.want || null }, status: 'pending', created_at: new Date().toISOString() };
      await putOffer(o);
      const byName = new Map([[p.username, p], [to.username, to]]);
      return doneLight({ offer: enrichOffer(o, byName, null), message: o.kind === 'duel' ? '⚔️ Défi envoyé !' : '🔁 Proposition d’échange envoyée !' });
    }
    if (url.pathname === '/api/offer/respond') {
      const a = await getOffers();
      const o = a.find(x => x.id === b.id);
      if (!o || o.to_user !== p.username || o.status !== 'pending') return send(res, 400, { error: 'Offre invalide' });
      const from = await getPlayer(o.from_user);
      if (from && isGameBanned(from)) return send(res, 400, { error: 'Offre invalide' });
      if (b.accept && from) {
        if (o.kind === 'trade') {
          if (!(from.state.collection[o.payload.give] > 0 && s.collection[o.payload.want] > 0)) return send(res, 400, { error: 'Cartes indisponibles' });
          from.state.collection[o.payload.give]--; s.collection[o.payload.give] = (s.collection[o.payload.give] || 0) + 1;
          s.collection[o.payload.want]--; from.state.collection[o.payload.want] = (from.state.collection[o.payload.want] || 0) + 1;
          s.trades = (s.trades || 0) + 1; from.state.trades = (from.state.trades || 0) + 1;
          progress(p, 'trade', 1, events);
          const fe = []; progress(from, 'trade', 1, fe); checkAchievements(from, fe);
          o.payload.result = 'Échange accepté';
        } else {
          const power = st => (st.team || []).reduce((acc, id) => acc + rank(byId.get(id)?.rarity) * 20 + (byId.get(id)?.hp || 50), 0);
          const win = power(s) >= power(from.state);
          const winner = win ? p : from, loser = win ? from : p;
          winner.state.coins += 200; winner.state.season += 25; winner.state.duelsWon = (winner.state.duelsWon || 0) + 1;
          loser.state.season += 5; loser.state.duelsLost = (loser.state.duelsLost || 0) + 1;
          if (win) progress(p, 'duel', 1, events); else { const fe = []; progress(from, 'duel', 1, fe); checkAchievements(from, fe); }
          /* Duel d'arène : aucun point de guilde, seules les guerres entre guildes comptent. */
          o.payload.result = winner.username + ' gagne le duel (+200 pièces)';
        }
        await putPlayer(from);
      }
      o.status = b.accept ? 'accepted' : 'refused';
      await putOffer(o);
      checkAchievements(p, events);
      return doneLight({ offer: o, events, message: o.payload.result || (b.accept ? 'Accepté' : 'Refusé') });
    }
    if (url.pathname === '/api/tutorial/complete') {
      // Récompense de fin de tutoriel : 1 booster 30e Anniversaire, une seule fois par compte.
      if (s.tutorialRewardClaimed) return done({ tutorialReward: false, message: 'Tutoriel terminé ! La récompense a déjà été reçue sur ce compte.' });
      s.tutorialRewardClaimed = true;
      s.packs['30th'] = (s.packs['30th'] || 0) + 1;
      return done({ tutorialReward: true, message: '🎉 Tutoriel terminé : +1 booster 30e Anniversaire dans ton sac !' });
    }
    if (url.pathname === '/api/pass/buy') {
      await ensurePlusPass(p); /* Glyphonyx+ : premium déjà offert, jamais à payer */
      const { pass } = ensurePass(s);
      if (pass.premium) return send(res, 409, { error: 'Tu as déjà le Pass premium de cette saison' });
      if (s.coins < PASS_PRICE) return send(res, 400, { error: `Pass premium : ${PASS_PRICE.toLocaleString('fr')} pièces (tu en as ${s.coins.toLocaleString('fr')})` });
      s.coins -= PASS_PRICE; pass.premium = true; pass.premiumSource = 'paid';
      return done({ message: '🔥 Pass premium activé ! Toutes les récompenses premium déjà atteintes sont réclamables.' });
    }
    if (url.pathname === '/api/pass/claim-all') {
      await ensurePlusPass(p); /* Glyphonyx+ : premium + 1 000 points avant de tout récupérer */
      /* Tout récupérer : d'abord les quêtes terminées (leurs points
         peuvent débloquer de nouveaux niveaux), puis toutes les
         récompenses atteintes et pas encore réclamées, gratuites et
         premium si le pass premium est actif. Chaque élément est
         verrouillé avant d'être accordé : si un seul est déjà en cours
         de réclamation ailleurs, on annule tout (rollback des verrous
         pris) plutôt que d'écraser l'état de l'autre requête. */
      const { season, pass } = ensurePass(s);
      const quests = passAvailableQuests(season).filter(q =>
        !pass.claimedQuests.includes(q.id) && (pass.questProgress[q.id] || 0) >= q.target);
      const pointsAfterQuests = pass.points + quests.length * PASS_QUEST_POINTS;
      const rewards = [];
      for (let level = 1; level <= PASS_LEVELS; level++) {
        if (pointsAfterQuests < level * PASS_POINTS_PER_LEVEL) break;
        for (const track of ['free', 'premium']) {
          if (track === 'premium' && !pass.premium) continue;
          const claimedList = track === 'free' ? pass.claimedFree : pass.claimedPremium;
          if (claimedList.includes(level)) continue;
          const r = passReward(level, track, season);
          if (r) rewards.push({ level, track, reward: r });
        }
      }
      if (!quests.length && !rewards.length)
        return send(res, 409, { error: 'Rien à récupérer dans le pass pour le moment 🎁' });
      const locks = [];
      try {
        for (const q of quests) {
          const id = await lockPassClaim(p, season, 'quest:' + q.id);
          if (!id) throw Object.assign(new Error('conflit'), { passClaimConflict: true });
          locks.push(id);
        }
        for (const { level, track } of rewards) {
          const id = await lockPassClaim(p, season, `reward:${track}:${level}`);
          if (!id) throw Object.assign(new Error('conflit'), { passClaimConflict: true });
          locks.push(id);
        }
      } catch (e) {
        for (const id of locks) { try { await deleteOffer(id); } catch {} }
        if (e.passClaimConflict)
          return send(res, 409, { error: 'Récupération déjà en cours ou déjà faite, actualise le pass 🎁' });
        throw e;
      }
      const summary = {
        questsClaimed: 0, questPoints: 0, rewardsClaimed: 0,
        coins: 0, packCount: 0, packs: [], cards: [], titles: [],
        rewardLevels: [], pointsBefore: pass.points, pointsAfter: pass.points,
        levelBefore: passLevel(pass.points), levelAfter: passLevel(pass.points)
      };
      const packMap = new Map();
      for (const q of quests) {
        pass.claimedQuests.push(q.id);
        pass.points += PASS_QUEST_POINTS;
        summary.questsClaimed++; summary.questPoints += PASS_QUEST_POINTS;
      }
      for (const { level, track, reward: r } of rewards) {
        (track === 'free' ? pass.claimedFree : pass.claimedPremium).push(level);
        summary.rewardsClaimed++;
        summary.rewardLevels.push({ level, track });
        summary.coins += r.coins || 0;
        for (const pk of r.packs || []) {
          summary.packCount += pk.qty;
          packMap.set(pk.setId, (packMap.get(pk.setId) || 0) + pk.qty);
        }
        if (r.cardId && byId.has(r.cardId)) summary.cards.push(publicCard(byId.get(r.cardId)));
        if (r.titleId) {
          const t = titleById(r.titleId);
          summary.titles.push(t ? { id: t.id, label: t.label, icon: t.icon } : { id: r.titleId, label: r.titleId, icon: '🏷️' });
        }
        grantPassReward(p, level, track, events);
      }
      summary.packs = [...packMap.entries()].map(([setId, qty]) => ({
        setId, qty, setName: SETS.find(x => x.id === setId)?.name || setId
      }));
      summary.pointsAfter = pass.points;
      summary.levelAfter = passLevel(pass.points);
      checkAchievements(p, events);
      return done({ message: passClaimAllMessage(summary), passClaimSummary: summary });
    }
    if (url.pathname === '/api/pass/claim-quest') {
      const { season, pass } = ensurePass(s);
      const q = passAvailableQuests(season).find(x => x.id === String(b.questId || ''));
      if (!q) return send(res, 404, { error: 'Quête de pass introuvable ou pas encore disponible' });
      if (pass.claimedQuests.includes(q.id)) return send(res, 409, { error: 'Points déjà réclamés pour cette quête' });
      if ((pass.questProgress[q.id] || 0) < q.target)
        return send(res, 400, { error: `Quête pas terminée : ${pass.questProgress[q.id] || 0} / ${q.target}` });
      if (!await lockPassClaim(p, season, 'quest:' + q.id))
        return send(res, 409, { error: 'Points déjà réclamés ou en cours de réclamation pour cette quête' });
      pass.claimedQuests.push(q.id);
      const before = passLevel(pass.points);
      pass.points += PASS_QUEST_POINTS;
      const after = passLevel(pass.points);
      return done({ message: `🔥 +${PASS_QUEST_POINTS} points de pass (${pass.points} au total)${after > before ? ` — niveau ${after} atteint !` : ''}` });
    }
    if (url.pathname === '/api/pass/claim') {
      await ensurePlusPass(p); /* Glyphonyx+ : premium offert avant réclamation premium */
      const { season, pass } = ensurePass(s);
      const level = Math.floor(+b.level || 0);
      const track = b.track === 'premium' ? 'premium' : b.track === 'free' ? 'free' : null;
      if (!track) return send(res, 400, { error: 'Voie inconnue (free ou premium)' });
      if (!Number.isInteger(level) || level < 1 || level > PASS_LEVELS)
        return send(res, 400, { error: `Niveau invalide (1 à ${PASS_LEVELS})` });
      if (track === 'premium' && !pass.premium)
        return send(res, 403, { error: `Récompense premium verrouillée : achète le Pass premium (${PASS_PRICE.toLocaleString('fr')} pièces) pour la réclamer` });
      if (pass.points < level * PASS_POINTS_PER_LEVEL)
        return send(res, 400, { error: `Niveau ${level} pas encore atteint : ${pass.points} / ${level * PASS_POINTS_PER_LEVEL} points` });
      const claimedList = track === 'free' ? pass.claimedFree : pass.claimedPremium;
      if (claimedList.includes(level)) return send(res, 409, { error: 'Récompense déjà réclamée' });
      if (track === 'free' && level % 2 !== 0)
        return send(res, 400, { error: 'Pas de récompense gratuite à ce niveau : la voie gratuite donne une récompense tous les deux niveaux (niveaux pairs)' });
      if (!await lockPassClaim(p, season, `reward:${track}:${level}`))
        return send(res, 409, { error: 'Récompense déjà réclamée ou en cours de réclamation' });
      claimedList.push(level);
      const label = grantPassReward(p, level, track, events);
      checkAchievements(p, events);
      return done({ message: `🎁 Pass niveau ${level} (${track === 'free' ? 'gratuit' : 'premium'}) : ${label}` });
    }
    if (url.pathname === '/api/profile') {
      const name = String(b.displayName || '').trim().slice(0, 24);
      if (name.length < 2) return send(res, 400, { error: 'Nom affiché : 2 caractères minimum' });
      s.displayName = name;
      return doneLight({ message: 'Nom affiché mis à jour', displayName: name });
    }
    if (url.pathname === '/api/reset') {
      if (authOf(p).hasPassword !== false) {
        if (hash(String(b.password || ''), p.salt) !== p.pass_hash) return send(res, 403, { error: 'Mot de passe incorrect' });
      } else if (b.confirmDiscordReset !== true) {
        return send(res, 403, { error: 'Confirme la réinitialisation de ton compte Discord.' });
      }
      if (s.guild) {
        const players = (await getPlayers()).map(x => x.username === p.username ? p : x);
        const { offers, records } = await syncGuilds(players);
        await leaveGuildInternal(p, players, offers, records);
      }
      const keep = { avatar: s.avatar, frameBg: frameBgOf(s), auth: normalizeAuthState(s), friends: s.friends, lastSeen: Date.now(), tutorialRewardClaimed: s.tutorialRewardClaimed === true, holidayGift: s.holidayGift || null, newYearGift: s.newYearGift || null, globalChatRulesAcceptedAt: s.globalChatRulesAcceptedAt || 0, pass: s.pass, ban: s.ban || null, glyphonyxPlus: s.glyphonyxPlus || null, guildNotices: s.guildNotices || [],
        ...(s.title === 'admin' ? { title: 'admin', unlockedTitles: ['none', 'debutant'] } : {}) };
      p.state = newState(); p.state.displayName = p.username;
      Object.assign(p.state, keep);
      return done({ message: 'Compte réinitialisé, nouvelle partie !' });
    }
    if (url.pathname === '/api/admin/verify') {
      if (!process.env.ADMIN_CODE || String(b.code || '') !== process.env.ADMIN_CODE) return send(res, 403, { error: 'Code ADM incorrect' });
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/admin') {
      if (!process.env.ADMIN_CODE || String(b.code || '') !== process.env.ADMIN_CODE) return send(res, 403, { error: 'Code ADM incorrect' });
      const amount = Math.floor(+b.amount || 0);
      /* Recherche de joueurs pour l'autocomplétion du destinataire ADM. */
      if (b.action === 'players') {
        const q = String(b.q || '').trim().toLowerCase();
        const players = await getPlayers();
        const found = visiblePlayers(players)
          .filter(x => !q || x.username.toLowerCase().includes(q) || String(x.state.displayName || '').toLowerCase().includes(q))
          .sort((a, c) => {
            const rankOf = x => x.username.toLowerCase() === q ? 0 : x.username.toLowerCase().startsWith(q) ? 1 : 2;
            return (rankOf(a) - rankOf(c)) || ((isOnline(c) ? 1 : 0) - (isOnline(a) ? 1 : 0)) || a.username.localeCompare(c.username, 'fr');
          })
          .slice(0, 20)
          .map(x => ({ username: x.username, displayName: x.state.displayName || x.username, avatar: x.state.avatar || 'pikachu', title: titleSummary(x.state), online: isOnline(x), guild: x.state.guild || null, ban: gameBanView(x), gameAdmin: isGameAdminUsername(x.username), glyphonyxPlus: glyphonyxPlusView(x) }));
        return send(res, 200, { players: found });
      }
      if (b.action === 'stats') {
        const players = await getPlayers();
        return send(res, 200, { stats: { banned: players.filter(x => activeGameBan(x.state)).length, players: players.length, coins: players.reduce((a, x) => a + (x.state.coins || 0), 0), opened: players.reduce((a, x) => a + (x.state.opened || 0), 0), packs: players.reduce((a, x) => a + Object.values(x.state.packs || {}).reduce((u, n) => u + n, 0), 0) } });
      }
      /* Bannissement du JEU : liste, bannir (raison + durée ou définitif),
         débannir. Le banni ne peut ni se connecter ni jouer (vérifié à la
         connexion et sur toutes les routes authentifiées). */
      if (b.action === 'bannedPlayers' || b.action === 'banList') {
        return send(res, 200, { bannedPlayers: await bannedPlayersView() });
      }
      if (b.action === 'banPlayer' || b.action === 'unbanPlayer') {
        const banName = String(b.username || b.target || '').trim().slice(0, 24);
        if (!banName) return send(res, 400, { error: 'Entre le pseudo du joueur' });
        let banTarget = await getPlayer(banName);
        if (!banTarget) {
          const players = await getPlayers();
          banTarget = players.find(x => x.username.toLowerCase() === banName.toLowerCase()) || null;
        }
        if (!banTarget) return send(res, 404, { error: `Joueur introuvable : ${banName}` });
        const banDisplay = banTarget.state.displayName || banTarget.username;
        if (b.action === 'unbanPlayer') {
          if (!activeGameBan(banTarget.state))
            return send(res, 400, { error: `${banDisplay} n’est pas banni du jeu` });
          banTarget.state.ban = null;
          await putPlayer(banTarget);
          return done({ message: `✅ ${banDisplay} (@${banTarget.username}) n’est plus banni du jeu : il peut se reconnecter.`, bannedPlayers: await bannedPlayersView() });
        }
        if (banTarget.username === p.username)
          return send(res, 400, { error: 'Tu ne peux pas te bannir toi-même du jeu' });
        const reason = String(b.reason || '').trim().slice(0, 200);
        let until = null;
        if (b.permanent === true || b.duration === 'permanent' || b.durationHours === 'permanent') until = null;
        else if (Number.isFinite(+b.until) && +b.until > Date.now()) until = Math.floor(+b.until);
        else {
          const hours = Number(b.durationHours ?? b.hours ?? (Number.isFinite(+b.days) ? +b.days * 24 : NaN));
          if (!Number.isFinite(hours) || hours <= 0)
            return send(res, 400, { error: 'Choisis une durée de bannissement (en heures) ou définitif' });
          if (hours > 24 * 366) return send(res, 400, { error: 'Durée maximale : 1 an (ou définitif)' });
          until = Date.now() + Math.round(hours * 3600e3);
        }
        const wasBanned = !!activeGameBan(banTarget.state);
        banTarget.state.ban = { reason, until, at: Date.now(), by: p.username };
        /* Ses cartes sortent de l'équipe GDG de sa guilde : un banni ne joue
           plus, même indirectement. Il garde sa guilde et sa collection. */
        if (banTarget.state.guild) {
          const players = (await getPlayers()).map(x => x.username === banTarget.username ? banTarget : x.username === p.username ? p : x);
          const { records } = await syncGuilds(players);
          const record = records.get(banTarget.state.guild);
          if (record && normalizeGuildTeam(record.payload.guildTeam).some(pick => pick.owner === banTarget.username)) {
            record.payload.guildTeam = normalizeGuildTeam(record.payload.guildTeam)
              .filter(pick => pick.owner !== banTarget.username);
            await saveGuildRecord(record);
          }
          banTarget.state.guildTeam = record ? normalizeGuildTeam(record.payload.guildTeam) : [];
        }
        await putPlayer(banTarget);
        const untilLabel = until
          ? `jusqu’au ${new Date(until).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`
          : 'définitivement';
        return done({
          message: `🚫 ${banDisplay} (@${banTarget.username}) ${wasBanned ? 'reste banni' : 'est banni'} du jeu ${untilLabel}.${reason ? ' Raison : ' + reason : ''}`,
          bannedPlayers: await bannedPlayersView()
        });
      }
      /* Modération du chat global : suppression d'un message (il reste
         en base marqué deleted, invisible pour tout le monde). */
      if (b.action === 'deleteGlobalChat' || b.action === 'chatDelete' || b.action === 'deleteChatMessage') {
        const msgId = String(b.id || b.messageId || '').trim();
        if (!msgId) return send(res, 400, { error: 'Message introuvable' });
        const offers = await getOffers();
        const msg = offers.find(o => o.id === msgId && o.kind === 'globalchat' && o.status !== 'deleted');
        if (!msg) return send(res, 404, { error: 'Message introuvable ou déjà supprimé' });
        msg.status = 'deleted';
        msg.payload = { ...(msg.payload || {}), deleted: true, deletedBy: p.username, deletedAt: Date.now() };
        await putOffer(msg);
        return send(res, 200, { message: '🗑️ Message du chat global supprimé', ...(await globalChatPayload(p)) });
      }
      /* Thème global du jeu pour tous les joueurs : Noël / Nouvel An /
         Normal, persisté serveur, visible dès le prochain rafraîchissement
         (et tout de suite pour l'ADM via la réponse). */
      if (b.action === 'setTheme' || b.action === 'theme') {
        const theme = String(b.theme || '').trim().toLowerCase();
        if (!GAME_THEMES.includes(theme)) return send(res, 400, { error: 'Thème inconnu : choisis un thème dans la liste ADM' });
        await setGameTheme(theme, p.username);
        return done({ theme, message: `🎨 Thème du jeu : ${GAME_THEME_LABELS[theme]} pour tous les joueurs !` });
      }
      /* Calendrier simulé (test du cadeau du Nouvel An) : avancer la date
         pour son propre compte seulement, ou revenir à la date normale.
         Persisté serveur dans gamesettings, protégé par le code ADM. */
      if (b.action === 'setSimulatedDate' || b.action === 'simulateDate' || b.action === 'clearSimulatedDate' || b.action === 'resetCalendar') {
        const clearing = b.action === 'clearSimulatedDate' || b.action === 'resetCalendar' || !b.date;
        if (!clearing && !validDateKey(b.date))
          return send(res, 400, { error: 'Date invalide : choisis une vraie date (AAAA-MM-JJ)' });
        const settings = await saveGameSettings(
          clearing ? { simulatedDate: null, simulatedBy: null }
                   : { simulatedDate: String(b.date), simulatedBy: p.username },
          p.username);
        const cal = calendarView(p.username, settings);
        return done({
          calendar: cal, newYearGift: newYearGiftView(s, p.username, settings),
          message: clearing
            ? `📅 Calendrier revenu à la date normale (${cal.realDate})`
            : `📅 Date simulée pour ton compte : ${cal.simulatedDate} (les autres joueurs restent à la vraie date)`
        });
      }
      /* Boîte cadeaux : envoi à un joueur ou à tous + historique ADM.
         Le cadeau n'est appliqué qu'à l'acceptation par le joueur. */
      if (b.action === 'giftHistory' || b.action === 'mailboxHistory') {
        const players = await getPlayers();
        const offers = await getOffers();
        return send(res, 200, { giftHistory: adminGiftHistoryView(offers, new Map(players.map(x => [x.username, x]))) });
      }
      if (b.action === 'sendGift' || b.action === 'mailGift' || b.action === 'gift') {
        const audience = b.audience === 'all' || b.all === true || b.toAll === true ? 'all' : 'one';
        const title = String(b.title || '🎁 Cadeau Glyphonyx').trim().slice(0, 100) || '🎁 Cadeau Glyphonyx';
        const message = String(b.message || '').trim().slice(0, 500);
        const rewards = normalizeMailRewards(b.rewards || b);
        const hasReward = !!(rewards.coins || rewards.packs.length || rewards.cards.length ||
          rewards.passPremium || rewards.passPoints || rewards.titleId);
        if (!hasReward && !message)
          return send(res, 400, { error: 'Choisis au moins une récompense ou écris un message' });
        let recipients;
        if (audience === 'all') {
          recipients = visiblePlayers(await getPlayers());
          if (!recipients.length) return send(res, 400, { error: 'Aucun joueur à qui envoyer le cadeau' });
        } else {
          const name = String(b.target || b.targetUsername || b.recipient || '').trim().slice(0, 24);
          let recipient = p;
          if (name && name !== p.username) {
            recipient = await getPlayer(name);
            if (!recipient) {
              const players = await getPlayers();
              recipient = players.find(x => x.username.toLowerCase() === name.toLowerCase()) || null;
            }
            if (!recipient || isGameBanned(recipient))
              return send(res, 404, { error: `Joueur introuvable : ${name}` });
          }
          recipients = [recipient];
        }
        const batchId = crypto.randomUUID();
        const sentAt = Date.now();
        const label = mailRewardsLabel(rewards);
        for (const recipient of recipients) {
          await putOffer({
            id: crypto.randomUUID(),
            from_user: p.username,
            to_user: recipient.username,
            kind: MAIL_GIFT_KIND,
            status: 'pending',
            payload: {
              title, message, rewards, label, audience, batchId, sentAt,
              fromDisplayName: s.displayName || p.username,
              toDisplayName: recipient.state.displayName || recipient.username,
              readAt: null, claimedAt: null
            },
            created_at: new Date(sentAt).toISOString()
          });
        }
        const players = await getPlayers();
        const offers = await getOffers();
        const who = audience === 'all'
          ? `tous les joueurs (${recipients.length})`
          : `${recipients[0].state.displayName || recipients[0].username} (@${recipients[0].username})`;
        return done({
          message: `📬 Cadeau envoyé à ${who} : ${label}. Il devra l’accepter dans sa boîte notifications.`,
          giftSent: { audience, recipients: recipients.length, batchId, label },
          giftHistory: adminGiftHistoryView(offers, new Map(players.map(x => [x.username, x])))
        });
      }
      /* Destinataire : vide (ou son propre pseudo) = moi-même, par défaut.
         Sinon, le don est appliqué à l'état sauvegardé de ce joueur. */
      const targetName = String(b.target || b.targetUsername || b.recipient || '').trim().slice(0, 24);
      let target = p;
      if (targetName && targetName !== p.username) {
        target = await getPlayer(targetName);
        if (!target) {
          const players = await getPlayers();
          target = players.find(x => x.username.toLowerCase() === targetName.toLowerCase()) || null;
        }
        if (!target || isGameBanned(target)) return send(res, 404, { error: `Joueur introuvable : ${targetName}` });
      }
      const ts = target.state, self = target.username === p.username;
      const who = self ? 'toi-même' : (ts.displayName || target.username);
      const targetEvents = self ? events : [];
      let gift = '';
      if (b.action === 'coins') {
        if (!amount) return send(res, 400, { error: 'Entre un nombre de pièces' });
        ts.coins = Math.max(0, ts.coins + amount);
        gift = `${amount > 0 ? '+' : ''}${amount.toLocaleString('fr')} pièces`;
      }
      else if (b.action === 'packs') {
        const k = String(b.setId || '');
        if (!COMPLETE_IDS.has(k.split('|')[0])) return send(res, 400, { error: 'Extension non disponible' });
        if (!amount) return send(res, 400, { error: 'Entre une quantité de boosters' });
        ts.packs[k] = Math.max(0, (ts.packs[k] || 0) + amount);
        if (!ts.packs[k]) delete ts.packs[k];
        const setName = SETS.find(x => x.id === k.split('|')[0])?.name || k;
        gift = `${amount > 0 ? '+' : ''}${amount} booster${Math.abs(amount) > 1 ? 's' : ''} ${setName}${k.includes('|') ? ' (' + k.split('|')[1] + ')' : ''}`;
      }
      else if (b.action === 'card') {
        if (!byId.has(b.cardId)) return send(res, 400, { error: 'Carte inconnue' });
        const qty = Math.max(1, Math.min(100, amount || 1));
        const card = byId.get(b.cardId);
        addCards(target, Array.from({ length: qty }, () => card), targetEvents);
        gift = `${qty} × ${card.name}${card.setName ? ' (' + card.setName + ')' : ''}`;
      }
      else if (b.action === 'discount') {
        ts.discount = Math.max(0, Math.min(90, amount));
        gift = `remise boutique de ${ts.discount} %`;
      }
      else if (b.action === 'event') {
        const kinds = { shiny: ['🌟 Pluie de Chromatiques', 'Chances Chromatique ×2'], coins: ['💰 Ruée vers l’or', 'Pièces du quotidien ×2'], packs: ['🎁 Boosters offerts', '+1 booster par quotidien'] };
        if (!kinds[b.kind]) { ts.event = null; gift = 'événement retiré'; }
        else {
          const hours = Math.max(1, Math.min(168, +b.hours || 24));
          ts.event = { kind: b.kind, label: kinds[b.kind][0], desc: kinds[b.kind][1], until: Date.now() + hours * 3600e3 };
          gift = `événement ${kinds[b.kind][0]} (${hours} h)`;
        }
      }
      else if (b.action === 'title') {
        const t = titleById(b.titleId || b.title);
        if (!t) return send(res, 400, { error: 'Titre inconnu' });
        refreshTitleUnlocks(ts);
        ts.title = t.id;
        /* Un titre normal attribué par l'ADM reste rééquipable depuis le Profil ;
           le titre Admin, lui, ne se rééquipe que depuis ce panneau. */
        if (!t.adminOnly && !ts.unlockedTitles.includes(t.id)) ts.unlockedTitles.push(t.id);
        gift = t.id === 'none' ? 'titre retiré' : `titre ${t.icon} ${t.label}`;
      }
      else if (b.action === 'glyphonyxPlus' || b.action === 'plus' || b.action === 'unlockPlus') {
        const enabled = b.enabled !== false && b.unlocked !== false && b.grant !== false;
        /* Les marqueurs quotidien/hebdo sont conservés au reverrouillage
           comme au redéblocage : pas de double récompense en basculant. */
        ts.glyphonyxPlus = enabled
          ? { ...ts.glyphonyxPlus, unlocked: true, grantedAt: Date.now(), grantedBy: p.username }
          : { ...ts.glyphonyxPlus, unlocked: false, grantedAt: null, grantedBy: null };
        /* Pass premium + 1 000 points offerts dès le déblocage
           (marqueur conservé : reverrouiller/redébloquer ne redonne rien). */
        if (enabled) await ensurePlusPass(target);
        gift = enabled ? '👑 Glyphonyx+ débloqué (test, sans paiement) + Pass premium et 1 000 points de pass offerts'
          : '🔒 Glyphonyx+ reverrouillé' + (isGameAdminUsername(target.username) ? ' (admin : accès direct conservé)' : '');
      }
      else if (b.action === 'resetTimers') { ts.lastDaily = 0; ts.lastDraw = 0; gift = 'délais quotidien et pioche réinitialisés'; }
      else return send(res, 400, { error: 'Commande ADM inconnue' });
      checkAchievements(target, targetEvents);
      if (!self) await putPlayer(target);
      return done({
        message: self ? `🛠️ ADM pour toi-même : ${gift}` : `🎁 Don ADM à ${who} (@${target.username}) : ${gift}`,
        adminTarget: { username: target.username, displayName: ts.displayName || target.username, self },
        ...(self ? {} : { targetEvents })
      });
    }
    return send(res, 404, { error: 'Route inconnue' });
  } catch (e) {
    return send(res, e.status || 500, { error: e.message || 'Erreur serveur' });
  }
});
/* Pas d'ajout des extensions API hors catalogue : ce sont surtout des promos/kits
   sans scans, retirés de la boutique à la demande de Nyx. */
if (require.main === module) server.listen(PORT, () => console.log('Glyphonyx en ligne sur', PORT, 'supabase', !!SB));
module.exports = server;
