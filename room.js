function buildRoom() {
    const v = [], c = [], colliders = [], doors = [];
    const items = [
        { id: 'vest', name: 'Skudsikker vest', x: 10, z: 30, collected: false },
        { id: 'watch', name: 'Guldur', x: -12, z: 4, collected: false },
        { id: 'boots', name: 'Taktiske støvler', x: 12, z: 46, collected: false }
    ];

    function addBox(x1, y1, z1, x2, y2, z2, r, g, b) {
        const pts = [
            [x1,y1,z1],[x2,y1,z1],[x2,y2,z1],[x1,y2,z1],
            [x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]
        ];
        const faces = [
            [0,1,2,0,2,3,0.92],[5,4,7,5,7,6,0.92],
            [4,0,3,4,3,7,0.84],[1,5,6,1,6,2,0.84],
            [3,2,6,3,6,7,1.00],[4,5,1,4,1,0,0.72]
        ];
        for (const [i1,i2,i3,i4,i5,i6,sh] of faces) {
            for (const p of [pts[i1],pts[i2],pts[i3],pts[i4],pts[i5],pts[i6]]) {
                v.push(p[0], p[1], p[2]);
                c.push(r*sh, g*sh, b*sh);
            }
        }
    }

    function addSolid(x1, y1, z1, x2, y2, z2, r, g, b) {
        addBox(x1, y1, z1, x2, y2, z2, r, g, b);
        colliders.push({ minX: Math.min(x1,x2), maxX: Math.max(x1,x2), minY: Math.min(y1,y2), maxY: Math.max(y1,y2), minZ: Math.min(z1,z2), maxZ: Math.max(z1,z2) });
    }

    // Græs udenfor + gulve inde (toilet får hvide/lyseblå fliser)
    addBox(-140, -0.25, -90, 140, -0.02, 170, 0.22, 0.56, 0.20);
    addBox(-22, -0.02, -20, 24, 0.0, 20, 0.54, 0.37, 0.22);
    addBox(-4, -0.02, 20, 24, 0.0, 68, 0.52, 0.36, 0.22);
    addBox(-22, -0.02, 20, -4, 0.0, 38, 0.72, 0.70, 0.66);
    addBox(-22, -0.02, 54, -4, 0.0, 68, 0.52, 0.36, 0.22);
    for (let tx = -22; tx < -4; tx += 2) {
        for (let tz = 38; tz < 54; tz += 2) {
            const alt = ((tx + tz) / 2) % 2 === 0;
            addBox(tx, -0.01, tz, tx + 2, 0.0, tz + 2, alt ? 0.90 : 0.72, alt ? 0.94 : 0.84, alt ? 0.96 : 0.92);
        }
    }

    // Rent hvidt loft + tag med klar afstand (ingen z-fighting/flimmer)
    addBox(-22, 6.0, -20, 24, 6.25, 68, 0.96, 0.96, 0.96);
    addBox(-23, 6.65, -21, 25, 7.25, 69, 0.42, 0.24, 0.16);

    // Ydervægge
    addSolid(-22.5, 0, -20.5, 24.5, 6.0, -20, 0.86, 0.84, 0.80);
    addSolid(-22.5, 0, -20, -22, 6.0, 68, 0.84, 0.82, 0.78);
    addSolid(24, 0, -20, 24.5, 6.0, 68, 0.84, 0.82, 0.78);

    // Frontvæg med hoveddør (x = -2.2 til 2.2)
    addSolid(-22.5, 0, 68, -2.2, 6.0, 68.5, 0.84, 0.82, 0.78);
    addSolid(2.2, 0, 68, 24.5, 6.0, 68.5, 0.84, 0.82, 0.78);
    addSolid(-2.2, 3.3, 68, 2.2, 6.0, 68.5, 0.84, 0.82, 0.78);
    doors.push({ axis: 'z', pos: 68.2, center: 0, width: 4.4, height: 3.3, open: false, angle: 0, name: 'Hoveddør' });

    // Væg mellem soveværelse og gang (z = 20)
    addSolid(-22, 0, 19.7, -2.0, 6.0, 20.3, 0.88, 0.86, 0.82);
    addSolid(2.0, 0, 19.7, 24, 6.0, 20.3, 0.88, 0.86, 0.82);
    addSolid(-2.0, 3.2, 19.7, 2.0, 6.0, 20.3, 0.88, 0.86, 0.82);
    doors.push({ axis: 'z', pos: 20.0, center: 0, width: 4.0, height: 3.2, open: false, angle: 0, name: 'Soveværelsesdør' });

    // Gangvægge (x = -4 og x = 4) med døråbninger
    addSolid(-4.3, 0, 20, -3.7, 6.0, 27, 0.86, 0.85, 0.82);
    addSolid(-4.3, 3.1, 27, -3.7, 6.0, 30.6, 0.86, 0.85, 0.82);
    addSolid(-4.3, 0, 30.6, -3.7, 6.0, 44, 0.86, 0.85, 0.82);
    addSolid(-4.3, 3.1, 44, -3.7, 6.0, 47.6, 0.86, 0.85, 0.82);
    addSolid(-4.3, 0, 47.6, -3.7, 6.0, 56, 0.86, 0.85, 0.82);
    doors.push({ axis: 'x', pos: -4.0, center: 28.8, width: 3.6, height: 3.1, open: false, angle: 0, name: 'Køkkendør' });
    doors.push({ axis: 'x', pos: -4.0, center: 45.8, width: 3.6, height: 3.1, open: false, angle: 0, name: 'Toiletdør' });

    addSolid(3.7, 0, 20, 4.3, 6.0, 27, 0.86, 0.85, 0.82);
    addSolid(3.7, 3.1, 27, 4.3, 6.0, 30.6, 0.86, 0.85, 0.82);
    addSolid(3.7, 0, 30.6, 4.3, 6.0, 44, 0.86, 0.85, 0.82);
    addSolid(3.7, 3.1, 44, 4.3, 6.0, 47.6, 0.86, 0.85, 0.82);
    addSolid(3.7, 0, 47.6, 4.3, 6.0, 56, 0.86, 0.85, 0.82);
    doors.push({ axis: 'x', pos: 4.0, center: 28.8, width: 3.6, height: 3.1, open: false, angle: 0, name: 'Stuedør' });
    doors.push({ axis: 'x', pos: 4.0, center: 45.8, width: 3.6, height: 3.1, open: false, angle: 0, name: 'Værelsesdør' });

    // Skillevægge mellem rum
    addSolid(-22, 0, 37.7, -4, 6.0, 38.3, 0.85, 0.84, 0.80);
    addSolid(-22, 0, 53.7, -4, 6.0, 54.3, 0.85, 0.84, 0.80);
    addSolid(4, 0, 37.7, 24, 6.0, 38.3, 0.85, 0.84, 0.80);
    addSolid(4, 0, 53.7, 24, 6.0, 54.3, 0.85, 0.84, 0.80);

    // Soveværelse: Seng, klædeskab & våbenskab
    addSolid(-6, 0, -17, 4, 0.9, -9, 0.36, 0.22, 0.14);
    addBox(-5.8, 0.9, -16.8, 3.8, 1.35, -9.2, 0.88, 0.88, 0.92);
    addBox(-5.2, 1.35, -16.5, -1.2, 1.65, -14.2, 0.96, 0.96, 0.98);
    addBox(0.2, 1.35, -16.5, 3.2, 1.65, -14.2, 0.96, 0.96, 0.98);
    addSolid(19.5, 0, -10, 23.8, 4.4, -0.5, 0.42, 0.26, 0.14); // Klædeskab
    addSolid(19.5, 0, 1.0, 23.8, 4.2, 8.0, 0.20, 0.24, 0.28);   // Våbenskab

    // Køkken: Bordplade + Køleskab (x = -21.5..-18.2, z = 22..25.4) med dør + indhold
    addSolid(-21.8, 0, 26.5, -17.5, 1.5, 36.5, 0.78, 0.76, 0.72);
    addBox(-17.5, 1.5, 26.5, -21.8, 1.62, 36.5, 0.28, 0.28, 0.30);
    addSolid(-21.6, 0, 22.0, -18.4, 3.8, 25.4, 0.84, 0.88, 0.90); // Køleskabskrop
    addBox(-18.38, 0.15, 22.2, -18.30, 3.65, 25.2, 0.18, 0.22, 0.26); // Mørk inderside
    addBox(-20.8, 1.2, 22.25, -18.35, 1.28, 25.15, 0.92, 0.95, 0.98); // Hylde 1
    addBox(-20.8, 2.4, 22.25, -18.35, 2.48, 25.15, 0.92, 0.95, 0.98); // Hylde 2
    addBox(-19.2, 1.28, 22.8, -18.6, 2.05, 23.4, 0.96, 0.96, 0.98);   // Mælkekarton
    addBox(-19.2, 1.28, 23.9, -18.6, 1.85, 24.5, 0.86, 0.16, 0.16);   // Sodavand
    addBox(-19.2, 2.48, 23.2, -18.5, 2.95, 24.1, 0.25, 0.72, 0.25);   // Grønt
    doors.push({ axis: 'x', pos: -18.25, center: 23.7, width: 3.4, height: 3.8, open: false, angle: 0, name: 'Køleskab' });

    // Tydeligt toilet i toiletrummet (fliser på væg, kumme, bræt, cisterne, skylleknap, håndvask & spejl)
    addBox(-21.95, 0, 38.3, -21.85, 2.6, 53.7, 0.78, 0.89, 0.94);
    addBox(-21.9, 0, 38.35, -4.3, 2.6, 38.45, 0.78, 0.89, 0.94);
    addSolid(-21.6, 0.0, 44.3, -20.2, 1.95, 47.1, 0.96, 0.97, 0.99); // Cisterne
    addBox(-21.1, 1.95, 45.3, -20.6, 2.05, 46.1, 0.76, 0.80, 0.85);  // Skylleknap
    addSolid(-20.4, 0.0, 44.6, -18.1, 0.82, 46.8, 0.95, 0.96, 0.98); // Kumme
    addBox(-20.1, 0.82, 44.8, -18.4, 0.94, 46.6, 0.14, 0.42, 0.72);  // Blåt bræt
    addBox(-19.8, 0.84, 45.0, -18.6, 0.90, 46.4, 0.22, 0.62, 0.86);  // Vand i kummen
    addSolid(-21.7, 0.0, 49.0, -19.5, 1.55, 52.2, 0.92, 0.94, 0.96); // Håndvask
    addBox(-21.4, 1.55, 50.4, -20.7, 1.95, 50.8, 0.78, 0.82, 0.86);  // Vandhane
    addBox(-21.85, 2.2, 49.2, -21.75, 4.1, 52.0, 0.62, 0.82, 0.94);  // Spejl
    addBox(-6.0, 3.6, 45.7, -4.35, 4.2, 45.9, 0.14, 0.48, 0.82);     // WC-skilt ved døren

    // Stue: Sofa & bord
    addSolid(14, 0, 24, 21, 1.8, 34, 0.24, 0.30, 0.42);
    addSolid(8.5, 0, 26, 12.2, 1.0, 32, 0.44, 0.28, 0.16);

    return { vertices: v, colors: c, colliders, doors, items };
}

