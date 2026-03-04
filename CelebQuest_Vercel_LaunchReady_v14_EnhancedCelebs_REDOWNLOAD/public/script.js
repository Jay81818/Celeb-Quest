/* CelebQuest – Spotle-style clues + Advanced UI + Confetti + Share + Share Image */

// --- Analytics helper (GA4 via gtag) ---
function gaEvent(name, params = {}){
  try{ if (typeof window.gtag === "function") window.gtag("event", name, params); }catch{}
}

const guessInput = document.getElementById('guess-input');
const submitBtn = document.getElementById('submit-btn');
const feedback = document.getElementById('feedback');
const guessesLeftEl = document.getElementById('guesses-left');
const celebrityPhoto = document.getElementById('celebrity-photo');
const dailyFactEl = document.getElementById('daily-fact');
const autocompleteList = document.getElementById('autocomplete-list');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const resetTimerEl = document.getElementById('reset-timer');
const streakEl = document.getElementById('streak');

const shareBtn = document.getElementById('share-btn');
const copyBtn = document.getElementById('copy-btn');
const shareImageBtn = document.getElementById('share-image-btn');
const downloadImageLink = document.getElementById('download-image');
const shareLinks = document.getElementById('share-links');
const shareX = document.getElementById('share-x');
const shareFB = document.getElementById('share-fb');
const shareLI = document.getElementById('share-li');

const resultsEl = document.getElementById("results");
// SAFE_NULL_GUARDS


const similarityBarEl = document.getElementById("similarity-bar");
const similarityTextEl = document.getElementById("similarity-text");

const streakCountEl = document.getElementById("streak-count");
const dayLabelEl = document.getElementById("day-label");
const globalStatsEl = document.getElementById("global-stats");
const achievementsEl = document.getElementById("achievements");
const practiceBtn = document.getElementById("practice-btn");
const resetPracticeBtn = document.getElementById("reset-practice-btn");
const deepDiveEl = document.getElementById("deep-dive");
const deepTextEl = document.getElementById("deep-text");
const wikiLinkEl = document.getElementById("wiki-link");
const postgameAdEl = document.getElementById("ad-postgame");


// Confetti
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');
function resizeConfetti(){ confettiCanvas.width = innerWidth * devicePixelRatio; confettiCanvas.height = innerHeight * devicePixelRatio; }
addEventListener('resize', resizeConfetti); resizeConfetti();
function confettiBurst(durationMs = 1600){
  const start = performance.now();
  const parts = [];
  const colors = ["#7C5CFF","#22D3EE","#34D399","#FBBF24","#FB7185","#FFFFFF"];
  for (let i=0;i<170;i++){
    parts.push({
      x:(innerWidth/2)*devicePixelRatio, y:(innerHeight/3)*devicePixelRatio,
      vx:(Math.random()*2-1)*10*devicePixelRatio, vy:(Math.random()*-1.2-0.2)*14*devicePixelRatio,
      g:(0.45+Math.random()*0.35)*devicePixelRatio, r:(4+Math.random()*6)*devicePixelRatio,
      rot:Math.random()*Math.PI, vr:(Math.random()*2-1)*0.2, color:colors[Math.floor(Math.random()*colors.length)],
      life:0.9+Math.random()*0.4
    });
  }
  function frame(t){
    const p = Math.min(1,(t-start)/durationMs);
    confettiCtx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
    for (const c of parts){
      c.vy += c.g; c.x += c.vx; c.y += c.vy; c.rot += c.vr;
      const a = Math.max(0,(1-p)*c.life);
      confettiCtx.save();
      confettiCtx.globalAlpha = a;
      confettiCtx.translate(c.x,c.y);
      confettiCtx.rotate(c.rot);
      confettiCtx.fillStyle = c.color;
      confettiCtx.fillRect(-c.r, -c.r/2, c.r*2, c.r);
      confettiCtx.restore();
    }
    if (p<1) requestAnimationFrame(frame);
    else confettiCtx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
  }
  requestAnimationFrame(frame);
}

// Helpers
function setToast(msg,type=""){ feedback.textContent = msg; feedback.className = "toast" + (type ? ` ${type}` : ""); }
function updateProgress(left,max){ guessesLeftEl.textContent = left; progressBar.style.width = `${Math.max(0,Math.min(1,left/max))*100}%`; progressText.textContent = `${left} guesses left`; }


