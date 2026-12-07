// hands.js - Førstepersons-hænder, våben, sigte-zoom (ADS) og mundingsglimt

function buildFirstPersonHands(v, c, px, py, pz, yaw, pitch, character, walkCycle, isMoving, equipped, weapon, isAiming, muzzleFlash) {
    const aimLerp = isAiming ? 1.0 : 0.0;
    const bobScale = isAiming ? 0.2 : 1.0;
    const bobX = isMoving ? Math.cos(walkCycle) * 0.015 * bobScale : 0;
    const bobY = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.018 * bobScale : 0;
    const punch = (isMoving && weapon === 'none') ? Math.sin(walkCycle) * 0.035 : 0;

    const skin = (character === 'mand') ? [0.85, 0.67, 0.53] : [0.92, 0.76, 0.64];
    const sleeve = (character === 'mand') ? [0.16, 0.34, 0.20] : [0.65, 0.15, 0.28];
    const watchCol = equipped.watch ? [0.95, 0.80, 0.20] : [0.15, 0.15, 0.18];

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const rx = cy, ry = 0, rz = sy;
    const ux = sy * sp, uy = cp, uz = -cy * sp;
    const fx = sy * cp, fy = -sp, fz = -cy * cp;

    // Når man sigter (højreklik), rykkes våbnet ind i midten under sigtekornet
    const aimShiftX = (weapon !== 'none') ? (-0.28 * aimLerp) : 0;
    const aimShiftY = (weapon !== 'none') ? (0.065 * aimLerp) : 0;

    function addViewBox(x1, y1, z1, x2, y2, z2, col, applyAim = true) {
        const ax = applyAim ? aimShiftX : 0;
        const ay = applyAim ? aimShiftY : 0;
        const pts = [
            [x1,y1,z1], [x2,y1,z1], [x2,y1,z2], [x1,y1,z2],
            [x1,y2,z1], [x2,y2,z1], [x2,y2,z2], [x1,y2,z2]
        ].map(([lx, ly, lz]) => {
            const x = lx + bobX + ax, y = ly - bobY + ay, z = -lz;
            return [px + rx * x + ux * y + fx * z, py + ry * x + uy * y + fy * z, pz + rz * x + uz * y + fz * z];
        });

        const faces = [[4,5,6,7,1.0],[0,1,2,3,0.6],[3,2,6,7,0.9],[1,0,4,5,0.85],[2,1,5,6,0.78],[0,3,7,4,0.78]];
        for (let [a, b, cIdx, d, shade] of faces) {
            const quad = [pts[a], pts[b], pts[cIdx], pts[a], pts[cIdx], pts[d]];
            for (let p of quad) {
                v.push(p[0], p[1], p[2]);
                c.push(col[0] * shade, col[1] * shade, col[2] * shade);
            }
        }
    }

    // Højre arm & hånd
    const rzOff = -punch;
    addViewBox(0.23, -0.34, -0.14 + rzOff, 0.34, -0.22, -0.36 + rzOff, sleeve);
    addViewBox(0.24, -0.32, -0.36 + rzOff, 0.33, -0.23, -0.50 + rzOff, skin);
    addViewBox(0.235, -0.32, -0.50 + rzOff, 0.325, -0.24, -0.60 + rzOff, skin);
    for (let i = 0; i < 4; i++) {
        const fx1 = 0.238 + i * 0.021;
        addViewBox(fx1, -0.315, -0.60 + rzOff, fx1 + 0.017, -0.255, -0.65 + rzOff, skin);
    }

    // Venstre arm & hånd
    const twoHanded = (weapon === 'shotgun' || weapon === 'rifle');
    const lzOff = twoHanded ? -0.15 : punch;
    const lxShift = twoHanded ? 0.16 : 0;
    addViewBox(-0.34 + lxShift, -0.34, -0.14 + lzOff, -0.23 + lxShift, -0.22, -0.36 + lzOff, sleeve, twoHanded);
    addViewBox(-0.33 + lxShift, -0.32, -0.36 + lzOff, -0.24 + lxShift, -0.23, -0.50 + lzOff, skin, twoHanded);
    if (equipped.watch) {
        addViewBox(-0.342 + lxShift, -0.328, -0.40 + lzOff, -0.228 + lxShift, -0.222, -0.44 + lzOff, watchCol, twoHanded);
    }
    addViewBox(-0.325 + lxShift, -0.32, -0.50 + lzOff, -0.235 + lxShift, -0.24, -0.60 + lzOff, skin, twoHanded);
    for (let i = 0; i < 4; i++) {
        const fx1 = -0.322 + lxShift + i * 0.021;
        addViewBox(fx1, -0.315, -0.60 + lzOff, fx1 + 0.017, -0.255, -0.65 + lzOff, skin, twoHanded);
    }

    // Våben & Mundingsglimt
    const metal = [0.16, 0.17, 0.20], wood = [0.42, 0.24, 0.11], steel = [0.45, 0.48, 0.52];
    const flashCol = [1.0, 0.85, 0.20];
    let barrelEndZ = -0.76;

    if (weapon === 'pistol') {
        addViewBox(0.255, -0.28, -0.52, 0.305, -0.21, -0.58, metal);
        addViewBox(0.25, -0.22, -0.50, 0.31, -0.16, -0.76, steel);
        addViewBox(0.275, -0.16, -0.74, 0.285, -0.145, -0.76, [0.9, 0.2, 0.2]);
        barrelEndZ = -0.78;
    } else if (weapon === 'shotgun') {
        addViewBox(0.24, -0.28, -0.30, 0.31, -0.19, -0.56, wood);
        addViewBox(0.245, -0.22, -0.56, 0.305, -0.16, -1.05, metal);
        addViewBox(0.235, -0.25, -0.68, 0.315, -0.20, -0.84, wood);
        barrelEndZ = -1.07;
    } else if (weapon === 'rifle') {
        addViewBox(0.24, -0.28, -0.28, 0.31, -0.19, -0.52, metal);
        addViewBox(0.245, -0.23, -0.52, 0.305, -0.15, -0.98, metal);
        addViewBox(0.255, -0.36, -0.58, 0.295, -0.23, -0.65, steel);
        addViewBox(0.265, -0.15, -0.56, 0.285, -0.11, -0.68, steel);
        barrelEndZ = -1.00;
    }

    // Lysglimt ud af løbet når man skyder!
    if (weapon !== 'none' && muzzleFlash > 0) {
        addViewBox(0.22, -0.24, barrelEndZ, 0.34, -0.13, barrelEndZ - 0.18, flashCol);
        addViewBox(0.19, -0.21, barrelEndZ - 0.03, 0.37, -0.16, barrelEndZ - 0.14, [1.0, 0.55, 0.1]);
    }
}
