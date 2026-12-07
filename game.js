// game.js - Spilmotor, styring, døre, liv-bar og karakterer

const canvas = document.getElementById('game');
const gl = canvas.getContext('webgl');
const promptEl = document.getElementById('prompt');
const roomNameEl = document.getElementById('roomName');
const hpTextEl = document.getElementById('hpText');
const hpBarFillEl = document.getElementById('hpBarFill');
canvas.focus();

// 1. Shaders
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
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
}

const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
}
gl.useProgram(program);

// 2. Indlæs huset fra room.js
const roomData = buildRoom();

function createBuffer(data) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buffer;
}

const roomPosBuf = createBuffer(roomData.vertices);
const roomColBuf = createBuffer(roomData.colors);
const dynPosBuf = gl.createBuffer();
const dynColBuf = gl.createBuffer();

const aPosLoc = gl.getAttribLocation(program, 'aPos');
const aColLoc = gl.getAttribLocation(program, 'aColor');
gl.enableVertexAttribArray(aPosLoc);
gl.enableVertexAttribArray(aColLoc);

// 3. Spillerens tilstand, liv og styring
let px = 0;
let pz = 6;
const hp = 100;
let character = 'mand';
let yaw = 0;
let pitch = 0;
let walkCycle = 0;
const keys = {};

function updateHP(newHp) {
    const hpValue = Math.max(0, Math.min(100, newHp));
    hpTextEl.textContent = Math.round(hpValue);
    const pct = hpValue;
    hpBarFillEl.style.width = pct + '%';

    if (pct > 50) {
        hpBarFillEl.style.background = 'linear-gradient(90deg, #2ecc71, #27ae60)';
    } else if (pct > 25) {
        hpBarFillEl.style.background = 'linear-gradient(90deg, #f1c40f, #f39c12)';
    } else {
        hpBarFillEl.style.background = 'linear-gradient(90deg, #e74c3c, #c0392b)';
    }
}
updateHP(hp);

function getCurrentRoom() {
    if (pz <= 20) return 'Soveværelse';
    if (px >= -4 && px <= 4 && pz <= 56) return 'Gang';
    if (px < -4 && pz <= 38) return 'Køkken';
    if (px > 4 && pz <= 38) return 'Stue';
    if (px < -4 && pz <= 54) return 'Toilet';
    if (px > 4 && pz <= 54) return 'Værelse';
    if (pz > 56) return 'Entré';
    return 'Hus';
}

function isNearWardrobe() {
    return px > 13.0 && px < 20.0 && pz > -10.5 && pz < 0.5;
}

function getNearbyDoor() {
    for (const door of roomData.doors) {
        const dx = door.axis === 'z' ? px - door.center : px - door.pos;
        const dz = door.axis === 'z' ? pz - door.pos : pz - door.center;
        if (Math.hypot(dx, dz) < 4.2) return door;
    }
    return null;
}

window.addEventListener('keydown', event => {
    const code = event.code;
    const key = event.key.toLowerCase();

    if ((code === 'KeyE' || key === 'e') && !keys[code]) {
        const door = getNearbyDoor();
        if (door) {
            door.open = !door.open;
        } else if (isNearWardrobe()) {
            character = character === 'mand' ? 'kvinde' : 'mand';
        }
    }

    keys[code] = true;
    keys[key] = true;
});

