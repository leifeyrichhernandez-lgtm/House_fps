// enemies.js - Patroner med fuld væg-kollision + terrorister med frit-sigte tjek

const bullets = [];
const sparks = [];
const enemies = [];
let spawnTimer = 3.0;
let kills = 0;

function spawnBullet(x, y, z, dx, dy, dz, damage, fromPlayer = true) {
    bullets.push({ x, y, z, dx, dy, dz, damage, fromPlayer, life: 1.5 });
}

function addSpark(x, y, z, col) {
    sparks.push({ x, y, z, col, life: 0.14 });
}

function spawnTerrorist() {
    const sx = (Math.random() - 0.5) * 160;
    const sz = 95 + Math.random() * 40;
    enemies.push({
        x: sx, z: sz, hp: 100, yaw: Math.PI,
        walk: Math.random() * 6,
        shootCooldown: 1.5 + Math.random() * 1.5
    });
}

// Tjekker om et 3D-punkt (x, y, z) rammer en væg, et møbel, et træ eller en lukket dør
function isPointBlocked(x, y, z, colliders, doors) {
    if (y <= 0 || (y >= 6.15 && x >= -22 && x <= 24 && z >= -20 && z <= 68)) return true;

    for (const b of colliders) {
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y >= b.minY && y <= b.maxY) {
            return true;
        }
    }

    for (const d of doors) {
        if (d.angle < 1.0 && y <= d.height) {
            const halfW = d.width / 2, t = 0.35;
            const minX = (d.axis === 'z') ? (d.center - halfW) : (d.pos - t);
            const maxX = (d.axis === 'z') ? (d.center + halfW) : (d.pos + t);
            const minZ = (d.axis === 'z') ? (d.pos - t) : (d.center - halfW);
            const maxZ = (d.axis === 'z') ? (d.pos + t) : (d.center + halfW);
            if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) return true;
        }
    }
    return false;
}

// Tjekker om der er frit sigte (ingen vægge/døre imellem) fra terrorist til spiller
function hasLineOfSight(x1, z1, x2, z2, colliders, doors) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.ceil(dist / 0.8);
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (isPointBlocked(x1 + (x2 - x1) * t, 1.35, z1 + (z2 - z1) * t, colliders, doors)) return false;
    }
    return true;
}

function updateCombat(v, c, px, py, pz, colliders, doors, canMoveTo, onPlayerHit, onKill, dt) {
    spawnTimer -= dt;
    if (spawnTimer <= 0 && enemies.length < 8) {
        spawnTerrorist();
        spawnTimer = 6.0;
    }

    // 1. Opdater patroner i små del-skridt så de ALDRIG smutter igennem tynde vægge
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        const speed = b.fromPlayer ? 105.0 : 45.0;
        const totalDist = speed * dt;
        const subSteps = 4;
        const stepDist = totalDist / subSteps;
        let hitSomething = false;

        for (let s = 0; s < subSteps; s++) {
            b.x += b.dx * stepDist;
            b.y += b.dy * stepDist;
            b.z += b.dz * stepDist;

            // Rammer væg, møbel, træ eller lukket dør?
            if (isPointBlocked(b.x, b.y, b.z, colliders, doors)) {
                addSpark(b.x, b.y, b.z, [1.0, 0.85, 0.3]);
                hitSomething = true;
                break;
            }

            if (b.fromPlayer) {
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const e = enemies[j];
                    if (Math.hypot(b.x - e.x, b.z - e.z) < 0.65 && b.y >= 0.0 && b.y <= 1.85) {
                        e.hp -= b.damage;
                        addSpark(b.x, b.y, b.z, [0.9, 0.1, 0.1]);
                        hitSomething = true;
                        if (e.hp <= 0) {
                            enemies.splice(j, 1);
                            kills++;
                            onKill(kills);
                        }
                        break;
                    }
                }
            } else {
                if (Math.hypot(b.x - px, b.z - pz) < 0.6 && b.y >= 0.2 && b.y <= 1.8) {
                    onPlayerHit(b.damage);
                    hitSomething = true;
                }
            }
            if (hitSomething) break;
        }

        b.life -= dt;
        if (hitSomething || b.life <= 0) {
            bullets.splice(i, 1);
            continue;
        }

        const col = b.fromPlayer ? [1.0, 0.88, 0.25] : [1.0, 0.25, 0.20];
        pushRotatedBox(v, c, b.x, b.z, 0, -0.04, b.y - 0.04, -0.04, 0.04, b.y + 0.04, 0.04, ...col);
    }

    // Gnister / træffere
    for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        pushRotatedBox(v, c, sp.x, sp.z, sp.life * 20, -0.09, sp.y - 0.09, -0.09, 0.09, sp.y + 0.09, 0.09, ...sp.col);
    }

    // 2. Opdater terrorister
    for (const e of enemies) {
        const targetX = (e.z > 68.5 && Math.abs(e.x) > 2.5) ? 0 : px;
        const targetZ = (e.z > 68.5) ? 67.0 : pz;

        const dx = targetX - e.x;
        const dz = targetZ - e.z;
        const distToTarget = Math.hypot(dx, dz);
        const distToPlayer = Math.hypot(px - e.x, pz - e.z);

        e.yaw = Math.atan2(dx, -dz);

        for (const d of doors) {
            const ddx = (d.axis === 'z') ? (e.x - d.center) : (e.x - d.pos);
            const ddz = (d.axis === 'z') ? (e.z - d.pos) : (e.z - d.center);
            if (Math.hypot(ddx, ddz) < 3.2) d.open = true;
        }

        if (distToPlayer > 6.0) {
            e.walk += dt * 8;
            const stepX = (dx / distToTarget) * 4.2 * dt;
            const stepZ = (dz / distToTarget) * 4.2 * dt;
            if (canMoveTo(e.x + stepX, e.z)) e.x += stepX;
            if (canMoveTo(e.x, e.z + stepZ)) e.z += stepZ;
        }

        // Terroristen skyder KUN hvis den kan se dig (ikke gennem vægge!)
        e.shootCooldown -= dt;
        if (distToPlayer < 45.0 && e.shootCooldown <= 0 && hasLineOfSight(e.x, e.z, px, pz, colliders, doors)) {
            e.shootCooldown = 1.8 + Math.random() * 1.2;
            const sdx = (px - e.x) / distToPlayer;
            const sdz = (pz - e.z) / distToPlayer;
            spawnBullet(e.x, 1.35, e.z, sdx, 0, sdz, 10, false);
        }

        const sw = Math.sin(e.walk) * 0.22;
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.22, 0.0, -0.12+sw, -0.03, 0.78, 0.12+sw, 0.18, 0.18, 0.20);
        pushRotatedBox(v, c, e.x, e.z, e.yaw,  0.03, 0.0, -0.12-sw,  0.22, 0.78, 0.12-sw, 0.18, 0.18, 0.20);
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.25, 0.78, -0.15, 0.25, 1.44, 0.15, 0.28, 0.24, 0.16);
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.16, 1.44, -0.16, 0.16, 1.78, 0.16, 0.12, 0.12, 0.12);
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.11, 1.58, -0.17, 0.11, 1.65, -0.15, 0.82, 0.65, 0.50);
        pushRotatedBox(v, c, e.x, e.z, e.yaw,  0.18, 1.05, -0.55, 0.26, 1.18, 0.10, 0.10, 0.10, 0.10);
    }
}
