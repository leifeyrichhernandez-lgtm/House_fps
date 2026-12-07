// game.js - Styring, menuer (Character Customization + Våbenskab) og spil-loop

const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl');
const promptEl = document.getElementById('prompt');
const roomNameEl = document.getElementById('roomName');
const hpTextEl = document.getElementById('hpText');
const hpBarFillEl = document.getElementById('hpBarFill');
const wardrobeMenu = document.getElementById('wardrobeMenu');
const gunCabinetMenu = document.getElementById('gunCabinetMenu');
canvas.focus();

// 1. WebGL Opsætning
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

const roomData = buildRoom();

function createBuffer(data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buf;
}

const roomPosBuf = createBuffer(roomData.vertices);
const roomColBuf = createBuffer(roomData.colors);
const dynPosBuf = gl.createBuffer();
const dynColBuf = gl.createBuffer();

const aPosLoc = gl.getAttribLocation(program, 'aPos');
const aColLoc = gl.getAttribLocation(program, 'aColor');
gl.enableVertexAttribArray(aPosLoc);
gl.enableVertexAttribArray(aColLoc);

// 2. Spillerens tilstand, Udstyr & Våben
let px = 0, pz = 6, hp = 100, maxHp = 100;
let character = 'mand', weapon = 'none';
let yaw = 0, pitch = 0, walkCycle = 0, menuOpen = false;
const keys = {};

const unlocked = { vest: false, watch: false, boots: false };
const equipped = { vest: false, watch: false, boots: false };

// Menu-funktioner (kaldes fra HTML-knapperne)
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
    ['none', 'pistol', 'shotgun', 'rifle'].forEach(id => {
        const btn = document.getElementById('wep' + id.charAt(0).toUpperCase() + id.slice(1));
        if (btn) btn.classList.toggle('active', w === id);
    });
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
        if (!unlocked[k]) btn.textContent = names[k] + ' (Ikke fundet i huset)';
        else btn.textContent = names[k] + (equipped[k] ? ' [PÅ]' : ' [TAG PÅ]');
        btn.classList.toggle('active', equipped[k]);
    }
}

function openMenu(el) {
    menuOpen = true;
    el.style.display = 'block';
    if (document.exitPointerLock) document.exitPointerLock();
    for (let k in keys) keys[k] = false;
}

function updateHP(newHp) {
    hp = Math.max(0, Math.min(maxHp, newHp));
    hpTextEl.textContent = Math.round(hp);
    hpBarFillEl.style.width = ((hp / maxHp) * 100) + '%';
}
updateHP(100);

function getCurrentRoom() {
    if (pz <= 20) return 'Soveværelse';
    if (px >= -4 && px <= 4 && pz > 20 && pz <= 56) return 'Gang';
    if (px < -4 && pz > 20 && pz <= 38) return 'Køkken';
    if (px > 4 && pz > 20 && pz <= 38) return 'Stue';
    if (px < -4 && pz > 38 && pz <= 54) return 'Toilet';
    if (px > 4 && pz > 38 && pz <= 54) return 'Værelse';
    return 'Entré';
}

function isNearWardrobe() { return px > 13.0 && px < 20.0 && pz > -10.5 && pz < 0.0; }
function isNearGunCabinet() { return px > 13.0 && px < 20.0 && pz >= 0.5 && pz < 8.5; }

function getNearbyDoor() {
    for (const d of roomData.doors) {
        const dx = (d.axis === 'z') ? (px - d.center) : (px - d.pos);
        const dz = (d.axis === 'z') ? (pz - d.pos) : (pz - d.center);
        if (Math.hypot(dx, dz) < 4.2) return d;
    }
    return null;
}

function getNearbyItem() {
    for (const it of roomData.items) {
        if (!it.collected && Math.hypot(px - it.x, pz - it.z) < 3.5) return it;
    }
    return null;
}

// 3. Tastatur & Mus
window.addEventListener('keydown', e => {
    const code = e.code, key = e.key.toLowerCase();
    if (code === 'Escape' && menuOpen) { closeMenus(); return; }

    if ((code === 'KeyE' || key === 'e') && !keys[code]) {
        if (menuOpen) { closeMenus(); return; }
        const item = getNearbyItem();
        const door = getNearbyDoor();

        if (item) {
            item.collected = true;
            unlocked[item.id] = true;
            updateMenuButtons();
        } else if (door) {
            door.open = !door.open;
        } else if (isNearWardrobe()) {
            updateMenuButtons();
            openMenu(wardrobeMenu);
        } else if (isNearGunCabinet()) {
            openMenu(gunCabinetMenu);
        }
    }
    if (!menuOpen) { keys[code] = true; keys[key] = true; }
});
window.addEventListener('keyup', e => { keys[e.code] = false; keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (let k in keys) keys[k] = false; });

