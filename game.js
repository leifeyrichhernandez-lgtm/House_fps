const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl');
const promptEl = document.getElementById('prompt');
const roomNameEl = document.getElementById('roomName');
const killCountEl = document.getElementById('killCount');
const hpTextEl = document.getElementById('hpText');
const hpBarFillEl = document.getElementById('hpBarFill');
const ammoHudEl = document.getElementById('ammoHud');
const weaponLabelEl = document.getElementById('weaponLabel');
const ammoTextEl = document.getElementById('ammoText');
const reloadHintEl = document.getElementById('reloadHint');
const crosshairEl = document.getElementById('crosshair');
const sniperScopeEl = document.getElementById('sniperScope');
const wardrobeMenu = document.getElementById('wardrobeMenu');
const gunCabinetMenu = document.getElementById('gunCabinetMenu');
const gameOverMenu = document.getElementById('gameOverMenu');
const levelClearMenu = document.getElementById('levelClearMenu');
canvas.focus();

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
let character = 'mand', weapon = 'none';
let yaw = 0, pitch = 0, walkCycle = 0, menuOpen = false, isDead = false;
let isAiming = false, isFiring = false, fireCooldown = 0, muzzleFlash = 0;
let reloadTimer = 0, punchTimer = 0, punchHand = 0, medkitHold = 0;
const keys = {};

const maxAmmo = { none: 0, pistol: 15, shotgun: 8, rifle: 30, sniper: 5 };
const currentAmmo = { none: 0, pistol: 15, shotgun: 8, rifle: 30, sniper: 5 };

const unlocked = { vest: false, watch: false, boots: false };
const equipped = { vest: false, watch: false, boots: false };

function updateAmmoHUD() {
    if (weapon === 'none') {
        ammoHudEl.style.display = 'none';
        return;
    }
    ammoHudEl.style.display = 'block';
    const titles = { pistol: '9MM PISTOL', shotgun: 'HAGLGEVÆR', rifle: 'M4 KARABIN', sniper: 'SNIPER RIFFEL' };
    weaponLabelEl.textContent = titles[weapon];
    ammoTextEl.textContent = currentAmmo[weapon] + ' / ' + maxAmmo[weapon];
    if (reloadTimer > 0) reloadHintEl.textContent = 'GENLADER...';
    else if (currentAmmo[weapon] === 0) reloadHintEl.textContent = 'TOMT MAGASIN - TRYK [R]';
    else reloadHintEl.textContent = '';
}

function startReload() {
    if (weapon === 'none' || reloadTimer > 0) return;
    if (currentAmmo[weapon] >= maxAmmo[weapon]) return;
    reloadTimer = (weapon === 'sniper') ? 2.2 : 1.5;
    isAiming = false;
    updateAmmoHUD();
}

window.startNextLevel = function() {
    currentLevel = 2;
    roomData = buildSkyscraperRoom();
    roomPosBuf = createBuffer(roomData.vertices);
    roomColBuf = createBuffer(roomData.colors);
    resetCombatForLevel();
    killCountEl.textContent = '0';
    px = 0; pz = -12; yaw = Math.PI; pitch = 0;
    updateHP(100);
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
    ['none', 'pistol', 'shotgun', 'rifle', 'sniper'].forEach(id => {
        const btn = document.getElementById('wep' + id.charAt(0).toUpperCase() + id.slice(1));
        if (btn) btn.classList.toggle('active', w === id);
    });
    updateAmmoHUD();
};
window.closeMenus = function() {
    wardrobeMenu.style.display = 'none';
    gunCabinetMenu.style.display = 'none';
    menuOpen = false;
    canvas.focus();
    if (canvas.requestPointerLock) canvas.requestPointerLock();
};
