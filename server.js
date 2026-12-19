'use strict';
/* Princyx — jeu TCG en ligne (fangame non officiel et gratuit).
   Comptes pseudo+mot de passe, état joueur dans Supabase (players/offers),
   économie et tirages côté serveur. Aucun secret dans ce fichier :
   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY) et
   ADMIN_CODE viennent uniquement des variables d'environnement. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, ROOT = __dirname;
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog.json'), 'utf8'));
let SETS = catalog.sets.slice();
const CARDS = catalog.cards;
const byId = new Map(), bySet = new Map();
for (const c of CARDS) { byId.set(c.id, c); if (!bySet.has(c.setId)) bySet.set(c.setId, []); bySet.get(c.setId).push(c); }
const SB = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const localFile = path.join(ROOT, 'data/local-db.json');
let local = { players: [], offers: [] };
try { local = JSON.parse(fs.readFileSync(localFile, 'utf8')); } catch {}
const saveLocal = () => { if (!SB) { try { fs.writeFileSync(localFile, JSON.stringify(local)); } catch {} } };

async function sb(table, method = 'GET', body, query = '') {
  const r = await fetch(`${SB}/rest/v1/${table}${query}`, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation,resolution=merge-duplicates' },
    body: body ? JSON.stringify(body) : undefined
  });
  const t = await r.text();
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : [];
}
async function getPlayers() { const a = SB ? await sb('players', 'GET', null, '?select=*') : local.players; a.forEach(p => migrate(p)); return a; }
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
async function getOffers() { return SB ? sb('offers', 'GET', null, '?select=*&order=created_at.desc') : local.offers; }
async function putOffer(o) {
  if (SB) { const a = await sb('offers', 'POST', o, '?on_conflict=id'); return a[0]; }
  const i = local.offers.findIndex(x => x.id === o.id); i < 0 ? local.offers.unshift(o) : local.offers[i] = o; saveLocal(); return o;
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

/* ---------- Règles du jeu (V3) ---------- */
const TYPES = ['Feu', 'Eau', 'Plante', 'Électrique', 'Psy', 'Combat', 'Obscurité', 'Métal', 'Dragon', 'Fée', 'Incolore'];
const SELL = [5, 12, 30, 80, 250, 600, 1500, 4000];
const SEASON_PTS = [1, 2, 5, 12, 30, 70, 150, 300];
const PITY_AT = 25;
const PRICE = 400, PRICE_TYPED = 500;
const GRADES = [[0, 'Débutant'], [500, 'Collectionneur'], [2000, 'Chasseur de rares'], [6000, 'Expert TCG'], [15000, 'Maître collectionneur'], [40000, 'Légende Princyx']];

