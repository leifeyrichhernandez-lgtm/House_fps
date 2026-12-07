// player.js - Højdetaljeret 3D-krop (Mand/Kvinde) med udstyr (vest, støvler) og døre

function pushRotatedBox(v, c, ox, oz, rotY, lx1, y1, lz1, lx2, y2, lz2, r, g, b) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const corners = [
        [lx1, y1, lz1], [lx2, y1, lz1], [lx2, y1, lz2], [lx1, y1, lz2],
        [lx1, y2, lz1], [lx2, y2, lz1], [lx2, y2, lz2], [lx1, y2, lz2]
    ].map(([x, y, z]) => [ox + x * cosY - z * sinY, y, oz + x * sinY + z * cosY]);

    const faces = [[4,5,6,7,1.0],[0,1,2,3,0.55],[3,2,6,7,0.88],[1,0,4,5,0.88],[2,1,5,6,0.75],[0,3,7,4,0.75]];
    for (let [a, bIdx, cIdx, d, shade] of faces) {
        const quad = [corners[a], corners[bIdx], corners[cIdx], corners[a], corners[cIdx], corners[d]];
        for (let p of quad) {
            v.push(p[0], p[1], p[2]);
            c.push(r * shade, g * shade, b * shade);
        }
    }
}

function buildDynamicMesh(px, pz, yaw, character, equipped, swing, doors, items, dt) {
    const dv = [];
    const dc = [];
    const oz = 0.22;
    const liftL = Math.max(0, -swing * 0.25);
    const liftR = Math.max(0, swing * 0.25);

    if (character === 'mand') {
        pushRotatedBox(dv, dc, px, pz, yaw, -0.18, 0.86, -0.13+oz, 0.18, 1.46, 0.13+oz, 0.22, 0.24, 0.26);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.24, 0.85, -0.145+oz, -0.05, 1.45, 0.145+oz, 0.15, 0.34, 0.20);
        pushRotatedBox(dv, dc, px, pz, yaw,  0.05, 0.85, -0.145+oz,  0.24, 1.45, 0.145+oz, 0.15, 0.34, 0.20);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.24, 0.85,  0.04+oz,   0.24, 1.45, 0.15+oz,  0.14, 0.31, 0.18);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.245, 0.79, -0.15+oz, 0.245, 0.85, 0.15+oz, 0.16, 0.10, 0.06);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.04, 0.785, -0.16+oz, 0.04, 0.855, -0.145+oz, 0.82, 0.84, 0.88);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.22, 0.68, -0.135+oz, 0.22, 0.79, 0.135+oz, 0.14, 0.22, 0.40);

        const bootCol = equipped.boots ? [0.12, 0.13, 0.15] : [0.22, 0.16, 0.12];
        // Venstre ben
        pushRotatedBox(dv, dc, px, pz, yaw, -0.21, 0.42+liftL*0.5, -0.11+oz+swing*0.6, -0.03, 0.70, 0.11+oz+swing*0.6, 0.15, 0.24, 0.43);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.20, 0.14+liftL, -0.10+oz+swing, -0.04, 0.43+liftL*0.5, 0.10+oz+swing, 0.13, 0.21, 0.38);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.215, 0.04+liftL, -0.24+oz+swing, -0.025, 0.16+liftL, 0.12+oz+swing, ...bootCol);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.22, 0.0+liftL, -0.25+oz+swing, -0.02, 0.04+liftL, 0.13+oz+swing, 0.08, 0.08, 0.08);
        // Højre ben
        pushRotatedBox(dv, dc, px, pz, yaw, 0.03, 0.42+liftR*0.5, -0.11+oz-swing*0.6, 0.21, 0.70, 0.11+oz-swing*0.6, 0.15, 0.24, 0.43);
        pushRotatedBox(dv, dc, px, pz, yaw, 0.04, 0.14+liftR, -0.10+oz-swing, 0.20, 0.43+liftR*0.5, 0.10+oz-swing, 0.13, 0.21, 0.38);
        pushRotatedBox(dv, dc, px, pz, yaw, 0.025, 0.04+liftR, -0.24+oz-swing, 0.215, 0.16+liftR, 0.12+oz-swing, ...bootCol);
        pushRotatedBox(dv, dc, px, pz, yaw, 0.02, 0.0+liftR, -0.25+oz-swing, 0.22, 0.04+liftR, 0.13+oz-swing, 0.08, 0.08, 0.08);
    } else {
        pushRotatedBox(dv, dc, px, pz, yaw, -0.18, 0.88, -0.12+oz, 0.18, 1.38, 0.12+oz, 0.68, 0.16, 0.30);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.185, 0.84, -0.125+oz, 0.185, 0.88, 0.125+oz, 0.18, 0.15, 0.16);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.20, 0.68, -0.14+oz+swing*0.2, 0.20, 0.84, 0.14+oz+swing*0.2, 0.82, 0.22, 0.36);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.23, 0.54, -0.16+oz+swing*0.35, 0.23, 0.69, 0.16+oz+swing*0.35, 0.76, 0.19, 0.32);

        const shoeCol = equipped.boots ? [0.12, 0.13, 0.15] : [0.96, 0.96, 0.98];
        pushRotatedBox(dv, dc, px, pz, yaw, -0.16, 0.11+liftL, -0.09+oz+swing, -0.03, 0.56, 0.09+oz+swing, 0.90, 0.74, 0.62);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.17, 0.03+liftL, -0.21+oz+swing, -0.02, 0.12+liftL, 0.10+oz+swing, ...shoeCol);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.175, 0.0+liftL, -0.22+oz+swing, -0.015, 0.03+liftL, 0.11+oz+swing, 0.82, 0.22, 0.36);

        pushRotatedBox(dv, dc, px, pz, yaw, 0.03, 0.11+liftR, -0.09+oz-swing, 0.16, 0.56, 0.09+oz-swing, 0.90, 0.74, 0.62);
        pushRotatedBox(dv, dc, px, pz, yaw, 0.02, 0.03+liftR, -0.21+oz-swing, 0.17, 0.12+liftR, 0.10+oz-swing, ...shoeCol);
        pushRotatedBox(dv, dc, px, pz, yaw, 0.015, 0.0+liftR, -0.22+oz-swing, 0.175, 0.03+liftR, 0.11+oz-swing, 0.82, 0.22, 0.36);
    }

    // Skudsikker vest på kroppen (hvis taget på i klædeskabet!)
    if (equipped.vest) {
        pushRotatedBox(dv, dc, px, pz, yaw, -0.255, 0.90, -0.165+oz, 0.255, 1.38, 0.165+oz, 0.20, 0.25, 0.20);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.20, 0.96, -0.18+oz, 0.20, 1.30, -0.165+oz, 0.14, 0.18, 0.14); // Pansringsplade
    }

    // Husets svingende døre
    for (const d of doors) {
        const target = d.open ? (Math.PI / 2) : 0;
        d.angle += (target - d.angle) * Math.min(1, dt * 8);
        if (d.axis === 'z') {
            const hx = d.center - d.width / 2;
            pushRotatedBox(dv, dc, hx, d.pos, d.angle, 0, 0, -0.12, d.width, d.height, 0.12, 0.50, 0.32, 0.17);
            pushRotatedBox(dv, dc, hx, d.pos, d.angle, d.width - 0.5, 2.0, -0.22, d.width - 0.2, 2.15, 0.22, 0.85, 0.75, 0.30);
        } else {
            const hz = d.center - d.width / 2;
            pushRotatedBox(dv, dc, d.pos, hz, d.angle, -0.12, 0, 0, 0.12, d.height, d.width, 0.50, 0.32, 0.17);
            pushRotatedBox(dv, dc, d.pos, hz, d.angle, -0.22, 2.0, d.width - 0.5, 0.22, 2.15, d.width - 0.2, 0.85, 0.75, 0.30);
        }
    }

    // Roterende genstande rundt i huset (som ikke er samlet op endnu)
    const spin = performance.now() * 0.002;
    for (const it of items) {
        if (!it.collected) {
            pushRotatedBox(dv, dc, it.x, it.z, spin, -0.35, it.y, -0.35, 0.35, it.y + 0.35, 0.35, ...it.col);
        }
    }

    return { vertices: dv, colors: dc };
}
