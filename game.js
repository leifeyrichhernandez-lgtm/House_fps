const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const WEAPONS = {
  revolver: { name: 'Revolver', maxAmmo: 6,  dmg: 55,  reloadTime: 1000, recoil: 35, color: '#777', barrel: '#555' },
  pistol:   { name: '9mm',      maxAmmo: 12, dmg: 35,  reloadTime: 700,  recoil: 20, color: '#333', barrel: '#222' },
  deagle:   { name: 'Deagle',   maxAmmo: 7,  dmg: 100, reloadTime: 1250, recoil: 55, color: '#bbb', barrel: '#888' }
};

let weapon = WEAPONS.revolver;
let health = 100, ammo = 6, isReloading = false, wave = 1, kills = 0;
let isPlaying = false, isGameOver = false, recoilOffset = 0, muzzleTimer = 0, damageFlash = 0;

const MAP_STR = [
  "################",
  "#..............#",
  "#..##......##..#",
  "#..##......##..#",
  "#..............#",
  "#......##......#",
  "#..............#",
  "#..##......##..#",
  "#..##......##..#",
  "#..............#",
  "#......##......#",
  "#..............#",
  "#..##......##..#",
  "#..##......##..#",
  "#..............#",
  "################"
];
const MAP = MAP_STR.map(function(row) {
  return row.split('').map(function(ch) { return ch === '#' ? 1 : 0; });
});

const player = { x: 8.0, y: 8.0, dir: 0 };
let zombies = [];

function spawnWave(w) {
  document.getElementById('wave-display').innerText = 'BOLGE: ' + w;
  zombies = [];
  const count = 4 + w * 2;
  for (let i = 0; i < count; i++) {
    let zx = 2.5, zy = 2.5;
    for (let tries = 0; tries < 50; tries++) {
      const tx = 1.5 + Math.random() * 13;
      const ty = 1.5 + Math.random() * 13;
      if (MAP[Math.floor(ty)][Math.floor(tx)] === 0 && Math.hypot(tx - player.x, ty - player.y) > 4.5) {
        zx = tx;
        zy = ty;
        break;
      }
    }
    zombies.push({
      x: zx,
      y: zy,
      hp: 100,
      speed: 1.5 + Math.random() * (0.4 + w * 0.15),
      hitFlash: 0,
      cooldown: 0
    });
  }
}

function updateHUD() {
  document.getElementById('health-display').innerText = 'LIV: ' + Math.max(0, health);
  document.getElementById('ammo-display').innerText = isReloading ? 'RELOADER...' : weapon.name.toUpperCase() + ': ' + ammo + ' / ' + weapon.maxAmmo;
  document.getElementById('score-display').innerText = 'DRAB: ' + kills;
  document.getElementById('reload-hint').style.display = (ammo === 0 && !isReloading) ? 'block' : 'none';
}

function startGameWith(type) {
  if (isGameOver) { location.reload(); return; }
  weapon = WEAPONS[type] || WEAPONS.revolver;
  ammo = weapon.maxAmmo;
  updateHUD();
  isPlaying = true;
  document.getElementById('overlay').style.display = 'none';
  if (canvas.requestPointerLock) {
    try { canvas.requestPointerLock(); } catch (e) {}
  }
}

document.querySelectorAll('.play-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    startGameWith(btn.getAttribute('data-weapon'));
  });
});

const keys = {};
window.addEventListener('keydown', function(e) {
  keys[e.code] = true;
  if (e.code === 'KeyR' && isPlaying && !isReloading && ammo < weapon.maxAmmo) reload();
  if (e.code === 'Space' && isPlaying) shoot();
});
window.addEventListener('keyup', function(e) { keys[e.code] = false; });

let lastMouseX = null;
window.addEventListener('mousemove', function(e) {
  if (!isPlaying || isGameOver) return;
  if (document.pointerLockElement === canvas) {
    player.dir += e.movementX * 0.0025;
  } else {
    if (lastMouseX !== null) player.dir += (e.clientX - lastMouseX) * 0.005;
    lastMouseX = e.clientX;
  }
});

window.addEventListener('mousedown', function(e) {
  if (!isPlaying || e.button !== 0 || isGameOver) return;
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    try { canvas.requestPointerLock(); } catch (err) {}
  }
  shoot();
});

function reload() {
  isReloading = true;
  updateHUD();
  setTimeout(function() {
    ammo = weapon.maxAmmo;
    isReloading = false;
    updateHUD();
  }, weapon.reloadTime);
}

