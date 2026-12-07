// game.js - Spilmotor, styring, kollision og karakterer

const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl');
const promptEl = document.getElementById('prompt');
const charNameEl = document.getElementById('charName');
canvas.focus();

// 1. Shaders (Grafik-opsætning)
const vsSource = `
    attribute vec3 aPos;
    attribute vec3 aColor;
    uniform mat4 uMatrix;
    varying vec3 vColor;
    void main() {
        gl_Position = uMatrix * vec4(aPos, 1.0);
        vColor = aColor;
    }
`;
const fsSource = `
    precision mediump float;
    varying vec3 vColor;
    void main() {
        gl_FragColor = vec4(vColor, 1.0);
    }
`;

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

// 2. Indlæs rummet fra room.js
const roomData = buildRoom();

function createBuffer(data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buf;
}

const roomPosBuf = createBuffer(roomData.vertices);
const roomColBuf = createBuffer(roomData.colors);
const bodyPosBuf = gl.createBuffer();
const bodyColBuf = gl.createBuffer();

const aPosLoc = gl.getAttribLocation(program, 'aPos');
const aColLoc = gl.getAttribLocation(program, 'aColor');
gl.enableVertexAttribArray(aPosLoc);
gl.enableVertexAttribArray(aColLoc);

// 3. Spillerens tilstand & styring
let px = 0, pz = 6;
let character = 'mand';
let yaw = 0;
let pitch = 0;
let walkCycle = 0;
const keys = {};

function isNearWardrobe() {
    return px > 13.0 && pz > -10.5 && pz < 0.5;
}

window.addEventListener('keydown', e => {
    const code = e.code;
    const key = e.key.toLowerCase();

    if ((code === 'KeyE' || key === 'e') && !keys[code]) {
        if (isNearWardrobe()) {
            character = (character === 'mand') ? 'kvinde' : 'mand';
            charNameEl.textContent = (character === 'mand') ? 'Mand' : 'Kvinde';
        }
    }

    keys[code] = true;
    keys[key] = true;
});

window.addEventListener('keyup', e => {
    keys[e.code] = false;
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
    for (let k in keys) keys[k] = false;
});

canvas.addEventListener('click', () => {
    canvas.focus();
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        canvas.requestPointerLock();
    }
});

let dragging = false;
window.addEventListener('mousedown', () => dragging = true);
window.addEventListener('mouseup', () => dragging = false);
window.addEventListener('mousemove', e => {
    if (document.pointerLockElement === canvas || dragging) {
        yaw += e.movementX * 0.003;
        pitch += e.movementY * 0.003; // Inverteret Y-akse
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
    }
});

// 4. Kollisionstjek mod vægge og møbler
function canMoveTo(nx, nz) {
    const r = 0.55;
    const limit = 19.35;
    if (nx < -limit || nx > limit || nz < -limit || nz > limit) return false;

    for (const box of roomData.colliders) {
        if (nx + r > box.minX && nx - r < box.maxX &&
            nz + r > box.minZ && nz - r < box.maxZ) {
            return false;
        }
    }
    return true;
}