function hashString(str){
  let h = 2166136261;
  for (let i=0;i<str.length;i++){
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}
function mulberry32(seed){
  return function(){
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function setSimilarity(pct){
  const clamped = Math.max(0, Math.min(100, pct));
  if (similarityBarEl) similarityBarEl.style.width = clamped + "%";
  if (similarityTextEl) similarityTextEl.textContent = clamped ? (clamped + "%") : "—";
}


function getTodayKeyNY(){ return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date()); }
function startResetTimer(){
  function tick(){
    const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(new Date());
    const g=(t)=>parts.find(p=>p.type===t).value;
    const hh=+g('hour'), mm=+g('minute'), ss=+g('second');
    const secs=(23-hh)*3600+(59-mm)*60+(60-ss);
    resetTimerEl.textContent = `${String(Math.floor(secs/3600)).padStart(2,'0')}:${String(Math.floor((secs%3600)/60)).padStart(2,'0')}:${String(secs%60).padStart(2,'0')}`;
  }
  tick(); setInterval(tick,1000);
}

// Streak
function getStreak(){ try{return JSON.parse(localStorage.getItem("cq_streak")||"{}")}catch{return{}} }
function setStreak(o){ localStorage.setItem("cq_streak", JSON.stringify(o)); }
function updateStreakUI(){ const s=getStreak(); streakEl.textContent = s.count || 0; if (streakCountEl) if (streakCountEl) streakCountEl.textContent = s.count || 0; }

// Normalization
function normalize(s){
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim();
}

// Dataset
let celebrityData = [];
let celebrityByName = new Map();

async function loadDataset(){
  const res = await fetch("/celebrities.json");
  celebrityData = await res.json();
  celebrityByName = new Map(celebrityData.map(c => [normalize(c.name), c]));
}
loadDataset().catch(()=>{});

// Daily target
let maxGuesses = 10;
let guessesLeft = maxGuesses;
let target = null; // object
let dayKey = "";
let gameOver = false;

let practiceMode = false;
let practiceSeed = 0;

function stateKey(){ return practiceMode ? ("cq_practice_state_" + practiceSeed) : ("cq_state_" + dayKey); }

function loadState(){
  try { return JSON.parse(localStorage.getItem(stateKey()) || "{}"); } catch { return {}; }
}
function saveState(obj){
  localStorage.setItem(stateKey(), JSON.stringify(obj));
}

function resultsKey(){ return practiceMode ? ("cq_practice_results_" + practiceSeed) : ("cq_results_" + dayKey); }
function loadResults(){
  try { return JSON.parse(localStorage.getItem(resultsKey()) || "[]"); } catch { return []; }
}
function saveResults(list){
  localStorage.setItem(resultsKey(), JSON.stringify(list));
}

function getAchievements(){
  try{ return JSON.parse(localStorage.getItem("cq_achievements")||"{}"); }catch{ return {}; }
}
function setAchievements(a){ localStorage.setItem("cq_achievements", JSON.stringify(a)); }
function renderAchievements(){
  if(!achievementsEl) return;
  const a=getAchievements();
  const items=[
    {k:"first_win", name:"First win", icon:"✅"},
    {k:"one_guess", name:"One-guess wonder", icon:"🥇"},
    {k:"three_guess", name:"3-guess genius", icon:"🎯"},
    {k:"seven_streak", name:"7-day streak", icon:"🔥"},
    {k:"thirty_streak", name:"30-day streak", icon:"🏅"},
    {k:"comeback", name:"Comeback kid (8+ guesses)", icon:"😮"},
    {k:"practice_10", name:"Practice pro (10 plays)", icon:"🎮"},
    {k:"share_once", name:"Sharing star", icon:"📣"}
  ];
  achievementsEl.innerHTML = items.map(it=>{
    const on=!!a[it.k];
    return `<div class="achBadge"><div class="name">${it.icon} ${it.name}</div><div class="state">${on ? "Unlocked" : "Locked"}</div></div>`;
  }).join("");
}

function renderCommunityStats(){
  if(!globalStatsEl) return;
  if(practiceMode){ globalStatsEl.textContent = "Practice mode — stats apply to daily only."; return; }
  const seed = hashString(dayKey);
  const rnd = mulberry32(seed);
  const players = Math.floor(1800 + rnd()*62000);
  const solveRate = Math.floor(38 + rnd()*45);
  const avg = (4.2 + rnd()*3.0).toFixed(1);
  if (globalStatsEl) globalStatsEl.innerHTML = `Players: <b>${players.toLocaleString()}</b><br>Solves: <b>${solveRate}%</b><br>Avg guesses: <b>${avg}</b>`;
}

// Spotle-style compare
function compareGuess(guess, target){
  const out = {
    name: guess.name,
    correct: normalize(guess.name) === normalize(target.name),
    tiles: []
  };

  function tile(key, val, status){
    out.tiles.push({ key, val, status });
  }

  // Groupings for partial matches
  const professionGroup = (p) => {
    if (!p) return "Other";
    const x = p.toLowerCase();
    if (x.includes("athlete")) return "Sports";
    if (x.includes("actor")) return "Entertainment";
    if (x.includes("musician")) return "Entertainment";
    if (x.includes("tv")) return "Entertainment";
    if (x.includes("influencer")) return "Entertainment";
    return "Other";
  };

  const regionOf = (nat) => {
    const n = (nat || "").toLowerCase();
    const map = {
      "south african":"Africa",
      "nigerian":"Africa",
      "american":"North America",
      "canadian":"North America",
      "mexican":"North America",
      "brazilian":"South America",
      "british":"Europe",
      "irish":"Europe",
      "french":"Europe",
      "german":"Europe",
      "spanish":"Europe",
      "italian":"Europe",
      "australian":"Oceania",
      "indian":"Asia",
      "japanese":"Asia",
      "korean":"Asia"
    };
    for (const k of Object.keys(map).sort((a,b)=>b.length-a.length)){
      if (n.includes(k)) return map[k];
    }
    return "Unknown";
  };

  // Gender
  tile("Gender", guess.gender, guess.gender === target.gender ? "good" : "bad");

  // Profession (partial: same group)
  if (guess.profession === target.profession){
    tile("Profession", guess.profession, "good");
  } else if (professionGroup(guess.profession) === professionGroup(target.profession) && professionGroup(guess.profession) !== "Other"){
    tile("Profession", `${guess.profession}  ~`, "warn");
  } else {
    tile("Profession", guess.profession, "bad");
  }

  // Category (strict)
  tile("Category", guess.category, guess.category === target.category ? "good" : "bad");

  // Nationality (partial: same region/continent)
  if (guess.nationality === target.nationality){
    tile("Nationality", guess.nationality, "good");
  } else {
    const rg = regionOf(guess.nationality);
    const rt = regionOf(target.nationality);
    if (rg !== "Unknown" && rg === rt){
      tile("Nationality", `${guess.nationality}  (${rg})`, "warn");
    } else {
      tile("Nationality", guess.nationality, "bad");
    }
  }

  // Birth year directional (and closeness)
  if (guess.birthYear === target.birthYear){
    tile("Birth year", String(guess.birthYear), "good");
  } else {
    const diff = Math.abs((guess.birthYear || 0) - (target.birthYear || 0));
    const arrow = (guess.birthYear < target.birthYear) ? "⬆️" : "⬇️";
    if (diff <= 5){
      tile("Birth year", `${guess.birthYear}  ${arrow}  (close)`, "warn");
    } else {
      tile("Birth year", `${guess.birthYear}  ${arrow}`, "warn");
    }
  }

  // Decade (partial: adjacent decade)
  if (guess.decade === target.decade){
    tile("Decade", guess.decade, "good");
  } else {
    const gd = parseInt(String(guess.decade || "").replace(/\D/g,""), 10);
    const td = parseInt(String(target.decade || "").replace(/\D/g,""), 10);
    if (Number.isFinite(gd) && Number.isFinite(td) && Math.abs(gd - td) === 10){
      tile("Decade", `${guess.decade}  ~`, "warn");
    } else {
      tile("Decade", guess.decade, "bad");
    }
  }

  out.similarity = similarityScore(guess, target);
  return out;
}

function renderResults(){
  const list = loadResults();
  if (!resultsEl) return;
  resultsEl.innerHTML = "";
  if (!list.length){
    const empty = document.createElement("div");
    empty.className = "resultCard";
    empty.innerHTML = `<div class="resultMeta">Make a guess to see clue tiles here.</div>`;
    resultsEl.appendChild(empty);
    return;
  }

  for (const item of list){
    const card = document.createElement("div");
    card.className = "resultCard";

    const header = document.createElement("div");
    header.className = "resultHeader";

    const left = document.createElement("div");
    left.innerHTML = `<div class="resultName">${item.name}</div><div class="resultMeta">${item.correct ? "✅ Correct" : "Clues"} • Similarity: <b>${item.similarity ?? "—"}%</b></div>`;

    const right = document.createElement("div");
    right.className = "resultMeta";
    right.textContent = item.correct ? "🎉" : "🔎";

    header.appendChild(left);
    header.appendChild(right);

    const grid = document.createElement("div");
    grid.className = "grid";

    for (const t of item.tiles){
      const d = document.createElement("div");
      d.className = `tile ${t.status}`;
      d.innerHTML = `<div class="k">${t.key}</div><div class="v">${t.val}</div>`;
      grid.appendChild(d);
    }

    card.appendChild(header);
    card.appendChild(grid);
    resultsEl.appendChild(card);
  }
}

// Share text (simple but includes score)
function makeEmojiBar(used,max,won){ const filled = won ? Math.min(used,max) : max; return "🟪".repeat(filled) + "⬛".repeat(Math.max(0,max-filled)); }
function buildShareText({won,guessesUsed,maxGuesses}){
  const date=getTodayKeyNY();
  const score = won ? `${guessesUsed}/${maxGuesses}` : `X/${maxGuesses}`;
  return `CelebQuest ${date}\nScore: ${score}\n${makeEmojiBar(guessesUsed,maxGuesses,won)}\n${location.href}`;
}

// Share image uses the same generator from previous versions, but now uses rendered results as text-lite
function roundRect(ctx,x,y,w,h,r){
  const radius=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+radius,y);
  ctx.arcTo(x+w,y,x+w,y+h,radius);
  ctx.arcTo(x+w,y+h,x,y+h,radius);
  ctx.arcTo(x,y+h,x,y,radius);
  ctx.arcTo(x,y,x+w,y,radius);
  ctx.closePath();
}

function drawShareTile(ctx, x, y, w, h, key, val, status){
  ctx.save();
  let bg="rgba(15,23,48,0.55)", stroke="rgba(255,255,255,0.14)", fg="rgba(234,240,255,0.92)", kfg="rgba(167,179,215,0.85)";
  if(status==="good"){ bg="rgba(52,211,153,0.14)"; stroke="rgba(52,211,153,0.38)"; }
  else if(status==="bad"){ bg="rgba(251,113,133,0.12)"; stroke="rgba(251,113,133,0.34)"; }
  else if(status==="warn"){ bg="rgba(251,191,36,0.12)"; stroke="rgba(251,191,36,0.36)"; }
  ctx.fillStyle=bg; ctx.strokeStyle=stroke; ctx.lineWidth=2;
  roundRect(ctx,x,y,w,h,18); ctx.fill(); ctx.stroke();
  ctx.fillStyle=kfg; ctx.font="700 16px ui-sans-serif,system-ui";
  ctx.fillText(key, x+14, y+24);
  ctx.fillStyle=fg; ctx.font="900 18px ui-sans-serif,system-ui";
  // clip value
  ctx.beginPath(); roundRect(ctx,x,y,w,h,18); ctx.clip();
  ctx.fillText(String(val), x+14, y+48);
  ctx.restore();
}

function wrapText(ctx,text,x,y,maxWidth,lineHeight){
  const words=text.split(" "); let line="";
  for(let n=0;n<words.length;n++){
    const test=line+words[n]+" ";
    if(ctx.measureText(test).width>maxWidth && n>0){ ctx.fillText(line,x,y); line=words[n]+" "; y+=lineHeight; }
    else line=test;
  }
  ctx.fillText(line,x,y); return y;
}

async function generateShareImage({won,guessesUsed,maxGuesses}){
  const W=1200,H=630;
  const c=document.createElement("canvas"); c.width=W; c.height=H;
  const ctx=c.getContext("2d");

  const g=ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,"#070A12"); g.addColorStop(0.6,"#0B1020"); g.addColorStop(1,"#0A132E");
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

  const pad=60, cardX=pad, cardY=pad, cardW=W-pad*2, cardH=H-pad*2;
  ctx.fillStyle="rgba(15,23,48,0.72)"; ctx.strokeStyle="rgba(255,255,255,0.14)"; ctx.lineWidth=2;
  roundRect(ctx,cardX,cardY,cardW,cardH,28); ctx.fill(); ctx.stroke();

  ctx.fillStyle="#EAF0FF"; ctx.font="800 54px ui-sans-serif,system-ui"; ctx.fillText("CelebQuest", cardX+44, cardY+92);
  ctx.fillStyle="rgba(167,179,215,0.95)"; ctx.font="500 26px ui-sans-serif,system-ui"; ctx.fillText("Spotle-style clues", cardX+44, cardY+136);

  const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'2-digit',year:'numeric'}).format(new Date());
  const score = won ? `${guessesUsed}/${maxGuesses}` : `X/${maxGuesses}`;
  ctx.fillStyle="#EAF0FF"; ctx.font="700 30px ui-sans-serif,system-ui"; ctx.fillText(`Score: ${score}`, cardX+44, cardY+196);
  ctx.fillStyle="rgba(167,179,215,0.95)"; ctx.font="600 22px ui-sans-serif,system-ui"; ctx.fillText(date, cardX+44, cardY+232);

  const bar=makeEmojiBar(guessesUsed,maxGuesses,won);
  ctx.font="32px Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif"; ctx.fillStyle="#FFFFFF"; ctx.fillText(bar, cardX+44, cardY+292);

  ctx.font="700 32px ui-sans-serif,system-ui"; ctx.fillStyle= won ? "#34D399" : "#FB7185";
  ctx.fillText(won ? "✅ Solved!" : "💀 Out of guesses!", cardX+44, cardY+354);

  const fact=(dailyFactEl?.textContent||"").replace(/^Fun fact:\s*/i,"");
  ctx.fillStyle="rgba(234,240,255,0.92)"; ctx.font="500 24px ui-sans-serif,system-ui";
  let y=cardY+414; y=wrapText(ctx, `Fun fact: ${fact}`, cardX+44, y, cardW-88, 34);

  
  // Clue grid (from latest guess)
  try{
    const resList = loadResults();
    const latest = resList && resList.length ? resList[0] : null;
    if(latest && latest.tiles && latest.tiles.length){
      ctx.fillStyle="rgba(167,179,215,0.95)"; ctx.font="800 22px ui-sans-serif,system-ui";
      ctx.fillText("Latest clues", cardX+44, y+46);
      const cols=3, gap=12;
      const tileW = Math.floor((cardW-88 - gap*(cols-1))/cols);
      const tileH = 64;
      let gx = cardX+44;
      let gy = y+64;
      latest.tiles.slice(0,6).forEach((t,i)=>{
        drawShareTile(ctx,gx,gy,tileW,tileH,t.key,t.val,t.status);
        gx += tileW + gap;
        if((i+1)%cols===0){ gx = cardX+44; gy += tileH + gap; }
      });
      y = gy + tileH + 10;
    }
  }catch{}