function shoot() {
  if (isReloading || isGameOver) return;
  if (ammo <= 0) { document.getElementById('reload-hint').style.display = 'block'; return; }

  ammo--;
  recoilOffset = weapon.recoil;
  muzzleTimer = 0.06;
  updateHUD();

  let bestZombie = null;
  let bestDist = 999;

  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    const dx = z.x - player.x;
    const dy = z.y - player.y;
    const dist = Math.hypot(dx, dy);
    let angle = Math.atan2(dy, dx) - player.dir;
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;

    const hitWidth = 0.35 / dist;
    if (Math.abs(angle) < Math.max(0.06, hitWidth) && dist < bestDist) {
      bestDist = dist;
      bestZombie = z;
    }
  }

  if (bestZombie) {
    bestZombie.hp -= weapon.dmg;
    bestZombie.hitFlash = 0.12;
    bestZombie.x += Math.cos(player.dir) * 0.35;
    bestZombie.y += Math.sin(player.dir) * 0.35;

    const hm = document.getElementById('hitmarker');
    hm.style.opacity = '1';
    setTimeout(function() { hm.style.opacity = '0'; }, 120);

    if (bestZombie.hp <= 0) {
      kills++;
      zombies.splice(zombies.indexOf(bestZombie), 1);
      updateHUD();
      if (zombies.length === 0) {
        wave++;
        setTimeout(function() { spawnWave(wave); }, 1200);
      }
    }
  }
}

function canMove(nx, ny) {
  return MAP[Math.floor(ny)] && MAP[Math.floor(ny)][Math.floor(nx)] === 0;
}

function render3D() {
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#0a0d14';
  ctx.fillRect(0, 0, w, h / 2);
  ctx.fillStyle = '#181c18';
  ctx.fillRect(0, h / 2, w, h / 2);

  const fov = Math.PI / 3;
  const numRays = Math.floor(w / 3);
  const zBuffer = new Array(numRays);

  for (let i = 0; i < numRays; i++) {
    const rayAngle = (player.dir - fov / 2) + (i / numRays) * fov;
    const sin = Math.sin(rayAngle), cos = Math.cos(rayAngle);
    let dist = 0, hit = false;

    while (!hit && dist < 18) {
      dist += 0.05;
      const rx = Math.floor(player.x + cos * dist);
      const ry = Math.floor(player.y + sin * dist);
      if (MAP[ry] && MAP[ry][rx] === 1) hit = true;
    }

    const correctedDist = dist * Math.cos(rayAngle - player.dir);
    zBuffer[i] = correctedDist;

    if (hit) {
      const wallHeight = h / correctedDist;
      const centerFactor = 1 - Math.abs((i / numRays) - 0.5) * 1.1;
      const flashBoost = muzzleTimer > 0 ? 80 : 0;
      const light = Math.max(25, Math.min(180, (190 / (correctedDist * 0.65)) * Math.max(0.35, centerFactor) + flashBoost));
      ctx.fillStyle = 'rgb(' + Math.floor(light * 0.8) + ',' + Math.floor(light * 0.85) + ',' + Math.floor(light) + ')';
      ctx.fillRect(i * 3, (h - wallHeight) / 2, 4, wallHeight);
    }
  }

  zombies.sort(function(a, b) {
    return Math.hypot(b.x - player.x, b.y - player.y) - Math.hypot(a.x - player.x, a.y - player.y);
  });

  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    const dx = z.x - player.x, dy = z.y - player.y;
    const dist = Math.hypot(dx, dy);
    let angle = Math.atan2(dy, dx) - player.dir;
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;

    if (Math.abs(angle) < fov * 0.75 && dist > 0.4) {
      const screenX = (0.5 + angle / fov) * w;
      const rayIdx = Math.floor(screenX / 3);
      if (rayIdx >= 0 && rayIdx < numRays && zBuffer[rayIdx] < dist) continue;

      const spriteH = (h / dist) * 0.85;
      const spriteW = spriteH * 0.45;
      const topY = (h - spriteH) / 2 + spriteH * 0.1;

      ctx.fillStyle = z.hitFlash > 0 ? '#ffffff' : '#2e6b36';
      ctx.fillRect(screenX - spriteW / 2, topY + spriteH * 0.25, spriteW, spriteH * 0.75);
      ctx.fillStyle = z.hitFlash > 0 ? '#ffffff' : '#639e5d';
      ctx.fillRect(screenX - spriteW * 0.32, topY, spriteW * 0.64, spriteH * 0.25);
      ctx.fillStyle = '#ff2222';
      ctx.fillRect(screenX - spriteW * 0.18, topY + spriteH * 0.08, spriteW * 0.1, spriteW * 0.1);
      ctx.fillRect(screenX + spriteW * 0.08, topY + spriteH * 0.08, spriteW * 0.1, spriteW * 0.1);
    }
  }

  const gunX = w * 0.62;
  const gunY = h - 150 + recoilOffset + (isReloading ? 90 : 0);
  if (muzzleTimer > 0) {
    ctx.fillStyle = 'rgba(255, 190, 50, 0.85)';
    ctx.beginPath();
    ctx.arc(gunX + 20, gunY - 30, 55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = weapon.barrel;
  ctx.fillRect(gunX, gunY - 40, 36, 90);
  ctx.fillStyle = weapon.color;
  ctx.fillRect(gunX - 6, gunY + 20, 48, 150);

  const mapScale = 8;
  const ox = w - 16 * mapScale - 24;
  const oy = 65;
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = MAP[r][c] === 1 ? '#444' : 'rgba(20,20,20,0.7)';
      ctx.fillRect(ox + c * mapScale, oy + r * mapScale, mapScale, mapScale);
    }
  }
  ctx.fillStyle = '#ff3333';
  for (let i = 0; i < zombies.length; i++) {
    ctx.fillRect(ox + zombies[i].x * mapScale - 2, oy + zombies[i].y * mapScale - 2, 4, 4);
  }
  ctx.fillStyle = '#00ff88';
  ctx.fillRect(ox + player.x * mapScale - 2, oy + player.y * mapScale - 2, 5, 5);

  if (damageFlash > 0) {
    ctx.fillStyle = 'rgba(200, 0, 0, ' + damageFlash + ')';
    ctx.fillRect(0, 0, w, h);
  }
}