window.addEventListener('keyup', event => {
    keys[event.code] = false;
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
    for (const key in keys) keys[key] = false;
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
window.addEventListener('mousemove', event => {
    if (document.pointerLockElement === canvas || dragging) {
        yaw += event.movementX * 0.003;
        pitch -= event.movementY * 0.003;
        pitch = Math.max(-1.55, Math.min(1.55, pitch));
    }
});

// 4. Kollisionstjek mod vægge, møbler og lukkede døre
function canMoveTo(nx, nz) {
    const radius = 0.55;

    for (const box of roomData.colliders) {
        if (nx + radius > box.minX && nx - radius < box.maxX &&
            nz + radius > box.minZ && nz - radius < box.maxZ) {
            return false;
        }
    }

    for (const door of roomData.doors) {
        if (door.angle < 1.0) {
            const halfWidth = door.width / 2;
            const thickness = 0.35;
            const minX = door.axis === 'z' ? door.center - halfWidth : door.pos - thickness;
            const maxX = door.axis === 'z' ? door.center + halfWidth : door.pos + thickness;
            const minZ = door.axis === 'z' ? door.pos - thickness : door.center - halfWidth;
            const maxZ = door.axis === 'z' ? door.pos + thickness : door.center + halfWidth;

            if (nx + radius > minX && nx - radius < maxX &&
                nz + radius > minZ && nz - radius < maxZ) {
                return false;
            }
        }
    }

    return true;
}

// 5. Hjælper til roterede 3D-kasser
function pushRotatedBox(v, c, ox, oz, rotY, lx1, y1, lz1, lx2, y2, lz2, r, g, b) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);

    const corners = [
        [lx1, y1, lz1], [lx2, y1, lz1], [lx2, y1, lz2], [lx1, y1, lz2],
        [lx1, y2, lz1], [lx2, y2, lz1], [lx2, y2, lz2], [lx1, y2, lz2]
    ].map(([x, y, z]) => [
        ox + x * cosY - z * sinY,
        y,
        oz + x * sinY + z * cosY
    ]);

    const faces = [
        [4, 5, 6, 7, 1.0],
        [0, 1, 2, 3, 0.55],
        [3, 2, 6, 7, 0.88],
        [1, 0, 4, 5, 0.88],
        [2, 1, 5, 6, 0.75],
        [0, 3, 7, 4, 0.75]
    ];

    for (const [a, b, d, e, shade] of faces) {
        const quad = [corners[a], corners[b], corners[d], corners[a], corners[d], corners[e]];
        for (const point of quad) {
            v.push(point[0], point[1], point[2]);
            c.push(r * shade, g * shade, b * shade);
        }
    }
}

// 6. Opdater dynamiske objekter
function updateDynamicObjects(isMoving, dt) {
    if (isMoving) walkCycle += dt * 10;
    else walkCycle = 0;

    const swing = isMoving ? Math.sin(walkCycle) * 0.22 : 0;
    const vertices = [];
    const colors = [];
    const offZ = 0.18;

    if (character === 'mand') {
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.23, 0.85, -0.14 + offZ, 0.23, 1.44, 0.14 + offZ, 0.16, 0.34, 0.20);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.24, 0.80, -0.15 + offZ, 0.24, 0.86, 0.15 + offZ, 0.15, 0.10, 0.08);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.21, 0.12, -0.11 + offZ + swing, -0.03, 0.80, 0.11 + offZ + swing, 0.15, 0.23, 0.42);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.22, 0.0, -0.23 + offZ + swing, -0.02, 0.12, 0.12 + offZ + swing, 0.18, 0.18, 0.18);
        pushRotatedBox(vertices, colors, px, pz, yaw, 0.03, 0.12, -0.11 + offZ - swing, 0.21, 0.80, 0.11 + offZ - swing, 0.15, 0.23, 0.42);
        pushRotatedBox(vertices, colors, px, pz, yaw, 0.02, 0.0, -0.23 + offZ - swing, 0.22, 0.12, 0.12 + offZ - swing, 0.18, 0.18, 0.18);
    } else {
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.18, 0.88, -0.12 + offZ, 0.18, 1.38, 0.12 + offZ, 0.65, 0.15, 0.28);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.21, 0.56, -0.15 + offZ + swing * 0.3, 0.21, 0.88, 0.15 + offZ + swing * 0.3, 0.82, 0.22, 0.35);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.16, 0.10, -0.09 + offZ + swing, -0.03, 0.56, 0.09 + offZ + swing, 0.88, 0.72, 0.60);
        pushRotatedBox(vertices, colors, px, pz, yaw, -0.17, 0.0, -0.20 + offZ + swing, -0.02, 0.10, 0.10 + offZ + swing, 0.95, 0.95, 0.95);
        pushRotatedBox(vertices, colors, px, pz, yaw, 0.03, 0.10, -0.09 + offZ - swing, 0.16, 0.56, 0.09 + offZ - swing, 0.88, 0.72, 0.60);
        pushRotatedBox(vertices, colors, px, pz, yaw, 0.02, 0.0, -0.20 + offZ - swing, 0.17, 0.10, 0.10 + offZ - swing, 0.95, 0.95, 0.95);
    }

    for (const door of roomData.doors) {
        const target = door.open ? Math.PI / 2 : 0;
        door.angle += (target - door.angle) * Math.min(1, dt * 8);

        if (door.axis === 'z') {
            const hingeX = door.center - door.width / 2;
            const hingeZ = door.pos;
            pushRotatedBox(vertices, colors, hingeX, hingeZ, door.angle, 0, 0, -0.12, door.width, door.height, 0.12, 0.50, 0.32, 0.17);
            pushRotatedBox(vertices, colors, hingeX, hingeZ, door.angle, door.width - 0.5, 2.0, -0.22, door.width - 0.2, 2.15, 0.22, 0.85, 0.75, 0.30);
        } else {
            const hingeX = door.pos;
            const hingeZ = door.center - door.width / 2;
            pushRotatedBox(vertices, colors, hingeX, hingeZ, door.angle, -0.12, 0, 0, 0.12, door.height, door.width, 0.50, 0.32, 0.17);
            pushRotatedBox(vertices, colors, hingeX, hingeZ, door.angle, -0.22, 2.0, door.width - 0.5, 0.22, 2.15, door.width - 0.2, 0.85, 0.75, 0.30);
        }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, dynPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.DYNAMIC_DRAW);

    return vertices.length / 3;
}

