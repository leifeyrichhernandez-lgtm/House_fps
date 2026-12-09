```javascript
const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl');
const promptEl = document.getElementById('prompt');
const roomNameEl = document.getElementById('roomName');
const classLabelEl = document.getElementById('classLabel');
const classPerkEl = document.getElementById('classPerk');
const killCountEl = document.getElementById('killCount');
const hpTextEl = document.getElementById('hpText');
const maxHpTextEl = document.getElementById('maxHpText');
const hpBarFillEl = document.getElementById('hpBarFill');
const ammoHudEl = document.getElementById('ammoHud');
const weaponLabelEl = document.getElementById('weaponLabel');
const ammoTextEl = document.getElementById('ammoText');
const reloadHintEl = document.getElementById('reloadHint');
const crosshairEl = document.getElementById('crosshair');
const sniperScopeEl = document.getElementById('sniperScope');
const startMenu = document.getElementById('startMenu');
const wardrobeMenu = document.getElementById('wardrobeMenu');
const gunCabinetMenu = document.getElementById('gunCabinetMenu');
const gameOverMenu = document.getElementById('gameOverMenu');
const levelClearMenu = document.getElementById('levelClearMenu');
const vsSource = 'attribute vec3 aPos; attribute vec3 aColor; uniform mat4 uMatrix; varying vec3 vColor; void main() { gl_Position = uMatrix * vec4(aPos, 1.0); vColor = aColor; }';
const fsSource = 'precision mediump float; varying vec3 vColor; void main() { gl_FragColor = vec4(vColor, 1.0); }';
function createShader(type, source) {
const s = gl.createShader(type);
gl.shaderSource(s, source);
gl.compileShader(s);
return s;
}
const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program);
gl.useProgram(program);
let currentLevel = 1;
let roomData = buildRoom();
function createBuffer(data) {
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
return buf;
}
let roomPosBuf = createBuffer(roomData.vertices);
let roomColBuf = createBuffer(roomData.colors);
const dynPosBuf = gl.createBuffer();
const dynColBuf = gl.createBuffer();
const aPosLoc = gl.getAttribLocation(program, 'aPos');
const aColLoc = gl.getAttribLocation(program, 'aColor');
gl.enableVertexAttribArray(aPosLoc);
gl.enableVertexAttribArray(aColLoc);
let px = 0, pz = 6, hp = 100, maxHp = 100;
let jumpY = 0, jumpVel = 0, isGrounded = true;
let playerClass = 'assassin', gameStarted = false;
let character = 'mand', weapon = 'knife';
let yaw = 0, pitch = 0, walkCycle = 0, menuOpen = true, isDead = false;
let isAiming = false, isFiring = false, fireCooldown = 0, muzzleFlash = 0;
let reloadTimer = 0, punchTimer = 0, punchHand = 0, medkitHold = 0;
let dashTimer = 0, dashCooldown = 0, dashDirX = 0, dashDirZ = 0, medicHealTimer = 5.0;
const keys = {};
const maxAmmo = { none: 0, knife: 0, pistol: 15, shotgun: 8, rifle: 30, sniper: 5 };
const currentAmmo = { none: 0, knife: 0, pistol: 15, shotgun: 8, rifle: 30, sniper: 5 };
const unlocked = { vest: false, watch: false, boots: false };
const equipped = { vest: false, watch: false, boots: false };
function getDamageMultiplier() {
return (playerClass === 'tanky') ? 0.55 : 1.0;
}
function getMoveSpeedMultiplier() {
return (playerClass === 'tanky') ? 0.62 : 1.0;
}
function updateAmmoHUD() {
if (weapon === 'none') { ammoHudEl.style.display = 'none'; return; }
ammoHudEl.style.display = 'block';
if (weapon === 'knife') {
weaponLabelEl.textContent = 'TAKTISK KNIV';
ammoTextEl.textContent = 'NÆRKAMP';
reloadHintEl.textContent = '';
return;
}
const titles = { pistol: '9MM PISTOL', shotgun: 'HAGLGEVÆR', rifle: 'M4 KARABIN', sniper: 'SNIPER RIFFEL' };
weaponLabelEl.textContent = titles[weapon];
ammoTextEl.textContent = currentAmmo[weapon] + ' / ' + maxAmmo[weapon];
if (reloadTimer > 0) reloadHintEl.textContent = 'GENLADER...';
else if (currentAmmo[weapon] === 0) reloadHintEl.textContent = 'TOMT MAGASIN - TRYK [R]';
else reloadHintEl.textContent = '';
}
function startReload() {
if (weapon === 'none' || weapon === 'knife' || reloadTimer > 0) return;
if (currentAmmo[weapon] >= maxAmmo[weapon]) return;
reloadTimer = (weapon === 'sniper') ? 2.2 : 1.5;
isAiming = false;
updateAmmoHUD();
}
window.selectPlayerClass = function(cls) {
playerClass = cls;
document.getElementById('clsAssassin').classList.toggle('active', cls === 'assassin');
document.getElementById('clsTanky').classList.toggle('active', cls === 'tanky');
document.getElementById('clsMedic').classList.toggle('active', cls === 'medic');
};
window.startGame = function() {
gameStarted = true;
menuOpen = false;
if (startMenu) startMenu.style.display = 'none';
if (playerClass === 'tanky') {
maxHp = 200;
classLabelEl.textContent = 'Tanky';
classPerkEl.textContent = '200 HP • Langsom • Lav skade';
setWeapon('none');
} else if (playerClass === 'medic') {
maxHp = 100;
medicHealTimer = 5.0;
classLabelEl.textContent = 'Medic';
classPerkEl.textContent = '+5 HP hver 5. sek.';
setWeapon('none');
} else {
maxHp = 100;
classLabelEl.textContent = 'Assassin';
classPerkEl.textContent = 'Q: Dash • Starter med kniv';
setWeapon('knife');
}
maxHpTextEl.textContent = maxHp;
updateHP(maxHp);
canvas.focus();
if (canvas.requestPointerLock) canvas.requestPointerLock();
};
window.startNextLevel = function() {
currentLevel = 2;
roomData = buildSkyscraperRoom();
roomPosBuf = createBuffer(roomData.vertices);
roomColBuf = createBuffer(roomData.colors);
resetCombatForLevel();
killCountEl.textContent = '0';
px = 0; pz = -12; yaw = Math.PI; pitch = 0;
updateHP(maxHp);
if (levelClearMenu) levelClearMenu.style.display = 'none';
menuOpen = false;
canvas.focus();
if (canvas.requestPointerLock) canvas.requestPointerLock();
};
window.setCharacter = function(c) {
character = c;
document.getElementById('btnMand').classList.toggle('active', c === 'mand');
document.getElementById('btnKvinde').classList.toggle('active', c === 'kvinde');
};
window.toggleEquip = function(item) {
if (!unlocked[item]) return;
equipped[item] = !equipped[item];
updateMenuButtons();
};
window.setWeapon = function(w) {
weapon = w;
reloadTimer = 0;
isAiming = false;
['none', 'knife', 'pistol', 'shotgun', 'rifle', 'sniper'].forEach(id => {
const btn = document.getElementById('wep' + id.charAt(0).toUpperCase() + id.slice(1));
if (btn) btn.classList.toggle('active', w === id);
});
updateAmmoHUD();
};
window.closeMenus = function() {
wardrobeMenu.style.display = 'none';
gunCabinetMenu.style.display = 'none';
if (gameStarted) menuOpen = false;
canvas.focus();
if (canvas.requestPointerLock) canvas.requestPointerLock();
};
function updateMenuButtons() {
const names = { vest: 'Skudsikker vest', watch: 'Guldur', boots: 'Taktiske støvler' };
const ids = { vest: 'btnVest', watch: 'btnWatch', boots: 'btnBoots' };
for (let k in names) {
const btn = document.getElementById(ids[k]);
btn.disabled = !unlocked[k];
btn.textContent = !unlocked[k] ? (names[k] + ' (Ikke fundet i huset)') : (names[k] + (equipped[k] ? ' [PÅ]' : ' [TAG PÅ]'));
btn.classList.toggle('active', equipped[k]);
}
}
function openMenu(el) {
menuOpen = true; isAiming = false; isFiring = false;
if (el) el.style.display = 'block';
if (document.exitPointerLock) document.exitPointerLock();
for (let k in keys) keys[k] = false;
}
function updateHP(newHp) {
hp = Math.max(0, Math.min(maxHp, newHp));
hpTextEl.textContent = Math.round(hp);
hpBarFillEl.style.width = ((hp / maxHp) * 100) + '%';
if (hp <= 0 && !isDead) {
isDead = true;
document.getElementById('finalKills').textContent = kills;
openMenu(gameOverMenu);
}
}
updateHP(100);
function getCurrentRoom() {
if (currentLevel === 2) return 'Bane 2: Skyskraber-kontor';
if (pz > 68 || pz < -20 || px < -22 || px > 24) return 'Udendørs (Haven)';
if (pz <= 20) return 'Soveværelse';
if (px >= -4 && px <= 4 && pz > 20 && pz <= 56) return 'Gang';
if (px < -4 && pz > 20 && pz <= 38) return 'Køkken';
if (px > 4 && pz > 20 && pz <= 38) return 'Stue';
if (px < -4 && pz > 38 && pz <= 54) return 'Toilet';
if (px > 4 && pz > 38 && pz <= 54) return 'Værelse';
return 'Entré';
}
function isNearWardrobe() { return currentLevel === 1 && px > 13.0 && px < 20.0 && pz > -10.5 && pz < 0.0; }
function isNearGunCabinet() { return currentLevel === 1 && px > 13.0 && px < 20.0 && pz >= 0.5 && pz < 8.5; }
function isNearMedCabinet() { return currentLevel === 2 && px < -18.0 && Math.abs(pz) < 3.0; }
function getNearbyDoor() {
for (const d of roomData.doors) {
const dx = (d.axis === 'z') ? (px - d.center) : (px - d.pos);
const dz = (d.axis === 'z') ? (pz - d.pos) : (pz - d.center);
if (Math.hypot(dx, dz) < 4.2) return d;
}
return null;
}
function getNearbyItem() {
for (const it of (roomData.items || [])) {
if (!it.collected && Math.hypot(px - it.x, pz - it.z) < 3.5) return it;
}
return null;
}
function showLevelClear() {
if (!levelClearMenu) return;
const titleEl = levelClearMenu.querySelector('h2');
const descEl = levelClearMenu.querySelector('p');
const btnEl = levelClearMenu.querySelector('button');
if (currentLevel === 1) {
titleEl.textContent = 'BANE 1 KLARET!';
descEl.textContent = 'Du besejrede Minibossen! Klar til næste mission i skyskraberen?';
btnEl.style.display = 'inline-block';
} else {
titleEl.textContent = 'BANE 2 KLARET! DU VANDT SPILLET!';
descEl.textContent = 'Du besejrede Skyskraber-Bossen og reddede kontoret!';
btnEl.style.display = 'none';
}
openMenu(levelClearMenu);
}
function shootWeapon(py) {
const dmgMult = getDamageMultiplier();
if (weapon === 'none' || weapon === 'knife') {
if (punchTimer <= 0) {
punchTimer = 0.28;
punchHand = 1 - punchHand;
const fx = Math.sin(yaw), fz = -Math.cos(yaw);
const range = (weapon === 'knife') ? 2.9 : 2.3;
const baseDmg = (weapon === 'knife') ? 65 : 35;
for (let j = enemies.length - 1; j >= 0; j--) {
const e = enemies[j];
const dx = e.x - px, dz = e.z - pz;
const dist = Math.hypot(dx, dz);
if (dist < range && (dx * fx + dz * fz) / dist > 0.45) {
e.hp -= baseDmg * dmgMult;
addSpark(e.x, 1.4, e.z, [0.9, 0.1, 0.1]);
if (e.hp <= 0) {
const deadEnemy = enemies.splice(j, 1)[0];
kills++;
killCountEl.textContent = kills;
if (deadEnemy.type === 'bomber') {
triggerExplosion(deadEnemy.x, deadEnemy.z, (dmg) => updateHP(hp - dmg * (equipped.vest ? 0.5 : 1.0)), (k) => { killCountEl.textContent = k; }, currentLevel);
} else if (deadEnemy.type === 'boss') {
bossDefeated = true;
showLevelClear();
}
}
}
}
}
return;
}
if (fireCooldown > 0 || reloadTimer > 0) return;
if (currentAmmo[weapon] <= 0) { updateAmmoHUD(); return; }
currentAmmo[weapon]--;
updateAmmoHUD();
muzzleFlash = 0.06;
const cy = Math.cos(yaw), sy = Math.sin(yaw);
const cp = Math.cos(pitch), sp = Math.sin(pitch);
const fx = sy * cp, fy = -sp, fz = -cy * cp;
if (weapon === 'pistol') {
fireCooldown = 0.26;
spawnBullet(px + fx0.8, py - 0.14 + fy0.8, pz + fz0.8, fx, fy, fz, 35 * dmgMult, true);
} else if (weapon === 'shotgun') {
fireCooldown = 0.75;
for (let i = 0; i < 6; i++) {
const sx = fx + (Math.random() - 0.5) * 0.14;
const sy2 = fy + (Math.random() - 0.5) * 0.10;
const sz = fz + (Math.random() - 0.5) * 0.14;
spawnBullet(px + fx1.0, py - 0.14 + fy1.0, pz + fz1.0, sx, sy2, sz, 25 * dmgMult, true);
}
} else if (weapon === 'rifle') {
fireCooldown = 0.11;
const sx = fx + (Math.random() - 0.5) * 0.025;
const sy2 = fy + (Math.random() - 0.5) * 0.025;
const sz = fz + (Math.random() - 0.5) * 0.025;
spawnBullet(px + fx1.0, py - 0.14 + fy1.0, pz + fz1.0, sx, sy2, sz, 26 * dmgMult, true);
} else if (weapon === 'sniper') {
fireCooldown = 1.05;
spawnBullet(px + fx1.1, py - 0.10 + fy1.1, pz + fz1.1, fx, fy, fz, 120 * dmgMult, true);
}
}
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
const code = e.code, key = e.key.toLowerCase();
if (!gameStarted) return;
if (code === 'Escape' && menuOpen && !isDead && (!levelClearMenu || levelClearMenu.style.display === 'none')) { closeMenus(); return; }
if ((code === 'KeyQ' || key === 'q') && playerClass === 'assassin' && dashCooldown <= 0 && !menuOpen && !isDead) {
dashTimer = 0.16;
dashCooldown = 1.25;
dashDirX = Math.sin(yaw);
dashDirZ = -Math.cos(yaw);
}
if (code === 'Space' && isGrounded && !menuOpen && !isDead) {
jumpVel = 6.8;
isGrounded = false;
}
if ((code === 'KeyR' || key === 'r') && !keys[code] && !menuOpen && !isDead) startReload();
if ((code === 'KeyE' || key === 'e') && !keys[code] && !isDead) {
if (menuOpen && (!levelClearMenu || levelClearMenu.style.display === 'none')) { closeMenus(); return; }
const item = getNearbyItem(), door = getNearbyDoor();
if (item) { item.collected = true; unlocked[item.id] = true; updateMenuButtons(); }
else if (door) door.open = !door.open;
else if (isNearWardrobe()) { updateMenuButtons(); openMenu(wardrobeMenu); }
else if (isNearGunCabinet()) openMenu(gunCabinetMenu);
}
if (!menuOpen) { keys[code] = true; keys[key] = true; }
});
window.addEventListener('keyup', e => { keys[e.code] = false; keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (let k in keys) keys[k] = false; isAiming = false; isFiring = false; });
