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

    if (isMale) {
        const shirtCol = [0.22, 0.32, 0.46];
        const absCol   = [0.19, 0.28, 0.41];
        pushRotatedBox(v, c, px, pz, yaw, -0.21, 0.80 + jumpY, -0.13, 0.21, 0.87 + jumpY, 0.13, 0.11, 0.10, 0.09);
        pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.87 + jumpY, -0.135, 0.20, 1.18 + jumpY, 0.12, ...shirtCol);
        pushRotatedBox(v, c, px, pz, yaw, -0.14, 0.90 + jumpY, -0.15, -0.02, 1.14 + jumpY, -0.13, ...absCol);
        pushRotatedBox(v, c, px, pz, yaw,  0.02, 0.90 + jumpY, -0.15,  0.14, 1.14 + jumpY, -0.13, ...absCol);
        pushRotatedBox(v, c, px, pz, yaw, -0.24, 1.18 + jumpY, -0.15, 0.24, 1.46 + jumpY, 0.13, ...shirtCol);
    } else {
        const dressMain  = [0.76, 0.18, 0.34];
        const dressShade = [0.62, 0.13, 0.26];
        const beltCol    = [0.16, 0.12, 0.14];
        const flare = Math.abs(swing) * 0.12;

        pushRotatedBox(v, c, px, pz, yaw, -0.28 - flare, 0.44 + jumpY, -0.22 - flare, 0.28 + flare, 0.62 + jumpY, 0.20 + flare, ...dressMain);
        pushRotatedBox(v, c, px, pz, yaw, -0.24 - flare*0.5, 0.62 + jumpY, -0.18 - flare*0.5, 0.24 + flare*0.5, 0.78 + jumpY, 0.16 + flare*0.5, ...dressShade);
        pushRotatedBox(v, c, px, pz, yaw, -0.20, 0.78 + jumpY, -0.14, 0.20, 0.90 + jumpY, 0.13, ...dressMain);
        pushRotatedBox(v, c, px, pz, yaw, -0.16, 0.45 + jumpY, -0.24 - flare, -0.07, 0.80 + jumpY, -0.15, ...dressShade);
        pushRotatedBox(v, c, px, pz, yaw,  0.07, 0.45 + jumpY, -0.24 - flare,  0.16, 0.80 + jumpY, -0.15, ...dressShade);
        pushRotatedBox(v, c, px, pz, yaw, -0.19, 0.88 + jumpY, -0.145, 0.19, 0.94 + jumpY, 0.135, ...beltCol);
        pushRotatedBox(v, c, px, pz, yaw, -0.21, 0.94 + jumpY, -0.14, 0.21, 1.36 + jumpY, 0.12, ...dressMain);
    }

    if (equipped.vest) {
        pushRotatedBox(v, c, px, pz, yaw, -0.23, 0.92 + jumpY, -0.175, 0.23, 1.38 + jumpY, 0.16, 0.16, 0.20, 0.18);
        pushRotatedBox(v, c, px, pz, yaw, -0.18, 0.95 + jumpY, -0.195, -0.05, 1.12 + jumpY, -0.17, 0.11, 0.14, 0.12);
        pushRotatedBox(v, c, px, pz, yaw,  0.05, 0.95 + jumpY, -0.195,  0.18, 1.12 + jumpY, -0.17, 0.11, 0.14, 0.12);
    }

    for (const d of doors) {
        const targetAngle = d.open ? 1.48 : 0.0;
        d.angle += (targetAngle - d.angle) * Math.min(1, dt * 8);
        const hingeX = (d.axis === 'z') ? (d.center - d.width / 2) : d.pos;
        const hingeZ = (d.axis === 'z') ? d.pos : (d.center - d.width / 2);
        const doorYaw = (d.axis === 'z') ? -d.angle : (Math.PI / 2 - d.angle);

        if (d.kind === 'fridge') {
            pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, 0.0, 0.15, -0.10, d.width, d.height, 0.10, 0.92, 0.94, 0.97);
            pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, d.width - 0.30, 1.50, 0.10, d.width - 0.16, 2.55, 0.22, 0.66, 0.70, 0.75);
        } else {
            pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, 0.0, 0.0, -0.08, d.width, d.height, 0.08, 0.46, 0.29, 0.16);
            pushRotatedBox(v, c, hingeX, hingeZ, doorYaw, d.width - 0.22, 0.98, -0.14, d.width - 0.08, 1.04, 0.14, 0.85, 0.72, 0.25);
        }
    }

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
