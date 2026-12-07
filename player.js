function pushRotatedBox(v, c, cx, cz, yaw, x1, y1, z1, x2, y2, z2, r, g, b) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const pts = [
        [x1, y1, z1], [x2, y1, z1], [x2, y2, z1], [x1, y2, z1],
        [x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]
    ].map(([x, y, z]) => [cx + x * cy - z * sy, y, cz + x * sy + z * cy]);

    const faces = [
        [0,1,2, 0,2,3, 0.90],
        [5,4,7, 5,7,6, 0.90],
        [4,0,3, 4,3,7, 0.80],
        [1,5,6, 1,6,2, 0.80],
        [3,2,6, 3,6,7, 1.00],
        [4,5,1, 4,1,0, 0.55]
    ];

    for (const [i1, i2, i3, i4, i5, i6, sh] of faces) {
        const tri = [pts[i1], pts[i2], pts[i3], pts[i4], pts[i5], pts[i6]];
        for (const p of tri) {
            v.push(p[0], p[1], p[2]);
            c.push(r * sh, g * sh, b * sh);
        }
    }
}

function buildDynamicMesh(px, pz, yaw, character, equipped, swing, doors = [], items = [], dt = 0.016) {
    const v = [], c = [];

    // 1. Spillerens krop (ben og sko set nedefra)
    const isMale = (character === 'mand');
    const shoeCol = equipped.boots ? [0.12, 0.12, 0.13] : (isMale ? [0.22, 0.16, 0.12] : [0.55, 0.18, 0.25]);
    const legCol  = isMale ? [0.16, 0.24, 0.38] : [0.14, 0.15, 0.20];
    const liftL = Math.max(0, -swing * 0.25);
    const liftR = Math.max(0, swing * 0.25);

    // Venstre ben & sko
    pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.0 + liftL, -0.22 + swing, -0.04, 0.14 + liftL, 0.10 + swing, ...shoeCol);
    pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.14 + liftL, -0.09 + swing, -0.05, 0.78, 0.09 + swing, ...legCol);

    // Højre ben & sko
    pushRotatedBox(v, c, px, pz, yaw, 0.04, 0.0 + liftR, -0.22 - swing, 0.19, 0.14 + liftR, 0.10 - swing, ...shoeCol);
    pushRotatedBox(v, c, px, pz, yaw, 0.05, 0.14 + liftR, -0.09 - swing, 0.18, 0.78, 0.09 - swing, ...legCol);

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

    // 3. Items der ligger rundt i huset
    for (const it of items) {
        if (it.collected) continue;
        const bob = Math.sin(performance.now() * 0.004) * 0.06;
        const rot = performance.now() * 0.002;
        if (it.id === 'vest') {
            pushRotatedBox(v, c, it.x, it.z, rot, -0.24, 0.72 + bob, -0.14, 0.24, 1.18 + bob, 0.14, 0.18, 0.22, 0.20);
        } else if (it.id === 'watch') {
            pushRotatedBox(v, c, it.x, it.z, rot, -0.10, 0.82 + bob, -0.10, 0.10, 0.90 + bob, 0.10, 0.92, 0.76, 0.22);
        } else if (it.id === 'boots') {
            pushRotatedBox(v, c, it.x, it.z, rot, -0.22, 0.70 + bob, -0.15, -0.04, 0.96 + bob, 0.18, 0.12, 0.12, 0.13);
            pushRotatedBox(v, c, it.x, it.z, rot,  0.04, 0.70 + bob, -0.15,  0.22, 0.96 + bob, 0.18, 0.12, 0.12, 0.13);
        }
    }

    return { vertices: v, colors: c };
}

