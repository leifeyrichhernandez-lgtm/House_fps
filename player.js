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
    const isMale = (character === 'mand');
    const bootCol = equipped.boots ? [0.11, 0.11, 0.12] : (isMale ? [0.24, 0.16, 0.11] : [0.45, 0.12, 0.20]);
    const soleCol = [0.06, 0.06, 0.07];
    const legCol  = isMale ? [0.16, 0.23, 0.35] : [0.86, 0.68, 0.56];
    const kneeCol = [0.10, 0.10, 0.11];
    const liftL = jumpY + Math.max(0, -swing * 0.28);
    const liftR = jumpY + Math.max(0, swing * 0.28);

    // 1. Ben & Støvler
    pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.00 + liftL, -0.25 + swing, -0.04, 0.04 + liftL, 0.11 + swing, ...soleCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.04 + liftL, -0.24 + swing, -0.05, 0.22 + liftL, 0.10 + swing, ...bootCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.22 + liftL, -0.09 + swing, -0.05, 0.48 + liftL*0.5, 0.09 + swing, ...legCol);
    if (isMale) pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.44 + liftL*0.5, -0.11 + swing*0.7, -0.05, 0.54 + liftL*0.5, -0.08 + swing*0.7, ...kneeCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.48 + liftL*0.5, -0.10 + swing*0.4, -0.04, 0.82 + jumpY, 0.10 + swing*0.4, ...legCol);

    pushRotatedBox(v, c, px, pz, yaw, 0.04, 0.00 + liftR, -0.25 - swing, 0.20, 0.04 + liftR, 0.11 - swing, ...soleCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.04 + liftR, -0.24 - swing, 0.19, 0.22 + liftR, 0.10 - swing, ...bootCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.22 + liftR, -0.09 - swing, 0.18, 0.48 + liftR*0.5, 0.09 - swing, ...legCol);
    if (isMale) pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.44 + liftR*0.5, -0.11 - swing*0.7, 0.18, 0.54 + liftR*0.5, -0.08 - swing*0.7, ...kneeCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.04, 0.48 + liftR*0.5, -0.10 - swing*0.4, 0.19, 0.82 + jumpY, 0.10 - swing*0.4, ...legCol);

    // 2. Synlig mave & overkrop (når man kigger ned!)
    if (isMale) {
        const shirtCol = [0.22, 0.32, 0.46];
        const absCol   = [0.19, 0.28, 0.41];
        pushRotatedBox(v, c, px, pz, yaw, -0.21, 0.80 + jumpY, -0.13, 0.21, 0.87 + jumpY, 0.13, 0.11, 0.10, 0.09); // Bælte
        pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.87 + jumpY, -0.135, 0.20, 1.18 + jumpY, 0.12, ...shirtCol); // Mave
        pushRotatedBox(v, c, px, pz, yaw, -0.14, 0.90 + jumpY, -0.15, -0.02, 1.14 + jumpY, -0.13, ...absCol); // Mavemuskel V
        pushRotatedBox(v, c, px, pz, yaw,  0.02, 0.90 + jumpY, -0.15,  0.14, 1.14 + jumpY, -0.13, ...absCol); // Mavemuskel H
        pushRotatedBox(v, c, px, pz, yaw, -0.24, 1.18 + jumpY, -0.15, 0.24, 1.46 + jumpY, 0.13, ...shirtCol); // Brystkasse
    } else {
        // Kvindens tydelige kjole (talje, nederdel med folder og overdel)
        const dressMain  = [0.76, 0.18, 0.34];
        const dressShade = [0.62, 0.13, 0.26];
        const beltCol    = [0.16, 0.12, 0.14];
        const flare = Math.abs(swing) * 0.12;

        // Kjole-skørt i 3 lag der breder sig ud nedad
        pushRotatedBox(v, c, px, pz, yaw, -0.28 - flare, 0.44 + jumpY, -0.22 - flare, 0.28 + flare, 0.62 + jumpY, 0.20 + flare, ...dressMain);
        pushRotatedBox(v, c, px, pz, yaw, -0.24 - flare*0.5, 0.62 + jumpY, -0.18 - flare*0.5, 0.24 + flare*0.5, 0.78 + jumpY, 0.16 + flare*0.5, ...dressShade);
        pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.78 + jumpY, -0.14, 0.20, 0.90 + jumpY, 0.13, ...dressMain);
        // Kjole-folder foran så man tydeligt ser kjolen når man kigger ned
        pushRotatedBox(v, c, px, pz, yaw, -0.16, 0.45 + jumpY, -0.24 - flare, -0.07, 0.80 + jumpY, -0.15, ...dressShade);
        pushRotatedBox(v, c, px, pz, yaw,  0.07, 0.45 + jumpY, -0.24 - flare,  0.16, 0.80 + jumpY, -0.15, ...dressShade);
        // Taljebælte & overdel
        pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.88 + jumpY, -0.145, 0.19, 0.94 + jumpY, 0.135, ...beltCol);
        pushRotatedBox(v, c, px, pz, yaw, -0.21, 0.94 + jumpY, -0.14, 0.21, 1.36 + jumpY, 0.12, ...dressMain);
    }

    // Skudsikker vest på maven hvis den er taget på!
    if (equipped.vest) {
        pushRotatedBox(v, c, px, pz, yaw, -0.23, 0.92 + jumpY, -0.175, 0.23, 1.38 + jumpY, 0.16, 0.16, 0.20, 0.18);
        pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.95 + jumpY, -0.195, -0.05, 1.12 + jumpY, -0.17, 0.11, 0.14, 0.12);
        pushRotatedBox(v, c, px, pz, yaw,  0.05, 0.95 + jumpY, -0.195,  0.18, 1.12 + jumpY, -0.17, 0.11, 0.14, 0.12);
    }

    // 3. Døre i huset
    for (const d of doors) {
        const targetAngle = d.open ? 1.48 : 0.0;
        d.angle += (targetAngle - d.angle) * Math.min(1, dt * 8);
        const hingeX = (d.axis === 'z') ? (d.center - d.width / 2) : d.pos;
        const hingeZ = (d.axis === 'z') ? d.pos : (d.center - d.width / 2);
        const doorYaw = (d.axis === 'z') ? -d.angle : (Math.PI / 2 - d.angle);
        pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, 0.0, 0.0, -0.08, d.width, d.height, 0.08, 0.46, 0.29, 0.16);
        pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, d.width - 0.22, 0.98, -0.14, d.width - 0.08, 1.04, 0.14, 0.85, 0.72, 0.25);
    }

    // 4. Items i huset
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
function buildFirstPersonHands(v, c, px, py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon, isAiming, muzzleFlash, reloadTimer = 0, isSprinting = false, punchTimer = 0, punchHand = 0) {
    if (isAiming && weapon === 'sniper' && reloadTimer <= 0) return;

    const isMale = (character === 'mand');
    const skin      = isMale ? [0.85, 0.65, 0.50] : [0.90, 0.72, 0.60];
    const muscleHi  = isMale ? [0.91, 0.72, 0.57] : [0.94, 0.77, 0.65];
    const muscleSh  = isMale ? [0.74, 0.54, 0.40] : [0.80, 0.62, 0.50];
    const sleeve    = isMale ? [0.20, 0.30, 0.44] : [0.76, 0.18, 0.34];
    const glove     = [0.14, 0.14, 0.16];

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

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
            const rx = lx * cr - ly * sr;
            const ry0 = lx * sr + ly * cr;
            const ry = ry0 * ctp - lz * stp;
            const rz = ry0 * stp + lz * ctp;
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

    // Tegner en detaljeret muskuløs arm + hånd med 5 individuelle fingre!
    function drawMuscularArm(side, x, y, z, roll, wPitch, curledFingers = false) {
        const s = side; // -1 for venstre, +1 for højre
        const mScale = isMale ? 1.0 : 0.78;

        // Kort ærme ved skulderen + skuldermuskel (Deltoid)
        addViewBox(x - 0.065*mScale, y - 0.06*mScale, z + 0.36, x + 0.065*mScale, y + 0.06*mScale, z + 0.56, ...sleeve, roll, wPitch);
        addViewBox(x - 0.060*mScale, y - 0.055*mScale, z + 0.28, x + 0.060*mScale, y + 0.055*mScale, z + 0.38, ...muscleHi, roll, wPitch);

        // Overarm med tydelig Biceps (top) og Triceps (bund)
        addViewBox(x - 0.048*mScale, y - 0.045*mScale, z + 0.16, x + 0.048*mScale, y + 0.042*mScale, z + 0.30, ...skin, roll, wPitch);
        addViewBox(x - 0.036*mScale, y + 0.032*mScale, z + 0.19, x + 0.036*mScale, y + 0.062*mScale, z + 0.29, ...muscleHi, roll, wPitch); // Biceps-top
        addViewBox(x - 0.035*mScale, y - 0.058*mScale, z + 0.18, x + 0.035*mScale, y - 0.035*mScale, z + 0.28, ...muscleSh, roll, wPitch); // Triceps

        // Underarm med muskelkontur & åre-skygge
        addViewBox(x - 0.044*mScale, y - 0.040*mScale, z + 0.02, x + 0.044*mScale, y + 0.040*mScale, z + 0.17, ...skin, roll, wPitch);
        addViewBox(x - 0.048*mScale, y + 0.010*mScale, z + 0.07, x + 0.048*mScale, y + 0.046*mScale, z + 0.16, ...muscleHi, roll, wPitch);
        addViewBox(x - 0.010, y + 0.038*mScale, z + 0.04, x + 0.010, y + 0.043*mScale, z + 0.15, ...muscleSh, roll, wPitch);

        // Guldur på venstre håndled
        if (s === -1 && equipped.watch) {
            addViewBox(x - 0.048*mScale, y - 0.044*mScale, z + 0.03, x + 0.048*mScale, y + 0.044*mScale, z + 0.065, 0.95, 0.78, 0.20, roll, wPitch);
        }

        // Håndflade / Taktisk handske
        addViewBox(x - 0.042, y - 0.025, z - 0.06, x + 0.042, y + 0.025, z + 0.02, ...glove, roll, wPitch);

        // 5 individuelle fingre på hver hånd (10 fingre i alt!)
        const fTipY = curledFingers ? -0.042 : -0.015;
        const fTipZ = curledFingers ? -0.075 : -0.125;

        // Tommelfinger (sidder indad mod midten)
        const tx = x - s * 0.048;
        addViewBox(tx - 0.011, y - 0.012, z - 0.055, tx + 0.011, y + 0.012, z - 0.005, ...skin, roll, wPitch);

        // 4 fingre side om side (pege-, lange-, ring- og lillefinger)
        const fingerOffsets = [-0.031, -0.011, 0.009, 0.028];
        const fingerLengths = [0.055, 0.065, 0.060, 0.046];
        for (let i = 0; i < 4; i++) {
            const fx = x + fingerOffsets[i];
            const flen = fingerLengths[i];
            // Første fingerled
            addViewBox(fx - 0.0075, y - 0.012, z - 0.06 - flen * 0.55, fx + 0.0075, y + 0.012, z - 0.055, ...skin, roll, wPitch);
            // Yderste fingerled (bøjet hvis man holder våben / knytter næve)
            addViewBox(fx - 0.007, y + fTipY, z - 0.06 - flen + (curledFingers ? 0.025 : 0), fx + 0.007, y + 0.006, z - 0.06 - flen * 0.50, ...muscleHi, roll, wPitch);
        }
    }

    const idleBreath = Math.sin(performance.now() * 0.003) * 0.005;
    const sprintMul = isSprinting ? 1.7 : 1.0;
    const armSwing = isMoving ? Math.sin(walkCycle) * 0.075 * sprintMul : 0;
    const bobY = (isMoving ? Math.abs(Math.sin(walkCycle)) * (isAiming ? 0.003 : 0.015 * sprintMul) : 0) + idleBreath;

    // Uden våben: Naturlig armsving + Knyttede næver & Bokseslag ved venstreklik!
    if (weapon === 'none') {
        const punchWave = punchTimer > 0 ? Math.sin((punchTimer / 0.28) * Math.PI) : 0;
        const leftPunchZ  = (punchHand === 0) ? -punchWave * 0.42 : 0;
        const leftPunchX  = (punchHand === 0) ? punchWave * 0.14 : 0;
        const leftPunchY  = (punchHand === 0) ? punchWave * 0.08 : 0;

        const rightPunchZ = (punchHand === 1) ? -punchWave * 0.42 : 0;
        const rightPunchX = (punchHand === 1) ? -punchWave * 0.14 : 0;
        const rightPunchY = (punchHand === 1) ? punchWave * 0.08 : 0;

        const isFist = (punchTimer > 0);
        drawMuscularArm(-1, -0.28 + leftPunchX, -0.24 - bobY + leftPunchY, -0.56 + armSwing + leftPunchZ, -0.12, 0.05, isFist);
        drawMuscularArm( 1,  0.28 + rightPunchX, -0.24 - bobY + rightPunchY, -0.56 - armSwing + rightPunchZ,  0.12, 0.05, isFist);
        return;
    }

    // Med våben: Begge hænder holder fast om våbnet med bøjede fingre
    const bobX = isMoving ? Math.cos(walkCycle) * (isAiming ? 0.003 : 0.014 * sprintMul) : 0;
    const roll = isSprinting ? 0.55 : (relPhase * 0.48);
    const wPitch = isSprinting ? -0.25 : (relPhase * 0.42);
    const ax = isAiming ? 0.0 : (isSprinting ? 0.14 : 0.22);
    const ay = isAiming ? -0.135 : (isSprinting ? -0.26 : -0.21);
    const az = isAiming ? -0.40 : -0.50;

    // Højre hånd på aftrækkeren + venstre støttehånd på forskæftet/magasinet
    drawMuscularArm(1, ax + 0.01 + bobX, ay - 0.05 - bobY, az + 0.02, roll, wPitch, true);

    const lxOff = reloadTimer > 0 ? (-0.03 + relPhase * 0.05) : (weapon === 'pistol' ? -0.03 : -0.08);
    const lyOff = reloadTimer > 0 ? (-0.11 - relPhase * 0.15) : -0.04;
    const lzOff = reloadTimer > 0 ? (-0.16 + relPhase * 0.08) : (weapon === 'pistol' ? 0.01 : -0.26);
    drawMuscularArm(-1, ax + lxOff + bobX, ay + lyOff - bobY, az + lzOff, roll, wPitch, true);

    if (weapon === 'pistol') {
        addViewBox(ax - 0.024 + bobX, ay + 0.00 - bobY, az - 0.26, ax + 0.024 + bobX, ay + 0.048 - bobY, az + 0.05, 0.16, 0.17, 0.19, roll, wPitch);
        addViewBox(ax - 0.022 + bobX, ay - 0.018 - bobY, az - 0.25, ax + 0.022 + bobX, ay + 0.002 - bobY, az + 0.04, 0.26, 0.24, 0.20, roll, wPitch);
        addViewBox(ax - 0.012 + bobX, ay + 0.01 - bobY, az - 0.28, ax + 0.012 + bobX, ay + 0.035 - bobY, az - 0.25, 0.06, 0.06, 0.07, roll, wPitch);
        addViewBox(ax - 0.018 + bobX, ay + 0.048 - bobY, az + 0.02, ax - 0.008 + bobX, ay + 0.058 - bobY, az + 0.04, 0.1, 0.95, 0.2, roll, wPitch);
        addViewBox(ax + 0.008 + bobX, ay + 0.048 - bobY, az + 0.02, ax + 0.018 + bobX, ay + 0.058 - bobY, az + 0.04, 0.1, 0.95, 0.2, roll, wPitch);
        addViewBox(ax - 0.004 + bobX, ay + 0.048 - bobY, az - 0.24, ax + 0.004 + bobX, ay + 0.060 - bobY, az - 0.22, 0.1, 0.95, 0.2, roll, wPitch);
        addViewBox(ax - 0.020 + bobX, ay - 0.11 - bobY, az - 0.04, ax + 0.020 + bobX, ay - 0.01 - bobY, az + 0.03, 0.12, 0.12, 0.13, roll, wPitch);
        addViewBox(ax - 0.017 + bobX, ay - 0.13 + magDropY - bobY, az - 0.035, ax + 0.017 + bobX, ay - 0.03 + magDropY - bobY, az + 0.025, 0.22, 0.22, 0.25, roll, wPitch);
        if (muzzleFlash > 0) addViewBox(ax - 0.07 + bobX, ay - 0.03 - bobY, az - 0.40, ax + 0.07 + bobX, ay + 0.09 - bobY, az - 0.28, 1.0, 0.85, 0.2, roll, wPitch);
    } else if (weapon === 'shotgun') {
        addViewBox(ax - 0.028 + bobX, ay - 0.05 - bobY, az - 0.02, ax + 0.028 + bobX, ay + 0.02 - bobY, az + 0.26, 0.38, 0.20, 0.10, roll, wPitch);
        addViewBox(ax - 0.030 + bobX, ay - 0.03 - bobY, az - 0.24, ax + 0.030 + bobX, ay + 0.035 - bobY, az + 0.00, 0.15, 0.15, 0.17, roll, wPitch);
        addViewBox(ax - 0.018 + bobX, ay + 0.012 - bobY, az - 0.74, ax + 0.018 + bobX, ay + 0.042 - bobY, az - 0.22, 0.11, 0.11, 0.13, roll, wPitch);
        addViewBox(ax - 0.015 + bobX, ay - 0.018 - bobY, az - 0.68, ax + 0.015 + bobX, ay + 0.008 - bobY, az - 0.22, 0.18, 0.18, 0.20, roll, wPitch);
        addViewBox(ax - 0.028 + bobX, ay - 0.032 - bobY, az - 0.52, ax + 0.028 + bobX, ay + 0.012 - bobY, az - 0.32, 0.42, 0.22, 0.11, roll, wPitch);
        addViewBox(ax - 0.005 + bobX, ay + 0.042 - bobY, az - 0.72, ax + 0.005 + bobX, ay + 0.056 - bobY, az - 0.70, 0.95, 0.3, 0.1, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.12 + bobX, ay - 0.06 - bobY, az - 0.90, ax + 0.12 + bobX, ay + 0.12 - bobY, az - 0.74, 1.0, 0.85, 0.2, roll, wPitch);
} else if (weapon === 'rifle') {
addViewBox(ax - 0.026 + bobX, ay - 0.04 - bobY, az + 0.02, ax + 0.026 + bobX, ay + 0.025 - bobY, az + 0.24, 0.16, 0.16, 0.18, roll, wPitch);
addViewBox(ax - 0.028 + bobX, ay - 0.03 - bobY, az - 0.24, ax + 0.028 + bobX, ay + 0.038 - bobY, az + 0.02, 0.22, 0.23, 0.25, roll, wPitch);
addViewBox(ax - 0.024 + bobX, ay - 0.02 - bobY, az - 0.52, ax + 0.024 + bobX, ay + 0.032 - bobY, az - 0.24, 0.14, 0.14, 0.16, roll, wPitch);
addViewBox(ax - 0.012 + bobX, ay + 0.002 - bobY, az - 0.70, ax + 0.012 + bobX, ay + 0.024 - bobY, az - 0.52, 0.09, 0.09, 0.10, roll, wPitch);
addViewBox(ax - 0.016 + bobX, ay - 0.002 - bobY, az - 0.75, ax + 0.016 + bobX, ay + 0.028 - bobY, az - 0.70, 0.18, 0.18, 0.20, roll, wPitch);
addViewBox(ax - 0.022 + bobX, ay + 0.038 - bobY, az - 0.18, ax + 0.022 + bobX, ay + 0.048 - bobY, az - 0.06, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax - 0.022 + bobX, ay + 0.048 - bobY, az - 0.16, ax - 0.016 + bobX, ay + 0.075 - bobY, az - 0.08, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax + 0.016 + bobX, ay + 0.048 - bobY, az - 0.16, ax + 0.022 + bobX, ay + 0.075 - bobY, az - 0.08, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax - 0.003 + bobX, ay + 0.058 - bobY, az - 0.13, ax + 0.003 + bobX, ay + 0.064 - bobY, az - 0.12, 1.0, 0.12, 0.12, roll, wPitch);
addViewBox(ax - 0.018 + bobX, ay - 0.16 + magDropY - bobY, az - 0.21, ax + 0.018 + bobX, ay - 0.02 + magDropY - bobY, az - 0.13, 0.14, 0.14, 0.16, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.09 + bobX, ay - 0.05 - bobY, az - 0.89, ax + 0.09 + bobX, ay + 0.09 - bobY, az - 0.75, 1.0, 0.85, 0.2, roll, wPitch);
} else if (weapon === 'sniper') {
addViewBox(ax - 0.030 + bobX, ay - 0.05 - bobY, az + 0.02, ax + 0.030 + bobX, ay + 0.025 - bobY, az + 0.28, 0.22, 0.28, 0.20, roll, wPitch);
addViewBox(ax - 0.032 + bobX, ay - 0.035 - bobY, az - 0.46, ax + 0.032 + bobX, ay + 0.032 - bobY, az + 0.02, 0.22, 0.28, 0.20, roll, wPitch);
addViewBox(ax - 0.014 + bobX, ay + 0.005 - bobY, az - 0.88, ax + 0.014 + bobX, ay + 0.030 - bobY, az - 0.46, 0.10, 0.10, 0.11, roll, wPitch);
addViewBox(ax - 0.020 + bobX, ay + 0.000 - bobY, az - 0.95, ax + 0.020 + bobX, ay + 0.035 - bobY, az - 0.88, 0.16, 0.16, 0.18, roll, wPitch);
addViewBox(ax - 0.014 + bobX, ay + 0.032 - bobY, az - 0.22, ax + 0.014 + bobX, ay + 0.052 - bobY, az - 0.18, 0.08, 0.08, 0.09, roll, wPitch);
addViewBox(ax - 0.014 + bobX, ay + 0.032 - bobY, az - 0.08, ax + 0.014 + bobX, ay + 0.052 - bobY, az - 0.04, 0.08, 0.08, 0.09, roll, wPitch);
addViewBox(ax - 0.022 + bobX, ay + 0.048 - bobY, az - 0.34, ax + 0.022 + bobX, ay + 0.088 - bobY, az + 0.02, 0.11, 0.11, 0.12, roll, wPitch);
addViewBox(ax - 0.018 + bobX, ay + 0.052 - bobY, az - 0.345, ax + 0.018 + bobX, ay + 0.084 - bobY, az - 0.34, 0.2, 0.55, 0.85, roll, wPitch);
addViewBox(ax - 0.036 + bobX, ay - 0.052 - bobY, az - 0.45, ax - 0.022 + bobX, ay - 0.032 - bobY, az - 0.26, 0.12, 0.12, 0.13, roll, wPitch);
addViewBox(ax + 0.022 + bobX, ay - 0.052 - bobY, az - 0.45, ax + 0.036 + bobX, ay - 0.032 - bobY, az - 0.26, 0.12, 0.12, 0.13, roll, wPitch);
addViewBox(ax - 0.018 + bobX, ay - 0.13 + magDropY - bobY, az - 0.20, ax + 0.018 + bobX, ay - 0.03 + magDropY - bobY, az - 0.10, 0.14, 0.14, 0.16, roll, wPitch);
if (muzzleFlash > 0) addViewBox(ax - 0.11 + bobX, ay - 0.06 - bobY, az - 1.12, ax + 0.11 + bobX, ay + 0.10 - bobY, az - 0.95, 1.0, 0.85, 0.2, roll, wPitch);
}
}