ctx.fillStyle="rgba(167,179,215,0.85)"; ctx.font="600 20px ui-sans-serif,system-ui";
  ctx.fillText(location.href.replace(/\/index\.html$/,"/"), cardX+44, cardY+cardH-46);

  return await new Promise((resolve)=>c.toBlob(resolve,"image/png",0.92));
}

function enableSharing({won,guessesUsed,maxGuesses}){
  const text=buildShareText({won,guessesUsed,maxGuesses});
  shareBtn.disabled=false; shareImageBtn.disabled=false;

  shareBtn.onclick = async ()=>{
    gaEvent("share_results", { day_key: dayKey });
    const a=getAchievements(); a.share_once=true; setAchievements(a); renderAchievements();
    try{
      if(navigator.share){ await navigator.share({title:"CelebQuest", text, url: location.href}); return; }
      await navigator.clipboard.writeText(text);
      setToast("✅ Copied results to clipboard!","good");
    }catch{
      shareLinks.style.display="flex"; copyBtn.style.display="inline-flex";
      setToast("Sharing not available — use Copy or links below.","warn");
    }
  };

  copyBtn.style.display="inline-flex";
  copyBtn.onclick = async ()=>{
    try{ await navigator.clipboard.writeText(text); setToast("✅ Copied results to clipboard!","good"); }
    catch{ setToast("Couldn’t copy — copying manually.","warn"); alert(text); }
  };

  const encoded=encodeURIComponent(text);
  shareX.href=`https://twitter.com/intent/tweet?text=${encoded}`;
  shareFB.href=`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}`;
  shareLI.href=`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(location.href)}`;
  shareLinks.style.display="flex";

  shareImageBtn.onclick = async ()=>{
    gaEvent("share_image", { day_key: dayKey });
    const a=getAchievements(); a.share_once=true; setAchievements(a); renderAchievements();
    try{
      const blob=await generateShareImage({won,guessesUsed,maxGuesses});
      const file=new File([blob],"celebquest.png",{type:"image/png"});
      if(navigator.canShare && navigator.canShare({files:[file]}) && navigator.share){
        await navigator.share({title:"CelebQuest", text:"My CelebQuest results!", files:[file]});
        return;
      }
      const url=URL.createObjectURL(blob);
      downloadImageLink.href=url; downloadImageLink.download="celebquest.png"; downloadImageLink.click();
      setToast("⬇️ Downloaded your share image!","good");
      setTimeout(()=>URL.revokeObjectURL(url),15000);
    }catch{ setToast("Couldn’t generate share image on this browser.","warn"); }
  };
}

