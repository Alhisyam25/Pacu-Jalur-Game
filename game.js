// Game with rhythm bar, obstacles, and optional AI.
// Controls: P1 = 'A', P2 = 'L' (or AI if VS AI mode)

// ------------ Config -------------
const FINISH_OFFSET = 80; // px from right
const PLAYER_BOOST = { perfect: 8, good: 5, ok: 2 };
const HIT_WINDOW = { perfect: 80, good: 160 }; // ms windows around center
const OBSTACLE_SPAWN_INTERVAL = 1800; // ms
const OBSTACLE_SPEED = 160; // px per second
const OBSTACLE_SIZE = { w: 40, h: 30 };

// ------------ State -------------
let mode = '2p'; // '2p' or 'ai'
let running = false;
let startAt = 0;
let timerReq;
let spawnTimer;
let lastObstacleId = 0;
let obstacles = []; // {id, x, y, el}

let p1 = { x: 12, el: null, pos: 0, scoreBoost:0 };
let p2 = { x: 12, el: null, pos: 0, scoreBoost:0, aiAccuracy:0.65 };

const track = document.getElementById('track');
const finishEl = document.getElementById('finish');
const player1El = document.getElementById('player1');
const player2El = document.getElementById('player2');
const timerEl = document.getElementById('timer');
const positionEl = document.getElementById('position');
const winnerEl = document.getElementById('winner');
const finalTimeEl = document.getElementById('final-time');
const obstacleContainer = document.getElementById('obstacles');
const leaderList = document.getElementById('leaderboard-list');
const modeLabel = document.getElementById('mode-label');

const bar1 = document.getElementById('bar1');
const bar2 = document.getElementById('bar2');
const marker1 = document.getElementById('marker1');
const marker2 = document.getElementById('marker2');

// rhythm markers motion params
const markerSpeed = 0.6; // px per ms
let markerState = {
  m1: { x: 0, dir: 1, width: bar1.clientWidth },
  m2: { x: 0, dir: 1, width: bar2.clientWidth }
};

// finish pos computed after layout
function finishX() {
  return track.offsetWidth - FINISH_OFFSET;
}

// ---------- UI wiring ----------
document.getElementById('btn-start-2p').onclick = () => startSetup('2p');
document.getElementById('btn-start-ai').onclick = () => startSetup('ai');
document.getElementById('btn-howto').onclick = showHowTo;
document.getElementById('btn-leader').onclick = showLeaderboard;
document.getElementById('btn-back-menu').onclick = backToMenu;
document.getElementById('btn-restart').onclick = restartRound;
document.getElementById('btn-to-menu').onclick = backToMenu;
document.getElementById('btn-leader2').onclick = showLeaderboard;
document.getElementById('btn-clear-lb').onclick = clearLeaderboard;

window.addEventListener('resize', ()=> {
  markerState.m1.width = bar1.clientWidth;
  markerState.m2.width = bar2.clientWidth;
});

// keyboard input
document.addEventListener('keydown', (e) => {
  if (!running) return;
  if (e.key.toLowerCase() === 'a') handlePaddle(1);
  if (e.key.toLowerCase() === 'l' && mode === '2p') handlePaddle(2);
});

