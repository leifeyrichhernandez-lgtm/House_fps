// room.js - Bygger hele huset (Soveværelse, Gang, Køkken, Stue, Toilet, Værelse, Entré) + døre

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
    const doors = [];
    const H = 6.2; // Loftshøjde i hele huset

    function addSolid(x1, z1, x2, z2) {
        colliders.push({
            minX: Math.min(x1, x2),
            maxX: Math.max(x1, x2),
            minZ: Math.min(z1, z2),
            maxZ: Math.max(z1, z2)
        });
    }

    // Bygger en solid væg med både grafik og kollision
    function addWall(x1, z1, x2, z2, r = 0.91, g = 0.88, b = 0.82) {
        addBox(v, c, x1, 0, z1, x2, H, z2, r, g, b);
        addSolid(x1, z1, x2, z2);
    }

    // Bygger en døråbning i en væg (med overligger og interaktiv dør)
    function addDoorway(name, axis, pos, center, width = 3.6, r = 0.91, g = 0.88, b = 0.82) {
        const doorH = 4.4;
        const t = 0.35; // Vægtykkelse
        if (axis === 'z') {
            // Væg løber langs X (dør åbner nord/syd)
            addBox(v, c, center - width/2, doorH, pos - t, center + width/2, H, pos + t, r, g, b);
            // Dørkarm
            addBox(v, c, center - width/2 - 0.15, 0, pos - t - 0.05, center - width/2, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
            addBox(v, c, center + width/2, 0, pos - t - 0.05, center + width/2 + 0.15, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
            addBox(v, c, center - width/2 - 0.15, doorH, pos - t - 0.05, center + width/2 + 0.15, doorH + 0.15, pos + t + 0.05, 0.98, 0.98, 0.98);
        } else {
            // Væg løber langs Z (dør åbner øst/vest)
            addBox(v, c, pos - t, doorH, center - width/2, pos + t, H, center + width/2, r, g, b);
            addBox(v, c, pos - t - 0.05, 0, center - width/2 - 0.15, pos + t + 0.05, doorH + 0.15, center - width/2, 0.98, 0.98, 0.98);
            addBox(v, c, pos - t - 0.05, 0, center + width/2, pos + t + 0.05, doorH + 0.15, center + width/2 + 0.15, 0.98, 0.98, 0.98);
            addBox(v, c, pos - t - 0.05, doorH, center - width/2 - 0.15, pos + t + 0.05, doorH + 0.15, center + width/2 + 0.15, 0.98, 0.98, 0.98);
        }

        doors.push({
            name,
            axis,
            pos,
            center,
            width,
            height: doorH,
            open: false,
            angle: 0 // 0 = lukket, Math.PI/2 = åben
        });
    }

    // Hjælper til gulv og loft i et rum
    function addFloorCeiling(x1, z1, x2, z2, fr, fg, fb, tiled = false) {
        if (tiled) {
            const step = 2.0;
            for (let x = x1; x < x2; x += step) {
                for (let z = z1; z < z2; z += step) {
                    const even = ((Math.round(x/step) + Math.round(z/step)) % 2 === 0);
                    const s = even ? 1.0 : 0.85;
                    addQuad(v, c, [x,0,z], [Math.min(x+step,x2),0,z], [Math.min(x+step,x2),0,Math.min(z+step,z2)], [x,0,Math.min(z+step,z2)], fr*s, fg*s, fb*s);
                }
            }
        } else {
            const plank = 2.0;
            for (let x = x1; x < x2; x += plank) {
                const s = (Math.abs(Math.round(x/plank)) % 2 === 0) ? 1.0 : 0.92;
                addQuad(v, c, [x,0,z1], [Math.min(x+plank,x2),0,z1], [Math.min(x+plank,x2),0,z2], [x,0,z2], fr*s, fg*s, fb*s);
            }
        }
        addQuad(v, c, [x1,H,z2], [x2,H,z2], [x2,H,z1], [x1,H,z1], 0.96, 0.96, 0.94);
    }

    // =========================================================================
    // 1. SOVEVÆRELSE (Start-rum: X: -20 til 20, Z: -20 til 20)
    // =========================================================================
    addFloorCeiling(-20, -20, 20, 20, 0.56, 0.37, 0.21);
    addWall(-20.5, -20.5, 20.5, -20.0); // Nordvæg
    addWall(-20.5, -20.0, -20.0, 20.0); // Vestvæg
    addWall(20.0, -20.0, 20.5, 20.0);   // Østvæg
    // Sydvæg med dør til gangen (X = 0, Z = 20)
    addWall(-20.5, 20.0, -1.8, 20.4);
    addWall(1.8, 20.0, 20.5, 20.4);
    addDoorway('Soveværelsesdør', 'z', 20.2, 0, 3.6);

    // Vinduer på nordvæggen
    function addWindow(wx, wz) {
        addBox(v, c, wx - 2.8, 1.8, wz, wx + 2.8, 5.0, wz + 0.15, 0.98, 0.98, 0.98);
        addBox(v, c, wx - 2.6, 2.0, wz + 0.05, wx + 2.6, 4.8, wz + 0.16, 0.52, 0.80, 0.98);
        addBox(v, c, wx - 0.08, 2.0, wz + 0.06, wx + 0.08, 4.8, wz + 0.18, 0.98, 0.98, 0.98);
        addBox(v, c, wx - 2.6, 3.35, wz + 0.06, wx + 2.6, 3.48, wz + 0.18, 0.98, 0.98, 0.98);
    }
    addWindow(-7.5, -19.95);
    addWindow(7.5, -19.95);

    // Gulvtæppe, Dobbeltseng, Klædeskab & Skrivebord i soveværelset
    addBox(v, c, -9.0, 0.01, -7.0, 9.0, 0.03, 7.0, 0.82, 0.68, 0.30);
    addBox(v, c, -8.5, 0.02, -6.5, 8.5, 0.05, 6.5, 0.62, 0.14, 0.16);

    // Seng
    addBox(v, c, -19.5, 0, -19.5, -13.0, 0.65, -11.5, 0.35, 0.20, 0.10);
    addBox(v, c, -19.5, 0, -19.5, -13.0, 2.4, -19.1, 0.35, 0.20, 0.10);
    addBox(v, c, -19.2, 0.65, -19.0, -13.3, 1.05, -11.8, 0.96, 0.96, 0.96);
    addBox(v, c, -19.25, 0.68, -16.5, -13.25, 1.12, -11.7, 0.20, 0.40, 0.65);
    addSolid(-19.5, -19.5, -13.0, -11.5);

    // Klædeskab (Karakterskift)
    addBox(v, c, 17.3, 0, -9, 19.8, 5.2, -1, 0.45, 0.28, 0.14);
    addBox(v, c, 17.18, 1.0, -4.4, 17.22, 4.6, -1.7, 0.75, 0.88, 0.95);
    addSolid(17.15, -9.0, 19.8, -1.0);

    // Skrivebord
    addBox(v, c, -19.5, 1.4, 11.0, -16.0, 1.55, 17.5, 0.42, 0.26, 0.13);
    addSolid(-19.5, 11.0, -16.0, 17.5);

    // =========================================================================
    // 2. GANGEN (X: -4 til 4, Z: 20 til 56)
    // =========================================================================
    addFloorCeiling(-4, 20, 4, 56, 0.50, 0.33, 0.18);
    // Rød løber i gangen
    addBox(v, c, -1.6, 0.01, 21.0, 1.6, 0.04, 54.5, 0.60, 0.14, 0.16);

    // Vestvæg i gangen (X = -4) med dør til Køkken (Z=28) og Toilet (Z=46)
    addWall(-4.4, 20.0, -4.0, 26.2);
    addDoorway('Køkkendør', 'x', -4.2, 28.0, 3.6);
    addWall(-4.4, 29.8, -4.0, 44.2);
    addDoorway('Toiletdør', 'x', -4.2, 46.0, 3.6);
    addWall(-4.4, 47.8, -4.0, 56.4);

    // Østvæg i gangen (X = 4) med dør til Stue (Z=28) og Værelse (Z=46)
    addWall(4.0, 20.0, 4.4, 26.2);
    addDoorway('Stuedør', 'x', 4.2, 28.0, 3.6);
    addWall(4.0, 29.8, 4.4, 44.2);
    addDoorway('Værelsesdør', 'x', 4.2, 46.0, 3.6);
    addWall(4.0, 47.8, 4.4, 56.4);

    // Sydvæg i gangen (Z = 56) med dør til Entré (X = 0)
    addWall(-4.4, 56.0, -1.8, 56.4);
    addDoorway('Entrédør', 'z', 56.2, 0, 3.6);
    addWall(1.8, 56.0, 4.4, 56.4);

    // =========================================================================
    // 3. KØKKEN (Vest: X: -22 til -4, Z: 20 til 38)
    // =========================================================================
    addFloorCeiling(-22, 20, -4, 38, 0.85, 0.85, 0.82, true); // Flisegulv
    addWall(-22.4, 20.0, -22.0, 38.4, 0.94, 0.94, 0.90);
    addWall(-22.4, 38.0, -4.0, 38.4, 0.94, 0.94, 0.90);

    // Køkkenbord & komfur langs vestvæggen
    addBox(v, c, -21.9, 0, 21.0, -19.5, 1.8, 36.0, 0.95, 0.95, 0.95); // Skabe
    addBox(v, c, -21.9, 1.8, 21.0, -19.4, 1.95, 36.0, 0.25, 0.25, 0.28); // Bordplade
    // Komfur & kogeplader
    addBox(v, c, -21.8, 1.95, 26.0, -19.6, 2.02, 28.5, 0.1, 0.1, 0.1);
    // Køleskab
    addBox(v, c, -21.9, 0, 20.4, -19.3, 4.5, 22.8, 0.82, 0.85, 0.88);
    addSolid(-22.0, 20.4, -19.3, 36.0);

    // Spisebord i midten af køkkenet
    addBox(v, c, -14.0, 1.5, 27.0, -9.5, 1.65, 32.0, 0.55, 0.35, 0.18);
    addSolid(-14.0, 27.0, -9.5, 32.0);

    // =========================================================================
    // 4. STUE (Øst: X: 4 til 24, Z: 20 til 38)
    // =========================================================================
    addFloorCeiling(4, 20, 24, 38, 0.58, 0.39, 0.22);
    addWall(24.0, 20.0, 24.4, 38.4, 0.92, 0.89, 0.82);
    addWall(4.0, 38.0, 24.4, 38.4, 0.92, 0.89, 0.82);

    // Stort gråt gulvtæppe i stuen
    addBox(v, c, 9.0, 0.01, 24.0, 19.0, 0.04, 34.0, 0.45, 0.48, 0.52);

    // Hjørnesofa
    addBox(v, c, 16.5, 0, 23.0, 22.5, 0.9, 25.5, 0.25, 0.28, 0.35);
    addBox(v, c, 16.5, 0.9, 23.0, 22.5, 1.9, 23.6, 0.25, 0.28, 0.35);
    addBox(v, c, 20.0, 0, 25.5, 22.5, 0.9, 32.5, 0.25, 0.28, 0.35);
    addBox(v, c, 21.9, 0.9, 25.5, 22.5, 1.9, 32.5, 0.25, 0.28, 0.35);
    addSolid(16.5, 23.0, 22.5, 32.5);

    // Sofabord
    addBox(v, c, 13.5, 0, 26.5, 16.0, 0.85, 30.5, 0.35, 0.20, 0.10);
    addSolid(13.5, 26.5, 16.0, 30.5);

    // TV-bord og stort fladskærms-TV
    addBox(v, c, 6.0, 0, 26.0, 7.5, 1.1, 32.0, 0.2, 0.2, 0.2);
    addBox(v, c, 6.4, 1.2, 26.5, 6.7, 3.2, 31.5, 0.08, 0.08, 0.10);
    addSolid(6.0, 26.0, 7.5, 32.0);

    // =========================================================================
    // 5. TOILET (Syd-vest: X: -18 til -4, Z: 38 til 54)
    // =========================================================================
    addFloorCeiling(-18, 38, -4, 54, 0.78, 0.86, 0.90, true); // Blåhvide fliser
    addWall(-18.4, 38.0, -18.0, 54.4, 0.88, 0.93, 0.95);
    addWall(-18.4, 54.0, -4.0, 54.4, 0.88, 0.93, 0.95);

    // Toilet
    addBox(v, c, -17.8, 0, 41.0, -15.5, 0.95, 42.6, 0.98, 0.98, 0.98); // Kumme
addBox(v, c, -17.8, 0.95, 41.1, -17.1, 2.0, 42.5, 0.96, 0.96, 0.96); // Cisterne
addSolid(-17.8, 41.0, -15.5, 42.6);
// Håndvask & spejl
addBox(v, c, -17.8, 0, 48.0, -15.6, 1.65, 51.5, 0.95, 0.95, 0.95);
addBox(v, c, -17.95, 2.0, 48.3, -17.85, 4.2, 51.2, 0.75, 0.88, 0.95); // Spejl
addSolid(-17.8, 48.0, -15.6, 51.5);
// Brusekabine i hjørnet
addBox(v, c, -11.0, 0, 38.5, -5.0, 0.25, 43.0, 0.90, 0.90, 0.92);
addBox(v, c, -11.0, 0.25, 42.9, -5.0, 4.5, 43.0, 0.70, 0.88, 0.95); // Glasvæg
addSolid(-11.0, 38.5, -5.0, 43.0);
// =========================================================================
// 6. VÆRELSE (Gæsteværelse - Syd-øst: X: 4 til 20, Z: 38 til 54)
// =========================================================================
addFloorCeiling(4, 38, 20, 54, 0.56, 0.37, 0.21);
addWall(20.0, 38.0, 20.4, 54.4, 0.88, 0.91, 0.86);
addWall(4.0, 54.0, 20.4, 54.4, 0.88, 0.91, 0.86);
// Enkeltseng
addBox(v, c, 14.0, 0, 47.0, 19.5, 0.9, 53.5, 0.35, 0.20, 0.10);
addBox(v, c, 14.2, 0.9, 47.2, 19.3, 1.1, 53.3, 0.25, 0.55, 0.35); // Grøn dyne
addSolid(14.0, 47.0, 19.5, 53.5);
// Bogreol
addBox(v, c, 12.0, 0, 38.5, 18.0, 4.8, 39.8, 0.45, 0.28, 0.14);
addSolid(12.0, 38.5, 18.0, 39.8);
// =========================================================================
// 7. ENTRÉ (Syd: X: -7 til 7, Z: 56 til 68)
// =========================================================================
addFloorCeiling(-7, 56, 7, 68, 0.45, 0.45, 0.48, true); // Mørke klinker
addWall(-7.4, 56.0, -4.0, 56.4, 0.90, 0.88, 0.84);
addWall(4.0, 56.0, 7.4, 56.4, 0.90, 0.88, 0.84);
addWall(-7.4, 56.0, -7.0, 68.4, 0.90, 0.88, 0.84);
addWall(7.0, 56.0, 7.4, 68.4, 0.90, 0.88, 0.84);
addWall(-7.4, 68.0, 7.4, 68.4, 0.90, 0.88, 0.84); // Ydervæg
// Hoveddør ud til verden (lukket yderdør)
addBox(v, c, -2.0, 0, 67.85, 2.0, 4.5, 68.0, 0.25, 0.15, 0.10);
addBox(v, c, 1.4, 2.0, 67.7, 1.7, 2.15, 67.85, 0.85, 0.75, 0.30);
// Skohylde & knagerække i entréen
addBox(v, c, -6.8, 0, 58.0, -5.2, 1.2, 64.0, 0.42, 0.26, 0.13);
addSolid(-6.8, 58.0, -5.2, 64.0);
addBox(v, c, 5.2, 0, 58.0, 6.8, 4.8, 63.0, 0.42, 0.26, 0.13);
addSolid(5.2, 58.0, 6.8, 63.0);
return { vertices: v, colors: c, colliders, doors };
}
