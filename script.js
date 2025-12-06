// === CONFIG ===
const FRAME_W = 400;
const KNIGHT_WALK_FRAMES = 8;
const KNIGHT_RUN_FRAMES = 7;
const KNIGHT_ATTACK_FRAMES = 4;

const SPEED_WALK = 240;
const SPEED_SPRINT = 480;
const ENEMY_SPEED = 260;
const ENEMY_FRAME_COUNT = 7;
const ENEMY_DEATH_FRAMES = 4;
const ENEMY_DEATH_DURATION = 600;
const ENEMY_SPAWN_INTERVAL = 5000;
const ENEMY_MAX = 8;

const ATTACK_DURATION = 400;
const ATTACK_ACTIVE_START = 140;
const ATTACK_ACTIVE_END = 320;
const HITBOX_W = 120;
const HITBOX_H = 160;

const PLAYER_MAX_HEALTH = 100;
const ENEMY_DAMAGE = 34;
const DAMAGE_COOLDOWN = 1000;
const HURT_DURATION = 400;
const KNIGHT_HURT_FRAMES = 3;
const DEAD_DURATION = 1200;
const KNIGHT_DEAD_FRAMES = 6;

// === STATE ===
let left = 100;
let bottom = 250;
let vx = 0, vy = 0;
let facing = 1;
let attacking = false;
let attackStartedAt = 0;
let playerHealth = PLAYER_MAX_HEALTH;
let lastDamageTime = 0;
let score = 0;
let gameOver = false;
let hurt = false;
let hurtStartedAt = 0;
let hurtFrame = 0;
let dying = false;
let dyingStartedAt = 0;
let deadFrame = 0;

const keys = new Set();

let walkFrame = 0;
let runFrame = 0;
let attackFrame = 0;
let enemyAnimFrame = 0;

const Ritter1 = document.getElementById('Ritter1');
const Ritter2 = document.getElementById('Ritter2');

// Create UI elements
const healthBar = document.createElement('div');
healthBar.id = 'healthBar';
healthBar.style.cssText = `
  position: fixed;
  top: 20px;
  left: 20px;
  width: 200px;
  height: 30px;
  background: #333;
  border: 3px solid #fff;
  border-radius: 5px;
  overflow: hidden;
  z-index: 1000;
`;

const healthFill = document.createElement('div');
healthFill.id = 'healthFill';
healthFill.style.cssText = `
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #ff0000, #ff6666);
  transition: width 0.3s;
`;
healthBar.appendChild(healthFill);
document.body.appendChild(healthBar);

const scoreDisplay = document.createElement('div');
scoreDisplay.id = 'score';
scoreDisplay.style.cssText = `
  position: fixed;
  top: 60px;
  left: 20px;
  font-size: 24px;
  color: #fff;
  font-family: Arial, sans-serif;
  text-shadow: 2px 2px 4px #000;
  z-index: 1000;
`;
scoreDisplay.textContent = 'Score: 0';
document.body.appendChild(scoreDisplay);

const gameOverScreen = document.createElement('div');
gameOverScreen.id = 'gameOver';
gameOverScreen.style.cssText = `
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 48px;
  color: #ff0000;
  font-family: Arial, sans-serif;
  text-shadow: 3px 3px 6px #000;
  display: none;
  z-index: 1000;
  text-align: center;
`;
gameOverScreen.innerHTML = 'GAME OVER<br><span style="font-size: 24px;">Press R to Restart</span>';
document.body.appendChild(gameOverScreen);

window.addEventListener('load', () => {
  document.querySelectorAll('.enemyc').forEach(el => el.remove());
});

const enemies = [];

// === INPUT ===
function onKeyDown(e){
  if (gameOver && e.code === 'KeyR') {
    restartGame();
    return;
  }
  if (gameOver || hurt || dying) return;
  
  keys.add(e.code);
  if (e.code === 'KeyD' && !attacking){
    startAttack();
  }
}
function onKeyUp(e){
  keys.delete(e.code);
}
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// === ATTACK ===
function startAttack(){
  attacking = true;
  attackStartedAt = performance.now();
  attackFrame = 0;
  Ritter1.src = 'img/Knight_1/Attack 2.png';
}

