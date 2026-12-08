const bullets = [];
const sparks = [];
const explosions = [];
const enemies = [];
let spawnTimer = 2.5;
let kills = 0;
let bossSpawned = false;
let bossDefeated = false;

function resetCombatForLevel() {
    bullets.length = 0;
    sparks.length = 0;
    explosions.length = 0;
    enemies.length = 0;
    spawnTimer = 2.0;
    kills = 0;
    bossSpawned = false;
    bossDefeated = false;
}

function spawnBullet(x, y, z, dx, dy, dz, damage, fromPlayer = true) {
    bullets.push({ x, y, z, dx, dy, dz, damage, fromPlayer, life: 1.6 });
}

function addSpark(x, y, z, col) {
    sparks.push({ x, y, z, col, life: 0.14 });
}

function triggerExplosion(x, z, onPlayerHit, onKill, lvl = 1) {
    const dmg = (lvl === 2) ? 100 : 50;
    explosions.push({ x, y: 1.0, z, life: 0.45, maxLife: 0.45 });
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        addSpark(x + Math.cos(ang) * 1.5, 0.8 + Math.random() * 1.4, z + Math.sin(ang) * 1.5, [1.0, 0.45, 0.05]);
    }
    if (Math.hypot(x - px, z - pz) <= 5.2) {
        onPlayerHit(dmg);
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
        const other = enemies[j];
        if (Math.hypot(x - other.x, z - other.z) <= 5.2) {
            other.hp -= dmg;
            if (other.hp <= 0) {
                enemies.splice(j, 1);
                kills++;
                onKill(kills);
            }
        }
    }
}

function spawnTerrorist(lvl = 1) {
    let sx = 0, sz = 110, climbTimer = 0;
    if (lvl === 1) {
        sx = (Math.random() - 0.5) * 160;
        sz = 95 + Math.random() * 45;
    } else {
        // Bane 2: Kommer ind ad elevatordøren (0) eller kravler ind ad vinduerne (1 eller 2)
        const entry = Math.floor(Math.random() * 3);
        const winSpots = [-16.5, -5.5, 5.5, 16.5];
        const spot = winSpots[Math.floor(Math.random() * winSpots.length)];
        if (entry === 0) {
            sx = (Math.random() - 0.5) * 2.4;
            sz = -25.0; // Uden for elevatordøren
        } else if (entry === 1) {
            sx = 23.2; sz = spot; // Højre panoramavindue
            climbTimer = 1.6;
        } else {
            sx = spot; sz = 23.2; // Front panoramavindue
            climbTimer = 1.6;
        }
    }

    const isBomber = Math.random() < 0.35;
    const hpMult = (lvl === 2) ? 2 : 1;
    enemies.push({
        type: isBomber ? 'bomber' : 'gunner',
        x: sx, z: sz,
        hp: (isBomber ? 70 : 100) * hpMult,
        maxHp: (isBomber ? 70 : 100) * hpMult,
        dmgMult: hpMult,
        climbTimer: climbTimer,
        yaw: Math.PI,
        walk: Math.random() * 6,
        shootCooldown: 1.5 + Math.random() * 1.5,
        meleeCooldown: 0,
        punchAnim: 0
    });
}

function spawnMiniboss(lvl = 1) {
    enemies.length = 0;
    bossSpawned = true;
    const hpMult = (lvl === 2) ? 2 : 1;
    enemies.push({
        type: 'boss',
        x: 0, z: (lvl === 2) ? -20.5 : 98,
        hp: 1200 * hpMult, maxHp: 1200 * hpMult,
        dmgMult: hpMult,
        climbTimer: 0,
        yaw: Math.PI,
        walk: 0,
        shootCooldown: 1.2,
        meleeCooldown: 0,
        punchAnim: 0
    });
}

function isPointBlocked(x, y, z, colliders, doors, lvl = 1) {
    if (y <= 0) return true;
    if (lvl === 1 && y >= 6.15 && x >= -22 && x <= 24 && z >= -20 && z <= 68) return true;
    if (lvl === 2 && y >= 5.15) return true;
    for (const b of colliders) {
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y >= b.minY && y <= b.maxY) return true;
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

function hasLineOfSight(x1, z1, x2, z2, colliders, doors, lvl = 1) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.ceil(dist / 0.8);
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (isPointBlocked(x1 + (x2 - x1) * t, 1.35, z1 + (z2 - z1) * t, colliders, doors, lvl)) return false;
    }
    return true;
}