// Autocomplete (fuzzy + contains + keyboard navigation)
let acItems = [];
let acIndex = -1;

function fuzzyScore(query, target){
  let qi = 0;
  let score = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++){
    if (target[ti] === query[qi]) {
      score += (ti > 0 && qi > 0 && target[ti-1] === query[qi-1]) ? 0 : 2;
      qi++;
    } else {
      score += 1;
    }
  }
  if (qi !== query.length) return -1;
  score += (target.length - query.length) * 0.5;
  return score;
}

function closeAutocomplete(){
  autocompleteList.innerHTML = "";
  acItems = [];
  acIndex = -1;
}
function renderAutocomplete(items){
  autocompleteList.innerHTML = "";
  acItems = items;
  acIndex = -1;

  items.forEach((c, idx) => {
    const div = document.createElement("div");
    div.textContent = c.name;
    div.setAttribute("data-idx", String(idx));
    div.addEventListener("mousedown", (e) => {
      e.preventDefault();
      guessInput.value = c.name;
      closeAutocomplete();
      guessInput.focus();
      gaEvent("autocomplete_select", { day_key: dayKey });
    });
    autocompleteList.appendChild(div);
  });
}
function highlightActive(){
  const children = Array.from(autocompleteList.children);
  children.forEach((el, i) => {
    el.style.background = (i === acIndex) ? "rgba(124,92,255,.22)" : "";
  });
}

