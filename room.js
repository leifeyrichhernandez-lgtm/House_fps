    // 7. ENTRÉ (med åben yderdør ud til det fri!)
    addFloorCeiling(-7, 56, 7, 68, 0.45, 0.45, 0.48, true);
    addWall(-7.4, 56.0, -4.0, 56.4, 0.90, 0.88, 0.84);
    addWall(4.0, 56.0, 7.4, 56.4, 0.90, 0.88, 0.84);
    addWall(-7.4, 56.0, -7.0, 68.4, 0.90, 0.88, 0.84);
    addWall(7.0, 56.0, 7.4, 68.4, 0.90, 0.88, 0.84);
    // Sydvæg i entréen med interaktiv yderdør ud til haven
    addWall(-7.4, 68.0, -2.0, 68.4, 0.90, 0.88, 0.84);
    addWall(2.0, 68.0, 7.4, 68.4, 0.90, 0.88, 0.84);
    addDoorway('Hoveddør (Udendørs)', 'z', 68.2, 0, 4.0);

    // 8. UDENDØRSVERDEN (5 gange så stor som huset: X: -115 til 115, Z: -45 til 145)
    const ox1 = -115, ox2 = 115, oz1 = -45, oz2 = 145;
    // Græsplæne (skiftevis grønne nuancer)
    const gStep = 10;
    for (let x = ox1; x < ox2; x += gStep) {
        for (let z = oz1; z < oz2; z += gStep) {
            // Spring selve husets gulv-område over så der ikke er z-fighting
            if (x >= -20 && x < 20 && z >= -20 && z < 68) continue;
            const s = ((Math.round(x/gStep) + Math.round(z/gStep)) % 2 === 0) ? 1.0 : 0.93;
            addQuad(v, c, [x,-0.02,z], [x+gStep,-0.02,z], [x+gStep,-0.02,z+gStep], [x,-0.02,z+gStep], 0.22*s, 0.52*s, 0.20*s);
        }
    }
    // Flisegang fra hoveddøren og ud mod vejen
    addBox(v, c, -2.5, -0.01, 68.2, 2.5, 0.03, 145, 0.62, 0.62, 0.64);

    // Ydermur/hegn rundt om hele grunden (med kollision)
    addBox(v, c, ox1, 0, oz1, ox2, 3.2, oz1+0.6, 0.45, 0.30, 0.18); addSolid(ox1, oz1, ox2, oz1+0.6);
    addBox(v, c, ox1, 0, oz2-0.6, ox2, 3.2, oz2, 0.45, 0.30, 0.18); addSolid(ox1, oz2-0.6, ox2, oz2);
    addBox(v, c, ox1, 0, oz1, ox1+0.6, 3.2, oz2, 0.45, 0.30, 0.18); addSolid(ox1, oz1, ox1+0.6, oz2);
    addBox(v, c, ox2-0.6, 0, oz1, ox2, 3.2, oz2, 0.45, 0.30, 0.18); addSolid(ox2-0.6, oz1, ox2, oz2);

    // Træer og trækasser til dækning udenfor
    function addTree(tx, tz) {
        addBox(v, c, tx-0.6, 0, tz-0.6, tx+0.6, 4.5, tz+0.6, 0.40, 0.25, 0.12); // Stamme
        addBox(v, c, tx-3.0, 4.5, tz-3.0, tx+3.0, 8.5, tz+3.0, 0.15, 0.42, 0.16); // Krone
        addBox(v, c, tx-2.0, 8.5, tz-2.0, tx+2.0, 11.0, tz+2.0, 0.18, 0.48, 0.19);
        addSolid(tx-0.8, tz-0.8, tx+0.8, tz+0.8);
    }
    const treeCoords = [[-35,80],[35,85],[-55,110],[50,115],[-75,40],[75,35],[-65,-15],[65,-10],[-25,125],[28,130]];
    for (const [tx, tz] of treeCoords) addTree(tx, tz);

    // Trækasser og sandsække ude foran huset
    const crates = [[-12, 82], [14, 86], [-8, 102], [10, 108], [-28, 95], [30, 98]];
    for (const [cx, cz] of crates) {
        addBox(v, c, cx-1.5, 0, cz-1.5, cx+1.5, 2.2, cz+1.5, 0.58, 0.40, 0.20);
        addSolid(cx-1.5, cz-1.5, cx+1.5, cz+1.5);
    }

    return { vertices: v, colors: c, colliders, doors, items };
}
