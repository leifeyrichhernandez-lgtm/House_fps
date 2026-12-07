function pushRotatedBox(v, c, cx, cz, yaw, x1, y1, z1, x2, y2, z2, r, g, b) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const pts = [
        [x1, y1, z1], [x2, y1, z1], [x2, y2, z1], [x1, y2, z1],
        [x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]
    ].map(([x, y, z]) => [cx + x * cy - z * sy, y, cz + x * sy + z * cy]);

    const faces = [
        [0,1,2, 0,2,3, 0.92], [5,4,7, 5,7,6, 0.92],
        [4,0,3, 4,3,7, 0.82], [1,5,6, 1,6,2, 0.82],
        [3,2,6, 3,6,7, 1.00], [4,5,1, 4,1,0, 0.58]
    ];

    for (const [i1, i2, i3, i4, i5, i6, sh] of faces) {
        for (const p of [pts[i1], pts[i2], pts[i3], pts[i4], pts[i5], pts[i6]]) {
            v.push(p[0], p[1], p[2]);
            c.push(r * sh, g * sh, b * sh);
        }
    }
}

function buildDynamicMesh(px, pz, yaw, character, equipped, swing, doors = [], items = [], dt = 0.016, jumpY = 0) {
    const v = [], c = [];

    // 1. Detaljerede ben og taktiske støvler
    const isMale = (character === 'mand');
    const bootCol = equipped.boots ? [0.11, 0.11, 0.12] : (isMale ? [0.24, 0.16, 0.11] : [0.52, 0.16, 0.22]);
    const soleCol = [0.06, 0.06, 0.07];
    const pantCol = isMale ? [0.16, 0.23, 0.35] : [0.14, 0.15, 0.20];
    const kneeCol = [0.10, 0.10, 0.11];
    const liftL = jumpY + Math.max(0, -swing * 0.28);
    const liftR = jumpY + Math.max(0, swing * 0.28);

    // Venstre ben (sål, støvle, skinneben, knæbeskytter, lår)
    pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.00 + liftL, -0.25 + swing, -0.04, 0.04 + liftL, 0.11 + swing, ...soleCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.04 + liftL, -0.24 + swing, -0.05, 0.22 + liftL, 0.10 + swing, ...bootCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.22 + liftL, -0.09 + swing, -0.05, 0.48 + liftL*0.5, 0.09 + swing, ...pantCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.44 + liftL*0.5, -0.11 + swing*0.7, -0.05, 0.54 + liftL*0.5, -0.08 + swing*0.7, ...kneeCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.48 + liftL*0.5, -0.10 + swing*0.4, -0.04, 0.82 + jumpY, 0.10 + swing*0.4, ...pantCol);

    // Højre ben (sål, støvle, skinneben, knæbeskytter, lår)
    pushRotatedBox(v, c, px, pz, yaw, 0.04, 0.00 + liftR, -0.25 - swing, 0.20, 0.04 + liftR, 0.11 - swing, ...soleCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.04 + liftR, -0.24 - swing, 0.19, 0.22 + liftR, 0.10 - swing, ...bootCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.22 + liftR, -0.09 - swing, 0.18, 0.48 + liftR*0.5, 0.09 - swing, ...pantCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.44 + liftR*0.5, -0.11 - swing*0.7, 0.18, 0.54 + liftR*0.5, -0.08 - swing*0.7, ...kneeCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.04, 0.48 + liftR*0.5, -0.10 - swing*0.4, 0.19, 0.82 + jumpY, 0.10 - swing*0.4, ...pantCol);

    // Taktisk bælte
    pushRotatedBox(v, c, px, pz, yaw, -0.21, 0.80 + jumpY, -0.12, 0.21, 0.87 + jumpY, 0.12, 0.12, 0.11, 0.10);

    // 2. Døre i huset
    for (const d of doors) {
        const targetAngle = d.open ? 1.48 : 0.0;
        d.angle += (targetAngle - d.angle) * Math.min(1, dt * 8);
        const hingeX = (d.axis === 'z') ? (d.center - d.width / 2) : d.pos;
        const hingeZ = (d.axis === 'z') ? d.pos : (d.center - d.width / 2);
        const doorYaw = (d.axis === 'z') ? -d.angle : (Math.PI / 2 - d.angle);
        pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, 0.0, 0.0, -0.08, d.width, d.height, 0.08, 0.46, 0.29, 0.16);
        pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, d.width - 0.22, 0.98, -0.14, d.width - 0.08, 1.04, 0.14, 0.85, 0.72, 0.25);
    }

    // 3. Items i huset
    for (const it of items) {
        if (it.collected) continue;
        const bob = Math.sin(performance.now() * 0.004) * 0.06;
        const rot = performance.now() * 0.002;
        if (it.id === 'vest') pushRotatedBox(v, c, it.x, it.z, rot, -0.24, 0.72 + bob, -0.14, 0.24, 1.18 + bob, 0.14, 0.18, 0.22, 0.20);
        else if (it.id === 'watch') pushRotatedBox(v, c, it.x, it.z, rot, -0.10, 0.82 + bob, -0.10, 0.10, 0.90 + bob, 0.10, 0.92, 0.76, 0.22);
        else if (it.id === 'boots') {
            pushRotatedBox(v, c, it.x, it.z, rot, -0.22, 0.70 + bob, -0.15, -0.04, 0.96 + bob, 0.18, 0.12, 0.12, 0.13);
            pushRotatedBox(v, c, it.x, it.z, rot,  0.04, 0.70 + bob, -0.15,  0.22, 0.96 + bob, 0.18, 0.12, 0.12, 0.13);
        }
    }

    return { vertices: v, colors: c };
}