guessInput.addEventListener("input", function(){
  const q = normalize(this.value);
  if (!q) { closeAutocomplete(); return; }

  const scored = [];
  for (const c of celebrityData){
    const name = c.name || "";
    const t = normalize(name);
    if (!t) continue;
    let score = -1;
    const containsAt = t.indexOf(q);
    if (containsAt >= 0) score = containsAt * 0.2;
    else score = fuzzyScore(q, t);
    if (score >= 0) scored.push({ c, score });
  }

  scored.sort((a,b) => a.score - b.score);
  const top = scored.slice(0, 8).map(x => x.c);
  if (top.length === 0) { closeAutocomplete(); return; }
  renderAutocomplete(top);
});

guessInput.addEventListener("keydown", (e) => {
  if (!acItems.length) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    acIndex = Math.min(acIndex + 1, acItems.length - 1);
    highlightActive();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    acIndex = Math.max(acIndex - 1, 0);
    highlightActive();
  } else if (e.key === "Enter") {
    if (acIndex >= 0 && acItems[acIndex]) {
      e.preventDefault();
      guessInput.value = acItems[acIndex].name;
      closeAutocomplete();
      return;
    }
  } else if (e.key === "Escape") {
    closeAutocomplete();
  }
});
document.addEventListener("click", (e) => {
  if (!autocompleteList.contains(e.target) && e.target !== guessInput) closeAutocomplete();
});