function rank(r = '') {
  r = String(r).toLowerCase();
  if (r.includes('hyper') || r.includes('secr')) return 7;
  if (r.includes('illustration spéciale') || r.includes('chromatique') || r.includes('shiny') || r.includes('radieux') || r.includes('rainbow')) return 6;
  if (r.includes('ultra') || r.includes('illustration') || r.includes('magnifique') || r.includes('high-tech') || r.includes('légende')) return 5;
  if (r.includes('double') || r.includes(' ex') || r.endsWith('ex') || r.includes(' v') || r.includes('vmax') || r.includes('vstar') || r.includes('prime') || r.includes('lv.x')) return 4;
  if (r.includes('holo')) return 3;
  if (r.includes('rare')) return 2;
  if (r.includes('peu')) return 1;
  return 0;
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
const typeOfDay = () => TYPES[new Date().getDate() % TYPES.length];

/* ---------- État joueur + migration douce ---------- */
function newState() {
  return {
    coins: 300, packs: {}, collection: {}, wishlist: [], lastDaily: 0, streak: 0, lastDraw: 0,
    opened: 0, team: [], guild: null, season: 0, seasonKey: monthKey(), discount: 0, event: null,
    pity: 0, displayName: '', duelsWon: 0, duelsLost: 0, trades: 0, draws: 0, questsDone: 0,
    quests: { date: dayKey(), week: weekKey(), progress: {}, weeklyProgress: 0, claimed: [] },
    achievements: [], albumRewards: {}, bestPull: null, pulls: [],
    stats: { bestRank: 0, wishesGranted: 0 }
  };
}
function migrate(p) {
  if (!p.state || typeof p.state !== 'object') p.state = newState();
  const d = newState(), s = p.state;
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
  if (!Array.isArray(s.pulls)) s.pulls = [];
  if (!s.albumRewards || typeof s.albumRewards !== 'object') s.albumRewards = {};
  if (!s.packs || typeof s.packs !== 'object') s.packs = {};
  if (!s.collection || typeof s.collection !== 'object') s.collection = {};
  // Nouvelle saison mensuelle : les points repartent à zéro.
  if (s.seasonKey !== monthKey()) { s.seasonKey = monthKey(); s.season = 0; }
  // Quêtes du jour / de la semaine.
  if (s.quests.date !== dayKey()) { s.quests.date = dayKey(); s.quests.progress = {}; s.quests.claimed = s.quests.claimed.filter(id => id.startsWith('w_')); }
  if (s.quests.week !== weekKey()) { s.quests.week = weekKey(); s.quests.weeklyProgress = 0; s.quests.claimed = s.quests.claimed.filter(id => !id.startsWith('w_')); }
  if (s.event && s.event.until && Date.now() > s.event.until) s.event = null;
  return p;
}
function priceFor(s, typed) {
  let price = typed ? PRICE_TYPED : PRICE;
  if (isWeekend()) price *= 0.8;
  if (s.discount) price *= 1 - Math.min(90, Math.max(0, s.discount)) / 100;
  return Math.round(price);
}
function eventsList(s) {
  const ev = [];
  if (isWeekend()) ev.push({ label: 'Week-end Chromatique', desc: 'Chances Chromatique / Radieux ×2 et boutique −20 % tout le week-end.' });
  ev.push({ label: 'Type du jour : ' + typeOfDay(), desc: 'Le quotidien offre un booster ' + typeOfDay() + ' en plus.' });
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
async function meta(p) {
  const s = p.state;
  const players = await getPlayers().catch(() => [p]);
  const leaderboard = players.map(x => ({
    username: x.username, displayName: x.state.displayName || x.username,
    score: score(x.state), season: x.state.season || 0, cards: distinct(x.state), guild: x.state.guild || null
  })).sort((a, b) => b.score - a.score).slice(0, 100);
  const seasonBoard = leaderboard.slice().sort((a, b) => b.season - a.season);
  const guildMap = {};
  for (const x of players) if (x.state.guild) {
    if (!guildMap[x.state.guild]) guildMap[x.state.guild] = { name: x.state.guild, members: 0, leader: x.state.guildLeader === x.username ? x.username : null };
    guildMap[x.state.guild].members++;
    if (x.state.guildLeader === x.username) guildMap[x.state.guild].leader = x.username;
  }
  const topPulls = players.filter(x => x.state.bestPull)
    .map(x => ({ username: x.username, card: x.state.bestPull.card, score: x.state.bestPull.score, at: x.state.bestPull.at }))
    .sort((a, b) => b.score - a.score).slice(0, 10);
  const ends = new Date(); ends.setMonth(ends.getMonth() + 1, 1); ends.setHours(0, 0, 0, 0);
  return {
    grade: grade(s), quests: questView(s), achievements: achievementView(s),
    season: { key: s.seasonKey, points: s.season || 0, rank: seasonBoard.findIndex(x => x.username === p.username) + 1 || null, endsAt: ends.getTime() },
    events: eventsList(s),
    dailyAvailableAt: (s.lastDaily || 0) + 20 * 3600e3, drawAvailableAt: (s.lastDraw || 0) + 12 * 3600e3,
    typeOfDay: typeOfDay(), weekend: isWeekend(),
    discountPct: (isWeekend() ? 20 : 0) + (s.discount || 0),
    priceNormal: priceFor(s, false), priceTyped: priceFor(s, true),
    counts: { distinct: distinct(s), total: totalCards(s), packs: Object.values(s.packs).reduce((a, n) => a + n, 0) },
    albumRewards: s.albumRewards, topPulls, leaderboard, guilds: Object.values(guildMap)
  };
}
async function publicState(p, extra = {}) { return { username: p.username, state: p.state, score: score(p.state), meta: await meta(p), ...extra }; }

/* ---------- Progression : quêtes, succès, album ---------- */
function grantPacks(s, n) { if (!n) return; const set = pick(SETS).id; s.packs[set] = (s.packs[set] || 0) + n; }
function progress(p, metric, amount, events) {
  const s = p.state; if (!amount) return;
  s.quests.progress[metric] = (s.quests.progress[metric] || 0) + amount;
  const w = weeklyQuest();
  if (w.metric === metric) s.quests.weeklyProgress = (s.quests.weeklyProgress || 0) + amount;
  for (const q of dailyQuests()) {
    if (!s.quests.claimed.includes(q.id) && (s.quests.progress[q.metric] || 0) >= q.target) {
      s.quests.claimed.push(q.id); s.questsDone++; s.coins += q.coins; grantPacks(s, q.packs); s.season += 20;
      events.push(`✅ Quête terminée : ${q.label} (+${q.coins} pièces${q.packs ? `, +${q.packs} booster` : ''})`);
    }
  }
  if (!s.quests.claimed.includes(w.id) && (s.quests.weeklyProgress || 0) >= w.target) {
    s.quests.claimed.push(w.id); s.questsDone++; s.coins += w.coins; grantPacks(s, w.packs); s.season += 60;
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
function addCards(p, cards, events) {
  const s = p.state; let newCount = 0, holo = 0, ex = 0, typeCount = 0;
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
    return { ...publicCard(c), isNew };
  });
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
  const cards = (d.cards || []).map(c => ({ id: c.id, name: c.name, rarity: c.rarity || 'Commune', image: c.image || enImages[c.id] || (specialAsset ? specialAsset + c.localId : null), hp: c.hp, types: c.types || [], setId: id, setName: d.name, localId: c.localId }));
  bySet.set(id, cards); cards.forEach(c => byId.set(c.id, c));
  return cards;
}
function weightedPick(cards, shinyBoost) {
  const weights = cards.map(c => {
    const r = rank(c.rarity);
    let w = [0, 0, 58, 24, 9, 3.5, 1.2, 0.8][r] || 1;
    if (shinyBoost && r === 6) w *= 2;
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
  const pool = r => cards.filter(c => rank(c.rarity) === r);
  const out = [];
  const add = (arr, n) => { for (let i = 0; i < n && arr.length; i++) out.push(pick(arr)); };
  add(pool(0).length ? pool(0) : cards, 5);
  add(pool(1).length ? pool(1) : cards, 3);
  add(pool(2).length ? pool(2) : cards, 1);
  // Emplacement rare pondéré, avec garantie (pity) au bout de 25 boosters sans rang ≥ 4.
  const shinyBoost = isWeekend() || (s.event && s.event.kind === 'shiny');
  let rarePool = cards.filter(c => rank(c.rarity) >= 2);
  if ((s.pity || 0) >= PITY_AT - 1) {
    const guaranteed = cards.filter(c => rank(c.rarity) >= 4);
    if (guaranteed.length) rarePool = guaranteed;
  }
  let chosen = rarePool.length ? weightedPick(rarePool, shinyBoost) : pick(cards);
  out.push(chosen);
  if (type) {
    const t = cards.filter(c => (c.types || []).includes(type));
    if (t.length && Math.random() < 0.6) out[9] = pick(t);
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
  for (let i = 0; i < qty; i++) got.push(...await drawPack(p, setId, type));
  s.packs[packKey] -= qty; if (!s.packs[packKey]) delete s.packs[packKey];
  s.opened += qty;
  const cards = addCards(p, got, events);
  progress(p, 'open', qty, events);
  checkAchievements(p, events);
  return cards;
}

/* ---------- HTTP ---------- */
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (s.length > 1e6) throw new Error('Requête trop grande'); } return s ? JSON.parse(s) : {}; }
async function auth(req) { const t = (req.headers.authorization || '').replace('Bearer ', ''); const u = readToken(t); return u ? getPlayer(u) : null; }
const clampQty = (v, max) => Math.max(1, Math.min(max, Math.floor(+v) || 1));

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith('/api/')) {
      const file = url.pathname === '/' ? '/index.html' : url.pathname;
      const fp = path.join(ROOT, 'public', file);
      if (!fp.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': fp.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
      return fs.createReadStream(fp).pipe(res);
    }
    if (url.pathname === '/api/catalog') return send(res, 200, { sets: SETS });
    if (url.pathname === '/api/cards') {
      const q = (url.searchParams.get('q') || '').toLowerCase(), set = url.searchParams.get('set');
      let a = set ? await ensureSet(set) : CARDS;
      if (q) a = a.filter(c => c.name.toLowerCase().includes(q));
      return send(res, 200, { cards: a.slice(0, 300).map(publicCard) });
    }
    if (url.pathname === '/api/showcase') {
      const setId = url.searchParams.get('set') || SETS[0].id;
      const cards = (await ensureSet(setId)).slice().sort((a, b) => rank(b.rarity) - rank(a.rarity)).slice(0, 6);
      return send(res, 200, { set: SETS.find(x => x.id === setId) || { id: setId, name: setId }, cards: cards.map(publicCard) });
    }
    if (url.pathname === '/api/leaderboard') {
      const ps = await getPlayers();
      return send(res, 200, { players: ps.map(x => ({ username: x.username, score: score(x.state), season: x.state.season || 0, cards: distinct(x.state), guild: x.state.guild || null })).sort((a, b) => b.score - a.score).slice(0, 100) });
    }
    const b = req.method === 'POST' ? await body(req) : {};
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
      if (await getPlayer(u)) return send(res, 409, { error: 'Pseudo déjà pris' });
      const salt = crypto.randomBytes(16).toString('hex');
      const p = { username: u, salt, pass_hash: hash(b.password, salt), state: newState() };
      p.state.displayName = u;
      await putPlayer(p);
      return send(res, 200, { token: mkToken(u), ...(await publicState(p)) });
    }
    if (url.pathname === '/api/login') {
      const p = await getPlayer(String(b.username || '').trim());
      if (!p || hash(String(b.password || ''), p.salt) !== p.pass_hash) return send(res, 401, { error: 'Identifiants incorrects' });
      return send(res, 200, { token: mkToken(p.username), ...(await publicState(p)) });
    }
    const p = await auth(req);
    if (!p) return send(res, 401, { error: 'Connecte-toi' });
    const s = p.state, events = [];
    const done = async (extra = {}) => { await putPlayer(p); return send(res, 200, await publicState(p, { events, ...extra })); };

    if (url.pathname === '/api/me') return send(res, 200, await publicState(p));
    if (url.pathname === '/api/album') {
      const setId = url.searchParams.get('set') || SETS[0].id;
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
      let gain = 0, count = 0;
      for (const [id, n] of Object.entries(s.collection)) if (n > 1) { gain += SELL[rank(byId.get(id)?.rarity)] * (n - 1); count += n - 1; }
      return send(res, 200, { count, gain });
    }
    if (url.pathname === '/api/daily') {
      const now = Date.now();
      if (now - (s.lastDaily || 0) < 20 * 3600e3) return send(res, 400, { error: 'Quotidien déjà récupéré, reviens plus tard' });
      s.streak = (now - (s.lastDaily || 0) < 48 * 3600e3) ? (s.streak || 0) + 1 : 1;
      s.lastDaily = now;
      const coins = (s.event && s.event.kind === 'coins') ? 350 : 175;
      s.coins += coins;
      const set = pick(SETS).id, type = typeOfDay();
      s.packs[set] = (s.packs[set] || 0) + 2;
      s.packs[set + '|' + type] = (s.packs[set + '|' + type] || 0) + 1;
      if (s.streak % 7 === 0) { s.packs[set]++; events.push('🎁 Bonus de série 7 jours : +1 booster !'); }
      if (s.event && s.event.kind === 'packs') { s.packs[set]++; events.push('🎁 Événement : +1 booster offert !'); }
      progress(p, 'daily', 1, events); checkAchievements(p, events);
      return done({ message: `+${coins} pièces, 2 boosters + 1 booster ${type} (série ${s.streak} jour${s.streak > 1 ? 's' : ''})` });
    }
    if (url.pathname === '/api/buy') {
      const qty = clampQty(b.qty, 100);
      const setId = String(b.setId || '');
      if (!SETS.some(x => x.id === setId) && !bySet.has(setId)) return send(res, 400, { error: 'Extension inconnue' });
      let type = b.type ? String(b.type) : null;
      if (type === 'Électrik') type = 'Électrique';
      if (type && !TYPES.includes(type)) return send(res, 400, { error: 'Type inconnu' });
      const price = priceFor(s, !!type) * qty;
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
      const set = pick(SETS).id;
      const cards = await ensureSet(set);
      const rares = cards.filter(c => rank(c.rarity) >= 2);
      const five = Array.from({ length: 5 }, () => pick(rares.length ? rares : cards));
      const chosen = five[Math.max(0, Math.min(4, +b.choice || 0))];
      s.lastDraw = now; s.draws = (s.draws || 0) + 1;
      const added = addCards(p, [chosen], events);
      progress(p, 'draw', 1, events); checkAchievements(p, events);
      return done({ cards: five.map(publicCard), chosen: added[0], message: `🔮 Tu as gagné ${chosen.name} !` });
    }
    if (url.pathname === '/api/sell') {
      let gain = 0, count = 0;
      for (const [id, n] of Object.entries(s.collection)) if (n > 1) { gain += SELL[rank(byId.get(id)?.rarity)] * (n - 1); count += n - 1; s.collection[id] = 1; }
      if (!count) return send(res, 400, { error: 'Aucun doublon à vendre' });
      s.coins += gain;
      progress(p, 'sell', count, events); checkAchievements(p, events);
      return done({ message: `${count} doublon(s) vendu(s) : +${gain.toLocaleString('fr')} pièces` });
    }
    if (url.pathname === '/api/wishlist') {
      const id = String(b.cardId || '');
      if (!byId.has(id)) return send(res, 400, { error: 'Carte inconnue' });
      s.wishlist = s.wishlist.includes(id) ? s.wishlist.filter(x => x !== id) : [...s.wishlist, id].slice(0, 25);
      return done({ message: s.wishlist.includes(id) ? '💫 Ajoutée à tes souhaits' : 'Retirée de tes souhaits' });
    }
    if (url.pathname === '/api/team') {
      s.team = (Array.isArray(b.cardIds) ? b.cardIds : []).filter(id => s.collection[id] > 0).slice(0, 3);
      return done({ message: '⚔️ Équipe mise à jour' });
    }
    if (url.pathname === '/api/guild') {
      const name = String(b.name || '').trim().slice(0, 24);
      if (b.action === 'create') {
        if (name.length < 3) return send(res, 400, { error: 'Nom de guilde : 3 caractères minimum' });
        if (s.guild) return send(res, 400, { error: 'Tu es déjà dans une guilde' });
        const players = await getPlayers();
        if (players.some(x => x.state.guild === name)) return send(res, 409, { error: 'Cette guilde existe déjà' });
        if (s.coins < 50000) return send(res, 400, { error: 'Création de guilde : 50 000 pièces' });
        s.coins -= 50000; s.guild = name; s.guildLeader = p.username;
        return done({ message: `🏰 Guilde « ${name} » créée, tu en es le chef !` });
      }
      if (b.action === 'join') {
        if (s.guild) return send(res, 400, { error: 'Tu es déjà dans une guilde' });
        const players = await getPlayers();
        if (!players.some(x => x.state.guild === name)) return send(res, 404, { error: 'Guilde introuvable' });
        if (s.coins < 2000) return send(res, 400, { error: 'Entrée dans une guilde : 2 000 pièces' });
        s.coins -= 2000; s.guild = name; s.guildLeader = null;
        return done({ message: `🏰 Tu as rejoint « ${name} » !` });
      }
      if (b.action === 'leave') { s.guild = null; s.guildLeader = null; return done({ message: 'Tu as quitté ta guilde' }); }
      return send(res, 400, { error: 'Action de guilde inconnue' });
    }
    if (url.pathname === '/api/guilds') {
      const m = await meta(p); return send(res, 200, { guilds: m.guilds });
    }
    if (url.pathname === '/api/offers' && req.method === 'GET') {
      const a = await getOffers();
      return send(res, 200, { offers: a.filter(o => o.from_user === p.username || o.to_user === p.username).slice(0, 50) });
    }
    if (url.pathname === '/api/offer') {
      const to = await getPlayer(String(b.to || '').trim());
      if (!to) return send(res, 404, { error: 'Joueur introuvable' });
      if (to.username === p.username) return send(res, 400, { error: 'Choisis un autre joueur' });
      if (b.kind === 'trade' && !(s.collection[b.give] > 0)) return send(res, 400, { error: 'Tu ne possèdes pas cette carte' });
      const o = { id: crypto.randomUUID(), from_user: p.username, to_user: to.username, kind: b.kind === 'duel' ? 'duel' : 'trade', payload: { give: b.give || null, want: b.want || null }, status: 'pending', created_at: new Date().toISOString() };
      await putOffer(o);
      return done({ offer: o, message: o.kind === 'duel' ? '⚔️ Défi envoyé !' : '🔁 Proposition d’échange envoyée !' });
    }
    if (url.pathname === '/api/offer/respond') {
      const a = await getOffers();
      const o = a.find(x => x.id === b.id);
      if (!o || o.to_user !== p.username || o.status !== 'pending') return send(res, 400, { error: 'Offre invalide' });
      const from = await getPlayer(o.from_user);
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
          o.payload.result = winner.username + ' gagne le duel (+200 pièces)';
        }
        await putPlayer(from);
      }
      o.status = b.accept ? 'accepted' : 'refused';
      await putOffer(o);
      checkAchievements(p, events);
      return done({ offer: o, message: o.payload.result || (b.accept ? 'Accepté' : 'Refusé') });
    }
    if (url.pathname === '/api/profile') {
      const name = String(b.displayName || '').trim().slice(0, 24);
      if (name.length < 2) return send(res, 400, { error: 'Nom affiché : 2 caractères minimum' });
      s.displayName = name;
      return done({ message: 'Nom affiché mis à jour' });
    }
    if (url.pathname === '/api/reset') {
      if (hash(String(b.password || ''), p.salt) !== p.pass_hash) return send(res, 403, { error: 'Mot de passe incorrect' });
      p.state = newState(); p.state.displayName = p.username;
      return done({ message: 'Compte réinitialisé, nouvelle partie !' });
    }
    if (url.pathname === '/api/admin/verify') {
      if (!process.env.ADMIN_CODE || String(b.code || '') !== process.env.ADMIN_CODE) return send(res, 403, { error: 'Code ADM incorrect' });
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/admin') {
      if (!process.env.ADMIN_CODE || String(b.code || '') !== process.env.ADMIN_CODE) return send(res, 403, { error: 'Code ADM incorrect' });
      const amount = Math.floor(+b.amount || 0);
      if (b.action === 'coins') s.coins = Math.max(0, s.coins + amount);
      else if (b.action === 'packs') { const k = String(b.setId || ''); if (!k) return send(res, 400, { error: 'Extension manquante' }); s.packs[k] = Math.max(0, (s.packs[k] || 0) + amount); if (!s.packs[k]) delete s.packs[k]; }
      else if (b.action === 'card') { if (!byId.has(b.cardId)) return send(res, 400, { error: 'Carte inconnue' }); addCards(p, Array.from({ length: Math.max(1, Math.min(100, amount || 1)) }, () => byId.get(b.cardId)), events); }
      else if (b.action === 'discount') s.discount = Math.max(0, Math.min(90, amount));
      else if (b.action === 'event') {
        const kinds = { shiny: ['🌟 Pluie de Chromatiques', 'Chances Chromatique ×2'], coins: ['💰 Ruée vers l’or', 'Pièces du quotidien ×2'], packs: ['🎁 Boosters offerts', '+1 booster par quotidien'] };
        if (!kinds[b.kind]) s.event = null;
        else s.event = { kind: b.kind, label: kinds[b.kind][0], desc: kinds[b.kind][1], until: Date.now() + Math.max(1, Math.min(168, +b.hours || 24)) * 3600e3 };
      }
      else if (b.action === 'resetTimers') { s.lastDaily = 0; s.lastDraw = 0; }
      else if (b.action === 'stats') {
        const players = await getPlayers();
        return send(res, 200, { stats: { players: players.length, coins: players.reduce((a, x) => a + (x.state.coins || 0), 0), opened: players.reduce((a, x) => a + (x.state.opened || 0), 0), packs: players.reduce((a, x) => a + Object.values(x.state.packs || {}).reduce((u, n) => u + n, 0), 0) } });
      }
      else return send(res, 400, { error: 'Commande ADM inconnue' });
      checkAchievements(p, events);
      return done({ message: '🛠️ Commande ADM exécutée' });
    }
    return send(res, 404, { error: 'Route inconnue' });
  } catch (e) {
    return send(res, e.status || 500, { error: e.message || 'Erreur serveur' });
  }
});
fetch('https://api.tcgdex.net/v2/fr/sets').then(r => r.json()).then(a => {
  const known = new Set(SETS.map(x => x.id));
  a.forEach(x => { if (!known.has(x.id)) SETS.push({ id: x.id, name: x.name, logo: x.logo || null, count: x.cardCount?.total || null }); });
}).catch(() => {});
if (require.main === module) server.listen(PORT, () => console.log('Princyx en ligne sur', PORT, 'supabase', !!SB));
module.exports = server;