function attackWindowActive(now){
  const elapsed = now - attackStartedAt;
  return elapsed >= ATTACK_ACTIVE_START && elapsed <= ATTACK_ACTIVE_END;
}

function endAttack(){
  attacking = false;
  if (!hurt) {
    Ritter1.src = 'img/Knight_1/Walk.png';
  }
}

// === HURT ===
function startHurt(){
  hurt = true;
  hurtStartedAt = performance.now();
  hurtFrame = 0;
  // Set both knights to hurt animation
  Ritter1.src = 'img/Knight_1/Hurt.png';
  Ritter2.src = 'img/Knight_1/Hurt.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
}

function endHurt(){
  hurt = false;
  if (!attacking) {
    // Reset both sprites to their normal animations
    Ritter1.src = 'img/Knight_1/Walk.png';
    Ritter2.src = 'img/Knight_1/Run.png';
  }
}

// === DEATH ===
function startDeath(){
  dying = true;
  dyingStartedAt = performance.now();
  deadFrame = 0;
  // Set both knights to dead animation
  Ritter1.src = 'img/Knight_1/Dead.png';
  Ritter2.src = 'img/Knight_1/Dead.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
  // Make sure the correct sprite is visible
  Ritter1.style.visibility = 'visible';
  Ritter2.style.visibility = 'hidden';
}

function endDeath(){
  dying = false;
  gameOver = true;
  gameOverScreen.style.display = 'block';
}

// === ENEMIES ===
function spawnEnemy(){
  if (enemies.length >= ENEMY_MAX || gameOver) return;
  const img = document.createElement('img');
  img.className = 'enemyc';
  img.src = 'img/Skeleton_Warrior/Run+attack.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';

  const minBottom = 120;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 520));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));

  const enemy = {
    el: img,
    left: window.innerWidth + 80,
    bottom: bottomPos,
    width: FRAME_W,
    height: 200,
    speed: ENEMY_SPEED,
    frame: 0,
    alive: true,
    dying: false,
    deathStartTime: 0
  };

  img.style.left = enemy.left + 'px';
  img.style.bottom = enemy.bottom + 'px';
  img.style.objectPosition = '0px';
  document.body.appendChild(img);
  enemies.push(enemy);
}
let spawnTimer = 0;

// === GAME MANAGEMENT ===
function updateHealth(amount) {
  playerHealth = Math.max(0, Math.min(PLAYER_MAX_HEALTH, playerHealth + amount));
  const healthPercent = (playerHealth / PLAYER_MAX_HEALTH) * 100;
  healthFill.style.width = healthPercent + '%';
  
  // Check for death immediately
  if (playerHealth <= 0 && !dying && !gameOver) {
    // Cancel hurt state if active
    hurt = false;
    attacking = false;
    startDeath();
    return true; // Signal that player died
  }
  return false;
}

function updateScore(points) {
  score += points;
  scoreDisplay.textContent = 'Score: ' + score;
}

function restartGame() {
  gameOver = false;
  dying = false;
  hurt = false;
  attacking = false;
  playerHealth = PLAYER_MAX_HEALTH;
  score = 0;
  left = 100;
  bottom = 250;
  lastDamageTime = 0;
  
  updateHealth(0);
  updateScore(0);
  gameOverScreen.style.display = 'none';
  
  enemies.forEach(e => e.el.remove());
  enemies.length = 0;
  
  spawnTimer = 0;
  
  // Reset both sprites to correct animations
  Ritter1.src = 'img/Knight_1/Walk.png';
  Ritter2.src = 'img/Knight_1/Run.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
  Ritter1.style.visibility = 'visible';
  Ritter2.style.visibility = 'hidden';
  
  setTimeout(spawnEnemy, 600);
}

