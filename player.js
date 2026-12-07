// player.js - Tegner spillerens karakter (Mand/Kvinde) og husets svingende døre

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
        [4,5,6,7, 1.0],
        [0,1,2,3, 0.55],
        [3,2,6,7, 0.88],
        [1,0,4,5, 0.88],
        [2,1,5,6, 0.75],
        [0,3,7,4, 0.75]
    ];

    for (let [a, bIdx, cIdx, d, shade] of faces) {
        const quad = [corners[a], corners[bIdx], corners[cIdx], corners[a], corners[cIdx], corners[d]];
        for (let p of quad) {
            v.push(p[0], p[1], p[2]);
            c.push(r * shade, g * shade, b * shade);
        }
    }
}

function buildDynamicMesh(px, pz, yaw, character, swing, doors, dt) {
    const dv = [];
    const dc = [];
    const offZ = 0.18;

    // 1. Spillerens krop og ben (Mand eller Kvinde)
    if (character === 'mand') {
        pushRotatedBox(dv, dc, px, pz, yaw, -0.23, 0.85, -0.14+offZ, 0.23, 1.44, 0.14+offZ, 0.16, 0.34, 0.20);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.24, 0.80, -0.15+offZ, 0.24, 0.86, 0.15+offZ, 0.15, 0.10, 0.08);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.21, 0.12, -0.11+offZ+swing, -0.03, 0.80, 0.11+offZ+swing, 0.15, 0.23, 0.42);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.22, 0.0,  -0.23+offZ+swing, -0.02, 0.12, 0.12+offZ+swing, 0.18, 0.18, 0.18);
        pushRotatedBox(dv, dc, px, pz, yaw,  0.03, 0.12, -0.11+offZ-swing,  0.21, 0.80, 0.11+offZ-swing, 0.15, 0.23, 0.42);
        pushRotatedBox(dv, dc, px, pz, yaw,  0.02, 0.0,  -0.23+offZ-swing,  0.22, 0.12, 0.12+offZ-swing, 0.18, 0.18, 0.18);
    } else {
        pushRotatedBox(dv, dc, px, pz, yaw, -0.18, 0.88, -0.12+offZ, 0.18, 1.38, 0.12+offZ, 0.65, 0.15, 0.28);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.21, 0.56, -0.15+offZ+swing*0.3, 0.21, 0.88, 0.15+offZ+swing*0.3, 0.82, 0.22, 0.35);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.16, 0.10, -0.09+offZ+swing, -0.03, 0.56, 0.09+offZ+swing, 0.88, 0.72, 0.60);
        pushRotatedBox(dv, dc, px, pz, yaw, -0.17, 0.0,  -0.20+offZ+swing, -0.02, 0.10, 0.10+offZ+swing, 0.95, 0.95, 0.95);
        pushRotatedBox(dv, dc, px, pz, yaw,  0.03, 0.10, -0.09+offZ-swing,  0.16, 0.56, 0.09+offZ-swing, 0.88, 0.72, 0.60);
        pushRotatedBox(dv, dc, px, pz, yaw,  0.02, 0.0,  -0.20+offZ-swing,  0.17, 0.10, 0.10+offZ-swing, 0.95, 0.95, 0.95);
    }

    // 2. Husets svingende døre
    for (const d of doors) {
        const target = d.open ? (Math.PI / 2) : 0;
        d.angle += (target - d.angle) * Math.min(1, dt * 8);

        if (d.axis === 'z') {
            const hingeX = d.center - d.width / 2;
            pushRotatedBox(dv, dc, hingeX, d.pos, d.angle, 0, 0, -0.12, d.width, d.height, 0.12, 0.50, 0.32, 0.17);
            pushRotatedBox(dv, dc, hingeX, d.pos, d.angle, d.width - 0.5, 2.0, -0.22, d.width - 0.2, 2.15, 0.22, 0.85, 0.75, 0.30);
        } else {
            const hingeZ = d.center - d.width / 2;
            pushRotatedBox(dv, dc, d.pos, hingeZ, d.angle, -0.12, 0, 0, 0.12, d.height, d.width, 0.50, 0.32, 0.17);
            pushRotatedBox(dv, dc, d.pos, hingeZ, d.angle, -0.22, 2.0, d.width - 0.5, 0.22, 2.15, d.width - 0.2, 0.85, 0.75, 0.30);
        }
    }

    return { vertices: dv, colors: dc };
}