// ---------- Start / Setup ----------
function startSetup(m) {
  mode = m;
  modeLabel.textContent = mode === 'ai' ? 'Mode: VS AI' : 'Mode: 2 Players';
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('leaderboard-screen').style.display = 'none';
  document.getElementById('finish-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';

  // reset players
  p1.x = 12; p1.pos = 0; p1.scoreBoost = 0;
  p2.x = 12; p2.pos = 0; p2.scoreBoost = 0;
  player1El.style.left = p1.x + 'px';
  player2El.style.left = p2.x + 'px';

  // reset markers
  markerState.m1.x = 0; markerState.m1.dir = 1; markerState.m1.width = bar1.clientWidth;
  markerState.m2.x = 0; markerState.m2.dir = 1; markerState.m2.width = bar2.clientWidth;

  // clear obstacles
  obstacles.forEach(o=>o.el.remove());
  obstacles = [];

  startRound();
}

function startRound(){
  running = true;
  startAt = performance.now();
  spawnTimer = setInterval(spawnObstacle, OBSTACLE_SPAWN_INTERVAL);
  timerReq = requestAnimationFrame(gameLoop);
}

// ---------- Game Loop ----------
let lastFrame = performance.now();
function gameLoop(now){
  const dt = (now - lastFrame) / 1000; // seconds
  lastFrame = now;

  // update timer
  const elapsed = (now - startAt) / 1000;
  timerEl.textContent = elapsed.toFixed(2);

  // advance obstacles (move left)
  for (let i = obstacles.length-1; i >=0; i--){
    const o = obstacles[i];
    o.x -= OBSTACLE_SPEED * dt;
    if (o.x + OBSTACLE_SIZE.w < 0){
      // off screen
      o.el.remove();
      obstacles.splice(i,1);
      continue;
    }
    o.el.style.left = o.x + 'px';

    // collision with player1?
    if (!o.hitP1 && rectsOverlap(o.x, o.y, OBSTACLE_SIZE.w, OBSTACLE_SIZE.h, p1.x, 30, 50, 40)){
      o.hitP1 = true;
      applyHit(1);
    }
    // collision with player2?
    if (!o.hitP2 && rectsOverlap(o.x, o.y, OBSTACLE_SIZE.w, OBSTACLE_SIZE.h, p2.x, 110, 50, 40)){
      o.hitP2 = true;
      applyHit(2);
    }
  }

  // apply natural decay to temporary boost
  if (p1.scoreBoost > 0) p1.scoreBoost = Math.max(0, p1.scoreBoost - dt*2);
  if (p2.scoreBoost > 0) p2.scoreBoost = Math.max(0, p2.scoreBoost - dt*2);

  // AI pressing (if mode ai)
  if (mode === 'ai') aiThink(dt);

  // update marker positions (simple ping-pong)
  updateMarker(markerState.m1, marker1, dt);
  updateMarker(markerState.m2, marker2, dt);

  // update boat positions on screen
  player1El.style.left = p1.x + 'px';
  player2El.style.left = p2.x + 'px';
  positionEl.textContent = `P1: ${Math.round(p1.x)}px | P2: ${Math.round(p2.x)}px`;

  // check finish
  if (p1.x >= finishX()) endRound('Player 1');
  else if (p2.x >= finishX()) endRound('Player 2');

  if (running) requestAnimationFrame(gameLoop);
}

function updateMarker(state, el, dt){
  // move marker horizontally within bar width
  const range = state.width;
  state.x += state.dir * markerSpeed * dt * 1000; // px per second-ish
  if (state.x <= 0){ state.x = 0; state.dir = 1; }
  if (state.x >= range){ state.x = range; state.dir = -1; }
  el.style.left = state.x + 'px';
}

// ---------- Paddle (player action) ----------
function handlePaddle(playerNum){
  // measure timing relative to center aim
  const now = performance.now();
  if (!running) return;

  if (playerNum === 1){
    // center position is bar1.width/2
    const center = markerState.m1.width / 2;
    const dist = Math.abs(markerState.m1.x - center);
    applyTimingBoost(1, dist);
  } else {
    const center = markerState.m2.width / 2;
    const dist = Math.abs(markerState.m2.x - center);
    applyTimingBoost(2, dist);
  }
}

function applyTimingBoost(playerNum, distPx){
  // convert distPx to ms equivalent roughly
  // smaller dist -> better timing
  // we'll use thresholds on px instead of ms for simplicity
  let result = 'ok';
  if (distPx <= (markerState.m1.width * 0.06)) result = 'perfect';
  else if (distPx <= (markerState.m1.width * 0.12)) result = 'good';
  else result = 'ok';

  let boost = PLAYER_BOOST.ok;
  if (result === 'perfect') boost = PLAYER_BOOST.perfect;
  else if (result === 'good') boost = PLAYER_BOOST.good;

  if (playerNum === 1){
    p1.x += boost + Math.round(p1.scoreBoost);
    p1.scoreBoost += boost * 0.15;
  } else {
    p2.x += boost + Math.round(p2.scoreBoost);
    p2.scoreBoost += boost * 0.15;
  }
}

// ---------- AI ----------
function aiThink(dt){
  // AI will attempt to press when its marker near center with some probability
  // emulate pressing by sampling against accuracy
  const center = markerState.m2.width / 2;
  const dist = Math.abs(markerState.m2.x - center);
  // if within 'good' zone, maybe press
  const goodPx = markerState.m2.width * 0.12;
  if (dist <= goodPx){
    if (Math.random() < p2.aiAccuracy * dt * 6){ // scale with dt
      handlePaddle(2);
    }
  }
}

// ---------- Obstacles ----------
function spawnObstacle(){
  const id = ++lastObstacleId;
  // spawn either in row1 or row2 randomly (y set accordingly)
  const lane = Math.random() < 0.5 ? 1 : 2;
  const y = lane === 1 ? 30 : 110;
  const xStart = track.offsetWidth + 30; // spawn off-right
  const el = document.createElement('div');
  el.className = 'obstacle';
  el.style.left = xStart + 'px';
  el.style.top = y + 'px';
  el.style.width = OBSTACLE_SIZE.w + 'px';
  el.style.height = OBSTACLE_SIZE.h + 'px';
  el.textContent = '☰';
  obstacleContainer.appendChild(el);
  obstacles.push({ id, x: xStart, y, el, hitP1:false, hitP2:false });
}

// ---------- Collisions & penalty ----------
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh){
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function applyHit(playerNum){
  // small penalty: push back a bit
  if (playerNum === 1){
    p1.x = Math.max(12, p1.x - 28);
    // flash effect
    flashBoat(player1El);
  } else {
    p2.x = Math.max(12, p2.x - 28);
    flashBoat(player2El);
  }
}

function flashBoat(el){
  el.style.transition = 'transform 0.08s';
  el.style.transform = 'translateY(-6px)';
  setTimeout(()=>{ el.style.transform = ''; }, 120);
}

// ---------- End Round ----------
function endRound(winnerName){
  running = false;
  cancelAnimationFrame(timerReq);
  clearInterval(spawnTimer);

  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('finish-screen').style.display = 'block';
  winnerEl.textContent = `🏆 ${winnerName} Menang!`;

  const total = ((performance.now() - startAt)/1000).toFixed(2);
  finalTimeEl.textContent = `Waktu: ${total} detik`;

  saveScore(winnerName, parseFloat(total));
}

// ---------- Leaderboard ----------
function saveScore(name, time){
  const key = 'pacuJalur_leaderboard';
  const arr = JSON.parse(localStorage.getItem(key) || '[]');
  arr.push({ name, time });
  arr.sort((a,b)=> a.time - b.time);
  localStorage.setItem(key, JSON.stringify(arr.slice(0,8)));
}

function showLeaderboard(){
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('finish-screen').style.display = 'none';
  document.getElementById('leaderboard-screen').style.display = 'block';

  // render
  leaderList.innerHTML = '';
  const arr = JSON.parse(localStorage.getItem('pacuJalur_leaderboard') || '[]');
  arr.forEach(s=>{
    const li = document.createElement('li');
    li.textContent = `${s.name} — ${s.time}s`;
    leaderList.appendChild(li);
  });
}

function clearLeaderboard(){
  localStorage.removeItem('pacuJalur_leaderboard');
  showLeaderboard();
}

// ---------- Helpers / Navigation ----------
function backToMenu(){
  document.getElementById('leaderboard-screen').style.display = 'none';
  document.getElementById('finish-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('start-screen').style.display = 'block';
}

function restartRound(){
  document.getElementById('finish-screen').style.display = 'none';
  // keep same mode
  startSetup(mode);
}

function showHowTo(){
  alert(
`Cara main:
- Player 1 tekan 'A' mengikuti indikator (bar tengah) untuk mendapatkan boost.
- Player 2 tekan 'L' (atau AI jika mode VS AI).
- Tekan saat marker mendekati garis merah (center aim) untuk Perfect/Good.
- Hindari rintangan; kena rintangan akan membuat mundur.
Siapa yang mencapai garis finish terlebih dahulu menang.`
);
}

// initial setup
(function init(){
  p1.el = player1El;
  p2.el = player2El;
  markerState.m1.width = bar1.clientWidth;
  markerState.m2.width = bar2.clientWidth;
})();
