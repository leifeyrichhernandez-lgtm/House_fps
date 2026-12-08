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

function shootWeapon(py) {
    if (weapon === 'none') {
        if (punchTimer <= 0) {
            punchTimer = 0.28;
            punchHand = 1 - punchHand;
            const fx = Math.sin(yaw), fz = -Math.cos(yaw);
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                const dx = e.x - px, dz = e.z - pz;
                const dist = Math.hypot(dx, dz);
                if (dist < 2.3 && (dx * fx + dz * fz) / dist > 0.5) {
                    e.hp -= 35;
                    addSpark(e.x, 1.4, e.z, [0.9, 0.1, 0.1]);
                    if (e.hp <= 0) {
                        const deadEnemy = enemies.splice(j, 1)[0];
                        kills++;
                        killCountEl.textContent = kills;
                        if (deadEnemy.type === 'bomber') {
                            triggerExplosion(deadEnemy.x, deadEnemy.z, (dmg) => updateHP(hp - dmg * (equipped.vest ? 0.5 : 1.0)), (k) => { killCountEl.textContent = k; }, currentLevel);
                        } else if (deadEnemy.type === 'boss') {
                            bossDefeated = true;
                            if (levelClearMenu) {
                                levelClearMenu.querySelector('h2').textContent = 'BANE ' + currentLevel + ' KLARET!';
                                openMenu(levelClearMenu);
                            }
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
        spawnBullet(px + fx*0.8, py - 0.14 + fy*0.8, pz + fz*0.8, fx, fy, fz, 35, true);
    } else if (weapon === 'shotgun') {
        fireCooldown = 0.75;
        for (let i = 0; i < 6; i++) {
            const sx = fx + (Math.random() - 0.5) * 0.14;
            const sy2 = fy + (Math.random() - 0.5) * 0.10;
            const sz = fz + (Math.random() - 0.5) * 0.14;
            spawnBullet(px + fx*1.0, py - 0.14 + fy*1.0, pz + fz*1.0, sx, sy2, sz, 25, true);
        }
    } else if (weapon === 'rifle') {
        fireCooldown = 0.11;
        const sx = fx + (Math.random() - 0.5) * 0.025;
        const sy2 = fy + (Math.random() - 0.5) * 0.025;
        const sz = fz + (Math.random() - 0.5) * 0.025;
        spawnBullet(px + fx*1.0, py - 0.14 + fy*1.0, pz + fz*1.0, sx, sy2, sz, 26, true);
    } else if (weapon === 'sniper') {
        fireCooldown = 1.05;
        spawnBullet(px + fx*1.1, py - 0.10 + fy*1.1, pz + fz*1.1, fx, fy, fz, 120, true);
    }
}

window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
    const code = e.code, key = e.key.toLowerCase();
    if (code === 'Escape' && menuOpen && !isDead && (!levelClearMenu || levelClearMenu.style.display === 'none')) { closeMenus(); return; }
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

let dragging = false;
window.addEventListener('mousedown', e => {
    if (menuOpen) return;
    canvas.focus();
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
    if (e.button === 0) { isFiring = true; dragging = true; }
    if (e.button === 2 && weapon !== 'none' && reloadTimer <= 0) isAiming = true;
});
window.addEventListener('mouseup', e => {
    if (e.button === 0) { isFiring = false; dragging = false; }
    if (e.button === 2) isAiming = false;
});
window.addEventListener('mousemove', e => {
    if (!menuOpen && (document.pointerLockElement === canvas || dragging)) {
        const sens = (isAiming && weapon === 'sniper') ? 0.0007 : (isAiming ? 0.0016 : 0.003);
        yaw += e.movementX * sens;
        pitch += e.movementY * sens;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
    }
});
function canMoveTo(nx, nz) {
    const r = 0.55;
    for (const box of roomData.colliders) {
        if (nx + r > box.minX && nx - r < box.maxX && nz + r > box.minZ && nz - r < box.maxZ) return false;
    }
    for (const d of roomData.doors) {
        if (d.angle < 1.0) {
            const halfW = d.width / 2, t = 0.35;
            const minX = (d.axis === 'z') ? (d.center - halfW) : (d.pos - t);
            const maxX = (d.axis === 'z') ? (d.center + halfW) : (d.pos + t);
            const minZ = (d.axis === 'z') ? (d.pos - t) : (d.center - halfW);
            const maxZ = (d.axis === 'z') ? (d.pos + t) : (d.center + halfW);
            if (nx + r > minX && nx - r < maxX && nz + r > minZ && nz - r < maxZ) return false;
        }
    }
    return true;
}

let currentFov = 1.15;
function getMatrix(aspect, headBobY = 0) {
    let targetFov = 1.15;
    if (isAiming && weapon === 'sniper' && reloadTimer <= 0) targetFov = 0.25;
    else if (isAiming && weapon !== 'none' && reloadTimer <= 0) targetFov = 0.65;
    currentFov += (targetFov - currentFov) * 0.22;

    const basePy = (character === 'mand') ? 1.78 : 1.66;
    const py = basePy + jumpY + headBobY;
    const f = 1.0 / Math.tan(currentFov / 2), near = 0.08, far = 260.0, nf = 1 / (near - far);
    const proj = [f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rx = cy, ry = 0, rz = sy, ux = sy*sp, uy = cp, uz = -cy*sp, fx = sy*cp, fy = -sp, fz = -cy*cp;
    const view = [rx, ux, -fx, 0, ry, uy, -fy, 0, rz, uz, -fz, 0, -(rx*px+ry*py+rz*pz), -(ux*px+uy*py+uz*pz), -(-fx*px-fy*py-fz*pz), 1];
    const out = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            out[j*4+i] = proj[0*4+i]*view[j*4+0] + proj[1*4+i]*view[j*4+1] + proj[2*4+i]*view[j*4+2] + proj[3*4+i]*view[j*4+3];
        }
    }
    return { matrix: out, py };
}

const uMatrix = gl.getUniformLocation(program, 'uMatrix');
gl.enable(gl.DEPTH_TEST);
let lastTime = performance.now();

function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth; canvas.height = window.innerHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    if (fireCooldown > 0) fireCooldown -= dt;
    if (muzzleFlash > 0) muzzleFlash -= dt;
    if (punchTimer > 0) punchTimer -= dt;

    if (reloadTimer > 0) {
        reloadTimer -= dt;
        if (reloadTimer <= 0) {
            reloadTimer = 0;
            currentAmmo[weapon] = maxAmmo[weapon];
            updateAmmoHUD();
        }
    }

    if (!isGrounded) {
        jumpY += jumpVel * dt;
        jumpVel -= 18.0 * dt;
        if (jumpY <= 0) {
            jumpY = 0;
            jumpVel = 0;
            isGrounded = true;
        }
    }

    // Lægeskab i Bane 2: Hold E nede i 5 sekunder for +10 liv
    if (isNearMedCabinet() && (keys['KeyE'] || keys['e']) && !menuOpen && hp < maxHp) {
        medkitHold += dt;
        if (medkitHold >= 5.0) {
            medkitHold = 0;
            updateHP(hp + 10);
        }
    } else {
        medkitHold = 0;
    }

    const forwardX = Math.sin(yaw), forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw), rightZ = Math.sin(yaw);

    let moveX = 0, moveZ = 0;
    let movingForward = false;
    if (!menuOpen) {
        if (keys['KeyW'] || keys['w']) { moveX += forwardX; moveZ += forwardZ; movingForward = true; }
        if (keys['KeyS'] || keys['s']) { moveX -= forwardX; moveZ -= forwardZ; }
        if (keys['KeyD'] || keys['d']) { moveX += rightX;   moveZ += rightZ; }
        if (keys['KeyA'] || keys['a']) { moveX -= rightX;   moveZ -= rightZ; }
    }

    const isSprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && movingForward && !isAiming && reloadTimer <= 0 && !menuOpen;
    const baseSpeed = isAiming ? 4.0 : (isSprinting ? 13.5 : 8.5);
    const speed = baseSpeed * dt;

    const isMoving = (moveX !== 0 || moveZ !== 0);
    if (isMoving && isGrounded) {
        walkCycle += dt * (isAiming ? 6 : (isSprinting ? 15 : 10));
    } else if (!isGrounded) {
        walkCycle = 0.6;
    } else {
        walkCycle = 0;
    }

    if (isMoving) {
        const len = Math.hypot(moveX, moveZ);
        const stepX = (moveX / len) * speed, stepZ = (moveZ / len) * speed;
        if (canMoveTo(px + stepX, pz)) px += stepX;
        if (canMoveTo(px, pz + stepZ)) pz += stepZ;
    }

    const scopedIn = (isAiming && weapon === 'sniper' && reloadTimer <= 0 && !menuOpen);
    sniperScopeEl.style.display = scopedIn ? 'block' : 'none';
    crosshairEl.style.display = scopedIn ? 'none' : 'block';

    roomNameEl.textContent = getCurrentRoom();
    const nearItem = getNearbyItem(), nearDoor = getNearbyDoor();
    if (menuOpen) promptEl.style.display = 'none';
    else if (isNearMedCabinet()) {
        if (hp >= maxHp) {
            promptEl.innerHTML = '<b>Lægeskab:</b> Du har allerede fuldt liv (100 HP)';
        } else if (medkitHold > 0) {
            const pct = Math.min(100, Math.round((medkitHold / 5.0) * 100));
            promptEl.innerHTML = 'Healer (+10 HP)... <b>' + pct + '%</b>';
        } else {
            promptEl.innerHTML = 'Hold <b>E</b> inde i 5 sek. ved <b>Lægeskab</b> (+10 HP)';
        }
        promptEl.style.display = 'block';
    }
    else if (nearItem) { promptEl.innerHTML = 'Tryk <b>E</b> for at samle <b>' + nearItem.name + '</b> op'; promptEl.style.display = 'block'; }
    else if (nearDoor) { promptEl.innerHTML = 'Tryk <b>E</b> for at ' + (nearDoor.open ? 'lukke' : 'åbne') + ' <b>' + nearDoor.name + '</b>'; promptEl.style.display = 'block'; }
    else if (isNearWardrobe()) { promptEl.innerHTML = 'Tryk <b>E</b> for at åbne <b>Character Customization</b>'; promptEl.style.display = 'block'; }
    else if (isNearGunCabinet()) { promptEl.innerHTML = 'Tryk <b>E</b> for at åbne <b>Våbenskab</b>'; promptEl.style.display = 'block'; }
    else promptEl.style.display = 'none';

    gl.clearColor(currentLevel === 2 ? 0.65 : 0.53, currentLevel === 2 ? 0.80 : 0.81, 0.98, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const headBobY = (isMoving && isGrounded) ? Math.abs(Math.sin(walkCycle)) * (isAiming ? 0.012 : (isSprinting ? 0.075 : 0.045)) : 0;
    const cam = getMatrix(canvas.width / canvas.height, headBobY);
    gl.uniformMatrix4fv(uMatrix, false, cam.matrix);

    if (isFiring && !menuOpen) shootWeapon(cam.py);

    gl.bindBuffer(gl.ARRAY_BUFFER, roomPosBuf);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, roomColBuf);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, roomData.vertices.length / 3);

    const swing = isMoving ? Math.sin(walkCycle) * (isSprinting ? 0.34 : 0.24) : 0;
    const dyn = buildDynamicMesh(px, pz, yaw, character, equipped, swing, roomData.doors, roomData.items, dt, jumpY);
    buildFirstPersonHands(dyn.vertices, dyn.colors, px, cam.py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon, isAiming, muzzleFlash, reloadTimer, isSprinting, punchTimer, punchHand);

    updateCombat(dyn.vertices, dyn.colors, px, cam.py, pz, roomData.colliders, roomData.doors, canMoveTo, (dmg) => {
        const mult = equipped.vest ? 0.5 : 1.0;
        updateHP(hp - dmg * mult);
    }, (totalKills) => {
        killCountEl.textContent = totalKills;
    }, () => {
        if (levelClearMenu) {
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
    }, currentLevel, dt);

    gl.bindBuffer(gl.ARRAY_BUFFER, dynPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dyn.vertices), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dyn.colors), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, dyn.vertices.length / 3);

    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