spawnWave(wave);
updateHUD();

let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (isPlaying && !isGameOver) {
    const moveSpeed = 4.2 * dt;
    const rotSpeed = 2.4 * dt;

    if (keys['ArrowLeft']) player.dir -= rotSpeed;
    if (keys['ArrowRight']) player.dir += rotSpeed;

    let mx = 0, my = 0;
    if (keys['KeyW']) { mx += Math.cos(player.dir) * moveSpeed; my += Math.sin(player.dir) * moveSpeed; }
    if (keys['KeyS']) { mx -= Math.cos(player.dir) * moveSpeed; my -= Math.sin(player.dir) * moveSpeed; }if (keys['KeyA']) { mx += Math.sin(player.dir) * moveSpeed; my -= Math.cos(player.dir) * moveSpeed; }
if (keys['KeyD']) { mx -= Math.sin(player.dir) * moveSpeed; my += Math.cos(player.dir) * moveSpeed; }
if (canMove(player.x + mx, player.y)) player.x += mx;
if (canMove(player.x, player.y + my)) player.y += my;
if (recoilOffset > 0) recoilOffset = Math.max(0, recoilOffset - dt * 180);
if (muzzleTimer > 0) muzzleTimer -= dt;
if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt * 1.5);
for (let i = 0; i < zombies.length; i++) {
const z = zombies[i];
if (z.hitFlash > 0) z.hitFlash -= dt;
const dx = player.x - z.x, dy = player.y - z.y;
const dist = Math.hypot(dx, dy);
if (dist > 0.85) {
const vx = (dx / dist) * z.speed * dt;
const vy = (dy / dist) * z.speed * dt;
if (canMove(z.x + vx, z.y)) z.x += vx;
if (canMove(z.x, z.y + vy)) z.y += vy;
} else {
z.cooldown -= dt;
if (z.cooldown <= 0) {
health -= 20;
z.cooldown = 1.0;
damageFlash = 0.45;
updateHUD();
if (health <= 0) {
isGameOver = true;
isPlaying = false;
if (document.exitPointerLock) document.exitPointerLock();
document.getElementById('overlay-title').innerText = 'DU DODE';
document.getElementById('overlay-desc').innerText = 'Bolge ' + wave + ' | Drab: ' + kills;
document.getElementById('weapon-menu').innerHTML = 'PROEV IGEN';
document.getElementById('overlay').style.display = 'flex';
}
}
}
}
}
render3D();
}
requestAnimationFrame(loop);
