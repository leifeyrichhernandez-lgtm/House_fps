// enemies.js - Lynhurtige patroner & terrorister der spawner udenfor og angriber huset

const bullets = [];
const enemies = [];
let spawnTimer = 3.0; // Første terrorist spawner efter 3 sekunder
let kills = 0;

function spawnBullet(x, y, z, dx, dy, dz, damage, fromPlayer = true) {
    bullets.push({ x, y, z, dx, dy, dz, damage, fromPlayer, life: 1.5 });
}

function spawnTerrorist() {
    // Spawner tilfældigt ude på plænen foran huset (Z: 95 til 135, X: -80 til 80)
    const sx = (Math.random() - 0.5) * 160;
    const sz = 95 + Math.random() * 40;
    enemies.push({
        x: sx,
        z: sz,
        hp: 100,
        yaw: Math.PI,
        walk: Math.random() * 6,
        shootCooldown: 1.5 + Math.random() * 1.5
    });
}

function updateCombat(v, c, px, py, pz, doors, canMoveTo, onPlayerHit, onKill, dt) {
    // 1. Spawn terrorister med jævne mellemrum (maks 8 ad gangen)
    spawnTimer -= dt;
    if (spawnTimer <= 0 && enemies.length < 8) {
        spawnTerrorist();
        spawnTimer = 6.0; // Ny terrorist hvert 6. sekund
    }

    // 2. Opdater og tegn alle patroner i luften
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        const speed = b.fromPlayer ? 95.0 : 45.0; // Lynhurtige patroner
        b.x += b.dx * speed * dt;
        b.y += b.dy * speed * dt;
        b.z += b.dz * speed * dt;
        b.life -= dt;

        // Tegn lysende gul/orange patron i flugt
        const col = b.fromPlayer ? [1.0, 0.88, 0.25] : [1.0, 0.25, 0.20];
        pushRotatedBox(v, c, b.x, b.z, 0, -0.04, b.y - 0.04, -0.04, 0.04, b.y + 0.04, 0.04, ...col);

        if (b.life <= 0 || b.y < 0 || b.y > 6.1) {
            bullets.splice(i, 1);
            continue;
        }

        if (b.fromPlayer) {
            // Tjek om spillerens patron rammer en terrorist
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (Math.hypot(b.x - e.x, b.z - e.z) < 0.7 && b.y >= 0.0 && b.y <= 1.9) {
                    e.hp -= b.damage;
                    bullets.splice(i, 1);
                    if (e.hp <= 0) {
                        enemies.splice(j, 1);
                        kills++;
                        onKill(kills);
                    }
                    break;
                }
            }
        } else {
            // Tjek om terroristens skud rammer spilleren
            if (Math.hypot(b.x - px, b.z - pz) < 0.65 && b.y >= 0.2 && b.y <= 1.8) {
                onPlayerHit(b.damage);
                bullets.splice(i, 1);
            }
        }
    }

    // 3. Opdater og tegn terrorister (de rykker frem mod hoveddøren/spilleren og skyder!)
    for (const e of enemies) {
        // Hvis terroristen er udenfor, sigter den mod hoveddøren (0, 68) for at bryde ind i huset
        const targetX = (e.z > 68.5 && Math.abs(e.x) > 2.5) ? 0 : px;
        const targetZ = (e.z > 68.5) ? 67.0 : pz;

        const dx = targetX - e.x;
        const dz = targetZ - e.z;
        const distToTarget = Math.hypot(dx, dz);
        const distToPlayer = Math.hypot(px - e.x, pz - e.z);

        e.yaw = Math.atan2(dx, -dz);

        // Åbn døre automatisk hvis terroristen står lige ved en lukket dør
        for (const d of doors) {
            const ddx = (d.axis === 'z') ? (e.x - d.center) : (e.x - d.pos);
            const ddz = (d.axis === 'z') ? (e.z - d.pos) : (e.z - d.center);
            if (Math.hypot(ddx, ddz) < 3.2) d.open = true;
        }

        // Gå mod målet
        if (distToPlayer > 6.0) {
            e.walk += dt * 8;
            const stepX = (dx / distToTarget) * 4.2 * dt;
            const stepZ = (dz / distToTarget) * 4.2 * dt;
            if (canMoveTo(e.x + stepX, e.z)) e.x += stepX;
            if (canMoveTo(e.x, e.z + stepZ)) e.z += stepZ;
        }

        // Skyd efter spilleren hvis inden for rækkevidde
        e.shootCooldown -= dt;
        if (distToPlayer < 45.0 && e.shootCooldown <= 0) {
            e.shootCooldown = 1.8 + Math.random() * 1.2;
            const sdx = (px - e.x) / distToPlayer;
            const sdz = (pz - e.z) / distToPlayer;
            spawnBullet(e.x, 1.35, e.z, sdx, 0, sdz, 10, false);
        }

        // Tegn terroristen i 3D (mørkt tøj, elefanthue og gevær)
        const sw = Math.sin(e.walk) * 0.22;
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.22, 0.0, -0.12+sw, -0.03, 0.78, 0.12+sw, 0.18, 0.18, 0.20); // Ben V
        pushRotatedBox(v, c, e.x, e.z, e.yaw,  0.03, 0.0, -0.12-sw,  0.22, 0.78, 0.12-sw, 0.18, 0.18, 0.20); // Ben H
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.25, 0.78, -0.15, 0.25, 1.44, 0.15, 0.28, 0.24, 0.16);       // Vest/jakke
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.16, 1.44, -0.16, 0.16, 1.78, 0.16, 0.12, 0.12, 0.12);       // Sort elefanthue
        pushRotatedBox(v, c, e.x, e.z, e.yaw, -0.11, 1.58, -0.17, 0.11, 1.65, -0.15, 0.82, 0.65, 0.50);      // Øjne
        pushRotatedBox(v, c, e.x, e.z, e.yaw,  0.18, 1.05, -0.55, 0.26, 1.18, 0.10, 0.10, 0.10, 0.10);       // Gevær
    }
}