function buildSkyscraperRoom() {
    const v = [], c = [], colliders = [], doors = [], items = [];

    function addBox(x1, y1, z1, x2, y2, z2, r, g, b) {
        const pts = [
            [x1,y1,z1],[x2,y1,z1],[x2,y2,z1],[x1,y2,z1],
            [x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]
        ];
        const faces = [
            [0,1,2,0,2,3,0.90],[5,4,7,5,7,6,0.90],
            [4,0,3,4,3,7,0.80],[1,5,6,1,6,2,0.80],
            [3,2,6,3,6,7,1.00],[4,5,1,4,1,0,0.55]
        ];
        for (const [i1,i2,i3,i4,i5,i6,sh] of faces) {
            for (const p of [pts[i1],pts[i2],pts[i3],pts[i4],pts[i5],pts[i6]]) {
                v.push(p[0], p[1], p[2]);
                c.push(r*sh, g*sh, b*sh);
            }
        }
    }

    function addSolid(x1, y1, z1, x2, y2, z2, r, g, b) {
        addBox(x1, y1, z1, x2, y2, z2, r, g, b);
        colliders.push({ minX: Math.min(x1,x2), maxX: Math.max(x1,x2), minY: Math.min(y1,y2), maxY: Math.max(y1,y2), minZ: Math.min(z1,z2), maxZ: Math.max(z1,z2) });
    }

    addBox(-22, -0.2, -22, 22, 0.0, 22, 0.22, 0.25, 0.30);
    addBox(-22, 5.2, -22, 22, 5.5, 22, 0.94, 0.94, 0.95);
    for (let x = -14; x <= 14; x += 14) {
        for (let z = -14; z <= 14; z += 14) {
            addBox(x - 2.5, 5.15, z - 1.2, x + 2.5, 5.19, z + 1.2, 1.0, 0.98, 0.90);
        }
    }

    addSolid(-22, 0, -22.5, -2.2, 5.2, -22, 0.78, 0.80, 0.83);
    addSolid( 2.2, 0, -22.5,  22,  5.2, -22, 0.78, 0.80, 0.83);
    addSolid(-2.2, 3.2, -22.5, 2.2, 5.2, -22, 0.78, 0.80, 0.83);
    doors.push({ axis: 'z', pos: -22.1, center: 0, width: 4.4, height: 3.2, open: false, angle: 0, name: 'Elevatordør' });

    addSolid(-22.5, 0, -22, -22, 5.2, 22, 0.75, 0.78, 0.81);
    addSolid(-22.0, 1.2, -1.0, -21.5, 2.6, 1.0, 0.96, 0.97, 0.98);
    addBox(-21.49, 1.78, -0.45, -21.46, 2.02, 0.45, 0.90, 0.12, 0.12);
    addBox(-21.49, 1.45, -0.12, -21.46, 2.35, 0.12, 0.90, 0.12, 0.12);

    addSolid(22, 0, -22, 22.5, 1.0, 22, 0.30, 0.33, 0.38);
    addSolid(22, 3.6, -22, 22.5, 5.2, 22, 0.30, 0.33, 0.38);
    for (let z = -22; z <= 22; z += 11) addSolid(22, 1.0, z - 0.5, 22.5, 3.6, z + 0.5, 0.25, 0.28, 0.32);

    addSolid(-22, 0, 22, 22.5, 1.0, 22.5, 0.30, 0.33, 0.38);
    addSolid(-22, 3.6, 22, 22.5, 5.2, 22.5, 0.30, 0.33, 0.38);
    for (let x = -22; x <= 22; x += 11) addSolid(x - 0.5, 1.0, 22, x + 0.5, 3.6, 22.5, 0.25, 0.28, 0.32);

    const towers = [
        [45, -25, 16, 45, 18], [52, 10, 18, 60, 20], [42, 42, 15, 35, 16],
        [-15, 48, 18, 55, 16], [12, 54, 20, 65, 18], [-38, 38, 16, 40, 16]
    ];
    for (const [tx, tz, tw, th, td] of towers) {
        addBox(tx, -40, tz, tx + tw, th, tz + td, 0.28, 0.34, 0.44);
        addBox(tx + 1, th, tz + 1, tx + tw - 1, th + 3, tz + td - 1, 0.40, 0.46, 0.56);
    }

    const desks = [[-11, -10], [11, -10], [-11, 8], [11, 8]];
    for (const [dx, dz] of desks) {
        addSolid(dx - 2.4, 0.0, dz - 1.1, dx + 2.4, 0.85, dz + 1.1, 0.52, 0.34, 0.20);
addBox(dx - 0.6, 0.85, dz - 0.2, dx + 0.6, 1.45, dz - 0.1, 0.10, 0.10, 0.12);
addBox(dx - 0.5, 0.90, dz - 0.09, dx + 0.5, 1.40, dz - 0.08, 0.20, 0.55, 0.85);
}
addSolid(-3.5, 0.0, -2.0, 3.5, 0.85, 4.0, 0.35, 0.24, 0.16);
return { vertices: v, colors: c, colliders, doors, items };
}