// 5. Tegn Mand eller Kvinde (krop, ben og sko)
function updatePlayerBody(isMoving, dt) {
    if (isMoving) walkCycle += dt * 10;
    else walkCycle = 0;

    const swing = isMoving ? Math.sin(walkCycle) * 0.22 : 0;
    const bv = [];
    const bc = [];

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    function addBodyPart(lx1, y1, lz1, lx2, y2, lz2, r, g, b) {
        const offZ = 0.18;
        const corners = [
            [lx1, y1, lz1 + offZ], [lx2, y1, lz1 + offZ], [lx2, y1, lz2 + offZ], [lx1, y1, lz2 + offZ],
            [lx1, y2, lz1 + offZ], [lx2, y2, lz1 + offZ], [lx2, y2, lz2 + offZ], [lx1, y2, lz2 + offZ]
        ].map(([x, y, z]) => [
            px + x * cosY - z * sinY,
            y,
            pz + x * sinY + z * cosY
        ]);

        const faces = [
            [4,5,6,7, 1.0],
            [0,1,2,3, 0.55],
            [3,2,6,7, 0.88],
            [1,0,4,5, 0.88],
            [2,1,5,6, 0.75],
            [0,3,7,4, 0.75]
        ];

        for (let [a, bIdx, cIdx, d, shade] of faces) {
            const quad = [corners[a], corners[bIdx], corners[cIdx], corners[a], corners[cIdx], corners[d]];
            for (let p of quad) {
                bv.push(p[0], p[1], p[2]);
                bc.push(r * shade, g * shade, b * shade);
            }
        }
    }

    if (character === 'mand') {
        addBodyPart(-0.23, 0.85, -0.14, 0.23, 1.44, 0.14, 0.16, 0.34, 0.20);
        addBodyPart(-0.24, 0.80, -0.15, 0.24, 0.86, 0.15, 0.15, 0.10, 0.08);
        addBodyPart(-0.21, 0.12, -0.11 + swing, -0.03, 0.80, 0.11 + swing, 0.15, 0.23, 0.42);
        addBodyPart(-0.22, 0.0,  -0.23 + swing, -0.02, 0.12, 0.12 + swing, 0.18, 0.18, 0.18);
        addBodyPart(0.03, 0.12, -0.11 - swing, 0.21, 0.80, 0.11 - swing, 0.15, 0.23, 0.42);
        addBodyPart(0.02, 0.0,  -0.23 - swing, 0.22, 0.12, 0.12 - swing, 0.18, 0.18, 0.18);
    } else {
        addBodyPart(-0.18, 0.88, -0.12, 0.18, 1.38, 0.12, 0.65, 0.15, 0.28);
        addBodyPart(-0.21, 0.56, -0.15 + swing * 0.3, 0.21, 0.88, 0.15 + swing * 0.3, 0.82, 0.22, 0.35);
        addBodyPart(-0.16, 0.10, -0.09 + swing, -0.03, 0.56, 0.09 + swing, 0.88, 0.72, 0.60);
        addBodyPart(-0.17, 0.0,  -0.20 + swing, -0.02, 0.10, 0.10 + swing, 0.95, 0.95, 0.95);
        addBodyPart(0.03, 0.10, -0.09 - swing, 0.16, 0.56, 0.09 - swing, 0.88, 0.72, 0.60);
        addBodyPart(0.02, 0.0,  -0.20 - swing, 0.17, 0.10, 0.10 - swing, 0.95, 0.95, 0.95);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, bodyPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bv), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bodyColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bc), gl.DYNAMIC_DRAW);

    return bv.length / 3;
}

// 6. Kamera-matrix
function getMatrix(aspect) {
    const py = (character === 'mand') ? 1.78 : 1.66;
    const fov = 1.15;
    const f = 1.0 / Math.tan(fov / 2);
    const near = 0.08, far = 150.0;
    const nf = 1 / (near - far);

    const proj = [
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
    ];

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const rx = cy,       ry = 0,  rz = sy;
    const ux = sy * sp,  uy = cp, uz = -cy * sp;
    const fx = sy * cp,  fy = -sp, fz = -cy * cp;

    const view = [
        rx, ux, -fx, 0,
        ry, uy, -fy, 0,
        rz, uz, -fz, 0,
        -(rx*px + ry*py + rz*pz),
        -(ux*px + uy*py + uz*pz),
        -(-fx*px - fy*py - fz*pz),
        1
    ];

    const out = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            out[j * 4 + i] =
                proj[0 * 4 + i] * view[j * 4 + 0] +
                proj[1 * 4 + i] * view[j * 4 + 1] +
                proj[2 * 4 + i] * view[j * 4 + 2] +
                proj[3 * 4 + i] * view[j * 4 + 3];
        }
    }
    return out;
}

// 7. Spil-loop
const uMatrix = gl.getUniformLocation(program, 'uMatrix');
gl.enable(gl.DEPTH_TEST);
let lastTime = performance.now();

function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    const speed = 8.0 * dt;
    const forwardX = Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX   = Math.cos(yaw);
    const rightZ   = Math.sin(yaw);

    let moveX = 0, moveZ = 0;
    if (keys['KeyW'] || keys['w']) { moveX += forwardX; moveZ += forwardZ; }
    if (keys['KeyS'] || keys['s']) { moveX -= forwardX; moveZ -= forwardZ; }
    if (keys['KeyD'] || keys['d']) { moveX += rightX;   moveZ += rightZ; }
    if (keys['KeyA'] || keys['a']) { moveX -= rightX;   moveZ -= rightZ; }

    const isMoving = (moveX !== 0 || moveZ !== 0);
    if (isMoving) {
        const len = Math.hypot(moveX, moveZ);
        const stepX = (moveX / len) * speed;
        const stepZ = (moveZ / len) * speed;

        if (canMoveTo(px + stepX, pz)) px += stepX;
        if (canMoveTo(px, pz + stepZ)) pz += stepZ;
    }

    promptEl.style.display = isNearWardrobe() ? 'block' : 'none';

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uMatrix, false, getMatrix(canvas.width / canvas.height));

    // Tegn rummet
    gl.bindBuffer(gl.ARRAY_BUFFER, roomPosBuf);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, roomColBuf);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, roomData.vertices.length / 3);

    // Tegn spillerens krop og ben
    const bodyVertCount = updatePlayerBody(isMoving, dt);
    gl.bindBuffer(gl.ARRAY_BUFFER, bodyPosBuf);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bodyColBuf);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, bodyVertCount);

    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
