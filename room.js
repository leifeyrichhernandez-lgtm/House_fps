function addQuad(v, c, p1, p2, p3, p4, r, g, b) {
    const pts = [p1, p2, p3, p1, p3, p4];
    for (let p of pts) {
        v.push(p[0], p[1], p[2]);
        c.push(r, g, b);
    }
}

function addBox(v, c, x1, y1, z1, x2, y2, z2, r, g, b) {
    addQuad(v, c, [x1,y2,z2], [x2,y2,z2], [x2,y2,z1], [x1,y2,z1], r, g, b);
    addQuad(v, c, [x1,y1,z1], [x2,y1,z1], [x2,y1,z2], [x1,y1,z2], r*0.55, g*0.55, b*0.55);
    addQuad(v, c, [x1,y1,z2], [x2,y1,z2], [x2,y2,z2], [x1,y2,z2], r*0.88, g*0.88, b*0.88);
    addQuad(v, c, [x2,y1,z1], [x1,y1,z1], [x1,y2,z1], [x2,y2,z1], r*0.88, g*0.88, b*0.88);
    addQuad(v, c, [x2,y1,z2], [x2,y1,z1], [x2,y2,z1], [x2,y2,z2], r*0.75, g*0.75, b*0.75);
    addQuad(v, c, [x1,y1,z1], [x1,y1,z2], [x1,y2,z2], [x1,y2,z1], r*0.75, g*0.75, b*0.75);
}