function buildFirstPersonHands(v, c, px, py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon, isAiming, muzzleFlash) {
    const skin = (character === 'mand') ? [0.85, 0.66, 0.52] : [0.90, 0.72, 0.60];
    const sleeve = (character === 'mand') ? [0.22, 0.34, 0.52] : [0.68, 0.22, 0.34];

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    function addViewBox(lx1, ly1, lz1, lx2, ly2, lz2, r, g, b) {
        const pts = [
            [lx1, ly1, lz1], [lx2, ly1, lz1], [lx2, ly2, lz1], [lx1, ly2, lz1],
            [lx1, ly1, lz2], [lx2, ly1, lz2], [lx2, ly2, lz2], [lx1, ly2, lz2]
        ].map(([lx, ly, lz]) => {
            const y1 = ly * cp - lz * sp;
            const z1 = ly * sp + lz * cp;
            const wx = px + lx * cy - z1 * sy;
            const wy = py + y1;
            const wz = pz + lx * sy + z1 * cy;
            return [wx, wy, wz];
        });

        const faces = [
            [0,1,2, 0,2,3, 0.92], [5,4,7, 5,7,6, 0.92],
            [4,0,3, 4,3,7, 0.82], [1,5,6, 1,6,2, 0.82],
            [3,2,6, 3,6,7, 1.00], [4,5,1, 4,1,0, 0.60]
        ];
        for (const [i1, i2, i3, i4, i5, i6, sh] of faces) {
            for (const p of [pts[i1], pts[i2], pts[i3], pts[i4], pts[i5], pts[i6]]) {
                v.push(p[0], p[1], p[2]);
                c.push(r * sh, g * sh, b * sh);
            }
        }
    }

    const bobX = isMoving ? Math.cos(walkCycle) * (isAiming ? 0.004 : 0.015) : 0;
    const bobY = isMoving ? Math.abs(Math.sin(walkCycle)) * (isAiming ? 0.004 : 0.015) : 0;

    if (weapon === 'none') {
        addViewBox(-0.34 + bobX, -0.34 - bobY, -0.58, -0.22 + bobX, -0.22 - bobY, -0.15, ...sleeve);
        addViewBox(-0.33 + bobX, -0.33 - bobY, -0.70, -0.23 + bobX, -0.23 - bobY, -0.58, ...skin);
        if (equipped.watch) {
            addViewBox(-0.34 + bobX, -0.34 - bobY, -0.61, -0.22 + bobX, -0.22 - bobY, -0.56, 0.92, 0.76, 0.22);
        }
        addViewBox(0.22 + bobX, -0.34 - bobY, -0.58, 0.34 + bobX, -0.22 - bobY, -0.15, ...sleeve);
        addViewBox(0.23 + bobX, -0.33 - bobY, -0.70, 0.33 + bobX, -0.23 - bobY, -0.58, ...skin);
    } else {
        const ax = isAiming ? 0.0 : 0.22;
        const ay = isAiming ? -0.14 : -0.22;
        const az = isAiming ? -0.42 : -0.52;

        // Højre hånd + arm
        addViewBox(ax - 0.05 + bobX, ay - 0.12 - bobY, az + 0.05, ax + 0.06 + bobX, ay - 0.01 - bobY, az + 0.45, ...sleeve);
        addViewBox(ax - 0.04 + bobX, ay - 0.10 - bobY, az - 0.05, ax + 0.05 + bobX, ay - 0.01 - bobY, az + 0.05, ...skin);

        if (weapon === 'pistol') {
            addViewBox(ax - 0.025 + bobX, ay - 0.02 - bobY, az - 0.24, ax + 0.025 + bobX, ay + 0.04 - bobY, az + 0.04, 0.15, 0.15, 0.17);
            addViewBox(ax - 0.02 + bobX, ay - 0.10 - bobY, az - 0.04, ax + 0.02 + bobX, ay - 0.01 - bobY, az + 0.03, 0.25, 0.22, 0.20);
            if (muzzleFlash > 0) addViewBox(ax - 0.06 + bobX, ay - 0.05 - bobY, az - 0.36, ax + 0.06 + bobX, ay + 0.07 - bobY, az - 0.24, 1.0, 0.85, 0.2);
        } else if (weapon === 'shotgun') {
            addViewBox(ax - 0.03 + bobX, ay - 0.04 - bobY, az - 0.15, ax + 0.03 + bobX, ay + 0.03 - bobY, az + 0.22, 0.45, 0.25, 0.12);
            addViewBox(ax - 0.022 + bobX, ay + 0.00 - bobY, az - 0.68, ax + 0.022 + bobX, ay + 0.045 - bobY, az - 0.12, 0.14, 0.14, 0.16);
            addViewBox(ax - 0.032 + bobX, ay - 0.045 - bobY, az - 0.45, ax + 0.032 + bobX, ay + 0.00 - bobY, az - 0.26, 0.45, 0.25, 0.12);
            addViewBox(ax - 0.16 + bobX, ay - 0.10 - bobY, az - 0.36, ax - 0.04 + bobX, ay - 0.01 - bobY, az - 0.24, ...skin);
            if (muzzleFlash > 0) addViewBox(ax - 0.10 + bobX, ay - 0.06 - bobY, az - 0.82, ax + 0.10 + bobX, ay + 0.10 - bobY, az - 0.68, 1.0, 0.85, 0.2);
        } else if (weapon === 'rifle') {
            addViewBox(ax - 0.03 + bobX, ay - 0.04 - bobY, az - 0.12, ax + 0.03 + bobX, ay + 0.03 - bobY, az + 0.20, 0.20, 0.21, 0.23);
            addViewBox(ax - 0.025 + bobX, ay - 0.02 - bobY, az - 0.42, ax + 0.025 + bobX, ay + 0.04 - bobY, az - 0.10, 0.12, 0.12, 0.14);
            addViewBox(ax - 0.015 + bobX, ay + 0.00 - bobY, az - 0.64, ax + 0.015 + bobX, ay + 0.03 - bobY, az - 0.42, 0.10, 0.10, 0.11);
            addViewBox(ax - 0.02 + bobX, ay - 0.16 - bobY, az - 0.22, ax + 0.02 + bobX, ay - 0.03 - bobY, az - 0.14, 0.16, 0.16, 0.18);
            addViewBox(ax - 0.16 + bobX, ay - 0.08 - bobY, az - 0.34, ax - 0.03 + bobX, ay + 0.00 - bobY, az - 0.22, ...skin);
            if (muzzleFlash > 0) addViewBox(ax - 0.08 + bobX, ay - 0.05 - bobY, az - 0.78, ax + 0.08 + bobX, ay + 0.08 - bobY, az - 0.64, 1.0, 0.85, 0.2);
        }
    }
}