function killEnemy(enemy) {
  enemy.dying = true;
  enemy.deathStartTime = performance.now();
  enemy.deathFrame = 0;
  enemy.el.src = 'img/Skeleton_Warrior/Dead.png';
  enemy.el.style.objectPosition = '0px';
  updateScore(100);
}

// === UTILS ===
function clamp(v, min, max){ return v < min ? min : (v > max ? max : v); }
function rectsOverlap(a, b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function getKnightRect(){
  return { x: left + 40, y: bottom, w: 80, h: 180 };
}
function getKnightHitbox(){
  const k = getKnightRect();
  const hx = facing === 1 ? k.x + k.w : k.x - HITBOX_W;
  const hy = k.y + (k.h - HITBOX_H) * 0.5;
  return { x: hx, y: hy, w: HITBOX_W, h: HITBOX_H };
}

// === MAIN LOOP ===
let last = performance.now();
function loop(now){
  if (gameOver) {
    requestAnimationFrame(loop);
    return;
  }
  
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Handle death animation first
  if (dying) {
    const elapsed = now - dyingStartedAt;
    if (elapsed >= (deadFrame + 1) * (DEAD_DURATION / KNIGHT_DEAD_FRAMES)){
      deadFrame = Math.min(deadFrame + 1, KNIGHT_DEAD_FRAMES - 1);
      Ritter1.style.objectPosition = `-${deadFrame * FRAME_W}px`;
      Ritter2.style.objectPosition = `-${deadFrame * FRAME_W}px`;
    }
    if (elapsed >= DEAD_DURATION){
      endDeath();
    }
    requestAnimationFrame(loop);
    return;
  }

  spawnTimer += dt * 1000;
  if (spawnTimer >= ENEMY_SPAWN_INTERVAL){
    spawnTimer = 0;
    spawnEnemy();
  }

  const up = keys.has('ArrowUp');
  const down = keys.has('ArrowDown');
  const leftKey = keys.has('ArrowLeft');
  const rightKey = keys.has('ArrowRight');
  const sprint = keys.has('ControlLeft') || keys.has('ControlRight');

  vx = (rightKey ? 1 : 0) - (leftKey ? 1 : 0);
  vy = (up ? 1 : 0) - (down ? 1 : 0);

  if (vx !== 0 && vy !== 0){
    const inv = 1 / Math.sqrt(2);
    vx *= inv; vy *= inv;
  }

  if (rightKey && !leftKey) facing = 1;
  else if (leftKey && !rightKey) facing = -1;

  const speed = sprint ? SPEED_SPRINT : SPEED_WALK;
  left += vx * speed * dt;
  bottom += vy * speed * dt;

  const margin = 10;
  const groundMin = 100;
  left = clamp(left, margin, window.innerWidth - FRAME_W - margin);
  bottom = clamp(bottom, groundMin, window.innerHeight - 200);

  Ritter1.style.visibility = sprint ? 'hidden' : 'visible';
  Ritter2.style.visibility = sprint ? 'visible' : 'hidden';

  Ritter1.style.left = left + 'px';
  Ritter1.style.bottom = bottom + 'px';
  Ritter2.style.left = left + 'px';
  Ritter2.style.bottom = bottom + 'px';

  const moving = vx !== 0 || vy !== 0;

  if (hurt){
    const elapsed = now - hurtStartedAt;
    if (elapsed >= (hurtFrame + 1) * (HURT_DURATION / KNIGHT_HURT_FRAMES)){
      hurtFrame = Math.min(hurtFrame + 1, KNIGHT_HURT_FRAMES - 1);
      Ritter1.style.objectPosition = `-${hurtFrame * FRAME_W}px`;
      Ritter2.style.objectPosition = `-${hurtFrame * FRAME_W}px`;
    }
    if (elapsed >= HURT_DURATION){
      endHurt();
    }
  } else if (attacking){
    const elapsed = now - attackStartedAt;
    if (elapsed >= (attackFrame + 1) * (ATTACK_DURATION / KNIGHT_ATTACK_FRAMES)){
      attackFrame = Math.min(attackFrame + 1, KNIGHT_ATTACK_FRAMES - 1);
      Ritter1.style.objectPosition = `-${attackFrame * FRAME_W}px`;
    }
    if (attackWindowActive(now)){
      const hb = getKnightHitbox();
      for (let i = enemies.length - 1; i >= 0; i--){
        const e = enemies[i];
        if (!e.alive || e.dying) continue;
        const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
        if (rectsOverlap(hb, er)){
          killEnemy(e);
        }
      }
    }
    if (elapsed >= ATTACK_DURATION){
      endAttack();
    }
  } else if (moving) {
    const advance = 12 * dt;
    if (sprint){
      runFrame = (runFrame + advance) % KNIGHT_RUN_FRAMES;
      Ritter2.style.objectPosition = `-${Math.floor(runFrame) * FRAME_W}px`;
    } else {
      walkFrame = (walkFrame + advance) % KNIGHT_WALK_FRAMES;
      Ritter1.style.objectPosition = `-${Math.floor(walkFrame) * FRAME_W}px`;
    }
  }

  // No flipping - knight always faces right
  const scaleX = '1';
  Ritter1.style.transform = `scaleX(${scaleX})`;
  Ritter2.style.transform = `scaleX(${scaleX})`;
  Ritter1.style.transformOrigin = 'center';
  Ritter2.style.transformOrigin = 'center';

  enemyAnimFrame = (enemyAnimFrame + 12 * dt) % ENEMY_FRAME_COUNT;
  for (let i = enemies.length - 1; i >= 0; i--){
    const e = enemies[i];
    if (!e.alive){
      enemies.splice(i, 1);
      continue;
    }

    // Handle enemy death animation
    if (e.dying) {
      const elapsed = now - e.deathStartTime;
      const frameTime = ENEMY_DEATH_DURATION / ENEMY_DEATH_FRAMES;
      
      if (elapsed >= (e.deathFrame + 1) * frameTime){
        e.deathFrame = Math.min(e.deathFrame + 1, ENEMY_DEATH_FRAMES - 1);
        e.el.style.objectPosition = `-${e.deathFrame * FRAME_W}px`;
      }
      
      // Remove enemy after death animation completes
      if (elapsed >= ENEMY_DEATH_DURATION){
        e.alive = false;
        e.el.remove();
      }
      continue;
    }

    e.left -= e.speed * dt;
    e.el.style.left = e.left + 'px';
    e.el.style.bottom = e.bottom + 'px';
    e.el.style.objectPosition = `-${Math.floor(enemyAnimFrame) * FRAME_W}px`;

    const k = getKnightRect();
    const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
    if (rectsOverlap(k, er)){
      // Damage player
      if (now - lastDamageTime > DAMAGE_COOLDOWN && !hurt && !dying) {
        const died = updateHealth(-ENEMY_DAMAGE);
        lastDamageTime = now;
        
        // Only start hurt animation if player didn't die
        if (!died) {
          startHurt();
          // Knockback
          left = clamp(left + facing * -80, margin, window.innerWidth - FRAME_W - margin);
        }
      }
    }

    if (e.left < -FRAME_W - 20){
      e.el.remove();
      enemies.splice(i, 1);
    }
  }

  requestAnimationFrame(loop);
}

function initSprites(){
  for (const el of [Ritter1, Ritter2]){
    el.style.position = 'absolute';
    el.style.left = left + 'px';
    el.style.bottom = bottom + 'px';
    el.style.pointerEvents = 'none';
    el.draggable = false;
  }
  Ritter1.src = 'img/Knight_1/Walk.png';
  Ritter2.src = 'img/Knight_1/Run.png';

  document.querySelectorAll('.enemyc').forEach(el => el.remove());
}

initSprites();
requestAnimationFrame(loop);
setTimeout(spawnEnemy, 600);