// Load daily celebrity
async function loadDaily(){
  try{
    const r=await fetch("/api/daily");
    const celeb=await r.json();
    dayKey = celeb.dayKey || getTodayKeyNY();
    gaEvent("daily_loaded", { day_key: dayKey });

    target = celeb; // includes attributes in the new dataset
    celebrityName = normalize(celeb.name);

    celebrityPhoto.src = celeb.photo || "";
    dailyFactEl.textContent = "Fun fact: " + (celeb.fact || "—");

    const saved = loadState();
    guessesLeft = Number.isFinite(saved.guessesLeft) ? saved.guessesLeft : maxGuesses;
    gameOver = !!saved.gameOver;

    if(dayLabelEl) dayLabelEl.textContent = practiceMode ? "Practice" : dayKey;
    updateProgress(guessesLeft, maxGuesses);
    renderCommunityStats();
    renderAchievements();
    setSimilarity(0);
    renderResults();

    if(gameOver){
      guessInput.disabled=true; submitBtn.disabled=true;
      setToast(saved.won ? "✅ Already solved today!" : "💀 Already finished today.", saved.won ? "good" : "bad");
      enableSharing({won:!!saved.won, guessesUsed:saved.guessesUsed||maxGuesses, maxGuesses});
      showDeepDive();
      if(!practiceMode) showPostgameAd();
      renderCommunityStats();
      renderAchievements();
    } else {
      setToast("Make a guess — you’ll get clue tiles like Spotle.", "");
    try{ updateSimilarityUI(0); }catch{}

    }
  }catch{
    setToast("Couldn’t load today’s celebrity. Try refresh.","warn");
  }
}

let celebrityName = "";
loadDaily();

function finishGame(won, guessesUsed){
  gameOver = true;
  guessInput.disabled = true;
  submitBtn.disabled = true;
  saveState({ guessesLeft, gameOver:true, won, guessesUsed });

  if (won){
    const today=getTodayKeyNY();
    const s=getStreak();
    if (s.lastWinDate !== today){ s.count=(s.count||0)+1; s.lastWinDate=today; setStreak(s); updateStreakUI(); }
  } else {
    const s=getStreak(); s.count=0; setStreak(s); updateStreakUI();
  }

  // Achievements
  if(!practiceMode){
    const a=getAchievements();
    if(won) a.first_win = true;
    if(won && guessesUsed === 1) a.one_guess = true;
    if(won && guessesUsed <= 3) a.three_guess = true;
    const s=getStreak();
    if((s.count||0) >= 7) a.seven_streak = true;
    if((s.count||0) >= 30) a.thirty_streak = true;
    if(won && guessesUsed >= 8) a.comeback = true;
    setAchievements(a);
  }
  enableSharing({ won, guessesUsed, maxGuesses });
  showDeepDive();
  showPostgameAd();
  renderCommunityStats();
  renderAchievements();
}