function buildRoom() {
    const v = [];
    const c = [];
    const colliders = [];
    const floors = []; // Gåbare platforme (f.eks. gulvet i træhuset)
    const ladders = []; // Stiger man kan klatre op ad
    const doors = [];
    const H = 6.2;

    const items = [
        { id: 'vest', name: 'Skudsikker vest', x: -11.5, y: 1.75, z: 29.5, col: [0.22, 0.28, 0.22], collected: false },
        { id: 'watch', name: 'Guldur', x: 16.5, y: 1.5, z: 42.0, col: [0.95, 0.80, 0.20], collected: false },
        { id: 'boots', name: 'Taktiske støvler', x: 14.8, y: 0.95, z: 28.5, col: [0.15, 0.15, 0.18], collected: false }
    ];

    function addSolid(x1, z1, x2, z2, maxY = H, minY = 0) {
        colliders.push({
            minX: Math.min(x1, x2), maxX: Math.max(x1, x2),
            minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2),
            minY, maxY
        });
    }

    function addWall(x1, z1, x2, z2, r = 0.91, g = 0.88, b = 0.82) {
        addBox(v, c, x1, 0, z1, x2, H, z2, r, g, b);
        addSolid(x1, z1, x2, z2, H, 0);
    }

    function addDoorway(name, axis, pos, center, width = 3.6, r = 0.91, g = 0.88, b = 0.82) {
        const doorH = 4.4, t = 0.35;
        if (axis === 'z') {
            addBox(v, c, center - width/2, doorH, pos - t, center + width/2, H, pos + t, r, g, b);
            addBox(v, c, center - width/2 - 0.15, 0, pos - t - 0.05, center - width/2, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
            addBox(v, c, center + width/2, 0, pos - t - 0.05, center + width/2 + 0.15, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
            addBox(v, c, center - width/2 - 0.15, doorH, pos - t - 0.05, center + width/2 + 0.15, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
        } else {
            addBox(v, c, pos - t, doorH, center - width/2, pos + t, H, center + width/2, r, g, b);
            addBox(v, c, pos - t - 0.05, 0, center - width/2 - 0.15, pos + t + 0.05, doorH + 0.15, center - width/2, 0.98, 0.98, 0.98);
            addBox(v, c, pos - t - 0.05, 0, center + width/2, pos + t + 0.05, doorH + 0.15, center + width/2 + 0.15, 0.98, 0.98, 0.98);
            addBox(v, c, pos - t - 0.05, doorH, center - width/2 - 0.15, pos + t + 0.05, doorH + 0.15, center + width/2 + 0.15, 0.98, 0.98, 0.98);
        }
        doors.push({ name, axis, pos, center, width, height: doorH, open: false, angle: 0 });
    }

    function addFloorCeiling(x1, z1, x2, z2, fr, fg, fb, tiled = false) {
        const step = 2.0;
        for (let x = x1; x < x2; x += step) {
            if (tiled) {
                for (let z = z1; z < z2; z += step) {
                    const s = ((Math.round(x/step) + Math.round(z/step)) % 2 === 0) ? 1.0 : 0.85;
                    addQuad(v, c, [x,0,z], [Math.min(x+step,x2),0,z], [Math.min(x+step,x2),0,Math.min(z+step,z2)], [x,0,Math.min(z+step,z2)], fr*s, fg*s, fb*s);
                }
            } else {
                const s = (Math.abs(Math.round(x/step)) % 2 === 0) ? 1.0 : 0.92;
                addQuad(v, c, [x,0,z1], [Math.min(x+step,x2),0,z1], [Math.min(x+step,x2),0,z2], [x,0,z2], fr*s, fg*s, fb*s);
            }
        }
        addQuad(v, c, [x1,H,z2], [x2,H,z2], [x2,H,z1], [x1,H,z1], 0.96, 0.96, 0.94);
    }

    // 1. SOVEVÆRELSE
    addFloorCeiling(-20, -20, 20, 20, 0.56, 0.37, 0.21);
    addWall(-20.5, -20.5, 20.5, -20.0);
    addWall(-20.5, -20.0, -20.0, 20.4);
    addWall(20.0, -20.0, 20.5, 20.4);
    addWall(-20.5, 20.0, -1.8, 20.4);
    addWall(1.8, 20.0, 20.5, 20.4);
    addDoorway('Soveværelsesdør', 'z', 20.2, 0, 3.6);

    function addWindow(wx, wz) {
        addBox(v, c, wx - 2.8, 1.8, wz, wx + 2.8, 5.0, wz + 0.15, 0.98, 0.98, 0.98);
        addBox(v, c, wx - 2.6, 2.0, wz + 0.05, wx + 2.6, 4.8, wz + 0.16, 0.52, 0.80, 0.98);
        addBox(v, c, wx - 0.08, 2.0, wz + 0.06, wx + 0.08, 4.8, wz + 0.18, 0.98, 0.98, 0.98);
        addBox(v, c, wx - 2.6, 3.35, wz + 0.06, wx + 2.6, 3.48, wz + 0.18, 0.98, 0.98, 0.98);
    }
    addWindow(-7.5, -19.95);
    addWindow(7.5, -19.95);

    addBox(v, c, -9.0, 0.01, -7.0, 9.0, 0.03, 7.0, 0.82, 0.68, 0.30);
    addBox(v, c, -8.5, 0.02, -6.5, 8.5, 0.05, 6.5, 0.62, 0.14, 0.16);

    addBox(v, c, -19.5, 0, -19.5, -13.0, 0.65, -11.5, 0.35, 0.20, 0.10);
    addBox(v, c, -19.5, 0, -19.5, -13.0, 2.4, -19.1, 0.35, 0.20, 0.10);
    addBox(v, c, -19.2, 0.65, -19.0, -13.3, 1.05, -11.8, 0.96, 0.96, 0.96);
    addBox(v, c, -19.25, 0.68, -16.5, -13.25, 1.12, -11.7, 0.20, 0.40, 0.65);
    addSolid(-19.5, -19.5, -13.0, -11.5, 1.1);

    addBox(v, c, 17.3, 0, -9, 19.8, 5.2, -1, 0.45, 0.28, 0.14);
    addBox(v, c, 17.18, 1.0, -4.4, 17.22, 4.6, -1.7, 0.75, 0.88, 0.95);
    addSolid(17.15, -9.0, 19.8, -1.0, 5.2);

    addBox(v, c, 17.6, 0, 2.0, 19.8, 4.8, 7.0, 0.22, 0.25, 0.28);
    addBox(v, c, 17.5, 0.2, 2.3, 17.6, 4.6, 6.7, 0.30, 0.34, 0.38);
    addBox(v, c, 17.42, 1.2, 2.6, 17.5, 4.2, 6.4, 0.45, 0.65, 0.75);
    addBox(v, c, 17.7, 1.4, 3.2, 18.0, 3.8, 3.4, 0.12, 0.12, 0.12);
    addBox(v, c, 17.7, 1.4, 4.4, 18.0, 3.6, 4.6, 0.35, 0.20, 0.10);
    addBox(v, c, 17.7, 2.4, 5.5, 18.0, 2.8, 5.9, 0.15, 0.15, 0.15);
    addSolid(17.4, 2.0, 19.8, 7.0, 4.8);

    addBox(v, c, -19.5, 1.4, 11.0, -16.0, 1.55, 17.5, 0.42, 0.26, 0.13);
    addSolid(-19.5, 11.0, -16.0, 17.5, 1.55);

    // 2. GANG
    addFloorCeiling(-4, 20, 4, 56, 0.50, 0.33, 0.18);
    addBox(v, c, -1.6, 0.01, 21.0, 1.6, 0.04, 54.5, 0.60, 0.14, 0.16);
    addWall(-4.4, 20.0, -4.0, 26.2);
    addDoorway('Køkkendør', 'x', -4.2, 28.0, 3.6);
    addWall(-4.4, 29.8, -4.0, 44.2);
    addDoorway('Toiletdør', 'x', -4.2, 46.0, 3.6);
    addWall(-4.4, 47.8, -4.0, 56.4);
    addWall(4.0, 20.0, 4.4, 26.2);
    addDoorway('Stuedør', 'x', 4.2, 28.0, 3.6);
    addWall(4.0, 29.8, 4.4, 44.2);
    addDoorway('Værelsesdør', 'x', 4.2, 46.0, 3.6);
    addWall(4.0, 47.8, 4.4, 56.4);
    addWall(-4.4, 56.0, -1.8, 56.4);
    addDoorway('Entrédør', 'z', 56.2, 0, 3.6);
    addWall(1.8, 56.0, 4.4, 56.4);
      // 3. KØKKEN
    addFloorCeiling(-22, 20, -4, 38, 0.85, 0.85, 0.82, true);
    addWall(-22.4, 20.0, -20.0, 20.4, 0.94, 0.94, 0.90);
    addWall(-22.4, 20.0, -22.0, 38.4, 0.94, 0.94, 0.90);
    addWall(-22.4, 38.0, -4.0, 38.4, 0.94, 0.94, 0.90);
    addBox(v, c, -21.9, 0, 21.0, -19.5, 1.8, 36.0, 0.95, 0.95, 0.95);
    addBox(v, c, -21.9, 1.8, 21.0, -19.4, 1.95, 36.0, 0.25, 0.25, 0.28);
    addBox(v, c, -21.9, 0, 20.4, -19.3, 4.5, 22.8, 0.82, 0.85, 0.88);
    addSolid(-22.0, 20.4, -19.3, 36.0, 1.95);
    addBox(v, c, -14.0, 1.5, 27.0, -9.5, 1.65, 32.0, 0.55, 0.35, 0.18);
    addSolid(-14.0, 27.0, -9.5, 32.0, 1.65);

    // 4. STUE
    addFloorCeiling(4, 20, 24, 38, 0.58, 0.39, 0.22);
    addWall(20.0, 20.0, 24.4, 20.4, 0.92, 0.89, 0.82);
    addWall(24.0, 20.0, 24.4, 38.4, 0.92, 0.89, 0.82);
    addWall(4.0, 38.0, 24.4, 38.4, 0.92, 0.89, 0.82);
    addBox(v, c, 9.0, 0.01, 24.0, 19.0, 0.04, 34.0, 0.45, 0.48, 0.52);
    addBox(v, c, 16.5, 0, 23.0, 22.5, 0.9, 25.5, 0.25, 0.28, 0.35);
    addBox(v, c, 20.0, 0, 25.5, 22.5, 0.9, 32.5, 0.25, 0.28, 0.35);
    addSolid(16.5, 23.0, 22.5, 32.5, 1.0);
    addBox(v, c, 13.5, 0, 26.5, 16.0, 0.85, 30.5, 0.35, 0.20, 0.10);
    addSolid(13.5, 26.5, 16.0, 30.5, 0.85);
    addBox(v, c, 6.0, 0, 26.0, 7.5, 1.1, 32.0, 0.2, 0.2, 0.2);
    addBox(v, c, 6.4, 1.2, 26.5, 6.7, 3.2, 31.5, 0.08, 0.08, 0.10);
    addSolid(6.0, 26.0, 7.5, 32.0, 3.2);

    // 5. TOILET
    addFloorCeiling(-18, 38, -4, 54, 0.78, 0.86, 0.90, true);
    addWall(-18.4, 38.0, -18.0, 54.4, 0.88, 0.93, 0.95);
    addWall(-18.4, 54.0, -4.0, 54.4, 0.88, 0.93, 0.95);
    addBox(v, c, -17.8, 0, 41.0, -15.5, 0.95, 42.6, 0.98, 0.98, 0.98);
    addSolid(-17.8, 41.0, -15.5, 42.6, 1.0);
    addBox(v, c, -17.8, 0, 48.0, -15.6, 1.65, 51.5, 0.95, 0.95, 0.95);
    addSolid(-17.8, 48.0, -15.6, 51.5, 1.65);
    addBox(v, c, -11.0, 0, 38.5, -5.0, 0.25, 43.0, 0.90, 0.90, 0.92);
    addSolid(-11.0, 38.5, -5.0, 43.0, 0.3);

    // 6. VÆRELSE
    addFloorCeiling(4, 38, 20, 54, 0.56, 0.37, 0.21);
    addWall(20.0, 38.0, 20.4, 54.4, 0.88, 0.91, 0.86);
    addWall(4.0, 54.0, 20.4, 54.4, 0.88, 0.91, 0.86);
    addBox(v, c, 14.0, 0, 47.0, 19.5, 0.9, 53.5, 0.35, 0.20, 0.10);
    addBox(v, c, 14.2, 0.9, 47.2, 19.3, 1.1, 53.3, 0.25, 0.55, 0.35);
    addSolid(14.0, 47.0, 19.5, 53.5, 1.1);
    addBox(v, c, 15.5, 1.3, 40.0, 18.5, 1.45, 44.5, 0.42, 0.26, 0.13);
    addSolid(15.5, 40.0, 18.5, 44.5, 1.45);

    // 7. ENTRÉ
    addFloorCeiling(-7, 56, 7, 68, 0.45, 0.45, 0.48, true);
    addWall(-7.4, 56.0, -4.0, 56.4, 0.90, 0.88, 0.84);
    addWall(4.0, 56.0, 7.4, 56.4, 0.90, 0.88, 0.84);
    addWall(-7.4, 56.0, -7.0, 68.4, 0.90, 0.88, 0.84);
    addWall(7.0, 56.0, 7.4, 68.4, 0.90, 0.88, 0.84);
    addWall(-7.4, 68.0, -2.0, 68.4, 0.90, 0.88, 0.84);
    addWall(2.0, 68.0, 7.4, 68.4, 0.90, 0.88, 0.84);
    addDoorway('Hoveddør (Udendørs)', 'z', 68.2, 0, 4.0);

    // 8. TAG PÅ HUSET (Rødt tegltag + skorsten)
    addBox(v, c, -23.5, H, -21.5, 25.5, H + 0.5, 69.5, 0.35, 0.20, 0.12); // Tagudhæng
    for (let step = 0; step < 6; step++) {
        const inset = step * 3.5;
        const y1 = H + 0.5 + step * 1.1;
        const y2 = y1 + 1.1;
        addBox(v, c, -23.0 + inset, y1, -21.0 + inset*0.5, 25.0 - inset, y2, 69.0 - inset*0.5, 0.68, 0.22, 0.16);
    }
    addBox(v, c, -14, H + 3.0, -8, -11.5, H + 9.5, -5.5, 0.55, 0.24, 0.18); // Skorsten

    // 9. DOBBELT SÅ STOR HAVEN (360 x 360 meter!)
    const ox1 = -180, ox2 = 180, oz1 = -140, oz2 = 220;
    const gStep = 15;
    for (let x = ox1; x < ox2; x += gStep) {
        for (let z = oz1; z < oz2; z += gStep) {
            const s = ((Math.round(x/gStep) + Math.round(z/gStep)) % 2 === 0) ? 1.0 : 0.93;
            addQuad(v, c, [x,-0.03,z], [x+gStep,-0.03,z], [x+gStep,-0.03,z+gStep], [x,-0.03,z+gStep], 0.22*s, 0.52*s, 0.20*s);
        }
    }
    addBox(v, c, -2.5, -0.01, 68.2, 2.5, 0.03, 220, 0.62, 0.62, 0.64); // Lang indkørsel

    // Yderhegn
    addBox(v, c, ox1, 0, oz1, ox2, 3.5, oz1+0.8, 0.45, 0.30, 0.18); addSolid(ox1, oz1, ox2, oz1+0.8, 3.5);
    addBox(v, c, ox1, 0, oz2-0.8, ox2, 3.5, oz2, 0.45, 0.30, 0.18); addSolid(ox1, oz2-0.8, ox2, oz2, 3.5);
    addBox(v, c, ox1, 0, oz1, ox1+0.8, 3.5, oz2, 0.45, 0.30, 0.18); addSolid(ox1, oz1, ox1+0.8, oz2, 3.5);
    addBox(v, c, ox2-0.8, 0, oz1, ox2, 3.5, oz2, 0.45, 0.30, 0.18); addSolid(ox2-0.8, oz1, ox2, oz2, 3.5);

    // 10. TRÆHUS MED STIGE (Ude til højre ved X: 32..44, Z: 88..100, Platform-højde: 6.5m)
    const tx1 = 32, tx2 = 44, tz1 = 88, tz2 = 100, th = 6.5;
    // 4 tykke hjørnestolper
    addBox(v, c, tx1, 0, tz1, tx1+0.8, th+3.5, tz1+0.8, 0.38, 0.22, 0.10); addSolid(tx1, tz1, tx1+0.8, tz1+0.8, th+3.5);
    addBox(v, c, tx2-0.8, 0, tz1, tx2, th+3.5, tz1+0.8, 0.38, 0.22, 0.10); addSolid(tx2-0.8, tz1, tx2, tz1+0.8, th+3.5);
    addBox(v, c, tx1, 0, tz2-0.8, tx1+0.8, th+3.5, tz2, 0.38, 0.22, 0.10); addSolid(tx1, tz2-0.8, tx1+0.8, tz2, th+3.5);
    addBox(v, c, tx2-0.8, 0, tz2-0.8, tx2, th+3.5, tz2, 0.38, 0.22, 0.10); addSolid(tx2-0.8, tz2-0.8, tx2, tz2, th+3.5);
    // Træhusets gulvplatform & tag
    addBox(v, c, tx1-0.5, th-0.4, tz1-0.5, tx2+0.5, th, tz2+0.5, 0.52, 0.33, 0.16);
    floors.push({ minX: tx1-0.4, maxX: tx2+0.4, minZ: tz1-0.4, maxZ: tz2+0.4, y: th });
    addBox(v, c, tx1-0.8, th+3.5, tz1-0.8, tx2+0.8, th+4.1, tz2+0.8, 0.20, 0.45, 0.18); // Løvtag
    // Brystværn / rækværk så man ikke falder ned når man skyder (åbning ved stigen på vest-siden)
    addBox(v, c, tx1, th, tz1, tx2, th+1.3, tz1+0.3, 0.46, 0.28, 0.13); addSolid(tx1, tz1, tx2, tz1+0.3, th+1.3, th);
    addBox(v, c, tx1, th, tz2-0.3, tx2, th+1.3, tz2, 0.46, 0.28, 0.13); addSolid(tx1, tz2-0.3, tx2, tz2, th+1.3, th);
    addBox(v, c, tx2-0.3, th, tz1, tx2, th+1.3, tz2, 0.46, 0.28, 0.13); addSolid(tx2-0.3, tz1, tx2, tz2, th+1.3, th);
    // Stige på vest-siden (X = 31.6, Z = 92..96)
    addBox(v, c, tx1-0.4, 0, 92.2, tx1-0.2, th+0.8, 92.4, 0.45, 0.28, 0.12);
    addBox(v, c, tx1-0.4, 0, 95.6, tx1-0.2, th+0.8, 95.8, 0.45, 0.28, 0.12);
    for (let ry = 0.5; ry <= th + 0.5; ry += 0.55) {
        addBox(v, c, tx1-0.4, ry, 92.4, tx1-0.2, ry+0.12, 95.6, 0.60, 0.38, 0.18);
    }
    ladders.push({ minX: tx1-1.3, maxX: tx1+0.3, minZ: 92.0, maxZ: 96.0, topY: th });

    // Mange træer og dækningskasser i den store have
    function addTree(tx, tz) {
        addBox(v, c, tx-0.6, 0, tz-0.6, tx+0.6, 4.5, tz+0.6, 0.40, 0.25, 0.12);
        addBox(v, c, tx-3.0, 4.5, tz-3.0, tx+3.0, 8.5, tz+3.0, 0.15, 0.42, 0.16);
        addBox(v, c, tx-2.0, 8.5, tz-2.0, tx+2.0, 11.0, tz+2.0, 0.18, 0.48, 0.19);
        addSolid(tx-0.8, tz-0.8, tx+0.8, tz+0.8, 11.0);
    }
    const treeCoords = [
        [-35,80],[25,75],[-55,110],[55,125],[-85,40],[85,35],[-65,-15],[65,-10],
        [-25,135],[28,145],[-45,-65],[45,-60],[-110,95],[115,105],[-95,165],[95,175],
        [-120,-40],[125,-35],[-15,180],[22,190],[-70,130],[75,150]
    ];
    for (const [tx, tz] of treeCoords) addTree(tx, tz);

    const crates = [[-12, 82], [14, 86], [-8, 108], [12, 115], [-32, 102], [24, 112], [-22, 145], [18, 155]];
    for (const [cx, cz] of crates) {
        addBox(v, c, cx-1.5, 0, cz-1.5, cx+1.5, 2.2, cz+1.5, 0.58, 0.40, 0.20);
        addSolid(cx-1.5, cz-1.5, cx+1.5, cz+1.5, 2.2);
    }

    return { vertices: v, colors: c, colliders, floors, ladders, doors, items };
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

    // Gulv (mørkt kontortæppe) & Loft med lyspaneler
    addBox(-22, -0.2, -22, 22, 0.0, 22, 0.22, 0.25, 0.30);
    addBox(-22, 5.2, -22, 22, 5.5, 22, 0.88, 0.90, 0.92);
    for (let x = -14; x <= 14; x += 14) {
        for (let z = -14; z <= 14; z += 14) {
            addBox(x - 2.5, 5.15, z - 1.2, x + 2.5, 5.20, z + 1.2, 1.0, 0.98, 0.90);
        }
    }

    // Bagvæg (Z = -22) med elevatordør i midten (x = -2.2 til 2.2)
    addSolid(-22, 0, -22.5, -2.2, 5.2, -22, 0.78, 0.80, 0.83);
    addSolid( 2.2, 0, -22.5,  22,  5.2, -22, 0.78, 0.80, 0.83);
    addSolid(-2.2, 3.2, -22.5, 2.2, 5.2, -22, 0.78, 0.80, 0.83);
    doors.push({ axis: 'z', pos: -22.1, center: 0, width: 4.4, height: 3.2, open: false, angle: 0, name: 'Elevatordør' });

    // Venstre væg (X = -22) med Lægeskab
    addSolid(-22.5, 0, -22, -22, 5.2, 22, 0.75, 0.78, 0.81);
    // Lægeskab ved X = -21.7, Z = 0
    addSolid(-22.0, 1.2, -1.0, -21.5, 2.6, 1.0, 0.96, 0.97, 0.98);
    addBox(-21.49, 1.78, -0.45, -21.46, 2.02, 0.45, 0.90, 0.12, 0.12); // Rødt kors vandret
    addBox(-21.49, 1.45, -0.12, -21.46, 2.35, 0.12, 0.90, 0.12, 0.12); // Rødt kors lodret

    // Højre væg (X = 22) & Frontvæg (Z = 22) med store panoramavinduer!
    // Brystning op til 1.0m, stolper mellem vinduerne, og overligger over 3.6m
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

    // Skyskrabere udenfor vinduerne (by-skyline!)
    const towers = [
        [45, -25, 16, 45, 18], [52, 10, 18, 60, 20], [42, 42, 15, 35, 16],
        [-15, 48, 18, 55, 16], [12, 54, 20, 65, 18], [-38, 38, 16, 40, 16]
    ];
    for (const [tx, tz, tw, th, td] of towers) {
        addBox(tx, -40, tz, tx + tw, th, tz + td, 0.28, 0.34, 0.44);
        addBox(tx + 1, th, tz + 1, tx + tw - 1, th + 3, tz + td - 1, 0.40, 0.46, 0.56);
    }

    // Kontormøbler (skriveborde, stole og mødebord som dækning)
    const desks = [[-11, -10], [11, -10], [-11, 8], [11, 8]];
    for (const [dx, dz] of desks) {
        addSolid(dx - 2.4, 0.0, dz - 1.1, dx + 2.4, 0.85, dz + 1.1, 0.52, 0.34, 0.20);
        addBox(dx - 0.6, 0.85, dz - 0.2, dx + 0.6, 1.45, dz - 0.1, 0.10, 0.10, 0.12); // Skærm
        addBox(dx - 0.5, 0.90, dz - 0.09, dx + 0.5, 1.40, dz - 0.08, 0.20, 0.55, 0.85); // Skærmbillede
    }
    // Stort mødebord i midten
    addSolid(-3.5, 0.0, -2.0, 3.5, 0.85, 4.0, 0.35, 0.24, 0.16);

    return { vertices: v, colors: c, colliders, doors, items };
}