canvas.addEventListener('click', () => {
    if (!menuOpen) {
        canvas.focus();
        if (document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
    }
});

let dragging = false;
window.addEventListener('mousedown', () => { if (!menuOpen) dragging = true; });
window.addEventListener('mouseup', () => dragging = false);
window.addEventListener('mousemove', e => {
    if (!menuOpen && (document.pointerLockElement === canvas || dragging)) {
        yaw += e.movementX * 0.003;
        pitch += e.movementY * 0.003;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
    }
});

// 4. Kollision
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

// 5. Kamera-matrix & Spil-loop
function getMatrix(aspect, headBobY = 0) {
    const basePy = (character === 'mand') ? 1.78 : 1.66;
    const py = basePy + headBobY;
    const f = 1.0 / Math.tan(1.15 / 2), near = 0.08, far = 180.0, nf = 1 / (near - far);
    const proj = [f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rx = cy, ry = 0, rz = sy, ux = sy*sp, uy = cp, uz = -cy*sp, fx = sy*cp, fy = -sp, fz = -cy*cp;
    const view = [
        rx, ux, -fx, 0, ry, uy, -fy, 0, rz, uz, -fz, 0,
        -(rx*px+ry*py+rz*pz), -(ux*px+uy*py+uz*pz), -(-fx*px-fy*py-fz*pz), 1
    ];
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

    const speed = 8.5 * dt;
    const forwardX = Math.sin(yaw), forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw), rightZ = Math.sin(yaw);

    let moveX = 0, moveZ = 0;
    if (!menuOpen) {
        if (keys['KeyW'] || keys['w']) { moveX += forwardX; moveZ += forwardZ; }
        if (keys['KeyS'] || keys['s']) { moveX -= forwardX; moveZ -= forwardZ; }
        if (keys['KeyD'] || keys['d']) { moveX += rightX;   moveZ += rightZ; }
        if (keys['KeyA'] || keys['a']) { moveX -= rightX;   moveZ -= rightZ; }
    }

    const isMoving = (moveX !== 0 || moveZ !== 0);
    if (isMoving) {
        walkCycle += dt * 10;
        const len = Math.hypot(moveX, moveZ);
        const stepX = (moveX / len) * speed, stepZ = (moveZ / len) * speed;
        if (canMoveTo(px + stepX, pz)) px += stepX;
        if (canMoveTo(px, pz + stepZ)) pz += stepZ;
    } else {
        walkCycle = 0;
    }

    roomNameEl.textContent = getCurrentRoom();
    const nearItem = getNearbyItem();
    const nearDoor = getNearbyDoor();

    if (menuOpen) {
        promptEl.style.display = 'none';
    } else if (nearItem) {
promptEl.innerHTML = 'Tryk E for at samle ' + nearItem.name + ' op';
promptEl.style.display = 'block';
} else if (nearDoor) {
promptEl.innerHTML = 'Tryk E for at ' + (nearDoor.open ? 'lukke' : 'åbne') + ' ' + nearDoor.name + '';
promptEl.style.display = 'block';
} else if (isNearWardrobe()) {
promptEl.innerHTML = 'Tryk E for at åbne Character Customization';
promptEl.style.display = 'block';
} else if (isNearGunCabinet()) {
promptEl.innerHTML = 'Tryk E for at åbne Våbenskab';
promptEl.style.display = 'block';
} else {
promptEl.style.display = 'none';
}
gl.clearColor(0, 0, 0, 1);
gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
const headBobY = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.045 : 0;
const cam = getMatrix(canvas.width / canvas.height, headBobY);
gl.uniformMatrix4fv(uMatrix, false, cam.matrix);
gl.bindBuffer(gl.ARRAY_BUFFER, roomPosBuf);
gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ARRAY_BUFFER, roomColBuf);
gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
gl.drawArrays(gl.TRIANGLES, 0, roomData.vertices.length / 3);
const swing = isMoving ? Math.sin(walkCycle) * 0.24 : 0;
const dyn = buildDynamicMesh(px, pz, yaw, character, equipped, swing, roomData.doors, roomData.items, dt);
buildFirstPersonHands(dyn.vertices, dyn.colors, px, cam.py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon);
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