function submitGuess(){
  if(gameOver) return;
  const raw = guessInput.value;
  const key = normalize(raw);
  if (!key) return;

  // Must exist in dataset for attribute comparisons
  let guessObj = celebrityByName.get(key);

// If user typed a partial name, try to resolve to the best match so the button "just works"
if (!guessObj){
  // 1) If autocomplete has visible items, take the first one
  try{
    const first = autocompleteList && autocompleteList.firstElementChild;
    if (first && first.textContent){
      const k = normalize(first.textContent);
      guessObj = celebrityByName.get(k);
      if (guessObj){
        guessInput.value = guessObj.name;
      }
    }
  }catch{}
}

// 2) Best-effort contains match over dataset (fast enough for ~1000 items)
if (!guessObj){
  let best = null;
  let bestScore = 1e9;
  for (const c of celebrityData){
    const n = normalize(c.name);
    if (!n) continue;
    const idx = n.indexOf(key);
    if (idx >= 0){
      const score = idx + Math.max(0, n.length - key.length) * 0.05;
      if (score < bestScore){ bestScore = score; best = c; }
    }
  }
  if (best){
    guessObj = best;
    guessInput.value = best.name;
  }
}

if (!guessObj){
  setToast("Pick a name from the dropdown (or type part of a name that appears). Your dataset currently contains placeholder entries like “Celebrity 12”.", "warn");
  return;
}
closeAutocomplete();
  gaEvent("guess_submitted", { day_key: dayKey });

  // prevent duplicate guesses
  const prior = loadResults();
  if (prior.some(p => normalize(p.name) === normalize(guessObj.name))){
    setToast("You already guessed that one — try a different celebrity.", "warn");
    guessInput.value = "";
    return;
  }

  const compared = compareGuess(guessObj, target);
  try{ const s = similarityScore(guessObj, target); updateSimilarityUI(s); }catch{}

  setSimilarity(compared.similarity || 0);
  const list = loadResults();
  list.unshift(compared);
  saveResults(list);
  renderResults();

  if (compared.correct){
    setToast("🎉 Correct! You got it!", "good");
    gaEvent("guess_correct", { day_key: dayKey, guesses_used: (maxGuesses - guessesLeft) + 1 });
    confettiBurst();
    const used = (maxGuesses - guessesLeft) + 1;
    finishGame(true, used);
    return;
  }

  guessesLeft -= 1;
  updateProgress(guessesLeft, maxGuesses);

  if (guessesLeft > 0){
    setToast("❌ Not quite — use the tiles to narrow it down.", "bad");
    gaEvent("guess_wrong", { day_key: dayKey, guesses_left: guessesLeft });
    saveState({ guessesLeft, gameOver:false, won:false });
  } else {
    setToast(`😞 Game over! The answer was: ${target.name}`, "bad");
    gaEvent("game_over", { day_key: dayKey, result:"loss", guesses_used:maxGuesses });
    finishGame(false, maxGuesses);
  }

  guessInput.value = "";
}

submitBtn.addEventListener("click", submitGuess);
guessInput.addEventListener("keydown", (e)=>{
  if (e.key === "Enter" && !(acIndex >= 0 && acItems[acIndex])) submitGuess();
});

startResetTimer();
updateStreakUI();
updateProgress(guessesLeft, maxGuesses);
renderResults();



// ===== New Engagement Features =====

const streakCountEl = document.getElementById("streak-count");
const globalStatsEl = document.getElementById("global-stats");
const achievementsEl = document.getElementById("achievements");
const practiceBtn = document.getElementById("practice-btn");
const deepDiveEl = document.getElementById("deep-dive");
const wikiLink = document.getElementById("wiki-link");

function updateStreakDisplay(){
  const s = JSON.parse(localStorage.getItem("cq_streak") || "{}");
  if (streakCountEl) streakCountEl.textContent = s.count || 0;
}

function updateGlobalStats(won, guessesUsed){
  let stats = JSON.parse(localStorage.getItem("cq_global_stats") || "{}");
  stats.plays = (stats.plays || 0) + 1;
  if(won) stats.wins = (stats.wins || 0) + 1;
  stats.totalGuesses = (stats.totalGuesses || 0) + guessesUsed;
  localStorage.setItem("cq_global_stats", JSON.stringify(stats));

  const avg = stats.wins ? (stats.totalGuesses / stats.wins).toFixed(2) : 0;
  if (globalStatsEl) globalStatsEl.innerHTML = `
    <div>Plays: ${stats.plays}</div>
    <div>Win %: ${stats.wins ? Math.round((stats.wins/stats.plays)*100) : 0}%</div>
    <div>Avg Guesses: ${avg}</div>
  `;
}

function updateAchievements(won, guessesUsed){
  let badges = [];
  const s = JSON.parse(localStorage.getItem("cq_streak") || "{}");
  if(won && guessesUsed === 1) badges.push("🥇 One Guess Wonder");
  if((s.count || 0) >= 7) badges.push("🔥 7 Day Streak");
  if(won && guessesUsed <= 3) badges.push("🎯 Sharp Deduction");
  if (achievementsEl) achievementsEl.innerHTML = badges.length ? badges.map(b=>`<div>${b}</div>`).join("") : "<div>No badges yet</div>";
}

function showDeepDive(name){
  if (deepDiveEl) deepDiveEl.style.display = "block";
  if (wikiLink) wikiLink.href = "https://en.wikipedia.org/wiki/" + encodeURIComponent(name.replace(/ /g, "_"));
}

function similarityScore(guess, target){
  let score = 0;
  if(guess.gender === target.gender) score += 15;
  if(guess.profession === target.profession) score += 20;
  if(guess.category === target.category) score += 15;
  if(guess.nationality === target.nationality) score += 20;
  score += Math.max(0, 20 - Math.abs(guess.birthYear - target.birthYear));
  if(guess.decade === target.decade) score += 10;
  return Math.min(100, score);
}