function drawEnemyModel(v, c, e) {
    const isBoss = (e.type === 'boss');
    const isBomber = (e.type === 'bomber');
    const s = isBoss ? 2.0 : 1.0;
    const climbY = (e.climbTimer > 0) ? Math.sin((e.climbTimer / 1.6) * Math.PI) * 1.15 : 0;

    function box(x1, y1, z1, x2, y2, z2, r, g, b) {
        pushRotatedBox(v, c, e.x, e.z, e.yaw, x1*s, y1*s + climbY, z1*s, x2*s, y2*s + climbY, z2*s, r, g, b);
    }

    const sw = Math.sin(e.walk) * 0.24;
    const liftL = Math.max(0, -sw * 0.25);
    const liftR = Math.max(0, sw * 0.25);

    const pants = isBoss ? [0.12, 0.13, 0.16] : [0.24, 0.23, 0.20];
    const boots = [0.09, 0.09, 0.10];
    const shirt = isBoss ? [0.18, 0.20, 0.24] : (isBomber ? [0.16, 0.16, 0.18] : [0.34, 0.32, 0.24]);
    const vest  = isBoss ? [0.25, 0.28, 0.32] : (isBomber ? [0.55, 0.14, 0.12] : [0.58, 0.50, 0.34]);
    const mask  = [0.10, 0.10, 0.11];
    const skin  = [0.80, 0.62, 0.48];

    box(-0.22, 0.0+liftL, -0.24+sw, -0.04, 0.16+liftL, 0.12+sw, ...boots);
    box(-0.21, 0.16+liftL, -0.11+sw, -0.05, 0.80, 0.11+sw, ...pants);
    box( 0.04, 0.0+liftR, -0.24-sw,  0.22, 0.16+liftR, 0.12-sw, ...boots);
    box( 0.05, 0.16+liftR, -0.11-sw,  0.21, 0.80, 0.11-sw, ...pants);

    box(-0.24, 0.78, -0.15, 0.24, 0.85, 0.15, ...boots);
    box(-0.24, 0.85, -0.14, 0.24, 1.44, 0.14, ...shirt);
    box(-0.27, 0.88, -0.17, 0.27, 1.40, 0.17, ...vest);

    if (isBomber) {
        const blink = (Math.sin(performance.now() * 0.025) > 0) ? 1.0 : 0.2;
        box(-0.20, 0.94, -0.21, -0.13, 1.26, -0.17, 0.78, 0.15, 0.12);
        box(-0.11, 0.94, -0.21, -0.04, 1.26, -0.17, 0.78, 0.15, 0.12);
        box( 0.04, 0.94, -0.21,  0.11, 1.26, -0.17, 0.78, 0.15, 0.12);
        box( 0.13, 0.94, -0.21,  0.20, 1.26, -0.17, 0.78, 0.15, 0.12);
        box(-0.07, 1.28, -0.22,  0.07, 1.38, -0.17, blink, 0.05, 0.05);
        box(-0.34, 1.05, -0.45, -0.24, 1.36, 0.04, ...shirt);
        box( 0.24, 1.05, -0.45,  0.34, 1.36, 0.04, ...shirt);
    } else if (isBoss) {
        box(-0.22, 0.40+liftL*0.5, -0.14+sw*0.6, -0.04, 0.54+liftL*0.5, -0.10+sw*0.6, 0.35, 0.38, 0.42);
        box( 0.04, 0.40+liftR*0.5, -0.14-sw*0.6,  0.22, 0.54+liftR*0.5, -0.10-sw*0.6, 0.35, 0.38, 0.42);
        box(-0.22, 0.96, -0.20, 0.22, 1.36, -0.17, 0.36, 0.40, 0.44);
        box(-0.38, 1.26, -0.18, -0.24, 1.48, 0.18, 0.32, 0.35, 0.40);
        box( 0.24, 1.26, -0.18,  0.38, 1.48, 0.18, 0.32, 0.35, 0.40);
        const pReach = e.punchAnim > 0 ? Math.sin((e.punchAnim / 0.35) * Math.PI) * 0.55 : 0;
        box(-0.36, 0.98, -0.35 - pReach, -0.24, 1.30, 0.05, ...shirt);
        box(-0.37, 0.96, -0.50 - pReach, -0.23, 1.12, -0.35 - pReach, 0.28, 0.30, 0.34);
        box(0.24, 1.02, -0.38, 0.36, 1.32, 0.05, ...shirt);
        box(0.18, 0.98, -0.88, 0.28, 1.14, -0.15, 0.14, 0.15, 0.18);
        box(0.16, 1.02, -0.96, 0.30, 1.10, -0.88, 0.85, 0.30, 0.10);
    } else {
        box(0.24, 1.05, -0.35, 0.34, 1.38, 0.05, ...shirt);
        box(-0.33, 1.05, -0.45, -0.23, 1.38, 0.05, ...shirt);
        box(0.16, 1.04, -0.25, 0.23, 1.15, 0.05, 0.48, 0.26, 0.10);
        box(0.17, 1.08, -0.78, 0.22, 1.17, -0.25, 0.12, 0.12, 0.14);
        box(0.175, 0.90, -0.46, 0.215, 1.08, -0.38, 0.25, 0.22, 0.18);
    }

    box(-0.15, 1.44, -0.15, 0.15, 1.78, 0.15, ...mask);
    if (isBoss) {
        box(-0.17, 1.62, -0.17, 0.17, 1.82, 0.17, 0.24, 0.26, 0.30);
        box(-0.14, 1.54, -0.18, 0.14, 1.64, -0.15, 0.90, 0.20, 0.12);
    } else {
        box(-0.11, 1.57, -0.16, 0.11, 1.65, -0.145, ...skin);
        box(-0.12, 1.59, -0.17, 0.12, 1.64, -0.155, 0.05, 0.05, 0.08);
    }

    const hpRatio = Math.max(0, e.hp / e.maxHp);
    const barW = isBoss ? 0.55 : 0.35;
    box(-barW, 1.92, -0.02, barW, 1.98, 0.02, 0.2, 0.0, 0.0);
    box(-barW, 1.92, -0.03, -barW + (barW * 2) * hpRatio, 1.98, 0.03, isBoss ? 0.95 : 0.9, isBoss ? 0.55 : 0.15, 0.15);
}
function updateCombat(v, c, px, py, pz, colliders, doors, canMoveTo, onPlayerHit, onKill, onBossDefeated, currentLevel, dt) {
    if (kills >= 30 && !bossSpawned) {
        spawnMiniboss(currentLevel);
    }

    if (!bossSpawned) {
        spawnTimer -= dt;
        if (spawnTimer <= 0 && enemies.length < 8) {
            spawnTerrorist(currentLevel);
            spawnTimer = 5.2;
        }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        const speed = b.fromPlayer ? 105.0 : 48.0;
        const stepDist = (speed * dt) / 4;
        let hitSomething = false;

        for (let s = 0; s < 4; s++) {
            b.x += b.dx * stepDist;
            b.y += b.dy * stepDist;
            b.z += b.dz * stepDist;

            if (isPointBlocked(b.x, b.y, b.z, colliders, doors, currentLevel)) {
                addSpark(b.x, b.y, b.z, [1.0, 0.85, 0.3]);
                hitSomething = true;
                break;
            }

            if (b.fromPlayer) {
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const e = enemies[j];
                    const hitRad = (e.type === 'boss') ? 1.35 : 0.65;
                    const hitH   = (e.type === 'boss') ? 3.70 : 1.85;
                    if (Math.hypot(b.x - e.x, b.z - e.z) < hitRad && b.y >= 0.0 && b.y <= hitH) {
                        e.hp -= b.damage;
                        addSpark(b.x, b.y, b.z, [0.9, 0.1, 0.1]);
                        hitSomething = true;
                        if (e.hp <= 0) {
                            const deadEnemy = enemies.splice(j, 1)[0];
                            kills++;
                            onKill(kills);
                            if (deadEnemy.type === 'bomber') {
                                triggerExplosion(deadEnemy.x, deadEnemy.z, onPlayerHit, onKill, currentLevel);
                            } else if (deadEnemy.type === 'boss') {
                                bossDefeated = true;
                                triggerExplosion(deadEnemy.x, deadEnemy.z, () => {}, () => {}, currentLevel);
                                if (onBossDefeated) onBossDefeated();
                            }
                        }
                        break;
                    }
                }
            } else if (Math.hypot(b.x - px, b.z - pz) < 0.6 && b.y >= 0.2 && b.y <= 1.8) {
                onPlayerHit(b.damage);
                hitSomething = true;
            }
            if (hitSomething) break;
        }

        b.life -= dt;
        if (hitSomething || b.life <= 0) { bullets.splice(i, 1); continue; }

        const col = b.fromPlayer ? [1.0, 0.88, 0.25] : [1.0, 0.25, 0.20];
        pushRotatedBox(v, c, b.x, b.z, 0, -0.04, b.y - 0.04, -0.04, 0.04, b.y + 0.04, 0.04, ...col);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        pushRotatedBox(v, c, sp.x, sp.z, sp.life * 20, -0.09, sp.y - 0.09, -0.09, 0.09, sp.y + 0.09, 0.09, ...sp.col);
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        ex.life -= dt;
        if (ex.life <= 0) { explosions.splice(i, 1); continue; }
        const progress = 1.0 - (ex.life / ex.maxLife);
        const rad = 0.6 + progress * 3.8;
        pushRotatedBox(v, c, ex.x, ex.z, progress * 4, -rad, 0.05, -rad, rad, rad * 1.4, rad, 1.0, 0.45 * (1 - progress), 0.05);
    }

    for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        let targetX = px, targetZ = pz;
        if (currentLevel === 1 && e.z > 68.5 && Math.abs(e.x) > 2.5) {
            targetX = 0; targetZ = 67.0;
        } else if (currentLevel === 2 && e.z < -22.2) {
            targetX = 0; targetZ = -19.0; // Gå gennem elevatordøren
        }

        const dx = targetX - e.x, dz = targetZ - e.z;
        const distToTarget = Math.hypot(dx, dz);
        const distToPlayer = Math.hypot(px - e.x, pz - e.z);

        e.yaw = Math.atan2(dx, -dz);
        if (e.punchAnim > 0) e.punchAnim -= dt;
        if (e.meleeCooldown > 0) e.meleeCooldown -= dt;

        for (const d of doors) {
            const ddx = (d.axis === 'z') ? (e.x - d.center) : (e.x - d.pos);
            const ddz = (d.axis === 'z') ? (e.z - d.pos) : (e.z - d.center);
            if (Math.hypot(ddx, ddz) < 3.6) d.open = true;
        }

        // Hvis terroristen kravler ind gennem skyskraber-vinduet
        if (e.climbTimer > 0) {
            e.climbTimer -= dt;
            e.walk += dt * 10;
            if (e.x > 20.5) e.x -= 1.8 * dt;
            if (e.z > 20.5) e.z -= 1.8 * dt;
            drawEnemyModel(v, c, e);
            continue;
        }

        if (e.type === 'bomber') {
            e.walk += dt * 14;
            const stepX = (dx / distToTarget) * 7.2 * dt;
            const stepZ = (dz / distToTarget) * 7.2 * dt;
            if (canMoveTo(e.x + stepX, e.z)) e.x += stepX;
            if (canMoveTo(e.x, e.z + stepZ)) e.z += stepZ;

            if (distToPlayer < 2.2) {
                enemies.splice(j, 1);
                triggerExplosion(e.x, e.z, onPlayerHit, onKill, currentLevel);
                continue;
            }
        } else if (e.type === 'boss') {
            if (distToPlayer > 3.2) {
                e.walk += dt * 6;
                const stepX = (dx / distToTarget) * 4.8 * dt;
                const stepZ = (dz / distToTarget) * 4.8 * dt;
                if (canMoveTo(e.x + stepX, e.z)) e.x += stepX;
                if (canMoveTo(e.x, e.z + stepZ)) e.z += stepZ;
            }

            if (distToPlayer <= 3.8 && e.meleeCooldown <= 0) {
                e.meleeCooldown = 1.4;
                e.punchAnim = 0.35;
                onPlayerHit(35 * e.dmgMult);
            }

            e.shootCooldown -= dt;
            if (distToPlayer > 3.8 && distToPlayer < 55.0 && e.shootCooldown <= 0 && hasLineOfSight(e.x, e.z, px, pz, colliders, doors, currentLevel)) {
                e.shootCooldown = 0.85;
                const sdx = (px - e.x) / distToPlayer;
                const sdz = (pz - e.z) / distToPlayer;
                spawnBullet(e.x, 2.1, e.z, sdx, 0, sdz, 18 * e.dmgMult, false);
            }
        } else {
            if (distToPlayer > 6.0) {
                e.walk += dt * 8;
                const stepX = (dx / distToTarget) * 4.2 * dt;
                const stepZ = (dz / distToTarget) * 4.2 * dt;
                if (canMoveTo(e.x + stepX, e.z)) e.x += stepX;
                if (canMoveTo(e.x, e.z + stepZ)) e.z += stepZ;
            }
            e.shootCooldown -= dt;
            if (distToPlayer < 45.0 && e.shootCooldown <= 0 && hasLineOfSight(e.x, e.z, px, pz, colliders, doors, currentLevel)) {
                e.shootCooldown = 1.8 + Math.random() * 1.2;
                const sdx = (px - e.x) / distToPlayer;
                const sdz = (pz - e.z) / distToPlayer;
                spawnBullet(e.x, 1.35, e.z, sdx, 0, sdz, 10 * e.dmgMult, false);
            }
        }

        drawEnemyModel(v, c, e);
    }
}
