"use strict";
/* ============================================================
   Glyphonyx — interface V3 (vanilla, un seul fichier)
   ============================================================ */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString("fr-FR");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Icônes SVG inline : pièces, sac, nav, rafraîchir… aucun emoji fragile */
const _svg=(inner,fill)=>'<svg class="icn" viewBox="0 0 24 24" fill="'+(fill||"none")+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>';
const IC={
 coin:_svg('<circle cx="12" cy="12" r="9" fill="#ffcb05" stroke="#b98f00"/><path d="M12 7v10M15 9.2c-.6-1-1.7-1.4-3-1.4-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.6" stroke="#7a5c00"/>'),
 bag:_svg('<path d="M7 21v-9a5 5 0 0 1 10 0v9z" fill="#e3350d" stroke="#8f1f05"/><path d="M9.5 12V8.5a2.5 2.5 0 0 1 5 0V12M9 21v-4.5h6V21M7 16.5h10" stroke="#fff"/>'),
 refresh:_svg('<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>'),
 layout:_svg('<rect x="3" y="4" width="13" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><rect x="17" y="9" width="5" height="11" rx="1.5" fill="currentColor" stroke="none"/>'),
 home:_svg('<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
 shop:_svg('<path d="M4 7l1.5-3h13L20 7"/><path d="M4 7h16v3a3 3 0 0 1-6 0 3 3 0 0 1-4 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8"/><path d="M9.5 21v-5h5v5"/>'),
 book:_svg('<path d="M12 6c-1.8-1.6-4.5-2-8-2v14c3.5 0 6.2.4 8 2 1.8-1.6 4.5-2 8-2V4c-3.5 0-6.2.4-8 2z"/><path d="M12 6v14"/>'),
 swords:_svg('<path d="M4 4l11 11M20 4L9 15"/><path d="M14 4h6v6M4 14v6h6M3 21l3-3M21 21l-3-3"/>'),
 user:_svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>'),
 flame:_svg('<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 8 13 5 12 3z" fill="#ff8a3d" stroke="#e3350d"/>'),
 spark:_svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="#ffcb05" stroke="#b98f00"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" fill="#ffcb05" stroke="#b98f00"/>'),
 tag:_svg('<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>'),
 clover:_svg('<circle cx="9" cy="9" r="4" fill="#3ddc84" stroke="#1d9e5f"/><circle cx="15" cy="9" r="4" fill="#3ddc84" stroke="#1d9e5f"/><circle cx="9" cy="15" r="4" fill="#3ddc84" stroke="#1d9e5f"/><circle cx="15" cy="15" r="4" fill="#3ddc84" stroke="#1d9e5f"/><path d="M12 15c0 3-1 5-3 6" stroke="#1d9e5f"/>'),
 gift:_svg('<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 8a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>'),
 cards:_svg('<rect x="7" y="3" width="13" height="18" rx="2" transform="rotate(8 13 12)"/><rect x="3" y="5" width="13" height="18" rx="2" transform="rotate(-8 9 14)" fill="rgba(255,203,5,.25)"/>'),
 trophy:_svg('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 14v3M8 21h8M10 17h4l.5 4h-5z"/>'),
 swap:_svg('<path d="M4 8h13M13 4l4 4-4 4"/><path d="M20 16H7M11 12l-4 4 4 4"/>'),
 bell:_svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'),
 users:_svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1.2-3.4 3.8-5 6.5-5s5.3 1.6 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.5.8 2.6 2.3 3.2 4.6"/>'),
 target:_svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
 gear:_svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'),
 chat:_svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/>'),
 shield:_svg('<path d="M12 3l7 3v5c0 5-3.2 8.4-7 10-3.8-1.6-7-5-7-10V6z"/><path d="M12 7v10M8.5 10.5h7"/>'),
 crown:_svg('<path d="M3 18h18M4 18l-1-9 6 4 3-7 3 7 6-4-1 9z" fill="rgba(255,203,5,.35)" stroke="#ffcb05"/>')
};

/* Logos du haut façon V2 : dorés 3D (cloche-cadeau, bulles, refresh,
   plein écran), dégradés + reflets, lisibles mobile et PC. */
const _topSvg=inner=>'<svg class="icn topicn" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>';
const TOPIC={
 bell:_topSvg('<defs><linearGradient id="tgBell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffcb05"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs>'
  +'<path d="M4.5 5.5a7 7 0 0 1 2-2.2M19.5 5.5a7 7 0 0 0-2-2.2" stroke="#ffd83d" stroke-width="1.8"/>'
  +'<path d="M12 3.2a1.6 1.6 0 0 1 1.6 1.6c2.9.8 4.4 3.1 4.4 6.2v3.4l1.6 3.1H4.4L6 14.4V11c0-3.1 1.5-5.4 4.4-6.2A1.6 1.6 0 0 1 12 3.2z" fill="url(#tgBell)" stroke="#8a5a00" stroke-width="1.1"/>'
  +'<path d="M8.6 8.2c-.7 1-1 2.3-1 3.8" stroke="#fff8d6" stroke-width="1.7"/>'
  +'<path d="M9.6 19.6a2.5 2.5 0 0 0 4.8 0z" fill="url(#tgBell)" stroke="#8a5a00" stroke-width="1.1"/>'
  +'<g stroke="#7f1d1d" stroke-width=".9"><rect x="15.2" y="15.6" width="6.6" height="5.6" rx=".8" fill="#d62828"/><path d="M15.2 17.8h6.6M18.5 15.6v5.6" stroke="#ffd83d" stroke-width="1.3"/></g>'),
 chat:_topSvg('<defs><linearGradient id="tgChat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs>'
  +'<path d="M13.5 3.5h6A2.5 2.5 0 0 1 22 6v5a2.5 2.5 0 0 1-2.5 2.5H17l-3.5 3v-13z" fill="url(#tgChat)" stroke="#8a5a00" stroke-width="1"/>'
  +'<path d="M4.5 7.5h10A2.5 2.5 0 0 1 17 10v5a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 3.6V10A2.5 2.5 0 0 1 4.5 7.5z" fill="#fff" stroke="#c9d4e8" stroke-width="1"/>'
  +'<circle cx="7.6" cy="12.5" r="1.25" fill="#e07b00"/><circle cx="11" cy="12.5" r="1.25" fill="#ffcb05"/><circle cx="14.4" cy="12.5" r="1.25" fill="#e07b00"/>'),
 refresh:_topSvg('<defs><linearGradient id="tgRef" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffcb05"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs>'
  +'<path d="M20.2 12.6a8.4 8.4 0 1 1-2.5-6" stroke="url(#tgRef)" stroke-width="3.1"/>'
  +'<path d="M21.4 2.8v5.6h-5.6z" fill="url(#tgRef)" stroke="#8a5a00" stroke-width=".9"/>'),
 fsEnter:_topSvg('<defs><linearGradient id="tgFs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs>'
  +'<path d="M8.5 3.5H4a.5.5 0 0 0-.5.5v4.5M15.5 3.5H20a.5.5 0 0 1 .5.5v4.5M8.5 20.5H4a.5.5 0 0 1-.5-.5v-4.5M15.5 20.5H20a.5.5 0 0 0 .5-.5v-4.5" stroke="url(#tgFs)" stroke-width="3"/>'),
 fsExit:_topSvg('<defs><linearGradient id="tgFs2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs>'
  +'<path d="M3.5 8.5H8V4M20.5 8.5H16V4M3.5 15.5H8V20M20.5 15.5H16V20" stroke="url(#tgFs2)" stroke-width="3"/>')
};
const statStyle=n=>{const l=fmt(n).length;return l>9?"font-size:.82rem":l>7?"font-size:.98rem":l>5?"font-size:1.12rem":""};
const TYPES=["Plante","Feu","Eau","Électrique","Psy","Combat","Obscurité","Métal","Dragon","Fée","Incolore"];
const TYPE_ICON={"Plante":"🌿","Feu":"🔥","Eau":"💧","Électrique":"⚡","Psy":"🔮","Combat":"🥊","Obscurité":"🌑","Métal":"⚙️","Dragon":"🐉","Fée":"🧚","Incolore":"⭐"};
const TYPE_COLOR={"Plante":"#43a047","Feu":"#e3350d","Eau":"#2196f3","Électrique":"#f9a825","Psy":"#ab47bc","Combat":"#bf5b23","Obscurité":"#607d8b","Métal":"#90a4ae","Dragon":"#5e35b1","Fée":"#ec407a","Incolore":"#b0bec5"};

let token=localStorage.getItem("token")||"";
let me=null;                 // {username,state,score,meta}
let sets=[];                 // catalogue extensions
const shopSets=()=>sets.filter(s=>s.shopAvailable===true||(s.shopAvailable===undefined&&s.complete!==false&&!s.rare)); // boutique : complètes normales seulement (extensions du pass exclues)
const admSets=()=>sets.filter(s=>s.complete!==false); // ADM : complètes, rares incluses
let setById={};
let currentPage="home";
let authMode="login";
let authConfig={email:true,emailVerified:false,discord:false,required:true};
let authConfigLoaded=false;
let shop={setId:null,type:"",qty:1,search:"",showcase:null,showcaseFor:null};
let packQty={};              // packKey -> quantité à ouvrir
let coll={tab:"collection",search:"",sort:"rarity",cards:null,loading:false,
          albumSet:null,album:null,albumLoading:false,
          wishCards:null,wishSearch:"",wishResults:null,sellPreview:null,sellRanks:null};
let cardCache={};            // cardId -> carte (métadonnées)
let arena={offers:null,offersLoading:false,kind:"trade",to:"",give:null,want:null,teamCards:null,
  tab:"pvp",lbTab:"season",battle:null,tradePlayer:null,tradeLoading:false,tradeError:"",
  guildTeamDetails:{},guildTeamKey:"",guildTeamLoadingKey:"",guildProfile:null,guildProfileName:""};
let social={data:null,loading:false,error:"",guildChatRenderedSig:""};
let publicPlayer=null;
let adm={unlocked:false,code:"",cardResults:null,card:null,stats:null,target:"",players:null,searchTimer:null,bannedPlayers:null,banTarget:"",banReason:"",banDuration:"24",giftHistory:null,giftAudience:"one"};
let mailboxMarkingRead=false;
let mailboxNotifiedIds=new Set();
let openState=null;          // ouverture animée en cours
let pickerCb=null;           // callback du sélecteur de carte
let teamSel=null;            // sélecteur d'équipe global PvP / GDG en cours
let confirmCb=null;
let holidayGiftShownKey="";
let holidayGiftClaiming=false;
let newYearGiftShownKey="";
let newYearGiftClaiming=false;
let newYearGiftCards=[];
let newYearGiftRevealed=new Set();
let globalChat={open:false,messages:[],pending:[],online:0,loading:false,sending:false,error:"",
  unread:0,lastSeenId:"",loaded:false,timer:null,rules:null,showRules:false,renderedSig:"",rulesRendered:null};
const GLOBAL_CHAT_VISIBLE_MAX=30; /* seuls les 30 derniers messages sont visibles */
const GLOBAL_CHAT_RULES_FALLBACK=["Langage respectueux avec tous les joueurs","Pas d’insultes ni de harcèlement","Pas de spam ni de messages répétés","Pas de pub ni de liens","Pas d’infos personnelles (nom, adresse, école, téléphone…)"];
let passQuestsOpen=localStorage.getItem("princyx-pass-quests-open")!=="0"; // accordéon quêtes du pass, ouvert par défaut
let bagBoostersOpen=localStorage.getItem("princyx-bag-boosters-open")!=="0"; // accordéon Mes boosters, ouvert par défaut

/* ---------------- API ---------------- */
let mutationSeq=0; // incrémenté au départ ET à la fin de chaque action qui change l'état
let mutationsInFlight=0; // actions en cours : le rafraîchissement de fond attend leur résultat
let derivedGen=0; // génération des caches dérivés (collection, album, souhaits, équipes…)
const READONLY_POSTS=new Set(["/api/cards-by-ids","/api/team-pool","/api/admin/verify"]);
function isStateMutation(path,method){
  if(method==="GET")return false;
  if(READONLY_POSTS.has(path))return false;
  return true;
}
async function api(path,body,method){
  const opts={method:method||(body!==undefined?"POST":"GET"),
    headers:{"Content-Type":"application/json"}};
  if(token)opts.headers["Authorization"]="Bearer "+token;
  if(body!==undefined)opts.body=JSON.stringify(body);
  const mutation=isStateMutation(path,opts.method);
  if(mutation){mutationSeq++;mutationsInFlight++;}
  let r,d=null;
  try{r=await fetch(path,opts);}catch(e){
    if(mutation){mutationsInFlight=Math.max(0,mutationsInFlight-1);mutationSeq++;}
    throw new Error("Connexion impossible, vérifie ton réseau 📶");
  }
  try{d=await r.json();}catch(e){}
  if(mutation){mutationsInFlight=Math.max(0,mutationsInFlight-1);mutationSeq++;}
  if(!r.ok){
    if(d&&d.banned&&token&&path!=="/api/login"&&path!=="/api/register"&&!path.startsWith("/api/auth/")){
      const msg=d.error||"🚫 Ton compte est banni du jeu.";
      logout(true);
      const ae=$("authErr");if(ae)ae.innerHTML='<div class="autherr">⚠️ '+esc(msg)+'</div>';
      toast(msg,"error");
    }
    else if(r.status===401&&token&&path!=="/api/login"&&path!=="/api/register"&&!path.startsWith("/api/auth/")){logout(true);}
    throw new Error((d&&d.error)||("Erreur "+r.status));
  }
  return d||{};
}
/* Applique une réponse d'action : état, message et événements en toasts */
function showGuildNotices(){
  if(!me||!me.state)return;
  const notices=Array.isArray(me.state.guildNotices)?me.state.guildNotices:[];
  if(!notices.length)return;
  let seen=[];
  try{seen=JSON.parse(localStorage.getItem("glyphonyx-guild-notices-seen")||"[]");}catch(e){}
  if(!Array.isArray(seen))seen=[];
  let changed=false;
  notices.forEach(n=>{
    if(n&&n.id&&n.message&&!seen.includes(n.id)){
      seen.push(n.id);changed=true;
      toast(String(n.message),"error");
    }
  });
  if(changed){
    try{localStorage.setItem("glyphonyx-guild-notices-seen",JSON.stringify(seen.slice(-50)));}catch(e){}
  }
}
/* Caches dérivés de l'état (listes de cartes déjà détaillées, album,
   aperçu de vente, équipes) : dès que collection/sac/souhaits/équipes
   changent — action du joueur, échange accepté par l'autre, don ADM,
   rafraîchissement de fond — on les reconstruit tout de suite depuis
   l'état frais, sans attendre un rechargement de la page. Les cartes
   déjà connues restent affichées pendant que les détails manquants
   arrivent, donc aucun clignotement. */
function derivedStateKey(state){
  if(!state)return "";
  try{return JSON.stringify([state.collection||{},state.packs||{},
    state.wishlist||[],state.team||[],state.guildTeam||[]]);}catch(e){return "";}
}
function cardListFromIds(ids){
  return (ids||[]).map(id=>cardCache[id]||{id,name:id,rarity:"",image:""});
}
function invalidateDerivedCaches(){
  derivedGen++;
  if(me&&me.state){
    coll.cards=cardListFromIds(Object.keys(S().collection||{}));
    coll.wishCards=cardListFromIds(S().wishlist||[]);
    arena.teamCards=cardListFromIds(S().team||[]);
  }
  coll.sellPreview=null;
  coll.album=null;coll.albumLoading=false;
  arena.guildTeamDetails={};arena.guildTeamKey="";arena.guildTeamLoadingKey="";
}
function refreshDerivedAfterState(){
  if(!me)return;
  ensureCollection();
  if(currentPage==="collection"){
    loadSellPreview();
    if(coll.tab==="album"&&coll.albumSet)loadAlbum(coll.albumSet);
    if(coll.tab==="wishlist")ensureWishlist();
  }
  if(currentPage==="arena"){ensureTeamCards();ensureMyCards();}
  if(currentPage==="guilds")ensureGuildTeamDetails();
}
function showMailboxNotices(){
  if(!me||!me.meta||!me.meta.mailbox)return;
  const fresh=(me.meta.mailbox.items||[]).filter(x=>x&&x.status==="pending"&&!x.read&&!mailboxNotifiedIds.has(x.id));
  fresh.forEach(x=>mailboxNotifiedIds.add(x.id));
  if(fresh.length===1)toast("🎁 Nouveau cadeau dans ta boîte notifications : "+(fresh[0].label||fresh[0].title||"cadeau")+" — accepte-le là-bas !","gold");
  else if(fresh.length>1)toast("🎁 "+fresh.length+" nouveaux cadeaux dans ta boîte notifications — accepte-les là-bas !","gold");
}
function applyData(d,opts){
  opts=opts||{};
  const derivedBefore=me?derivedStateKey(me.state):"";
  if(d&&Array.isArray(d.cards))d.cards.forEach(c=>{if(c&&c.id)cardCache[c.id]=c;});
  if(d&&d.chosen&&typeof d.chosen==="object"&&d.chosen.id)cardCache[d.chosen.id]=d.chosen;
  if(window.applyGameTheme){const th=(d&&d.theme)||(d&&d.meta&&d.meta.theme);if(th)applyGameTheme(th);}
  if(d&&d.state){me={username:d.username||(me&&me.username),state:d.state,score:d.score,meta:d.meta||(me&&me.meta)};normalizeState();showGuildNotices();showMailboxNotices();}
  const derivedChanged=!!(d&&d.state&&derivedStateKey(me.state)!==derivedBefore);
  if(derivedChanged)invalidateDerivedCaches();
  if(d&&d.message&&!opts.silent)toast(d.message,"success");
  if(d&&Array.isArray(d.events))d.events.forEach(ev=>toast(String(ev),"gold"));
  if(d&&Array.isArray(d.guildChat)&&social.data){social.data.guildChat=d.guildChat;updateGuildChatLive();}
  if(d&&Array.isArray(d.globalChat))setGlobalChatMessages(d.globalChat,d.online,d);
  if(d&&d.state){renderInstant();refreshOwnChatMessages();
    try{live.lastSig=liveSignature();live.pending=false;}catch(e){}
    if(derivedChanged)refreshDerivedAfterState();}
  return d;
}
const ACT_DEDUPE=new Set(["/api/daily","/api/pass/buy","/api/pass/claim-all",
  "/api/pass/claim-quest","/api/pass/claim","/api/plus/claim-daily",
  "/api/mailbox/claim","/api/tutorial/complete","/api/draw"]);
const actInFlight=new Map();
async function act(path,body,opts){
  /* Anti-double : un double clic sur une réclamation ne part qu'une fois. */
  const key=ACT_DEDUPE.has(path)?path+"|"+JSON.stringify(body||{}):null;
  if(key&&actInFlight.has(key))return actInFlight.get(key);
  const run=(async()=>{
    try{const d=await api(path,body===undefined?{}:body);return applyData(d,opts);}
    catch(e){toast(e.message,"error");return null;}
  })();
  if(key){actInFlight.set(key,run);run.finally(()=>actInFlight.delete(key));}
  return run;
}

/* ---------------- Actions instantanées (optimistes) ----------------
   Chat, amis, guildes/salons, échanges, notifications et actions
   courantes s'appliquent TOUT DE SUITE en local ; le serveur confirme
   en arrière-plan avec des réponses légères. En cas d'échec, retour
   automatique à l'état d'avant + toast. Anti-double par clé d'action. */
const actionInFlight=new Map();
function onceAction(key,fn){
  if(actionInFlight.has(key))return actionInFlight.get(key);
  const run=(async()=>fn())();
  actionInFlight.set(key,run);
  run.finally(()=>{if(actionInFlight.get(key)===run)actionInFlight.delete(key);});
  return run;
}
function cloneLocal(v){try{return JSON.parse(JSON.stringify(v));}catch(e){return v;}}
function renderInstant(){
  if(!me)return;
  renderHeader();
  renderMenu(liveMenuOpen());
  /* Profil / Glyphonyx+ : patch ciblé, reconstruire la page (20 avatars,
     cadres, plus beaux tirages) redécodait toutes les images sur mobile. */
  if(currentPage==="profile"||currentPage==="plus")patchProfileChangeDOM();
  else renderCurrentPageLive();
  renderMailboxBtn();
  renderGlobalChatBtn();
}
function backgroundSync(what){
  if(what==="social")loadSocial(true).catch(()=>{});
  if(what==="offers")loadOffers(true).catch(()=>{});
  try{scheduleLive(1800);}catch(e){}
}
function playerSummaryLocal(username){
  const d=socialData();
  const found=[...(d.players||[]),...(d.friends||[]),
    ...(d.requestsIn||[]).map(r=>r.from),...(d.requestsOut||[]).map(r=>r.to),
    ...(d.guildMembers||[])].find(x=>x&&x.username===username);
  return found?cloneLocal(found):{username,displayName:username,avatar:"pikachu"};
}
let globalChatSendQueue=Promise.resolve();
let guildChatSendQueue=Promise.resolve();
function normalizeState(){
  const s=me.state;
  s.coins=s.coins||0;s.packs=s.packs||{};s.collection=s.collection||{};
  s.wishlist=Array.isArray(s.wishlist)?s.wishlist:[];
  s.team=Array.isArray(s.team)?s.team:[];
  s.guildTeam=(Array.isArray(s.guildTeam)?s.guildTeam:[])
    .filter(p=>p&&p.cardId)
    .map(p=>({cardId:String(p.cardId),owner:String(p.owner??"")}))
    .slice(0,3);
  s.streak=s.streak||0;s.opened=s.opened||0;s.tutorialRewardClaimed=!!s.tutorialRewardClaimed;
  s.season=s.season||0;s.duelsWon=s.duelsWon||0;s.duelsLost=s.duelsLost||0;
  s.trades=s.trades||0;s.draws=s.draws||0;s.questsDone=s.questsDone||0;
  me.meta=me.meta||{};
  const m=me.meta;
  m.quests=m.quests||[];m.achievements=m.achievements||[];m.events=m.events||[];
  m.counts=m.counts||{distinct:Object.keys(s.collection).length,
    total:Object.values(s.collection).reduce((a,b)=>a+b,0),
    packs:Object.values(s.packs).reduce((a,b)=>a+b,0)};
  m.season=m.season||{points:s.season,rank:null};
  m.leaderboard=m.leaderboard||[];m.pvpLeaderboard=m.pvpLeaderboard||[];m.guilds=m.guilds||[];m.guildLeaderboard=m.guildLeaderboard||m.guilds;m.myGuild=m.myGuild||null;m.guildMotifs=Array.isArray(m.guildMotifs)?m.guildMotifs:[];m.guildJoinModes=Array.isArray(m.guildJoinModes)?m.guildJoinModes:[];m.guildWar=(m.guildWar&&typeof m.guildWar==="object")?m.guildWar:null;m.topPulls=m.topPulls||[];
  m.albumRewards=m.albumRewards||{};
  m.avatars=Array.isArray(m.avatars)?m.avatars:[];
  m.titles=Array.isArray(m.titles)?m.titles:[];
  m.pass=(m.pass&&typeof m.pass==="object")?m.pass:null;
  m.glyphonyxPlus=(m.glyphonyxPlus&&typeof m.glyphonyxPlus==="object")?m.glyphonyxPlus:null;
  m.holidayGift=(m.holidayGift&&typeof m.holidayGift==="object")?m.holidayGift:null;
  m.newYearGift=(m.newYearGift&&typeof m.newYearGift==="object")?m.newYearGift:null;
  m.calendar=(m.calendar&&typeof m.calendar==="object")?m.calendar:null;
  m.mailbox=(m.mailbox&&typeof m.mailbox==="object")?m.mailbox:{items:[],pending:0,unread:0,badge:0,claimed:0};
  m.mailbox.items=Array.isArray(m.mailbox.items)?m.mailbox.items:[];
  m.mailbox.pending=m.mailbox.items.filter(x=>x&&x.status==="pending").length;
  m.mailbox.unread=m.mailbox.items.filter(x=>x&&x.status==="pending"&&!x.read).length;
  m.mailbox.badge=m.mailbox.pending;
  m.mailbox.claimed=m.mailbox.items.filter(x=>x&&x.status==="claimed").length;
  if(m.pass){m.pass.quests=Array.isArray(m.pass.quests)?m.pass.quests:[];
    m.pass.levels=Array.isArray(m.pass.levels)?m.pass.levels:[];}
  s.guildNotices=Array.isArray(s.guildNotices)?s.guildNotices:[];
  s.avatar=s.avatar||"";
  s.title=s.title||"debutant";
}
const S=()=>me.state, M=()=>me.meta;
const displayName=()=> (S().displayName||me.username||"Dresseur");


/* ---------------- Avatars & joueurs ---------------- */
const AVATAR_FALLBACK=[
  {id:"bulbizarre",name:"Bulbizarre"},{id:"dracaufeu",name:"Dracaufeu"},
  {id:"tortank",name:"Tortank"},{id:"pikachu",name:"Pikachu"},
  {id:"evoli",name:"Évoli"},{id:"ectoplasma",name:"Ectoplasma"},
  {id:"ronflex",name:"Ronflex"},{id:"mewtwo",name:"Mewtwo"},
  {id:"mew",name:"Mew"},{id:"dracolosse",name:"Dracolosse"},
  {id:"m-mime",name:"M. Mime"},{id:"spinda",name:"Spinda"},
  {id:"sulfura",name:"Sulfura"},{id:"electhor",name:"Électhor"},
  {id:"artikodin",name:"Artikodin"},{id:"goinfrex",name:"Goinfrex"},
  {id:"zekrom",name:"Zekrom"},{id:"reshiram",name:"Reshiram"},
  {id:"dialga",name:"Dialga"},{id:"palkia",name:"Palkia"}];
function avatarList(){const a=me&&M().avatars;return (a&&a.length)?a:AVATAR_FALLBACK;}
function avatarDef(id){return avatarList().find(a=>a.id===id)||null;}
function avatarImgURL(image){
  if(!image)return "";
  /* URL complète (fichier, ou CDN externe sans extension type Scrydex) :
     directe. Seules les bases TCGdex prennent /low.webp. */
  return /\.(webp|png|jpe?g|gif|svg)(\?.*)?$/i.test(image)||(/^https?:\/\//i.test(image)&&!/assets\.tcgdex\.net/i.test(image))?image:image+"/low.webp";
}
/* Personnalisation Glyphonyx+ : cadres PDP + couleur bulle chat.
   Le serveur valide et renvoie plusStyle ; visible par les autres. */
const PLUS_FRAMES=[
  {id:"crown",icon:"👑",label:"Couronne dorée"},{id:"rainbow",icon:"🌈",label:"Arc-en-ciel"},
  {id:"galaxy",icon:"🌌",label:"Galaxie"},{id:"fire",icon:"🔥",label:"Feu"},
  {id:"ice",icon:"❄️",label:"Glace"},{id:"nature",icon:"🌿",label:"Nature"},
  {id:"lightning",icon:"⚡",label:"Éclair"},{id:"heart",icon:"💖",label:"Cœurs"},
  {id:"star",icon:"⭐",label:"Étoile"},{id:"pokeball",icon:"🔴",label:"Poké Ball"}];
const PLUS_CHAT_PRESETS=[
  ["#ffcb05","Doré"],["#a855f7","Violet"],["#38b6ff","Bleu"],["#ff5fa2","Rose"],
  ["#3ddc84","Vert"],["#ff5252","Rouge"],["#2ee6c8","Turquoise"],["#ff9d05","Orange"],
  ["#f5f5f5","Blanc"],["#7c4dff","Indigo"]];
/* Fond du cadre de profil : plus de choix personnel (Nyx 22/12).
   Il suit en direct le thème du jeu pour tous les joueurs (Noël
   en ce moment), en haut, dans le menu et sur le profil public.
   Les anciens choix sauvegardés (state.frameBg) sont ignorés. */
const THEME_FRAME_BGS={noel:"/menu-noel.webp",nouvelan:"/nouvelan.webp",
  saintvalentin:"/saintvalentin.webp",paques:"/paques.webp",
  printemps:"/printemps.webp",ete:"/ete.webp",rentree:"/rentree.webp",
  halloween:"/halloween.webp",blackfriday:"/blackfriday.webp",normal:""};
function currentTheme(){
  const t=document.documentElement.getAttribute("data-theme")||"noel";
  return Object.prototype.hasOwnProperty.call(THEME_FRAME_BGS,t)?t:"noel";
}
function applyFrameBg(){
  /* Nettoie l'ancien fond personnel : le CSS du thème actif
     (data-theme) donne directement le fond du cadre. */
  const root=document.documentElement;
  delete root.dataset.framebg;root.style.removeProperty("--frame-bg-img");
}
/* ---------- Réglages joueur conservés sur le compte ----------
   Décoration/cadre avatar, affichage, musique, accordéons : la source
   de vérité est le serveur (state.settings), le localStorage ne sert
   plus que de miroir pour l'affichage immédiat. Avant, tout était
   uniquement local : déconnexion + données du site effacées (ou autre
   appareil) = cadre avatar réinitialisé par défaut. */
const DECO_IDS=['a','b','c','d','none'];
let settingsSyncedFor="";
let settingsSaveQueue=Promise.resolve();
let settingsSaveTimer=0;
function serverSettings(){
  const st=me&&me.state&&me.state.settings;
  return (st&&typeof st==="object"&&!Array.isArray(st))?st:{};
}
function localSetting(key){try{return localStorage.getItem(key);}catch(e){return null;}}
function mirrorSetting(key,value){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,String(value));}catch(e){}}
function settingsOwnerMatches(){
  const owner=localSetting('glyphonyxSettingsOwner');
  return !owner||!me||owner===me.username;
}
function saveSettings(patch){
  if(!me||!patch||!Object.keys(patch).length)return;
  const cur=serverSettings();
  me.state.settings={...cur,...patch,
    music:{...(cur.music||{}),...(patch.music||{})}};
  if(!Object.keys(me.state.settings.music).length)delete me.state.settings.music;
  mirrorSetting('glyphonyxSettingsOwner',me.username);
  const body={settings:patch};
  settingsSaveQueue=settingsSaveQueue.then(async()=>{
    try{
      const d=await api("/api/settings",body);
      /* Le serveur renvoie l'ensemble fusionné : on ne l'applique que
         si aucun réglage plus récent n'est en attente derrière. */
      if(d&&d.settings&&me)me.state.settings={...d.settings,...serverSettings(),
        music:{...(d.settings.music||{}),...(serverSettings().music||{})}};
    }catch(e){/* hors-ligne : le miroir local garde le choix, resync à la prochaine connexion */}
  });
}
function saveSettingsDebounced(patch){
  if(!me)return;
  const cur=serverSettings();
  me.state.settings={...cur,...patch,music:{...(cur.music||{}),...(patch.music||{})}};
  clearTimeout(settingsSaveTimer);
  settingsSaveTimer=setTimeout(()=>saveSettings(patch),600);
}
function musicSettingsNow(){
  if(!window.GlyphonyxMusic)return null;
  const m=window.GlyphonyxMusic.getState();
  return {enabled:!!m.enabled,buttonVisible:!!m.buttonVisible,
    volume:Math.max(0,Math.min(100,Math.round(m.volume)||0)),
    trackIndex:Math.max(0,Math.floor(m.trackIndex)||0)};
}
/* À l'entrée dans le jeu (connexion ou session reprise) : le serveur
   fait foi et écrase le miroir local ; si le serveur n'a encore rien
   pour un réglage, la valeur locale existante est reprise et envoyée
   (migration douce, aucun choix du joueur n'est perdu). */
function syncPlayerSettings(){
  if(!me||settingsSyncedFor===me.username)return;
  settingsSyncedFor=me.username;
  const st=serverSettings();
  const mine=settingsOwnerMatches();
  const patch={};
  if(DECO_IDS.includes(st.deco))mirrorSetting('glyphonyxDecoMain',st.deco);
  else if(mine&&DECO_IDS.includes(localSetting('glyphonyxDecoMain')))patch.deco=localSetting('glyphonyxDecoMain');
  else mirrorSetting('glyphonyxDecoMain','c');
  if(st.view==="mobile"||st.view==="desktop")mirrorSetting('princyx-view',st.view);
  else if(mine&&["mobile","desktop"].includes(localSetting('princyx-view')))patch.view=localSetting('princyx-view');
  else if(!mine)mirrorSetting('princyx-view',null);
  if(typeof st.passQuestsOpen==="boolean"){passQuestsOpen=st.passQuestsOpen;mirrorSetting('princyx-pass-quests-open',st.passQuestsOpen?"1":"0");}
  else if(mine)patch.passQuestsOpen=passQuestsOpen;
  if(typeof st.bagBoostersOpen==="boolean"){bagBoostersOpen=st.bagBoostersOpen;mirrorSetting('princyx-bag-boosters-open',st.bagBoostersOpen?"1":"0");}
  else if(mine)patch.bagBoostersOpen=bagBoostersOpen;
  if(st.music&&typeof st.music==="object"){
    if(window.GlyphonyxMusic&&window.GlyphonyxMusic.applySettings)
      window.GlyphonyxMusic.applySettings(st.music);
  }else if(mine){
    const m=musicSettingsNow();if(m)patch.music=m;
  }
  mirrorSetting('glyphonyxSettingsOwner',me.username);
  if(Object.keys(patch).length)saveSettings(patch);
  applyView();applyProfileDeco();
}
function profileDeco(){
  const st=serverSettings();
  if(DECO_IDS.includes(st.deco))return st.deco;
  if(!settingsOwnerMatches())return 'c';
  const v=localSetting('glyphonyxDecoMain');
  return DECO_IDS.includes(v)?v:'c';
}
function applyProfileDeco(){const h=document.querySelector('.hprofile');if(!h)return;h.classList.remove('deco-a','deco-b','deco-c','deco-d');const d=profileDeco();if(d!=='none')h.classList.add('deco-'+d);const img=h.querySelector('.avatar-ring img');if(img&&me&&S().avatar)img.src='https://glyphonyx.vercel.app/avatar-'+S().avatar+'-hd-v1.webp';}
function frameBgStyle(){
  const img=THEME_FRAME_BGS[currentTheme()];
  return img?('background-image:linear-gradient(90deg,rgba(8,12,38,.84),rgba(8,12,38,.45) 70%,rgba(8,12,38,.55)),url("'+img+'?v=20261221-2")')
    :'background-image:linear-gradient(120deg,rgba(35,42,105,.96),rgba(13,18,51,.98))';
}
function validPlusColor(v){return /^#[0-9a-f]{6}$/i.test(String(v||""))?String(v).toLowerCase():null;}
function plusFrameDef(id){return PLUS_FRAMES.find(f=>f.id===id)||PLUS_FRAMES[0];}
function plusStyleOf(p){
  if(!p||typeof p!=="object")return null;
  let st=(p.plusStyle&&typeof p.plusStyle==="object")?p.plusStyle:null;
  if(!st&&me&&p.username===me.username){const g=plusInfo();st=g&&(g.style||{chatColor:g.chatColor,frame:g.frame});}
  if(!st&&isPlusPlayer(p))st={chatColor:"#ffcb05",frame:"crown"};
  if(!st||!isPlusPlayer(p))return null;
  return {chatColor:validPlusColor(st.chatColor)||"#ffcb05",frame:plusFrameDef(st.frame).id};
}
function myPlusStyle(){return plusAccess()?plusStyleOf({username:me&&me.username,glyphonyxPlus:true}):null;}
/* Signature VISUELLE d'un message : si l'auteur change d'avatar, de
   pseudo, de titre, de couleur ou de cadre, la signature change et les
   anciens messages sont re-rendus, même sans nouveau message. */
function chatVisualSig(msg){
  if(!msg)return "";
  const payload=msg.payload||{};
  const fromUser=msg.from_user||payload.username||"";
  const isMe=!!(me&&fromUser===me.username);
  const style=isMe?myPlusStyle():(msg.plusStyle||payload.plusStyle||null);
  return JSON.stringify([msg.id||"",msg.pending?"~":"",fromUser,
    isMe?displayName():(msg.displayName||payload.displayName||""),
    isMe?S().avatar:(msg.avatar||payload.avatar||""),
    isMe?myTitle():(msg.title||payload.title||null),
    msg.gameAdmin===true,
    isMe?plusAccess():(msg.glyphonyxPlus===true),
    style?[(style.chatColor||""),(style.frame||"")]:null,
    msg.guild||payload.guild||"",msg.guildMotif||payload.guildMotif||null,
    msg.guildRole||payload.guildRole||"",msg.text||payload.text||msg.message||""]);
}
/* Après un changement de mon avatar / couleur / cadre, mes anciens
   messages (global + guilde) prennent tout de suite le nouveau style. */
function patchAvatarRing(ring,keepFrame){
  if(!ring||!me)return;
  const def=avatarDef(S().avatar),st=myPlusStyle();
  if(!keepFrame){
    ring.classList.toggle("plus-frame",!!st);
    PLUS_FRAMES.forEach(f=>ring.classList.toggle("plus-frame-"+f.id,!!st&&st.frame===f.id));
  }
  if(!def)return;
  const pos=Array.isArray(def.pos)?def.pos:[.5,.3];
  ring.style.setProperty("--az",def.zoom||1.9);
  ring.style.setProperty("--ax",pos[0]);
  ring.style.setProperty("--ay",pos[1]);
  ring.title=(def.name||S().avatar)
    +(st&&!keepFrame?" · Glyphonyx+ · "+plusFrameDef(st.frame).label:"");
  const url=avatarImgURL(def.image);
  const img=ring.querySelector("img");
  if(img&&url&&img.getAttribute("src")!==url){img.src=url;img.alt=def.name||"";}
  else if(!img&&url)
    ring.insertAdjacentHTML("beforeend",
      '<span class="avatar-clip"><img src="'+esc(url)+'" alt="'+esc(def.name||"")+'"></span>');
}
function patchOwnChatDOM(){
  if(!me)return;
  const st=myPlusStyle();
  document.querySelectorAll(".chatmsg.me").forEach(msg=>{
    patchAvatarRing(msg.querySelector(".avatar-ring"));
    const bubble=msg.querySelector(".bubble");
    if(bubble){
      if(st)bubble.style.setProperty("--plus-chat",st.chatColor);
      else bubble.style.removeProperty("--plus-chat");
    }
    const who=msg.querySelector(".who");
    if(who){
      const nameEl=who.querySelector(".admin-name,.plus-name");
      if(nameEl)nameEl.textContent=displayName();
      const old=who.querySelector(".titlebadge");
      const html=titleBadgeHTML(myTitle());
      if(old&&html)old.outerHTML=html;
      else if(old)old.remove();
      else if(html&&nameEl)nameEl.insertAdjacentHTML("afterend",html);
    }
  });
}
function refreshOwnChatMessages(){
  if(!me)return;
  const patch=m=>{
    if(m&&m.from_user===me.username){
      m.displayName=displayName();m.avatar=S().avatar;m.title=myTitle();
      m.glyphonyxPlus=plusAccess();m.plusStyle=myPlusStyle();
      if(m.payload){m.payload.displayName=m.displayName;m.payload.avatar=m.avatar;
        m.payload.title=m.title;m.payload.glyphonyxPlus=m.glyphonyxPlus;m.payload.plusStyle=m.plusStyle;}
    }
    return m;
  };
  globalChat.messages=(globalChat.messages||[]).map(patch);
  globalChat.pending=(globalChat.pending||[]).map(patch);
  if(social.data&&Array.isArray(social.data.guildChat))
    social.data.guildChat=social.data.guildChat.map(patch);
  /* Patch en place uniquement : reconstruire les chats (30 + 50 messages
     avec images) bloquait le paint sur mobile, d'où l'impression de lenteur
     malgré l'optimiste. On met aussi les signatures à jour pour que le
     prochain sondage ne re-rende rien. */
  patchOwnChatDOM();
  const visible=globalChat.messages.slice(-GLOBAL_CHAT_VISIBLE_MAX);
  globalChat.renderedSig=(globalChat.loading&&!visible.length?"loading"
    :visible.map(chatVisualSig).join("|"))+"#"+(adm.unlocked?"adm":"");
  if(social.data)social.guildChatRenderedSig=guildChatSig(social.data.guildChat||[]);
}
/* avatar : id, ou résumé joueur {avatar,displayName,username} */
function avatarHTML(avatar,sizeCls,label){
  let id=avatar,name=label||"";
  if(avatar&&typeof avatar==="object"){id=avatar.avatar;name=name||avatar.displayName||avatar.username||"";}
  const plusStyle=(avatar&&typeof avatar==="object")?plusStyleOf(avatar):null;
  const plusFrame=!!plusStyle;
  const frameDef=plusStyle?plusFrameDef(plusStyle.frame):null;
  const def=id?avatarDef(id):null;
  const shown=(def&&def.name)||name||"?";
  const initial=String(shown).trim().charAt(0).toUpperCase()||"?";
  const url=def?avatarImgURL(def.image):"";
  const pos=(def&&Array.isArray(def.pos))?def.pos:[.5,.3], zoom=(def&&def.zoom)||1.9;
  return '<span class="avatar-ring '+(sizeCls||"avatar-sm")+(plusFrame?" plus-frame plus-frame-"+frameDef.id:"")+'" title="'+esc(shown)+(plusFrame?" · Glyphonyx+ · "+frameDef.label:"")+'" style="--az:'+zoom+';--ax:'+pos[0]+';--ay:'+pos[1]+'">'
    +esc(initial)
    +(url?'<span class="avatar-clip"><img src="'+esc(url)+'" alt="'+esc(shown)+'" loading="lazy" decoding="async" onerror="this.remove()"></span>':"")
    +'</span>';
}
function summaryName(p){return (p&&(p.displayName||p.username))||"?";}
/* Admins du jeu : pseudo bleu. Le serveur envoie gameAdmin (basé sur le
   nom de compte unique) ; repli local sur le username uniquement,
   jamais sur le pseudo affiché modifiable. */
const GAME_ADMIN_USERNAMES=new Set(["nyx","princeleonidas","test123"]);
function isGameAdmin(p){
  if(!p)return false;
  if(typeof p==="object"&&p.gameAdmin===true)return true;
  const un=typeof p==="string"?p:p.username;
  return !!un&&GAME_ADMIN_USERNAMES.has(String(un).trim().toLowerCase());
}
function adminNameHTML(p,name){
  const shown=name!==undefined?name:summaryName(p);
  const cls=(isGameAdmin(p)?"admin-name":"")+(isPlusPlayer(p)?(isGameAdmin(p)?" ":"")+"plus-name":"");
  return cls?'<span class="'+cls+'">'+esc(shown)+'</span>':esc(shown);
}
function myNameHTML(){return adminNameHTML({username:me&&me.username,gameAdmin:!!(M()&&M().gameAdmin),glyphonyxPlus:plusAccess()},displayName());}
function myAvatarHTML(sizeCls){
  return avatarHTML({avatar:S().avatar,displayName:displayName(),username:me&&me.username,glyphonyxPlus:plusAccess(),plusStyle:myPlusStyle()},sizeCls,displayName())
    .replace('class="avatar-ring','data-own-avatar="1" class="avatar-ring');
}
/* Titres : résumé {id,label,icon,adminOnly} venu du serveur, ou id du joueur courant */
function titleList(){return (me&&M().titles)||[];}
function myTitle(){
  const t=titleList().find(x=>x.id===S().title);
  if(t)return t.id==="none"?null:t;
  return (M().title&&M().title.id===S().title)?M().title:null;
}
function titleBadgeHTML(p){
  let t=null;
  if(p&&typeof p==="object")t=p.title||(p.label?p:null);
  else if(typeof p==="string")t=titleList().find(x=>x.id===p)||null;
  if(!t||!t.label||t.id==="none")return "";
  return '<span class="titlebadge'+(t.adminOnly||t.id==="admin"?" admin":"")+'">'
    +esc(t.icon||"🏷️")+" "+esc(t.label)+"</span>";
}
function passBadgeHTML(p){
  const active=p===true||!!(p&&typeof p==="object"&&(p.passPremium===true||p.premium===true));
  return active?'<span class="passbadge" title="Pass premium actif">🔥 PASS</span>':"";
}
function myPassBadgeHTML(){return passBadgeHTML(!!(me&&M().pass&&M().pass.premium));}
/* Glyphonyx+ test : le serveur décide (admins = accès direct,
   joueur débloqué uniquement par la commande ADM). Aucun paiement. */
function plusInfo(){return (me&&M().glyphonyxPlus&&typeof M().glyphonyxPlus==="object")?M().glyphonyxPlus:null;}
function plusAccess(){
  const g=plusInfo();
  if(g)return g.unlocked===true||g.adminAccess===true||g.granted===true;
  return !!(me&&M().gameAdmin);
}
function isPlusPlayer(p){
  if(p===true)return true;
  if(!p||typeof p!=="object")return false;
  if(p.glyphonyxPlus===true)return true;
  if(p.glyphonyxPlus&&typeof p.glyphonyxPlus==="object"&&p.glyphonyxPlus.unlocked===true)return true;
  if(me&&p.username&&p.username===me.username&&plusAccess())return true;
  return isGameAdmin(p); /* admins : Glyphonyx+ actif d'office */
}
function plusBadgeHTML(p){
  return isPlusPlayer(p)?'<span class="plusbadge" title="Glyphonyx+">👑+</span>':"";
}
function myPlusBadgeHTML(){return plusAccess()?'<span class="plusbadge" title="Glyphonyx+">👑+</span>':"";}
function nameWithTitleHTML(p){
  return adminNameHTML(p)+titleBadgeHTML(p)+passBadgeHTML(p)+plusBadgeHTML(p);
}
function parseTime(v){
  if(v===null||v===undefined||v==="")return 0;
  if(typeof v==="number")return v<1e12?v*1000:v;
  const t=Date.parse(v);return isNaN(t)?0:t;
}
function timeAgo(v){
  const t=parseTime(v);if(!t)return "";
  const sec=Math.max(0,Math.floor((Date.now()-t)/1000));
  if(sec<90)return "à l’instant";
  const min=Math.floor(sec/60);
  if(min<60)return "il y a "+min+" min";
  const h=Math.floor(min/60);
  if(h<24)return "il y a "+h+" h";
  const d=Math.floor(h/24);
  if(d<30)return "il y a "+d+" j";
  return "le "+fmtDate(t);
}
function statusHTML(p){
  if(p&&p.online)return '<span class="status on"><i></i>Connecté</span>';
  const ago=p?timeAgo(p.lastSeen):"";
  return '<span class="status"><i></i>Hors ligne'+(ago?" · "+esc(ago):"")+'</span>';
}
function playerNameBtn(p){
  const un=(p&&p.username)||"";
  const badge=(un===me.username?titleBadgeHTML(myTitle())+myPassBadgeHTML()+myPlusBadgeHTML():titleBadgeHTML(p)+passBadgeHTML(p)+plusBadgeHTML(p));
  if(!un||un===me.username)return '<b>'+adminNameHTML(p)+'</b>'+badge+(un===me.username?" (toi)":"");
  return '<button class="namebtn'+(isGameAdmin(p)?" admin-name":"")+(isPlusPlayer(p)?" plus-name":"")+'" data-act="player-profile" data-username="'+esc(un)+'">'+esc(summaryName(p))+'</button>'+badge;
}
function playerRowHTML(p,actions,sub,clickable){
  const un=(p&&p.username)||"";
  return '<div class="playerrow"'+(clickable&&un?' data-act="player-profile" data-username="'+esc(un)+'" role="button" tabindex="0" title="Voir le profil" style="cursor:pointer"':"")+' data-search="'+esc((summaryName(p)+" "+un).toLowerCase())+'">'
    +avatarHTML(p,"avatar-md")
    +'<div class="grow"><div class="pname">'+playerNameBtn(p)
    +(un&&summaryName(p)!==un?' <span class="faint small">@'+esc(un)+'</span>':"")+'</div>'
    +'<div>'+statusHTML(p)
    +(p&&p.guild?' <span class="small muted">· '+esc((p.guildMotif&&p.guildMotif.icon)||"🛡️")+" "+esc(typeof p.guild==="object"?(p.guild.name||""):p.guild)+'</span>':"")
    +(p&&p.guildRole&&p.guildRole!=="member"?' <span class="chip rolechip '+esc(p.guildRole)+'">'+(p.guildRole==="leader"?"👑 Chef":"🛡️ Bras droit")+'</span>':"")
    +(p&&p.grade?' <span class="small muted">· '+esc(p.grade)+'</span>':"")
    +(p&&p.cards!==undefined?' <span class="small muted">· '+fmt(p.cards)+' cartes</span>':"")
    +'</div>'+(sub||"")+'</div>'
    +(actions?'<div class="btnrow">'+actions+'</div>':"")
    +(clickable?'<span aria-hidden="true" style="font-size:1.4rem;opacity:.65;padding:0 2px">›</span>':"")
    +'</div>';
}
function socialData(){
  return social.data||{friends:[],requestsIn:[],requestsOut:[],players:[],guildChat:[],guildMembers:[],guild:null,myGuild:null,guildRequestsIn:[],guildRequestsOut:[]};
}
async function loadSocial(force){
  if(!me)return;
  if(social.loading){
    if(force)social.reloadQueued=true; // une action vient d'avoir lieu : on rechargera juste après
    return social.loadingPromise;
  }
  if(social.data&&!force)return;
  social.loading=true;
  social.loadingPromise=(async()=>{
  try{
    const d=await api("/api/social");
    social.data={
      friends:Array.isArray(d.friends)?d.friends:[],
      requestsIn:Array.isArray(d.requestsIn)?d.requestsIn:[],
      requestsOut:Array.isArray(d.requestsOut)?d.requestsOut:[],
      players:Array.isArray(d.players)?d.players:[],
      guildChat:Array.isArray(d.guildChat)?d.guildChat:[],globalChat:Array.isArray(d.globalChat)?d.globalChat:[],
      guildMembers:Array.isArray(d.guildMembers)?d.guildMembers:[],
      guild:d.myGuild||d.guild||null,myGuild:d.myGuild||d.guild||null,
      guildRequestsIn:Array.isArray(d.guildRequestsIn)?d.guildRequestsIn:[],
      guildRequestsOut:Array.isArray(d.guildRequestsOut)?d.guildRequestsOut:[]};
    if(Array.isArray(d.guildMotifs)&&d.guildMotifs.length)M().guildMotifs=d.guildMotifs;
    if(Array.isArray(d.guildJoinModes)&&d.guildJoinModes.length)M().guildJoinModes=d.guildJoinModes;
    social.error="";
  }catch(e){
    /* Ancien serveur sans /api/social : on garde l'app utilisable */
    social.error=e.message||"Social indisponible";
    if(!social.data)social.data={friends:[],requestsIn:[],requestsOut:[],players:[],guildChat:[],guildMembers:[],guild:null,myGuild:null,guildRequestsIn:[],guildRequestsOut:[]};
  }
  social.loading=false;
  if(social.reloadQueued){social.reloadQueued=false;await loadSocial(true);return;}
  if(social.data&&Array.isArray(social.data.globalChat))setGlobalChatMessages(social.data.globalChat,undefined,{});
  renderMenu();
  if(currentPage==="friends"){renderFriends();observeLazy($("page-friends"));}
  if(currentPage==="arena"){renderArena();observeLazy($("page-arena"));}
  if(currentPage==="guilds"){renderGuilds();observeLazy($("page-guilds"));scrollChatBottom();}
  })();
  return social.loadingPromise;
}
function allPlayers(){
  const map={};
  const d=socialData();
  [...(d.players||[]),...(d.friends||[])].forEach(p=>{
    if(p&&p.username&&p.username!==me.username)map[p.username]=Object.assign({},map[p.username]||{},p);
  });
  return Object.values(map).sort((a,b)=>
    ((b.online?1:0)-(a.online?1:0))||summaryName(a).localeCompare(summaryName(b),"fr"));
}
function isFriendUser(un){return socialData().friends.some(f=>f.username===un);}
function friendPendingUser(un){
  const d=socialData();
  return d.requestsOut.some(r=>(r.to_user||(r.to&&r.to.username))===un)
      || d.requestsIn.some(r=>(r.from_user||(r.from&&r.from.username))===un);
}
function pendingOffersCount(){
  return (arena.offers||[]).filter(o=>offerToUser(o)===me.username&&(!o.status||o.status==="pending")).length;
}
function socialErrorHTML(){
  if(!social.error)return "";
  return '<div class="socialerr">Le social (amis, chat, joueurs en ligne) n’est pas encore disponible sur le serveur : '
    +esc(social.error)+'. Le reste du jeu fonctionne normalement.'
    +'<div class="btnrow"><button class="btn alt small" data-act="social-refresh">Réessayer</button></div></div>';
}

/* ---------------- Toasts balayables ---------------- */
function toast(msg,kind){
  const box=$("toasts");if(!box)return;
  const d=document.createElement("div");
  d.className="toast"+(kind==="error"?" error":kind==="success"?" success":"");
  const icon=kind==="error"?"⚠️":kind==="gold"?"🏆":kind==="success"?"✅":"ℹ️";
  d.innerHTML='<span>'+icon+'</span><span class="tx">'+esc(msg)+'</span><button class="x" aria-label="Fermer">✕</button>';
  const kill=()=>{d.classList.add("out");setTimeout(()=>d.remove(),240);};
  d.querySelector(".x").onclick=kill;
  let x0=null,dx=0;
  d.addEventListener("pointerdown",e=>{x0=e.clientX;dx=0;d.setPointerCapture(e.pointerId);});
  d.addEventListener("pointermove",e=>{
    if(x0===null)return;dx=e.clientX-x0;
    d.style.transform="translateX("+dx+"px)";d.style.opacity=String(clamp(1-Math.abs(dx)/260,.25,1));
  });
  const end=()=>{if(x0===null)return;
    if(Math.abs(dx)>72){d.style.transition=".22s";d.style.transform="translateX("+(dx>0?420:-420)+"px)";d.style.opacity="0";setTimeout(()=>d.remove(),230);}
    else{d.style.transition=".2s";d.style.transform="";d.style.opacity="";}
    x0=null;dx=0;};
  d.addEventListener("pointerup",end);d.addEventListener("pointercancel",end);
  box.appendChild(d);
  while(box.children.length>5)box.firstChild.remove();
  setTimeout(()=>{if(d.isConnected)kill();},8000);
}

/* ---------------- Plein écran ---------------- */
function isFullscreen(){
  return !!(document.fullscreenElement||document.webkitFullscreenElement);
}
const FS_ENTER_OLD='<svg class="icn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>';
const FS_EXIT_OLD='<svg class="icn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg>';
const FS_ENTER=TOPIC.fsEnter;const FS_EXIT=TOPIC.fsExit;
function syncFullscreenUI(){
  const on=isFullscreen();
  document.querySelectorAll('[data-act="fullscreen"]').forEach(b=>{
    b.setAttribute("aria-pressed",on?"true":"false");
    if(b.id==="fullscreenBtn"){
      b.innerHTML=on?FS_EXIT:FS_ENTER;
      b.title=on?"Quitter le plein écran":"Plein écran";
      b.setAttribute("aria-label",on?"Quitter le plein écran":"Passer en plein écran");
    }
    const lbl=b.querySelector(".fs-label");
    if(lbl)lbl.textContent=on?"Quitter le plein écran":"Plein écran";
  });
}
async function toggleFullscreen(){
  try{
    if(isFullscreen()){
      if(document.exitFullscreen)await document.exitFullscreen();
      else if(document.webkitExitFullscreen)document.webkitExitFullscreen();
      else throw new Error("unsupported");
    }else{
      const root=document.documentElement;
      if(root.requestFullscreen){
        try{await root.requestFullscreen({navigationUI:"hide"});}
        catch(e){
          /* Certains navigateurs refusent les options : réessai simple,
             sauf si c'est un vrai refus d'autorisation. */
          if(e&&e.name==="TypeError")await root.requestFullscreen();
          else throw e;
        }
      }else if(root.webkitRequestFullscreen){
        root.webkitRequestFullscreen();
      }else{
        toast("Le plein écran n’est pas disponible sur ce navigateur. Sur iPhone, ajoute Glyphonyx à l’écran d’accueil pour jouer sans les barres de Safari.","error");
        return;
      }
      toast("Plein écran activé ! Appuie à nouveau sur le bouton pour sortir.","success");
    }
  }catch(e){
    toast("Ton navigateur a refusé le plein écran. Essaie depuis le bouton du haut, ou ajoute Glyphonyx à l’écran d’accueil.","error");
  }
  syncFullscreenUI();
}
document.addEventListener("fullscreenchange",syncFullscreenUI);
document.addEventListener("webkitfullscreenchange",syncFullscreenUI);
syncFullscreenUI();

/* ---------------- Chargement d'images par lots ----------------
   File d'attente, ~6 simultanées, IntersectionObserver,
   réessais low.webp (3) puis high.webp, cache mémoire. */
const imgCache={};           // base -> URL qui a fonctionné
const imgFailed={};          // base -> true
const imgQueue=[];let imgActive=0;const IMG_MAX=6;
const imgObserver=("IntersectionObserver" in window)?new IntersectionObserver(entries=>{
  entries.forEach(en=>{if(en.isIntersecting){imgObserver.unobserve(en.target);enqueueImg(en.target);}});
},{rootMargin:"420px"}):null;
function observeLazy(root){
  (root||document).querySelectorAll("img.lazy[data-base]").forEach(img=>{
    if(img.dataset.obs)return;img.dataset.obs="1";
    if(img.classList.contains("best-fixed")||!imgObserver)enqueueImg(img);else imgObserver.observe(img);
  });
}
function enqueueImg(img){
  const base=img.dataset.base;
  if(!base){markImgFailed(img);return;}
  if(imgCache[base]){setImgSrc(img,imgCache[base]);return;}
  if(imgFailed[base]){markImgFailed(img);return;}
  imgQueue.push(img);pumpImgQueue();
}
function pumpImgQueue(){
  while(imgActive<IMG_MAX&&imgQueue.length){
    const img=imgQueue.shift();
    if(!img.isConnected)continue;
    imgActive++;
    loadCardImg(img.dataset.base).then(url=>{
      imgActive--;
      if(url&&img.isConnected)setImgSrc(img,url);
      else if(img.isConnected)markImgFailed(img);
      pumpImgQueue();
    });
  }
}
function tryLoad(url){
  return new Promise(res=>{
    const i=new Image();
    i.onload=()=>res(url);i.onerror=()=>res(null);
    i.src=url;
  });
}
async function loadCardImg(base){
  if(imgCache[base])return imgCache[base];
  if(imgFailed[base])return null;
  const direct=/\.(webp|png|jpe?g|gif|svg)(\?.*)?$/i.test(base)||(/^https?:\/\//i.test(base)&&!/assets\.tcgdex\.net/i.test(base));
  const seq=direct?[base,base]:[base+"/low.webp",base+"/low.webp",base+"/low.webp",base+"/high.webp",base+"/high.webp"];
  for(let k=0;k<seq.length;k++){
    if(k>0)await new Promise(r=>setTimeout(r,380*k));
    const ok=await tryLoad(seq[k]);
    if(ok){imgCache[base]=ok;return ok;}
  }
  imgFailed[base]=true;return null;
}
function setImgSrc(img,url){
  img.src=url;img.classList.add("loaded");
  const ph=img.parentElement&&img.parentElement.querySelector(".ph");
  if(ph)ph.style.display="none";
}
function markImgFailed(img){
  img.style.display="none";
  const wrap=img.parentElement;
  if(wrap){wrap.classList.add("failed");
    const ph=wrap.querySelector(".ph");if(ph)ph.style.display="block";}
}
/* HTML d'une image de carte avec placeholder propre */
function cardImgHTML(card,extraCls){
  const name=card?(card.name||card.id||"Carte"):"Carte";
  const base=card&&card.image?card.image:"";
  const cached=base?imgCache[base]:"";
  const fixed=(extraCls||"").indexOf("best-fixed")>=0;
  return '<div class="cardimg '+(extraCls||"")+'">'
    +'<span class="ph"'+(cached?' style="display:none"':"")+'><span class="phball">🎴</span>'+esc(name)+'</span>'
    +(base?'<img class="lazy'+(fixed?" best-fixed":"")+(cached?" loaded":"")+'" data-base="'+esc(base)+'"'+(cached?' src="'+esc(cached)+'"':"")+' alt="'+esc(name)+'" loading="'+(fixed?"eager":"lazy")+'"'+(fixed?' fetchpriority="high"':"")+' decoding="async">':"")
    +'</div>';
}
function logoURL(logo){
  if(!logo)return "";
  return /\.(webp|png|jpe?g|svg)$/i.test(logo)?logo:logo+".webp";
}
function setInitials(name){
  const w=String(name||"?").replace(/[^\p{L}\p{N} ]/gu," ").split(/\s+/).filter(Boolean);
  return esc(((w[0]||"?")[0]+((w[1]||"")[0]||"")).toUpperCase());
}
/* Replis logo : FR webp -> FR png -> EN webp -> EN png -> badge.
   Aucun HTML dans l'attribut onerror (ça cassait la balise et affichait du code). */
function logoFallbacks(logo){
  if(!logo)return [];
  const base=String(logo).replace(/\.(webp|png|jpe?g|svg)$/i,"");
  const en=base.replace("assets.tcgdex.net/fr/","assets.tcgdex.net/en/");
  const fr=base.replace("assets.tcgdex.net/en/","assets.tcgdex.net/fr/");
  return [...new Set([logoURL(logo),fr+".webp",fr+".png",en+".webp",en+".png"])];
}
function logoFallback(img){
  const rest=(img.dataset.fb||"").split("|").filter(Boolean);
  if(rest.length){img.dataset.fb=rest.slice(1).join("|");img.src=rest[0];return;}
  img.onerror=null;img.remove();
  const badge=img.parentElement&&img.parentElement.querySelector(".setbadge");
  if(badge)badge.hidden=false;
}
function logoImgHTML(set,cls){
  if(!set)return "";
  const badge='<span class="setbadge" aria-hidden="true"'+(set.logo?" hidden":"")+'>'+setInitials(set.name)+'</span>';
  if(!set.logo)return '<span class="setlogo">'+badge+'</span>';
  const urls=set.logoCard?[set.logo]:logoFallbacks(set.logo);
  return '<span class="setlogo"><img class="'+(cls||"")+(set.logoCard?" setcardimg":"")+'" src="'+esc(urls[0])+'" alt="'+esc(set.name||"")+'" loading="lazy" decoding="async" '
    +'data-fb="'+esc(urls.slice(1).join("|"))+'" onerror="logoFallback(this)">'+badge+'</span>';
}

/* Recadrage des sachets : certaines images de boosters ont du blanc
   (ou du transparent) autour du sachet. On analyse les pixels d'une
   copie CORS de l'image, on ne garde que la boîte englobante du
   sachet (marges quasi blanches/transparentes retirées, 1 px de
   sécurité conservé pour ne rien couper), et on remplace l'image
   par la version recadrée. Si l'analyse est impossible (pas de
   CORS, image déjà serrée), l'image d'origine est gardée telle
   quelle, en object-fit:contain : le sachet reste entier. */
const boosterTrimCache={};
function applyBoosterTrim(img,entry){
  if(!img||!entry||entry==="none")return;
  img.dataset.trimmed="1";
  if(img.classList.contains("packbooster")&&img.parentElement)
    img.parentElement.style.aspectRatio=entry.w+"/"+entry.h;
  img.src=entry.url;
}
function trimBooster(img){
  if(!img||img.dataset.trimmed)return;
  const src=img.dataset.bsrc||"";
  if(!src||img.getAttribute("src")!==src)return; /* repli logo : on ne touche pas */
  const cached=boosterTrimCache[src];
  if(cached!==undefined){applyBoosterTrim(img,cached);return;}
  boosterTrimCache[src]="none"; /* évite les analyses en double */
  const probe=new Image();
  probe.crossOrigin="anonymous";
  probe.referrerPolicy="no-referrer";
  probe.onload=function(){
    try{
      const w=probe.naturalWidth,h=probe.naturalHeight;
      if(!w||!h)return;
      const cv=document.createElement("canvas");cv.width=w;cv.height=h;
      const cx=cv.getContext("2d",{willReadFrequently:true});
      cx.drawImage(probe,0,0);
      const d=cx.getImageData(0,0,w,h).data;
      let minX=w,minY=h,maxX=-1,maxY=-1;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        if(d[i+3]<=16)continue;                              /* transparent */
        if(d[i]>=250&&d[i+1]>=250&&d[i+2]>=250)continue;    /* blanc du fond */
        if(x<minX)minX=x;if(x>maxX)maxX=x;
        if(y<minY)minY=y;if(y>maxY)maxY=y;
      }
      if(maxX<0)return;
      /* Rien à recadrer, ou boîte suspecte : on garde l'original. */
      if(minX<3&&minY<3&&w-1-maxX<3&&h-1-maxY<3)return;
      if(maxX-minX+1<w*.4||maxY-minY+1<h*.4)return;
      minX=Math.max(0,minX-1);minY=Math.max(0,minY-1);
      maxX=Math.min(w-1,maxX+1);maxY=Math.min(h-1,maxY+1);
      const cw=maxX-minX+1,ch=maxY-minY+1;
      const out=document.createElement("canvas");out.width=cw;out.height=ch;
      out.getContext("2d").drawImage(cv,minX,minY,cw,ch,0,0,cw,ch);
      const entry={url:out.toDataURL("image/png"),w:cw,h:ch};
      boosterTrimCache[src]=entry;
      /* Applique à toutes les occurrences déjà affichées de ce sachet. */
      document.querySelectorAll("img[data-bsrc]").forEach(el=>{
        if(el.dataset.bsrc===src&&el.getAttribute("src")===src)applyBoosterTrim(el,entry);
      });
    }catch(e){/* canvas bloqué : image d'origine conservée */}
  };
  probe.onerror=function(){/* pas de CORS : image d'origine conservée */};
  probe.src=src;
}

/* Pochette d'ouverture : vrai booster plein cadre par-dessus le visuel
   dessiné (logo + titre), qui réapparaît si l'image échoue. */
function packVisualHTML(set,title,foot,id){
  return '<div class="packvisual'+(set&&set.booster?" has-booster":"")+'"'+(id?' id="'+id+'"':"")+'>'
    +(set?logoImgHTML(set,""):"")
    +'<div class="pt">'+esc(title)+'</div><div>'+(foot||"✨")+'</div>'
    +(set&&set.booster?'<img class="packbooster" src="'+esc(set.booster)+'" alt="Booster '+esc(set.name||title)+'" referrerpolicy="no-referrer" data-bsrc="'+esc(set.booster)+'" onload="trimBooster(this)" onerror="this.parentElement.classList.remove(\'has-booster\');this.remove()">':"")
    +'</div>';
}

/* ---------------- Helpers cartes ---------------- */
function rarityClass(card){
  const r=String((card&&card.rarity)||"").toLowerCase();
  const rank=(card&&card.rank)||0;
  if(/légendaire secrète|rgb rare|1re édition/.test(r)||rank>=8)return "rar-legendary";
  if(/secret|rainbow|gold|hyper|illustration spéciale|special/.test(r)||rank>=95)return "rar-secret";
  if(/ultra|vmax|vstar|gx|ex\b|full art|alt/.test(r)||rank>=80)return "rar-ultra";
  if(/holo|brillant|shiny|radiant|radieux/.test(r)||rank>=62)return "rar-holo";
  if(/rare/.test(r)||rank>=45)return "rar-rare";
  if(/peu commune|uncommon/.test(r)||rank>=22)return "rar-uncommon";
  return "rar-common";
}
function rarityLabel(card){return (card&&card.rarity)||"Commune";}
function setNameOf(id){const s=setById[id];return s?s.name:id;}
function parsePackKey(key){
  const i=key.indexOf("|");
  if(i<0)return{setId:key,type:""};
  return{setId:key.slice(0,i),type:key.slice(i+1)};
}
function packLabel(key){
  const p=parsePackKey(key);
  return setNameOf(p.setId)+(p.type?" — "+(TYPE_ICON[p.type]||"")+" "+p.type:"");
}
function fmtCountdown(until){
  let ms=until-Date.now();
  if(ms<=0)return "maintenant";
  const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),
        m=Math.floor(s%3600/60),sec=s%60;
  if(d>0)return d+" j "+h+" h";
  if(h>0)return h+" h "+String(m).padStart(2,"0")+" min";
  if(m>0)return m+" min "+String(sec).padStart(2,"0")+" s";
  return sec+" s";
}
function fmtDate(ts){
  if(!ts)return "";
  const d=new Date(ts);
  return isNaN(d)?"":d.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
}
function questKey(q){
  const now=new Date();
  if(q.weekly){
    const onejan=new Date(now.getFullYear(),0,1);
    const week=Math.ceil((((now-onejan)/86400000)+onejan.getDay()+1)/7);
    return q.id+"-w"+now.getFullYear()+"-"+week;
  }
  return q.id+"-"+now.toISOString().slice(0,10);
}
function seenQuests(){
  try{return JSON.parse(localStorage.getItem("princyx-seen-quests-"+(me?me.username:""))||"[]");}
  catch(e){return[];}
}
function unseenDoneQuests(){
  if(!me)return 0;
  const seen=seenQuests();
  return M().quests.filter(q=>q.done&&!seen.includes(questKey(q))).length;
}
function markQuestsSeen(){
  if(!me)return;
  const seen=new Set(seenQuests());
  M().quests.filter(q=>q.done).forEach(q=>seen.add(questKey(q)));
  localStorage.setItem("princyx-seen-quests-"+me.username,JSON.stringify([...seen].slice(-120)));
}

/* ---------------- Affichage mobile / ordinateur ---------------- */
function viewMode(){
  const st=serverSettings();
  if(me&&(st.view==="mobile"||st.view==="desktop"))return st.view;
  const v=localSetting("princyx-view");
  if(settingsOwnerMatches()&&(v==="mobile"||v==="desktop"))return v;
  return window.innerWidth<=760?"mobile":"desktop";
}
function applyView(){
  const v=viewMode();
  document.body.classList.toggle("view-mobile",v==="mobile");
  document.body.classList.toggle("view-desktop",v==="desktop");
  const lbl=$("viewLbl");if(lbl)lbl.textContent=v==="mobile"?"Mobile":"Ordi";
}
function toggleView(){
  const next=viewMode()==="mobile"?"desktop":"mobile";
  mirrorSetting("princyx-view",next);saveSettings({view:next});
  applyView();
  toast(next==="mobile"?"📱 Affichage mobile":"🖥️ Affichage ordinateur");
}

/* ---------------- Navigation (menu dépliable) ---------------- */
const PAGES=[
  {id:"home",icon:"home",label:"Accueil",group:"Jeu"},
  {id:"shop",icon:"shop",label:"Boutique"},
  {id:"collection",icon:"cards",label:"Collection"},
  {id:"arena",icon:"swords",label:"Arène"},
  {id:"quests",icon:"target",label:"Quêtes"},
  {id:"pass",icon:"flame",label:"Pass de saison"},
  {id:"plus",icon:"crown",label:"Glyphonyx+"},
  {id:"guilds",icon:"shield",label:"Guildes",group:"Social"},
  {id:"friends",icon:"users",label:"Amis"},
  {id:"mailbox",icon:"bell",label:"Notifications & cadeaux"},
  {id:"profile",icon:"user",label:"Profil",group:"Compte"},
  {id:"settings",icon:"gear",label:"Paramètres"}
];
function menuBadge(id){
  if(!me)return 0;
  if(id==="friends")return socialData().requestsIn.length;
  if(id==="arena")return pendingOffersCount();
  if(id==="guilds")return (socialData().guildRequestsIn||[]).length;
  if(id==="home"){const at=M().dailyAvailableAt;return (!at||at<=Date.now())?1:0;}
  if(id==="mailbox")return (M().mailbox&&M().mailbox.pending)||0;
  if(id==="plus"){const g=plusInfo();return (g&&g.daily&&g.daily.available)?1:0;}
  if(id==="quests")return unseenDoneQuests();
  if(id==="pass"&&M().pass){
    const p=M().pass;
    return p.quests.filter(q=>q.claimable).length
      +p.levels.reduce((a,l)=>a+(l.free&&l.free.claimable?1:0)+(l.premium&&l.premium.claimable?1:0),0);
  }
  return 0;
}
let menuRenderSig="";
function renderMenu(keepPanel){
  const panel=$("menuPanel");if(!panel||!me)return;
  const total=PAGES.reduce((a,p)=>a+menuBadge(p.id),0);
  const mb=$("menuBtn");
  if(mb){
    let b=mb.querySelector(".mbadge");
    if(total>0){if(!b){b=document.createElement("span");b.className="mbadge";mb.appendChild(b);}b.textContent=total>99?"99":total;}
    else if(b)b.remove();
  }
  if(keepPanel)return; // menu ouvert : badge à jour, panneau intact
  /* Anti-re-rendu : appelé à chaque action et chaque sondage, le menu
     ne se reconstruit que si quelque chose d'affiché a changé. */
  const menuSig=[me.username,currentPage,total,S().coins,M().counts.packs,S().avatar,
    displayName(),M().grade,JSON.stringify(myTitle()),plusAccess(),JSON.stringify(myPlusStyle()),
    !!(M().pass&&M().pass.premium),
    PAGES.map(pg=>menuBadge(pg.id)).join(",")].join("|");
  if(menuSig===menuRenderSig&&panel.innerHTML)return;
  menuRenderSig=menuSig;
  /* Cadre du menu en 3 lignes : 1) pseudo + titre + PASS + 👑+ si présent,
     2) @pseudo · grade, 3) pièces · boosters. Taille compacte si la
     1re ligne est longue, pour qu'elle tienne sans passer à la ligne. */
  const menuTitle=myTitle();
  const menuBadges=titleBadgeHTML(menuTitle)+myPassBadgeHTML()+myPlusBadgeHTML();
  const menuLine1Units=displayName().length*1.15
    +((menuTitle&&menuTitle.label)?menuTitle.label.length+3:0)
    +((M().pass&&M().pass.premium)?7:0)+(plusAccess()?4:0);
  const menuLine2Units=(me.username.length+(M().grade||"Dresseur").length+3)*.92;
  const menuLine3Units=(fmt(S().coins).length+fmt(M().counts.packs).length+19)*.92;
  const menuUnits=Math.max(menuLine1Units,menuLine2Units,menuLine3Units);
  const menuHeadCls=menuUnits>34?" menu-xxcompact":menuUnits>29?" menu-xcompact":menuUnits>23?" menu-compact":"";
  panel.innerHTML=
    '<div class="menu-head'+menuHeadCls+'"><button class="menu-me" data-act="player-profile" data-username="'+esc(me.username)+'" aria-label="Voir mon profil public">'
    +myAvatarHTML("avatar-md")
    +'<span class="grow"><span class="menu-line1"><span class="mn">'+myNameHTML()+'</span>'
    +(menuBadges?'<span class="menu-badges">'+menuBadges+'</span>':'')
    +'</span><span class="menu-details">'
    +'<span class="small muted">@'+esc(me.username)+' · '+esc(M().grade||"Dresseur")+'</span>'
    +'<span class="small"><span class="yellow"><b>'+fmt(S().coins)+'</b> pièces</span>'
    +' · <b>'+fmt(M().counts.packs)+'</b> boosters</span></span></span></button>'
    +'<button class="iconbtn" data-act="menu-close" aria-label="Fermer le menu">✕</button></div>'
    +PAGES.map(pg=>{
      const n=menuBadge(pg.id);
      const plusLocked=pg.id==="plus"&&!plusAccess();
      const plusChip=pg.id!=="plus"?"":plusLocked
        ?'<span class="menu-lock">🔒 Bientôt...</span>'
        :'<span class="menu-lock test">👑 TEST</span>';
      return (pg.group?'<div class="menu-section">'+pg.group+'</div>':"")+'<button class="menu-item'+(currentPage===pg.id?" on":"")+(plusLocked?" locked":"")+'" data-act="go" data-page="'+pg.id+'"'+(plusLocked?' aria-label="Glyphonyx+, bientôt"':"")+'>'
        +(IC[pg.icon]||"")+'<span class="grow">'+pg.label+'</span>'+plusChip
        +(n?'<span class="menu-badge'+(pg.id==="home"||pg.id==="quests"||pg.id==="pass"||pg.id==="mailbox"||pg.id==="plus"?" gold":"")+'">'+(n>99?"99":n)+'</span>':"")
        +'</button>';
    }).join("")
    +'<button class="menu-item" data-act="fullscreen" aria-pressed="'+(isFullscreen()?"true":"false")+'">'
    +'<svg class="icn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>'
    +'<span class="grow fs-label">'+(isFullscreen()?"Quitter le plein écran":"Plein écran")+'</span></button>'
    +'<div class="menu-foot"><img class="game-logo" src="https://glyphonyx.vercel.app/logo.webp" alt="Logo Glyphonyx : Évoli sur des cartes" width="58" height="58" loading="lazy"><a href="https://discord.gg/UwgyavtCBK" target="_blank" rel="noopener noreferrer" aria-label="Rejoindre le Discord" title="Rejoindre le Discord" style="display:flex;justify-content:center;margin-top:0;padding:6px;text-decoration:none"><svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="#5865F2"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/></svg></a>'
    +'<p class="small" style="margin:12px 4px 0;line-height:1.5"><b>Créé par Nyx et Glyphondor</b></p>'
    +'<p class="small faint" style="margin:4px 4px 0;line-height:1.5">Glyphonyx — fangame non officiel et gratuit.</p></div>';
}
/* Verrou de scroll partagé (menu, modales, ouverture de boosters) :
   la page derrière est figée à sa position exacte tant qu'au moins
   un verrou est posé ; seul le panneau/modale au-dessus défile.
   À la fermeture du dernier verrou, la position d'origine est
   restaurée (ex. retour dans la boutique là où on était). */
let pageScrollLock=null;
const pageScrollLocks=new Set();
function lockPageScroll(key){
  if(!document.body||pageScrollLocks.has(key))return;
  pageScrollLocks.add(key);
  if(pageScrollLock)return;
  const x=window.scrollX||window.pageXOffset||0;
  const y=window.scrollY||window.pageYOffset||0;
  const scrollbarWidth=Math.max(0,window.innerWidth-document.documentElement.clientWidth);
  pageScrollLock={x:x,y:y,paddingRight:document.body.style.paddingRight};
  document.documentElement.classList.add("menu-scroll-lock");
  document.body.classList.add("menu-scroll-lock");
  document.body.style.setProperty("--menu-scroll-top",(-y)+"px");
  if(scrollbarWidth)document.body.style.paddingRight=scrollbarWidth+"px";
}
function unlockPageScroll(key){
  pageScrollLocks.delete(key);
  if(pageScrollLocks.size||!pageScrollLock||!document.body)return;
  const lock=pageScrollLock;pageScrollLock=null;
  document.body.classList.remove("menu-scroll-lock");
  document.body.style.removeProperty("--menu-scroll-top");
  document.body.style.paddingRight=lock.paddingRight;
  try{window.scrollTo({left:lock.x,top:lock.y,behavior:"instant"});}
  catch(e){window.scrollTo(lock.x,lock.y);}
  document.documentElement.classList.remove("menu-scroll-lock");
}
function lockMenuScroll(){lockPageScroll("menu");}
function unlockMenuScroll(){unlockPageScroll("menu");}
function openMenu(){renderMenu();lockMenuScroll();$("menuOverlay").classList.remove("hidden");const mp=$("menuPanel");if(mp)mp.scrollTop=0;}
function closeMenu(){const o=$("menuOverlay");if(o)o.classList.add("hidden");unlockMenuScroll();}
let headerRenderSig="";
function renderHeader(){
  if(!me)return;
  const headerSig=[me.username,displayName(),S().avatar,S().coins,M().counts.packs,me.score,S().xp,S().streak,S().pity,
    M().grade,M().typeOfDay,M().weekend,JSON.stringify(myTitle()),
    plusAccess(),JSON.stringify(myPlusStyle()),currentTheme(),!!(M().pass&&M().pass.premium),
    JSON.stringify((M().events||[]).map(e=>e.label))].join("|");
  applyProfileDeco();
  if(headerSig===headerRenderSig&&$("hWho")){renderMailboxBtn();renderGlobalChatBtn();return;}
  headerRenderSig=headerSig;applyFrameBg();
  $("hWho").textContent=displayName();
  $("hWho").classList.toggle("admin-name",isGameAdmin({username:me.username,gameAdmin:!!(M()&&M().gameAdmin)}));
  $("hWho").classList.toggle("plus-name",plusAccess());
  const hb=titleBadgeHTML(myTitle())+myPassBadgeHTML()+myPlusBadgeHTML();
  if($("hBadges"))$("hBadges").innerHTML=hb;
  if($("hBadgesRow"))$("hBadgesRow").innerHTML=hb;
  renderMailboxBtn();
  const hs=$("hStreak"),hsn=$("hStreakN");
  if(hs){hs.title="Série quotidienne : "+fmt(S().streak||0)+" jour(s) — elle augmente chaque jour";
    hs.setAttribute("aria-label","Série de "+fmt(S().streak||0)+" jour(s)");}
  if(hsn)hsn.textContent=fmt(S().streak||0);
  const g=String(M().grade||"Débutant");const ge=g.match(/^(\S+)\s+(.*)$/);
  const ha=$("hAvatar");
  if(ha)ha.outerHTML=myAvatarHTML("avatar-sm").replace('class="avatar-ring','id="hAvatar" class="avatar-ring');
  applyProfileDeco();
  const GRADE_STEPS=[[0,"Débutant"],[500,"Collectionneur"],[2000,"Chasseur de rares"],[6000,"Expert TCG"],[15000,"Maître collectionneur"],[40000,"Légende Glyphonyx"]];
  const gScore=Math.max(0,Number(me.score)||0);let gIdx=0;GRADE_STEPS.forEach((st,i)=>{if(gScore>=st[0])gIdx=i;});
   const xpTotal=Math.max(0,Number(S().xp ?? me.score)||0);let xpLvl=1;while(50*(xpLvl+1)*xpLvl<=xpTotal)xpLvl++;
   const xpCur=xpTotal-50*xpLvl*(xpLvl-1),xpNeed=100*xpLvl,gPct=clamp(Math.round(100*xpCur/xpNeed),0,100);
   if($("hGrade")){$("hGrade").textContent="Grade "+g+" · Niveau "+xpLvl;$("hGrade").title="Grade "+g+" · Niveau "+xpLvl;}
   if($("hLevelFill"))$("hLevelFill").style.width=gPct+"%";
   if($("hLevelText"))$("hLevelText").textContent=fmt(xpCur)+" / "+fmt(xpNeed)+" XP";
   if($("hLevel"))$("hLevel").setAttribute("aria-label","Niveau "+xpLvl+", "+fmt(xpCur)+" sur "+fmt(xpNeed)+" XP");
  const ib=$("infoBar");
  if(ib){
    const s=S(),m=M();
    /* Bandeaux Week-end / Type du jour fusionnés dans les chips (mêmes infos, en petit) */
    let h='<button class="minichip coins" data-act="go" data-page="shop" title="Tes pièces — ouvrir la Boutique" aria-label="'+fmt(s.coins)+' pièces">'+IC.coin+' <b>'+fmt(s.coins)+'</b></button>'
      +'<button class="minichip packs" data-act="go" data-page="shop" title="Tes boosters — ouvrir la Boutique" aria-label="'+fmt(m.counts.packs)+' boosters">'+IC.bag+' <b>'+fmt(m.counts.packs)+'</b> boosters</button>'
      +(m.typeOfDay?'<span class="minichip" title="Type du jour : '+esc(m.typeOfDay)+' — le quotidien offre un booster '+esc(m.typeOfDay)+' en plus"><span class="dot" style="background:'+(TYPE_COLOR[m.typeOfDay]||"#ffcb05")+'"></span>'+esc(m.typeOfDay)+' du jour · +1 booster/jour</span>':"")
      +(m.weekend?'<span class="minichip gold" title="Week-end Chromatique : chances Chromatique / Radieux ×2 tout le week-end">'+IC.spark+' Chromatique ×2</span><span class="minichip gold" title="Soldes week-end : boutique −20 % tout le week-end">'+IC.tag+' Soldes −20 %</span>':"")
      +'<span class="minichip">'+IC.clover+' Chance '+fmt(s.pity||0)+'/25</span>';
    (m.events||[]).forEach(ev=>{
      const lbl=String(ev.label||"Événement");
      if(lbl.indexOf("Week-end Chromatique")===0||lbl.indexOf("Type du jour")===0)return;
      h+='<span class="minichip event">🎉 <b>'+esc(lbl)+'</b>'
        +(ev.desc?' — '+esc(ev.desc):"")+'</span>';
    });
    ib.innerHTML=h;
  }
  const rb=$("refreshBtn");if(rb&&!rb.querySelector("svg"))rb.querySelector(".spin").innerHTML=TOPIC.refresh;
  renderGlobalChatBtn();
}
function goPage(page){
  if(!PAGES.some(p=>p.id===page))page="home";
  if(page==="plus"&&!plusAccess()){
    closeMenu();
    openModal('<h2>👑 Glyphonyx+</h2><p style="font-size:1.25rem;font-weight:900">🔒 Bientôt...</p>'
      +'<p class="muted">Glyphonyx+ est encore en préparation. Il arrivera plus tard dans le jeu.</p>'
      +'<div class="btnrow"><button class="btn" data-act="close-modal">D’accord</button></div>');
    return;
  }
  currentPage=page;
  closeMenu();
  PAGES.forEach(p=>{const el=$("page-"+p.id);if(el)el.classList.toggle("hidden",p.id!==page);});
  /* Haut de page AVANT le rendu (instantané) : sinon le navigateur
     défile à travers l'ancienne position pendant que la nouvelle
     page se construit, d'où les saccades dans les mouvements. */
  window.scrollTo(0,0);
  renderMenu();
  if(me&&PAGE_RENDER[page]){try{PAGE_RENDER[page]();}catch(e){}}
  if(page==="collection")ensureCollection();
  if(page==="arena"){ensureTeamCards();loadOffers();loadSocial();}
  if(page==="guilds"){loadSocial();ensureGuildTeamDetails();}
  if(page==="friends"){renderFriends();loadSocial();}
  if(page==="arena")renderArena();
  if(page==="guilds"){renderGuilds();scrollChatBottom();}
  if(page==="mailbox"){renderMailbox();markMailboxRead();}
  if(page==="quests")setTimeout(()=>{markQuestsSeen();renderMenu();},600);
  if(page==="pass")requestAnimationFrame(()=>scrollPassTrack());
  observeLazy($("page-"+page));
}
const PAGE_RENDER={home:()=>renderHome(),shop:()=>renderShop(),collection:()=>renderCollectionPage(),
  arena:()=>renderArena(),guilds:()=>renderGuilds(),friends:()=>renderFriends(),
  mailbox:()=>renderMailbox(),quests:()=>renderQuests(),pass:()=>renderPass(),plus:()=>renderPlus(),
  profile:()=>renderProfile(),settings:()=>renderSettings()};
function renderAll(){
  if(!me)return;
  renderHeader();renderMenu();
  renderHome();renderShop();renderCollectionPage();renderArena();renderGuilds();
  renderFriends();renderMailbox();renderQuests();renderPass();renderPlus();renderProfile();renderSettings();
  observeLazy(document);
}
/* Entrée dans le jeu : seule la page visible est rendue tout de suite,
   les autres suivent en arrière-plan (goPage les rend aussi à l'ouverture). */
function renderInitial(){
  if(!me)return;
  /* Performance mobile : on ne pré-rend plus les 11 pages cachées en
     arrière-plan (boutique 194 extensions, collection, pass… : gros
     innerHTML + centaines d'images qui saturaient le téléphone dès la
     connexion). goPage() rend chaque page à son ouverture, et la page
     visible n'est rendue qu'une fois. */
  renderHeader();renderMenu();
}

/* ---------------- Authentification ---------------- */
async function loadAuthConfig(){
  if(authConfigLoaded)return authConfig;
  try{
    const d=await api("/api/auth/config");
    authConfig={email:d.email!==false,emailVerified:d.emailVerified===true,discord:d.discord===true,required:d.required!==false};
  }catch(e){authConfig={email:true,emailVerified:false,discord:false,required:true};}
  authConfigLoaded=true;
  return authConfig;
}
function authMessage(text,ok){
  const box=$("authErr");if(!box)return;
  box.innerHTML='<div class="'+(ok?"authok":"autherr")+'">'+(ok?"✅ ":"⚠️ ")+esc(text)+'</div>';
}
async function requestEmailCode(purpose,emailInput,codeInput,btn){
  const email=(emailInput?emailInput.value:"").trim();
  if(!email){toast("Entre ton adresse e-mail.","error");if(emailInput)emailInput.focus();return;}
  if(btn){btn.disabled=true;btn.textContent="⏳ Envoi…";}
  try{
    const d=await api("/api/auth/email-code",{email,purpose});
    if(d.devCode&&codeInput)codeInput.value=d.devCode;
    const msg="Code envoyé à "+email+" : il expire dans 10 minutes.";
    if(purpose==="register")authMessage(msg,true);else toast(msg,"success");
    if(codeInput)codeInput.focus();
  }catch(err){
    if(purpose==="register")authMessage(err.message);else toast(err.message,"error");
  }finally{
    if(btn){btn.disabled=false;btn.textContent="📧 Recevoir le code";}
  }
}
async function startDiscordAuth(mode){
  if(mode==="register"){
    const rulesCheck=$("authRulesCheck");
    if(!rulesCheck||!rulesCheck.checked){
      authMessage("Coche l’acceptation des règles du chat pour créer ton compte.");
      if(rulesCheck)rulesCheck.focus();
      return;
    }
  }
  const btn=$("authDiscordBtn")||$("linkDiscordBtn");
  if(btn){btn.disabled=true;btn.textContent="⏳ Redirection Discord…";}
  try{
    const body={mode};
    if(mode==="register"){
      body.username=($("authUser")?$("authUser").value:"").trim();
      body.acceptRules=true;
    }
    const d=await api("/api/auth/discord/start",body);
    if(!d.url)throw new Error("Redirection Discord indisponible.");
    location.href=d.url;
  }catch(err){
    if(mode==="link")toast(err.message,"error");else authMessage(err.message);
    if(btn){btn.disabled=false;btn.textContent="💬 Continuer avec Discord";}
  }
}
function showAuth(){
  closeGlobalChat();
  $("topbar").classList.add("hidden");$("app").classList.add("hidden");
  closeMenu();$("foot").classList.add("hidden");
  const w=$("authWrap");w.classList.remove("hidden");
  const emailField=authMode==="register"
    ?'<input id="authEmail" type="email" placeholder="📧 Ton adresse e-mail (obligatoire)" autocomplete="email" required>'
      +(authConfig.emailVerified
        ?'<div class="authcoderow"><input id="authEmailCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Code à 6 chiffres (si reçu)">'
          +'<button class="btn alt" type="button" id="authEmailCodeBtn">📧 Recevoir le code</button></div>'
        :"")
      +'<p class="small muted authhint">Inscription obligatoire par e-mail (sans confirmation) ou avec Discord.</p>'
    :"";
  const discordBlock='<div class="authchoices">'
    +'<button class="btn alt" type="button" id="authMailBtn">📧 '+(authMode==="register"?"S’inscrire par mail":"Se connecter par mail")+'</button>'
    +(authConfig.discord
      ?'<button class="btn discordbtn" type="button" id="authDiscordBtn">💬 '+(authMode==="register"?"S’inscrire avec Discord":"Se connecter avec Discord")+'</button>'
      :'<button class="btn discordbtn" type="button" disabled>💬 Discord bientôt</button>')
    +'</div>';
  const unavailable=authConfig.required&&!authConfig.email&&!authConfig.discord
    ?'<div class="autherr">⚠️ Inscription temporairement indisponible : e-mail et Discord sont en cours de configuration.</div>'
    :"";
  w.innerHTML=
  '<div class="authcard">'
  +'<img class="game-logo" src="https://glyphonyx.vercel.app/logo.webp" alt="Logo Glyphonyx : Évoli sur des cartes" width="118" height="118">'
  +'<div class="biglogo">Glypho<em>nyx</em></div>'
  +'<p class="muted" style="line-height:1.55">Ouvre des boosters, collectionne les <b>vraies cartes françaises</b>, '
  +'complète ton album, rejoins une guilde et échange avec de vrais joueurs.</p>'
  +'<div class="authtabs">'
  +'<button class="'+(authMode==="login"?"on":"")+'" data-act="auth-mode" data-mode="login">Se connecter</button>'
  +'<button class="'+(authMode==="register"?"on":"")+'" data-act="auth-mode" data-mode="register">Créer un compte</button>'
  +'</div>'
  +unavailable
  +discordBlock
  +'<form id="authForm">'
  +'<input id="authUser" type="text" placeholder="'+(authMode==="login"?"👤 Pseudo ou e-mail":"👤 Ton pseudo")+'" autocomplete="username" maxlength="'+(authMode==="login"?"254":"30")+'" required>'
  +emailField
  +'<input id="authPass" type="password" placeholder="🔒 Mot de passe" autocomplete="'
  +(authMode==="register"?"new-password":"current-password")+'" required>'
  +(authMode==="register"
    ?'<div class="auth-rules"><h3>📜 Règles du chat du jeu</h3><ul>'
      +GLOBAL_CHAT_RULES_FALLBACK.map(r=>'<li>'+esc(r)+'</li>').join("")+'</ul>'
      +'<label><input type="checkbox" id="authRulesCheck" required>'
      +'<span>J’accepte les règles du chat et je m’engage à les respecter.</span></label></div>'
    :"")
  +'<button class="btn" type="submit" id="authSubmit">'
  +(authMode==="register"?"🚀 Créer mon compte gratuit":"▶️ Entrer dans le jeu")+'</button>'
  +'</form>'
  +'<div id="authErr"></div>'
  +'<p class="small faint" style="margin-top:16px;line-height:1.5">Fangame <b>non officiel et 100 % gratuit</b>, '
  +'sans affiliation avec Nintendo, Game Freak ou The Pokémon Company.<br>'
  +'Ton compte, tes cartes et ta progression sont sauvegardés en ligne.</p>'
  +'</div>';
  $("authForm").addEventListener("submit",submitAuth);
  const codeBtn=$("authEmailCodeBtn");
  if(codeBtn)codeBtn.addEventListener("click",()=>requestEmailCode("register",$("authEmail"),$("authEmailCode"),codeBtn));
  const mailBtn=$("authMailBtn");
  if(mailBtn)mailBtn.addEventListener("click",()=>{const f=$(authMode==="register"?"authEmail":"authUser");if(f){f.scrollIntoView({behavior:"smooth",block:"center"});f.focus();}});
  const discordBtn=$("authDiscordBtn");
  if(discordBtn)discordBtn.addEventListener("click",()=>startDiscordAuth(authMode));
  if(window.__bootReady)window.__bootReady();
}
async function submitAuth(e){
  e.preventDefault();
  const username=$("authUser").value.trim(),password=$("authPass").value;
  const rulesCheck=$("authRulesCheck");
  if(authMode==="register"&&(!rulesCheck||!rulesCheck.checked)){
    authMessage("Coche l’acceptation des règles du chat pour créer ton compte.");
    if(rulesCheck)rulesCheck.focus();
    return;
  }
  const btn=$("authSubmit");btn.disabled=true;btn.textContent="⏳ Un instant…";
  $("authErr").innerHTML="";
  try{
    const registerBody={username,password,acceptRules:true};
    registerBody.email=($("authEmail")?$("authEmail").value:"").trim();
    registerBody.emailCode=($("authEmailCode")?$("authEmailCode").value:"").trim();
    const d=await api(authMode==="register"?"/api/register":"/api/login",
      authMode==="register"?registerBody:{username,password});
    token=d.token||"";localStorage.setItem("token",token);
    me={username:d.username,state:d.state,score:d.score,meta:d.meta};normalizeState();showMailboxNotices();
    if(window.applyGameTheme&&d.meta&&d.meta.theme)applyGameTheme(d.meta.theme);
    await loadCatalog();
    enterApp();
    if(d.message)toast(d.message,"success");
    if(Array.isArray(d.events))d.events.forEach(ev=>toast(String(ev),"gold"));
    if(authMode==="register"){toast("Bienvenue sur Glyphonyx, "+displayName()+" ! 🎉","gold");startTutorial();}
    else toast("Bon retour, "+displayName()+" ! 👋","success");
  }catch(err){
    authMessage(err.message);
    btn.disabled=false;
    btn.textContent=authMode==="register"?"🚀 Créer mon compte gratuit":"▶️ Entrer dans le jeu";
  }
}
function enterApp(){
  syncPlayerSettings();
  $("authWrap").classList.add("hidden");
  $("topbar").classList.remove("hidden");$("app").classList.remove("hidden");
  $("foot").classList.remove("hidden");
  applyView();
  if(!shop.setId&&sets.length)shop.setId=((shopSets().find(s=>s.id==="30th"))||shopSets()[0]||sets[0]).id;
  renderInitial();goPage(currentPage||"home");showGuildNotices();
  if(window.__bootReady)window.__bootReady();
  loadShowcase();loadSocial(true);loadOffers(true);loadGlobalChat();scheduleGlobalChatPoll();
  startLiveRefresh();
  setTimeout(()=>maybeShowNewYearGift(),450);
}
function logout(silent){
  settingsSyncedFor="";
  stopLiveRefresh();closeGlobalChat();globalChat.messages=[];globalChat.unread=0;mailboxNotifiedIds=new Set();globalChat.lastSeenId="";globalChat.loaded=false;globalChat.pending=[];globalChat.showRules=false;globalChat.renderedSig="";globalChat.rulesRendered=null;
  token="";me=null;localStorage.removeItem("token");
  coll.cards=null;coll.album=null;coll.wishCards=null;arena.offers=null;arena.teamCards=null;
  arena.battle=null;arena.tradePlayer=null;social.data=null;social.error="";publicPlayer=null;closeMenu();
  arena.guildTeamDetails={};arena.guildTeamKey="";arena.guildTeamLoadingKey="";teamSel=null;
  adm.unlocked=false;adm.code="";adm.target="";adm.players=null;adm.bannedPlayers=null;adm.banTarget="";adm.banReason="";
  authMode="login";showAuth();
  if(!silent)toast("Tu es déconnecté. À bientôt ! 👋");
}
let catalogPromise=null;
function loadCatalog(){
  if(catalogPromise)return catalogPromise;
  catalogPromise=(async()=>{
    try{
      let d=null;
      if(window.__earlyCatalog){d=await window.__earlyCatalog;window.__earlyCatalog=null;}
      if(!d||!Array.isArray(d.sets))d=await api("/api/catalog");
      sets=Array.isArray(d.sets)?d.sets:[];
      setById={};sets.forEach(s=>setById[s.id]=s);
      if(!sets.length)catalogPromise=null;
    }catch(e){catalogPromise=null;toast("Catalogue des extensions indisponible : "+e.message,"error");}
  })();
  return catalogPromise;
}
/* ---------------- Accueil ---------------- */
function questHTML(q){
  const pct=q.target?clamp(Math.round(100*(q.progress||0)/q.target),0,100):0;
  const reward=[];
  if(q.rewardCoins)reward.push("🪙 "+fmt(q.rewardCoins));
  if(q.rewardPacks)reward.push("🎒 ×"+q.rewardPacks);
  return '<div class="quest'+(q.done?" done":"")+'">'
    +'<span style="font-size:1.4rem">'+(q.done?"✅":q.weekly?"📅":"🎯")+'</span>'
    +'<div class="grow"><b>'+esc(q.label)+'</b>'
    +'<div class="progress" style="margin:6px 0 4px"><i style="width:'+pct+'%"></i></div>'
    +'<span class="small muted">'+fmt(q.progress||0)+" / "+fmt(q.target)+(q.done?" — terminée !":"")+'</span></div>'
    +(reward.length?'<div class="reward">'+reward.join("<br>")+'</div>':"")
    +'</div>';
}
function questsBlock(list,title){
  if(!list.length)return "";
  return "<h3>"+title+"</h3>"+list.map(questHTML).join("");
}
/* Annonces des dernières mises à jour (accueil).
   Pour ajouter une annonce : copie un bloc ci-dessous en haut de la liste,
   change id/date/icon/title/summary/details. La plus récente en premier. */
const ANNOUNCEMENTS=[
  {id:"niveaux-xp",date:"22/12",icon:"⭐",title:"Niveaux et XP joueur",
   summary:"Ton niveau monte pour de vrai, avec une barre XP.",
   details:["Ouvre des boosters, termine des quêtes et fais des duels pour gagner de l’XP.",
     "Quête terminée : +50 XP. Quête hebdo : +150 XP. Récompense quotidienne : +25 XP.",
     "Duel gagné : +30 XP, duel perdu : +10 XP. Chaque booster ouvert rapporte aussi de l’XP, avec un bonus pour les cartes rares.",
     "Ton niveau et ta barre XP sont visibles en haut du jeu et dans ton profil."]},
  {id:"cadre-profil-decore",date:"22/12",icon:"🖼️",title:"Cadre de profil décoré",
   summary:"4 modèles de décoration, et un fond qui suit le thème du jeu.",
   details:["Dans ton profil, choisis la décoration de ta barre profil : Modèle A Évolitions, B Dracaufeu, C Pokémon Noël ou D Bleu nuit et or.",
     "Le fond de ton cadre suit automatiquement le thème du jeu en direct : Noël en ce moment.",
     "Ta photo de profil reste ronde, avec ton pseudo, ton grade et ta barre XP bien en place, sur mobile comme sur ordinateur.",
     "Une coche ✓ et la mention « actif » montrent la décoration choisie."]},
  {id:"boutique-pratique",date:"22/12",icon:"🛍️",title:"Boutique plus pratique",
   summary:"Tri, compteur et progression de chaque extension.",
   details:["Trie les extensions par nom ou par prix, croissant ou décroissant.",
     "Le nombre d’extensions affichées est indiqué, même pendant une recherche.",
     "Chaque extension montre combien de cartes tu possèdes déjà, avec le pourcentage.",
     "L’extension sélectionnée est marquée « ✓ sélectionnée »."]},
  {id:"accueil-menu-clairs",date:"22/12",icon:"🏠",title:"Accueil et menu plus clairs",
   summary:"Accès rapides, récompenses groupées et menu rangé.",
   details:["À l’accueil, des accès rapides vers la Boutique, la Collection, les Quêtes et l’Arène.",
     "Tes récompenses du jour sont regroupées au même endroit.",
     "Le menu est rangé en sections Jeu, Social et Compte, avec des icônes en couleur.",
     "Ton pseudo s’affiche en entier dans le menu, qui s’ouvre toujours en haut."]},
  {id:"glyphonyx-plus-bientot",date:"22/12",icon:"👑",title:"Glyphonyx+ arrive bientôt",
   summary:"Un nouvel onglet Glyphonyx+ est en préparation.",
   details:["L’onglet 👑 Glyphonyx+ est arrivé dans le menu.",
     "Il est encore en préparation : pour le moment, il affiche « 🔒 Bientôt... ».",
     "Récompenses, avantages et personnalisation sont prévus, on te préviendra quand ce sera prêt."]},
  {id:"fluide-instantane",date:"22/12",icon:"⚡",title:"Jeu plus fluide et instantané",
   summary:"Chat, amis, guildes et échanges réagissent tout de suite.",
   details:["Tes messages, demandes d’ami, actions de guilde et échanges s’affichent immédiatement, sans attendre.",
     "Les boutons réagissent dès le toucher, et le fond ne gêne plus quand tu descends dans la page.",
     "Les avatars de profil sont en haute qualité et leurs noms sont plus lisibles sur mobile."]},
  {id:"vrais-sachets",date:"21/12",icon:"🎴",title:"Vrais sachets de boosters",
   summary:"153 extensions ont leur vrai sachet à l’ouverture.",
   details:["Le logo de l’extension reste en boutique et dans ton sac.",
     "À l’ouverture, le vrai sachet entier apparaît, sans blanc autour, pour 153 extensions sur 203.",
     "Sur mobile, glisse une carte d’un côté ou de l’autre pour passer à la suivante.",
     "Les cartes face cachée ont maintenant le vrai dos Pokémon."]},
  {id:"notifications-cadeaux",date:"21/12",icon:"🔔",title:"Notifications & cadeaux",
   summary:"Tes cadeaux t’attendent dans la cloche en haut.",
   details:["Un badge te prévient quand un cadeau est à accepter.",
     "Ouvre la boîte Notifications & cadeaux, regarde le contenu, puis accepte-le quand tu veux.",
     "L’historique garde la trace des cadeaux reçus et acceptés.",
     "Les joueurs avec le pass premium ont un badge 🔥 PASS sur leur profil."]},
  {id:"pass-tout-recuperer",date:"21/12",icon:"🎁",title:"Pass : Tout récupérer",
   summary:"Récupère quêtes et récompenses du pass en un clic.",
   details:["Le bouton Tout récupérer apparaît dans le pass quand quelque chose t’attend.",
     "Il récupère les quêtes terminées et les récompenses débloquées par leurs points.",
     "Un résumé t’affiche tout ce que tu as gagné."]},
  {id:"playlist-noel",date:"21/12",icon:"🎵",title:"Playlist de Noël",
   summary:"Plusieurs chansons, dont celle Pokémon, avec réglages.",
   details:["Le bouton musique affiche la chanson et permet de passer à la suivante avec ⏭️.",
     "Dans les paramètres : volume réglable, couper la musique, ou enlever seulement le bouton en laissant la musique.",
     "Après un rechargement, la chanson reprend où elle s’était arrêtée."]},
  {id:"version-pc-rapide",date:"21/12",icon:"🖥️",title:"Version PC et chargement rapide",
   summary:"Le jeu est propre en écran large et démarre plus vite.",
   details:["Sur ordinateur : connexion centrée, contenu en colonnes, boutique en 2 colonnes et cartes plus grandes.",
     "La version mobile ne change pas.",
     "Le logo et le jeu chargent plus vite, et le fond ne se dédouble plus quand tu descends."]},
  {id:"guildes-points",date:"21/12",icon:"⚔️",title:"Guildes : classement aux points",
   summary:"Classement simplifié, défaite à -3 points.",
   details:["Le classement et la liste des guildes montrent seulement les points de guerre.",
     "Victoire : +3 points. Égalité : +1. Défaite : -3 points, le négatif est possible.",
     "Victoires, honneurs, membres et chef restent visibles sur le profil de guilde."]},
  {id:"decors-evenements",date:"21/12",icon:"🎨",title:"Décors d’événements",
   summary:"De nouveaux décors sont prêts pour les prochains événements.",
   details:["Saint-Valentin, Pâques, Printemps, Été, Rentrée, Halloween et Black Friday ont leurs décors.",
     "Chaque événement a son fond Pokémon, ses couleurs et ses décorations assorties."]},
  {id:"cadeau-nouvel-an",date:"21/12",icon:"🎉",title:"Cadeau du Nouvel An",
   summary:"Le 1er janvier, un cadeau surprise pour tous les joueurs.",
   details:["Le 1er janvier, chaque joueur reçoit un cadeau 🎉 à ouvrir, une seule fois.",
     "Dedans : 3 cartes GX shiny face cachée de Destinées Occultes Coffre Étincelant, à révéler une par une.",
     "Les 3 cartes rejoignent directement ta collection."]},
  {id:"legendaires-secretes",date:"20/12",icon:"🌟",title:"Cartes légendaires secrètes",
   summary:"Les Mew RGB et le Dracaufeu 1re édition sont les plus rares du jeu.",
   details:["Nouvelle rareté Légendaire secrète, au-dessus des Hyper rares.",
     "Mew R, G et B (30ᵉ Anniversaire) : 0,1 % chacun par booster, soit 1 booster sur 1 000 pour une couleur précise.",
     "Dracaufeu 1re édition (Set de Base) : 0,1 % par booster, soit 1 booster sur 1 000.",
     "Elles ne tombent ni à la pioche mystère, ni grâce à la garantie des 25 boosters : uniquement au tirage légendaire séparé.",
     "Plus beau tirage : 500 points, le maximum du jeu."]},
  {id:"chat-global",date:"20/12",icon:"💬",title:"Chat global du jeu",
   summary:"Discute avec tous les joueurs, en haut à droite.",
   details:["Bouton chat en haut à droite : appuie pour déplier, croix pour replier.",
     "Point rouge quand un nouveau message arrive.",
     "Règles à cocher à l’inscription et anti-spam.",
     "Les 30 derniers messages sont visibles, envoi immédiat."]},
  {id:"cadeau-fetes",date:"20/12",icon:"🎁",title:"Cadeau des fêtes",
   summary:"Un pack McDonald’s offert chaque jour jusqu’au 3 janvier.",
   details:["À la première connexion de chaque jour de décembre jusqu’au 3 janvier.",
     "1 pack McDonald’s au hasard offert, ajouté dans ton sac.",
     "Animation de cadeau qui se déballe avant de révéler le pack.",
     "Tu peux l’ouvrir tout de suite ou le garder dans ton sac."]},
  {id:"sans-recharger",date:"20/12",icon:"✨",title:"Mise à jour sans recharger",
   summary:"Pièces et collection se mettent à jour toutes seules.",
   details:["Plus besoin de recharger la page après un achat, une ouverture ou une vente.",
     "Les pièces, le sac et la collection se rafraîchissent automatiquement.",
     "La flamme de série, le chat et le bouton recharger sont en haut à droite."]},
  {id:"prix-speciaux",date:"20/12",icon:"🏷️",title:"Prix spéciaux en boutique",
   summary:"Coffres Étincelants et galeries ont leur prix spécial.",
   details:["Coffres Étincelants : 20 000 pièces.",
     "Galeries : 4 500 pièces.",
     "Les nouvelles extensions sont de retour en boutique, pass d’origine conservé."]},
  {id:"noel",date:"20/12",icon:"🎄",title:"Glyphonyx fête Noël",
   summary:"Décorations de Noël partout dans le jeu.",
   details:["Page de chargement Noël avec barre sucre d’orge et mini Dracaufeu qui vole.",
     "Guirlande dessinée, sapin, cadeaux, boules et neige fine.",
     "Fond Pokémon Noël en arrière-plan, sans gêner le jeu."]},
  {id:"avatars",date:"20/12",icon:"🖼️",title:"20 avatars de profil",
   summary:"De nouveaux avatars, dont Goinfrex.",
   details:["M. Mime, Spinda, Sulfura, Électhor et Artikodin ajoutés.",
     "Zekrom, Reshiram, Dialga et Palkia aussi.",
     "Goinfrex conservé : 20 avatars au total, recadrés sur le Pokémon."]}
];
const openAnnouncements=new Set();
function announcementsHTML(){
  return '<div class="panel news-panel"><h2>📣 Dernières mises à jour</h2>'
    +'<p class="news-hint">Appuie sur une annonce pour voir tous les détails. Fais défiler pour les suivantes.</p>'
    +'<div class="news-list" id="newsList">'
    +ANNOUNCEMENTS.map(a=>{
      const open=openAnnouncements.has(a.id);
      return '<div class="news-item'+(open?" open":"")+'">'
        +'<button class="news-head" data-act="announcement-toggle" data-id="'+esc(a.id)+'" aria-expanded="'+(open?"true":"false")+'">'
        +'<span class="nic" aria-hidden="true">'+esc(a.icon)+'</span>'
        +'<span class="ngrow"><span class="nt">'+esc(a.title)+'</span>'
        +'<span class="ns">'+esc(a.summary)+'</span></span>'
        +'<span class="nd">'+esc(a.date)+'</span><span class="nchev" aria-hidden="true">⌄</span></button>'
        +(open?'<div class="news-details"><ul>'+a.details.map(d=>'<li>'+esc(d)+'</li>').join("")+'</ul></div>':"")
        +'</div>';
    }).join("")
    +'</div></div>';
}
function renderHome(){
  if(!me)return;
  const s=S(),m=M(),now=Date.now();
  const dailyAt=m.dailyAvailableAt||0;
  const dailyReady=!dailyAt||dailyAt<=now;
  let h="";
  h+='<section class="home-welcome"><div><span class="home-kicker">Bienvenue sur Glyphonyx</span>'
    +'<h1>Prêt à ouvrir ton prochain booster&nbsp;?</h1>'
    +'<p>Récupère tes récompenses, complète ta collection et progresse dans les quêtes.</p></div>'
    +'<div class="home-quick">'
    +'<button data-act="go" data-page="shop">'+IC.shop+'<b>Boutique</b><span>Ouvrir des boosters</span></button>'
    +'<button data-act="go" data-page="collection">'+IC.book+'<b>Collection</b><span>Voir ton album</span></button>'
    +'<button data-act="go" data-page="quests">'+IC.target+'<b>Quêtes</b><span>Gagner des récompenses</span></button>'
    +'<button data-act="go" data-page="arena">'+IC.swords+'<b>Arène</b><span>Duels et classement</span></button>'
    +'</div></section><h2 class="home-section-title">Tes récompenses du jour</h2><div class="home-rewards">';
  if(m.newYearGift&&m.newYearGift.available){
    h+='<div class="panel"><h2>🎉 Cadeau du Nouvel An</h2>'
      +'<p class="muted">Bonne année ! Ton cadeau du <b>1er janvier</b> t’attend : '
      +'<b>3 cartes GX shiny face cachée</b> de Destinées Occultes Coffre Étincelant, à révéler une par une.'
      +(m.newYearGift.simulated?' <b class="yellow">(date simulée ADM, test)</b>':"")+'</p>'
      +'<button class="btn" style="width:100%" data-act="new-year-gift-show">🎉 Ouvrir mon cadeau du Nouvel An</button></div>';
  }
  if(m.holidayGift&&m.holidayGift.available){
    h+='<div class="panel"><h2>🎁 Cadeau des fêtes</h2>'
      +'<p class="muted">Première connexion du jour : un <b>pack McDonald’s au hasard</b> t’attend dans ton cadeau. '
      +'Offert chaque jour de décembre jusqu’au 3 janvier.</p>'
      +'<button class="btn" style="width:100%" data-act="holiday-gift-show">🎁 Déballer mon cadeau du jour</button></div>';
  }
  h+='<div class="panel"><h2>🎁 Récompense quotidienne</h2>' 
    +'<p class="muted">Pièces + 2 boosters + 1 booster du type du jour.</p><p class="muted">🔥 Série : <b>'+fmt(s.streak)+' jour(s)</b> · booster bonus tous les 7 jours</p>'
    +(dailyReady
      ?'<button class="btn" style="width:100%" data-act="daily">' + IC.gift + ' Récupérer mon quotidien</button>'
      :'<p>Prochaine récompense dans <span class="countdown" data-until="'+dailyAt+'">'+fmtCountdown(dailyAt)+'</span></p>'
       +'<button class="btn" disabled>🎁 Déjà récupéré aujourd’hui</button>')
    +'</div>';
  h+="</div>";
  /* Plus beau tirage + annonces : côte à côte sur ordinateur,
     annonces au-dessus sur mobile (voir .home-best-news). */
  h+='<div class="home-best-news">'+announcementsHTML()
    +'<div class="panel best-panel"><h2>🌟 Mon plus beau tirage</h2>';
  if(s.bestPull&&s.bestPull.card){
    const c=typeof s.bestPull.card==="object"?s.bestPull.card:{id:s.bestPull.card,name:s.bestPull.card};
    h+='<div class="detail-flex"><div class="bigimg" style="flex-basis:190px">'
      +'<button class="poke '+rarityClass(c)+'" data-act="card-detail" data-id="'+esc(c.id||"")+'">'
      +cardImgHTML(c,"best-fixed")+'<div class="nm">'+esc(c.name||"")+'</div>'
      +'<div class="sub">'+esc(rarityLabel(c))+(c.setName?" · "+esc(c.setName):"")+'</div></button></div>'
      +'<div class="infos"><p style="font-size:1.15rem">✨ <b>'+esc(c.name||"")+'</b></p>'
      +'<div class="kv"><span>Rareté</span><b>'+esc(rarityLabel(c))+'</b></div>'
      +(c.setName?'<div class="kv"><span>Extension</span><b>'+esc(c.setName)+'</b></div>':"")
      +'<div class="kv"><span>Score du tirage</span><b class="yellow">'+fmt(s.bestPull.score||0)+' pts</b></div>'
      +(s.bestPull.at?'<div class="kv"><span>Obtenue le</span><b>'+esc(fmtDate(s.bestPull.at))+'</b></div>':"")
      +'</div></div>';
  }else{
    h+='<div class="empty"><span class="big">🌟</span>Ouvre ton premier booster dans la Boutique pour révéler ta plus belle carte !</div>';
  }
  h+='</div></div>';
  h+='<details class="howto"><summary>📖 Comment jouer ?</summary>'
    +'<p>🎁 Récupère ton quotidien ici, puis ouvre le <b>Menu</b> en haut à gauche : '
    +'la <b>Boutique</b> pour acheter et ouvrir tes boosters (et la pioche mystère), '
    +'la <b>Collection</b> pour ton album, l’<b>Arène</b> pour les duels, échanges et classement, les <b>Guildes</b> pour ta guilde et son chat, '
    +'les <b>Amis</b> pour retrouver les autres joueurs et les <b>Quêtes</b> pour ta progression.</p>'
    +'<div class="btnrow"><button class="btn" data-act="tutorial">🎓 Voir le tutoriel</button></div></details>';
  const oldNews=$("newsList"),newsScroll=oldNews?oldNews.scrollTop:0;
  $("page-home").innerHTML=h;
  const newNews=$("newsList");if(newNews&&newsScroll)newNews.scrollTop=newsScroll;
}

/* ---------------- Boutique ---------------- */
function priceInfo(){
  const m=M(),s=S();
  /* Prix final renvoyé par le serveur, remises déjà appliquées.
     Coffres Étincelants et galeries ont un prix spécial par extension. */
  const special=shop.type?(m.specialPricesTyped||{}):(m.specialPrices||{});
  const unit=special[shop.setId]||(shop.type?(m.priceTyped||500):(m.priceNormal||400));
  let pct=(m.discountPct!==undefined&&m.discountPct!==null)
    ?Number(m.discountPct)
    :((m.weekend?20:0)+(Number(s.discount)||0));
  pct=clamp(Math.round(pct),0,90);
  const base=pct>0?Math.round(unit/(1-pct/100)):unit;
  return{base,pct,unit,total:unit*shop.qty,special:!!special[shop.setId]};
}
async function loadShowcase(force){
  if(!shop.setId)return;
  if(!force&&shop.showcaseFor===shop.setId&&shop.showcase)return;
  const forId=shop.setId;
  try{
    const d=await api("/api/showcase?set="+encodeURIComponent(forId));
    if(shop.setId!==forId)return;
    shop.showcase=d;shop.showcaseFor=forId;
    (d.cards||[]).forEach(c=>cardCache[c.id]=c);
    renderShop();observeLazy($("page-shop"));
  }catch(e){/* vitrine optionnelle : la boutique reste utilisable */}
}
function selectSet(id,scroll){
  shop.setId=id;shop.showcase=null;shop.showcaseFor=null;
  renderShop();observeLazy($("page-shop"));loadShowcase();
  if(scroll)window.scrollTo({top:0,behavior:"smooth"});
}
function stepSet(dir){
  if(!sets.length)return;
  const list=shopSets(); if(!list.length)return;
  let i=list.findIndex(s=>s.id===shop.setId);
  i=((i<0?0:i)+dir+list.length)%list.length;
  selectSet(list[i].id,false);
}
function renderShop(){
  if(!me)return;
  const m=M(),s=S(),nowMs=Date.now();
  const set=(setById[shop.setId]&&shopSets().some(x=>x.id===shop.setId)?setById[shop.setId]:null)||shopSets().find(s=>s.id==="30th")||shopSets()[0]||sets[0];
  if(set&&!shop.setId)shop.setId=set.id;
  const pi=priceInfo();
  const feat=(shop.showcase&&shop.showcaseFor===shop.setId)?(shop.showcase.cards||[]):null;
  const packEntries=Object.entries(s.packs).filter(([,n])=>n>0);
  let h='<div class="hero"><h1>'+IC.shop+' Boutique</h1><p>Choisis une extension, achète ses boosters et déchire-les ! '
    +'Ils arrivent directement dans ton sac.</p>'
    +'<div class="chiprow"><span class="chip gold">'+IC.coin+' '+fmt(s.coins)+' pièces</span>'
    +(m.weekend?'<span class="chip">🎉 Week-end : −20 %</span>':"")
    +(Number(s.discount)>0?'<span class="chip">🏷️ Remise personnelle : −'+fmt(s.discount)+' %</span>':"")
    +'<span class="chip">🎴 '+fmt(shopSets().length)+' extensions</span><span class="chip">🎒 '+fmt(m.counts.packs)+' booster'+(m.counts.packs>1?'s':'')+' en stock</span>'
    +'</div></div>';
  /* Vitrine */
  h+='<div class="panel"><div class="showcase-head">'
    +'<button class="arrowbtn" data-act="set-prev" aria-label="Extension précédente">◀</button>'
    +'<div style="flex:1;text-align:center">'
    +(set?logoImgHTML(set,"logoimg"):"")
    +'<div style="font-weight:900;font-size:1.25rem;margin-top:4px">'+esc(set?set.name:"Extension")+'</div>'
    +'<div class="muted small">'+(set&&set.count?fmt(set.count)+" cartes à collectionner":"")+'</div>'
    +'</div>'
    +'<button class="arrowbtn" data-act="set-next" aria-label="Extension suivante">▶</button>'
    +'</div>';
  if(feat===null)h+='<p class="muted" style="text-align:center">⏳ Chargement des cartes phares…</p>';
  else if(feat.length){
    h+='<h3>⭐ Cartes phares de l’extension</h3><div class="featrow">'
      +feat.map(c=>pokeHTML(c)).join("")+'</div>';
  }
  /* Choix du type */
  h+='<h3>Booster thématique ('+(pi.special?"+25 %":"+100 pièces")+', favorise un type) :</h3>'
    +'<div class="quickrow">'
    +'<button class="typechip'+(!shop.type?" on":"")+'" data-act="shop-type" data-type="">🎴 Classique · '+fmt((m.specialPrices||{})[shop.setId]||m.priceNormal||400)+'</button>'
    +TYPES.map(t=>'<button class="typechip'+(shop.type===t?" on":"")+'" data-act="shop-type" data-type="'+esc(t)+'">'
        +(TYPE_ICON[t]||"")+" "+esc(t)+"</button>").join("")
    +'</div>';
  /* Quantité + prix */
  h+='<h3>Combien de boosters ? (ils arrivent directement dans ton sac 🎒)</h3><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">'
    +'<span class="qty"><button data-act="shop-qty" data-d="-1">−</button>'
    +'<input type="number" id="shopQty" min="1" max="100" value="'+shop.qty+'">'
    +'<button data-act="shop-qty" data-d="1">+</button></span>'
    +'<span class="quickrow">'
    +[1,3,6,10,25,50,100].map(v=>'<button class="quick'+(shop.qty===v?" on":"")
        +'" data-act="shop-quick" data-v="'+v+'">×'+v+'</button>').join("")
    +'</span></div>';
  h+='<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:16px">'
    +'<div><span class="price">'+fmt(pi.total)+' 🪙</span> '
    +(pi.pct>0?'<span class="strike">'+fmt(pi.base*shop.qty)+' 🪙</span> <span class="offbadge">−'+pi.pct+' %</span>':"")
    +'<div class="small muted">'+fmt(pi.unit)+' 🪙 le booster'
    +(shop.type?" typé "+esc(shop.type):" classique")
    +(pi.pct>0?" (au lieu de "+fmt(pi.base)+")":"")
    +(m.weekend?" · 🎉 −20 % week-end":"")
    +(Number(s.discount)>0?" · 🏷️ remise −"+fmt(s.discount)+" %":"")
    +'</div></div><span class="spacer"></span>'
    +'<button class="btn" data-act="buy" '+(s.coins<pi.total?"disabled":"")+'>🛍️ Acheter ×'+shop.qty+' · 🪙 '+fmt(pi.total)+'</button>'
    +'<button class="btn redbtn" data-act="buy-open" '+(s.coins<pi.total?"disabled":"")+'>✨ Acheter &amp; ouvrir ×'+shop.qty+'</button>'
    +'</div>'
    +(s.coins<pi.total?'<p class="red" style="font-weight:800">Il te manque '+fmt(pi.total-s.coins)
        +' 🪙 — récupère ton quotidien ou vends tes doublons !</p>':"")
    +'</div>';
  /* Pioche mystère */
  const drawAt=m.drawAvailableAt||0, drawReady=!drawAt||drawAt<=nowMs;
  h+='<div class="panel"><h2>🎴 Pioche mystère</h2>'
    +'<p class="muted">5 cartes rares face cachée, tu en gardes une ! Disponible toutes les 12 heures. '
    +'Pioches faites : <b>'+fmt(s.draws)+'</b></p>'
    +(drawReady
      ?'<button class="btn" data-act="draw-open">✨ Lancer la pioche mystère</button>'
      :'<p>Prochaine pioche dans <span class="countdown" data-until="'+drawAt+'">'+fmtCountdown(drawAt)+'</span></p>'
       +'<button class="btn" disabled>🎴 Pioche en recharge</button>')
    +'</div>';
  /* Mon sac : ouverture des boosters */
  h+='<div class="panel" id="bagPanel"><button class="passquest-head" data-act="bag-boosters-toggle" aria-expanded="'+(bagBoostersOpen?"true":"false")+'">'
    +'<h2>'+IC.bag+' Mes boosters</h2>'
    +'<span class="small muted">'+fmt(m.counts.packs)+' booster'+(m.counts.packs>1?"s":"")+' en stock</span>'
    +'<span class="passquest-chev" aria-hidden="true">▸</span></button>'
    +'<div class="passquest-body"'+(bagBoostersOpen?"":' style="display:none"')+'>';
  if(!packEntries.length){
    h+='<div class="empty"><span class="big">🎒</span>Ton sac est vide. Achète un booster ci-dessus pour commencer !</div>';
  }else{
    packEntries.slice().sort((a,b)=>b[1]-a[1]).forEach(([key,n])=>{
      const pp=parsePackKey(key),pset=setById[pp.setId];
      if(!packQty[key]||packQty[key]>n)packQty[key]=clamp(packQty[key]||1,1,n);
      const q=packQty[key];
      h+='<div class="packrow">'+logoImgHTML(pset,"packlogo")
        +'<div class="grow"><b>'+esc(pset?pset.name:pp.setId)+'</b> <span class="countbadge" style="position:static">×'+fmt(n)+'</span>'
        +(pp.type?'<div class="small muted">'+(TYPE_ICON[pp.type]||"")+" Booster typé "+esc(pp.type)+"</div>"
                :'<div class="small muted">Booster classique</div>')
        +'</div>'
        +'<span class="qty"><button data-act="pack-qty" data-key="'+esc(key)+'" data-d="-1">−</button>'
        +'<input type="number" min="1" max="'+n+'" value="'+q+'" data-pack-input="'+esc(key)+'">'
        +'<button data-act="pack-qty" data-key="'+esc(key)+'" data-d="1">+</button></span>'
        +'<span class="quickrow">'
        +[1,3,6,10,100].map(v=>'<button class="quick'+(q===Math.min(v,n)?" on":"")
            +'" data-act="pack-quick" data-key="'+esc(key)+'" data-v="'+v+'">×'+v+'</button>').join("")
        +'</span>'
        +'<button class="btn redbtn" data-act="open-pack" data-key="'+esc(key)+'">Ouvrir ×'+q+'</button>'
        +'</div>';
    });
    h+='<p class="small faint">Astuce : choisis le nombre de boosters à ouvrir d’un coup, jusqu’à tout ton stock.</p>';
  }
  h+='</div></div>';
  /* Grille des extensions */
  h+='<div class="panel"><h2>'+IC.shop+' Extensions <span class="muted small">('+fmt(shopSets().length)+')</span></h2>'
    +'<div class="shop-tools"><div class="searchbar"><input type="search" id="setSearch" placeholder="Chercher une extension…" value="'+esc(shop.search)+'"></div>'
    +'<select id="setSort" aria-label="Trier les extensions"><option value="">Ordre du catalogue</option><option value="name">Nom A → Z</option><option value="price-asc">Prix croissant</option><option value="price-desc">Prix décroissant</option></select></div>'
    +'<div id="setGrid" style="margin-top:14px"></div></div>';
  $("page-shop").innerHTML=h;
  renderSetGrid();
  const sq=$("shopQty");
  if(sq)sq.addEventListener("change",()=>{
    shop.qty=clamp(parseInt(sq.value,10)||1,1,100);renderShop();observeLazy($("page-shop"));
  });
  const st=$("setSort");if(st){st.value=shop.sort||"";st.addEventListener("change",()=>{shop.sort=st.value;renderSetGrid();observeLazy($("page-shop"));});}
  const ss=$("setSearch");
  if(ss)ss.addEventListener("input",()=>{shop.search=ss.value;renderSetGrid();observeLazy($("page-shop"));});
}
function renderSetGrid(){
  const el=$("setGrid");if(!el)return;
  const q=shop.search.trim().toLowerCase();
  let list=shopSets().filter(s=>!q||s.name.toLowerCase().includes(q));
  const sp0=M().specialPrices||{},pr0=M().priceNormal||400;
  if(shop.sort==="name")list=list.slice().sort((a,b)=>a.name.localeCompare(b.name,"fr"));
  else if(shop.sort==="price-asc")list=list.slice().sort((a,b)=>(sp0[a.id]||pr0)-(sp0[b.id]||pr0));
  else if(shop.sort==="price-desc")list=list.slice().sort((a,b)=>(sp0[b.id]||pr0)-(sp0[a.id]||pr0));
  if(!list.length){el.innerHTML='<div class="empty"><span class="big">🔎</span>Aucune extension ne correspond à « '+esc(shop.search)+' ».</div>';return;}
  const price=M().priceNormal||400, specialPrices=M().specialPrices||{};
  const ownedBySet={};
  Object.keys(S().collection||{}).forEach(id=>{const sid=id.slice(0,id.lastIndexOf("-"));ownedBySet[sid]=(ownedBySet[sid]||0)+1;});
  el.innerHTML='<p class="muted small shop-count">'+fmt(list.length)+' extension'+(list.length>1?'s':'')+(q?' pour « '+esc(shop.search)+' »':'')+'</p><div class="setgrid">'+list.map(s=>{
    const owned=ownedBySet[s.id]||0, pct=s.count?Math.floor(owned/s.count*100):0;
    return '<button class="setcard'+(s.id===shop.setId?" on":"")+'" data-act="select-set" data-id="'+esc(s.id)+'">'
    +logoImgHTML(s,"")
    +'<div class="grow"><div class="nm">'+esc(s.name)+'</div><div class="setmeta">'+(s.count?fmt(s.count)+' cartes':'')+(owned?' · '+fmt(owned)+' possédées ('+pct+' %)':'')+(s.id===shop.setId?' · ✓ sélectionnée':'')+'</div></div>'
    +'<span class="setprice">🪙 '+fmt(specialPrices[s.id]||price)+'</span>'
    +'</button>';}).join("")+'</div>';
}
async function buyPacks(open){
  if(!shop.setId){toast("Choisis d’abord une extension.","error");return;}
  const d=await act("/api/buy",{setId:shop.setId,type:shop.type||null,qty:shop.qty,open:!!open});
  if(!d)return;
  if(open&&Array.isArray(d.cards)&&d.cards.length){
    startOpening(d.cards,packLabel(shop.setId+(shop.type?"|"+shop.type:"")),setById[shop.setId]);
  }else if(!open){
    toast("🎒 "+fmt(shop.qty)+" booster"+(shop.qty>1?"s":"")+" ajouté"+(shop.qty>1?"s":"")+" à ton sac !","success");
  }
}

/* ---------------- Collection / Album / Souhaits ---------------- */
function cardPower(c){return Math.round((c.hp||50)+(c.rank||0)*20);}
function pokeHTML(card,opts){
  opts=opts||{};
  const owned=opts.owned!==undefined?opts.owned:(me?S().collection[card.id]||0:0);
  const wished=me&&S().wishlist.includes(card.id);
  const inTeam=me&&S().team.includes(card.id);
  return '<button class="poke '+rarityClass(card)+(opts.missing?" missing":"")+'" '
    +'data-act="'+esc(opts.act||"card-detail")+'"'
    +(opts.mode?' data-mode="'+esc(opts.mode)+'"':"")
    +' data-id="'+esc(card.id)+'">'
    +(card.isNew?'<span class="newbadge">NOUVELLE</span>':"")
    +(wished?'<span class="heartbadge">❤️</span>':"")
    +(owned>0?'<span class="countbadge">×'+fmt(owned)+'</span>':"")
    +(inTeam&&!opts.hideTeamBadge?'<span class="teambadge">⚔️ Équipe</span>':"")
    +cardImgHTML(card)
    +'<div class="nm">'+esc(card.name||card.id)+'</div>'
    +'<div class="sub">'+esc(rarityLabel(card))
    +(card.setName?"<br>"+esc(card.setName):"")
    +(opts.missing?"<br>Manquante":"")
    +(opts.showPower?'<br><span class="powerline">⚔️ Puissance '
        +fmt(opts.power!==undefined&&opts.power!==null?opts.power:cardPower(card))+'</span>':"")
    +'</div></button>';
}
async function fetchCardsByIds(ids){
  const missing=[...new Set(ids)].filter(id=>id&&!cardCache[id]);
  for(let i=0;i<missing.length;i+=200){
    const chunk=missing.slice(i,i+200);
    try{
      const d=await api("/api/cards-by-ids",{ids:chunk});
      (d.cards||[]).forEach(c=>cardCache[c.id]=c);
    }catch(e){toast(e.message,"error");break;}
  }
  return ids.map(id=>cardCache[id]||{id,name:id,rarity:"",image:""}).filter(Boolean);
}
async function ensureCollection(){
  if(coll.loading||!me)return;
  const ids=Object.keys(S().collection);
  const known=new Set((coll.cards||[]).map(c=>c.id));
  const complete=coll.cards&&ids.length===known.size
    &&ids.every(id=>known.has(id)&&cardCache[id]);
  if(complete){
    if(currentPage==="collection"&&!coll.sellPreview)loadSellPreview();
    return;
  }
  coll.loading=true;
  const gen=derivedGen;
  const cards=await fetchCardsByIds(ids);
  coll.loading=false;
  if(gen!==derivedGen){ensureCollection();return;} // état changé entre-temps : on repart sur le frais
  coll.cards=cards;
  if(currentPage==="collection"){renderCollectionPage();observeLazy($("page-collection"));}
  if(currentPage==="arena"&&arena.tab==="trades"){renderArena();observeLazy($("page-arena"));}
  loadSellPreview();
}
async function loadSellPreview(){
  const gen=derivedGen;
  try{const preview=await api("/api/sell-preview");
    if(gen!==derivedGen){if(currentPage==="collection")loadSellPreview();return;}
    coll.sellPreview=preview;
    const el=$("sellBox");if(el)el.innerHTML=sellBoxHTML();}
  catch(e){/* aperçu optionnel */}
}
function sellSelected(){
  const p=coll.sellPreview;
  if(!p||!Array.isArray(p.byRank))return {ranks:[],count:0,gain:0};
  const sel=coll.sellRanks||[];
  const rows=p.byRank.filter(r=>sel.includes(r.rank));
  return {ranks:sel.slice(),
    count:rows.reduce((a,r)=>a+r.count,0),
    gain:rows.reduce((a,r)=>a+r.gain,0)};
}
function sellBoxHTML(){
  const p=coll.sellPreview;
  if(!p)return '<span class="muted">⏳ Calcul de tes doublons…</span>';
  if(!p.count)return '<span class="muted">Aucun doublon à vendre pour le moment.</span>';
  const rows=Array.isArray(p.byRank)?p.byRank:[];
  const sel=coll.sellRanks||[];
  const tot=sellSelected();
  return '<div class="sellbox"><h3>💰 Vendre tes doublons par rareté</h3>'
    +'<p class="small muted" style="margin:0">Coche les raretés à vendre, tu gardes toujours '
    +'1 exemplaire de chaque carte. Total : <b>'+fmt(p.count)+' doublon'+(p.count>1?"s":"")+'</b> '
    +'→ <b class="yellow">🪙 '+fmt(p.gain)+'</b>. '
    +'Tu peux aussi vendre carte par carte en touchant une carte.</p>'
    +'<div class="sellranks">'+rows.map(r=>
      '<label class="sellrank'+(sel.includes(r.rank)?" on":"")+'">'
      +'<input type="checkbox" class="sell-rank-check" data-rank="'+r.rank+'"'
      +(sel.includes(r.rank)?" checked":"")+'>'
      +'<span class="grow">'+esc(r.icon||"")+' '+esc(r.label)
      +'<span class="sub"><br>'+fmt(r.count)+' doublon'+(r.count>1?"s":"")
      +' · '+fmt(r.distinct||0)+' carte'+((r.distinct||0)>1?"s":"")
      +' · 🪙 '+fmt(r.value)+' pièce</span></span>'
      +'<span class="gain">🪙 '+fmt(r.gain)+'</span></label>').join("")
    +'</div>'
    +'<div class="sellactions">'
    +'<button class="btn ghost small" data-act="sell-ranks-all">Tout cocher</button>'
    +'<button class="btn ghost small" data-act="sell-ranks-none">Aucune</button>'
    +'<span class="selltotal">'+(tot.count
        ?fmt(tot.count)+' doublon'+(tot.count>1?"s":"")+' → <span class="yellow">🪙 '+fmt(tot.gain)+'</span>'
        :'Aucune rareté cochée')+'</span>'
    +'<button class="btn" data-act="sell"'+(tot.count?"":" disabled")+'>💰 Vendre la sélection</button>'
    +'</div></div>';
}
function sortedCollCards(){
  let list=(coll.cards||[]).slice();
  const q=coll.search.trim().toLowerCase();
  if(q)list=list.filter(c=>(c.name||"").toLowerCase().includes(q)
    ||(c.setName||"").toLowerCase().includes(q)
    ||(c.rarity||"").toLowerCase().includes(q));
  if(coll.sort==="name")list.sort((a,b)=>(a.name||"").localeCompare(b.name||"","fr"));
  else if(coll.sort==="qty")list.sort((a,b)=>(S().collection[b.id]||0)-(S().collection[a.id]||0));
  else list.sort((a,b)=>((b.rank||0)-(a.rank||0))||(a.name||"").localeCompare(b.name||"","fr"));
  return list;
}
function renderCollectionPage(){
  if(!me)return;
  const m=M();
  let h='<div class="hero"><h1>'+IC.book+' Collection</h1><p>Tes cartes, ton classeur par extension et tes souhaits.</p>'
    +'<div class="chiprow"><span class="chip">'+IC.book+' '+fmt(m.counts.distinct)+' cartes différentes · '+fmt(m.counts.total)+' au total</span></div></div>'
    +'<div class="tabs">'
    +'<button class="tab'+(coll.tab==="collection"?" on":"")+'" data-act="coll-tab" data-tab="collection">' + IC.book + ' Collection</button>'
    +'<button class="tab'+(coll.tab==="album"?" on":"")+'" data-act="coll-tab" data-tab="album">' + IC.book + ' Album</button>'
    +'<button class="tab'+(coll.tab==="wishlist"?" on":"")+'" data-act="coll-tab" data-tab="wishlist">' + IC.bell + ' Souhaits ('+fmt(S().wishlist.length)+')</button>'
    +'</div><div id="collBody"></div>';
  $("page-collection").innerHTML=h;
  renderCollBody();
}
function renderCollBody(){
  const el=$("collBody");if(!el)return;
  if(coll.tab==="album"){renderAlbum(el);return;}
  if(coll.tab==="wishlist"){renderWishlist(el);return;}
  let h='<div class="panel"><div class="searchbar">'
    +'<input type="search" id="collSearch" placeholder="Chercher dans ma collection…" value="'+esc(coll.search)+'">'
    +'<select id="collSort">'
    +'<option value="rarity"'+(coll.sort==="rarity"?" selected":"")+'>Tri : rareté</option>'
    +'<option value="name"'+(coll.sort==="name"?" selected":"")+'>Tri : nom</option>'
    +'<option value="qty"'+(coll.sort==="qty"?" selected":"")+'>Tri : quantité</option>'
    +'</select></div>'
    +'<div id="sellBox" style="margin-top:14px">'+sellBoxHTML()+'</div>'
    +'<div id="collGrid" style="margin-top:16px"></div></div>';
  el.innerHTML=h;
  renderCollGrid();
  $("collSearch").addEventListener("input",e=>{coll.search=e.target.value;renderCollGrid();observeLazy(el);});
  $("collSort").addEventListener("change",e=>{coll.sort=e.target.value;renderCollGrid();observeLazy(el);});
}
function renderCollGrid(){
  const el=$("collGrid");if(!el)return;
  if(coll.loading&&!coll.cards){el.innerHTML='<p class="muted">⏳ Chargement de ta collection…</p>';return;}
  const list=sortedCollCards();
  if(!Object.keys(S().collection).length){
    el.innerHTML='<div class="empty"><span class="big">🃏</span>Ta collection est vide.<br>'
      +'<button class="btn" style="margin-top:10px" data-act="go" data-page="shop">🛒 Acheter un booster</button></div>';
    return;
  }
  if(!list.length){el.innerHTML='<div class="empty"><span class="big">🔎</span>Aucune carte ne correspond à ta recherche.</div>';return;}
  el.innerHTML='<p class="small muted">'+fmt(list.length)+' carte'+(list.length>1?"s":"")+' affichée'+(list.length>1?"s":"")+'</p>'
    +'<div class="cardgrid">'+list.map(c=>pokeHTML(c)).join("")+'</div>';
}
async function loadAlbum(setId){
  coll.albumSet=setId;coll.album=null;coll.albumLoading=true;
  const gen=derivedGen;
  renderCollBody();
  try{
    const d=await api("/api/album?set="+encodeURIComponent(setId));
    (d.cards||[]).forEach(c=>cardCache[c.id]=c);
    if(gen!==derivedGen){ // collection changée pendant le chargement
      coll.albumLoading=false;
      if(coll.albumSet===setId)loadAlbum(setId);
      return;
    }
    coll.album=d;
  }catch(e){if(gen===derivedGen)toast(e.message,"error");}
  coll.albumLoading=false;
  if(currentPage==="collection"&&coll.tab==="album"){renderCollBody();observeLazy($("page-collection"));}
}
function renderAlbum(el){
  if(!coll.albumSet&&sets.length)coll.albumSet=shop.setId||sets[0].id;
  let h='<div class="panel"><h2>'+IC.book+' Album</h2>'
    +'<div class="searchbar"><select id="albumSet" style="flex:1;min-width:0">'
    +sets.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===coll.albumSet?" selected":"")+'>'+esc(s.name)
        +(s.count?" ("+fmt(s.count)+" cartes)":"")+'</option>').join("")
    +'</select></div><div id="albumBody" style="margin-top:14px">';
  const a=coll.album;
  if(coll.albumLoading||!a)h+='<p class="muted">⏳ Chargement de l’album…</p>';
  else{
    const pct=a.percent!==undefined?a.percent:(a.total?Math.round(100*(a.ownedDistinct||0)/a.total):0);
    const claimed=(M().albumRewards&&M().albumRewards[coll.albumSet])||[];
    const tiers=a.tiers||[25,50,75,100];
    h+='<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">'
      +logoImgHTML(a.set||setById[coll.albumSet],"packlogo")
      +'<div style="flex:1;min-width:0"><b style="font-size:1.15rem">'
      +esc((a.set&&a.set.name)||setNameOf(coll.albumSet))+'</b>'
      +'<div class="progress gold" style="margin:8px 0"><i style="width:'+clamp(pct,0,100)+'%"></i></div>'
      +'<span class="muted">'+fmt(a.ownedDistinct||0)+" / "+fmt(a.total||0)+" cartes · <b class='yellow'>"+pct+" %</b> complété</span></div></div>"
      +'<div class="tierrow">'+tiers.map(t=>{
          const got=claimed.includes(t)||pct>=t;
          return '<span class="tier'+(got?" got":"")+'">'+(got?"🏆":"🔒")+" Palier "+t+" %</span>";
        }).join("")+'</div>'
      +'<p class="small faint">Atteins les paliers 25 %, 50 %, 75 % et 100 % pour gagner des récompenses.</p>'
      +'<div class="cardgrid" style="margin-top:12px">'
      +(a.cards||[]).map(c=>pokeHTML(c,{owned:c.owned||0,missing:!(c.owned>0)})).join("")
      +'</div>';
  }
  h+='</div></div>';
  el.innerHTML=h;
  const sel=$("albumSet");
  if(sel)sel.addEventListener("change",()=>loadAlbum(sel.value));
  if(!coll.album&&!coll.albumLoading&&coll.albumSet)loadAlbum(coll.albumSet);
}
async function ensureWishlist(){
  if(!me||coll.wishLoading)return;
  coll.wishLoading=true;
  const gen=derivedGen,ids=(S().wishlist||[]).slice();
  const cards=await fetchCardsByIds(ids);
  coll.wishLoading=false;
  if(gen!==derivedGen){ensureWishlist();return;}
  coll.wishCards=cards;
  if(currentPage==="collection"&&coll.tab==="wishlist"){renderCollBody();observeLazy($("page-collection"));}
}
function renderWishlist(el){
  let h='<div class="panel"><h2>❤️ Ma liste de souhaits ('+fmt(S().wishlist.length)+'/25)</h2><p class="muted small">Obtenir une carte souhaitée la retire de la liste et compte pour le succès Vœu exaucé 🔔.</p>';
  if(!S().wishlist.length){
    h+='<div class="empty"><span class="big">❤️</span>Aucun souhait pour le moment. '
      +'Cherche une carte ci-dessous ou touche ❤️ sur le détail d’une carte.</div>';
  }else if(!coll.wishCards){
    h+='<p class="muted">⏳ Chargement de tes souhaits…</p>';
  }else{
    h+='<div class="cardgrid">'+coll.wishCards.map(c=>
      '<div>'+pokeHTML(c)
      +'<button class="btn ghost small" style="width:100%;margin-top:6px" data-act="wish-toggle" data-id="'+esc(c.id)+'">💔 Retirer</button></div>'
    ).join("")+'</div>';
  }
  h+='<h3>🔍 Chercher une carte à souhaiter</h3>'
    +'<div class="searchbar"><input type="search" id="wishSearch" placeholder="Nom de la carte… (ex. Dracaufeu, Évoli)" value="'+esc(coll.wishSearch)+'">'
    +'<button class="btn alt" data-act="wish-search">Rechercher</button></div>'
    +'<div id="wishResults" style="margin-top:14px">'+wishResultsHTML()+'</div></div>';
  el.innerHTML=h;
  const inp=$("wishSearch");
  inp.addEventListener("input",()=>{coll.wishSearch=inp.value;});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchWishlist();}});
  if(S().wishlist.length&&(!coll.wishCards||S().wishlist.some(id=>!cardCache[id])))ensureWishlist();
}
function wishResultsHTML(){
  const r=coll.wishResults;
  if(r===null)return "";
  if(!r.length)return '<div class="empty"><span class="big">🔎</span>Aucune carte trouvée dans le catalogue.</div>';
  return '<div class="cardgrid">'+r.map(c=>
    '<div>'+pokeHTML(c)
    +(S().wishlist.includes(c.id)
      ?'<button class="btn ghost small" style="width:100%;margin-top:6px" data-act="wish-toggle" data-id="'+esc(c.id)+'">💔 Retirer des souhaits</button>'
      :'<button class="btn small" style="width:100%;margin-top:6px" data-act="wish-toggle" data-id="'+esc(c.id)+'">🔔 Souhaiter</button>')
    +'</div>').join("")+'</div>';
}
async function searchWishlist(){
  const q=coll.wishSearch.trim();
  if(!q){toast("Écris le nom d’une carte à chercher.","error");return;}
  const box=$("wishResults");if(box)box.innerHTML='<p class="muted">⏳ Recherche dans le catalogue…</p>';
  try{
    const d=await api("/api/cards?q="+encodeURIComponent(q));
    coll.wishResults=(d.cards||[]).slice(0,60);
    coll.wishResults.forEach(c=>cardCache[c.id]=c);
  }catch(e){toast(e.message,"error");coll.wishResults=[];}
  const b2=$("wishResults");if(b2){b2.innerHTML=wishResultsHTML();observeLazy(b2);}
}
const wishlistQueues=new Map();
async function toggleWishlist(cardId){
  if(!me)return;
  const list=S().wishlist||(S().wishlist=[]);
  const adding=!list.includes(cardId);
  if(adding&&list.length>=25){toast("Tes souhaits sont pleins (25 cartes max).","error");return;}
  /* Bascule immédiate en local, sauvegarde en file en arrière-plan */
  S().wishlist=adding?list.concat([cardId]):list.filter(x=>x!==cardId);
  coll.wishCards=cardListFromIds(S().wishlist);
  renderInstant();
  toast(adding?"💫 Ajoutée à tes souhaits":"Retirée de tes souhaits","success");
  const prev=wishlistQueues.get(cardId)||Promise.resolve();
  const run=prev.then(async()=>{
    try{
      const d=await api("/api/wishlist",{cardId});
      if(d&&Array.isArray(d.wishlist)
         &&JSON.stringify(d.wishlist)!==JSON.stringify(S().wishlist)
         &&wishlistQueues.get(cardId)===run){
        S().wishlist=d.wishlist;coll.wishCards=cardListFromIds(S().wishlist);renderInstant();
      }
    }catch(e){
      if(wishlistQueues.get(cardId)===run){
        S().wishlist=adding?S().wishlist.filter(x=>x!==cardId):S().wishlist.concat([cardId]);
        coll.wishCards=cardListFromIds(S().wishlist);renderInstant();
        toast(e.message,"error");
      }
    }
  });
  wishlistQueues.set(cardId,run);
  return run;
}
async function sellDuplicates(){
  const tot=sellSelected();
  if(!tot.count){toast("Coche au moins une rareté à vendre.","error");return;}
  const labels=((coll.sellPreview&&coll.sellPreview.byRank)||[])
    .filter(r=>tot.ranks.includes(r.rank)).map(r=>r.label).join(", ");
  const ok=await confirmModal("💰 Vendre ces doublons ?",
    "Tu vas vendre <b>"+fmt(tot.count)+" doublon(s)</b> ("+esc(labels)+") pour <b class='yellow'>🪙 "
    +fmt(tot.gain)+"</b>. Tu gardes toujours 1 exemplaire de chaque carte, "
    +"et les autres raretés ne sont pas touchées. Cette action est définitive.",
    "💰 Oui, vendre la sélection");
  if(!ok)return;
  const d=await act("/api/sell",{ranks:tot.ranks});
  if(d){coll.sellPreview=null;coll.sellRanks=null;coll.cards=null;ensureCollection();loadSellPreview();}
}
async function sellOneCard(cardId,mode){
  const card=cardCache[cardId]||{id:cardId,name:cardId};
  const owned=S().collection[cardId]||0;
  const value=card.sellValue||0;
  const qty=mode==="all"?owned:mode==="dupes"?owned-1:1;
  if(qty<1){toast("Aucun exemplaire à vendre de cette façon.","error");return;}
  const ok=await confirmModal("💰 Vendre "+esc(card.name||cardId)+" ?",
    mode==="all"
      ?"Tu vas vendre <b>tous tes exemplaires</b> ("+fmt(owned)+") de <b>"+esc(card.name||cardId)
        +"</b> pour <b class='yellow'>🪙 "+fmt(value*owned)+"</b>. Il ne t’en restera aucun. Action définitive."
      :"Tu vas vendre <b>"+fmt(qty)+" exemplaire"+(qty>1?"s":"")+"</b> de <b>"+esc(card.name||cardId)
        +"</b> pour <b class='yellow'>🪙 "+fmt(value*qty)+"</b>. Il t’en restera "
        +fmt(owned-qty)+". Action définitive.",
    "💰 Oui, vendre");
  if(!ok){showCardDetail(cardId);return;}
  const d=await act("/api/sell-card",{cardId,mode});
  if(d){
    coll.sellPreview=null;coll.cards=null;
    if((S().collection[cardId]||0)>0)showCardDetail(cardId);else closeModal();
    ensureCollection();loadSellPreview();
  }
}

/* ---------------- Modales ---------------- */
function openModal(html,wide){
  lockPageScroll("modal");
  $("modalRoot").innerHTML='<div class="overlay" id="modalOverlay"><div class="modal'+(wide?" wide":"")+'">'
    +'<button class="closex" data-act="close-modal" aria-label="Fermer">✕</button>'+html+'</div></div>';
  $("modalOverlay").addEventListener("pointerdown",e=>{
    if(e.target.id==="modalOverlay")closeModal();
  });
  observeLazy($("modalRoot"));
}
function closeModal(){$("modalRoot").innerHTML="";unlockPageScroll("modal");pickerCb=null;teamSel=null;
  if(confirmCb){const cb=confirmCb;confirmCb=null;cb(false);}}
function confirmModal(title,html,okLabel){
  return new Promise(res=>{
    confirmCb=res;
    openModal('<h2>'+title+'</h2><p style="line-height:1.55">'+html+'</p>'
      +'<div class="btnrow"><button class="btn danger" data-act="confirm-yes">'+esc(okLabel||"Confirmer")+'</button>'
      +'<button class="btn ghost" data-act="close-modal">Annuler</button></div>');
  });
}
async function showCardDetail(cardId){
  let card=cardCache[cardId];
  if(!card){
    const got=await fetchCardsByIds([cardId]);card=got[0];
  }
  if(!card||!card.id){toast("Carte introuvable.","error");return;}
  const owned=S().collection[card.id]||0;
  const wished=S().wishlist.includes(card.id);
  const inTeam=S().team.includes(card.id);
  openModal(
    '<div class="detail-flex"><div class="bigimg">'
    +'<div class="poke '+rarityClass(card)+'" style="cursor:default">'
    +(wished?'<span class="heartbadge">❤️</span>':"")
    +(owned>0?'<span class="countbadge">×'+fmt(owned)+'</span>':"")
    +cardImgHTML(card)+'</div></div>'
    +'<div class="infos"><h2 style="margin-right:0">'+esc(card.name||card.id)+'</h2>'
    +'<div class="kv"><span>Rareté</span><b>'+esc(rarityLabel(card))+'</b></div>'
    +'<div class="kv"><span>Extension</span><b>'+esc(card.setName||setNameOf(card.setId||"")||"—")+'</b></div>'
    +(card.localId?'<div class="kv"><span>Numéro</span><b>'+esc(card.localId)+'</b></div>':"")
    +(card.hp?'<div class="kv"><span>PV</span><b>'+fmt(card.hp)+'</b></div>':"")
    +(card.types&&card.types.length?'<div class="kv"><span>Type</span><b>'
        +card.types.map(t=>(TYPE_ICON[t]||"")+" "+esc(t)).join(", ")+'</b></div>':"")
    +'<div class="kv"><span>Dans ta collection</span><b>'+(owned>0?"×"+fmt(owned):"Pas encore")+'</b></div>'
    +(card.sellValue!==undefined?'<div class="kv"><span>Valeur de revente (doublon)</span><b class="yellow">🪙 '+fmt(card.sellValue)+'</b></div>':"")
    +'<div class="btnrow">'
    +'<button class="btn '+(wished?"ghost":"")+'" data-act="wish-toggle-detail" data-id="'+esc(card.id)+'">'
    +(wished?"💔 Retirer des souhaits":"❤️ Ajouter aux souhaits")+'</button>'
    +(owned>0
      ?'<button class="btn alt" data-act="team-toggle" data-id="'+esc(card.id)+'">'
        +(inTeam?"⚔️ Retirer de l’équipe":"⚔️ Mettre dans l’équipe")+'</button>'
      :"")
    +'</div>'
    +(owned>0
      ?'<div class="cardsell">'
        +(owned>1
          ?'<button class="btn" data-act="sell-card" data-mode="one" data-id="'+esc(card.id)+'">💰 Vendre 1 exemplaire'
            +(card.sellValue!==undefined?' · 🪙 '+fmt(card.sellValue):"")+'</button>'
            +'<button class="btn alt" data-act="sell-card" data-mode="dupes" data-id="'+esc(card.id)+'">💰 Vendre les doublons ('
            +fmt(owned-1)+')'+(card.sellValue!==undefined?' · 🪙 '+fmt(card.sellValue*(owned-1)):"")+'</button>'
          :"")
        +'<button class="btn danger'+(owned>1?" wide":"")+'" data-act="sell-card" data-mode="all" data-id="'+esc(card.id)+'">'
        +'🗑️ Tout vendre ('+fmt(owned)+')'
        +(card.sellValue!==undefined?' · 🪙 '+fmt(card.sellValue*owned):"")+'</button>'
        +'</div>'
        +'<p class="small faint">« Vendre 1 » et « doublons » gardent toujours 1 exemplaire. '
        +'« Tout vendre » ne garde rien.</p>'
      :"")
    +'</div></div>');
}
const teamSaveQueue={q:Promise.resolve(),seq:0,confirmed:null};
async function toggleTeam(cardId){
  let team=S().team.slice();
  if(team.includes(cardId))team=team.filter(id=>id!==cardId);
  else{
    if(team.length>=3){toast("Ton équipe est pleine (3 cartes). Retire-en une dans l’Arène.","error");return;}
    team.push(cardId);
  }
  if(!teamSaveQueue.seq)teamSaveQueue.confirmed=S().team.slice();
  const seq=++teamSaveQueue.seq;
  S().team=team;
  arena.teamCards=team.map(id=>cardCache[id]||{id,name:id});
  closeModal();renderInstant();
  toast("⚔️ Équipe mise à jour","success");
  teamSaveQueue.q=teamSaveQueue.q.then(async()=>{
    try{
      await api("/api/team",{cardIds:team});
      teamSaveQueue.confirmed=team.slice();
    }catch(e){
      if(seq===teamSaveQueue.seq){
        S().team=teamSaveQueue.confirmed.slice();
        arena.teamCards=S().team.map(id=>cardCache[id]||{id,name:id});
        renderInstant();toast(e.message,"error");
      }
    }
  });
  return teamSaveQueue.q;
}
/* Sélecteur de carte : source "collection" ou "catalog" */
function pickCard(source,title,cb,opts){
  opts=opts||{};
  pickerCb=cb;
  openModal('<h2>'+esc(title)+'</h2>'
    +'<div class="searchbar"><input type="search" id="pickSearch" placeholder="🔎 Rechercher une carte…">'
    +(source==="catalog"?'<button class="btn alt" data-act="pick-search">Rechercher</button>':"")
    +'</div>'
    +(opts.team?'<div class="pickersort"><label for="pickSort"><b>Tri :</b></label><select id="pickSort">'
      +'<option value="power" selected>⚔️ Plus fortes d’abord</option>'
      +'<option value="rarity">Rareté</option><option value="hp">PV</option>'
      +'<option value="name">Nom</option></select></div>'
      +'<p class="small muted">Tes cartes les plus fortes sont affichées en premier.</p>':"")
    +'<div id="pickGrid" style="margin-top:14px"></div>',true);
  const inp=$("pickSearch");
  if(source==="collection"){
    const draw=async()=>{
      if(!coll.cards)coll.cards=await fetchCardsByIds(Object.keys(S().collection));
      const q=inp.value.trim().toLowerCase();
      let list=(coll.cards||[]).filter(c=>!q||(c.name||"").toLowerCase().includes(q));
      if(opts.team){
        const mode=($("pickSort")||{}).value||"power";
        list=list.slice().sort((a,b)=>
          mode==="name"?(a.name||"").localeCompare(b.name||"","fr")
          :mode==="hp"?((b.hp||0)-(a.hp||0))||(cardPower(b)-cardPower(a))
          :mode==="rarity"?(((b.rank||0)-(a.rank||0))||(cardPower(b)-cardPower(a)))
          :(cardPower(b)-cardPower(a))||((b.rank||0)-(a.rank||0))||((b.hp||0)-(a.hp||0)));
      }
      list=list.slice(0,120);
      $("pickGrid").innerHTML=list.length
        ?'<div class="cardgrid">'+list.map(c=>pokeHTML(c,{showPower:!!opts.team})).join("")+'</div>'
        :'<div class="empty"><span class="big">🃏</span>Aucune carte trouvée dans ta collection.</div>';
      observeLazy($("pickGrid"));
    };
    inp.addEventListener("input",draw);if($("pickSort"))$("pickSort").addEventListener("change",draw);draw();
  }else{
    inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchPicker();}});
    $("pickGrid").innerHTML='<p class="muted">Écris le nom d’une carte du catalogue puis lance la recherche.</p>';
  }
}
async function searchPicker(){
  const inp=$("pickSearch");if(!inp)return;
  const q=inp.value.trim();if(!q)return;
  $("pickGrid").innerHTML='<p class="muted">⏳ Recherche…</p>';
  try{
    const d=await api("/api/cards?q="+encodeURIComponent(q));
    const cards=(d.cards||[]).slice(0,60);
    cards.forEach(c=>cardCache[c.id]=c);
    $("pickGrid").innerHTML=cards.length
      ?'<div class="cardgrid">'+cards.map(c=>pokeHTML(c)).join("")+'</div>'
      :'<div class="empty"><span class="big">🔎</span>Aucune carte trouvée.</div>';
    observeLazy($("pickGrid"));
  }catch(e){toast(e.message,"error");}
}

/* ---------------- Ouverture animée ---------------- */
async function openPack(key){
  const stock=S().packs[key]||0;
  const qty=clamp(packQty[key]||1,1,Math.max(1,stock));
  const d=await act("/api/open",{packKey:key,qty});
  if(!d)return;
  if(Array.isArray(d.cards)&&d.cards.length){
    const p=parsePackKey(key);
    startOpening(d.cards,packLabel(key),setById[p.setId]);
  }else toast("Aucune carte dans ces boosters ?!","error");
}
function openingGroups(cards,title,set){
  const hasOrigin=cards.some(c=>Number.isFinite(c.packIndex));
  const total=hasOrigin
    ?Math.max(...cards.map(c=>Number.isFinite(c.packCount)?c.packCount:(c.packIndex||0)+1))
    :Math.max(1,Math.ceil(cards.length/10));
  const groups=[];
  cards.forEach((card,i)=>{
    const index=hasOrigin&&Number.isFinite(card.packIndex)?card.packIndex:Math.floor(i/10);
    if(!groups[index]){
      const setId=card.packSetId||card.setId||(set&&set.id)||"";
      const groupSet=setById[setId]||set||null;
      const setName=card.packSetName||card.setName||(groupSet&&groupSet.name)||title||"Booster";
      const type=card.packType||"";
      groups[index]={
        index,count:total,cards:[],set:groupSet,setId,setName,type,
        label:setName+(type?" — "+(TYPE_ICON[type]||"")+" "+type:"")
      };
    }
    card._packIndex=index;
    card._packCount=total;
    card._packCardIndex=Number.isFinite(card.packCardIndex)?card.packCardIndex:groups[index].cards.length;
    groups[index].cards.push(card);
  });
  groups.forEach(g=>g.cards.forEach((card,i)=>{
    card._packCardCount=Number.isFinite(card.packCardCount)?card.packCardCount:g.cards.length;
    if(!Number.isFinite(card.packCardIndex))card._packCardIndex=i;
  }));
  return groups.filter(Boolean);
}
function packOriginHTML(card,group,compact){
  const g=group||{index:card._packIndex||0,count:card._packCount||1,set:null,label:card.setName||"Booster"};
  const pos=Number.isFinite(card._packCardIndex)
    ?'<span class="pack-pos">Carte '+(card._packCardIndex+1)+" / "+fmt(card._packCardCount||g.cards.length)+'</span>':"";
  return '<div class="pack-origin" aria-label="Booster '+(g.index+1)+" sur "+g.count+", "+esc(g.label)+'">'
    +(g.set?logoImgHTML(g.set,""):"")
    +'<span class="pack-no">🎴 Booster '+(g.index+1)+" / "+g.count+'</span>'
    +'<span class="pack-name">'+esc(g.label)+'</span>'
    +(compact?"":pos)
    +'</div>';
}
function startOpening(cards,title,set){
  cards.forEach(c=>{if(c.id)cardCache[c.id]=c;});
  const groups=openingGroups(cards,title,set);
  openState={cards,groups,idx:-1,title:title||"Booster",set:set||null,stage:"pack",showAll:false};
  lockPageScroll("opening");
  renderOpening();
}
function closeOpening(){openState=null;$("overlayRoot").innerHTML="";unlockPageScroll("opening");}
function renderOpening(){
  const o=openState;if(!o)return;
  let inner="";
  if(o.stage==="pack"){
    const packCount=o.groups.length;
    inner='<h2 style="text-align:center;margin-right:0">🎴 '+esc(o.title)+'</h2>'
      +'<p class="muted" style="text-align:center">'
      +(packCount>1?fmt(packCount)+' boosters · ':"")
      +fmt(o.cards.length)+' carte'+(o.cards.length>1?"s":"")+' t’attendent…</p>'
      +packVisualHTML(o.set,o.title,"✨","packVisual")
      +(packCount>1
        ?'<div class="pack-queue" aria-label="Ordre des boosters">'
          +o.groups.map(g=>'<span>🎴 Booster '+(g.index+1)+" / "+g.count+'</span>').join("")
          +'</div>'
        :"")
      +'<div class="btnrow" style="justify-content:center">'
      +'<button class="btn" data-act="tear-pack" style="font-size:1.1rem;padding:14px 26px">✂️ Déchirer '
      +(packCount>1?"les pochettes":"la pochette")+'</button></div>';
  }else if(o.stage==="reveal"){
    const c=o.cards[o.idx];
    const group=o.groups.find(g=>g.index===c._packIndex)||o.groups[0];
    const next=o.cards[o.idx+1];
    const startsPack=c._packCardIndex===0&&o.groups.length>1;
    inner=packOriginHTML(c,group)
      +(startsPack?'<p style="text-align:center;margin:0 0 6px"><b class="yellow">✨ Nouveau booster</b></p>':"")
      +'<p class="muted" style="text-align:center;margin:0">Carte '+(o.idx+1)+" / "+fmt(o.cards.length)+' au total</p>'
      +'<div class="flipwrap reveal-swipe" id="revealSwipe"><div class="flipinner" id="flipInner">'
      +'<div class="flipface"><div class="cardback"><span class="cb-t">GLYPHONYX</span><span class="ball2"></span><span class="cb-b">🎴</span></div></div>'
      +'<div class="flipface back"><div class="poke '+rarityClass(c)+'" style="cursor:default;height:100%">'
      +(c.isNew?'<span class="newbadge">✨ NOUVELLE</span>':"")
      +cardImgHTML(c)+'</div></div>'
      +'</div></div>'
      +'<div class="reveal-meta"><div class="rn">'+esc(c.name||"")+'</div>'
      +'<div class="muted">'+esc(rarityLabel(c))+(c.setName?" · "+esc(c.setName):"")
      +(c.sellValue!==undefined?' · <span class="yellow">🪙 '+fmt(c.sellValue)+'</span>':"")
      +(c.isNew?' · <b style="color:#ff8ac2">NOUVELLE dans ta collection !</b>':"")+'</div></div>'
      +'<p class="reveal-swipe-hint">👈 Glisse d’un côté ou de l’autre pour la carte suivante 👉</p>'
      +'<div class="btnrow" style="justify-content:center">'
      +(o.idx<o.cards.length-1
        ?'<button class="btn" data-act="reveal-next">'
          +(next&&next._packIndex!==c._packIndex
            ?'🎴 Booster suivant ('+(next._packIndex+1)+" / "+next._packCount+')'
            :'➡️ Carte suivante')
          +'</button>'
         +'<button class="btn alt" data-act="reveal-all">⏩ Tout révéler</button>'
        :'<button class="btn" data-act="reveal-all">🏁 Voir le bilan</button>')
      +'</div>';
  }else{ /* bilan, regroupé booster par booster */
    const sorted=o.cards.slice().sort((a,b)=>(b.rank||0)-(a.rank||0));
    const best=sorted[0];
    const total=o.cards.reduce((a,c)=>a+(c.sellValue||0),0);
    const news=o.cards.filter(c=>c.isNew).length;
    let remaining=o.showAll?Infinity:240;
    let shownCount=0;
    const groupsHTML=o.groups.map(group=>{
      const groupCards=group.cards.slice().sort((a,b)=>(b.rank||0)-(a.rank||0));
      const groupBest=groupCards[0];
      const groupNews=group.cards.filter(c=>c.isNew).length;
      const groupTotal=group.cards.reduce((a,c)=>a+(c.sellValue||0),0);
      const shown=groupCards.slice(0,Math.max(0,remaining));
      remaining-=shown.length;
      shownCount+=shown.length;
      if(!shown.length)return "";
      return '<section aria-label="Booster '+(group.index+1)+" sur "+group.count+", "+esc(group.label)+'">'
        +'<div class="pack-separator">'
        +(group.set?logoImgHTML(group.set,""):"")
        +'<div class="grow"><div class="pack-title">🎴 Booster '+(group.index+1)+" / "+group.count
        +' — '+esc(group.label)+'</div>'
        +'<div class="pack-stats">'+fmt(group.cards.length)+' cartes · '
        +fmt(groupNews)+' nouvelle'+(groupNews>1?"s":"")
        +' · valeur <b class="yellow">🪙 '+fmt(groupTotal)+'</b></div>'
        +(groupBest
          ?'<div class="pack-best">🌟 Meilleure de ce booster : '+esc(groupBest.name||"")
            +' ('+esc(rarityLabel(groupBest))+')</div>'
          :"")
        +'</div></div>'
        +'<div class="cardgrid">'
        +shown.map(c=>{
            const html=pokeHTML(c,{owned:S().collection[c.id]||0});
            return groupBest&&c===groupBest?html.replace('class="poke ','class="poke bilan-best '):html;
          }).join("")
        +'</div></section>';
    }).join("");
    inner='<h2 style="text-align:center;margin-right:0">🎉 Bilan de l’ouverture</h2>'
      +'<p style="text-align:center" class="muted">'
      +(o.groups.length>1?fmt(o.groups.length)+' boosters · ':"")
      +fmt(o.cards.length)+' cartes · '
      +'<b style="color:#ff8ac2">'+fmt(news)+' nouvelle'+(news>1?"s":"")+'</b> · '
      +'valeur totale <b class="yellow">🪙 '+fmt(total)+'</b>'
      +(best?'<br>🌟 Meilleure carte : <b>'+esc(best.name||"")+'</b> ('+esc(rarityLabel(best))+')'
        +(o.groups.length>1?' — Booster '+(best._packIndex+1)+" / "+best._packCount:""):"")
      +'</p>'
      +groupsHTML
      +(!o.showAll&&o.cards.length>shownCount
        ?'<div class="btnrow" style="justify-content:center"><button class="btn alt" data-act="bilan-more">Afficher les '
          +fmt(o.cards.length-shownCount)+' autres cartes</button></div>':"")
      +'<div class="btnrow" style="justify-content:center">'
      +'<button class="btn" data-act="close-opening">✅ Super, fermer</button>'
      +'<button class="btn alt" data-act="close-opening-shop">🛒 Retour à la boutique</button></div>';
  }
  $("overlayRoot").innerHTML='<div class="overlay" id="openOverlay"><div class="modal'
    +(o.stage==="bilan"?" wide":"")+'">'
    +(o.stage!=="pack"?'<button class="closex" data-act="close-opening" aria-label="Fermer">✕</button>':"")
    +inner+'</div></div>';
  observeLazy($("overlayRoot"));
  if(o.stage==="reveal"){
    attachRevealSwipe();
    requestAnimationFrame(()=>setTimeout(()=>{
      const f=$("flipInner");if(f)f.classList.add("flipped");
    },160));
  }
}
function revealStep(d){
  if(!openState||openState.stage!=="reveal")return false;
  const n=openState.idx+d;
  if(n<0||n>=openState.cards.length)return false;
  openState.idx=n;renderOpening();return true;
}
function attachRevealSwipe(){
  const el=$("revealSwipe");if(!el)return;
  let x0=null,y0=null,dx=0,pid=null;
  const reset=()=>{el.classList.remove("dragging");el.style.transition="transform .18s ease";el.style.transform="";x0=y0=pid=null;dx=0;};
  el.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse")return;
    x0=e.clientX;y0=e.clientY;dx=0;pid=e.pointerId;
    el.classList.add("dragging");el.style.transition="none";
    try{el.setPointerCapture(pid);}catch(_){}
  });
  el.addEventListener("pointermove",e=>{
    if(x0===null||e.pointerId!==pid)return;
    dx=e.clientX-x0;
    const dy=e.clientY-y0;
    if(Math.abs(dx)>Math.abs(dy))el.style.transform="translateX("+(dx*.38)+"px) rotate("+(dx*.012)+"deg)";
  });
  const end=e=>{
    if(x0===null||e.pointerId!==pid)return;
    const dy=e.clientY-y0,adx=Math.abs(dx);
    const go=adx>=52&&adx>Math.abs(dy)*1.25;
    reset();
    if(go)revealStep(1); /* swipe gauche ou droite : toujours la carte suivante */
  };
  el.addEventListener("pointerup",end);
  el.addEventListener("pointercancel",reset);
}
function tearPack(){
  const v=$("packVisual");
  if(v)v.classList.add("tearing");
  setTimeout(()=>{if(openState){openState.stage="reveal";openState.idx=0;renderOpening();}},720);
}

/* ---------------- Pioche mystère ---------------- */
function openDrawModal(){
  openModal('<h2>🔮 Pioche mystère</h2>'
    +'<p class="muted">Choisis <b>un dos de carte</b> parmi les 5. La carte choisie rejoint ta collection, '
    +'les autres te seront montrées… pour te faire rêver !</p>'
    +'<div class="drawbacks">'
    +[0,1,2,3,4].map(i=>'<button class="drawback" data-act="draw-pick" data-i="'+i+'" aria-label="Carte cachée '+(i+1)+'">'
        +'<span class="cardback"><span class="cb-t">GLYPHONYX</span><span class="ball2"></span><span class="cb-b">?</span></span></button>').join("")
    +'</div>',true);
}
async function pickDraw(choice,btn){
  document.querySelectorAll(".drawback").forEach(b=>b.disabled=true);
  if(btn)btn.classList.add("picked");
  const d=await act("/api/draw",{choice});
  if(!d){closeModal();return;}
  const cards=d.cards||[];
  cards.forEach(c=>{if(c.id)cardCache[c.id]=c;});
  const chosenIdx=(d.chosen!==undefined?d.chosen:choice);
  const chosen=cards[chosenIdx];
  openModal('<h2>🔮 Ta pioche mystère</h2>'
    +(chosen
      ?'<div class="flipwrap" style="width:min(240px,66vw)"><div class="poke '+rarityClass(chosen)+'" style="cursor:default">'
        +(chosen.isNew?'<span class="newbadge">✨ NOUVELLE</span>':"")
        +cardImgHTML(chosen)+'</div></div>'
        +'<div class="reveal-meta"><div class="rn">🎉 '+esc(chosen.name||"")+'</div>'
        +'<div class="muted">'+esc(rarityLabel(chosen))+(chosen.setName?" · "+esc(chosen.setName):"")+'</div></div>'
      :'<p class="muted">Carte ajoutée à ta collection !</p>')
    +(cards.length>1
      ?'<h3>Les autres cartes cachées étaient…</h3><div class="cardgrid">'
        +cards.map((c,i)=>i===chosenIdx?"":pokeHTML(c,{missing:true})).join("")+'</div>'
      :"")
    +'<div class="btnrow" style="justify-content:center"><button class="btn" data-act="close-modal">✅ Génial !</button></div>',true);
}


/* ---------------- Cadeau du Nouvel An ----------------
   Le serveur décide de l'éligibilité (1er janvier 2027 Europe/Paris, ou
   date simulée ADM pour le compte qui l'a réglée), donne les 3 cartes GX
   shiny et verrouille l'anti-double. Le client montre le 🎉, puis les
   3 cartes face cachée à révéler une par une (ou toutes d'un coup). */
function newYearGiftInfo(){return me&&M()?M().newYearGift:null;}
function maybeShowNewYearGift(){
  const g=newYearGiftInfo();
  if(!me||!g||!g.available||newYearGiftClaiming){maybeShowHolidayGift();return;}
  const key=me.username+":"+(g.effectiveDate||g.date||"");
  if(newYearGiftShownKey===key)return;
  if(openState||pickerCb||teamSel||confirmCb||$("tutoGuide"))return;
  const mr=$("modalRoot");if(mr&&mr.children.length)return;
  newYearGiftShownKey=key;
  showNewYearGift();
}
function showNewYearGift(){
  const g=newYearGiftInfo();
  if(!g||!g.available)return;
  openModal('<div class="newyear-modal"><h2>🎉 Cadeau du Nouvel An</h2>'
    +'<p class="holiday-gift-note">Bonne année ! Tous les joueurs reçoivent ce cadeau le <b>1er janvier</b> : '
    +'ouvre-le pour découvrir <b>3 cartes GX shiny face cachée</b> de Destinées Occultes Coffre Étincelant.'
    +(g.simulated?'<br><b class="yellow">Date simulée ADM : cadeau réel, une seule fois.</b>':"")+'</p>'
    +'<div class="newyear-stage" id="newYearStage" aria-hidden="true">'
    +'<span class="newyear-party">🎉</span></div>'
    +'<div class="btnrow" style="justify-content:center">'
    +'<button class="btn" id="newYearClaimBtn" data-act="new-year-gift-claim" style="font-size:1.08rem;padding:14px 24px">🎉 Ouvrir mon cadeau</button>'
    +'<button class="btn ghost" data-act="new-year-gift-later">Plus tard</button>'
    +'</div></div>');
}
async function claimNewYearGift(){
  if(newYearGiftClaiming)return;
  newYearGiftClaiming=true;
  const stage=$("newYearStage"),btn=$("newYearClaimBtn");
  if(stage)stage.classList.add("unwrapping");
  if(btn){btn.disabled=true;btn.textContent="🎉 Ouverture…";}
  const started=Date.now();
  try{
    const d=await api("/api/new-year-gift/claim",{});
    const wait=Math.max(0,1150-(Date.now()-started));
    if(wait)await new Promise(r=>setTimeout(r,wait));
    applyData(d,{silent:true});
    newYearGiftCards=Array.isArray(d.cards)?d.cards:[];
    newYearGiftCards.forEach(c=>{if(c&&c.id)cardCache[c.id]=c;});
    newYearGiftRevealed=new Set();
    renderNewYearReveal();
  }catch(e){
    toast(e.message,"error");
    closeModal();
    try{const d=await api("/api/me");applyData(d,{silent:true});}catch(_){}
  }finally{
    newYearGiftClaiming=false;
  }
}
function renderNewYearReveal(){
  const total=newYearGiftCards.length, done=newYearGiftRevealed.size;
  openModal('<div class="newyear-modal"><h2>🎉 Bonne année !</h2>'
    +'<p class="holiday-gift-note">'+(done<total
      ?'3 cartes face cachée t’attendent : <b>appuie sur chacune</b> pour la révéler !'
      :'Tes 3 cartes GX shiny sont dans ta collection ✨')+'</p>'
    +'<div class="newyear-cards">'
    +newYearGiftCards.map(function(c,i){
      const rev=newYearGiftRevealed.has(i);
      return '<button type="button" class="newyear-card'+(rev?" revealed":"")+'" data-act="new-year-reveal" data-i="'+i+'"'
        +' aria-label="'+(rev?esc(c.name||"Carte révélée"):"Carte face cachée, appuie pour révéler")+'">'
        +'<span class="newyear-flip" style="display:block">'
        +'<span class="newyear-face" style="display:block"><span class="cardback"><span class="cb-t">GLYPHONYX</span><span class="ball2"></span><span class="cb-b">🎉</span></span></span>'
        +'<span class="newyear-face back" style="display:block"><span class="poke '+rarityClass(c)+'" style="display:block">'
        +(c.isNew?'<span class="newbadge">NOUVELLE</span>':"")
        +cardImgHTML(c)
        +'<span class="nm" style="display:block">'+esc(c.name||"")+'</span>'
        +'<span class="sub" style="display:block">'+esc(rarityLabel(c))+(c.setName?"<br>"+esc(c.setName):"")+'</span>'
        +'</span></span>'
        +'</span></button>';
    }).join("")
    +'</div>'
    +'<div class="btnrow" style="justify-content:center">'
    +(done<total
      ?'<button class="btn alt" data-act="new-year-reveal-all">✨ Tout révéler</button>'
      :'<button class="btn" data-act="new-year-gift-done">✅ Génial !</button>')
    +'</div></div>');
  observeLazy($("modalRoot"));
}

/* ---------------- Cadeau quotidien des fêtes ----------------
   Le serveur décide de l'éligibilité (décembre -> 3 janvier, Europe/Paris),
   tire le pack McDo au hasard et verrouille l'anti-double. Le client ne
   fait que montrer le cadeau à la première connexion du jour et animer
   le déballage : ruban et nœud partent, couvercle qui s'envole, pack révélé. */
function holidayGiftInfo(){return me&&M()?M().holidayGift:null;}
function maybeShowHolidayGift(){
  const g=holidayGiftInfo();
  if(!me||!g||!g.available||holidayGiftClaiming)return;
  const nyg=newYearGiftInfo();
  if(nyg&&nyg.available)return; /* le cadeau du Nouvel An passe d'abord */
  const key=me.username+":"+g.date;
  if(holidayGiftShownKey===key)return;
  if(openState||pickerCb||teamSel||confirmCb||$("tutoGuide"))return;
  const mr=$("modalRoot");if(mr&&mr.children.length)return;
  holidayGiftShownKey=key;
  showHolidayGift();
}
function showHolidayGift(){
  const g=holidayGiftInfo();
  if(!g||!g.available)return;
  openModal('<div class="holiday-gift-modal"><h2>🎁 Cadeau des fêtes</h2>'
    +'<p class="holiday-gift-note">Première connexion du jour : un <b>pack McDonald’s au hasard</b> '
    +'est offert dans ton sac. Reviens chaque jour de décembre jusqu’au 3 janvier pour un nouveau cadeau !</p>'
    +'<div class="holiday-gift-stage" id="holidayGiftStage" aria-hidden="true">'
    +'<div class="holiday-gift-glow"></div>'
    +'<div class="holiday-gift-sparkles"><i></i><i></i><i></i><i></i><i></i></div>'
    +'<div class="holiday-gift"><div class="holiday-gift-box">'
    +'<div class="holiday-gift-ribbon-h"></div><div class="holiday-gift-ribbon-v"></div></div>'
    +'<div class="holiday-gift-lid"></div>'
    +'<div class="holiday-gift-bow"><i></i><i></i><b></b></div></div></div>'
    +'<div class="btnrow" style="justify-content:center">'
    +'<button class="btn" id="holidayGiftClaimBtn" data-act="holiday-gift-claim" style="font-size:1.08rem;padding:14px 24px">🎁 Déballer mon cadeau</button>'
    +'<button class="btn ghost" data-act="holiday-gift-later">Plus tard</button>'
    +'</div></div>');
}
async function claimHolidayGift(){
  if(holidayGiftClaiming)return;
  holidayGiftClaiming=true;
  const stage=$("holidayGiftStage"),btn=$("holidayGiftClaimBtn");
  if(stage)stage.classList.add("unwrapping");
  if(btn){btn.disabled=true;btn.textContent="🎁 Déballage…";}
  const started=Date.now();
  try{
    const d=await api("/api/holiday-gift/claim",{});
    const wait=Math.max(0,1450-(Date.now()-started));
    if(wait)await new Promise(r=>setTimeout(r,wait));
    applyData(d,{silent:true});
    const set=(d.set&&d.set.id)?(setById[d.set.id]||d.set):null;
    const setName=set?set.name:"Pack McDonald’s";
    openModal('<div class="holiday-gift-modal"><h2>🎉 Ton cadeau est ouvert !</h2>'
      +'<p class="holiday-gift-note">Tu as reçu <b>1 pack '+esc(setName)+'</b>, '
      +'déjà rangé dans ton sac 🎒</p>'
      +'<div class="holiday-gift-pack">'+packVisualHTML(set,setName,"🎁 Pack offert")+'</div>'
      +'<div class="btnrow" style="justify-content:center">'
      +(set?'<button class="btn redbtn" data-act="holiday-gift-open" data-id="'+esc(set.id)+'">✨ Ouvrir maintenant</button>':"")
      +'<button class="btn alt" data-act="holiday-gift-keep">🎒 Garder dans mon sac</button>'
      +'</div></div>');
    observeLazy($("modalRoot"));
  }catch(e){
    toast(e.message,"error");
    closeModal();
    try{const d=await api("/api/me");applyData(d,{silent:true});}catch(_){}
  }finally{
    holidayGiftClaiming=false;
  }
}

/* ---------------- Arène ---------------- */
async function ensureTeamCards(){
  if(!me)return;
  const gen=derivedGen,ids=(S().team||[]).slice();
  const cards=await fetchCardsByIds(ids);
  if(gen!==derivedGen){ensureTeamCards();return;}
  arena.teamCards=cards;
  if(currentPage==="arena"){renderArena();observeLazy($("page-arena"));}
}
async function loadOffers(force){
  if(arena.offersLoading){
    if(force)arena.offersReloadQueued=true;
    return arena.offersLoadingPromise;
  }
  if(arena.offers&&!force)return;
  arena.offersLoading=true;
  arena.offersLoadingPromise=(async()=>{
  try{
    const d=await api("/api/offers");
    arena.offers=Array.isArray(d.offers)?d.offers:[];
    const ids=[];
    arena.offers.forEach(o=>{[offerGive(o),offerWant(o)].forEach(v=>{
      if(typeof v==="string"&&v)ids.push(v);
      else if(v&&v.id)ids.push(v.id);});});
    if(ids.length)await fetchCardsByIds(ids);
  }catch(e){arena.offers=arena.offers||[];}
  arena.offersLoading=false;
  if(arena.offersReloadQueued){arena.offersReloadQueued=false;await loadOffers(true);return;}
  renderMenu();
  if(currentPage==="arena"){renderArena();observeLazy($("page-arena"));}
  })();
  return arena.offersLoadingPromise;
}
function offerFromSummary(o){
  if(o.from&&typeof o.from==="object")return o.from;
  return {username:o.from_user||o.from||o.sender||o.username||"?"};
}
function offerToSummary(o){
  if(o.to&&typeof o.to==="object")return o.to;
  return {username:o.to_user||o.to||o.recipient||"?"};
}
function offerFromUser(o){return offerFromSummary(o).username||"?";}
function offerToUser(o){return offerToSummary(o).username||"?";}
function offerGive(o){return o.give!==undefined?o.give:(o.payload&&o.payload.give);}
function offerWant(o){return o.want!==undefined?o.want:(o.payload&&o.payload.want);}
function offerCardHTML(v){
  if(!v)return '<span class="muted">—</span>';
  const c=typeof v==="string"?(cardCache[v]||{id:v,name:v}):v;
  if(c.id)cardCache[c.id]=Object.assign({},cardCache[c.id]||{},c);
  return '<span class="mini-card">'+cardImgHTML(c)+esc(c.name||c.id)+'</span>';
}
function lbTable(rows,valueKey,valueLabel){
  if(!rows.length)return '<p class="muted">Pas encore de classement.</p>';
  const medals=["🥇","🥈","🥉"];
  return rows.slice(0,30).map((r,i)=>
    '<div class="lbrow'+(r.username===me.username?' me':"")+'">'
    +'<span class="rank">'+(medals[i]||(i+1))+'</span>'
    +avatarHTML(r,"avatar-xs")
    +'<div class="grow"><div>'+playerNameBtn(r)+'</div>'
    +'<div>'+statusHTML(r)
    +(r.guild?' <span class="small muted">· '+esc((r.guildMotif&&r.guildMotif.icon)||"🛡️")+" "+esc(typeof r.guild==="object"?(r.guild.name||""):r.guild)+'</span>':"")
    +'</div></div>'
    +'<div class="val"><b>'+fmt(r[valueKey]||0)+'</b>'
    +'<div class="small muted">'+esc(valueLabel)+' · '+fmt(r.cards||0)+' cartes</div></div>'
    +'</div>').join("");
}
function teamPanelHTML(){
  const team=S().team;
  let h='<div class="panel"><h2>🃏 Mon équipe de combat</h2>'
    +'<p class="muted" style="margin-top:0">Choisis tes <b>3 meilleures cartes</b> : '
    +'elles sont triées par puissance décroissante dans le sélecteur.</p>'
    +'<div class="btnrow" style="margin:0 0 13px">'
    +'<button class="btn" style="flex:1" data-act="team-open" data-mode="pvp">⚔️ Choisir mon équipe</button>'
    +'<span class="chip gold">'+fmt(team.length)+' / 3</span></div>'
    +'<div class="teamslots">';
  for(let i=0;i<3;i++){
    const id=team[i];
    const c=id?(cardCache[id]||(arena.teamCards||[]).find(x=>x.id===id)||{id,name:id}):null;
    h+='<div class="teamslot'+(c?" filled":"")+'">'
      +(c?pokeHTML(c,{act:"team-open",mode:"pvp",showPower:true})
          +'<button class="btn ghost small" style="width:100%;margin-top:6px" data-act="team-remove" data-i="'+i+'">Retirer</button>'
        :'<div style="padding:26px 6px"><span style="font-size:2.2rem">➕</span>'
          +'<p class="muted small">Emplacement libre</p>'
          +'<button class="btn alt small" data-act="team-open" data-mode="pvp">Choisir une carte</button></div>')
      +'</div>';
  }
  h+='</div><p class="small faint">Ton équipe de 3 cartes sert pour les combats PvP, contre un bot comme contre un joueur. '
    +'Touche un emplacement pour rouvrir le sélecteur.</p></div>';
  return h;
}

/* ---------- Sélecteur d'équipe global PvP / GDG ---------- */
const teamPickKey=(cardId,owner)=>String(cardId)+"\u0000"+String(owner??"");
const teamNorm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function normalizeTeamCandidate(x){
  if(!x||!x.card||!x.card.id)return null;
  const card=x.card;
  cardCache[card.id]=Object.assign({},cardCache[card.id]||{},card);
  const owner=String(x.owner??"");
  const mine=!!x.mine||(!!me&&owner===me.username);
  const power=Number(x.power);
  return {card,owner,
    ownerName:x.ownerName||(mine?displayName():owner),
    avatar:x.avatar||(mine?S().avatar:""),glyphonyxPlus:x.glyphonyxPlus===true||(mine&&plusAccess()),plusStyle:x.plusStyle||(mine?myPlusStyle():null),
    mine,
    power:Number.isFinite(power)?power:cardPower(card)};
}
function ownerBadgeHTML(o){
  const name=o.mine?"Toi":(o.ownerName||o.owner||"?");
  return '<span class="ownerbadge" title="Propriétaire : '+esc(name)+'">'
    +avatarHTML({avatar:o.avatar,displayName:o.ownerName||o.owner,username:o.owner,glyphonyxPlus:o.glyphonyxPlus===true,plusStyle:o.plusStyle||null},"avatar-xs",o.ownerName||o.owner)
    +'<span class="ownername">'+adminNameHTML({username:o.owner,glyphonyxPlus:o.glyphonyxPlus===true},name)+'</span></span>';
}
function teamSelSorted(list){
  const mode=teamSel?teamSel.sort:"power";
  return list.slice().sort((a,b)=>{
    if(mode==="name")
      return (a.card.name||"").localeCompare(b.card.name||"","fr")
        ||(b.power-a.power)||String(a.ownerName).localeCompare(String(b.ownerName),"fr");
    if(mode==="rarity")
      return ((b.card.rank||0)-(a.card.rank||0))||(b.power-a.power)
        ||(a.card.name||"").localeCompare(b.card.name||"","fr");
    return (b.power-a.power)||((b.card.rank||0)-(a.card.rank||0))
      ||(a.card.name||"").localeCompare(b.card.name||"","fr");
  });
}
function teamSelFiltered(){
  const q=teamNorm(teamSel.search).trim();
  const list=!q?teamSel.candidates:teamSel.candidates.filter(c=>{
    const hay=teamNorm((c.card.name||"")+" "+(c.ownerName||"")+" "+(c.owner||"")
      +(c.mine?" toi":""));
    return hay.includes(q);
  });
  return teamSelSorted(list);
}
function teamSelCardHTML(cand,order){
  const c=cand.card;
  return '<button class="pickcard teamselcard'+(order?" sel":"")+'" data-act="team-sel-toggle" '
    +'data-card-id="'+esc(c.id)+'" data-owner="'+esc(cand.owner)+'" aria-pressed="'+(!!order)+'">'
    +(order?'<span class="selorder" aria-label="Choix numéro '+order+'">'+order+'</span>':"")
    +cardImgHTML(c)
    +'<div class="nm">'+esc(c.name||c.id)+'</div>'
    +'<div class="sub">'+esc(rarityLabel(c))
    +'<span class="powerline">⚔️ Puissance '+fmt(cand.power)+'</span></div>'
    +ownerBadgeHTML(cand)
    +'</button>';
}
function drawTeamSelector(){
  const sel=teamSel;if(!sel)return;
  const body=$("teamSelBody"),count=$("teamSelCount"),actions=$("teamSelActions");
  if(!body||!count||!actions)return;
  const byKey={};
  sel.candidates.forEach(c=>{byKey[teamPickKey(c.card.id,c.owner)]=c;});
  const total=sel.selected.reduce((sum,p)=>{
    const cand=byKey[teamPickKey(p.cardId,p.owner)];
    return sum+(cand?cand.power:0);
  },0);
  count.textContent=sel.selected.length+" / 3 cartes"
    +(sel.selected.length?" · ⚔️ "+fmt(total):"");
  const busy=sel.loading||sel.saving||!!sel.error;
  actions.innerHTML=
    '<button class="btn alt" data-act="team-sel-best" '+(busy||!sel.candidates.length?"disabled":"")+'>⭐ Meilleures cartes</button>'
    +'<button class="btn ghost" data-act="team-sel-clear" '+(busy||!sel.selected.length?"disabled":"")+'>Effacer</button>'
    +'<span class="spacer"></span>'
    +'<button class="btn ghost" data-act="close-modal" '+(sel.saving?"disabled":"")+'>Annuler</button>'
    +'<button class="btn" data-act="team-sel-save" '+(busy?"disabled":"")+'>'
    +(sel.saving?"⏳ Sauvegarde…":"💾 Sauvegarder l’équipe")+'</button>';
  const search=$("teamSelSearch"),sort=$("teamSelSort");
  if(search)search.disabled=sel.loading||sel.saving||!!sel.error;
  if(sort)sort.disabled=sel.loading||sel.saving||!!sel.error;
  if(sel.loading){
    body.innerHTML='<div class="empty"><span class="big spin-slow">⏳</span>'
      +'Chargement de tes cartes'+(sel.mode==="gdg"?" et de celles de ta guilde":"")+'…</div>';
    return;
  }
  if(sel.error){
    body.innerHTML='<div class="socialerr">⚠️ '+esc(sel.error)
      +'<div class="btnrow"><button class="btn alt small" data-act="team-sel-retry">Réessayer</button></div></div>';
    return;
  }
  if(!sel.candidates.length){
    body.innerHTML='<div class="empty"><span class="big">🃏</span>'
      +(sel.mode==="gdg"
        ?"Aucune carte disponible dans ta guilde pour le moment. Ouvre des boosters, toi ou tes membres !"
        :"Tu n’as pas encore de carte. Ouvre un booster pour composer ton équipe !")
      +'</div>';
    return;
  }
  const list=teamSelFiltered();
  if(!list.length){
    body.innerHTML='<div class="empty"><span class="big">🔎</span>Aucune carte ni propriétaire '
      +'ne correspond à « '+esc(sel.search.trim())+' ».</div>';
    return;
  }
  const shown=list.slice(0,180);
  const orderByKey={};
  sel.selected.forEach((p,i)=>{orderByKey[teamPickKey(p.cardId,p.owner)]=i+1;});
  body.innerHTML='<div class="teamsel-grid">'
    +shown.map(cand=>teamSelCardHTML(cand,orderByKey[teamPickKey(cand.card.id,cand.owner)]||0)).join("")
    +'</div>'
    +(list.length>shown.length
      ?'<p class="small faint" style="text-align:center">'+fmt(list.length-shown.length)
        +' autres cartes : affine ta recherche pour les voir.</p>':"");
  observeLazy(body);
}
async function openTeamSelector(mode,preserve){
  mode=mode==="gdg"?"gdg":"pvp";
  const sel={mode,candidates:[],selected:[],
    search:preserve?preserve.search||"":"",
    sort:preserve&&["power","rarity","name"].includes(preserve.sort)?preserve.sort:"power",
    loading:true,error:"",saving:false};
  teamSel=sel;
  const isGdg=mode==="gdg";
  openModal('<div class="teamsel">'
    +'<div><h2>'+(isGdg?"🛡️ Équipe guerre de guildes":"⚔️ Équipe PvP")+'</h2>'
    +'<p class="muted teamsel-intro">'
    +(isGdg
      ?"Choisis <b>3 cartes</b> parmi les tiennes et celles des <b>membres de ta guilde</b>. "
       +"Le propriétaire est affiché sur chaque carte, les plus fortes sont en premier."
      :"Choisis tes <b>3 cartes</b> de combat. Les plus fortes sont en premier, "
       +"touche une carte pour l’ajouter ou la retirer.")
    +'</p></div>'
    +'<div class="teamsel-tools">'
    +'<input type="search" id="teamSelSearch" autocomplete="off" value="'+esc(sel.search)+'" '
    +'placeholder="🔎 Rechercher une carte ou un propriétaire…">'
    +'<select id="teamSelSort" aria-label="Trier les cartes">'
    +'<option value="power"'+(sel.sort==="power"?" selected":"")+'>⚔️ Puissance décroissante</option>'
    +'<option value="rarity"'+(sel.sort==="rarity"?" selected":"")+'>Rareté</option>'
    +'<option value="name"'+(sel.sort==="name"?" selected":"")+'>Nom</option>'
    +'</select></div>'
    +'<div class="teamsel-scroll" id="teamSelBody"></div>'
    +'<div class="teamsel-footer"><div class="teamsel-actions">'
    +'<span class="teamsel-count" id="teamSelCount">0 / 3 cartes</span>'
    +'<span id="teamSelActions" style="display:contents"></span>'
    +'</div></div></div>',true);
  const search=$("teamSelSearch"),sort=$("teamSelSort");
  if(search)search.addEventListener("input",()=>{
    if(teamSel!==sel)return;sel.search=search.value;drawTeamSelector();
  });
  if(sort)sort.addEventListener("change",()=>{
    if(teamSel!==sel)return;sel.sort=sort.value;drawTeamSelector();
  });
  drawTeamSelector();
  try{
    const d=await api("/api/team-pool?mode="+encodeURIComponent(mode));
    if(teamSel!==sel)return;
    const seen=new Set();
    sel.candidates=(Array.isArray(d.candidates)?d.candidates:[])
      .map(normalizeTeamCandidate).filter(Boolean)
      .filter(cand=>{
        const key=teamPickKey(cand.card.id,cand.owner);
        if(seen.has(key))return false;seen.add(key);return true;
      });
    const rawSelected=Array.isArray(d.selected)?d.selected
      :(isGdg?S().guildTeam:S().team.map(cardId=>({cardId,owner:me.username})));
    const picked=new Set();
    sel.selected=rawSelected
      .map(p=>p&&p.cardId?{cardId:String(p.cardId),owner:String(p.owner??"")}:null)
      .filter(p=>{
        if(!p)return false;
        const key=teamPickKey(p.cardId,p.owner);
        if(picked.has(key)||!seen.has(key))return false;
        picked.add(key);return true;
      }).slice(0,3);
    if(isGdg){
      const details={};
      sel.candidates.forEach(cand=>{
        details[teamPickKey(cand.card.id,cand.owner)]=cand;
      });
      arena.guildTeamDetails=details;
    }
    sel.loading=false;
  }catch(e){
    if(teamSel!==sel)return;
    sel.loading=false;
    sel.error=(isGdg&&(!S().guild||/guilde/i.test(e.message||"")))
      ?"Rejoins une guilde d’abord pour composer ton équipe de guerre de guildes."
      :(e.message||"Impossible de charger les cartes de l’équipe.");
  }
  drawTeamSelector();
}
function toggleTeamSelectorPick(cardId,owner){
  const sel=teamSel;if(!sel||sel.loading||sel.saving)return;
  const key=teamPickKey(cardId,owner);
  const idx=sel.selected.findIndex(p=>teamPickKey(p.cardId,p.owner)===key);
  if(idx>=0)sel.selected.splice(idx,1);
  else{
    if(sel.selected.length>=3){
      toast("Équipe pleine : 3 cartes maximum. Retire-en une d’abord.","error");
      return;
    }
    sel.selected.push({cardId:String(cardId),owner:String(owner??"")});
  }
  drawTeamSelector();
}
function bestTeamSelectorPicks(){
  const sel=teamSel;if(!sel||sel.loading||sel.saving)return;
  sel.selected=sel.candidates.slice()
    .sort((a,b)=>(b.power-a.power)||((b.card.rank||0)-(a.card.rank||0))
      ||(a.card.name||"").localeCompare(b.card.name||"","fr"))
    .slice(0,3)
    .map(cand=>({cardId:String(cand.card.id),owner:String(cand.owner)}));
  drawTeamSelector();
}
async function saveTeamSelector(){
  const sel=teamSel;if(!sel||sel.loading||sel.saving||sel.error)return;
  const picks=sel.selected.map(p=>({cardId:String(p.cardId),owner:String(p.owner??"")}));
  const snap={team:cloneLocal(S().team||[]),guildTeam:cloneLocal(S().guildTeam||[]),
    teamCards:arena.teamCards,guildTeamDetails:arena.guildTeamDetails,
    guildTeamKey:arena.guildTeamKey};
  const byKey={};
  sel.candidates.forEach(cand=>{byKey[teamPickKey(cand.card.id,cand.owner)]=cand;});
  /* Équipe appliquée et modale fermée tout de suite, sauvegarde derrière */
  if(sel.mode==="gdg"){
    S().guildTeam=picks;
    const details={};
    picks.forEach(p=>{
      const cand=byKey[teamPickKey(p.cardId,p.owner)];
      if(cand)details[teamPickKey(p.cardId,p.owner)]=cand;
    });
    arena.guildTeamDetails=Object.assign({},arena.guildTeamDetails,details);
    arena.guildTeamKey=guildTeamKeyOf(picks);
    arena.guildTeamLoadingKey="";
  }else{
    S().team=picks.map(p=>p.cardId);
    arena.teamCards=picks.map(p=>{
      const cand=byKey[teamPickKey(p.cardId,p.owner)];
      return cand?cand.card:(cardCache[p.cardId]||{id:p.cardId,name:p.cardId});
    });
  }
  const wasGdg=sel.mode==="gdg";
  closeModal();
  toast(wasGdg?"🛡️ Équipe GDG sauvegardée !":"⚔️ Équipe PvP sauvegardée !","success");
  renderInstant();
  if(currentPage==="guilds")scrollChatBottom();
  try{
    await api("/api/team",{mode:sel.mode,picks});
  }catch(e){
    S().team=snap.team;S().guildTeam=snap.guildTeam;
    arena.teamCards=snap.teamCards;arena.guildTeamDetails=snap.guildTeamDetails;
    arena.guildTeamKey=snap.guildTeamKey;
    renderInstant();
    toast(e.message,"error");
  }
}
function guildTeamKeyOf(picks){
  return (picks||[]).map(p=>teamPickKey(p.cardId,p.owner)).join("|");
}
async function ensureGuildTeamDetails(){
  if(!me||!S().guild||!S().guildTeam.length)return;
  const picks=S().guildTeam.slice();
  const key=guildTeamKeyOf(picks);
  if(arena.guildTeamKey===key||arena.guildTeamLoadingKey===key)return;
  arena.guildTeamLoadingKey=key;
  const gen=derivedGen;
  try{
    const d=await api("/api/team-pool?mode=gdg");
    const details={};
    (Array.isArray(d.candidates)?d.candidates:[])
      .map(normalizeTeamCandidate).filter(Boolean)
      .forEach(cand=>{details[teamPickKey(cand.card.id,cand.owner)]=cand;});
    arena.guildTeamDetails=details;
    const missing=picks.filter(p=>!cardCache[p.cardId]).map(p=>p.cardId);
    if(missing.length)await fetchCardsByIds(missing);
  }catch(e){
    /* Repli : cartes par id + noms des membres déjà chargés */
    const missing=picks.filter(p=>!cardCache[p.cardId]).map(p=>p.cardId);
    if(missing.length)await fetchCardsByIds(missing);
  }
  if(gen!==derivedGen){ // équipe changée pendant le chargement
    if(arena.guildTeamLoadingKey===key)arena.guildTeamLoadingKey="";
    ensureGuildTeamDetails();
    return;
  }
  arena.guildTeamKey=key;
  if(arena.guildTeamLoadingKey===key)arena.guildTeamLoadingKey="";
  if(currentPage==="guilds"){
    renderGuilds();observeLazy($("page-guilds"));scrollChatBottom();
  }
}
function guildPickDetail(pick){
  const detail=arena.guildTeamDetails[teamPickKey(pick.cardId,pick.owner)]||{};
  const member=(socialData().guildMembers||[]).find(p=>p.username===pick.owner);
  const mine=pick.owner===me.username;
  return {
    owner:pick.owner,
    ownerName:detail.ownerName||(member?summaryName(member):"")
      ||(mine?displayName():pick.owner),
    avatar:detail.avatar||(member&&member.avatar)||(mine?S().avatar:""),
    mine:!!detail.mine||mine,
    power:detail.power,
    card:detail.card||cardCache[pick.cardId]||{id:pick.cardId,name:pick.cardId}
  };
}

/* ---------------- Guildes : motifs, rôles, profil ---------------- */
const GUILD_MOTIF_FALLBACK=[
  {id:"dragon",label:"Dragon",icon:"🐉",color:"#7c4dff",color2:"#311b92"},
  {id:"flamme",label:"Flamme",icon:"🔥",color:"#ff5722",color2:"#7f1d1d"},
  {id:"vague",label:"Vague",icon:"🌊",color:"#2196f3",color2:"#0d2a5c"},
  {id:"foret",label:"Forêt",icon:"🌿",color:"#43a047",color2:"#123d1e"},
  {id:"foudre",label:"Foudre",icon:"⚡",color:"#f9a825",color2:"#6d4c00"},
  {id:"lune",label:"Lune",icon:"🌙",color:"#5c6bc0",color2:"#171a4d"},
  {id:"etoile",label:"Étoile",icon:"⭐",color:"#ffb300",color2:"#5d4037"},
  {id:"bouclier",label:"Bouclier",icon:"🛡️",color:"#78909c",color2:"#263238"},
  {id:"couronne",label:"Couronne",icon:"👑",color:"#ffca28",color2:"#6a1b9a"},
  {id:"fantome",label:"Fantôme",icon:"👻",color:"#9575cd",color2:"#24143d"},
  {id:"cristal",label:"Cristal",icon:"💎",color:"#26c6da",color2:"#123a5c"},
  {id:"patte",label:"Patte",icon:"🐾",color:"#ff8a65",color2:"#4e2600"}];
const GUILD_MODE_FALLBACK=[
  {id:"open",label:"Ouverte",icon:"🔓",desc:"Tout le monde peut rejoindre directement (2 000 pièces)"},
  {id:"request",label:"Sur demande",icon:"✉️",desc:"Le chef ou un bras droit doit accepter (2 000 pièces à l’acceptation)"},
  {id:"closed",label:"Fermée",icon:"🔒",desc:"Personne ne peut rejoindre pour le moment"}];
function guildMotifList(){const a=me&&M().guildMotifs;return (a&&a.length)?a:GUILD_MOTIF_FALLBACK;}
function guildModeList(){const a=me&&M().guildJoinModes;return (a&&a.length)?a:GUILD_MODE_FALLBACK;}
function guildMotifOf(g){
  if(g&&g.motif&&typeof g.motif==="object"&&g.motif.icon)return g.motif;
  if(g&&g.guildMotif&&g.guildMotif.icon)return g.guildMotif;
  return guildMotifList().find(m=>m.id===(g&&(g.motifId||g.motif)))||GUILD_MOTIF_FALLBACK[0];
}
function guildMotifHTML(g,sizeCls){
  const m=guildMotifOf(g);
  return '<span class="guildmotif '+(sizeCls||"")+'" title="Motif '+esc(m.label||"")+'" '
    +'style="background:linear-gradient(145deg,'+esc(m.color||"#7c4dff")+','+esc(m.color2||"#311b92")+')">'
    +esc(m.icon||"🛡️")+'</span>';
}
function myGuildInfo(){
  const d=socialData();
  return d.myGuild||d.guild||M().myGuild
    ||(M().guilds||[]).find(g=>g.mine||g.name===S().guild)||null;
}
function guildRoleChip(role){
  if(role==="leader")return '<span class="chip rolechip leader">👑 Chef</span>';
  if(role==="deputy")return '<span class="chip rolechip deputy">🛡️ Bras droit</span>';
  return '<span class="chip rolechip">Membre</span>';
}
function guildJoinBtnHTML(g){
  if(!g)return "";
  if(g.mine||g.name===S().guild)return '<span class="chip gold">Ta guilde</span>';
  if(g.viewerBanned)return '<span class="chip">🚫 Banni de cette guilde</span>';
  if(S().guild)return "";
  if(g.myRequestPending)
    return '<span class="chip">✉️ Demande en attente</span>'
      +'<button class="btn ghost small" data-act="guild-cancel-request" data-name="'+esc(g.name)+'">Annuler</button>';
  if(g.joinMode==="closed")return '<span class="chip">🔒 Fermée</span>';
  if(g.joinMode==="request")
    return '<button class="btn alt small" data-act="guild-request" data-name="'+esc(g.name)+'">✉️ Demander à rejoindre</button>';
  return '<button class="btn alt small" data-act="guild-join" data-name="'+esc(g.name)+'">Rejoindre · 🪙 2 000</button>';
}
function guildStatsHTML(g){
  return '<div class="statgrid" style="margin-top:12px">'
    +'<div class="stat"><div class="v">⚔️ '+fmt(g.weeklyWarPoints||0)+'</div><div class="l">Points de guerre (semaine)</div></div>'
    +'<div class="stat"><div class="v">'+fmt(g.warPoints||0)+'</div><div class="l">Points de guerre (total)</div></div>'
    +'<div class="stat"><div class="v">🏆 '+fmt(g.victories||0)+'</div><div class="l">Victoires totales</div></div>'
    +'<div class="stat"><div class="v">🏅 '+fmt(g.honors||0)+'</div><div class="l">Honneurs de fin de semaine</div></div>'
    +'<div class="stat"><div class="v">'+fmt(g.members||0)+'</div><div class="l">Membres</div></div>'
    +'<div class="stat"><div class="v">'+fmt(g.level||1)+'</div><div class="l">Niveau de guilde</div></div>'
    +'</div>';
}
function guildMemberRowHTML(p,g){
  const mine=myGuildInfo();
  const inMyGuild=!!(g&&(g.mine||g.name===S().guild));
  const iAmLeader=!!(mine&&mine.isLeader&&inMyGuild);
  const myRole=mine&&inMyGuild?(mine.myRole||(mine.isLeader?"leader":mine.isDeputy?"deputy":"member")):null;
  const targetRole=p.role||"member";
  const canKick=p.username!==me.username&&targetRole!=="leader"&&
    (myRole==="leader"||(myRole==="deputy"&&targetRole==="member"));
  let actions="";
  if(p.username!==me.username)
    actions+='<button class="btn alt small" data-act="player-profile" data-username="'+esc(p.username)+'">Profil</button>';
  if(iAmLeader&&p.role!=="leader"){
    actions+=p.role==="deputy"
      ?'<button class="btn ghost small" data-act="guild-remove-deputy" data-username="'+esc(p.username)+'">Retirer bras droit</button>'
      :'<button class="btn small" data-act="guild-appoint-deputy" data-username="'+esc(p.username)+'">🛡️ Nommer bras droit</button>';
  }
  if(canKick){
    actions+='<button class="btn ghost small" data-act="guild-kick-member" data-username="'+esc(p.username)+'" data-display="'+esc(p.displayName||p.username)+'">🚪 Expulser</button>'
      +'<button class="btn danger small" data-act="guild-ban-member" data-username="'+esc(p.username)+'" data-display="'+esc(p.displayName||p.username)+'">🚫 Bannir</button>';
  }
  return playerRowHTML(p,actions,'<div style="margin-top:4px">'+guildRoleChip(p.role||"member")+'</div>');
}
function guildBannedHTML(g){
  if(!g||!g.canManage)return "";
  const banned=Array.isArray(g.banned)?g.banned:[];
  let h='<h3>🚫 Bannis de la guilde ('+fmt(banned.length)+')</h3>';
  if(!banned.length)return h+'<p class="muted small">Personne n’est banni de cette guilde.</p>';
  return h+banned.map(x=>'<div class="guildrow"><div class="grow"><b>'+adminNameHTML(x,x.displayName||x.username)+'</b>'
    +(x.displayName&&x.displayName!==x.username?' <span class="faint small">@'+esc(x.username)+'</span>':"")
    +'<div class="small muted">Banni'+(x.by?" par "+esc(x.by):"")
    +(x.at?" · "+esc(new Date(x.at).toLocaleDateString("fr-FR")):"")
    +' · ne peut plus rejoindre ni demander à rejoindre</div></div>'
    +'<button class="btn alt small" data-act="guild-unban-member" data-username="'+esc(x.username)+'" data-display="'+esc(x.displayName||x.username)+'">✅ Débannir</button></div>').join("");
}
function guildRequestsHTML(requests){
  if(!requests||!requests.length)return "";
  return '<h3>✉️ Demandes pour rejoindre la guilde ('+fmt(requests.length)+')</h3>'
    +requests.map(r=>{
      const from=r.from||{username:r.from_user};
      return '<div class="offerrow">'+avatarHTML(from,"avatar-md")
        +'<div class="grow">'+playerNameBtn(from)
        +'<div class="small muted">veut rejoindre ta guilde · 2 000 pièces à l’acceptation</div></div>'
        +'<button class="btn green small" data-act="guild-accept-request" data-id="'+esc(r.id)+'">Accepter</button>'
        +'<button class="btn danger small" data-act="guild-refuse-request" data-id="'+esc(r.id)+'">Refuser</button>'
        +'</div>';
    }).join("");
}
function guildSettingsHTML(g){
  if(!g||!g.canManage)return "";
  let h='<h3>🎨 Motif de la guilde</h3>'
    +'<p class="small muted" style="margin:0">Le chef et les bras droits peuvent changer le motif.</p>'
    +'<div class="motifgrid">'
    +guildMotifList().map(m=>'<button class="motifpick'+(guildMotifOf(g).id===m.id?" on":"")+'" '
        +'data-act="guild-set-motif" data-motif="'+esc(m.id)+'" aria-label="Motif '+esc(m.label)+'">'
        +guildMotifHTML({motif:m},"sm")+'<span>'+esc(m.label)+'</span></button>').join("")
    +'</div>';
  if(g.isLeader){
    h+='<h3>🚪 Qui peut rejoindre la guilde ?</h3>'
      +'<div class="modegrid">'
      +guildModeList().map(m=>'<button class="modepick'+(g.joinMode===m.id?" on":"")+'" '
          +'data-act="guild-set-mode" data-mode="'+esc(m.id)+'">'
          +'<div class="mt">'+esc(m.icon||"")+" "+esc(m.label)+'</div>'
          +'<div class="md">'+esc(m.desc||"")+'</div></button>').join("")
      +'</div>'
      +'<p class="small muted">Nommer des bras droits : boutons à côté des membres ci-dessous. '
      +'Ils peuvent accepter les demandes, changer le motif et choisir les Pokémon de la guilde (équipe GDG).</p>';
  }
  return h;
}
async function openGuildProfile(name){
  if(!name)return;
  arena.guildProfileName=name;
  openModal('<h2>🏰 Guilde</h2><p class="muted">⏳ Chargement de <b>'+esc(name)+'</b>…</p>');
  try{
    const d=await api("/api/guild?name="+encodeURIComponent(name));
    arena.guildProfile=d.guild||d;
    if(Array.isArray(d.guildMotifs)&&d.guildMotifs.length)M().guildMotifs=d.guildMotifs;
    if(Array.isArray(d.guildJoinModes)&&d.guildJoinModes.length)M().guildJoinModes=d.guildJoinModes;
    renderGuildProfile(arena.guildProfile);
  }catch(e){
    openModal('<h2>🏰 Guilde</h2><div class="socialerr">Impossible de charger cette guilde : '
      +esc(e.message)+'</div><div class="btnrow"><button class="btn ghost" data-act="close-modal">Fermer</button></div>');
  }
}
function renderGuildProfile(g){
  if(!g)return;
  const m=guildMotifOf(g);
  const members=g.membersList||[];
  let h='<div class="guildbanner" style="background:linear-gradient(145deg,'+esc(m.color||"#7c4dff")+'33,'+esc(m.color2||"#311b92")+'66)">'
    +guildMotifHTML(g)
    +'<div class="grow"><div style="font-size:1.45rem;font-weight:900;overflow-wrap:anywhere">'+esc(g.name)+'</div>'
    +'<div class="small muted">Motif '+esc(m.icon||"")+" "+esc(m.label||"")
    +(g.rank?' · #'+fmt(g.rank)+' au classement de guerre':"")
    +' · '+esc(g.joinModeIcon||"")+" "+esc(g.joinModeLabel||"")+'</div>'
    +'<div class="small muted">Chef : '+adminNameHTML({username:g.leader,gameAdmin:g.leaderGameAdmin===true,glyphonyxPlus:g.leaderGlyphonyxPlus===true},g.leaderName||g.leader||"?")
    +plusBadgeHTML({username:g.leader,gameAdmin:g.leaderGameAdmin===true,glyphonyxPlus:g.leaderGlyphonyxPlus===true})
    +' · '+fmt(g.members||0)+' membre'+((g.members||0)>1?"s":"")
    +(g.membersOnline?' · '+fmt(g.membersOnline)+' en ligne':"")+'</div></div>'
    +'<div class="btnrow" style="margin:0">'+guildJoinBtnHTML(g)+'</div></div>'
    +guildStatsHTML(g)
    +'<p class="small faint">Chaque dimanche soir, la guilde première en points de guerre de la semaine '
    +'gagne 1 honneur 🏅. Guerres automatiques toutes les 6 h (00 h, 06 h, 12 h, 18 h) : '
    +'victoire +3 points de guerre, égalité +1, défaite -3.</p>';
  if(g.canManage)h+=guildRequestsHTML(g.requests||[]);
  if(g.canManage)h+=guildSettingsHTML(g);
  h+='<h3>Membres ('+fmt(members.length)+')</h3>'
    +(members.length?members.map(p=>guildMemberRowHTML(p,g)).join("")
      :'<p class="muted">Aucun membre affiché.</p>');
  h+=guildBannedHTML(g);
  openModal(h,true);
}

function guildWarHistoryHTML(mine){
  const hist=(mine&&Array.isArray(mine.warHistory))?mine.warHistory:[];
  let h='<h3>⚔️ Historique des guerres</h3>';
  if(!hist.length)
    return h+'<p class="muted small">Aucune guerre pour le moment. Les guerres automatiques ont lieu toutes les 6 h (00 h, 06 h, 12 h, 18 h) avec ton équipe GDG.</p>';
  const label={win:"🏆 Victoire",loss:"😖 Défaite",draw:"🤝 Égalité",skipped:"⏭️ Guerre manquée"};
  h+=hist.slice(0,10).map(w=>{
    const when=w.at?new Date(w.at).toLocaleString("fr-FR",{timeZone:"Europe/Paris",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):esc(w.slot||"");
    const opp=w.opponent?esc(w.opponent)+(w.bot?" 🤖":""):"—";
    return '<div class="guildrow"><div class="grow"><b>'+esc(label[w.result]||w.result||"")+'</b>'
      +' <span class="muted small">contre '+opp+'</span>'
      +'<div class="small muted">'+esc(when)
      +((w.myTeam&&w.myTeam.length)?" · "+esc(w.myTeam.join(", ")):"")
      +(w.reason?" · "+esc(w.reason):"")+'</div></div>'
      +'<span class="chip gold">'+((w.points||0)>0?"+":"")+fmt(w.points||0)+' pt'+(Math.abs(w.points||0)>1?"s":"")+' de guerre</span></div>';
  }).join("");
  return h;
}
function guildTeamPanelHTML(){
  const s=S();
  const mine=myGuildInfo();
  const canManage=!!(mine&&mine.canManage);
  const war=M().guildWar||{};
  let h='<div class="panel"><h2>🛡️ Guerre de guildes (GDG)</h2>'
    +'<p class="muted" style="margin-top:0">Équipe de <b>3 cartes</b> de la guilde, choisie par le '
    +'<b>chef et les bras droits</b> parmi les cartes des membres. <b>Guerres automatiques toutes les 6 h</b> '
    +'(<b>00 h, 06 h, 12 h, 18 h</b>, heure de Paris) contre une guilde de points de guerre proches, ou un bot de guilde si vous êtes seuls. '
    +'Victoire : <b>+3 points de guerre</b> et +1 victoire, défaite : <b>-3 points</b> (négatif possible), égalité : <b>+1 point</b>.</p>'
    +(war.nextAt?'<p>⏳ Prochaine guerre dans <span class="countdown" data-until="'+fmt(war.nextAt)+'">'+fmtCountdown(war.nextAt)+'</span>'
      +' <span class="muted small">('+esc(new Date(war.nextAt).toLocaleString("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit"}))+' à Paris)</span></p>':"");
  if(!s.guild){
    h+='<div class="empty"><span class="big">🏰</span>'
      +'Rejoins une guilde d’abord pour composer ton équipe GDG.</div></div>';
    return h;
  }
  const picks=s.guildTeam||[];
  if(picks.length<3)
    h+='<div class="banner blue">⚠️ Pas d’équipe GDG complète ('+fmt(picks.length)+' / 3 cartes) : '
      +'<b>ta guilde ne fera pas de guerre</b> au prochain créneau'
      +(canManage?' — compose l’équipe de 3 cartes, les plus fortes de ta guilde sont affichées en premier.'
        :' — le chef ou un bras droit doit composer l’équipe de 3 cartes.')+'</div>';
  h+='<div class="btnrow" style="margin:0 0 13px">'
    +(canManage
      ?'<button class="btn" style="flex:1" data-act="team-open" data-mode="gdg">🛡️ Choisir les Pokémon de la guilde</button>'
      :'<span class="chip">🛡️ Équipe choisie par le chef / les bras droits</span>')
    +'<span class="chip gold">'+fmt(picks.length)+' / 3</span></div>'
    +'<div class="teamslots">';
  for(let i=0;i<3;i++){
    const pick=picks[i];
    if(pick){
      const detail=guildPickDetail(pick);
      h+='<div class="teamslot filled">'
        +pokeHTML(detail.card,{act:"team-open",mode:"gdg",showPower:true,
            power:detail.power,hideTeamBadge:true})
        +ownerBadgeHTML(detail)
        +'</div>';
    }else{
      h+='<div class="teamslot"><div style="padding:26px 6px">'
        +'<span style="font-size:2.2rem">➕</span>'
        +'<p class="muted small">Emplacement libre</p>'
        +(canManage?'<button class="btn alt small" data-act="team-open" data-mode="gdg">Choisir une carte</button>':"")
        +'</div></div>';
    }
  }
  h+='</div><p class="small faint">Le propriétaire de chaque carte est affiché sous la carte.'
    +(canManage?' Touche un emplacement pour modifier l’équipe.':"")+'</p>'
    +guildWarHistoryHTML(mine)+'</div>';
  return h;
}
function battleCardHTML(v){
  const c=(v&&typeof v==="object")?v:(cardCache[v]||{id:v,name:String(v||"Carte")});
  if(c.id)cardCache[c.id]=Object.assign({},cardCache[c.id]||{},c);
  return pokeHTML(c);
}
function rewardHTML(reward){
  if(reward===null||reward===undefined||reward==="")return "";
  if(typeof reward==="number")return reward>0?'Récompense : <b class="yellow">🪙 '+fmt(reward)+'</b>':"";
  if(typeof reward==="string")return 'Récompense : <b class="yellow">'+esc(reward)+'</b>';
  const parts=[];
  if(reward.coins)parts.push("🪙 "+fmt(reward.coins)+" pièces");
  if(reward.packs)parts.push("🎒 ×"+fmt(reward.packs)+" booster(s)");
  if(reward.points)parts.push(fmt(reward.points)+" points");
  if(reward.season)parts.push(fmt(reward.season)+" points de saison");
  if(reward.message)parts.push(esc(reward.message));
  return parts.length?'Récompense : <b class="yellow">'+parts.join(" · ")+'</b>':"";
}
function battleHTML(){
  const b=arena.battle;if(!b)return "";
  const opp=b.opponent||{};
  const win=!!b.win;
  const log=Array.isArray(b.log)?b.log:[];
  let h='<div class="panel" id="battleResult" style="border-color:'+(win?"rgba(61,220,132,.7)":"rgba(255,90,110,.7)")+'">'
    +'<h2 style="text-align:center;margin-right:0">'+(win?"🏆 Victoire !":"💥 Défaite")+'</h2>'
    +'<div class="vshead">'
    +'<div class="side">'+myAvatarHTML("avatar-md")
    +'<div><b>'+myNameHTML()+'</b></div><div class="small muted">Ton équipe</div></div>'
    +'<div class="vs">VS</div>'
    +'<div class="side">'+avatarHTML(opp,"avatar-md")
    +'<div>'+(opp.username?playerNameBtn(opp):"<b>"+adminNameHTML(opp)+"</b>")+'</div>'
    +'<div class="small muted">'+(b.mode==="bot"?"Bot d’entraînement"
        :opp.botSubstitute?"Hors ligne : un bot a joué à sa place, avec son équipe"
        :"Joueur en ligne")+'</div></div></div>';
  const rw=rewardHTML(b.reward);
  if(rw)h+='<p style="text-align:center;font-size:1.05rem">'+rw+'</p>';
  if(Array.isArray(b.myTeam)&&b.myTeam.length)
    h+='<h3>Ton équipe</h3><div class="cardgrid">'+b.myTeam.map(battleCardHTML).join("")+'</div>';
  if(Array.isArray(b.oppTeam)&&b.oppTeam.length)
    h+='<h3>Équipe adverse</h3><div class="cardgrid">'+b.oppTeam.map(battleCardHTML).join("")+'</div>';
  if(log.length)
    h+='<h3>Journal du combat</h3><div class="battlelog">'
      +log.map(l=>'<div>'+esc(typeof l==="string"?l:(l.text||l.message||JSON.stringify(l)))+'</div>').join("")
      +'</div>';
  h+='<div class="btnrow" style="justify-content:center">'
    +'<button class="btn alt" data-act="battle-close">Fermer le résultat</button></div></div>';
  return h;
}
async function pvpFight(mode,opponent,summary){
  if(mode==="online"&&summary&&summary.online===false){
    const ok=await confirmModal("Joueur hors ligne",
      "<b>"+adminNameHTML(summary)+"</b> est hors ligne. Un <b>bot jouera à sa place</b>, "
      +"mais avec <b>son équipe</b> de cartes. Tu veux quand même combattre ?",
      "Combattre quand même");
    if(!ok)return;
  }
  arena.tab="pvp";
  const d=await act("/api/pvp",mode==="online"?{mode,opponent}:{mode});
  if(!d)return;
  if(d.battle){
    arena.battle=d.battle;
    const ids=[];
    [...(d.battle.myTeam||[]),...(d.battle.oppTeam||[])].forEach(c=>{
      if(typeof c==="string")ids.push(c);else if(c&&c.id)cardCache[c.id]=c;});
    if(ids.length)await fetchCardsByIds(ids);
  }else{
    toast("Combat terminé, mais le serveur n’a pas renvoyé le détail.","error");
  }
  if(currentPage!=="arena")goPage("arena");
  renderArena();observeLazy($("page-arena"));
  const el=$("battleResult");
  if(el)el.scrollIntoView({behavior:"smooth",block:"start"});
}
function pvpTabHTML(){
  let h=battleHTML()+teamPanelHTML();
  h+='<div class="panel"><h2>🤖 Combat contre un bot</h2>'
    +'<p class="muted">Entraîne ton équipe de 3 cartes contre un bot, quand tu veux.</p>'
    +'<button class="btn redbtn" data-act="pvp-bot">'+IC.swords+' Combattre un bot</button></div>';
  const players=allPlayers();
  h+='<div class="panel"><h2>🌐 Combat en ligne</h2>'+socialErrorHTML()
    +'<p class="muted">Choisis un joueur et défie-le. S’il est <b>hors ligne</b>, '
    +'un bot jouera à sa place avec son équipe.</p>';
  if(!players.length){
    h+='<div class="empty"><span class="big">👥</span>'
      +(social.loading?"Chargement des joueurs…":"Aucun autre joueur pour le moment.")+'</div>';
  }else{
    h+=players.map(p=>playerRowHTML(p,
      '<button class="btn alt small" data-act="player-profile" data-username="'+esc(p.username)+'">Profil</button>'
      +'<button class="btn small" data-act="pvp-online" data-username="'+esc(p.username)+'">Défier</button>'
    )).join("");
  }
  h+='</div>';
  return h;
}
function pickCardHTML(card,count,actName,selected){
  return '<button class="pickcard'+(selected?" sel":"")+'" data-act="'+actName+'" data-id="'+esc(card.id)+'">'
    +(count>1?'<span class="countbadge">×'+fmt(count)+'</span>':"")
    +cardImgHTML(card)
    +'<div class="nm">'+esc(card.name||card.id)+'</div>'
    +'<div class="sub">'+esc(rarityLabel(card))+(card.setName?" · "+esc(card.setName):"")+'</div>'
    +'</button>';
}
async function ensureMyCards(){
  if(!me)return;
  await ensureCollection();
  if(currentPage==="arena"&&arena.tab==="trades"){renderArena();observeLazy($("page-arena"));}
}
async function selectTradePlayer(username,preset){
  arena.tab="trades";arena.to=username;arena.give=null;arena.want=null;
  arena.tradeSearchMine="";arena.tradeSearchTheirs="";
  ensureMyCards();
  if(preset&&Array.isArray(preset.collection)){
    arena.tradePlayer=preset;arena.tradeError="";arena.tradeLoading=false;
    preset.collection.forEach(c=>{if(c.id)cardCache[c.id]=c;});
    return;
  }
  arena.tradePlayer=null;arena.tradeError="";arena.tradeLoading=true;
  if(currentPage==="arena"){renderArena();observeLazy($("page-arena"));}
  try{
    const d=await api("/api/player?username="+encodeURIComponent(username));
    arena.tradePlayer=d.player||d;
    (arena.tradePlayer.collection||[]).forEach(c=>{if(c.id)cardCache[c.id]=c;});
  }catch(e){arena.tradeError=e.message||"Joueur introuvable";}
  arena.tradeLoading=false;
  if(currentPage==="arena"&&arena.tab==="trades"){renderArena();observeLazy($("page-arena"));}
}
function tradesTabHTML(){
  const offers=arena.offers||[];
  const received=offers.filter(o=>offerToUser(o)===me.username&&(!o.status||o.status==="pending"));
  const sent=offers.filter(o=>offerFromUser(o)===me.username);
  let h='<div class="panel"><h2>🤝 Échanges entre joueurs</h2>';
  if(arena.offers===null)h+='<p class="muted">⏳ Chargement des offres…</p>';
  if(received.length){
    h+='<h3>📥 Demandes reçues</h3>'+received.map(o=>{
      const from=offerFromSummary(o);
      return '<div class="offerrow">'+avatarHTML(from,"avatar-md")
      +'<div class="grow"><b>'+(o.kind==="duel"?"⚔️ Duel":"🔁 Échange")+'</b> de '+playerNameBtn(from)+'<br>'
      +'<span class="small muted">Il te propose</span> '+offerCardHTML(offerGive(o))
      +' <span class="small muted">contre ton</span> '+offerCardHTML(offerWant(o))
      +(o.payload&&o.payload.result?'<div class="small">'+esc(o.payload.result)+'</div>':"")
      +'</div>'
      +'<button class="btn green small" data-act="offer-respond" data-id="'+esc(o.id)+'" data-accept="1">Accepter</button>'
      +'<button class="btn danger small" data-act="offer-respond" data-id="'+esc(o.id)+'" data-accept="0">Refuser</button>'
      +'</div>';}).join("");
  }
  if(sent.length){
    h+='<h3>📤 Mes propositions envoyées</h3>'+sent.slice(0,12).map(o=>{
      const to=offerToSummary(o);
      return '<div class="offerrow">'+avatarHTML(to,"avatar-md")
      +'<div class="grow"><b>'+(o.kind==="duel"?"⚔️ Duel":"🔁 Échange")+'</b> → '+playerNameBtn(to)+' '
      +'<span class="chip" style="padding:2px 9px">'+esc(o.status||"en attente")+'</span><br>'
      +'<span class="small muted">Tu proposes</span> '+offerCardHTML(offerGive(o))
      +' <span class="small muted">contre</span> '+offerCardHTML(offerWant(o))
      +(o.payload&&o.payload.result?'<div class="small">'+esc(o.payload.result)+'</div>':"")
      +'</div></div>';}).join("");
  }
  if(!received.length&&!sent.length&&arena.offers!==null)
    h+='<p class="muted">Aucune demande d’échange pour le moment.</p>';
  h+='</div>';
  /* Nouvelle proposition */
  h+='<div class="panel"><h2>✉️ Proposer un échange</h2>'+socialErrorHTML();
  if(!arena.to){
    const players=allPlayers();
    h+='<p class="muted">1. Choisis le joueur avec qui échanger :</p>'
      +'<div class="searchbar"><input type="search" class="grid-filter" data-target="tradePlayers" '
      +'placeholder="Chercher un joueur…"></div><div id="tradePlayers" style="margin-top:8px">';
    h+=players.length?players.map(p=>playerRowHTML(p,
        '<button class="btn alt small" data-act="player-profile" data-username="'+esc(p.username)+'">Profil</button>'
        +'<button class="btn small" data-act="trade-select" data-username="'+esc(p.username)+'">Choisir</button>'))
        .join("")
      :'<div class="empty"><span class="big">👥</span>'
        +(social.loading?"Chargement des joueurs…":"Aucun autre joueur pour le moment.")+'</div>';
    h+='</div>';
  }else{
    const tp=arena.tradePlayer;
    const summary=tp||allPlayers().find(p=>p.username===arena.to)||{username:arena.to};
    h+=playerRowHTML(summary,
      '<button class="btn ghost small" data-act="trade-clear">Changer de joueur</button>');
    if(arena.tradeLoading)h+='<p class="muted">⏳ Chargement de ses cartes…</p>';
    else if(arena.tradeError)
      h+='<div class="socialerr">Impossible de charger les cartes de ce joueur : '+esc(arena.tradeError)+'</div>';
    else if(tp){
      const qMine=(arena.tradeSearchMine||"").toLowerCase();
      const qTheirs=(arena.tradeSearchTheirs||"").toLowerCase();
      const mine=(coll.cards||[]).filter(c=>!qMine||(c.name||"").toLowerCase().includes(qMine));
      const theirs=(tp.collection||[]).filter(c=>!qTheirs||(c.name||"").toLowerCase().includes(qTheirs));
      h+='<h3>2. La carte que tu proposes (tes cartes)</h3>'
        +'<div class="searchbar"><input type="search" class="trade-search" data-which="mine" '
        +'placeholder="Chercher dans tes cartes…" value="'+esc(arena.tradeSearchMine||"")+'"></div>';
      if(!coll.cards)h+='<p class="muted">⏳ Chargement de tes cartes…</p>';
      else if(!mine.length)h+='<p class="muted">Aucune carte trouvée.</p>';
      else h+='<div class="cardgrid" style="margin-top:10px">'
        +mine.slice(0,120).map(c=>pickCardHTML(c,S().collection[c.id]||0,"trade-pick-give",
            arena.give&&arena.give.id===c.id)).join("")+'</div>'
        +(mine.length>120?'<p class="small faint">'+fmt(mine.length-120)+' autres cartes : affine ta recherche.</p>':"");
      h+='<h3>3. La carte que tu veux (ses cartes)</h3>'
        +'<div class="searchbar"><input type="search" class="trade-search" data-which="theirs" '
        +'placeholder="Chercher dans ses cartes…" value="'+esc(arena.tradeSearchTheirs||"")+'"></div>';
      if(!theirs.length)h+='<p class="muted">Aucune carte trouvée chez ce joueur.</p>';
      else h+='<div class="cardgrid" style="margin-top:10px">'
        +theirs.slice(0,120).map(c=>pickCardHTML(c,c.count||0,"trade-pick-want",
            arena.want&&arena.want.id===c.id)).join("")+'</div>'
        +(theirs.length>120?'<p class="small faint">'+fmt(theirs.length-120)+' autres cartes : affine ta recherche.</p>':"");
      h+='<div class="banner blue" style="margin-top:16px">'
        +(arena.give?'Tu proposes '+offerCardHTML(arena.give):"Choisis la carte que tu proposes")
        +' <b>contre</b> '
        +(arena.want?offerCardHTML(arena.want):"la carte que tu veux")
        +'</div>'
        +'<div class="btnrow"><button class="btn" data-act="trade-send" '
        +((arena.give&&arena.want)?"":"disabled")+'>'+IC.swap+' Proposer l’échange</button></div>';
    }
  }
  h+='</div>';
  return h;
}

/* Émotes Pokémon du chat : le code texte (:pikachu:) voyage dans le
   message existant, rendu en image dans les bulles. Clic dans la
   grille = insertion du code dans le texte, pas d'envoi direct. */
const CHAT_EMOTES=[
{code:"pikachu",file:"pikachu-content",label:"Pikachu content"},{code:"dracaufeu",file:"dracaufeu-flamme",label:"Dracaufeu flamme"},{code:"evoli",file:"evoli-coeur",label:"Évoli cœur"},{code:"ronflex",file:"ronflex-dodo",label:"Ronflex dodo"},{code:"ectoplasma",file:"ectoplasma-rire",label:"Ectoplasma rire"},{code:"mew",file:"mew",label:"Mew"},{code:"pokeball",file:"pokeball",label:"Poké Ball"},{code:"carte",file:"carte-brillante",label:"Carte brillante"},{code:"bulbizarre",file:"bulbizarre",label:"Bulbizarre"},{code:"carapuce",file:"carapuce-pouce",label:"Carapuce pouce"},{code:"rondoudou",file:"rondoudou-chante",label:"Rondoudou chante"},{code:"psykokwak",file:"psykokwak-confus",label:"Psykokwak confus"}];
const CHAT_EMOTE_MAP=Object.fromEntries(CHAT_EMOTES.map(e=>[e.code,e]));
function chatEmoteSrc(e){return "https://glyphonyx.vercel.app/emote-"+e.file+"-v2.webp";}
function chatTextHTML(text){
  const raw=String(text??"");
  const codes=[...raw.matchAll(/:([a-z]+):/g)].filter(m=>CHAT_EMOTE_MAP[m[1]]);
  const big=codes.length>0&&raw.replace(/:([a-z]+):/g,(m,c)=>CHAT_EMOTE_MAP[c]?"":m).trim()==="";
  let count=0;
  return esc(raw).replace(/:([a-z]+):/g,(m,c)=>{
    const e=CHAT_EMOTE_MAP[c];
    if(!e||count>=3)return m;
    count++;
    return '<img class="chatemote'+(big?" big":"")+'" src="'+chatEmoteSrc(e)+'" alt=":'+c+':" title="'+esc(e.label)+'" loading="lazy">';
  });
}
function emoteBarHTML(inputId){
  return '<div class="emotebar"><button type="button" class="emotebtn" data-act="emote-toggle" data-target="'+inputId+'" aria-label="Émotes Pokémon" aria-expanded="false"><img src="'+chatEmoteSrc(CHAT_EMOTES[0])+'" alt=""></button>'
    +'<div class="emotegrid hidden" id="emoteGrid-'+inputId+'">'
    +CHAT_EMOTES.map(e=>'<button type="button" class="emoteopt" data-act="emote-insert" data-target="'+inputId+'" data-code="'+e.code+'" title="'+esc(e.label)+' (:'+e.code+':)"><img src="'+chatEmoteSrc(e)+'" alt="'+esc(e.label)+'" loading="lazy"></button>').join("")
    +'</div></div>';
}
function closeEmoteGrid(inputId){
  const grid=$("emoteGrid-"+inputId);
  if(grid)grid.classList.add("hidden");
  document.querySelectorAll('.emotebtn[data-target="'+inputId+'"]').forEach(b=>b.setAttribute("aria-expanded","false"));
}
function insertEmoteCode(inputId,code){
  const inp=$(inputId);if(!inp)return;
  const insert=":"+code+": ";
  const start=inp.selectionStart??inp.value.length,end=inp.selectionEnd??inp.value.length;
  inp.value=(inp.value.slice(0,start)+insert+inp.value.slice(end)).slice(0,inp.maxLength>0?inp.maxLength:undefined);
  const pos=Math.min(start+insert.length,inp.value.length);
  /* Grille fermée dès l'insertion (demande Sonayoh) : elle ne
     recouvre plus les derniers messages pendant la composition. */
  closeEmoteGrid(inputId);
  inp.focus();try{inp.setSelectionRange(pos,pos);}catch(e){}
}

function scrollChatBottom(){
  const box=$("guildChatBox");
  if(box)box.scrollTop=box.scrollHeight;
}
function guildChatMsgHTML(msg){
  const payload=msg.payload||{};
  const fromUser=msg.from_user||payload.username||"";
  const isMe=fromUser===me.username;
  const name=isMe?displayName():(msg.displayName||payload.displayName||fromUser||"?");
  const summary={username:fromUser,displayName:name,
    avatar:isMe?S().avatar:(msg.avatar||payload.avatar),
    title:isMe?myTitle():(msg.title||payload.title||null),gameAdmin:msg.gameAdmin===true,
    glyphonyxPlus:isMe?plusAccess():(msg.glyphonyxPlus===true),
    plusStyle:isMe?myPlusStyle():(msg.plusStyle||payload.plusStyle||null)};
  const when=parseTime(msg.created_at)
    ?new Date(parseTime(msg.created_at)).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})
    :"";
  const pst=plusStyleOf(summary);
  return '<div class="chatmsg'+(isMe?" me":"")+(isPlusPlayer(summary)?" plus":"")+'"'+(msg.pending?' style="opacity:.65"':"")+'>'
    +avatarHTML(summary,"avatar-xs")
    +'<div class="bubble"'+(pst?' style="--plus-chat:'+pst.chatColor+'"':"")+'><div class="who">'
    +(isMe?adminNameHTML(summary,name)+titleBadgeHTML(myTitle())+myPlusBadgeHTML():playerNameBtn(summary))
    +(msg.pending?' <span class="when">envoi…</span>':when?' <span class="when">'+esc(when)+'</span>':"")
    +'</div>'+chatTextHTML(payload.text||msg.text||msg.message||"")+'</div></div>';
}
function guildChatMessagesHTML(msgs){
  if(!msgs.length)
    return '<p class="muted" style="text-align:center;margin:8px 0">'
      +(social.loading?"Chargement du chat…":"Aucun message pour le moment. Écris le premier !")+'</p>';
  return msgs.map(guildChatMsgHTML).join("");
}
function guildChatSig(msgs){return (msgs||[]).map(chatVisualSig).join("|");}
/* Mise à jour en place du chat de guilde : seuls les messages sont
   re-rendus (style/avatar des anciens compris), sans détruire le champ
   de saisie ni perdre la position de lecture. */
function updateGuildChatLive(){
  const box=$("guildChatBox");if(!box)return;
  const msgs=socialData().guildChat||[];
  const sig=guildChatSig(msgs);
  if(sig===social.guildChatRenderedSig)return;
  const nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<=120;
  const oldTop=box.scrollTop,oldHeight=box.scrollHeight;
  social.guildChatRenderedSig=sig;
  box.innerHTML=guildChatMessagesHTML(msgs);
  if(nearBottom)scrollChatBottom();
  else box.scrollTop=Math.max(0,oldTop+(box.scrollHeight-oldHeight));
}
function guildChatHTML(){
  const msgs=socialData().guildChat||[];
  social.guildChatRenderedSig=guildChatSig(msgs);
  const mine=myGuildInfo();
  let h='<h3 class="sectiontitle">'+IC.chat+' Chat de guilde'
    +(mine?' '+esc(guildMotifOf(mine).icon||"")+" "+esc(mine.name):"")+'<span class="spacer"></span>'
    +'<button class="btn ghost small" data-act="guild-chat-refresh">Rafraîchir</button></h3>'
    +socialErrorHTML()
    +'<div class="chatbox" id="guildChatBox">'
    +guildChatMessagesHTML(msgs)
    +'</div>'
    +'<div class="chatbar">'+emoteBarHTML("guildChatInput")+'<input type="text" id="guildChatInput" maxlength="500" '
    +'placeholder="Écris un message à ta guilde…" autocomplete="off">'
    +'<button class="btn" data-act="guild-chat-send">Envoyer</button></div>';
  return h;
}
function guildsTabHTML(){
  const s=S(),m=M(),d=socialData();
  const mine=myGuildInfo();
  let h=guildTeamPanelHTML()+'<div class="panel"><h2>🏰 Ma guilde</h2>';
  if(s.guild&&mine){
    const motif=guildMotifOf(mine);
    h+='<div class="guildbanner" style="background:linear-gradient(145deg,'+esc(motif.color||"#7c4dff")+'33,'+esc(motif.color2||"#311b92")+'66)">'
      +guildMotifHTML(mine)
      +'<div class="grow"><div style="font-size:1.3rem;font-weight:900;overflow-wrap:anywhere">'+esc(mine.name)+'</div>'
      +'<div class="small muted">Motif '+esc(motif.icon||"")+" "+esc(motif.label||"")
      +(mine.rank?' · #'+fmt(mine.rank)+' en guerre':"")
      +' · '+esc(mine.joinModeIcon||"")+" "+esc(mine.joinModeLabel||"")+'</div>'
      +'<div style="margin-top:5px">'+guildRoleChip(mine.myRole||"member")+'</div></div>'
      +'<div class="btnrow" style="margin:0">'
      +'<button class="btn alt small" data-act="guild-open" data-name="'+esc(mine.name)+'">Profil de la guilde</button>'
      +'<button class="btn danger small" data-act="guild-leave">Quitter</button></div></div>'
      +guildStatsHTML(mine);
    if(mine.canManage)h+=guildRequestsHTML(d.guildRequestsIn&&d.guildRequestsIn.length?d.guildRequestsIn:(mine.requests||[]));
    if(mine.canManage)h+=guildSettingsHTML(mine);
    const members=(mine.membersList&&mine.membersList.length)?mine.membersList:(d.guildMembers||[]);
    h+='<h3>Membres de la guilde</h3>'+socialErrorHTML();
    h+=members.length?members.map(p=>guildMemberRowHTML(p,mine)).join("")
      :'<p class="muted">'+(social.loading?"Chargement des membres…":"Liste des membres indisponible pour le moment.")+'</p>';
    h+=guildBannedHTML(mine);
    h+=guildChatHTML();
    h+='<h3>Autres guildes</h3>';
  }else if(s.guild){
    h+='<div class="banner">Tu fais partie de la guilde <b>'+esc(s.guild)+'</b>. '
      +'<button class="btn danger small" data-act="guild-leave" style="margin-left:8px">Quitter la guilde</button></div>'
      +'<p class="muted">'+(social.loading?"Chargement de ta guilde…":"Détails de la guilde indisponibles pour le moment.")+'</p>'
      +guildChatHTML()+'<h3>Autres guildes</h3>';
  }else{
    h+='<p class="muted">Tu n’as pas encore de guilde. Rejoins-en une ci-dessous ou crée la tienne : '
      +'tu auras accès à ses membres et à son chat.</p>';
    const out=d.guildRequestsOut||[];
    if(out.length)
      h+='<h3>✉️ Mes demandes en attente</h3>'+out.map(r=>
        '<div class="guildrow">'+guildMotifHTML((M().guilds||[]).find(g=>g.name===r.to_user)||{},"sm")
        +'<div class="grow"><b>'+esc(r.to_user)+'</b>'
        +'<div class="small muted">Demande en attente d’acceptation</div></div>'
        +'<button class="btn ghost small" data-act="guild-cancel-request" data-name="'+esc(r.to_user)+'">Annuler</button></div>').join("");
  }
  if(m.guilds.length){
    h+='</div><div class="panel"><h2>⚔️ Classement des guildes</h2>'
      +'<p class="small faint">Classées par points de guerre de la semaine. Chaque dimanche soir, la première gagne 1 honneur 🏅. Touche une guilde pour voir son profil.</p>'
      +guildBoardHTML()+'</div><div class="panel"><h2>🏰 Toutes les guildes</h2>'+m.guilds.map(g=>
      '<div class="guildrow" data-act="guild-open" data-name="'+esc(g.name)+'" role="button" tabindex="0" title="Voir le profil de la guilde">'
      +guildMotifHTML(g,"sm")
      +'<div class="grow"><b>'+esc(g.name)+'</b>'
      +(g.rank?' <span class="chip">#'+fmt(g.rank)+'</span>':"")
      +' <span class="chip">'+esc(g.joinModeIcon||"")+" "+esc(g.joinModeLabel||"")+'</span>'
      +'<div class="small muted">⚔️ '+fmt(g.weeklyWarPoints||0)+' pts de guerre</div></div>'
      +guildJoinBtnHTML(g)
      +'</div>').join("");
  }else h+='<p class="muted">Aucune guilde pour le moment. Crée la première !</p><h3>⚔️ Classement des guildes</h3>'+guildBoardHTML();
  if(!s.guild){
    h+='<h3>➕ Créer ta guilde <span class="muted small">(🪙 50 000)</span></h3>'
      +'<div class="searchbar"><input type="text" id="guildName" placeholder="🛡️ Nom de ta guilde" maxlength="24">'
      +'<button class="btn" data-act="guild-create">Créer · 🪙 50 000</button></div>'
      +'<p class="small muted">Tu choisiras ensuite son motif et qui peut la rejoindre, dans les réglages de ta guilde.</p>';
  }
  h+='</div>';
  return h;
}
function guildBoardHTML(){
  const m=M();
  const rows=(m.guildLeaderboard||m.guilds||[]).slice()
    .sort((a,b)=>((b.weeklyWarPoints||0)-(a.weeklyWarPoints||0))||((b.warPoints||0)-(a.warPoints||0))
      ||((b.victories||0)-(a.victories||0))||((b.members||0)-(a.members||0)));
  if(!rows.length)return '<p class="muted">Aucune guilde pour le moment. Crée la première ci-dessous !</p>';
  const medals=["🥇","🥈","🥉"];
  return '<div class="guildlb">'+rows.slice(0,30).map((g,i)=>{
    const mine=g.mine||g.name===S().guild;
    return '<div class="guildlb-row'+(mine?' me':"")+'" data-act="guild-open" data-name="'+esc(g.name)+'" '
    +'role="button" tabindex="0" title="Voir le profil de la guilde">'
    +'<span class="guildlb-rank">'+(medals[i]||(i+1))+'</span>'
    +guildMotifHTML(g,"sm")
    +'<div class="guildlb-main"><div class="guildlb-title"><span class="guildlb-name">'+esc(g.name)+'</span>'
    +(mine?'<span class="guildlb-badge gold">Ta guilde</span>':"")
    +'<span class="guildlb-badge">'+esc(g.joinModeIcon||"")+" "+esc(g.joinModeLabel||"")+'</span></div>'
    +'</div>'
    +'<div class="guildlb-points"><b>⚔️ '+fmt(g.weeklyWarPoints||0)+'</b>'
    +'<span>pts de guerre</span></div>'
    +'</div>';
  }).join("")+'</div>';
}
function pvpStatsLine(r){
  const w=r.duelsWon||0,l=r.duelsLost||0,pct=(w+l)?Math.round(100*w/(w+l)):0;
  return fmt(w)+' V · '+fmt(l)+' D · '+pct+' %';
}
function pvpLeaderboardHTML(){
  const m=M(),s=S();
  const rows=(m.pvpLeaderboard||[]).slice();
  const myPts=(s.duelsWon||0)*3-(s.duelsLost||0);
  let h='<div class="panel" style="margin:0"><h2>⚔️ Classement PvP défi</h2>'
    +'<p class="small faint">Bots et joueurs comptent. Points : victoire +3, défaite −1, anciens compteurs repris. '
    +'Récompenses : victoire 20 pièces, défaite 0, 10 duels récompensés par jour maximum. Touche un nom pour voir le profil.</p>'
    +'<div class="mepos"><span>⭐ Ta position : <b>'+(m.pvpRank?'#'+m.pvpRank:'—')+'</b></span>'
    +'<span>'+pvpStatsLine(s)+' · <b style="color:#ffcb05">'+fmt(myPts)+' pts</b></span></div>';
  if(!rows.length)return h+'<p class="muted">Pas encore de classement PvP.</p></div>';
  const medals=["🥇","🥈","🥉"],order=[1,0,2].filter(i=>rows[i]);
  h+='<div class="podium">'+order.map(i=>{const r=rows[i];
    const badges=(r.username===me.username?titleBadgeHTML(myTitle())+myPassBadgeHTML()+myPlusBadgeHTML():titleBadgeHTML(r)+passBadgeHTML(r)+plusBadgeHTML(r));
    const nameBtn=(!r.username||r.username===me.username)
      ?'<b>'+adminNameHTML(r)+'</b>'+(r.username===me.username?" (toi)":"")
      :'<button class="namebtn'+(isGameAdmin(r)?" admin-name":"")+(isPlusPlayer(r)?" plus-name":"")+'" data-act="player-profile" data-username="'+esc(r.username)+'">'+esc(summaryName(r))+'</button>';
    return '<div class="pod'+(i===0?' first':'')+'"><div class="medal">'+medals[i]+'</div>'
      +avatarHTML(r,"avatar-podium")
      +'<div class="name">'+nameBtn+'</div>'
      +(badges?'<div class="podbadges">'+badges+'</div>':"")
      +'<div class="stats">'+pvpStatsLine(r)+'</div>'
      +'<div class="pts">'+fmt(r.pvpPoints||0)+' pts</div></div>';}).join("")+'</div>';
  h+=rows.slice(3,30).map((r,i)=>
    '<div class="lbrow'+(r.username===me.username?' me':"")+'">'
    +'<span class="rank">'+(i+4)+'</span>'+avatarHTML(r,"avatar-xs")
    +'<div class="grow"><div>'+playerNameBtn(r)+'</div>'
    +'<div class="small muted">'+pvpStatsLine(r)+'</div></div>'
    +'<div class="val pvpval"><b>'+fmt(r.pvpPoints||0)+'</b> <span class="small muted">pts PvP</span></div></div>').join("");
  return h+'</div>';
}
function leaderboardTabHTML(){
  const m=M();
  if(!["season","score","pvp"].includes(arena.lbTab))arena.lbTab="season";
  const tabs=[["season","🏆 Saison"],["score","👑 Général"],["pvp","⚔️ PvP défi"]];
  let h='<div class="tabs">'+tabs.map(([id,label])=>'<button class="tab'+(arena.lbTab===id?" on":"")+'" data-act="lb-tab" data-tab="'+id+'">'+label+'</button>').join("")+'</div>';
  if(arena.lbTab==="pvp")return h+pvpLeaderboardHTML();
  if(arena.lbTab==="score"){
    const byScore=m.leaderboard.slice().sort((a,b)=>(b.score||0)-(a.score||0));
    return h+'<div class="panel" style="margin:0"><h2>👑 Classement général</h2>'
      +'<p class="small faint">Touche un nom pour voir le profil du joueur.</p>'
      +lbTable(byScore,"score","score")+'</div>';
  }
  const bySeason=m.leaderboard.slice().sort((a,b)=>(b.season||0)-(a.season||0));
  return h+'<div class="panel" style="margin:0"><h2>🏆 Classement de la saison</h2>'
    +(m.season.endsAt?'<p class="small muted">Fin : '+esc(fmtDate(m.season.endsAt))+'</p>':"")
    +'<p class="small faint">Touche un nom pour voir le profil du joueur.</p>'
    +lbTable(bySeason,"season","pts saison")+'</div>';
}
function renderArena(){
  if(!me)return;
  const s=S();
  const tabs=[["pvp","PvP"],["trades","Échanges"],["lb","Classement"]];
  if(!tabs.some(t=>t[0]===arena.tab))arena.tab="pvp";
  const pending=pendingOffersCount();
  let h='<div class="hero"><h1>⚔️ Arène</h1><p>Combats PvP, échanges et classement entre vrais joueurs.</p>'
    +'<div class="chiprow"><span class="chip">🏆 Duels : '+fmt(s.duelsWon)+" V · "+fmt(s.duelsLost)+' D</span>'
    +'<span class="chip">🔁 Échanges : '+fmt(s.trades)+'</span>'
    +(s.guild?'<span class="chip gold">'+esc(guildMotifOf(myGuildInfo()||{}).icon||"🛡️")+" "+esc(s.guild)+'</span>':"")
    +'</div></div>'
    +'<div class="tabs arenatabs">'
    +tabs.map(([id,label])=>'<button class="tab'+(arena.tab===id?" on":"")+'" data-act="arena-tab" data-tab="'+id+'">'
        +label+(id==="trades"&&pending?' ('+pending+')':"")
        +'</button>').join("")
    +'</div>';
  if(arena.tab==="pvp")h+=pvpTabHTML();
  else if(arena.tab==="trades")h+=tradesTabHTML();
  else h+=leaderboardTabHTML();
  $("page-arena").innerHTML=h;
}
function renderGuilds(){
  if(!me)return;
  const s=S();
  const mine=myGuildInfo();
  const pending=(socialData().guildRequestsIn||[]).length;
  let h='<div class="hero"><h1>🛡️ Guildes</h1><p>Ta guilde, son chat, ses demandes, son équipe de guerre et le classement par points de guerre.</p>'
    +'<div class="chiprow">'
    +(s.guild
      ?'<span class="chip gold">'+esc(guildMotifOf(mine||{}).icon||"🛡️")+" "+esc(s.guild)+'</span>'
       +(mine&&mine.rank?'<span class="chip">⚔️ #'+fmt(mine.rank)+' en guerre</span>':"")
       +(mine?'<span class="chip">'+fmt(mine.weeklyWarPoints||0)+' pts de guerre cette semaine</span>':"")
      :'<span class="chip">Aucune guilde pour le moment</span>')
    +(pending?'<span class="chip gold">✉️ '+fmt(pending)+' demande'+(pending>1?"s":"")+' à traiter</span>':"")
    +'</div></div>'
    +guildsTabHTML();
  $("page-guilds").innerHTML=h;
}
async function sendOffer(){
  const to=(arena.to||"").trim();
  if(!to){toast("Choisis d’abord un joueur.","error");return;}
  if(!arena.give){toast("Choisis la carte que tu proposes.","error");return;}
  if(!arena.want){toast("Choisis la carte que tu veux en retour.","error");return;}
  const give=arena.give,want=arena.want;
  const giveId=give.id||give,wantId=want.id||want;
  return onceAction("offer:"+to+":"+giveId+":"+wantId,async()=>{
    /* Proposition affichée tout de suite dans « Mes propositions envoyées » */
    const temp={id:"temp-"+Date.now(),from_user:me.username,to_user:to,kind:"trade",
      status:"en attente",payload:{give:giveId,want:wantId},give,want,
      from:{username:me.username,displayName:displayName(),avatar:S().avatar},
      to:playerSummaryLocal(to),created_at:new Date().toISOString()};
    arena.offers=(arena.offers||[]).concat([temp]);
    arena.give=null;arena.want=null;
    renderInstant();
    toast("🔁 Proposition d’échange envoyée !","success");
    try{
      const d=await api("/api/offer",{kind:"trade",to,give:giveId,want:wantId});
      if(d&&d.offer)arena.offers=arena.offers.map(o=>o.id===temp.id?d.offer:o);
      renderInstant();
      backgroundSync("offers");
      return d;
    }catch(e){
      arena.offers=(arena.offers||[]).filter(o=>o.id!==temp.id);
      if(!arena.give)arena.give=give;
      if(!arena.want)arena.want=want;
      renderInstant();
      toast(e.message,"error");
      return null;
    }
  });
}
async function respondOffer(id,accept){
  return onceAction("offer-respond:"+id,async()=>{
    const offer=(arena.offers||[]).find(o=>String(o.id)===String(id));
    if(!offer)return null;
    const snap={offers:cloneLocal(arena.offers||[]),
      collection:cloneLocal(S().collection||{}),trades:S().trades||0};
    /* Réponse appliquée tout de suite : la demande disparaît des reçues,
       et un échange accepté échange les cartes en local. */
    offer.status=accept?"accepted":"refused";
    if(accept&&offer.kind==="trade"){
      const giveId=(offer.payload&&offer.payload.give)||(offerGive(offer)&&offerGive(offer).id);
      const wantId=(offer.payload&&offer.payload.want)||(offerWant(offer)&&offerWant(offer).id);
      if(giveId&&wantId&&(S().collection[wantId]||0)>0){
        S().collection[wantId]--;
        if(S().collection[wantId]<=0)delete S().collection[wantId];
        S().collection[giveId]=(S().collection[giveId]||0)+1;
        S().trades=(S().trades||0)+1;
        offer.payload=Object.assign({},offer.payload,{result:"Échange accepté"});
      }
    }
    renderInstant();
    toast(accept?(offer.kind==="duel"?"⚔️ Duel accepté !":"🔁 Échange accepté !"):"Demande refusée.","success");
    try{
      const d=await api("/api/offer/respond",{id,accept:!!accept});
      if(d&&d.offer){
        offer.status=d.offer.status||offer.status;
        if(d.offer.payload&&d.offer.payload.result){
          offer.payload=Object.assign({},offer.payload,{result:d.offer.payload.result});
          if(offer.kind==="duel")toast(d.offer.payload.result,"gold");
        }
      }
      if(d&&Array.isArray(d.events))d.events.forEach(ev=>toast(String(ev),"gold"));
      renderInstant();
      backgroundSync("offers");
      return d;
    }catch(e){
      arena.offers=snap.offers;S().collection=snap.collection;S().trades=snap.trades;
      renderInstant();
      toast(e.message,"error");
      backgroundSync("offers");
      return null;
    }
  });
}

/* ---------------- Chat global du jeu ----------------
   Bouton en haut à droite : clic = panneau déplié, croix = replié.
   Mise à jour continue : sondage léger toutes les 2 s panneau ouvert et
   toutes les 8 s replié (en plus du rafraîchissement discret du jeu),
   pour le point rouge de messages non lus. Replié, il ne bloque rien. */
function globalChatSeenKey(){
  return me&&me.username?"glyphonyx-globalchat-lastseen-"+me.username:"";
}
function restoreGlobalChatSeen(){
  if(globalChat.lastSeenId)return;
  const key=globalChatSeenKey();if(!key)return;
  try{globalChat.lastSeenId=localStorage.getItem(key)||"";}catch(e){}
}
function saveGlobalChatSeen(){
  const key=globalChatSeenKey();if(!key||!globalChat.lastSeenId)return;
  try{localStorage.setItem(key,globalChat.lastSeenId);}catch(e){}
}
function renderGlobalChatBtn(){
  const btn=$("globalChatBtn");if(!btn)return;
  if(!btn.querySelector("svg"))btn.innerHTML=TOPIC.chat;
  const showBadge=globalChat.unread>0&&!globalChat.open;
  btn.setAttribute("aria-expanded",globalChat.open?"true":"false");
  btn.setAttribute("aria-label",globalChat.open?"Replier le chat du jeu"
    :(showBadge?"Ouvrir le chat du jeu, "+globalChat.unread+" message"+(globalChat.unread>1?"s":"")+" non lu"+(globalChat.unread>1?"s":"")
      :"Ouvrir le chat du jeu"));
  btn.title=showBadge?"Chat du jeu — "+globalChat.unread+" non lu"+(globalChat.unread>1?"s":""):"Chat du jeu";
  let badge=$("globalChatBadge");
  if(showBadge){
    if(!badge){badge=document.createElement("span");badge.id="globalChatBadge";badge.setAttribute("aria-hidden","true");btn.appendChild(badge);}
    badge.textContent=globalChat.unread>99?"99+":String(globalChat.unread);
  }else if(badge)badge.remove();
}
function setGlobalChatMessages(messages,online,extra){
  if(extra&&typeof extra==="object"){
    if(Array.isArray(extra.rules)&&extra.rules.length)globalChat.rules=extra.rules;
    if(Number.isFinite(extra.online))online=extra.online;
  }
  if(!Array.isArray(messages))return;
  if(Number.isFinite(online))globalChat.online=online;
  /* Réponse plus ancienne qu'une autre déjà reçue (sondages croisés) : on
     l'ignore pour ne pas recompter les mêmes messages en non lus. */
  const confirmedPrev=globalChat.messages.filter(m=>m&&!m.pending);
  const curLast=confirmedPrev[confirmedPrev.length-1];
  const newLast=messages[messages.length-1];
  if(curLast&&newLast&&parseTime(newLast.created_at)<parseTime(curLast.created_at)){
    renderGlobalChatBtn();return;
  }
  const wasLoaded=globalChat.loaded;
  if(!wasLoaded)restoreGlobalChatSeen();
  const prevIds=new Set(confirmedPrev.map(m=>m.id));
  const fresh=messages.filter(m=>m&&m.id&&!prevIds.has(m.id)&&me&&m.from_user!==me.username);
  /* Messages optimistes pas encore confirmés par le serveur : on les garde
     affichés, sauf si leur version serveur est arrivée entre-temps. */
  globalChat.pending=(globalChat.pending||[]).filter(temp=>{
    const confirmed=messages.some(m=>m&&me&&m.from_user===me.username
      &&(m.clientId?m.clientId===temp.id
        :(m.text||m.message)===temp.text
          &&parseTime(m.created_at)>=parseTime(temp.created_at)-10000));
    return !confirmed;
  });
  globalChat.messages=messages.concat(globalChat.pending).slice(-GLOBAL_CHAT_VISIBLE_MAX);
  globalChat.loaded=true;
  if(globalChat.open){
    globalChat.unread=0;
    if(messages.length){globalChat.lastSeenId=messages[messages.length-1].id;saveGlobalChatSeen();}
    renderGlobalChatPanel(true);
  }else if(!wasLoaded){
    /* Première détection de la session : compter ce qui est arrivé depuis le
       dernier message vu (mémorisé sur l'appareil). Sans repère, on pose le
       repère sur le dernier message pour ne pas signaler tout l'historique. */
    if(globalChat.lastSeenId){
      const seenIdx=messages.findIndex(m=>m&&m.id===globalChat.lastSeenId);
      const since=messages.slice(seenIdx+1);
      globalChat.unread=Math.min(99,since.filter(m=>m&&me&&m.from_user!==me.username).length);
    }else if(messages.length){
      globalChat.lastSeenId=messages[messages.length-1].id;saveGlobalChatSeen();
      globalChat.unread=0;
    }
  }else if(fresh.length){
    globalChat.unread=Math.min(99,globalChat.unread+fresh.length);
  }
  renderGlobalChatBtn();
}
function globalChatNearBottom(){
  const box=$("globalChatBox");
  return !box||box.scrollHeight-box.scrollTop-box.clientHeight<=120;
}
function scrollGlobalChatBottom(){
  const box=$("globalChatBox");
  if(box)box.scrollTop=box.scrollHeight;
}
function globalChatMsgHTML(msg){
  const fromUser=msg.from_user||"";
  const isMe=me&&fromUser===me.username;
  const name=isMe?displayName():(msg.displayName||fromUser||"?");
  const summary={username:fromUser,displayName:name,
    avatar:isMe?S().avatar:msg.avatar,title:isMe?myTitle():(msg.title||null),gameAdmin:msg.gameAdmin===true,
    glyphonyxPlus:isMe?plusAccess():(msg.glyphonyxPlus===true),
    plusStyle:isMe?myPlusStyle():(msg.plusStyle||null)};
  const when=parseTime(msg.created_at)
    ?new Date(parseTime(msg.created_at)).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})
    :"";
  const guild=msg.guild?' <span class="when">· '+esc((msg.guildMotif&&msg.guildMotif.icon)||"🛡️")+" "+esc(msg.guild)+'</span>':"";
  const del=(adm.unlocked&&msg.id)
    ?'<div><button class="globalchat-del" data-act="global-chat-delete" data-id="'+esc(msg.id)+'">🗑️ Supprimer (ADM)</button></div>':"";
  const pst=plusStyleOf(summary);
  return '<div class="chatmsg'+(isMe?" me":"")+(isPlusPlayer(summary)?" plus":"")+'">'
    +avatarHTML(summary,"avatar-xs")
    +'<div class="bubble"'+(pst?' style="--plus-chat:'+pst.chatColor+'"':"")+'><div class="who">'
    +(isMe?adminNameHTML(summary,name)+titleBadgeHTML(myTitle())+myPlusBadgeHTML():playerNameBtn(summary))
    +(msg.pending?' <span class="when">envoi…</span>':when?' <span class="when">'+esc(when)+'</span>':"")+guild
    +'</div>'+chatTextHTML(msg.text||msg.message||"")+del+'</div></div>';
}
function renderGlobalChatPanel(keepScroll){
  const panel=$("globalChatPanel");if(!panel)return;
  /* Squelette construit UNE seule fois : le champ de saisie n'est jamais
     détruit/recréé pendant qu'on écrit (c'était la cause des sauts du
     panneau et du clavier mobile à chaque sondage de 2 s). Ensuite on ne
     touche que ce qui a changé : messages, compteur en ligne, erreur. */
  if(!$("globalChatBox")){
    panel.innerHTML='<div class="globalchat-head"><span aria-hidden="true" style="font-size:1.35rem">💬</span>'
      +'<div class="grow"><b>Chat du jeu</b><div class="sub" id="globalChatSub"></div></div>'
      +'<button class="globalchat-rulesbtn" data-act="global-chat-rules" aria-expanded="false">Règles</button>'
      +'<button class="globalchat-close" data-act="global-chat-close" aria-label="Replier le chat">✕</button></div>'
      +'<div id="globalChatRulesBox"></div>'
      +'<div id="globalChatBox"></div>'
      +'<div class="globalchat-foot"><p class="globalchat-err" id="globalChatErr" style="display:none"></p>'
      +'<div class="chatbar">'+emoteBarHTML("globalChatInput")+'<input type="text" id="globalChatInput" maxlength="300" '
      +'placeholder="Écris à tous les joueurs…" autocomplete="off" enterkeyhint="send">'
      +'<button class="btn" id="globalChatSend" data-act="global-chat-send">Envoyer</button></div>'
      +'<p class="small faint" style="margin:7px 2px 0">Reste sympa : pas de spam, pas de liens, 300 caractères max.</p></div>';
    globalChat.renderedSig="";globalChat.rulesRendered=null;
  }
  const sub=$("globalChatSub");
  const subText=(globalChat.online?fmt(globalChat.online)+" joueur"+(globalChat.online>1?"s":"")+" en ligne · ":"")
    +"tous les joueurs connectés";
  if(sub&&sub.textContent!==subText)sub.textContent=subText;
  const rulesBtn=panel.querySelector(".globalchat-rulesbtn");
  if(rulesBtn)rulesBtn.setAttribute("aria-expanded",globalChat.showRules?"true":"false");
  if(globalChat.rulesRendered!==globalChat.showRules){
    globalChat.rulesRendered=globalChat.showRules;
    const rb=$("globalChatRulesBox");
    if(rb)rb.innerHTML=globalChat.showRules?globalChatRulesHTML():"";
  }
  const err=$("globalChatErr");
  if(err){
    const show=!!globalChat.error;
    if(err.textContent!==(globalChat.error||""))err.textContent=globalChat.error||"";
    if((err.style.display!=="none")!==show)err.style.display=show?"":"none";
  }
  const sendBtn=$("globalChatSend");
  if(sendBtn&&sendBtn.disabled)sendBtn.disabled=false; /* envois enchaînés : file séquentielle, jamais bloqué */
  /* Messages : seuls les 30 derniers, et aucun re-rendu si rien n'a changé
     (sondage sans nouveau message = panneau parfaitement immobile). */
  const visible=globalChat.messages.slice(-GLOBAL_CHAT_VISIBLE_MAX);
  const sig=(globalChat.loading&&!visible.length?"loading":visible.map(chatVisualSig).join("|"))
    +"#"+(adm.unlocked?"adm":"");
  const box=$("globalChatBox");
  if(sig!==globalChat.renderedSig){
    const nearBottom=globalChatNearBottom();
    const oldTop=box.scrollTop,oldHeight=box.scrollHeight;
    globalChat.renderedSig=sig;
    if(globalChat.loading&&!visible.length)
      box.innerHTML='<p class="muted" style="text-align:center;margin:8px 0">Chargement du chat…</p>';
    else if(!visible.length)
      box.innerHTML='<p class="muted" style="text-align:center;margin:8px 0">Aucun message pour le moment. Écris le premier !</p>';
    else box.innerHTML=visible.map(globalChatMsgHTML).join("");
    if(!keepScroll||nearBottom)scrollGlobalChatBottom();
    else box.scrollTop=Math.max(0,oldTop+(box.scrollHeight-oldHeight));
  }else if(!keepScroll)scrollGlobalChatBottom();
}
function globalChatRulesHTML(){
  const rules=(globalChat.rules&&globalChat.rules.length)?globalChat.rules:GLOBAL_CHAT_RULES_FALLBACK;
  return '<div class="globalchat-rules"><h3>📜 Règles du chat</h3>'
    +'<p class="small muted" style="margin:0">À respecter pour que le chat reste sympa pour tout le monde :</p><ul>'
    +rules.map(r=>'<li>'+esc(r)+'</li>').join("")+'</ul>'
    +'<p class="small faint" style="margin:0">Acceptées à l’inscription. Anti-spam et modération restent actifs.</p></div>';
}
async function loadGlobalChat(){
  if(!me||!token||globalChat.loading)return;
  globalChat.loading=true;
  if(globalChat.open&&!globalChat.loaded)renderGlobalChatPanel(true);
  try{
    const d=await api("/api/chat");
    globalChat.error="";
    setGlobalChatMessages(Array.isArray(d.globalChat)?d.globalChat:[],d.online,d);
  }catch(e){
    globalChat.error=e.message||"Chat indisponible";
    if(globalChat.open)renderGlobalChatPanel(true);
  }
  globalChat.loading=false;
}
function scheduleGlobalChatPoll(){
  if(globalChat.timer)clearTimeout(globalChat.timer);
  globalChat.timer=null;
  if(!me||!token)return;
  /* Ouvert : 2 s, messages quasi en direct. Replié : 8 s, juste pour le point rouge. */
  globalChat.timer=setTimeout(async()=>{
    if(!me||!token)return;
    if(!document.hidden)await loadGlobalChat();
    scheduleGlobalChatPoll();
  },globalChat.open?2000:8000);
}
function openGlobalChat(){
  if(!me)return;
  globalChat.open=true;globalChat.unread=0;
  closeEmoteGrid("globalChatInput"); /* chat rouvert grille fermée */
  if(globalChat.messages.length){globalChat.lastSeenId=globalChat.messages[globalChat.messages.length-1].id;saveGlobalChatSeen();}
  const panel=$("globalChatPanel");
  if(panel)panel.classList.remove("hidden");
  renderGlobalChatBtn();
  renderGlobalChatPanel(false);
  loadGlobalChat();
  scheduleGlobalChatPoll();
  const inp=$("globalChatInput");
  if(inp&&window.matchMedia&&window.matchMedia("(pointer:fine)").matches)inp.focus();
}
function closeGlobalChat(){
  globalChat.open=false;
  const panel=$("globalChatPanel");
  if(panel)panel.classList.add("hidden");
  renderGlobalChatBtn();
  scheduleGlobalChatPoll(); /* continue de guetter les non-lus, chat replié */
}
function toggleGlobalChat(){
  if(globalChat.open)closeGlobalChat();else openGlobalChat();
}
async function sendGlobalChat(){
  const inp=$("globalChatInput");if(!inp||!me)return;
  const message=inp.value.trim();
  if(!message)return;
  globalChat.error="";
  inp.value="";
  /* Envoi optimiste instantané, même enchaîné : chaque message s'affiche
     tout de suite, les envois partent en file séquentielle en arrière-plan
     (anti-spam et modération serveur inchangés). */
  const temp={id:"temp-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),pending:true,
    from_user:me.username,text:message,message,
    displayName:displayName(),avatar:S().avatar,title:myTitle(),gameAdmin:!!(M()&&M().gameAdmin),
    guild:S().guild||null,created_at:new Date().toISOString()};
  globalChat.pending.push(temp);
  globalChat.messages=globalChat.messages.concat([temp]).slice(-GLOBAL_CHAT_VISIBLE_MAX);
  if(globalChat.open)renderGlobalChatPanel(false);
  const username=me.username;
  globalChatSendQueue=globalChatSendQueue.then(async()=>{
    try{
      const d=await api("/api/chat",{message,clientId:temp.id});
      if(!me||me.username!==username)return;
      globalChat.pending=globalChat.pending.filter(t=>t.id!==temp.id);
      if(d&&d.chatMessage){
        globalChat.messages=globalChat.messages.map(m=>m.id===temp.id?d.chatMessage:m);
        if(globalChat.open)renderGlobalChatPanel(true);
      }else if(Array.isArray(d.globalChat))setGlobalChatMessages(d.globalChat,d.online,d);
      else loadGlobalChat();
    }catch(e){
      if(!me||me.username!==username)return;
      globalChat.pending=globalChat.pending.filter(t=>t.id!==temp.id);
      globalChat.messages=globalChat.messages.filter(m=>m.id!==temp.id);
      globalChat.error=e.message||"Message non envoyé";
      toast(globalChat.error,"error");
      if(globalChat.open)renderGlobalChatPanel(true);
      const again=$("globalChatInput");
      if(again&&!again.value)again.value=message;
    }
  });
  return globalChatSendQueue;
}
async function deleteGlobalChatMessage(id){
  if(!adm.unlocked){toast("Déverrouille le panneau ADM pour modérer le chat.","error");return;}
  const ok=await confirmModal("🗑️ Supprimer ce message ?",
    "Le message disparaîtra du chat global pour tous les joueurs.","🗑️ Oui, supprimer");
  if(!ok)return;
  try{
    const d=await api("/api/admin",{code:adm.code,action:"deleteGlobalChat",id});
    if(d&&d.message)toast(d.message,"success");
    if(Array.isArray(d.globalChat))setGlobalChatMessages(d.globalChat,d.online,d);
    else await loadGlobalChat();
  }catch(e){toast(e.message,"error");}
}
async function sendGuildChat(){
  const inp=$("guildChatInput");if(!inp||!me)return;
  const message=inp.value.trim();
  if(!message)return;
  inp.value="";
  /* Optimiste instantané comme le chat global : affiché tout de suite,
     envoi en file séquentielle en arrière-plan. */
  if(!social.data)social.data={friends:[],requestsIn:[],requestsOut:[],players:[],guildChat:[],guildMembers:[],guild:null,myGuild:null,guildRequestsIn:[],guildRequestsOut:[]};
  const temp={id:"temp-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),pending:true,
    from_user:me.username,to_user:S().guild||"",guild:S().guild||"",
    text:message,message,payload:{text:message},
    displayName:displayName(),avatar:S().avatar,title:myTitle(),
    gameAdmin:!!(M()&&M().gameAdmin),glyphonyxPlus:plusAccess(),plusStyle:myPlusStyle(),
    created_at:new Date().toISOString()};
  social.data.guildChat=(social.data.guildChat||[]).concat([temp]).slice(-50);
  updateGuildChatLive();scrollChatBottom();
  const username=me.username;
  guildChatSendQueue=guildChatSendQueue.then(async()=>{
    try{
      const d=await api("/api/guild/chat",{message,clientId:temp.id});
      if(!me||me.username!==username||!social.data)return;
      if(d&&d.chatMessage){
        social.data.guildChat=social.data.guildChat.map(m=>m.id===temp.id?d.chatMessage:m);
        updateGuildChatLive();
      }else if(Array.isArray(d.guildChat)){social.data.guildChat=d.guildChat;updateGuildChatLive();}
      if(d&&Array.isArray(d.events))d.events.forEach(ev=>toast(String(ev),"gold"));
      backgroundSync();
    }catch(e){
      if(!me||me.username!==username||!social.data)return;
      social.data.guildChat=social.data.guildChat.filter(m=>m.id!==temp.id);
      updateGuildChatLive();
      toast(e.message||"Message non envoyé","error");
      const again=$("guildChatInput");
      if(again&&!again.value)again.value=message;
    }
  });
  return guildChatSendQueue;
}

async function guildAction(action,name,extra){
  extra=extra||{};
  const profileOpen=!!(arena.guildProfileName&&$("modalRoot").innerHTML);
  const reopenProfile=()=>{if(profileOpen)openGuildProfile(arena.guildProfileName);};
  if(action==="create"){
    const ok=await confirmModal("🛡️ Créer ta guilde ?",
      "Créer la guilde <b>"+esc(name)+"</b> coûte <b class='yellow'>🪙 50 000</b>. "
      +"Tu as actuellement 🪙 "+fmt(S().coins)+". Tu en seras le chef.","🛡️ Créer pour 50 000");
    if(!ok)return;
  }
  if(action==="join"){
    const ok=await confirmModal("🛡️ Rejoindre une guilde ?",
      "Rejoindre <b>"+esc(name)+"</b> coûte <b class='yellow'>🪙 2 000</b>. "
      +"Tu as actuellement 🪙 "+fmt(S().coins)+".","🛡️ Rejoindre pour 2 000");
    if(!ok)return;
  }
  if(action==="request"){
    const ok=await confirmModal("✉️ Demander à rejoindre ?",
      "Envoyer une demande à <b>"+esc(name)+"</b> ? Le chef ou un bras droit devra l’accepter. "
      +"Les <b class='yellow'>🪙 2 000</b> d’entrée ne seront payés qu’à l’acceptation.",
      "✉️ Envoyer la demande");
    if(!ok)return;
  }
  if(action==="leave"){
    const ok=await confirmModal("🚪 Quitter ta guilde ?",
      "Tu vas quitter <b>"+esc(S().guild||"")+"</b>. Si tu es le chef, un bras droit (sinon un membre) "
      +"deviendra chef à ta place.","🚪 Oui, quitter");
    if(!ok){reopenProfile();return;}
  }
  if(action==="kickMember"){
    const who=extra.displayName||extra.username||"ce membre";
    const ok=await confirmModal("🚪 Expulser de la guilde ?",
      "Expulser <b>"+esc(who)+"</b> de <b>"+esc(S().guild||"")+"</b> ? "
      +"Il perdra l’accès au chat et ses cartes sortiront de l’équipe GDG. "
      +"Il pourra rejoindre de nouveau plus tard.","🚪 Oui, expulser");
    if(!ok){reopenProfile();return;}
  }
  if(action==="banMember"){
    const who=extra.displayName||extra.username||"ce membre";
    const ok=await confirmModal("🚫 Bannir de la guilde ?",
      "Bannir <b>"+esc(who)+"</b> de <b>"+esc(S().guild||"")+"</b> ? "
      +"Il sera expulsé, perdra l’accès au chat, ses cartes sortiront de l’équipe GDG, "
      +"et il ne pourra plus rejoindre ni demander à rejoindre cette guilde. "
      +"Tu pourras le débannir depuis la liste des bannis.","🚫 Oui, bannir");
    if(!ok){reopenProfile();return;}
  }
  if(action==="unbanMember"){
    const who=extra.displayName||extra.username||"ce joueur";
    const ok=await confirmModal("✅ Débannir de la guilde ?",
      "Débannir <b>"+esc(who)+"</b> de <b>"+esc(S().guild||"")+"</b> ? "
      +"Il pourra de nouveau rejoindre ou demander à rejoindre la guilde.","✅ Oui, débannir");
    if(!ok){reopenProfile();return;}
  }
  const key="guild:"+action+":"+(name||"")+":"+(extra.id||extra.username||extra.motif||extra.joinMode||"");
  return onceAction(key,async()=>{
    if(!social.data)await loadSocial();
    const snap={coins:S().coins,guild:S().guild||null,guildLeader:S().guildLeader||null,
      guildRole:S().guildRole||null,guildTeam:cloneLocal(S().guildTeam||[]),
      social:cloneLocal(social.data),guilds:cloneLocal(M().guilds||[]),
      myGuild:cloneLocal(M().myGuild||null)};
    const d=socialData();
    const mine=myGuildInfo();
    const guildRow=(M().guilds||[]).find(g=>g.name===name);
    const removeRequest=()=>{
      d.guildRequestsIn=(d.guildRequestsIn||[]).filter(r=>String(r.id)!==String(extra.id));
      if(mine&&Array.isArray(mine.requests))
        mine.requests=mine.requests.filter(r=>String(r.id)!==String(extra.id));
    };
    const memberLists=()=>[d.guildMembers||[],(mine&&mine.membersList)||[]];
    /* Application locale immédiate, avant tout appel serveur */
    if(action==="create"){
      S().coins=Math.max(0,(S().coins||0)-50000);
      S().guild=name;S().guildLeader=me.username;S().guildRole="leader";S().guildTeam=[];
      const motif=guildMotifList().find(m=>m.id===extra.motif)||guildMotifList()[0];
      const mode=guildModeList().find(m=>m.id===extra.joinMode)||guildModeList()[0];
      const g={name,mine:true,myRole:"leader",isLeader:true,isDeputy:false,canManage:true,
        members:1,membersOnline:1,weeklyWarPoints:0,warPoints:0,victories:0,honors:0,level:1,
        motif,motifId:motif.id,joinMode:mode.id,joinModeLabel:mode.label,joinModeIcon:mode.icon,
        leader:me.username,leaderName:displayName(),deputies:[],banned:[],requests:[],
        membersList:[Object.assign(playerSummaryLocal(me.username),
          {username:me.username,displayName:displayName(),avatar:S().avatar,role:"leader",online:true})],
        guildTeam:[],myRequestPending:false};
      d.myGuild=g;d.guild=g;M().myGuild=g;
      d.guildMembers=g.membersList;d.guildChat=[];d.guildRequestsIn=[];d.guildRequestsOut=[];
      M().guilds=[g].concat((M().guilds||[]).filter(x=>x.name!==name));
    }else if(action==="join"){
      S().coins=Math.max(0,(S().coins||0)-2000);
      S().guild=name;S().guildRole="member";
      S().guildLeader=guildRow?(guildRow.leader||null):null;
      if(guildRow){guildRow.mine=true;guildRow.myRole="member";guildRow.myRequestPending=false;
        guildRow.members=(guildRow.members||0)+1;}
      const g=guildRow?cloneLocal(guildRow):{name,members:1};
      g.mine=true;g.myRole="member";g.canManage=false;
      if(!Array.isArray(g.membersList))g.membersList=[];
      g.membersList.push(Object.assign(playerSummaryLocal(me.username),
        {username:me.username,displayName:displayName(),avatar:S().avatar,role:"member",online:true}));
      if(!Array.isArray(g.requests))g.requests=[];
      if(!Array.isArray(g.banned))g.banned=[];
      d.myGuild=g;d.guild=g;M().myGuild=g;d.guildMembers=g.membersList;d.guildRequestsOut=[];
    }else if(action==="request"){
      if(guildRow)guildRow.myRequestPending=true;
      if(!(d.guildRequestsOut||[]).some(r=>r.to_user===name))
        d.guildRequestsOut.push({id:"temp-"+Date.now(),to_user:name,guild:name,status:"pending"});
    }else if(action==="cancelRequest"){
      if(guildRow)guildRow.myRequestPending=false;
      d.guildRequestsOut=(d.guildRequestsOut||[]).filter(r=>r.to_user!==name);
    }else if(action==="acceptRequest"){
      const req=(d.guildRequestsIn||[]).find(r=>String(r.id)===String(extra.id))
        ||((mine&&mine.requests)||[]).find(r=>String(r.id)===String(extra.id));
      removeRequest();
      if(req){
        const from=req.from||{username:req.from_user};
        memberLists().forEach(list=>{
          if(!list.some(m=>m.username===from.username))
            list.push(Object.assign(cloneLocal(from),{role:"member"}));
        });
        if(mine)mine.members=(mine.members||0)+1;
      }
    }else if(action==="refuseRequest"){
      removeRequest();
    }else if(action==="setMotif"){
      const motif=guildMotifList().find(m=>m.id===extra.motif);
      if(mine&&motif){mine.motif=motif;mine.motifId=motif.id;}
      const row=(M().guilds||[]).find(g=>g.name===S().guild);
      if(row&&motif){row.motif=motif;row.motifId=motif.id;}
    }else if(action==="setJoinMode"){
      const mode=guildModeList().find(m=>m.id===extra.joinMode);
      if(mine&&mode){mine.joinMode=mode.id;mine.joinModeLabel=mode.label;mine.joinModeIcon=mode.icon;}
      const row=(M().guilds||[]).find(g=>g.name===S().guild);
      if(row&&mode){row.joinMode=mode.id;row.joinModeLabel=mode.label;row.joinModeIcon=mode.icon;}
      if(extra.joinMode==="closed"){d.guildRequestsIn=[];if(mine)mine.requests=[];}
    }else if(action==="appointDeputy"||action==="removeDeputy"){
      const role=action==="appointDeputy"?"deputy":"member";
      memberLists().forEach(list=>list.forEach(m=>{if(m.username===extra.username)m.role=role;}));
      if(mine){
        mine.deputies=(mine.deputies||[]).filter(u=>u!==extra.username);
        if(role==="deputy")mine.deputies.push(extra.username);
      }
    }else if(action==="kickMember"||action==="banMember"){
      memberLists().forEach((list,i)=>{
        const kept=list.filter(m=>m.username!==extra.username);
        if(i===0)d.guildMembers=kept;else if(mine)mine.membersList=kept;
      });
      if(mine){
        mine.members=Math.max(0,(mine.members||1)-1);
        mine.deputies=(mine.deputies||[]).filter(u=>u!==extra.username);
        if(action==="banMember"){
          mine.banned=(mine.banned||[]).filter(x=>x.username!==extra.username);
          mine.banned.push({username:extra.username,
            displayName:extra.displayName||extra.username,by:me.username,at:Date.now()});
        }
      }
    }else if(action==="unbanMember"){
      if(mine)mine.banned=(mine.banned||[]).filter(x=>x.username!==extra.username);
    }else if(action==="leave"){
      const old=S().guild;
      S().guild=null;S().guildLeader=null;S().guildRole=null;S().guildTeam=[];
      d.myGuild=null;d.guild=null;M().myGuild=null;
      d.guildMembers=[];d.guildChat=[];d.guildRequestsIn=[];
      const row=(M().guilds||[]).find(g=>g.name===old);
      if(row){row.mine=false;row.myRole=null;row.members=Math.max(0,(row.members||1)-1);}
    }
    renderInstant();
    const payload=Object.assign({},extra);delete payload.displayName;
    try{
      const res=await api("/api/guild",Object.assign({action,name:name||""},payload));
      if(res&&res.message)toast(res.message,"success");
      if(res&&Array.isArray(res.events))res.events.forEach(ev=>toast(String(ev),"gold"));
      backgroundSync("social");
      if(profileOpen&&$("modalRoot").innerHTML)openGuildProfile(arena.guildProfileName);
      return res;
    }catch(e){
      S().coins=snap.coins;S().guild=snap.guild;S().guildLeader=snap.guildLeader;
      S().guildRole=snap.guildRole;S().guildTeam=snap.guildTeam;
      social.data=snap.social;M().guilds=snap.guilds;M().myGuild=snap.myGuild;
      renderInstant();
      toast(e.message,"error");
      backgroundSync("social");
      if(profileOpen&&$("modalRoot").innerHTML)openGuildProfile(arena.guildProfileName);
      return null;
    }
  });
}

/* ---------------- Amis ---------------- */
async function friendAction(action,username,id){
  const key="friend:"+action+":"+(username||"")+":"+(id||"");
  return onceAction(key,async()=>{
    if(!social.data)await loadSocial();
    const snapSocial=cloneLocal(social.data);
    const snapFriends=cloneLocal(S().friends||[]);
    const d=socialData();
    const summary=playerSummaryLocal(username);
    /* Application locale immédiate */
    if(action==="request"){
      if(!isFriendUser(username)&&!friendPendingUser(username))
        d.requestsOut.push({id:"temp-"+Date.now(),to_user:username,to:summary,status:"pending"});
    }else if(action==="accept"){
      d.requestsIn=d.requestsIn.filter(r=>String(r.id)!==String(id)&&r.from_user!==username);
      if(!d.friends.some(f=>f.username===username))d.friends.push(summary);
      S().friends=S().friends||[];
      if(!S().friends.includes(username))S().friends.push(username);
    }else if(action==="refuse"){
      d.requestsIn=d.requestsIn.filter(r=>String(r.id)!==String(id)&&r.from_user!==username);
    }else if(action==="remove"){
      d.friends=d.friends.filter(f=>f.username!==username);
      S().friends=(S().friends||[]).filter(u=>u!==username);
    }
    renderInstant();
    toast(action==="request"?"Demande d’ami envoyée !":
      action==="accept"?"Vous êtes maintenant amis !":
      action==="remove"?"Ami retiré.":"Demande refusée.","success");
    const payload={action};
    if(username)payload.username=username;
    if(id!==undefined&&id!==null&&id!=="")payload.id=isNaN(Number(id))?id:Number(id);
    try{
      const res=await api("/api/friend",payload);
      backgroundSync("social");
      if(publicPlayer&&username&&publicPlayer.username===username
         &&$("modalRoot").innerHTML)openPlayerProfile(username);
      return res;
    }catch(e){
      social.data=snapSocial;S().friends=snapFriends;
      renderInstant();
      toast(e.message,"error");
      backgroundSync("social");
      return null;
    }
  });
}
function friendStateBtn(p){
  const un=p.username;
  if(isFriendUser(un))return '<span class="chip gold">Ami</span>';
  const d=socialData();
  const inReq=d.requestsIn.find(r=>(r.from_user||(r.from&&r.from.username))===un);
  if(inReq)return '<button class="btn green small" data-act="friend-accept" data-id="'+esc(inReq.id)
    +'" data-username="'+esc(un)+'">Accepter sa demande</button>';
  if(friendPendingUser(un))return '<button class="btn ghost small" disabled>Demande envoyée</button>';
  return '<button class="btn small" data-act="friend-request" data-username="'+esc(un)+'">Ajouter en ami</button>';
}
function renderFriends(){
  if(!me)return;
  const d=socialData();
  let h='<div class="hero"><h1>'+IC.users+' Amis</h1>'
    +'<p>Retrouve les autres joueurs, vois qui est connecté, défie-les ou propose-leur un échange.</p></div>'
    +socialErrorHTML();
  if(d.requestsIn.length){
    h+='<div class="panel"><h2>📥 Demandes d’ami reçues ('+d.requestsIn.length+')</h2>'
      +d.requestsIn.map(r=>{
        const from=r.from&&typeof r.from==="object"?r.from:{username:r.from_user};
        return playerRowHTML(from,
          '<button class="btn alt small" data-act="player-profile" data-username="'+esc(from.username)+'">Profil</button>'
          +'<button class="btn green small" data-act="friend-accept" data-id="'+esc(r.id)+'" data-username="'+esc(from.username)+'">Accepter</button>'
          +'<button class="btn danger small" data-act="friend-refuse" data-id="'+esc(r.id)+'" data-username="'+esc(from.username)+'">Refuser</button>');
      }).join("")+'</div>';
  }
  h+='<div class="panel"><h2>👥 Mes amis ('+d.friends.length+')</h2>'
    +(d.friends.length?'<p class="small muted" style="margin:0 0 8px">Touche un ami pour ouvrir son profil : défier, échanger ou retirer.</p>':"");
  h+=d.friends.length?d.friends.map(p=>playerRowHTML(p,"","",true)).join("")
    :'<div class="empty"><span class="big">👥</span>'
      +(social.loading?"Chargement de tes amis…"
        :"Tu n’as pas encore d’ami. Trouve des joueurs ci-dessous et envoie-leur une demande !")+'</div>';
  h+='</div>';
  if(d.requestsOut.length){
    h+='<div class="panel"><h2>📤 Demandes envoyées</h2>'
      +d.requestsOut.map(r=>{
        const to=r.to&&typeof r.to==="object"?r.to:{username:r.to_user};
        return playerRowHTML(to,
          '<span class="chip">En attente</span>'
          +'<button class="btn alt small" data-act="player-profile" data-username="'+esc(to.username)+'">Profil</button>');
      }).join("")+'</div>';
  }
  const players=allPlayers();
  h+='<div class="panel"><h2>🔎 Trouver des joueurs</h2>'
    +'<div class="searchbar"><input type="search" class="grid-filter" data-target="findPlayers" '
    +'placeholder="Chercher un joueur par son pseudo…"></div>'
    +'<div id="findPlayers" style="margin-top:8px">';
  h+=players.length?players.map(p=>playerRowHTML(p,
      '<button class="btn alt small" data-act="player-profile" data-username="'+esc(p.username)+'">Profil</button>'
      +friendStateBtn(p))).join("")
    :'<div class="empty"><span class="big">🔎</span>'
      +(social.loading?"Chargement des joueurs…":"Aucun autre joueur pour le moment.")+'</div>';
  h+='</div></div>';
  $("page-friends").innerHTML=h;
}

/* ---------------- Quêtes, succès, saison ---------------- */

/* ---------------- Boîte notifications / cadeaux ---------------- */
function mailboxData(){return (me&&M().mailbox)||{items:[],pending:0,unread:0,badge:0,claimed:0};}
function renderMailboxBtn(){
  const btn=$("mailboxBtn");if(!btn)return;
  const n=me?mailboxData().pending:0;
  btn.innerHTML=TOPIC.bell+(n?'<span id="mailboxBadge">'+(n>99?"99+":fmt(n))+'</span>':"");
  btn.title=n?("Boîte notifications — "+fmt(n)+" cadeau"+(n>1?"x":"")+" à accepter"):"Boîte notifications et cadeaux";
  btn.setAttribute("aria-label",btn.title);
}
function mailDateTime(ts){
  if(!ts)return "";
  const d=new Date(ts);if(isNaN(d))return "";
  return d.toLocaleString("fr-FR",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
}
function mailRewardsHTML(item){
  const r=item.rewards||{};let chips="";
  if(r.passPremium)chips+='<span class="mailreward">🔥 Pass premium offert</span>';
  if(r.passPoints)chips+='<span class="mailreward">🔥 '+fmt(r.passPoints)+' points de pass</span>';
  if(r.coins)chips+='<span class="mailreward">🪙 '+fmt(r.coins)+' pièces</span>';
  (r.packs||[]).forEach(pk=>{
    chips+='<span class="mailreward">🎒 '+fmt(pk.qty)+' booster'+(pk.qty>1?"s":"")+' '+esc(pk.setName||pk.setId)+'</span>';
  });
  (r.cards||[]).forEach(c=>{
    const card=c.card||{id:c.cardId,name:c.cardId};
    if(card&&card.id)cardCache[card.id]=card;
    chips+='<span class="mailreward">🃏 '+fmt(c.qty)+' × '+esc(card.name||c.cardId)+'</span>';
  });
  if(r.title)chips+='<span class="mailreward">🏷️ Titre '+esc(r.title.icon||"")+' '+esc(r.title.label||"")+'</span>';
  if(!chips)chips='<span class="mailreward">💌 Message</span>';
  let cards="";
  const cardItems=(r.cards||[]).filter(c=>c.card&&c.card.id);
  if(cardItems.length)cards='<div class="mailcards">'+cardItems.map(c=>pokeHTML(c.card)).join("")+'</div>';
  return '<div class="mailrewards">'+chips+'</div>'+cards;
}
function mailGiftHTML(item,adminView){
  const pending=item.status==="pending";
  const status=pending?(item.read?"⏳ À accepter":"🔴 Nouveau — à accepter"):"✅ Accepté";
  let meta="";
  if(adminView){
    meta="À <b>"+esc(item.toDisplayName||item.to)+"</b> (@"+esc(item.to)+")"
      +(item.audience==="all"?" · envoi à tous":"")
      +" · envoyé par "+esc(item.fromDisplayName||item.from)+" le "+esc(mailDateTime(item.sentAt));
  }else{
    meta="De <b>"+esc(item.fromDisplayName||item.from)+"</b> · reçu le "+esc(mailDateTime(item.sentAt));
  }
  if(item.readAt)meta+=" · lu le "+esc(mailDateTime(item.readAt));
  if(item.claimedAt)meta+=" · accepté le "+esc(mailDateTime(item.claimedAt));
  return '<article class="mailgift '+(pending?"pending":"claimed")+'">'
    +'<div class="mailgift-head"><div class="mailgift-icon">'+(pending?"🎁":"✅")+'</div>'
    +'<div style="flex:1;min-width:0"><div class="mailgift-title">'+esc(item.title||"Cadeau Glyphonyx")+'</div>'
    +'<div class="mailgift-meta">'+meta+'</div></div>'
    +'<span class="chip '+(pending?"gold":"")+'">'+status+'</span></div>'
    +(item.message?'<p class="mailgift-msg">'+esc(item.message)+'</p>':"")
    +mailRewardsHTML(item)
    +(!adminView&&pending?'<div class="btnrow" style="margin-top:12px"><button class="btn" data-act="mailbox-claim" data-id="'+esc(item.id)+'">🎁 Accepter le cadeau</button></div>':"")
    +'</article>';
}
function renderMailbox(){
  const el=$("page-mailbox");if(!el||!me)return;
  const box=mailboxData();
  const pending=box.items.filter(x=>x.status==="pending");
  const history=box.items.filter(x=>x.status==="claimed");
  let h='<div class="hero"><h1>🔔 Notifications &amp; cadeaux</h1>'
    +'<p>Les cadeaux envoyés par l’équipe Glyphonyx arrivent ici. '
    +'Accepte-les pour recevoir pièces, boosters, cartes ou même le Pass premium gratuit.</p>'
    +'<div class="chiprow"><span class="chip gold">🎁 '+fmt(pending.length)+' à accepter</span>'
    +'<span class="chip">🔴 '+fmt(box.unread)+' non lu'+(box.unread>1?"s":"")+'</span>'
    +'<span class="chip">✅ '+fmt(history.length)+' accepté'+(history.length>1?"s":"")+'</span></div></div>';
  h+='<div class="panel"><h2>🎁 Cadeaux à accepter</h2>';
  h+=pending.length?pending.map(x=>mailGiftHTML(x,false)).join("")
    :'<p class="muted">Aucun cadeau en attente. Quand l’équipe t’en enverra un, il apparaîtra ici avec un badge 🔴.</p>';
  h+='</div><div class="panel"><h2>🧾 Historique des cadeaux reçus</h2>';
  h+=history.length?history.map(x=>mailGiftHTML(x,false)).join("")
    :'<p class="muted">Aucun cadeau accepté pour le moment. Ton historique restera visible ici.</p>';
  h+='</div>';
  el.innerHTML=h;
  renderMailboxBtn();
}
async function markMailboxRead(){
  if(!me||mailboxMarkingRead||!mailboxData().unread)return;
  mailboxMarkingRead=true;
  /* Badge « non lu » éteint tout de suite, serveur en arrière-plan */
  const box=mailboxData();
  (box.items||[]).forEach(x=>{if(x.status!=="claimed")x.read=true;});
  box.unread=0;
  renderMailboxBtn();renderMenu(liveMenuOpen());
  if(currentPage==="mailbox")renderMailbox();
  try{await api("/api/mailbox/read",{});}
  catch(e){/* le badge à accepter reste visible */}
  mailboxMarkingRead=false;
}
async function claimMailboxGift(id,btn){
  return onceAction("mailbox-claim:"+id,async()=>{
    const box=mailboxData();
    const item=(box.items||[]).find(x=>String(x.id)===String(id));
    const snap=item?{status:item.status,read:item.read,claimedAt:item.claimedAt,
      pending:box.pending,unread:box.unread,claimed:box.claimed}:null;
    /* Cadeau marqué accepté tout de suite, badge décrémenté */
    if(item&&item.status==="pending"){
      if(!item.read)box.unread=Math.max(0,(box.unread||0)-1);
      item.status="claimed";item.read=true;item.claimedAt=Date.now();
      box.pending=Math.max(0,(box.pending||0)-1);
      box.claimed=(box.claimed||0)+1;
      renderInstant();
    }else if(btn){btn.disabled=true;btn.textContent="⏳ Réclamation…";}
    const d=await act("/api/mailbox/claim",{id});
    if(!d){
      if(item&&snap){Object.assign(item,{status:snap.status,read:snap.read,claimedAt:snap.claimedAt});
        box.pending=snap.pending;box.unread=snap.unread;box.claimed=snap.claimed;}
      renderInstant();
      return null;
    }
    renderMailbox();
    return d;
  });
}
function renderQuests(){
  if(!me)return;
  const s=S(),m=M();
  const dailyQ=m.quests.filter(q=>!q.weekly),weeklyQ=m.quests.filter(q=>q.weekly);
  let h='<div class="hero"><h1>'+IC.target+' Quêtes</h1>'
    +'<p>Tes quêtes du jour et de la semaine, tes succès et ta saison.</p></div>';
  h+='<div class="panel"><h2>🎯 Mes quêtes</h2>'
    +(dailyQ.length||weeklyQ.length
      ?questsBlock(dailyQ,"☀️ Quêtes du jour")+questsBlock(weeklyQ,"📅 Quêtes de la semaine")
      :'<p class="muted">Aucune quête pour le moment.</p>')
    +'</div>';
  h+='<div class="panel"><h2>🏆 Saison</h2>'
    +'<div class="statgrid">'
    +'<div class="stat"><div class="v">'+fmt(m.season.points||0)+'</div><div class="l">Points de saison</div></div>'
    +'<div class="stat"><div class="v">'+(m.season.rank?"#"+m.season.rank:"—")+'</div><div class="l">Ton rang</div></div>'
    +'<div class="stat"><div class="v">'+fmt(me.score||0)+'</div><div class="l">Score général</div></div>'
    +'</div>'
    +(m.season.endsAt?'<p class="muted">Fin de la saison : <b>'+esc(fmtDate(m.season.endsAt))+'</b> '
      +'(dans <span class="countdown" data-until="'+m.season.endsAt+'">'+fmtCountdown(m.season.endsAt)+'</span>)</p>':"")
    +'<div class="btnrow"><button class="btn alt" data-act="go-arena-tab" data-tab="lb">Voir le classement</button></div>'
    +'</div>';
  const ach=m.achievements;
  const doneCount=ach.filter(a=>a.done).length;
  h+='<div class="panel"><h2>🏅 Succès <span class="muted small">('+doneCount+" / "+ach.length+' débloqués)</span></h2>';
  if(ach.length){
    h+='<div class="progress gold" style="margin-bottom:13px"><i style="width:'
      +Math.round(100*doneCount/ach.length)+'%"></i></div>'
      +'<div class="achgrid">'
      +ach.map(a=>{
          const pct=a.target?clamp(Math.round(100*(a.progress||0)/a.target),0,100):(a.done?100:0);
          return '<div class="ach '+(a.done?"done":"locked")+'">'
            +'<div class="at">'+(a.done?"🏆":"🔒")+" "+esc(a.label)+'</div>'
            +(a.desc?'<div class="small muted" style="margin:4px 0">'+esc(a.desc)+'</div>':"")
            +'<div class="progress" style="margin:8px 0 5px"><i style="width:'+pct+'%"></i></div>'
            +'<div class="small muted">'+fmt(a.progress||0)+" / "+fmt(a.target||0)
            +(a.rewardCoins?' · récompense <b class="yellow">🪙 '+fmt(a.rewardCoins)+'</b>':"")
            +(a.done?' · <b class="green">débloqué !</b>':"")+'</div></div>';
        }).join("")
      +'</div>';
  }else h+='<p class="muted">Les succès arrivent bientôt.</p>';
  h+='</div>';
  $("page-quests").innerHTML=h;
}

/* ---------------- Pass de saison Feu ---------------- */
function passRewardVisual(r){
  if(r.card&&r.card.image)return '<img class="passcard" src="'+esc(avatarImgURL(r.card.image))+'" alt="'+esc(r.card.name||"")+'" loading="lazy" decoding="async" onerror="this.remove()">';
  if(r.title)return '<span class="passicon" aria-hidden="true">'+esc(r.title.icon||"🏷️")+'</span>';
  const pk=(r.packDetails||[])[0];
  if(pk){
    const set=setById[pk.setId]||{};
    return logoImgHTML({name:pk.setName||set.name||pk.setId,logo:pk.logo||set.logo,logoCard:pk.logoCard||set.logoCard},"passpacklogo");
  }
  if(r.coins)return '<span class="passicon" aria-hidden="true">🪙</span>';
  return '<span class="passicon" aria-hidden="true">🎁</span>';
}
function passRewardShort(r){
  const pk=(r.packDetails||[])[0];
  if(r.card)return r.card.name||"Carte spéciale";
  if(r.title)return (r.title.label||"Titre")+(pk?" + Énergie":"");
  if(pk&&r.coins)return fmt(r.coins)+" pièces + booster";
  if(pk)return pk.setName||pk.setId;
  if(r.coins)return fmt(r.coins)+" pièces";
  return r.label||"Récompense";
}
function passRewardHTML(level,track,r){
  if(!r)return '<div class="passreward empty" aria-hidden="true"><span>·</span></div>';
  const premium=track==="premium";
  let btn;
  if(r.claimed)btn='<button class="btn green small passclaim" disabled>✅ Réclamé</button>';
  else if(r.claimable)btn='<button class="btn small passclaim" data-act="pass-claim" data-level="'+level+'" data-track="'+track+'">🎁 Réclamer</button>';
  else if(r.locked&&r.reached)btn='<button class="btn alt small passclaim" data-act="pass-buy">🔒 Premium</button>';
  else if(r.locked)btn='<span class="passstate">🔒 Premium</span>';
  else btn='<span class="passstate">Niveau '+level+'</span>';
  return '<div class="passreward'+(premium?" premium":"")+(r.claimed?" claimed":"")+(r.claimable?" claimable":"")+'" title="'+esc(r.label||"")+'">'
    +'<div class="pvis">'+passRewardVisual(r)+'</div>'
    +'<div class="rl">'+esc(passRewardShort(r))+'</div>'
    +btn+'</div>';
}
function scrollPassTrack(){
  const wrap=document.querySelector("#page-pass .passtrack-wrap");
  if(!wrap||!me||!M().pass)return;
  const lvl=Math.max(1,Math.min(M().pass.maxLevel||50,(M().pass.level||0)+1));
  wrap.scrollLeft=Math.max(0,(lvl-2)*104-12);
}
function renderPass(){
  const el=$("page-pass");if(!el||!me)return;
  const p=M().pass;
  if(!p){el.innerHTML='<div class="hero passhero"><h1>🔥 Pass de saison</h1><p>Le pass arrive très bientôt.</p></div>';return;}
  const season=p.season||{};
  const pct=p.level>=p.maxLevel?100:clamp(Math.round(100*(p.pointsInLevel||0)/(p.pointsPerLevel||100)),0,100);
  const claimableQuests=p.quests.filter(q=>q.claimable).length;
  const claimableRewards=p.levels.reduce((a,l)=>a+(l.free&&l.free.claimable?1:0)+(l.premium&&l.premium.claimable?1:0),0);
  /* Récompenses récupérables une fois les points des quêtes terminées
     ajoutés : c'est ce que « Tout récupérer » ramassera en un clic. */
  const pointsAfterQuests=p.points+p.quests.filter(q=>q.claimable).reduce((a,q)=>a+(q.points||100),0);
  const claimableAllRewards=p.levels.reduce((a,l)=>a
    +(l.free&&!l.free.claimed&&!l.free.locked&&pointsAfterQuests>=l.pointsRequired?1:0)
    +(l.premium&&!l.premium.claimed&&!l.premium.locked&&pointsAfterQuests>=l.pointsRequired?1:0),0);
  const oldTrack=el.querySelector(".passtrack-wrap");
  const oldScroll=oldTrack?oldTrack.scrollLeft:null;
  let h='<div class="hero passhero"><h1>🔥 '+esc(season.name||"Pass de saison")+'</h1>'
    +'<p>50 niveaux, 1 niveau = 100 points. Chaque quête de pass terminée et réclamée rapporte <b>+100 points</b>. '
    +'Première récompense premium : <b>Salamèche Illustration rare</b>, niveau 50 : <b>Dracaufeu-ex Hyper rare</b> !</p>'
    +'<div class="chiprow">'
    +'<span class="chip">📅 Du '+esc(fmtDate(season.startAt))+' au '+esc(fmtDate((season.endAt||0)-1))+'</span>'
    +(season.endAt?'<span class="chip gold">⏳ Encore <span class="countdown" data-until="'+season.endAt+'">'+fmtCountdown(season.endAt)+'</span></span>':"")
    +(season.temporary?'<span class="chip">Premier pass temporaire, ensuite du 1er à la fin de chaque mois</span>':"")
    +'</div></div>';
  h+='<div class="panel"><h2>⭐ Ton niveau : '+fmt(p.level)+' / '+fmt(p.maxLevel)+'</h2>'
    +'<div class="progress gold" style="margin:8px 0"><i style="width:'+pct+'%"></i></div>'
    +'<p class="muted" style="margin:0"><b class="yellow">'+fmt(p.points)+' points</b>'
    +(p.level>=p.maxLevel?' — niveau maximum atteint, bravo ! 🎉'
      :' · encore '+fmt((p.pointsPerLevel||100)-(p.pointsInLevel||0))+' points pour le niveau '+(p.level+1))
    +'</p>'
    +(claimableQuests||claimableAllRewards
      ?'<p><b class="yellow">🎁 À réclamer : '+fmt(claimableQuests)+' quête(s) et '+fmt(claimableAllRewards)+' récompense(s) !</b></p>'
       +'<div class="btnrow"><button class="btn" data-act="pass-claim-all">🎁 Tout récupérer ('+fmt(claimableQuests+claimableAllRewards)+')</button></div>':"")
    +(p.premium
      ?'<p><b class="green">🔥 Pass premium actif</b> — toutes les récompenses premium atteintes sont réclamables.</p>'
      :'<div class="btnrow"><button class="btn" data-act="pass-buy">🔥 Acheter le Pass premium — '+fmt(p.price)+' pièces</button></div>'
       +'<p class="small muted">Tu as '+fmt(S().coins)+' pièces. Le premium débloque les 50 récompenses premium : '
       +'Salamèche AR, titres feu, boosters rares, Dracaufeu-ex Hyper rare au niveau 50. '
       +'Les récompenses des niveaux déjà atteints deviennent réclamables tout de suite.</p>')
    +'</div>';
  const claimedQuests=p.quests.filter(q=>q.claimed).length;
  h+='<div class="panel"><button class="passquest-head" data-act="pass-quests-toggle" aria-expanded="'+(passQuestsOpen?"true":"false")+'">'
    +'<h2>🎯 Quêtes du pass ('+fmt(p.quests.length)+')</h2>'
    +(claimableQuests?'<span class="passquest-badge">🎁 '+fmt(claimableQuests)+' à réclamer</span>'
      :'<span class="small muted">'+fmt(claimedQuests)+' / '+fmt(p.quests.length)+' réclamées</span>')
    +'<span class="passquest-chev" aria-hidden="true">▸</span></button>'
    +'<div class="passquest-body"'+(passQuestsOpen?"":' style="display:none"')+'>'
    +'<p class="muted">15 quêtes au lancement, puis <b>20 nouvelles chaque dimanche à 9 h</b>.'
    +(p.nextBatchAt?' Prochaines quêtes dans <span class="countdown" data-until="'+p.nextBatchAt+'">'+fmtCountdown(p.nextBatchAt)+'</span>.':"")
    +'</p>';
  if(p.quests.length){
    h+=p.quests.map(q=>{
      const qp=q.target?clamp(Math.round(100*(q.progress||0)/q.target),0,100):0;
      return '<div class="quest passquest'+(q.claimed?" done":"")+'">'
        +'<span style="font-size:1.35rem">'+(q.claimed?"✅":q.claimable?"🎁":"🔥")+'</span>'
        +'<div class="grow"><b>'+esc(q.label)+'</b> <span class="diff '+esc(q.difficulty||"")+'">'+esc(q.difficulty||"")+'</span>'
        +'<div class="progress gold" style="margin:6px 0 4px"><i style="width:'+qp+'%"></i></div>'
        +'<span class="small muted">'+fmt(q.progress||0)+" / "+fmt(q.target)
        +(q.claimed?" — points réclamés !":q.claimable?" — terminée !":"")+'</span></div>'
        +(q.claimed?'<div class="reward">✅ +100</div>'
          :q.claimable?'<button class="btn small" data-act="pass-quest-claim" data-quest="'+esc(q.id)+'">+100 points</button>'
          :'<div class="reward">+100 pts</div>')
        +'</div>';
    }).join("");
  }else h+='<p class="muted">Aucune quête disponible pour le moment.</p>';
  h+='</div></div>';
  h+='<div class="panel"><h2>🎁 Récompenses des 50 niveaux</h2>'
    +'<div class="passlegend"><span class="lg-premium">🔥 Premium en haut</span>'
    +'<span>🎁 Gratuit en bas, tous les deux niveaux</span>'
    +'<span class="muted">👉 Fais défiler sur le côté</span></div>'
    +'<div class="passtrack-wrap"><div class="passtrack">'
    +p.levels.map(l=>{
      const seg=clamp((p.points-(l.level-1)*(p.pointsPerLevel||100)),0,p.pointsPerLevel||100);
      const segPct=Math.round(100*seg/(p.pointsPerLevel||100));
      const reached=p.level>=l.level;
      return '<div class="passcol'+(p.level+1===l.level?" current":"")+'">'
        +passRewardHTML(l.level,"premium",l.premium)
        +'<div class="passrail"><span class="passrail-bg"></span>'
        +'<span class="passrail-fill" style="width:calc('+(segPct/100)+' * (100% + 8px))"></span>'
        +'<span class="passnode'+(reached?" reached":"")+'" title="Niveau '+l.level+' · '+fmt(l.pointsRequired)+' pts">'+l.level+'</span></div>'
        +passRewardHTML(l.level,"free",l.free)
        +'</div>';
    }).join("")
    +'</div></div></div>';
  el.innerHTML=h;
  const track=el.querySelector(".passtrack-wrap");
  if(track){
    if(oldScroll!==null)track.scrollLeft=oldScroll;
    else if(currentPage==="pass")scrollPassTrack();
  }
}

/* ---------------- Glyphonyx+ (test admins / déblocage ADM) ---------------- */
function plusCustomHTML(){
  const st=myPlusStyle()||{chatColor:"#ffcb05",frame:"crown"};
  const preview='<div class="chatmsg plus me" style="max-width:520px">'+myAvatarHTML("avatar-xs")
    +'<div class="bubble" style="--plus-chat:'+st.chatColor+'"><div class="who">'+myNameHTML()+myPlusBadgeHTML()+'</div>'
    +'Aperçu de ta bulle de chat ✨</div></div>';
  return '<div class="panel plus-profile-frame"><h2>🎨 Ta personnalisation Glyphonyx+</h2>'
    +'<p class="muted">Visible par les autres joueurs dans le chat, les classements, les amis et ton profil.</p>'
    +'<h3>💬 Couleur du fond de tes bulles de chat</h3>'+preview
    +'<div class="pluscolorgrid">'+PLUS_CHAT_PRESETS.map(c=>
      '<button type="button" class="pluscolor'+(st.chatColor===c[0]?" on":"")+'" data-act="plus-chat-color" data-color="'+c[0]+'" '
      +'style="background:'+c[0]+'" title="'+esc(c[1])+'" aria-label="Bulle '+esc(c[1])+'"></button>').join("")+'</div>'
    +'<div class="pluscustomcolor"><label for="plusChatColor"><b>Ou ta propre couleur :</b></label>'
    +'<input type="color" id="plusChatColor" value="'+st.chatColor+'" aria-label="Couleur personnalisée des bulles de chat">'
    +'<button class="btn alt" data-act="plus-chat-color-custom">Appliquer cette couleur</button></div>'
    +'<h3 style="margin-top:22px">🖼️ Cadre autour de ta photo de profil</h3>'
    +'<div class="plusframegrid">'+PLUS_FRAMES.map(f=>
      '<button type="button" class="plusframepick'+(st.frame===f.id?" on":"")+'" data-act="plus-frame" data-frame="'+f.id+'" '
      +'aria-label="Cadre '+esc(f.label)+'">'
      +avatarHTML({avatar:S().avatar,displayName:displayName(),username:me&&me.username,glyphonyxPlus:true,
        plusStyle:{chatColor:st.chatColor,frame:f.id}},"avatar-md",displayName())
      +'<span>'+f.icon+' '+esc(f.label)+'</span></button>').join("")+'</div></div>';
}
function renderPlus(){
  const el=$("page-plus");if(!el||!me)return;
  if(!plusAccess()){
    el.innerHTML='<div class="hero plushero"><h1>'+IC.crown+' Glyphonyx+</h1>'
      +'<p style="font-size:1.2rem;font-weight:900">🔒 Bientôt...</p></div>';
    return;
  }
  const g=plusInfo()||{};
  const daily=g.daily||{coins:500,packCount:1,available:true,claimed:false};
  const weekly=g.weekly||{coins:2500,packCount:2,giftSent:false};
  const plusPass=g.pass||{points:1000,granted:false,premiumActive:false,seasonName:""};
  const status=g.adminAccess&&!g.granted
    ?"Accès direct admin — avantages actifs en test."
    :"Accès test débloqué par l’administration du jeu — avantages actifs.";
  const weeklyItem=((M().mailbox&&M().mailbox.items)||[])
    .find(x=>x&&x.source==="glyphonyxPlusWeekly"&&(!weekly.week||x.week===weekly.week));
  const weeklyState=weeklyItem&&weeklyItem.status==="claimed"
    ?"✅ Cadeau de cette semaine déjà accepté. Le prochain arrivera la semaine prochaine."
    :weeklyItem
      ?"🎁 Ton cadeau de cette semaine t’attend dans ta boîte notifications & cadeaux : accepte-le là-bas."
      :"🎁 Ton cadeau de cette semaine arrive dans ta boîte notifications & cadeaux.";
  /* Tableau comparatif fixe : [avantage, sans Glyphonyx+, avec Glyphonyx+] */
  const perks=[
    ["👑 Badge","Aucun badge","Badge 👑+ à côté de ton pseudo, profil, classements et chat"],
    ["✨ Pseudo","Blanc (sans grade spécial)","Jaune brillant animé partout, chat compris (bleu animé pour les admins)"],
    ["💬 Chat","Bulle normale","Bulle à la couleur de ton choix, chat du jeu et de guilde"],
    ["🖼️ Cadre de profil","Aucun cadre","Cadre exclusif au choix autour de ta photo de profil, vu par les autres"],
    ["🎴 Booster du jour","—","1 booster au hasard à récupérer chaque jour"],
    ["🪙 Pièces du jour","—","+"+fmt(daily.coins||500)+" pièces chaque jour, en plus du quotidien normal"],
    ["🎁 Cadeau de la semaine","—","+"+fmt(weekly.coins||2500)+" pièces et "+fmt(weekly.packCount||2)+" boosters chaque semaine dans ta boîte cadeaux"],
    ["🔥 Pass de saison","Pass premium : 50 000 pièces","Pass premium GRATUIT + "+fmt(plusPass.points||1000)+" points de pass offerts, chaque saison (pass déjà payé : 50 000 pièces remboursées)"],
    ["🌈 Chances shiny","Chances normales","<b>+20 % de chances shiny</b> (Chromatique) dans les boosters, cumulable avec le week-end ×2"],
    ["🏷️ Boutique","Prix normaux","<b>−10 % sur tous les boosters</b>, cumulable avec les promos du week-end"]
  ];
  el.innerHTML='<div class="hero plushero"><h1>'+IC.crown+' Glyphonyx+</h1>'
    +'<p><b>Version test active</b> — aucun paiement, rien à acheter pour le moment.</p>'
    +'<div class="chiprow"><span class="chip gold">👑 TEST ACTIF</span>'
    +'<span class="chip">'+esc(status)+'</span></div>'
    +'<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:14px">'
    +myAvatarHTML("avatar-lg")
    +'<div style="font-size:1.45rem;font-weight:900;overflow-wrap:anywhere">'+myNameHTML()+myPlusBadgeHTML()+'</div></div></div>'
    +'<div class="panel plus-profile-frame"><h2>🎁 Tes récompenses Glyphonyx+</h2>'
    +'<h3>👑 Récompense du jour</h3>'
    +(daily.claimed
      ?'<p class="muted">✅ Déjà récupérée aujourd’hui'
        +(daily.set&&daily.set.name?' : +'+fmt(daily.coins||500)+' pièces et 1 booster '+esc(daily.set.name):"")
        +'. Reviens demain pour la prochaine !</p>'
        +'<div class="btnrow"><button class="btn" disabled>✅ Récupérée aujourd’hui</button></div>'
      :'<p class="muted">+'+fmt(daily.coins||500)+' pièces et 1 booster au hasard, une fois par jour.</p>'
        +'<div class="btnrow"><button class="btn" data-act="plus-claim-daily">👑 Récupérer +'
        +fmt(daily.coins||500)+' pièces et 1 booster</button></div>')
    +'<h3 style="margin-top:20px">🎁 Récompense de la semaine</h3>'
    +'<p class="muted">'+esc(weeklyState)+'<br>+'+fmt(weekly.coins||2500)+' pièces et '
    +fmt(weekly.packCount||2)+' boosters chaque semaine.</p>'
    +'<div class="btnrow"><button class="btn alt" data-act="go" data-page="mailbox">🔔 Ouvrir ma boîte cadeaux</button></div>'
    +'<h3 style="margin-top:20px">🔥 Pass premium gratuit</h3>'
    +'<p class="muted">'
    +(plusPass.granted
      ?'✅ Pass premium offert et +'+fmt(plusPass.points||1000)+' points de pass gratuits déjà ajoutés pour cette saison'
        +(plusPass.refundCoins?' — et tes '+fmt(plusPass.refundCoins)+' pièces du pass déjà payé t’ont été remboursées':'')
        +(plusPass.seasonName?' ('+esc(plusPass.seasonName)+')':'')+'. Tu n’as rien à payer : récupère tes récompenses premium dans le pass !'
      :'🔥 Ton Pass premium gratuit et tes +'+fmt(plusPass.points||1000)+' points de pass arrivent automatiquement, une fois par saison. Si tu avais déjà payé le pass, tes 50 000 pièces te sont remboursées et les points sont quand même ajoutés.')
    +'</p>'
    +'<div class="btnrow"><button class="btn alt" data-act="go" data-page="pass">🔥 Ouvrir le Pass de saison</button></div>'
    +'</div>'
    +plusCustomHTML()
    +'<div class="panel"><h2>✨ Avantages Glyphonyx+ : avec ou sans</h2>'
    +'<p class="muted">Tous ces avantages sont actifs pour les admins et les joueurs débloqués en test. Aucun prix n’est fixé.</p>'
    +'<div class="plustablewrap"><table class="plustable">'
    +'<thead><tr><th>Avantage</th><th>Sans Glyphonyx+</th><th>👑 Avec Glyphonyx+</th></tr></thead>'
    +'<tbody>'+perks.map(x=>'<tr><td>'+esc(x[0])+'</td><td class="without">'+x[1]+'</td><td class="with">✅ '+x[2]+'</td></tr>').join("")+'</tbody>'
    +'</table></div>'
    +'<p class="small muted" style="margin-top:14px">Pour les autres joueurs, l’onglet reste bloqué avec « Bientôt... ». '
    +'Un joueur ne peut être débloqué que depuis le panneau ADM.</p></div>';
}

/* ---------------- Paramètres ---------------- */
function renderSettings(){
  if(!me)return;
  const s=S(),vm=viewMode();
  let h='<div class="hero"><h1>'+IC.gear+' Paramètres</h1><p>Ton affichage, ton nom et ton compte.</p></div>';
  h+='<div class="panel"><h2>Nom affiché</h2>'
    +'<p class="muted small">C’est le nom que les autres joueurs voient. Ton pseudo de connexion reste @'
    +esc(me.username)+'.</p>'
    +'<div class="searchbar"><input type="text" id="displayName" maxlength="30" value="'
    +esc(s.displayName||"")+'" placeholder="'+esc(me.username)+'">'
    +'<button class="btn alt" data-act="save-name">Enregistrer</button></div></div>';
  h+='<div class="panel"><h2>Affichage</h2>'
    +'<label class="f">Mode d’affichage</label>'
    +'<div class="quickrow">'
    +'<button class="quick'+(vm==="mobile"?" on":"")+'" data-act="set-view" data-view="mobile">Mobile</button>'
    +'<button class="quick'+(vm==="desktop"?" on":"")+'" data-act="set-view" data-view="desktop">Ordinateur</button>'
    +'</div>'
    +'<div class="btnrow">'
    +'<button class="btn alt" data-act="fullscreen" aria-pressed="'+(isFullscreen()?"true":"false")+'">'+FS_ENTER+' <span class="fs-label">'
    +(isFullscreen()?"Quitter le plein écran":"Plein écran")+'</span></button>'
    +'</div>'
    +'<p class="muted small">Le plein écran cache les barres du navigateur. '
    +'Appuie à nouveau sur le bouton (ou Échap sur ordinateur) pour sortir.</p>'
    +'<div class="btnrow">'
    +'<button class="btn alt" data-act="tutorial">'+(s.tutorialRewardClaimed?"Relancer le tutoriel":"🎓 Faire le tutoriel (+1 booster 30e Anniversaire)")+'</button>'
    +'</div></div>';
  const music=window.GlyphonyxMusic?window.GlyphonyxMusic.getState():{enabled:true,buttonVisible:true,volume:35,trackTitle:"Playlist de Noël",playing:false};
  h+='<div class="panel"><h2>🎄 Musique Pokémon</h2>'
    +'<p class="muted small">Chanson actuelle : <b>'+esc(music.trackTitle)+'</b>'
    +(music.playing?' · en lecture':'')+'</p>'
    +'<div class="btnrow" style="margin-top:0"><button class="btn alt" data-act="music-next">⏭️ Changer de chanson</button></div>'
    +'<label class="f">Musique</label><div class="quickrow">'
    +'<button class="quick'+(music.enabled?" on":"")+'" data-act="music-on">Activée</button>'
    +'<button class="quick'+(!music.enabled?" on":"")+'" data-act="music-off">Coupée</button></div>'
    +'<p class="muted small">Couper la musique enlève aussi le bouton flottant.</p>'
    +'<label class="f">Bouton flottant</label><div class="quickrow">'
    +'<button class="quick'+(music.buttonVisible?" on":"")+'" data-act="music-button-show">Affiché</button>'
    +'<button class="quick'+(!music.buttonVisible?" on":"")+'" data-act="music-button-hide">Masqué</button></div>'
    +'<p class="muted small">Masquer seulement le bouton laisse la musique continuer.</p>'
    +'<label class="f" for="musicVolume">Volume</label>'
    +'<div class="music-volume"><span aria-hidden="true">🔈</span>'
    +'<input type="range" id="musicVolume" min="0" max="100" step="1" value="'+music.volume+'" aria-label="Volume de la musique">'
    +'<output id="musicVolumeValue" for="musicVolume">'+music.volume+' %</output></div>'
    +'<p class="muted small">Playlist : GOTCHA Pokémon (Pokémon Kids TV, YouTube), '
    +'Pokémon ! Attrapez-les tous ! générique FR saison 1 (Pokémon-France, YouTube), '
    +'Deck the Halls, Douce nuit, We Wish You a Merry Christmas, Oh Christmas Tree et '
    +'Christmas Theme 2. « Douce nuit » et « Oh Christmas Tree » : Kevin MacLeod '
    +'(incompetech.com), licence CC BY ; « We Wish You a Merry Christmas » : music by '
    +'audionautix.com (Jason Shaw), licence CC BY 3.0 ; « Christmas Theme 2 » : '
    +'Alexander Nakarada, licence CC BY 4.0 ; « Deck the Halls » du domaine public. '
    +'Enregistrements via Wikimedia Commons.</p>'
    +'</div>';
  const authState=(s.auth&&typeof s.auth==="object")?s.auth:{};
  h+='<div class="panel"><h2>🔐 Compte et connexion</h2>'
    +'<p class="muted small">E-mail : <b>'+(authState.email?esc(authState.email)+(authState.emailVerifiedAt?" ✅ vérifié":" ✅ lié"):"non lié")+'</b><br>'
    +'Discord : <b>'+(authState.discordId?"lié"+(authState.discordUsername?" ("+esc(authState.discordUsername)+")":"")+" ✅":"non lié")+'</b></p>'
    +(!authState.email
      ?'<label class="f" for="linkEmail">Lier ton e-mail</label>'
        +'<div class="searchbar"><input type="email" id="linkEmail" autocomplete="email" placeholder="📧 Ton adresse e-mail">'
        +''+(authConfig.emailVerified?'<button class="btn alt" data-act="auth-link-email-code">📧 Recevoir le code</button>':'')+'</div>'
        +'<div class="searchbar" style="margin-top:8px">'
        +(authConfig.emailVerified?'<input type="text" id="linkEmailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Code à 6 chiffres (si reçu)">':'<input type="hidden" id="linkEmailCode" value="">')
        +'<button class="btn" data-act="auth-link-email">Lier mon mail</button></div>'
      :"")
    +(!authState.discordId&&authConfig.discord
      ?'<div class="btnrow"><button class="btn discordbtn" id="linkDiscordBtn" data-act="auth-link-discord">💬 Lier mon Discord</button></div>'
      :"")
    +(authState.hasPassword===false
      ?'<label class="f" for="setPassword">Définir un mot de passe</label>'
        +'<p class="muted small">Ton compte a été créé avec Discord. Ajoute un mot de passe pour pouvoir aussi te connecter avec ton pseudo ou ton e-mail.</p>'
        +'<div class="searchbar"><input type="password" id="setPassword" autocomplete="new-password" placeholder="🔒 Nouveau mot de passe">'
        +'<button class="btn alt" data-act="auth-set-password">Enregistrer</button></div>'
      :"")
    +'</div>';
  h+='<div class="panel"><h2>Compte</h2>'
    +'<div class="btnrow" style="margin-top:0">'
    +'<button class="btn ghost" data-act="logout">Se déconnecter</button></div>'
    +'<h3 style="margin-top:22px">Administration</h3>'
    +'<div class="btnrow" style="margin-top:4px"><button class="btn alt" data-act="adm-open">Panneau ADM</button></div>'
    +'<h3 style="margin-top:22px;color:#ff8a9a">Zone dangereuse</h3>'
    +'<p class="muted small">Réinitialiser le compte efface ta collection, tes pièces et ta progression. '
    +'Ton mot de passe te sera demandé.</p>'
    +'<div class="btnrow" style="margin-top:4px"><button class="btn danger" data-act="reset-open">Réinitialiser mon compte</button></div>'
    +'</div>';
  $("page-settings").innerHTML=h;
}

/* ---------------- Profil public ---------------- */
async function openPlayerProfile(username){
  if(!username)return;
  closeMenu();
  openModal('<h2>Profil du joueur</h2><p class="muted">⏳ Chargement du profil de <b>'
    +esc(username)+'</b>…</p>');
  try{
    const d=await api("/api/player?username="+encodeURIComponent(username));
    const pl=d.player||d;
    publicPlayer=pl;
    [...(pl.wishlist||[]),...(pl.team||[]),...(pl.collection||[])].forEach(c=>{
      if(c&&c.id)cardCache[c.id]=c;});
    renderPublicProfile(pl);
  }catch(e){
    openModal('<h2>Profil du joueur</h2>'
      +'<div class="socialerr">Impossible de charger ce profil : '+esc(e.message)+'</div>'
      +'<div class="btnrow"><button class="btn ghost" data-act="close-modal">Fermer</button></div>');
  }
}
function renderPublicProfile(pl){
  const guild=typeof pl.guild==="object"?(pl.guild&&pl.guild.name):pl.guild;
  const seasonPts=(pl.season&&typeof pl.season==="object")?(pl.season.points||0):(pl.season||0);
  let best=null,bestScore=0;
  if(pl.bestPull){
    if(pl.bestPull.card){best=typeof pl.bestPull.card==="object"?pl.bestPull.card:{id:pl.bestPull.card,name:String(pl.bestPull.card)};bestScore=pl.bestPull.score||0;}
    else if(pl.bestPull.id)best=pl.bestPull;
  }
  if(best&&best.id)cardCache[best.id]=best;
  const wish=Array.isArray(pl.wishlist)?pl.wishlist:[];
  const team=Array.isArray(pl.team)?pl.team:[];
  let h='<div class="pub-banner '+(isPlusPlayer(pl)?"plus-profile-frame":"")+'" style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;padding:14px;'+frameBgStyle()+'">'
    +avatarHTML(pl,"avatar-lg")
    +'<div style="flex:1;min-width:0">'
    +'<div style="font-size:1.5rem;font-weight:900;overflow-wrap:anywhere">'+adminNameHTML(pl)+titleBadgeHTML(pl)+passBadgeHTML(pl)+plusBadgeHTML(pl)+'</div>'
    +'<div class="muted">@'+esc(pl.username||"")+(pl.grade?' · 🏅 '+esc(pl.grade):"")
    +(guild?' · <button class="namebtn" data-act="guild-open" data-name="'+esc(guild)+'">'
        +esc((pl.guildMotif&&pl.guildMotif.icon)||"🛡️")+" "+esc(guild)+'</button>'
        +(pl.guildRole&&pl.guildRole!=="member"?" "+guildRoleChip(pl.guildRole):""):"")+'</div>'
    +'<div style="margin-top:5px">'+statusHTML(pl)+'</div>'
    +'</div></div>'
    +'<div class="statgrid" style="margin-top:16px">'
    +'<div class="stat"><div class="v">'+fmt(pl.cards||0)+'</div><div class="l">Cartes différentes</div></div>'
    +(pl.total!==undefined?'<div class="stat"><div class="v">'+fmt(pl.total)+'</div><div class="l">Cartes au total</div></div>':"")
    +'<div class="stat"><div class="v">'+fmt(pl.score||0)+'</div><div class="l">Score général</div></div>'
    +'<div class="stat"><div class="v">'+fmt(seasonPts)+'</div><div class="l">Points de saison</div></div>'
    +'</div>'
    +'<div class="profile-actions">'
    +(pl.username===me.username?'<span class="chip gold">👑 C’est toi — voici ton profil public</span>'
      :pl.isFriend?'<span class="chip gold">✓ Vous êtes amis</span>'
      :pl.friendPending?'<button class="btn ghost" disabled>⏳ Demande d’ami en attente</button>'
      :friendStateBtn(pl))
    +(pl.username===me.username?''
      :'<button class="btn alt" data-act="public-trade" data-username="'+esc(pl.username)+'">🔁 Proposer un échange</button>'
      +'<button class="btn" data-act="public-challenge" data-username="'+esc(pl.username)+'">⚔️ Défier en PvP</button>'
      +((pl.isFriend||isFriendUser(pl.username))?'<button class="btn danger" data-act="friend-remove" data-username="'+esc(pl.username)+'">Retirer l’ami</button>':""))
    +'</div>';
  if(best){
    h+='<h3>🌟 Son plus beau tirage</h3><div class="detail-flex">'
      +'<div class="bigimg" style="flex-basis:170px">'
      +'<button class="poke '+rarityClass(best)+'" data-act="card-detail" data-id="'+esc(best.id||"")+'">'
      +cardImgHTML(best)+'<div class="nm">'+esc(best.name||"")+'</div>'
      +'<div class="sub">'+esc(rarityLabel(best))+(best.setName?" · "+esc(best.setName):"")+'</div></button></div>'
      +'<div class="infos"><p style="font-size:1.1rem">✨ <b>'+esc(best.name||"")+'</b></p>'
      +'<div class="kv"><span>Rareté</span><b>'+esc(rarityLabel(best))+'</b></div>'
      +(bestScore?'<div class="kv"><span>Score du tirage</span><b class="yellow">'+fmt(bestScore)+' pts</b></div>':"")
      +'</div></div>';
  }
  if(team.length)
    h+='<h3>🃏 Son équipe</h3><div class="cardgrid">'+team.map(c=>pokeHTML(c)).join("")+'</div>';
  h+='<h3>❤️ Ses souhaits</h3>'
    +(wish.length?'<div class="cardgrid">'+wish.map(c=>pokeHTML(c)).join("")+'</div>'
      :'<p class="muted">Aucune carte dans ses souhaits pour le moment.</p>');
  openModal(h,true);
}
const titleSaveQueue={q:Promise.resolve(),seq:0,confirmed:null};
async function pickTitle(id){
  if(!me||S().title===id)return;
  if(!titleSaveQueue.seq||titleSaveQueue.confirmed===null)
    titleSaveQueue.confirmed=S().title||"none";
  const seq=++titleSaveQueue.seq;
  S().title=id;
  document.querySelectorAll(".titlepick").forEach(b=>{
    const on=b.dataset.title===id;
    b.classList.toggle("on",on);
    if(on)b.disabled=true;
    else if(!b.classList.contains("locked")&&!b.classList.contains("adminonly"))b.disabled=false;
    const st=b.querySelector(".tstate");
    if(st&&on)st.innerHTML='<span class="yellow">✓ Équipé</span>';
    else if(st&&st.textContent.indexOf("Équipé")>=0)st.textContent="Choisir";
  });
  patchProfileChangeDOM();refreshOwnChatMessages();
  titleSaveQueue.q=titleSaveQueue.q.then(async()=>{
    try{
      const d=await api("/api/title",{titleId:id});
      titleSaveQueue.confirmed=(d&&d.title)||id;
      if(d&&d.message)toast(d.message,"success");
    }catch(e){
      if(seq===titleSaveQueue.seq){
        S().title=titleSaveQueue.confirmed;
        if(currentPage==="profile")renderProfile();
        patchProfileChangeDOM();refreshOwnChatMessages();
        toast(e.message,"error");
      }
    }
  });
  return titleSaveQueue.q;
}
function titlesHTML(){
  const list=titleList();
  if(!list.length)return "";
  const cur=myTitle();
  let h='<h3>🏷️ Choisis ton titre</h3>'
    +'<p class="small muted" style="margin:0">Ton titre s’affiche à côté de ton pseudo partout : '
    +'en haut, classement, amis et profils. Débloque-en en avançant dans le jeu !'
    +(cur?' Titre actuel : <b>'+esc(cur.icon||"")+" "+esc(cur.label)+'</b>.'
      :' Tu n’affiches aucun titre pour le moment.')+'</p>'
    +'<div class="titlegrid">';
  h+=list.map(t=>{
    const locked=!t.unlocked;
    const pct=(t.target&&t.progress!==null&&t.progress!==undefined)
      ?Math.max(0,Math.min(100,Math.round(t.progress/t.target*100))):0;
    const state=t.selected?'<span class="yellow">✓ Équipé</span>'
      :t.adminOnly?'🔒<br>Réservé<br>ADM'
      :locked?'🔒<br>Verrouillé'
      :'Choisir';
    return '<button class="titlepick'+(t.selected?" on":"")+(locked?" locked":"")
      +(t.adminOnly?" adminonly":"")+'" data-act="title-pick" data-title="'+esc(t.id)+'"'
      +((locked||t.selected)?" disabled":"")
      +' aria-label="Titre '+esc(t.label)+(locked?" (verrouillé)":"")+'">'
      +'<span class="tic">'+esc(t.icon||"🏷️")+'</span>'
      +'<span class="grow"><span class="tn">'+esc(t.label)+'</span>'
      +'<span class="tc" style="display:block">'+esc(t.category||"")
      +(t.condition?" · "+esc(t.condition):"")
      +(!t.adminOnly&&t.target?' ('+fmt(t.current||0)+" / "+fmt(t.target)
        +(t.unit?" "+esc(t.unit):"")+')':"")
      +'</span>'
      +(!t.adminOnly&&t.target?'<span class="tprog" style="display:block"><i style="width:'+pct+'%"></i></span>':"")
      +'</span><span class="tstate">'+state+'</span></button>';
  }).join("");
  return h+'</div>';
}
/* Avatar / personnalisation Glyphonyx+ : application locale immédiate,
   sauvegarde serveur en arrière-plan (file séquentielle si clics rapides),
   aucun rechargement complet. En cas d'échec du dernier changement, on
   revient au dernier état confirmé par le serveur. */
let profileChangeSeq=0;
let confirmedProfile=null;
let profileSaveRunning=false;
const profileSavePending=new Map(); /* path -> dernier changement seulement */
function profileSnapshot(){
  const st=myPlusStyle();
  return {avatar:S().avatar||"",chatColor:st?st.chatColor:null,frame:st?st.frame:null};
}
function applyProfileSnapshot(snap){
  if(!snap||!me)return;
  S().avatar=snap.avatar;
  if(snap.chatColor&&snap.frame){
    if(S().glyphonyxPlus&&typeof S().glyphonyxPlus==="object"){
      S().glyphonyxPlus.chatColor=snap.chatColor;S().glyphonyxPlus.frame=snap.frame;
    }
    const g=plusInfo();
    if(g){g.style={chatColor:snap.chatColor,frame:snap.frame};g.chatColor=snap.chatColor;g.frame=snap.frame;}
  }
}
/* Patch DOM chirurgical : anneaux, boutons .on, bulles, en-tête.
   Aucune reconstruction de page, aucune image recréée (sauf la nouvelle
   PDP, déjà affichée dans la grille donc en cache) : le paint suit le
   clic immédiatement, même sur mobile. */
function patchProfileChangeDOM(){
  if(!me)return;
  const st=myPlusStyle();
  const rings=new Set();
  document.querySelectorAll("[data-own-avatar],#hAvatar,.menu-me .avatar-ring")
    .forEach(r=>rings.add(r));
  rings.forEach(r=>patchAvatarRing(r));
  /* Aperçus de cadres : seule l'image suit, chaque cadre garde le sien */
  document.querySelectorAll(".plusframepick .avatar-ring")
    .forEach(r=>patchAvatarRing(r,true));
  document.querySelectorAll(".avatarpick")
    .forEach(b=>b.classList.toggle("on",b.dataset.avatar===S().avatar));
  document.querySelectorAll(".pluscolor")
    .forEach(b=>b.classList.toggle("on",!!st&&b.dataset.color===st.chatColor));
  document.querySelectorAll(".plusframepick")
    .forEach(b=>b.classList.toggle("on",!!st&&b.dataset.frame===st.frame));
  const colorInp=$("plusChatColor");
  if(colorInp&&st&&colorInp.value!==st.chatColor)colorInp.value=st.chatColor;
  const hw=$("hWho");
  if(hw){hw.textContent=displayName();
    hw.classList.toggle("admin-name",isGameAdmin({username:me.username,gameAdmin:!!(M()&&M().gameAdmin)}));
    hw.classList.toggle("plus-name",plusAccess());}
  const hb=titleBadgeHTML(myTitle())+myPassBadgeHTML()+myPlusBadgeHTML();
  if($("hBadges"))$("hBadges").innerHTML=hb;
  if($("hBadgesRow"))$("hBadgesRow").innerHTML=hb;
  patchOwnChatDOM();
}
function renderProfileChangeLocal(){patchProfileChangeDOM();}
async function runProfileSaves(){
  if(profileSaveRunning)return;
  profileSaveRunning=true;
  const username=me.username;
  while(profileSavePending.size){
    const entries=[...profileSavePending.entries()];
    profileSavePending.clear();
    for(const [path,item] of entries){
      try{
        const d=await api(path,item.body);
        if(!me||me.username!==username){profileSaveRunning=false;return;}
        const saved=Object.assign({},confirmedProfile||item.wanted);
        if(d&&typeof d.avatar==="string")saved.avatar=d.avatar;
        if(d&&d.plusStyle){saved.chatColor=validPlusColor(d.plusStyle.chatColor)||saved.chatColor;
          saved.frame=plusFrameDef(d.plusStyle.frame).id;}
        confirmedProfile=saved;
        if(item.seq===profileChangeSeq&&!profileSavePending.size
           &&JSON.stringify(saved)!==JSON.stringify(profileSnapshot())){
          applyProfileSnapshot(saved);patchProfileChangeDOM();
        }
      }catch(e){
        if(!me||me.username!==username){profileSaveRunning=false;return;}
        if(item.seq===profileChangeSeq&&!profileSavePending.size&&confirmedProfile){
          applyProfileSnapshot(confirmedProfile);patchProfileChangeDOM();
          toast(e.message,"error");
        }
      }
    }
  }
  profileSaveRunning=false;
}
function queueProfileSave(path,body){
  if(!profileSaveRunning&&!profileSavePending.size)
    confirmedProfile=profileSnapshot();
  const seq=++profileChangeSeq;
  /* Fusion : clics rapides = seul le dernier choix part au serveur,
     pas une file de sauvegardes qui s'accumule derrière. */
  profileSavePending.set(path,{body,seq,wanted:profileSnapshot()});
  patchProfileChangeDOM();
  runProfileSaves();
}
function pickAvatar(id){
  if(!me||S().avatar===id)return;
  S().avatar=id;
  queueProfileSave("/api/avatar",{avatar:id});
}
function pickPlusStyle(patch){
  if(!me||!plusAccess())return;
  const cur=myPlusStyle()||{chatColor:"#ffcb05",frame:"crown"};
  const next={chatColor:validPlusColor(patch.chatColor)||cur.chatColor,
    frame:patch.frame?plusFrameDef(patch.frame).id:cur.frame};
  if(next.chatColor===cur.chatColor&&next.frame===cur.frame)return;
  applyProfileSnapshot({avatar:S().avatar,chatColor:next.chatColor,frame:next.frame});
  /* Corps complet du style : la fusion des clics rapides garde le dernier
     état entier, couleur et cadre ne se perdent jamais entre deux clics. */
  queueProfileSave("/api/plus/style",{chatColor:next.chatColor,frame:next.frame});
}

/* ---------------- Profil ---------------- */
/* Bannière décoration en haut du profil : image + avatar seuls,
   aucun texte dedans (cahier des charges 22/12, validé sur TEST). */
function profileBannerHTML(s){
  const d=profileDeco(); if(d==='none')return '';
  return '<div class="profile-banner deco-'+d+'">'
    +'<span class="pb-avatar"><img src="https://glyphonyx.vercel.app/avatar-'+esc(s.avatar||'pikachu')+'-hd-v1.webp" alt="" onerror="this.remove()"></span>'
    +'</div>';
}

function renderProfile(){
  if(!me)return;
  const s=S(),m=M();
  const banner=profileBannerHTML(s);
  let h='<div class="panel'+(plusAccess()?" plus-profile-frame":"")+'">'+banner+'<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center">'
    +(banner?'':myAvatarHTML("avatar-lg"))
    +'<div class="profile-info" style="flex:1;min-width:0">'
    +'<div class="profile-name-row" style="font-size:1.5rem;font-weight:900;overflow-wrap:anywhere">'+myNameHTML()+titleBadgeHTML(myTitle())+myPassBadgeHTML()+myPlusBadgeHTML()+'</div>'
    +'<div class="muted">@'+esc(me.username)+' · 🏅 '+esc(m.grade||"Dresseur")
    +(s.guild?' · <button class="namebtn" data-act="guild-open" data-name="'+esc(s.guild)+'">'
        +esc(guildMotifOf(myGuildInfo()||{}).icon||"🛡️")+" "+esc(s.guild)+'</button>'
        +(myGuildInfo()&&myGuildInfo().myRole&&myGuildInfo().myRole!=="member"?" "+guildRoleChip(myGuildInfo().myRole):""):"")+'</div>'
    +(()=>{const xt=Math.max(0,Number(s.xp ?? me.score)||0);let lv=1;while(50*(lv+1)*lv<=xt)lv++;const cur=xt-50*lv*(lv-1),need=100*lv,pct=Math.max(0,Math.min(100,Math.round(100*cur/need)));
      return '<div class="profile-xp2"><div class="px2-bar"><i style="width:'+pct+'%"></i><b>'+fmt(cur)+' / '+fmt(need)+' XP</b></div><div class="px2-grade">🏅 '+esc(m.grade||"Dresseur")+' · ⭐ Niveau '+lv+'</div></div>';})()
    +'<div style="margin-top:7px"><span class="status on"><i></i>Connecté</span></div>'
    +'</div></div>'
    +'<h3>Choisis ton avatar</h3>'
    +'<p class="small muted" style="margin:0">Il s’affiche dans le menu, les classements, tes amis et le chat de guilde.</p>'
    +'<div class="avatargrid">'
    +avatarList().map(a=>'<button class="avatarpick'+(s.avatar===a.id?" on":"")+'" data-act="avatar-pick" '
        +'data-avatar="'+esc(a.id)+'" aria-label="Avatar '+esc(a.name||a.id)+'">'
        +avatarHTML(a.id,"avatar-md",a.name)
        +'<span class="an">'+(s.avatar===a.id?'✓ ':'')+esc(a.name||a.id)+'</span></button>').join("")
    +'</div>'
    +'<h3>Décoration de la barre profil</h3><div class="framepick">'+[['a','Modèle A Évolitions'],['b','Modèle B Dracaufeu'],['c','Modèle C Pokémon Noël'],['d','Modèle D Bleu nuit et or'],['none','Aucune']].map(f=>'<button class="'+(profileDeco()===f[0]?'on':'')+'" data-act="deco-pick" data-deco="'+f[0]+'">'+(profileDeco()===f[0]?'✓ ':'')+f[1]+(profileDeco()===f[0]?' · actif':'')+'</button>').join('')+'</div>'
    +titlesHTML()
    +'</div>';
  const stats=[
    [IC.coin+" "+fmt(s.coins),"Pièces"],
    [fmt(m.counts.distinct),"Cartes différentes"],
    [fmt(m.counts.total),"Cartes au total"],
    [fmt(s.opened),"Boosters ouverts"],
    [fmt(m.counts.packs),"Boosters en stock"],
    [IC.flame+" "+fmt(s.streak),"Série quotidienne"],
    [fmt(s.duelsWon)+" / "+fmt(s.duelsLost),"Duels gagnés / perdus"],
    [fmt(s.trades),"Échanges"],
    [fmt(s.draws),"Pioches mystères"],
    [fmt(s.questsDone),"Quêtes terminées"],
    [fmt(m.season.points||0),"Points de saison"],
    [fmt(me.score||0),"Score général"]
  ];
  h+='<div class="panel"><h2>Statistiques</h2><div class="statgrid profile-stats">'
    +stats.map(([v,l])=>'<div class="stat"><div class="v">'+v+'</div><div class="l">'+l+'</div></div>').join("")
    +'</div></div>';
  if(m.topPulls.length){
    h+='<div class="panel"><h2>🏆 Les plus beaux tirages</h2><div class="cardgrid">'
      +m.topPulls.slice(0,12).map(tp=>{
          const c=typeof tp.card==="object"&&tp.card?tp.card:{id:tp.card,name:String(tp.card||"Carte")};
          return '<div>'+pokeHTML(c)
            +'<div class="small muted" style="text-align:center;margin-top:4px">par '
            +(tp.username?playerNameBtn({username:tp.username,displayName:tp.displayName||tp.username,avatar:tp.avatar,gameAdmin:tp.gameAdmin===true,glyphonyxPlus:tp.glyphonyxPlus===true,title:tp.title||null,passPremium:tp.passPremium===true}):"")
            +(tp.score?' · <span class="yellow">'+fmt(tp.score)+' pts</span>':"")+'</div></div>';
        }).join("")
      +'</div></div>';
  }
  $("page-profile").innerHTML=h;
}
async function saveDisplayName(){
  const v=$("displayName").value.trim();
  if(v.length<2){toast("Nom affiché : 2 caractères minimum","error");return;}
  const before=S().displayName;
  S().displayName=v;
  renderInstant();refreshOwnChatMessages();
  toast("Nom affiché mis à jour","success");
  try{await api("/api/profile",{displayName:v});backgroundSync("social");}
  catch(e){
    S().displayName=before;
    renderInstant();refreshOwnChatMessages();
    toast(e.message,"error");
  }
}
function openResetModal(){
  openModal('<h2>🗑️ Réinitialiser mon compte</h2>'
    +'<p style="line-height:1.55">⚠️ Cette action efface <b>définitivement</b> ta collection, tes pièces, '
    +'tes boosters et ta progression. Ton pseudo et ton mot de passe restent les mêmes.</p>'
    +((S().auth&&S().auth.hasPassword===false)
      ?'<p class="muted small">Ton compte Discord n’a pas de mot de passe : coche la case ci-dessous pour confirmer.</p>'
      :'<label class="f" for="resetPass">Ton mot de passe pour confirmer</label>'
        +'<input type="password" id="resetPass" style="width:100%" autocomplete="current-password" placeholder="🔒 Mot de passe">')
    +'<label class="f" style="display:flex;gap:9px;align-items:center;color:var(--ink)">'
    +'<input type="checkbox" id="resetCheck" style="width:20px;height:20px"> Je comprends, tout sera effacé.</label>'
    +'<div class="btnrow"><button class="btn danger" data-act="reset-confirm">🗑️ Oui, tout réinitialiser</button>'
    +'<button class="btn ghost" data-act="close-modal">Annuler</button></div>');
}
async function confirmReset(){
  const discordOnly=S().auth&&S().auth.hasPassword===false;
  const pw=discordOnly?"":$("resetPass").value;
  if(!discordOnly&&!pw){toast("Entre ton mot de passe pour confirmer.","error");return;}
  if(!$("resetCheck").checked){toast("Coche la case de confirmation.","error");return;}
  const d=await act("/api/reset",discordOnly?{confirmDiscordReset:true}:{password:pw});
  if(d){
    closeModal();
    coll.cards=null;coll.wishCards=null;coll.album=null;coll.sellPreview=null;
    arena.teamCards=null;arena.offers=null;arena.battle=null;arena.tradePlayer=null;arena.to="";
    loadSocial(true);
    toast("Compte réinitialisé. Nouvelle aventure, "+displayName()+" ! 🌱","gold");
    goPage("home");
  }
}

/* ---------------- Panneau ADM ---------------- */
function openAdm(){
  if(!adm.unlocked){
    openModal('<h2>🔐 Panneau ADM</h2>'
      +'<p class="muted">Entre le code administrateur pour continuer. '
      +'Il est vérifié côté serveur et n’est pas enregistré.</p>'
      +'<label class="f" for="admCode">Code ADM</label>'
      +'<input type="password" id="admCode" style="width:100%" placeholder="🔑 Code secret" autocomplete="off">'
      +'<div class="btnrow"><button class="btn" data-act="adm-verify">🔓 Déverrouiller</button>'
      +'<button class="btn ghost" data-act="close-modal">Annuler</button></div>');
    const inp=$("admCode");
    inp.focus();
    inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();verifyAdm();}});
    return;
  }
  renderAdmPanel();
}
async function verifyAdm(){
  const code=$("admCode").value;
  if(!code){toast("Entre le code ADM.","error");return;}
  try{
    const d=await api("/api/admin/verify",{code});
    if(d&&d.ok===false)throw new Error("Code ADM incorrect.");
    adm.code=code;adm.unlocked=true;if(globalChat.open)renderGlobalChatPanel(true);
    toast("Panneau ADM déverrouillé 🔓","success");
    renderAdmPanel();
  }catch(e){toast(e.message,"error");}
}
function admTargetLabel(){
  return adm.target?('🎁 Destinataire : <b>'+esc(adm.target)+'</b> — les dons ci-dessous iront à ce joueur.')
    :'🎁 Destinataire : <b>moi-même</b> ('+esc(me.username)+') · 🪙 '+fmt(S().coins)+' · 🎒 '+fmt(M().counts.packs)+' boosters';
}
function admPlayersHTML(){
  const list=adm.players||(M().leaderboard||[]);
  if(!list.length)return '<p class="muted small">Aucun joueur trouvé avec ce pseudo.</p>';
  return '<div class="admplayers">'+list.slice(0,12).map(pl=>
    '<button type="button" class="admplayer'+(adm.target===pl.username?" on":"")+'" data-act="adm-target-pick" data-name="'+esc(pl.username)+'">'
    +avatarHTML(pl,"avatar-xs",pl.displayName||pl.username)
    +'<span class="who">'+adminNameHTML(pl,pl.displayName||pl.username)
    +(pl.displayName&&pl.displayName!==pl.username?' <span class="sub">@'+esc(pl.username)+'</span>':"")
    +(pl.online?' <span class="sub">🟢</span>':"")+'</span></button>').join("")+'</div>';
}
async function searchAdmPlayers(){
  const q=adm.target||"";
  try{
    const d=await api("/api/admin",{code:adm.code,action:"players",q});
    adm.players=d.players||[];
  }catch(e){adm.players=null;}
  const el=$("admTargetResults");
  if(el)el.innerHTML=admPlayersHTML();
}
function bindAdmTarget(){
  const inp=$("admTarget");
  if(!inp)return;
  inp.addEventListener("input",()=>{
    adm.target=inp.value.trim();
    const head=document.querySelector(".modal .muted.small");
    if(head)head.innerHTML=admTargetLabel();
    clearTimeout(adm.searchTimer);
    adm.searchTimer=setTimeout(searchAdmPlayers,250);
  });
  if(adm.players===null)searchAdmPlayers();
}
function admBanUntilLabel(x){
  if(!x||!x.until)return "définitif";
  return "jusqu’au "+new Date(x.until).toLocaleString("fr-FR",{timeZone:"Europe/Paris",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}
function admBannedHTML(){
  const list=adm.bannedPlayers;
  if(list===null)return '<p class="muted small">⏳ Chargement des bannis du jeu…</p>';
  if(!list.length)return '<p class="muted small">Aucun joueur banni du jeu.</p>';
  return list.map(x=>'<div class="guildrow"><div class="grow"><b>'+adminNameHTML(x,x.displayName||x.username)+'</b>'
    +(x.displayName&&x.displayName!==x.username?' <span class="faint small">@'+esc(x.username)+'</span>':"")
    +'<div class="small muted">🚫 Banni '+esc(admBanUntilLabel(x))
    +(x.reason?" · Raison : "+esc(x.reason):"")
    +(x.by?" · par "+esc(x.by):"")+'</div></div>'
    +'<button class="btn alt small" data-act="adm-unban" data-username="'+esc(x.username)+'" data-display="'+esc(x.displayName||x.username)+'">✅ Débannir</button></div>').join("");
}
async function loadAdmBanned(){
  try{
    const d=await api("/api/admin",{code:adm.code,action:"bannedPlayers"});
    adm.bannedPlayers=Array.isArray(d.bannedPlayers)?d.bannedPlayers:[];
  }catch(e){adm.bannedPlayers=[];}
  const el=$("admBannedList");if(el)el.innerHTML=admBannedHTML();
}

function admGiftHistoryHTML(){
  const h=adm.giftHistory;
  if(h===null)return '<p class="muted small">⏳ Chargement de l’historique des envois…</p>';
  const items=Array.isArray(h.items)?h.items:[];
  let out='<div class="chiprow"><span class="chip">📬 '+fmt(h.total||items.length)+' envoi'+((h.total||items.length)>1?"s":"")+'</span>'
    +'<span class="chip gold">⏳ '+fmt(h.pending||0)+' en attente</span>'
    +'<span class="chip">🔴 '+fmt(h.unread||0)+' non lu'+((h.unread||0)>1?"s":"")+'</span>'
    +'<span class="chip">✅ '+fmt(h.claimed||0)+' accepté'+((h.claimed||0)>1?"s":"")+'</span></div>';
  if(!items.length)return out+'<p class="muted small">Aucun cadeau envoyé pour le moment.</p>';
  return out+'<div class="mailhistory">'+items.map(x=>mailGiftHTML(x,true)).join("")+'</div>';
}
async function loadAdmGiftHistory(){
  try{
    const d=await api("/api/admin",{code:adm.code,action:"giftHistory"});
    adm.giftHistory=d.giftHistory||{items:[],total:0,pending:0,claimed:0,unread:0};
  }catch(e){adm.giftHistory={items:[],total:0,pending:0,claimed:0,unread:0};}
  const el=$("admGiftHistory");if(el)el.innerHTML=admGiftHistoryHTML();
}
async function admSendGift(btn){
  const audience=($("admGiftAudience")||{}).value==="all"?"all":"one";
  adm.giftAudience=audience;
  const target=(($("admTarget")||{}).value||adm.target||"").trim();
  if(audience==="one")adm.target=target;
  const coins=Math.max(0,parseInt(($("admGiftCoins")||{}).value,10)||0);
  const packQty=Math.max(0,parseInt(($("admGiftPackQty")||{}).value,10)||0);
  const setId=($("admGiftSet")||{}).value||"";
  const cardQty=Math.max(0,parseInt(($("admGiftCardQty")||{}).value,10)||0);
  const includeCard=!!(($("admGiftCardCheck")||{}).checked&&adm.card&&cardQty>0);
  const rewards={
    coins,
    packs:packQty&&setId?[{setId,qty:packQty}]:[],
    cards:includeCard?[{cardId:adm.card.id,qty:cardQty}]:[],
    passPremium:!!(($("admGiftPass")||{}).checked),
    passPoints:Math.max(0,parseInt(($("admGiftPassPoints")||{}).value,10)||0)
  };
  const title=(($("admGiftTitle")||{}).value||"").trim();
  const message=(($("admGiftMessage")||{}).value||"").trim();
  const hasReward=!!(rewards.coins||rewards.packs.length||rewards.cards.length||rewards.passPremium||rewards.passPoints);
  if(!hasReward&&!message){toast("Choisis au moins une récompense ou écris un message.","error");return;}
  const who=audience==="all"?"tous les joueurs":(target||"toi-même");
  const ok=await confirmModal("📬 Envoyer ce cadeau ?",
    "Envoyer ce cadeau à <b>"+esc(who)+"</b> ?<br>Il apparaîtra dans sa boîte notifications et il devra l’accepter pour recevoir les récompenses.",
    "📬 Oui, envoyer");
  if(!ok){renderAdmPanel();return;}
  if(btn){btn.disabled=true;btn.textContent="⏳ Envoi…";}
  const d=await admAction({action:"sendGift",audience,target,title,message,rewards});
  if(d){
    adm.giftHistory=d.giftHistory||adm.giftHistory;
    renderAdmPanel();
  }else if(btn){btn.disabled=false;btn.textContent="📬 Envoyer dans la boîte cadeaux";}
}
function renderAdmPanel(){
  openModal('<h2>🛠️ Panneau ADM</h2>'
    +'<p class="muted small">'+admTargetLabel()+'</p>'
    +'<div class="admgrid">'
    /* Destinataire du don : vide = moi-même */
    +'<div class="admbox wide"><h3>🎁 Donner à un joueur</h3>'
    +'<div class="admtargetrow"><input type="search" id="admTarget" list="admTargetList" autocomplete="off"'
    +' placeholder="👤 Pseudo du joueur… (vide = moi-même)" value="'+esc(adm.target)+'">'
    +'<button class="btn alt small" data-act="adm-target-self">🙋 Moi-même</button></div>'
    +'<datalist id="admTargetList">'+(adm.players||M().leaderboard||[]).map(pl=>'<option value="'+esc(pl.username)+'">'+esc(pl.displayName||pl.username)+'</option>').join("")+'</datalist>'
    +'<div id="admTargetResults">'+admPlayersHTML()+'</div>'
    +'<p class="muted small" style="margin:8px 0 0">Choisis un joueur, puis donne-lui pièces, boosters ou une carte ci-dessous. Laisse vide pour te donner à toi-même.</p></div>'
    /* Boîte notifications / cadeaux : envoi + historique ADM */
    +'<div class="admbox wide"><h3>📬 Boîte notifications &amp; cadeaux</h3>'
    +'<p class="muted small" style="margin:0">Envoie un cadeau au joueur choisi ci-dessus, à toi-même si le champ est vide, ou à tous les joueurs. '
    +'Le joueur reçoit une notification avec badge et doit accepter le cadeau dans sa boîte pour recevoir les récompenses.</p>'
    +'<label class="f" for="admGiftAudience">Destinataire du cadeau</label>'
    +'<select id="admGiftAudience"><option value="one"'+(adm.giftAudience!=="all"?" selected":"")+'>👤 Le joueur choisi ci-dessus (vide = moi-même)</option>'
    +'<option value="all"'+(adm.giftAudience==="all"?" selected":"")+'>🌍 Tous les joueurs</option></select>'
    +'<input type="text" id="admGiftTitle" maxlength="100" placeholder="🎁 Titre du cadeau" value="🎁 Cadeau Glyphonyx">'
    +'<textarea id="admGiftMessage" maxlength="500" rows="3" placeholder="💌 Message pour le joueur (optionnel)"></textarea>'
    +'<label class="f" for="admGiftCoins">🪙 Pièces</label><input type="number" id="admGiftCoins" value="0" min="0" step="100">'
    +'<label class="f" for="admGiftSet">🎒 Booster offert</label>'
    +'<select id="admGiftSet">'+admSets().map(s=>'<option value="'+esc(s.id)+'"'+(s.id===shop.setId?" selected":"")+'>'+esc(s.name)+(s.rare?" ⭐ rare":"")+'</option>').join("")+'</select>'
    +'<input type="number" id="admGiftPackQty" value="0" min="0" placeholder="Quantité de boosters (0 = aucun)">'
    +'<label class="admcheck"><input type="checkbox" id="admGiftPass"> 🔥 Offrir le Pass premium gratuitement</label>'
    +'<label class="f" for="admGiftPassPoints">🔥 Points de pass offerts</label><input type="number" id="admGiftPassPoints" value="0" min="0" step="100">'
    +'<label class="admcheck"><input type="checkbox" id="admGiftCardCheck"'+(adm.card?"":" disabled")+'> 🃏 Inclure la carte choisie ci-dessous'
    +(adm.card?' : <b>'+esc(adm.card.name||adm.card.id)+'</b>':' (cherche et choisis d’abord une carte dans « Carte précise »)')+'</label>'
    +'<input type="number" id="admGiftCardQty" value="1" min="0" placeholder="Quantité de cette carte">'
    +'<div class="btnrow" style="margin-top:8px"><button class="btn" data-act="adm-gift-send">📬 Envoyer dans la boîte cadeaux</button></div>'
    +'<h3 style="margin-top:16px">🧾 Historique des cadeaux envoyés</h3>'
    +'<div class="btnrow" style="margin:0 0 8px"><button class="btn alt small" data-act="adm-gift-history">🔄 Actualiser l’historique</button></div>'
    +'<div id="admGiftHistory">'+admGiftHistoryHTML()+'</div></div>'
    /* Thème global du jeu pour tous les joueurs */
    +'<div class="admbox wide"><h3>🎨 Thème du jeu (tous les joueurs)</h3>'
    +'<p class="muted small" style="margin:0">Choisis la décoration de tout le jeu : fond, chargement, guirlande et couleurs. '
    +'Appliqué tout de suite pour toi, et pour les autres joueurs à leur prochain rafraîchissement. '
    +'Tu peux tester chaque thème puis remettre Noël.</p>'
    +'<div class="admthemerow">'
    +[["noel","🎄 Noël"],["nouvelan","🎆 Nouvel An"],["saintvalentin","💘 Saint-Valentin"],["paques","🐣 Pâques"],["printemps","🌸 Printemps"],["ete","🏖️ Été / Plage"],["rentree","🎒 Rentrée"],["halloween","🎃 Halloween"],["blackfriday","🏷️ Black Friday"],["normal","✨ Normal"]].map(function(o){
        const cur=(document.documentElement.getAttribute("data-theme")||"noel")===o[0];
        return '<button class="btn small'+(cur?" on":"")+'" data-act="adm-theme" data-theme="'+o[0]+'" aria-pressed="'+(cur?"true":"false")+'">'+o[1]+'</button>';
      }).join("")
    +'</div></div>'
    /* Calendrier simulé : tester le cadeau du Nouvel An */
    +'<div class="admbox wide"><h3>📅 Calendrier (test Nouvel An)</h3>'
    +'<p class="muted small" style="margin:0">Avance la date <b>pour ton compte seulement</b> pour tester le cadeau du 1er janvier : '
    +'les autres joueurs restent à la vraie date, et le reste du jeu aussi. '
    +'Attention : un cadeau réclamé pendant le test est réel et ne sera pas redonné le 1er janvier.</p>'
    +'<p class="muted small" style="margin:8px 0 0">Date réelle : <b>'+esc((M().calendar&&M().calendar.realDate)||"")+'</b>'
    +((M().calendar&&M().calendar.simulated)
      ?' · <b class="yellow">Date simulée : '+esc(M().calendar.simulatedDate)+'</b>'
      :' · aucune simulation en cours')+'</p>'
    +'<input type="date" id="admSimDate" value="'+esc((M().calendar&&M().calendar.simulatedDate)||"2027-01-01")+'">'
    +'<div class="btnrow" style="margin-top:6px">'
    +'<button class="btn small" data-act="adm-sim-jan1">🎉 Avancer au 1er janvier</button>'
    +'<button class="btn alt small" data-act="adm-sim-date">📅 Appliquer la date choisie</button>'
    +'<button class="btn ghost small" data-act="adm-sim-clear">↩️ Revenir à la date normale</button>'
    +'</div></div>'
    /* Bannissement du jeu */
    +'<div class="admbox wide"><h3>🚫 Bannir un joueur du jeu</h3>'
    +'<input type="search" id="admBanTarget" autocomplete="off" placeholder="👤 Pseudo du joueur à bannir…" value="'+esc(adm.banTarget||adm.target||"")+'">'
    +'<input type="text" id="admBanReason" maxlength="200" placeholder="📝 Raison (optionnel, visible par le joueur)" value="'+esc(adm.banReason||"")+'">'
    +'<select id="admBanDuration">'
    +[["1","⏰ 1 heure"],["24","⏰ 24 heures"],["168","⏰ 7 jours"],["720","⏰ 30 jours"],["permanent","♾️ Définitif"]]
      .map(o=>'<option value="'+o[0]+'"'+(String(adm.banDuration||"24")===o[0]?" selected":"")+'>'+o[1]+'</option>').join("")
    +'</select>'
    +'<p class="muted small" style="margin:6px 0 0">Le banni ne pourra plus se connecter ni jouer pendant le bannissement. Ses cartes sortiront de l’équipe GDG de sa guilde.</p>'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn danger small" data-act="adm-ban">🚫 Bannir du jeu</button></div>'
    +'<h3 style="margin-top:14px">🚫 Joueurs bannis du jeu</h3>'
    +'<div id="admBannedList">'+admBannedHTML()+'</div></div>'
    /* Pièces */
    +'<div class="admbox"><h3>🪙 Pièces</h3>'
    +'<input type="number" id="admCoins" value="1000" step="100">'
    +'<div class="btnrow" style="margin-top:6px">'
    +'<button class="btn small" data-act="adm-coins" data-sign="1">➕ Ajouter</button>'
    +'<button class="btn alt small" data-act="adm-coins" data-sign="-1">➖ Retirer</button></div></div>'
    /* Boosters */
    +'<div class="admbox"><h3>🎒 Boosters</h3>'
    +'<select id="admSet">'+admSets().map(s=>'<option value="'+esc(s.id)+'"'
        +(s.id===shop.setId?" selected":"")+'>'+esc(s.name)+(s.rare?" ⭐ rare":"")+'</option>').join("")+'</select>'
    +'<input type="number" id="admPackQty" value="10" min="1">'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn small" data-act="adm-packs">➕ Ajouter les boosters</button></div></div>'
    /* Carte précise */
    +'<div class="admbox wide"><h3>🃏 Carte précise</h3>'
    +'<div class="searchbar"><input type="search" id="admCardSearch" placeholder="🔎 Nom de la carte…" style="flex:1;min-width:0">'
    +'<button class="btn alt small" data-act="adm-card-search">Chercher</button></div>'
    +'<div id="admCardResults" style="margin-top:9px">'+admCardResultsHTML()+'</div>'
    +(adm.card?'<p class="small">Carte choisie : '+offerCardHTML(adm.card)+'</p>':"")
    +'<input type="number" id="admCardQty" value="1" min="1">'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn small" data-act="adm-card">➕ Ajouter la carte</button></div></div>'
    /* Titre : tous les titres, y compris Admin, pour soi ou le destinataire */
    +'<div class="admbox"><h3>🏷️ Titre</h3>'
    +'<select id="admTitle">'+titleList().map(t=>'<option value="'+esc(t.id)+'"'
        +(t.id===S().title?" selected":"")+'>'+esc(t.icon||"🏷️")+" "+esc(t.label)
        +(t.adminOnly?" (réservé ADM)":"")+'</option>').join("")+'</select>'
    +'<p class="muted small" style="margin:6px 0 0">Tous les titres sont attribuables ici, '
    +'même verrouillés, à toi-même ou au joueur destinataire ci-dessus.</p>'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn small" data-act="adm-title">🏷️ Attribuer le titre</button></div></div>'
    /* Glyphonyx+ test : déblocage joueur uniquement ici (ADM) */
    +'<div class="admbox"><h3>👑 Glyphonyx+ (test)</h3>'
    +'<p class="muted small" style="margin:0">Les admins y ont accès directement. '
    +'Pour un joueur, débloque-le ici : avantages actifs tout de suite '
    +'(badge, pseudo doré, cadre, chat coloré, 500 pièces + 1 booster par jour, '
    +'cadeau hebdo dans sa boîte, Pass premium gratuit + 1 000 points de pass '
    +'(remboursement des 50 000 pièces si le pass était déjà payé) '
    +'chaque saison, +20 % de chances shiny, −10 % en boutique), sans paiement. '
    +'Sans déblocage, il voit seulement « 🔒 Bientôt... ».</p>'
    +'<div class="btnrow" style="margin-top:8px">'
    +'<button class="btn small" data-act="adm-plus" data-enabled="1">👑 Débloquer Glyphonyx+</button>'
    +'<button class="btn alt small" data-act="adm-plus" data-enabled="0">🔒 Reverrouiller</button></div></div>'
    /* Remise */
    +'<div class="admbox"><h3>🏷️ Remise boutique (%)</h3>'
    +'<input type="number" id="admDiscount" value="'+fmt(S().discount||0)+'" min="0" max="90">'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn small" data-act="adm-discount">Appliquer la remise</button></div></div>'
    /* Événement */
    +'<div class="admbox"><h3>🎉 Événement</h3>'
    +'<select id="admEventKind"><option value="shiny">🌟 Pluie de Chromatiques</option><option value="coins">💰 Ruée vers l’or</option><option value="packs">🎁 Boosters offerts</option><option value="">Aucun événement</option></select>'
    +'<input type="number" id="admEventHours" value="24" min="1" placeholder="Durée en heures">'
    +'<div class="btnrow" style="margin-top:6px"><button class="btn small" data-act="adm-event">Lancer l’événement</button></div></div>'
    /* Délais + stats */
    +'<div class="admbox"><h3>⏰ Délais &amp; serveur</h3>'
    +'<div class="btnrow" style="margin-top:2px">'
    +'<button class="btn alt small" data-act="adm-timers">⏰ Réinitialiser les délais</button>'
    +'<button class="btn alt small" data-act="adm-stats">📊 Statistiques serveur</button></div>'
    +'<div id="admStats" style="margin-top:10px">'+admStatsHTML()+'</div></div>'
    +'</div>'
    +'<div class="btnrow"><button class="btn ghost" data-act="adm-lock">🔒 Verrouiller</button>'
    +'<button class="btn" data-act="close-modal">Fermer</button></div>',true);
  const inp=$("admCardSearch");
  if(inp)inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchAdmCard();}});
  bindAdmTarget();
  if(adm.bannedPlayers===null)loadAdmBanned();
  if(adm.giftHistory===null)loadAdmGiftHistory();
}
function admCardResultsHTML(){
  const r=adm.cardResults;
  if(r===null)return "";
  if(!r.length)return '<p class="muted small">Aucune carte trouvée.</p>';
  return '<div class="admcardgrid">'
    +r.slice(0,24).map(c=>'<div class="admcard'+(adm.card&&adm.card.id===c.id?" on":"")+'">'
        +cardImgHTML(c)
        +'<div class="nm">'+esc(c.name||c.id)+'</div>'
        +'<div class="sub">'+esc(c.setName||c.setId||"")+(c.localId?" · #"+esc(c.localId):"")+'</div>'
        +'<button class="btn" data-act="adm-card-give" data-id="'+esc(c.id)+'">🃏 '+(adm.target?("Donner à "+esc(adm.target)):"Me la donner")+'</button>'
        +'</div>').join("")
    +'</div>';
}
function admStatsHTML(){
  const st=adm.stats;
  if(!st)return "";
  return '<div class="statgrid">'
    +'<div class="stat"><div class="v">'+fmt(st.players||0)+'</div><div class="l">Joueurs</div></div>'
    +'<div class="stat"><div class="v">🪙 '+fmt(st.coins||0)+'</div><div class="l">Pièces en circulation</div></div>'
    +'<div class="stat"><div class="v">'+fmt(st.opened||0)+'</div><div class="l">Boosters ouverts</div></div>'
    +(st.banned!==undefined?'<div class="stat"><div class="v">🚫 '+fmt(st.banned||0)+'</div><div class="l">Joueurs bannis</div></div>':"")
    +'</div>';
}
async function searchAdmCard(){
  const q=$("admCardSearch").value.trim();
  if(!q)return;
  try{
    const d=await api("/api/cards?q="+encodeURIComponent(q));
    adm.cardResults=d.cards||[];
    adm.cardResults.forEach(c=>cardCache[c.id]=c);
  }catch(e){toast(e.message,"error");adm.cardResults=[];}
  const el=$("admCardResults");if(el){el.innerHTML=admCardResultsHTML();observeLazy(el);}
}
async function admAction(payload){
  try{
    const inp=$("admTarget");
    if(inp)adm.target=inp.value.trim();
    const d=await api("/api/admin",Object.assign({code:adm.code,target:adm.target},payload));
    if(d&&d.stats){adm.stats=d.stats;
      const el=$("admStats");if(el)el.innerHTML=admStatsHTML();}
    if(d&&Array.isArray(d.bannedPlayers)){adm.bannedPlayers=d.bannedPlayers;
      const el=$("admBannedList");if(el)el.innerHTML=admBannedHTML();}
    if(d&&d.giftHistory){adm.giftHistory=d.giftHistory;
      const el=$("admGiftHistory");if(el)el.innerHTML=admGiftHistoryHTML();}
    applyData(d);
    if(d&&d.state&&$("admStats")!==null&&adm.unlocked){
      /* rafraîchir l'en-tête du panneau sans perdre les champs */
      const head=document.querySelector(".modal .muted.small");
      if(head)head.innerHTML=admTargetLabel();
    }
    return d;
  }catch(e){toast(e.message,"error");return null;}
}

async function admBanPlayer(){
  const username=(($("admBanTarget")||{}).value||"").trim();
  const reason=(($("admBanReason")||{}).value||"").trim();
  const duration=String((($("admBanDuration")||{}).value)||"24");
  adm.banTarget=username;adm.banReason=reason;adm.banDuration=duration;
  if(!username){toast("Entre le pseudo du joueur à bannir.","error");return;}
  if(username===me.username){toast("Tu ne peux pas te bannir toi-même du jeu.","error");return;}
  const label=duration==="permanent"?"définitivement":
    duration==="1"?"pendant 1 heure":duration==="24"?"pendant 24 heures":
    duration==="168"?"pendant 7 jours":"pendant 30 jours";
  const ok=await confirmModal("🚫 Bannir du jeu ?",
    "Bannir <b>"+esc(username)+"</b> du jeu <b>"+esc(label)+"</b> ? "
    +"Il ne pourra plus se connecter ni jouer pendant le bannissement."
    +(reason?"<br>Raison : <b>"+esc(reason)+"</b>":""),
    "🚫 Oui, bannir du jeu");
  if(!ok){renderAdmPanel();return;}
  const payload={action:"banPlayer",username,reason};
  if(duration==="permanent")payload.permanent=true;
  else payload.durationHours=parseInt(duration,10);
  const d=await admAction(payload);
  if(d)renderAdmPanel();
}
async function admUnbanPlayer(username,displayName){
  const ok=await confirmModal("✅ Débannir du jeu ?",
    "Débannir <b>"+esc(displayName||username)+"</b> ? Il pourra de nouveau se connecter et jouer.",
    "✅ Oui, débannir");
  if(!ok){renderAdmPanel();return;}
  const d=await admAction({action:"unbanPlayer",username});
  if(d)renderAdmPanel();
}

/* ---------------- Tutoriel guidé dans les menus ---------------- */
const TUTO=[
  {page:"home",sel:"#infoBar",icon:"👋",title:"Bienvenue sur Glyphonyx !",
   text:"Voici l’accueil : tes pièces, tes boosters, tes cartes et ton quotidien gratuit à récupérer chaque jour."},
  {page:"home",menu:true,sel:"#menuPanel",icon:"🧭",title:"Le menu",
   text:"Le bouton Menu en haut à gauche ouvre tout le jeu : Boutique, Collection, Arène, Guildes, Amis, Quêtes, Pass de saison, Profil et Paramètres. Suis-moi, on visite chaque écran !"},
  {page:"shop",sel:"#page-shop .hero",icon:"🏪",title:"La boutique",
   text:"Choisis une extension, le nombre de boosters, puis Acheter ou Acheter & ouvrir. Le week-end : −20 % et chromatiques ×2."},
  {page:"shop",sel:"#bagPanel",icon:"🎒",title:"Ton sac : ouvrir un booster",
   text:"Tes boosters achetés arrivent ici. Choisis la quantité et appuie sur Ouvrir : 10 cartes par booster, avec une garantie rare au bout de 25 boosters."},
  {page:"collection",sel:"#page-collection .hero",icon:"📚",title:"Ta collection",
   text:"Toutes tes cartes, ton album par extension et tes souhaits. Tu peux aussi vendre tes doublons par rareté ou carte par carte."},
  {page:"arena",sel:"#page-arena .hero",icon:"⚔️",title:"L’arène",
   text:"PvP contre un bot ou un joueur, échanges carte contre carte et classement des joueurs. Choisis tes 3 meilleures cartes pour combattre !"},
  {page:"guilds",sel:"#page-guilds .hero",icon:"🛡️",title:"Les guildes",
   text:"Ta guilde, son motif, son chat, les demandes de membres, l’équipe de guerre et le classement des guildes par points de guerre."},
  {page:"friends",sel:"#page-friends .hero",icon:"🤝",title:"Tes amis",
   text:"Ajoute des amis, vois qui est connecté, et défie-les ou propose-leur un échange depuis leur profil."},
  {page:"quests",sel:"#page-quests .hero",icon:"🎯",title:"Quêtes et succès",
   text:"3 quêtes par jour + 1 par semaine, 20 succès et la saison mensuelle : pièces et boosters gratuits à la clé."},
  {page:"profile",sel:"#page-profile .panel",icon:"👑",title:"Ton profil",
   text:"Ton grade, ton avatar, tes stats et ton plus beau tirage. Le tutoriel peut être relancé depuis Paramètres."},
  {page:"home",sel:"#infoBar",icon:"🎁",title:"À toi de jouer !",
   text:"Tutoriel terminé ! Appuie sur le bouton pour recevoir ton booster 30e Anniversaire gratuit, puis récupère ton quotidien et déchire ton premier booster."}
];
let tutoIdx=0,tutoActive=false;
function clearTutoHighlight(){document.querySelectorAll(".tuto-highlight").forEach(el=>el.classList.remove("tuto-highlight"));}
function startTutorial(){tutoIdx=0;tutoActive=true;renderTutorial();}
function closeTutorial(){tutoActive=false;clearTutoHighlight();closeMenu();$("overlayRoot").innerHTML="";}
function renderTutorial(){
  if(!tutoActive)return;
  const st=TUTO[tutoIdx],last=tutoIdx===TUTO.length-1;
  goPage(st.page);
  if(st.menu)openMenu();else closeMenu();
  clearTutoHighlight();
  $("overlayRoot").innerHTML='<div id="tutoGuide" role="dialog" aria-label="Tutoriel">'
    +'<div class="tg-head"><span class="tg-ic">'+st.icon+'</span><div class="grow">'
    +'<p class="small muted" style="margin:0">🎓 Tutoriel · étape '+(tutoIdx+1)+' / '+TUTO.length+'</p>'
    +'<h2>'+esc(st.title)+'</h2></div></div>'
    +'<p>'+esc(st.text)+'</p>'
    +'<div class="tg-bar"><i style="width:'+Math.round((tutoIdx+1)/TUTO.length*100)+'%"></i></div>'
    +'<div class="btnrow">'
    +(tutoIdx>0?'<button class="btn ghost" data-act="tuto-prev">⬅️ Précédent</button>':"")
    +(!last?'<button class="btn ghost" data-act="tuto-skip">Passer</button>':"")
    +'<button class="btn" data-act="tuto-next" id="tutoNextBtn">'
    +(last?(S().tutorialRewardClaimed?"Terminer 🎴":"🎁 Recevoir mon booster 30e Anniversaire"):"Suivant ➡️")
    +'</button></div></div>';
  requestAnimationFrame(()=>{
    const el=document.querySelector(st.sel);
    if(el){el.classList.add("tuto-highlight");
      el.scrollIntoView({behavior:"smooth",block:st.menu?"start":"center"});}
  });
}
async function finishTutorial(){
  const btn=$("tutoNextBtn");if(btn){btn.disabled=true;btn.textContent="⏳ Un instant…";}
  const d=await act("/api/tutorial/complete",{});
  closeTutorial();
  if(d){goPage("shop");
    setTimeout(()=>{const b=$("bagPanel");if(b)b.scrollIntoView({behavior:"smooth",block:"center"});},80);}
}

/* ---------------- Délégation des clics ---------------- */
document.addEventListener("click",async e=>{
  const el=e.target.closest("[data-act]");
  if(!el)return;
  const actName=el.dataset.act;
  /* Retour instantané au toucher : le bouton réagit dès le clic, avant
     toute réponse serveur (les actions optimistes font le reste). */
  if(el.tagName==="BUTTON"&&!el.disabled){
    el.classList.add("tapped");
    setTimeout(()=>el.classList.remove("tapped"),180);
  }
  /* Sélecteur de carte : un clic sur une carte choisit au lieu d'ouvrir le détail */
  if(actName==="card-detail"&&pickerCb){
    const cb=pickerCb;pickerCb=null;
    const card=cardCache[el.dataset.id]||{id:el.dataset.id,name:el.dataset.id};
    closeModal();cb(card);return;
  }
  switch(actName){
    case "go":e.preventDefault();goPage(el.dataset.page);break;
    case "menu-open":openMenu();break;
    case "menu-close":closeMenu();break;
    case "go-arena-tab":arena.tab=el.dataset.tab||"pvp";goPage("arena");renderArena();observeLazy($("page-arena"));break;
    case "avatar-pick":pickAvatar(el.dataset.avatar);break;
    case "deco-pick":{const d=DECO_IDS.includes(el.dataset.deco)?el.dataset.deco:'c';mirrorSetting('glyphonyxDecoMain',d);saveSettings({deco:d});applyProfileDeco();renderProfile();break;}
    case "title-pick":pickTitle(el.dataset.title);break;
    case "pass-buy":{
      const p=M().pass;
      if(p&&p.premium){toast("Tu as déjà le Pass premium de cette saison 🔥","success");break;}
      const price=p?p.price:50000;
      const ok=await confirmModal("🔥 Pass premium",
        "Acheter le Pass premium de cette saison pour <b>"+fmt(price)+" pièces</b> ?<br>"
        +"Tu débloques les 50 récompenses premium : Salamèche AR, titres feu, boosters rares "
        +"et Dracaufeu-ex Hyper rare au niveau 50.", "Oui, acheter");
      if(ok)await act("/api/pass/buy",{});
      break;}
    case "pass-quests-toggle":{passQuestsOpen=!passQuestsOpen;mirrorSetting("princyx-pass-quests-open",passQuestsOpen?"1":"0");saveSettings({passQuestsOpen});renderPass();break;}
    case "bag-boosters-toggle":{bagBoostersOpen=!bagBoostersOpen;mirrorSetting("princyx-bag-boosters-open",bagBoostersOpen?"1":"0");saveSettings({bagBoostersOpen});renderShop();observeLazy($("page-shop"));break;}
    case "pass-claim-all":{
      el.disabled=true;el.textContent="⏳ Récupération…";
      const d=await act("/api/pass/claim-all",{});
      if(!d)renderPass();
      break;}
    case "pass-quest-claim":await act("/api/pass/claim-quest",{questId:el.dataset.quest});break;
    case "pass-claim":await act("/api/pass/claim",{level:parseInt(el.dataset.level,10),track:el.dataset.track});break;
    case "player-profile":openPlayerProfile(el.dataset.username);break;
    case "friend-request":friendAction("request",el.dataset.username);break;
    case "friend-accept":friendAction("accept",el.dataset.username,el.dataset.id);break;
    case "friend-refuse":friendAction("refuse",el.dataset.username,el.dataset.id);break;
    case "friend-remove":{
      const un=el.dataset.username;
      const ok=await confirmModal("Retirer cet ami ?",
        "Tu vas retirer <b>"+esc(un)+"</b> de tes amis. Tu pourras lui renvoyer une demande plus tard.",
        "Oui, retirer");
      if(ok)await friendAction("remove",un);
      else if(publicPlayer&&publicPlayer.username===un)openPlayerProfile(un);
      break;}
    case "social-refresh":await loadSocial(true);loadOffers(true);toast("Actualisé","success");break;
    case "pvp-bot":pvpFight("bot");break;
    case "pvp-online":{
      const un=el.dataset.username;
      const summary=allPlayers().find(x=>x.username===un)
        ||(publicPlayer&&publicPlayer.username===un?publicPlayer:null)
        ||{username:un};
      if(currentPage!=="arena"){arena.tab="pvp";goPage("arena");renderArena();observeLazy($("page-arena"));}
      pvpFight("online",un,summary);
      break;}
    case "battle-close":arena.battle=null;renderArena();observeLazy($("page-arena"));break;
    case "arena-tab":
      arena.tab=el.dataset.tab;renderArena();observeLazy($("page-arena"));
      if(arena.tab==="trades"){loadOffers();loadSocial();if(arena.to)ensureMyCards();}
      if(arena.tab==="pvp"||arena.tab==="lb")loadSocial();
      break;
    case "lb-tab":arena.lbTab=el.dataset.tab;renderArena();observeLazy($("page-arena"));break;
    case "trade-select":selectTradePlayer(el.dataset.username);break;
    case "trade-with":
      arena.tab="trades";goPage("arena");renderArena();observeLazy($("page-arena"));
      selectTradePlayer(el.dataset.username);break;
    case "trade-clear":
      arena.to="";arena.tradePlayer=null;arena.give=null;arena.want=null;arena.tradeError="";
      renderArena();observeLazy($("page-arena"));break;
    case "trade-pick-give":
      arena.give=cardCache[el.dataset.id]||{id:el.dataset.id,name:el.dataset.id};
      renderArena();observeLazy($("page-arena"));break;
    case "trade-pick-want":
      arena.want=cardCache[el.dataset.id]||{id:el.dataset.id,name:el.dataset.id};
      renderArena();observeLazy($("page-arena"));break;
    case "trade-send":sendOffer();break;
    case "public-trade":{
      const un=el.dataset.username;
      const preset=(publicPlayer&&publicPlayer.username===un)?publicPlayer:null;
      closeModal();arena.tab="trades";goPage("arena");
      await selectTradePlayer(un,preset);
      renderArena();observeLazy($("page-arena"));
      break;}
    case "public-challenge":{
      const un=el.dataset.username;
      const summary=(publicPlayer&&publicPlayer.username===un)?publicPlayer:{username:un};
      closeModal();arena.tab="pvp";goPage("arena");renderArena();observeLazy($("page-arena"));
      pvpFight("online",un,summary);
      break;}
    case "emote-toggle":{
      const grid=$("emoteGrid-"+el.dataset.target);
      if(grid){grid.classList.toggle("hidden");el.setAttribute("aria-expanded",grid.classList.contains("hidden")?"false":"true");}
      break;}
    case "emote-insert":insertEmoteCode(el.dataset.target,el.dataset.code);break;
    case "guild-chat-send":sendGuildChat();break;
    case "global-chat-toggle":toggleGlobalChat();break;
    case "mailbox-claim":claimMailboxGift(el.dataset.id,el);break;
    case "global-chat-close":closeGlobalChat();break;
    case "global-chat-send":sendGlobalChat();break;
    case "global-chat-delete":deleteGlobalChatMessage(el.dataset.id);break;
    case "global-chat-rules":globalChat.showRules=!globalChat.showRules;renderGlobalChatPanel(true);break;
    case "guild-chat-refresh":await loadSocial(true);scrollChatBottom();break;
    case "refresh":window.glyphonyxHardReload();break;
    case "fullscreen":toggleFullscreen();break;
    case "toggle-view":toggleView();if(!me)showAuth();else{renderSettings();observeLazy(document);}break;
    case "set-view":
      mirrorSetting("princyx-view",el.dataset.view);saveSettings({view:el.dataset.view});applyView();
      toast(el.dataset.view==="mobile"?"📱 Affichage mobile":"🖥️ Affichage ordinateur");
      renderSettings();observeLazy(document);break;
    case "music-on":if(window.GlyphonyxMusic)window.GlyphonyxMusic.setEnabled(true);renderSettings();break;
    case "music-off":if(window.GlyphonyxMusic)window.GlyphonyxMusic.setEnabled(false);renderSettings();break;
    case "music-button-show":if(window.GlyphonyxMusic)window.GlyphonyxMusic.setButtonVisible(true);renderSettings();break;
    case "music-button-hide":if(window.GlyphonyxMusic)window.GlyphonyxMusic.setButtonVisible(false);renderSettings();break;
    case "music-next":if(window.GlyphonyxMusic)window.GlyphonyxMusic.next(true);renderSettings();break;
    case "auth-mode":authMode=el.dataset.mode;showAuth();break;
    case "auth-link-email-code":await requestEmailCode("link",$("linkEmail"),$("linkEmailCode"),el);break;
    case "auth-link-email":{
      const email=($("linkEmail")?$("linkEmail").value:"").trim();
      const emailCode=($("linkEmailCode")?$("linkEmailCode").value:"").trim();
      if(!email){toast("Entre ton adresse e-mail.","error");break;}
      await act("/api/auth/link-email",{email,emailCode});
      renderSettings();
      break;}
    case "auth-link-discord":await startDiscordAuth("link");break;
    case "auth-set-password":{
      const password=$("setPassword")?$("setPassword").value:"";
      if(password.length<6){toast("Mot de passe de 6 caractères minimum.","error");break;}
      await act("/api/auth/set-password",{password});
      renderSettings();
      break;}
    case "announcement-toggle":{
      const id=el.dataset.id;
      if(openAnnouncements.has(id))openAnnouncements.delete(id);else openAnnouncements.add(id);
      renderHome();observeLazy($("page-home"));break;}
    case "new-year-gift-show":showNewYearGift();break;
    case "new-year-gift-claim":claimNewYearGift();break;
    case "new-year-gift-later":closeModal();setTimeout(()=>maybeShowHolidayGift(),350);break;
    case "new-year-reveal":{
      const i=parseInt(el.dataset.i,10);
      if(!newYearGiftRevealed.has(i)){newYearGiftRevealed.add(i);renderNewYearReveal();}
      break;}
    case "new-year-reveal-all":
      newYearGiftCards.forEach((c,i)=>newYearGiftRevealed.add(i));renderNewYearReveal();break;
    case "new-year-gift-done":closeModal();setTimeout(()=>maybeShowHolidayGift(),350);break;
    case "holiday-gift-show":showHolidayGift();break;
    case "holiday-gift-claim":claimHolidayGift();break;
    case "holiday-gift-later":closeModal();break;
    case "holiday-gift-keep":closeModal();goPage("shop");break;
    case "holiday-gift-open":{
      const key=el.dataset.id;packQty[key]=1;closeModal();openPack(key);break;}
    case "plus-claim-daily":{
      el.disabled=true;
      await act("/api/plus/claim-daily",{});
      break;}
    case "plus-chat-color":
      pickPlusStyle({chatColor:el.dataset.color});break;
    case "plus-chat-color-custom":{
      const inp=$("plusChatColor");
      const color=inp?validPlusColor(inp.value):null;
      if(!color){toast("Choisis une couleur valide.","error");break;}
      pickPlusStyle({chatColor:color});
      break;}
    case "plus-frame":
      pickPlusStyle({frame:el.dataset.frame});break;
    case "daily":{
      const d=await act("/api/daily",{});
      if(d&&!d.message)toast("🎁 Quotidien récupéré !","success");
      break;}
    case "draw-open":openDrawModal();break;
    case "draw-pick":pickDraw(parseInt(el.dataset.i,10),el);break;
    case "pack-qty":{
      const key=el.dataset.key,stock=S().packs[key]||1;
      packQty[key]=clamp((packQty[key]||1)+parseInt(el.dataset.d,10),1,stock);
      renderShop();observeLazy($("page-shop"));break;}
    case "pack-quick":{
      const key=el.dataset.key,stock=S().packs[key]||1;
      packQty[key]=clamp(parseInt(el.dataset.v,10),1,stock);
      renderShop();observeLazy($("page-shop"));break;}
    case "open-pack":openPack(el.dataset.key);break;
    case "tear-pack":tearPack();break;
    case "reveal-next":revealStep(1);break;
    case "reveal-all":
      if(openState){openState.stage="bilan";renderOpening();}
      break;
    case "bilan-more":
      if(openState){openState.showAll=true;renderOpening();}
      break;
    case "close-opening":closeOpening();break;
    case "close-opening-shop":closeOpening();goPage("shop");break;
    case "select-set":selectSet(el.dataset.id,true);break;
    case "set-prev":stepSet(-1);break;
    case "set-next":stepSet(1);break;
    case "shop-type":shop.type=el.dataset.type;renderShop();observeLazy($("page-shop"));break;
    case "shop-qty":
      shop.qty=clamp(shop.qty+parseInt(el.dataset.d,10),1,100);
      renderShop();observeLazy($("page-shop"));break;
    case "shop-quick":
      shop.qty=clamp(parseInt(el.dataset.v,10),1,100);
      renderShop();observeLazy($("page-shop"));break;
    case "buy":buyPacks(false);break;
    case "buy-open":buyPacks(true);break;
    case "coll-tab":
      coll.tab=el.dataset.tab;renderCollectionPage();observeLazy($("page-collection"));
      if(coll.tab==="collection")ensureCollection();
      if(coll.tab==="wishlist")ensureWishlist();
      break;
    case "card-detail":showCardDetail(el.dataset.id);break;
    case "wish-toggle":toggleWishlist(el.dataset.id);break;
    case "wish-toggle-detail":await toggleWishlist(el.dataset.id);showCardDetail(el.dataset.id);break;
    case "wish-search":searchWishlist();break;
    case "sell":sellDuplicates();break;
    case "sell-ranks-all":{
      coll.sellRanks=((coll.sellPreview&&coll.sellPreview.byRank)||[]).map(r=>r.rank);
      const el=$("sellBox");if(el)el.innerHTML=sellBoxHTML();break;}
    case "sell-ranks-none":{
      coll.sellRanks=[];
      const el=$("sellBox");if(el)el.innerHTML=sellBoxHTML();break;}
    case "sell-card":sellOneCard(el.dataset.id,el.dataset.mode||"one");break;
    case "guild-open":openGuildProfile(el.dataset.name);break;
    case "guild-request":guildAction("request",el.dataset.name);break;
    case "guild-cancel-request":guildAction("cancelRequest",el.dataset.name);break;
    case "guild-accept-request":guildAction("acceptRequest",S().guild||"",{id:el.dataset.id});break;
    case "guild-refuse-request":guildAction("refuseRequest",S().guild||"",{id:el.dataset.id});break;
    case "guild-set-motif":guildAction("setMotif",S().guild||"",{motif:el.dataset.motif});break;
    case "guild-set-mode":guildAction("setJoinMode",S().guild||"",{joinMode:el.dataset.mode});break;
    case "guild-appoint-deputy":guildAction("appointDeputy",S().guild||"",{username:el.dataset.username});break;
    case "guild-remove-deputy":guildAction("removeDeputy",S().guild||"",{username:el.dataset.username});break;
    case "guild-kick-member":guildAction("kickMember",S().guild||"",{username:el.dataset.username,displayName:el.dataset.display});break;
    case "guild-ban-member":guildAction("banMember",S().guild||"",{username:el.dataset.username,displayName:el.dataset.display});break;
    case "guild-unban-member":guildAction("unbanMember",S().guild||"",{username:el.dataset.username,displayName:el.dataset.display});break;
    case "team-toggle":toggleTeam(el.dataset.id);break;
    case "team-remove":{
      const team=S().team.slice();team.splice(parseInt(el.dataset.i,10),1);
      const d=await act("/api/team",{cardIds:team});
      if(d){arena.teamCards=null;ensureTeamCards();}
      break;}
    case "team-open":openTeamSelector(el.dataset.mode);break;
    case "team-pick":openTeamSelector("pvp");break;
    case "team-sel-toggle":
      toggleTeamSelectorPick(el.dataset.cardId,el.dataset.owner);break;
    case "team-sel-best":bestTeamSelectorPicks();break;
    case "team-sel-clear":
      if(teamSel&&!teamSel.saving){teamSel.selected=[];drawTeamSelector();}
      break;
    case "team-sel-retry":
      if(teamSel)openTeamSelector(teamSel.mode,
        {search:teamSel.search,sort:teamSel.sort});
      break;
    case "team-sel-save":saveTeamSelector();break;
    case "pick-search":searchPicker();break;
    case "offer-respond":
      respondOffer(el.dataset.id,el.dataset.accept==="1");break;
    case "guild-create":{
      const name=($("guildName").value||"").trim();
      if(!name){toast("Écris un nom pour ta guilde.","error");break;}
      guildAction("create",name);break;}
    case "guild-join":guildAction("join",el.dataset.name);break;
    case "guild-leave":guildAction("leave",S().guild||"");break;
    case "save-name":saveDisplayName();break;
    case "tutorial":startTutorial();break;
    case "tuto-next":
      if(tutoIdx<TUTO.length-1){tutoIdx++;renderTutorial();}
      else finishTutorial();
      break;
    case "tuto-prev":if(tutoIdx>0){tutoIdx--;renderTutorial();}break;
    case "tuto-skip":closeTutorial();toast("Tutoriel passé — relance-le depuis Paramètres pour ton booster gratuit 🎓");break;
    case "logout":logout();break;
    case "reset-open":openResetModal();break;
    case "reset-confirm":confirmReset();break;
    case "adm-open":openAdm();break;
    case "adm-verify":verifyAdm();break;
    case "adm-lock":adm.unlocked=false;adm.code="";adm.target="";adm.players=null;adm.bannedPlayers=null;adm.giftHistory=null;closeModal();if(globalChat.open)renderGlobalChatPanel(true);toast("Panneau ADM verrouillé 🔒");break;
    case "adm-target-pick":{
      adm.target=el.dataset.name||"";
      const inp=$("admTarget");if(inp)inp.value=adm.target;
      const head=document.querySelector(".modal .muted.small");
      if(head)head.innerHTML=admTargetLabel();
      const res=$("admTargetResults");if(res)res.innerHTML=admPlayersHTML();
      const cards=$("admCardResults");if(cards){cards.innerHTML=admCardResultsHTML();observeLazy(cards);}
      toast("🎁 Destinataire : "+adm.target,"success");
      break;}
    case "adm-target-self":{
      adm.target="";adm.players=null;
      const inp=$("admTarget");if(inp)inp.value="";
      const head=document.querySelector(".modal .muted.small");
      if(head)head.innerHTML=admTargetLabel();
      searchAdmPlayers();
      const cards=$("admCardResults");if(cards){cards.innerHTML=admCardResultsHTML();observeLazy(cards);}
      break;}
    case "adm-gift-send":admSendGift(el);break;
    case "adm-gift-history":adm.giftHistory=null;{const h=$("admGiftHistory");if(h)h.innerHTML=admGiftHistoryHTML();}loadAdmGiftHistory();break;
    case "adm-coins":{
      const amt=Math.abs(parseInt($("admCoins").value,10)||0)*parseInt(el.dataset.sign,10);
      if(!amt){toast("Entre un nombre de pièces.","error");break;}
      admAction({action:"coins",amount:amt});break;}
    case "adm-packs":{
      const qty=parseInt($("admPackQty").value,10)||0;
      if(qty<1){toast("Entre une quantité de boosters.","error");break;}
      admAction({action:"packs",setId:$("admSet").value,amount:qty});break;}
    case "adm-card-search":searchAdmCard();break;
    case "adm-card-pick":
      adm.card=cardCache[el.dataset.id]||{id:el.dataset.id,name:el.dataset.id};
      renderAdmPanel();break;
    case "adm-card-give":{
      adm.card=cardCache[el.dataset.id]||{id:el.dataset.id,name:el.dataset.id};
      const qty=parseInt(($("admCardQty")||{}).value,10)||1;
      const d=await admAction({action:"card",cardId:adm.card.id,amount:qty});
      const el2=$("admCardResults");if(el2){el2.innerHTML=admCardResultsHTML();observeLazy(el2);}
      break;}
    case "adm-card":{
      if(!adm.card){toast("Cherche et choisis d’abord une carte.","error");break;}
      const qty=parseInt($("admCardQty").value,10)||1;
      admAction({action:"card",cardId:adm.card.id,amount:qty});break;}
    case "adm-title":{
      const sel=$("admTitle");
      if(!sel||!sel.value){toast("Choisis un titre.","error");break;}
      admAction({action:"title",titleId:sel.value});break;}
    case "adm-plus":{
      const enabled=el.dataset.enabled==="1";
      const who=adm.target||me.username;
      const ok=await confirmModal(enabled?"👑 Débloquer Glyphonyx+ ?":"🔒 Reverrouiller Glyphonyx+ ?",
        (enabled?"Débloquer <b>Glyphonyx+</b> en test pour <b>":"Reverrouiller <b>Glyphonyx+</b> pour <b>")
        +esc(who)+"</b> ?<br>Aucun paiement : c’est un accès test donné depuis l’ADM.",
        enabled?"👑 Oui, débloquer":"🔒 Oui, reverrouiller");
      if(!ok){renderAdmPanel();break;}
      const d=await admAction({action:"glyphonyxPlus",enabled});
      if(d)renderAdmPanel();
      break;}
    case "adm-discount":{
      const pct=clamp(parseInt($("admDiscount").value,10)||0,0,90);
      admAction({action:"discount",amount:pct});break;}
    case "adm-event":{
      const kind=$("admEventKind").value.trim();
      const hours=parseInt($("admEventHours").value,10)||24;
      
      admAction({action:"event",kind,hours});break;}
    case "adm-ban":admBanPlayer();break;
    case "adm-unban":admUnbanPlayer(el.dataset.username,el.dataset.display);break;
    case "adm-theme":admAction({action:"setTheme",theme:el.dataset.theme}).then(function(d){if(d)renderAdmPanel();});break;
    case "adm-sim-jan1":admAction({action:"setSimulatedDate",date:"2027-01-01"}).then(function(d){if(d)renderAdmPanel();});break;
    case "adm-sim-date":{
      const inp=$("admSimDate");const date=inp?inp.value:"";
      if(!date){toast("Choisis une date.","error");break;}
      admAction({action:"setSimulatedDate",date}).then(function(d){if(d)renderAdmPanel();});break;}
    case "adm-sim-clear":admAction({action:"clearSimulatedDate"}).then(function(d){if(d)renderAdmPanel();});break;
    case "adm-timers":admAction({action:"resetTimers"});break;
    case "adm-stats":admAction({action:"stats"});break;
    case "confirm-yes":{
      const cb=confirmCb;confirmCb=null;$("modalRoot").innerHTML="";unlockPageScroll("modal");
      if(cb)cb(true);break;}
    case "close-modal":closeModal();break;
  }
});
document.addEventListener("click",e=>{
  if(e.target.id==="menuOverlay")closeMenu();
});
let tradeSearchTimer=null;
document.addEventListener("change",e=>{
  const cb=e.target.closest(".sell-rank-check");
  if(!cb)return;
  const r=parseInt(cb.dataset.rank,10);
  const sel=new Set(coll.sellRanks||[]);
  if(cb.checked)sel.add(r);else sel.delete(r);
  coll.sellRanks=[...sel].sort((a,b)=>a-b);
  const el=$("sellBox");if(el)el.innerHTML=sellBoxHTML();
});
document.addEventListener("input",e=>{
  if(e.target.id==="musicVolume"){
    if(window.GlyphonyxMusic)window.GlyphonyxMusic.setVolume(e.target.value);
    const out=$("musicVolumeValue");if(out)out.textContent=e.target.value+" %";
    return;
  }
  const f=e.target.closest(".grid-filter");
  if(f){
    const box=$(f.dataset.target);if(!box)return;
    const q=f.value.trim().toLowerCase();
    box.querySelectorAll("[data-search]").forEach(row=>{
      row.classList.toggle("hidden",!!q&&!row.dataset.search.includes(q));
    });
    return;
  }
  const ts=e.target.closest(".trade-search");
  if(ts){
    const which=ts.dataset.which,val=ts.value;
    if(which==="mine")arena.tradeSearchMine=val;else arena.tradeSearchTheirs=val;
    clearTimeout(tradeSearchTimer);
    tradeSearchTimer=setTimeout(()=>{
      renderArena();observeLazy($("page-arena"));
      const inp=document.querySelector('.trade-search[data-which="'+which+'"]');
      if(inp){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(err){}}
    },220);
  }
});
/* Quantités du sac saisies au clavier */
document.addEventListener("change",e=>{
  const inp=e.target.closest("[data-pack-input]");
  if(!inp)return;
  const key=inp.dataset.packInput,stock=S().packs[key]||1;
  packQty[key]=clamp(parseInt(inp.value,10)||1,1,stock);
  renderShop();observeLazy($("page-shop"));
});
document.addEventListener("keydown",e=>{
  if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("playerrow")&&e.target.dataset.act==="player-profile"){e.preventDefault();openPlayerProfile(e.target.dataset.username);return;}
  if(e.key==="Enter"&&e.target.id==="guildChatInput"){e.preventDefault();sendGuildChat();return;}
  if(e.key==="Enter"&&e.target.id==="globalChatInput"){e.preventDefault();sendGlobalChat();return;}
  if(e.key==="Escape"){
    if(globalChat.open&&!(e.target&&e.target.closest&&e.target.closest(".overlay")))closeGlobalChat();
    else if(!$("menuOverlay").classList.contains("hidden"))closeMenu();
    else if(openState&&openState.stage!=="pack")closeOpening();
    else if($("tutoGuide"))closeTutorial();
    else closeModal();
  }
  if(openState&&openState.stage==="reveal"&&(e.key===" "||e.key==="Enter")){
    e.preventDefault();
    if(openState.idx<openState.cards.length-1){openState.idx++;renderOpening();}
    else{openState.stage="bilan";renderOpening();}
  }
});
/* Comptes à rebours */
setInterval(()=>{
  if(document.hidden)return;
  let expired=false;
  document.querySelectorAll("#page-"+currentPage+" [data-until],header [data-until]").forEach(el=>{
    const until=parseInt(el.dataset.until,10);
    el.textContent=fmtCountdown(until);
    if(until<=Date.now())expired=true;
  });
  if(expired&&me&&(currentPage==="home"||currentPage==="shop")){
    /* une échéance vient d'être atteinte : réactiver les boutons */
    const m=M(),now=Date.now();
    if((m.dailyAvailableAt&&m.dailyAvailableAt<=now&&m.dailyAvailableAt>now-2500)
       ||(m.drawAvailableAt&&m.drawAvailableAt<=now&&m.drawAvailableAt>now-2500)){
      if(currentPage==="home"){renderHome();observeLazy($("page-home"));}
      if(currentPage==="shop"){renderShop();observeLazy($("page-shop"));}
      renderMenu();
    }
  }
},1000);


/* ---------------- Mise à jour continue (sans relancer) ----------------
   Rafraîchissement discret toutes les ~25 s et au retour sur l'onglet :
   pièces, badges, amis/échanges, chat de guilde, classements, guerres,
   pass. Jamais de re-rendu pendant une ouverture, un combat, une modale,
   une saisie, le menu ouvert ou un défilement de la piste du pass :
   les données sont gardées et affichées dès que c'est sûr.
   Nouvelle version du site : toast discret, jamais de rechargement forcé. */
const LIVE_MS=25000;
let live={timer:null,retryTimer:null,inFlight:false,failures:0,version:null,
  versionToastFor:null,pending:false,lastSig:"",lastPassScrollAt:0,offlineToast:false};
function liveMenuOpen(){const o=$("menuOverlay");return !!o&&!o.classList.contains("hidden");}
function liveBusy(){
  if(!me||!token)return true;
  if(openState)return true;                       // ouverture de booster
  if(arena.battle&&currentPage==="arena")return true; // combat affiché
  if(pickerCb||teamSel||confirmCb)return true;   // sélecteurs / confirmation
  const mr=$("modalRoot");if(mr&&mr.children.length)return true; // modale
  if($("tutoGuide"))return true;                  // tutoriel guidé
  if(liveMenuOpen())return true;                  // menu déplié
  const ae=document.activeElement;
  if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return true; // saisie
  if(ae&&ae.isContentEditable)return true;
  if(currentPage==="pass"&&Date.now()-live.lastPassScrollAt<3000)return true; // piste du pass
  if(currentPage==="guilds"){                     // chat lu en remontant
    const box=$("guildChatBox");
    if(box&&box.scrollHeight-box.scrollTop-box.clientHeight>120)return true;
  }
  return false;
}
function liveSignature(){
  try{
    const raw=JSON.stringify([me.state,me.meta,social.data,arena.offers]);
    let h=5381;for(let i=0;i<raw.length;i++)h=((h<<5)+h+raw.charCodeAt(i))|0;
    return raw.length+":"+h;
  }catch(e){return "";}
}
function renderCurrentPageLive(){
  const y=window.scrollY;
  const chatBox=$("guildChatBox");
  const chatNearBottom=!chatBox||chatBox.scrollHeight-chatBox.scrollTop-chatBox.clientHeight<=120;
  const renders={home:renderHome,shop:renderShop,collection:renderCollectionPage,
    arena:renderArena,guilds:renderGuilds,friends:renderFriends,mailbox:renderMailbox,quests:renderQuests,
    pass:renderPass,plus:renderPlus,profile:renderProfile,settings:renderSettings};
  const fn=renders[currentPage];
  if(fn)fn();
  if(currentPage==="collection")ensureCollection();
  observeLazy($("page-"+currentPage));
  if(currentPage==="guilds"&&chatNearBottom)scrollChatBottom();
  window.scrollTo(0,y);
}
function applyLiveRender(derivedChanged){
  renderHeader();
  renderMenu(liveMenuOpen());
  if(liveBusy()){
    live.pending=true;scheduleLiveRetry();
    /* Collection ouverte avec une saisie en cours : on met quand même
       la grille et les doublons à jour, sans toucher au champ de recherche. */
    if(derivedChanged&&currentPage==="collection"&&coll.tab==="collection"
      &&!openState&&!pickerCb&&!teamSel&&!confirmCb){
      const chip=document.querySelector("#page-collection .chiprow .chip");
      if(chip)chip.innerHTML=IC.book+" "+fmt(M().counts.distinct)+" cartes différentes · "+fmt(M().counts.total)+" au total";
      const sb=$("sellBox");if(sb)sb.innerHTML=sellBoxHTML();
      renderCollGrid();observeLazy($("page-collection"));
    }
    return;
  }
  live.pending=false;
  const sig=liveSignature();
  if(sig&&sig===live.lastSig)return; // rien n'a changé : pas de re-rendu
  live.lastSig=sig;
  renderCurrentPageLive();
}
function scheduleLiveRetry(){
  if(live.retryTimer)return;
  live.retryTimer=setTimeout(()=>{
    live.retryTimer=null;
    if(live.pending&&me&&token)applyLiveRender();
  },3000);
}
function showVersionToast(){
  const box=$("toasts");if(!box)return;
  if(box.querySelector(".versiontoast"))return;
  const d=document.createElement("div");
  d.className="toast versiontoast";
  d.innerHTML='<span>✨</span><span class="tx">Nouvelle version disponible !</span>'
    +'<button class="btn small" style="flex:none">Mettre à jour</button>'
    +'<button class="x" aria-label="Plus tard">✕</button>';
  d.querySelector(".btn").onclick=()=>window.glyphonyxHardReload();
  d.querySelector(".x").onclick=()=>d.remove();
  box.appendChild(d);
  while(box.children.length>5)box.firstChild.remove();
}
function noteVersion(v){
  if(!v)return;
  if(!live.version){live.version=v;return;}
  if(v!==live.version&&live.versionToastFor!==v){
    live.versionToastFor=v;
    showVersionToast();
  }
}
async function liveRefresh(reason){
  if(!me||!token||live.inFlight)return;
  if(mutationsInFlight>0){scheduleLive(1500);return;} // une action est en cours : on attend son résultat
  if(document.hidden&&reason!=="visible"){scheduleLive();return;}
  if(navigator.onLine===false){scheduleLive();return;}
  live.inFlight=true;
  const seqAtStart=mutationSeq;
  const userAtStart=me.username;
  try{
    const [dMe,dSocial,dOffers,dVersion]=await Promise.all([
      api("/api/me"),
      api("/api/social").catch(()=>null),
      api("/api/offers").catch(()=>null),
      api("/api/version").catch(()=>null)
    ]);
    live.failures=0;
    if(dVersion)noteVersion(dVersion.version);
    /* Une action joueur est partie pendant l'appel : son résultat fait foi,
       on jette ce rafraîchissement plutôt que d'écraser l'écran, et on
       réessaie très vite pour récupérer aussi les changements extérieurs
       (échange accepté par l'autre joueur, don ADM…). */
    if(!me||me.username!==userAtStart||mutationSeq!==seqAtStart){
      live.quickRetry=true;return;
    }
    const derivedBefore=derivedStateKey(S());
    me={username:dMe.username,state:dMe.state,score:dMe.score,meta:dMe.meta||me.meta};
    normalizeState();showGuildNotices();showMailboxNotices();
    if(me.meta&&me.meta.version)noteVersion(me.meta.version);
    const derivedChanged=derivedStateKey(S())!==derivedBefore;
    if(derivedChanged)invalidateDerivedCaches();
    if(dSocial){
      social.data={
        friends:Array.isArray(dSocial.friends)?dSocial.friends:[],
        requestsIn:Array.isArray(dSocial.requestsIn)?dSocial.requestsIn:[],
        requestsOut:Array.isArray(dSocial.requestsOut)?dSocial.requestsOut:[],
        players:Array.isArray(dSocial.players)?dSocial.players:[],
        guildChat:Array.isArray(dSocial.guildChat)?dSocial.guildChat:[],globalChat:Array.isArray(dSocial.globalChat)?dSocial.globalChat:[],
        guildMembers:Array.isArray(dSocial.guildMembers)?dSocial.guildMembers:[],
        guild:dSocial.myGuild||dSocial.guild||null,myGuild:dSocial.myGuild||dSocial.guild||null,
        guildRequestsIn:Array.isArray(dSocial.guildRequestsIn)?dSocial.guildRequestsIn:[],
        guildRequestsOut:Array.isArray(dSocial.guildRequestsOut)?dSocial.guildRequestsOut:[]};
      social.error="";
    }
    if(dOffers&&Array.isArray(dOffers.offers)){
      arena.offers=dOffers.offers;
      const ids=[];
      arena.offers.forEach(o=>{[offerGive(o),offerWant(o)].forEach(v=>{
        if(typeof v==="string"&&v)ids.push(v);
        else if(v&&v.id)ids.push(v.id);});});
      if(ids.length)fetchCardsByIds(ids).catch(()=>{});
    }
    if(dSocial&&Array.isArray(dSocial.globalChat))setGlobalChatMessages(dSocial.globalChat,undefined,{});
    if(dSocial)updateGuildChatLive();
    applyLiveRender(derivedChanged);
    if(derivedChanged)refreshDerivedAfterState();
    maybeShowNewYearGift();
  }catch(e){
    /* Hors-ligne / serveur injoignable : silencieux, on réessaiera plus tard */
    live.failures=Math.min(live.failures+1,4);
  }finally{
    live.inFlight=false;
    if(live.quickRetry){live.quickRetry=false;scheduleLive(1500);}
    else scheduleLive();
  }
}
function scheduleLive(delayMs){
  if(live.timer)clearTimeout(live.timer);
  if(!me||!token)return;
  const delay=delayMs!==undefined?delayMs:LIVE_MS*Math.pow(2,live.failures); // recul progressif si échecs
  live.timer=setTimeout(()=>liveRefresh("timer"),delay);
}
function startLiveRefresh(){
  if(me&&me.meta&&me.meta.version&&!live.version)live.version=me.meta.version;
  live.lastSig=liveSignature();
  scheduleLive();
}
function stopLiveRefresh(){
  if(live.timer)clearTimeout(live.timer);
  if(live.retryTimer)clearTimeout(live.retryTimer);
  live.timer=null;live.retryTimer=null;live.pending=false;live.inFlight=false;live.quickRetry=false;
}
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden&&me&&token)liveRefresh("visible");
});
window.addEventListener("online",()=>{
  if(live.offlineToast){live.offlineToast=false;toast("Connexion retrouvée, mise à jour… 📶","success");}
  live.failures=0;
  if(me&&token)liveRefresh("online");
});
window.addEventListener("offline",()=>{
  if(me&&!live.offlineToast){live.offlineToast=true;toast("Hors ligne : le jeu se mettra à jour dès le retour du réseau 📶");}
});
document.addEventListener("scroll",e=>{
  if(e.target&&e.target.classList&&e.target.classList.contains("passtrack-wrap"))
    live.lastPassScrollAt=Date.now();
},true);
/* Fluidité : pendant un scroll (page ou menu), on met en pause les
   animations décoratives permanentes via la classe is-scrolling
   (voir app.css) ; retirée ~140 ms après l'arrêt du geste. */
let scrollIdleTimer=0;
document.addEventListener("scroll",()=>{
  const root=document.documentElement;
  if(!root.classList.contains("is-scrolling"))root.classList.add("is-scrolling");
  clearTimeout(scrollIdleTimer);
  scrollIdleTimer=setTimeout(()=>root.classList.remove("is-scrolling"),140);
},{passive:true,capture:true});
document.addEventListener("pointerdown",e=>{
  if(e.target&&e.target.closest&&e.target.closest(".passtrack-wrap"))
    live.lastPassScrollAt=Date.now();
},true);

/* Le lecteur musique vit dans index.html : chaque changement de
   réglage (activée/coupée, bouton, volume, chanson) est conservé
   sur le compte, volume en différé pour ne pas inonder le serveur. */
window.__musicSettingsChanged=function(m){
  if(!me||!m)return;
  saveSettingsDebounced({music:{enabled:!!m.enabled,buttonVisible:!!m.buttonVisible,
    volume:Math.max(0,Math.min(100,Math.round(m.volume)||0)),
    trackIndex:Math.max(0,Math.floor(m.trackIndex)||0)}});
};

/* ---------------- Démarrage ---------------- */
(async function init(){
  applyView();
  loadCatalog();
  let authNotice="",authIsNew=false;
  try{
    const hashParams=new URLSearchParams(location.hash.replace(/^#/,""));
    if(hashParams.get("authToken")){
      token=hashParams.get("authToken");
      localStorage.setItem("token",token);
      authIsNew=hashParams.get("authNew")==="1";
      authNotice=authIsNew?"Bienvenue sur Glyphonyx ! 🎉":"Connexion Discord réussie ! 👋";
    }else if(hashParams.get("authLinked")==="discord"){
      authNotice="💬 Discord lié à ton compte !";
    }else if(hashParams.get("authError")){
      authNotice=hashParams.get("authError");
    }
    if(hashParams.has("authToken")||hashParams.has("authLinked")||hashParams.has("authError"))
      history.replaceState(null,"",location.pathname+location.search);
  }catch(e){}
  await loadAuthConfig();
  if(!token){
    showAuth();
    if(authNotice)authMessage(authNotice,false);
    return;
  }
  try{
    const mePromise=(async()=>{
      if(window.__earlyMe){
        const r=await window.__earlyMe;window.__earlyMe=null;
        if(r&&r.ok&&r.data&&r.data.username)return r.data;
        if(r&&r.status===401)throw new Error("Session expirée");
      }
      return api("/api/me");
    })();
    const [d]=await Promise.all([mePromise,loadCatalog()]);
    me={username:d.username,state:d.state,score:d.score,meta:d.meta};normalizeState();
    enterApp();
    if(authNotice)toast(authNotice,authNotice.startsWith("💬")||authIsNew?"gold":"success");
    if(authIsNew)startTutorial();
  }catch(e){
    token="";localStorage.removeItem("token");
    showAuth();
    if(authNotice)authMessage(authNotice,false);
  }
})();