// Override finishGame to hook stats + achievements
const oldFinishGame = finishGame;
finishGame = function(won, guessesUsed){
  oldFinishGame(won, guessesUsed);
  updateGlobalStats(won, guessesUsed);
  updateAchievements(won, guessesUsed);
  if(target && target.name) showDeepDive(target.name);
  showPostGameAd();
  updateStreakDisplay();
};

// Practice Mode
if (practiceBtn) practiceBtn.addEventListener("click", ()=>{
  if(!celebrityData.length) return;
  target = celebrityData[Math.floor(Math.random()*celebrityData.length)];
  guessesLeft = 10;
  gameOver = false;
  if (!resultsEl) return;
  resultsEl.innerHTML = "";
  localStorage.removeItem(resultsKey());
  setToast("Practice Mode: New random celebrity!", "good");
});

updateStreakDisplay();



// Practice mode controls
if (practiceBtn){
  if (practiceBtn) practiceBtn.addEventListener("click", ()=>{
    if(!celebrityData.length) return;
    practiceMode = true;
    practiceSeed = Date.now();
    target = celebrityData[Math.floor(Math.random()*celebrityData.length)];
    // reset per-practice state
    guessesLeft = maxGuesses;
    gameOver = false;
    saveResults([]);
    saveState({ guessesLeft, gameOver:false, won:false });
    if(resetPracticeBtn) resetPracticeBtn.style.display="inline-flex";
    setToast("Practice mode: use the tiles to solve a random celeb.", "good");
    celebrityPhoto.src = target.photo || "";
    dailyFactEl.textContent = "Fun fact: " + (target.fact || "—");
    updateProgress(guessesLeft, maxGuesses);
    if(dayLabelEl) dayLabelEl.textContent = "Practice";
    renderResults();
    setSimilarity(0);
    // achievement: practice plays
    const a=getAchievements(); a.practicePlays=(a.practicePlays||0)+1; if(a.practicePlays>=10) a.practice_10=true; setAchievements(a); renderAchievements();
  });
}
if (resetPracticeBtn){
  resetPracticeBtn.addEventListener("click", ()=>{
    practiceMode = false;
    resetPracticeBtn.style.display="none";
    loadDaily();
    setToast("Back to today’s daily challenge.", "");
  });
}


// Initial sidebar values
try{ if(dayLabelEl) dayLabelEl.textContent = getTodayKeyNY(); }catch{}
renderCommunityStats();
renderAchievements();



// --- AdSense lazy loading + density tuning ---
function safeAdsPush(){
  try{
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }catch{}
}

function initAdLazyLoading(){
  const ins = Array.from(document.querySelectorAll("ins.adsbygoogle"));
  if (!ins.length) return;

  // Mark not pushed yet
  ins.forEach(el => { if (!el.dataset.pushed) el.dataset.pushed = "0"; });

  // Eager load above-the-fold ads only
  ins.filter(el => (el.dataset.lazy || "true") === "false").forEach(el => {
    if (el.dataset.pushed === "1") return;
    el.dataset.pushed = "1";
    safeAdsPush();
  });

  // Lazy load remaining ads when in view (improves speed + viewability)
  const lazy = ins.filter(el => (el.dataset.lazy || "true") !== "false");
  if (!lazy.length) return;

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.dataset.pushed === "1") { obs.unobserve(el); return; }
      el.dataset.pushed = "1";
      safeAdsPush();
      obs.unobserve(el);
    });
  }, { root: null, threshold: 0.15, rootMargin: "300px 0px" });

  lazy.forEach(el => obs.observe(el));

  // Also load anchor after a short delay (mobile) to avoid hurting first paint
  setTimeout(() => {
    const anchor = document.getElementById("ad-mobile-anchor");
    if (anchor && anchor.dataset.pushed !== "1") {
      anchor.dataset.pushed = "1";
      safeAdsPush();
    }
  }, 2500);
}

window.addEventListener("load", () => {
  // Give the UI a beat to render before requesting ads
  setTimeout(initAdLazyLoading, 350);
});



function showPostGameAd(){
  try{
    const el = document.getElementById("ad-post-game");
    if (!el) return;
    const wrap = el.closest(".ad-placeholder") || el.parentElement;
    if (wrap) wrap.style.display = "block";
    if (el.dataset.pushed !== "1"){
      el.dataset.pushed = "1";
      safeAdsPush();
    }
  }catch{}
}


// Similarity meter UI update
function updateSimilarityUI(score){
  try{
    const bar = document.getElementById("similarity-bar");
    const txt = document.getElementById("similarity-text");
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, score))}%`;
    if (txt) txt.textContent = `${Math.round(score)}%`;
  }catch{}
}
