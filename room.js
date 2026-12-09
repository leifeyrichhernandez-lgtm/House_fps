function buildRoom() {
    const v = [], c = [], colliders = [], doors = [];
    const items = [
        { id: 'vest',  name: 'Skudsikker vest', x: 11, z: 29, collected: false },
        { id: 'watch', name: 'Guldur',          x: -12, z: 26, collected: false },
        { id: 'boots', name: 'Taktiske støvler', x: 11, z: 46, collected: false }
    ];

    function addBox(x1, y1, z1, x2, y2, z2, r, g, b) {
        const pts = [
            [x1,y1,z1],[x2,y1,z1],[x2,y2,z1],[x1,y2,z1],
            [x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]
        ];
        const faces = [
            [0,1,2,0,2,3,0.92],[5,4,7,5,7,6,0.92],
            [4,0,3,4,3,7,0.84],[1,5,6,1,6,2,0.84],
            [3,2,6,3,6,7,1.00],[4,5,1,4,1,0,0.88]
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
        colliders.push({
            minX: Math.min(x1,x2), maxX: Math.max(x1,x2),
            minY: Math.min(y1,y2), maxY: Math.max(y1,y2),
            minZ: Math.min(z1,z2), maxZ: Math.max(z1,z2)
        });
    }

    // Grøn have udenfor + trægulv i huset
    addBox(-140, -0.25, -140, 140, -0.02, 140, 0.24, 0.56, 0.20);
    addBox(-22, -0.02, -20, 24, 0.0, 68, 0.54, 0.37, 0.22);

    // Tydeligt flisegulv på toilettet (x = -22..-4, z = 38..54)
    for (let tx = -22; tx < -4; tx += 3) {
        for (let tz = 38; tz < 54; tz += 3) {
            const alt = ((tx + tz) % 6 === 0);
            addBox(tx, 0.0, tz, Math.min(-4, tx + 3), 0.02, Math.min(54, tz + 3),
                alt ? 0.88 : 0.72, alt ? 0.92 : 0.83, alt ? 0.95 : 0.90);
        }
    }

    // Rent hvidt loft (kun én flade uden overlappende brun kasse -> nul flimmer)
    addBox(-22, 6.20, -20, 24, 6.60, 68, 0.98, 0.98, 0.99);

    // Ydervægge
    addSolid(-22.5, 0, -20.5, 24.5, 6.2, -20, 0.82, 0.78, 0.72);
    addSolid(-22.5, 0, -20, -22, 6.2, 68, 0.80, 0.76, 0.70);
    addSolid(24, 0, -20, 24.5, 6.2, 68, 0.80, 0.76, 0.70);

    // Frontvæg (Z = 68) med hoveddør i midten
    addSolid(-22, 0, 68, -2.1, 6.2, 68.5, 0.78, 0.74, 0.68);
    addSolid( 2.1, 0, 68, 24.5, 6.2, 68.5, 0.78, 0.74, 0.68);
    addSolid(-2.1, 3.1, 68, 2.1, 6.2, 68.5, 0.78, 0.74, 0.68);
    doors.push({ axis: 'z', pos: 68.25, center: 0, width: 4.2, height: 3.1, open: false, angle: 0, name: 'Hoveddør' });

    // Væg mellem soveværelse og gang (Z = 20) med dør
    addSolid(-22, 0, 19.8, -1.8, 6.2, 20.2, 0.84, 0.80, 0.74);
    addSolid( 1.8, 0, 19.8,  24,  6.2, 20.2, 0.84, 0.80, 0.74);
    addSolid(-1.8, 3.0, 19.8, 1.8, 6.2, 20.2, 0.84, 0.80, 0.74);
    doors.push({ axis: 'z', pos: 20.0, center: 0, width: 3.6, height: 3.0, open: false, angle: 0, name: 'Soveværelsesdør' });

    // Gangvægge (X = -4 og X = 4, Z = 20..54) med åbninger ind til køkken, stue, toilet, værelse
    addSolid(-4.2, 0, 20, -3.8, 6.2, 27.2, 0.84, 0.80, 0.74);
    addSolid(-4.2, 0, 30.8, -3.8, 6.2, 44.2, 0.84, 0.80, 0.74);
    addSolid(-4.2, 0, 47.8, -3.8, 6.2, 54.2, 0.84, 0.80, 0.74);
    doors.push({ axis: 'x', pos: -4.0, center: 46.0, width: 3.6, height: 3.0, open: false, angle: 0, name: 'Toiletdør' });

    addSolid(3.8, 0, 20, 4.2, 6.2, 27.2, 0.84, 0.80, 0.74);
    addSolid(3.8, 0, 30.8, 4.2, 6.2, 44.2, 0.84, 0.80, 0.74);
    addSolid(3.8, 0, 47.8, 4.2, 6.2, 54.2, 0.84, 0.80, 0.74);

    // Skillevægge mellem køkken/toilet og stue/værelse (Z = 38) og mod entré (Z = 54)
    addSolid(-22, 0, 37.8, -4, 6.2, 38.2, 0.80, 0.84, 0.86);
    addSolid(4, 0, 37.8, 24, 6.2, 38.2, 0.84, 0.80, 0.74);
    addSolid(-22, 0, 53.8, -4, 6.2, 54.2, 0.82, 0.80, 0.76);
    addSolid(4, 0, 53.8, 24, 6.2, 54.2, 0.82, 0.80, 0.76);

    // Soveværelse: seng, klædeskab (X = 18..22, Z = -9..-2), våbenskab (X = 18..22, Z = 1..7)
    addSolid(-16, 0, -14, -7, 0.9, -4, 0.25, 0.36, 0.62);
    addBox(-15.5, 0.9, -13.5, -7.5, 1.25, -10.5, 0.95, 0.95, 0.97);
    addSolid(18.5, 0, -9.0, 22.0, 3.8, -2.0, 0.42, 0.26, 0.15);
    addSolid(18.5, 0,  1.0, 22.0, 3.6,  7.0, 0.24, 0.27, 0.30);

    // Køkken: bordplade + køleskab ved X = -21.6..-18.6, Z = 22.0..25.0 (selve lågen er i player.js!)
    addSolid(-21.8, 0, 26.0, -18.5, 1.5, 36.5, 0.72, 0.70, 0.66);
    addSolid(-21.8, 0, 21.8, -18.6, 3.4, 22.1, 0.86, 0.89, 0.92); // venstre side
    addSolid(-21.8, 0, 24.9, -18.6, 3.4, 25.2, 0.86, 0.89, 0.92); // højre side
    addSolid(-21.8, 0, 21.8, -21.4, 3.4, 25.2, 0.84, 0.87, 0.90); // bagvæg
    addSolid(-21.8, 3.2, 21.8, -18.6, 3.45, 25.2, 0.88, 0.91, 0.94); // top
    addSolid(-21.8, 0.0, 21.8, -18.6, 0.2, 25.2, 0.88, 0.91, 0.94); // bund
    // Hylder og varer inde i køleskabet
    addBox(-21.3, 1.1, 22.2, -18.9, 1.18, 24.8, 0.76, 0.88, 0.95);
    addBox(-21.3, 2.1, 22.2, -18.9, 2.18, 24.8, 0.76, 0.88, 0.95);
    addBox(-20.8, 1.18, 22.6, -20.1, 1.85, 23.2, 0.95, 0.95, 0.98); // mælk
    addBox(-20.6, 1.18, 23.6, -19.7, 1.65, 24.4, 0.88, 0.22, 0.18); // juice
    addBox(-20.9, 2.18, 22.7, -19.5, 2.55, 24.1, 0.26, 0.72, 0.28); // grønt
    doors.push({ axis: 'x', pos: -18.55, center: 23.5, width: 3.0, height: 3.2, open: false, angle: 0, name: 'Køleskab', kind: 'fridge' });

    // Stue: sofa & sofabord
    addSolid(15, 0, 24, 20, 1.4, 34, 0.45, 0.22, 0.20);
    addSolid(10, 0, 26, 13, 0.85, 32, 0.48, 0.32, 0.18);

    // Toilet: tydeligt WC (fod, kumme, bræt, cisterne, skylleknap) + håndvask + spejl + skilt
    addSolid(-20.8, 0.0, 44.6, -18.8, 0.65, 47.4, 0.96, 0.97, 0.99); // fod
    addSolid(-20.6, 0.65, 44.3, -17.6, 1.15, 47.7, 0.98, 0.99, 1.00); // kumme
    addBox(-19.9, 1.15, 44.8, -18.0, 1.21, 47.2, 0.18, 0.36, 0.58); // vand i kummen
    addBox(-20.5, 1.16, 44.35, -17.65, 1.24, 47.65, 0.93, 0.95, 0.97); // bræt
    addSolid(-21.8, 0.85, 44.5, -20.5, 2.55, 47.5, 0.95, 0.96, 0.98); // cisterne
    addBox(-21.3, 2.55, 45.6, -20.9, 2.66, 46.4, 0.78, 0.82, 0.86); // skylleknap
    // Håndvask + vandhane + spejl
    addSolid(-14.5, 1.25, 38.3, -11.5, 1.65, 40.3, 0.95, 0.97, 0.99);
    addBox(-13.2, 1.65, 38.5, -12.8, 2.05, 39.2, 0.76, 0.80, 0.85);
    addBox(-14.6, 2.35, 38.25, -11.4, 4.15, 38.35, 0.72, 0.88, 0.96);
    // Blåt WC-skilt over toiletdøren i gangen
    addBox(-3.78, 3.25, 44.8, -3.68, 4.05, 47.2, 0.14, 0.44, 0.82);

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
        colliders.push({
            minX: Math.min(x1,x2), maxX: Math.max(x1,x2),
            minY: Math.min(y1,y2), maxY: Math.max(y1,y2),
            minZ: Math.min(z1,z2), maxZ: Math.max(z1,z2)
        });
    }

    addBox(-22, -0.2, -22, 22, 0.0, 22, 0.22, 0.25, 0.30);
    addBox(-22, 5.2, -22, 22, 5.5, 22, 0.88, 0.90, 0.92);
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
    for (let z = -22; z <= 22; z += 11) {
        addSolid(22, 1.0, z - 0.5, 22.5, 3.6, z + 0.5, 0.25, 0.28, 0.32);
    }

    addSolid(-22, 0, 22, 22.5, 1.0, 22.5, 0.30, 0.33, 0.38);
    addSolid(-22, 3.6, 22, 22.5, 5.2, 22.5, 0.30, 0.33, 0.38);
    for (let x = -22; x <= 22; x += 11) {
        addSolid(x - 0.5, 1.0, 22, x + 0.5, 3.6, 22.5, 0.25, 0.28, 0.32);
    }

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