function buildFirstPersonHands(v, c, px, py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon, isAiming, muzzleFlash, reloadTimer = 0, isSprinting = false) {
    if (isAiming && weapon === 'sniper' && reloadTimer <= 0) return;

    const skin   = (character === 'mand') ? [0.85, 0.66, 0.52] : [0.90, 0.72, 0.60];
    const sleeve = (character === 'mand') ? [0.20, 0.30, 0.44] : [0.65, 0.20, 0.32];
    const cuff   = (character === 'mand') ? [0.15, 0.23, 0.35] : [0.52, 0.15, 0.25];
    const glove  = [0.14, 0.14, 0.16];

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    // Reload-animation kurve (0 -> 1 -> 0)
    const maxRel = (weapon === 'sniper') ? 2.2 : 1.5;
    const relPhase = reloadTimer > 0 ? Math.sin((reloadTimer / maxRel) * Math.PI) : 0;
    const magDropY = reloadTimer > 0 ? -relPhase * 0.35 : 0;

    function addViewBox(lx1, ly1, lz1, lx2, ly2, lz2, r, g, b, tiltRoll = 0, tiltPitch = 0) {
        const cr = Math.cos(tiltRoll), sr = Math.sin(tiltRoll);
        const ctp = Math.cos(tiltPitch), stp = Math.sin(tiltPitch);

        const pts = [
            [lx1, ly1, lz1], [lx2, ly1, lz1], [lx2, ly2, lz1], [lx1, ly2, lz1],
            [lx1, ly1, lz2], [lx2, ly1, lz2], [lx2, ly2, lz2], [lx1, ly2, lz2]
        ].map(([lx, ly, lz]) => {
            // Lokal våben-tilt (sprint / reload)
            const rx = lx * cr - ly * sr;
            const ry0 = lx * sr + ly * cr;
            const ry = ry0 * ctp - lz * stp;
            const rz = ry0 * stp + lz * ctp;

            // Kamera pitch & yaw
            const y1 = ry * cp - rz * sp;
            const z1 = ry * sp + rz * cp;
            return [px + rx * cy - z1 * sy, py + y1, pz + rx * sy + z1 * cy];
        });

        const faces = [
            [0,1,2, 0,2,3, 0.92], [5,4,7, 5,7,6, 0.92],
            [4,0,3, 4,3,7, 0.82], [1,5,6, 1,6,2, 0.82],
            [3,2,6, 3,6,7, 1.00], [4,5,1, 4,1,0, 0.58]
        ];
        for (const [i1, i2, i3, i4, i5, i6, sh] of faces) {
            for (const p of [pts[i1], pts[i2], pts[i3], pts[i4], pts[i5], pts[i6]]) {
                v.push(p[0], p[1], p[2]);
                c.push(r * sh, g * sh, b * sh);
            }
        }
    }

    const sprintMul = isSprinting ? 1.8 : 1.0;
    const bobX = isMoving ? Math.cos(walkCycle) * (isAiming ? 0.003 : 0.016 * sprintMul) : 0;
    const bobY = isMoving ? Math.abs(Math.sin(walkCycle)) * (isAiming ? 0.003 : 0.016 * sprintMul) : 0;

    if (weapon === 'none') {
        // Venstre arm med opsmøget ærme, guldur, handske og fingre
        addViewBox(-0.36 + bobX, -0.36 - bobY, -0.42, -0.23 + bobX, -0.23 - bobY, -0.05, ...sleeve);
        addViewBox(-0.365 + bobX, -0.365 - bobY, -0.46, -0.225 + bobX, -0.225 - bobY, -0.42, ...cuff);
        addViewBox(-0.34 + bobX, -0.34 - bobY, -0.60, -0.24 + bobX, -0.24 - bobY, -0.46, ...skin);
        if (equipped.watch) {
            addViewBox(-0.348 + bobX, -0.348 - bobY, -0.58, -0.232 + bobX, -0.232 - bobY, -0.53, 0.95, 0.78, 0.20);
        }
        addViewBox(-0.345 + bobX, -0.345 - bobY, -0.71, -0.235 + bobX, -0.245 - bobY, -0.60, ...glove);
        addViewBox(-0.34 + bobX, -0.34 - bobY, -0.75, -0.24 + bobX, -0.28 - bobY, -0.71, ...skin);

        // Højre arm
        addViewBox(0.23 + bobX, -0.36 - bobY, -0.42, 0.36 + bobX, -0.23 - bobY, -0.05, ...sleeve);
        addViewBox(0.225 + bobX, -0.365 - bobY, -0.46, 0.365 + bobX, -0.225 - bobY, -0.42, ...cuff);
        addViewBox(0.24 + bobX, -0.34 - bobY, -0.60, 0.34 + bobX, -0.24 - bobY, -0.46, ...skin);
        addViewBox(0.235 + bobX, -0.345 - bobY, -0.71, 0.345 + bobX, -0.245 - bobY, -0.60, ...glove);
        addViewBox(0.24 + bobX, -0.34 - bobY, -0.75, 0.34 + bobX, -0.28 - bobY, -0.71, ...skin);
        return;
    }

    const roll = isSprinting ? 0.55 : (relPhase * 0.48);
    const wPitch = isSprinting ? -0.25 : (relPhase * 0.42);
    const ax = isAiming ? 0.0 : (isSprinting ? 0.14 : 0.22);
    const ay = isAiming ? -0.135 : (isSprinting ? -0.26 : -0.21);
    const az = isAiming ? -0.40 : -0.50;

    // Højre arm (ærme, manchet, underarm, taktisk handske & fingre om grebet)
    addViewBox(ax - 0.05 + bobX, ay - 0.14 - bobY, az + 0.16, ax + 0.07 + bobX, ay - 0.02 - bobY, az + 0.52, ...sleeve, roll, wPitch);
    addViewBox(ax - 0.055 + bobX, ay - 0.145 - bobY, az + 0.12, ax + 0.075 + bobX, ay - 0.015 - bobY, az + 0.16, ...cuff, roll, wPitch);
    addViewBox(ax - 0.04 + bobX, ay - 0.12 - bobY, az + 0.02, ax + 0.05 + bobX, ay - 0.02 - bobY, az + 0.12, ...skin, roll, wPitch);
    addViewBox(ax - 0.042 + bobX, ay - 0.11 - bobY, az - 0.06, ax + 0.052 + bobX, ay - 0.01 - bobY, az + 0.03, ...glove, roll, wPitch);

    // Venstre støttearm (bevæger sig ned til magasinet under reload!)
    const lxOff = reloadTimer > 0 ? (-0.04 + relPhase * 0.06) : -0.15;
    const lyOff = reloadTimer > 0 ? (-0.12 - relPhase * 0.16) : -0.09;
    const lzOff = reloadTimer > 0 ? (-0.18 + relPhase * 0.08) : -0.32;

    addViewBox(ax + lxOff - 0.12 + bobX, ay + lyOff - 0.10 - bobY, az + lzOff + 0.18, ax + lxOff + 0.01 + bobX, ay + lyOff + 0.01 - bobY, az + lzOff + 0.55, ...sleeve, roll, wPitch);
    addViewBox(ax + lxOff - 0.07 + bobX, ay + lyOff - 0.05 - bobY, az + lzOff + 0.06, ax + lxOff + 0.03 + bobX, ay + lyOff + 0.03 - bobY, az + lzOff + 0.18, ...skin, roll, wPitch);
    if (equipped.watch) {
        addViewBox(ax + lxOff - 0.075 + bobX, ay + lyOff - 0.055 - bobY, az + lzOff + 0.08, ax + lxOff + 0.035 + bobX, ay + lyOff + 0.035 - bobY, az + lzOff + 0.12, 0.95, 0.78, 0.20, roll, wPitch);
    }
    addViewBox(ax + lxOff - 0.04 + bobX, ay + lyOff - 0.02 - bobY, az + lzOff - 0.05, ax + lxOff + 0.07 + bobX, ay + lyOff + 0.06 - bobY, az + lzOff + 0.06, ...glove, roll, wPitch);
if (weapon === 'pistol') {
// CoD Taktisk 9mm Pistol
addViewBox(ax - 0.024 + bobX, ay + 0.00 - bobY, az - 0.26, ax + 0.024 + bobX, ay + 0.048 - bobY, az + 0.05, 0.16, 0.17, 0.19, roll, wPitch); // Slæde
addViewBox(ax - 0.022 + bobX, ay - 0.018 - bobY, az - 0.25, ax + 0.022 + bobX, ay + 0.002 - bobY, az + 0.04, 0.26, 0.24, 0.20, roll, wPitch); // Ramme
addViewBox(ax - 0.012 + bobX, ay + 0.01 - bobY, az - 0.28, ax + 0.012 + bobX, ay + 0.035 - bobY, az - 0.25, 0.06, 0.06, 0.07, roll, wPitch); // Løb
// Nat-sigte (grønne prikker)
addViewBox(ax - 0.018 + bobX, ay + 0.048 - bobY, az + 0.02, ax - 0.008 + bobX, ay + 0.058 - bobY, az + 0.04, 0.1, 0.95, 0.2, roll, wPitch);
addViewBox(ax + 0.008 + bobX, ay + 0.048 - bobY, az + 0.02, ax + 0.018 + bobX, ay + 0.058 - bobY, az + 0.04, 0.1, 0.95, 0.2, roll, wPitch);
addViewBox(ax - 0.004 + bobX, ay + 0.048 - bobY, az - 0.24, ax + 0.004 + bobX, ay + 0.060 - bobY, az - 0.22, 0.1, 0.95, 0.2, roll, wPitch);
// Greb + magasin der falder ud ved reload
addViewBox(ax - 0.020 + bobX, ay - 0.11 - bobY, az - 0.04, ax + 0.020 + bobX, ay - 0.01 - bobY, az + 0.03, 0.12, 0.12, 0.13, roll, wPitch);
addViewBox(ax - 0.017 + bobX, ay - 0.13 + magDropY - bobY, az - 0.035, ax + 0.017 + bobX, ay - 0.03 + magDropY - bobY, az + 0.025, 0.22, 0.22, 0.25, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.07 + bobX, ay - 0.03 - bobY, az - 0.40, ax + 0.07 + bobX, ay + 0.09 - bobY, az - 0.28, 1.0, 0.85, 0.2, roll, wPitch);
} else if (weapon === 'shotgun') {
// CoD Taktisk Pump-Shotgun
addViewBox(ax - 0.028 + bobX, ay - 0.05 - bobY, az - 0.02, ax + 0.028 + bobX, ay + 0.02 - bobY, az + 0.26, 0.38, 0.20, 0.10, roll, wPitch); // Kolbe
addViewBox(ax - 0.030 + bobX, ay - 0.03 - bobY, az - 0.24, ax + 0.030 + bobX, ay + 0.035 - bobY, az + 0.00, 0.15, 0.15, 0.17, roll, wPitch); // Låsekasse
addViewBox(ax - 0.018 + bobX, ay + 0.012 - bobY, az - 0.74, ax + 0.018 + bobX, ay + 0.042 - bobY, az - 0.22, 0.11, 0.11, 0.13, roll, wPitch); // Løb
addViewBox(ax - 0.015 + bobX, ay - 0.018 - bobY, az - 0.68, ax + 0.015 + bobX, ay + 0.008 - bobY, az - 0.22, 0.18, 0.18, 0.20, roll, wPitch); // Patronrør
addViewBox(ax - 0.028 + bobX, ay - 0.032 - bobY, az - 0.52, ax + 0.028 + bobX, ay + 0.012 - bobY, az - 0.32, 0.42, 0.22, 0.11, roll, wPitch); // Pump-greb
addViewBox(ax - 0.005 + bobX, ay + 0.042 - bobY, az - 0.72, ax + 0.005 + bobX, ay + 0.056 - bobY, az - 0.70, 0.95, 0.3, 0.1, roll, wPitch); // Sigtekorn
if (muzzleFlash > 0) addViewBox(ax - 0.12 + bobX, ay - 0.06 - bobY, az - 0.90, ax + 0.12 + bobX, ay + 0.12 - bobY, az - 0.74, 1.0, 0.85, 0.2, roll, wPitch);
} else if (weapon === 'rifle') {
// CoD Taktisk M4 Karabin med Red-Dot sigte
addViewBox(ax - 0.026 + bobX, ay - 0.04 - bobY, az + 0.02, ax + 0.026 + bobX, ay + 0.025 - bobY, az + 0.24, 0.16, 0.16, 0.18, roll, wPitch); // Kolbe
addViewBox(ax - 0.028 + bobX, ay - 0.03 - bobY, az - 0.24, ax + 0.028 + bobX, ay + 0.038 - bobY, az + 0.02, 0.22, 0.23, 0.25, roll, wPitch); // Receiver
addViewBox(ax - 0.024 + bobX, ay - 0.02 - bobY, az - 0.52, ax + 0.024 + bobX, ay + 0.032 - bobY, az - 0.24, 0.14, 0.14, 0.16, roll, wPitch); // Handguard
addViewBox(ax - 0.012 + bobX, ay + 0.002 - bobY, az - 0.70, ax + 0.012 + bobX, ay + 0.024 - bobY, az - 0.52, 0.09, 0.09, 0.10, roll, wPitch); // Løb
addViewBox(ax - 0.016 + bobX, ay - 0.002 - bobY, az - 0.75, ax + 0.016 + bobX, ay + 0.028 - bobY, az - 0.70, 0.18, 0.18, 0.20, roll, wPitch); // Mundingsbremse
// Holografisk Red-Dot sigte på toppen
addViewBox(ax - 0.022 + bobX, ay + 0.038 - bobY, az - 0.18, ax + 0.022 + bobX, ay + 0.048 - bobY, az - 0.06, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax - 0.022 + bobX, ay + 0.048 - bobY, az - 0.16, ax - 0.016 + bobX, ay + 0.075 - bobY, az - 0.08, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax + 0.016 + bobX, ay + 0.048 - bobY, az - 0.16, ax + 0.022 + bobX, ay + 0.075 - bobY, az - 0.08, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax - 0.003 + bobX, ay + 0.058 - bobY, az - 0.13, ax + 0.003 + bobX, ay + 0.064 - bobY, az - 0.12, 1.0, 0.12, 0.12, roll, wPitch); // Rød prik!
// Magasin (med reload drop)
addViewBox(ax - 0.018 + bobX, ay - 0.16 + magDropY - bobY, az - 0.21, ax + 0.018 + bobX, ay - 0.02 + magDropY - bobY, az - 0.13, 0.14, 0.14, 0.16, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.09 + bobX, ay - 0.05 - bobY, az - 0.89, ax + 0.09 + bobX, ay + 0.09 - bobY, az - 0.75, 1.0, 0.85, 0.2, roll, wPitch);
} else if (weapon === 'sniper') {
// CoD AWP / Intervention Snigskytteriffel
addViewBox(ax - 0.030 + bobX, ay - 0.05 - bobY, az + 0.02, ax + 0.030 + bobX, ay + 0.025 - bobY, az + 0.28, 0.22, 0.28, 0.20, roll, wPitch); // Taktisk oliven kolbe
addViewBox(ax - 0.032 + bobX, ay - 0.035 - bobY, az - 0.46, ax + 0.032 + bobX, ay + 0.032 - bobY, az + 0.02, 0.22, 0.28, 0.20, roll, wPitch); // Chassis
addViewBox(ax - 0.014 + bobX, ay + 0.005 - bobY, az - 0.88, ax + 0.014 + bobX, ay + 0.030 - bobY, az - 0.46, 0.10, 0.10, 0.11, roll, wPitch); // Langt løb
addViewBox(ax - 0.020 + bobX, ay + 0.000 - bobY, az - 0.95, ax + 0.020 + bobX, ay + 0.035 - bobY, az - 0.88, 0.16, 0.16, 0.18, roll, wPitch); // Tung mundingsbremse
// Stort kikkertsigte med ringe
addViewBox(ax - 0.014 + bobX, ay + 0.032 - bobY, az - 0.22, ax + 0.014 + bobX, ay + 0.052 - bobY, az - 0.18, 0.08, 0.08, 0.09, roll, wPitch);
addViewBox(ax - 0.014 + bobX, ay + 0.032 - bobY, az - 0.08, ax + 0.014 + bobX, ay + 0.052 - bobY, az - 0.04, 0.08, 0.08, 0.09, roll, wPitch);
addViewBox(ax - 0.022 + bobX, ay + 0.048 - bobY, az - 0.34, ax + 0.022 + bobX, ay + 0.088 - bobY, az + 0.02, 0.11, 0.11, 0.12, roll, wPitch);
addViewBox(ax - 0.018 + bobX, ay + 0.052 - bobY, az - 0.345, ax + 0.018 + bobX, ay + 0.084 - bobY, az - 0.34, 0.2, 0.55, 0.85, roll, wPitch); // Blå linse
// Foldet støtteben (bipod) under forskæftet
addViewBox(ax - 0.036 + bobX, ay - 0.052 - bobY, az - 0.45, ax - 0.022 + bobX, ay - 0.032 - bobY, az - 0.26, 0.12, 0.12, 0.13, roll, wPitch);
addViewBox(ax + 0.022 + bobX, ay - 0.052 - bobY, az - 0.45, ax + 0.036 + bobX, ay - 0.032 - bobY, az - 0.26, 0.12, 0.12, 0.13, roll, wPitch);
// Sniper magasin (med reload drop)
addViewBox(ax - 0.018 + bobX, ay - 0.13 + magDropY - bobY, az - 0.20, ax + 0.018 + bobX, ay - 0.03 + magDropY - bobY, az - 0.10, 0.14, 0.14, 0.16, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.11 + bobX, ay - 0.06 - bobY, az - 1.12, ax + 0.11 + bobX, ay + 0.10 - bobY, az - 0.95, 1.0, 0.85, 0.2, roll, wPitch);
}
}