// 7. Kamera-matrix
function multiplyMatrices(a, b) {
    const result = new Float32Array(16);
    for (let column = 0; column < 4; column++) {
        for (let row = 0; row < 4; row++) {
            result[column * 4 + row] =
                a[0 * 4 + row] * b[column * 4 + 0] +
                a[1 * 4 + row] * b[column * 4 + 1] +
                a[2 * 4 + row] * b[column * 4 + 2] +
                a[3 * 4 + row] * b[column * 4 + 3];
        }
    }
    return result;
}

function getMatrix(aspect) {
    const py = character === 'mand' ? 1.78 : 1.66;
    const fov = 1.15;
    const f = 1 / Math.tan(fov / 2);
    const near = 0.08;
    const far = 180;
    const nf = 1 / (near - far);

    const projection = new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
    ]);

    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    const right = [cosYaw, 0, sinYaw];
    const up = [sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch];
    const forward = [sinYaw * cosPitch, -sinPitch, -cosYaw * cosPitch];

    const view = new Float32Array([
        right[0], up[0], -forward[0], 0,
        right[1], up[1], -forward[1], 0,
        right[2], up[2], -forward[2], 0,
        -(right[0] * px + right[1] * py + right[2] * pz),
        -(up[0] * px + up[1] * py + up[2] * pz),
        -(-forward[0] * px - forward[1] * py - forward[2] * pz),
        1
    ]);

    return multiplyMatrices(projection, view);
}

// 8. Spil-loop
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

    const speed = 8.5 * dt;
    const forwardX = Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = Math.sin(yaw);

    let moveX = 0;
    let moveZ = 0;
    if (keys.KeyW || keys.w) {
        moveX += forwardX;
        moveZ += forwardZ;
    }
    if (keys.KeyS || keys.s) {
        moveX -= forwardX;
        moveZ -= forwardZ;
    }
    if (keys.KeyD || keys.d) {
        moveX += rightX;
        moveZ += rightZ;
    }
    if (keys.KeyA || keys.a) {
        moveX -= rightX;
        moveZ -= rightZ;
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    if (isMoving) {
        const length = Math.hypot(moveX, moveZ);
        const stepX = moveX / length * speed;
        const stepZ = moveZ / length * speed;
        if (canMoveTo(px + stepX, pz)) px += stepX;
        if (canMoveTo(px, pz + stepZ)) pz += stepZ;
    }

    roomNameEl.textContent = getCurrentRoom();
    const nearbyDoor = getNearbyDoor();

    if (nearbyDoor) {
        promptEl.innerHTML = `Tryk <b>E</b> for at ${nearbyDoor.open ? 'lukke' : 'åbne'} <b>${nearbyDoor.name}</b>`;
        promptEl.style.display = 'block';
    } else if (isNearWardrobe()) {
        const label = character === 'mand' ? 'Mand' : 'Kvinde';
        promptEl.innerHTML = `Tryk <b>E</b> for at skifte karakter (Nu: <b>${label}</b>)`;
        promptEl.style.display = 'block';
    } else {
        promptEl.style.display = 'none';
    }

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uMatrix, false, getMatrix(canvas.width / canvas.height));

    gl.bindBuffer(gl.ARRAY_BUFFER, roomPosBuf);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, roomColBuf);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, roomData.vertices.length / 3);

    const dynamicVertexCount = updateDynamicObjects(isMoving, dt);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynPosBuf);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynColBuf);
    gl.vertexAttribPointer(aColLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, dynamicVertexCount);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
