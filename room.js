// room.js - Bygger et detaljeret soveværelse i 3D

function addQuad(v, c, p1, p2, p3, p4, r, g, b) {
    const pts = [p1, p2, p3, p1, p3, p4];
    for (let p of pts) {
        v.push(p[0], p[1], p[2]);
        c.push(r, g, b);
    }
}

export function addBox(v, c, x1, y1, z1, x2, y2, z2, r, g, b) {
    // Top (lysest)
    addQuad(v, c, [x1,y2,z2], [x2,y2,z2], [x2,y2,z1], [x1,y2,z1], r, g, b);
    // Bund (mørkest)
    addQuad(v, c, [x1,y1,z1], [x2,y1,z1], [x2,y1,z2], [x1,y1,z2], r*0.55, g*0.55, b*0.55);
    // Front & Bag
    addQuad(v, c, [x1,y1,z2], [x2,y1,z2], [x2,y2,z2], [x1,y2,z2], r*0.88, g*0.88, b*0.88);
    addQuad(v, c, [x2,y1,z1], [x1,y1,z1], [x1,y2,z1], [x2,y2,z1], r*0.88, g*0.88, b*0.88);
    // Højre & Venstre
    addQuad(v, c, [x2,y1,z2], [x2,y1,z1], [x2,y2,z1], [x2,y2,z2], r*0.75, g*0.75, b*0.75);
    addQuad(v, c, [x1,y1,z1], [x1,y1,z2], [x1,y2,z2], [x1,y2,z1], r*0.75, g*0.75, b*0.75);
}

export function buildRoom() {
    const v = []; // Vertices (punkter)
    const c = []; // Colors (farver)
    const S = 20; // Rummet er 40x40 meter (-20 til +20)
    const H = 6.8;

    // 1. Detaljeret plankegulv (skiftevis lyse og mørke egetræsplanker)
    const plankWidth = 2.0;
    for (let x = -S; x < S; x += plankWidth) {
        const shade = (Math.abs(x / plankWidth) % 2 === 0) ? 1.0 : 0.92;
        addQuad(v, c, [x, 0, -S], [x + plankWidth, 0, -S], [x + plankWidth, 0, S], [x, 0, S],
                0.56 * shade, 0.37 * shade, 0.21 * shade);
    }

    // 2. Loft med træbjælker og loftslampe
    addQuad(v, c, [-S,H,S], [S,H,S], [S,H,-S], [-S,H,-S], 0.96, 0.96, 0.94);
    for (let z = -15; z <= 15; z += 10) {
        addBox(v, c, -S, H - 0.35, z - 0.25, S, H, z + 0.25, 0.38, 0.23, 0.12);
    }
    // Loftslampe i midten
    addBox(v, c, -0.1, H - 1.2, -0.1, 0.1, H, 0.1, 0.2, 0.2, 0.2); // Ledning
    addBox(v, c, -1.2, H - 1.5, -1.2, 1.2, H - 1.2, 1.2, 1.0, 0.96, 0.80); // Lampeskærm

    // 3. Vægge, fodpaneler og stuk langs loftet
    addQuad(v, c, [-S,0,-S], [-S,H,-S], [S,H,-S], [S,0,-S], 0.92, 0.89, 0.83); // Nord
    addQuad(v, c, [S,0,S], [S,H,S], [-S,H,S], [-S,0,S], 0.92, 0.89, 0.83);     // Syd
    addQuad(v, c, [S,0,-S], [S,H,-S], [S,H,S], [S,0,S], 0.87, 0.84, 0.78);     // Øst
    addQuad(v, c, [-S,0,S], [-S,H,S], [-S,H,-S], [-S,0,-S], 0.87, 0.84, 0.78); // Vest

    // Fodpaneler & loftlister
    const trim = [0.98, 0.98, 0.98];
    addBox(v, c, -S, 0, -S, S, 0.3, -S+0.12, ...trim);
    addBox(v, c, -S, 0, S-0.12, S, 0.3, S, ...trim);
    addBox(v, c, S-0.12, 0, -S, S, 0.3, S, ...trim);
    addBox(v, c, -S, 0, -S, -S+0.12, 0.3, S, ...trim);

    addBox(v, c, -S, H-0.25, -S, S, H, -S+0.15, ...trim);
    addBox(v, c, -S, H-0.25, S-0.15, S, H, S, ...trim);
    addBox(v, c, S-0.15, H-0.25, -S, S, H, S, ...trim);
    addBox(v, c, -S, H-0.25, -S, -S+0.15, H, S, ...trim);

    // 4. Stort mønstret gulvtæppe i midten
    addBox(v, c, -9.5, 0.01, -7.5, 9.5, 0.03, 7.5, 0.82, 0.68, 0.30); // Guldkant
    addBox(v, c, -9.0, 0.02, -7.0, 9.0, 0.05, 7.0, 0.62, 0.14, 0.16); // Rødt tæppe
    addBox(v, c, -7.8, 0.03, -5.8, 7.8, 0.06, 5.8, 0.50, 0.10, 0.12); // Indre mønster

    // 5. To detaljerede vinduer med gardiner på nordvæggen
    function addWindow(wx) {
        const wz = -S + 0.05;
        addBox(v, c, wx - 2.8, 1.8, wz, wx + 2.8, 5.2, wz + 0.15, 0.98, 0.98, 0.98); // Ramme
        addBox(v, c, wx - 2.6, 2.0, wz + 0.05, wx + 2.6, 5.0, wz + 0.16, 0.52, 0.80, 0.98); // Himmel
        addBox(v, c, wx - 3.0, 1.65, wz, wx + 3.0, 1.85, wz + 0.4, 0.96, 0.96, 0.96); // Vindueskarm
        // Sprosser
        addBox(v, c, wx - 0.08, 2.0, wz + 0.06, wx + 0.08, 5.0, wz + 0.18, 0.98, 0.98, 0.98);
        addBox(v, c, wx - 2.6, 3.45, wz + 0.06, wx + 2.6, 3.58, wz + 0.18, 0.98, 0.98, 0.98);
        // Gardiner på hver side
        addBox(v, c, wx - 3.6, 1.2, wz + 0.1, wx - 2.6, 5.5, wz + 0.45, 0.25, 0.32, 0.45);
        addBox(v, c, wx + 2.6, 1.2, wz + 0.1, wx + 3.6, 5.5, wz + 0.45, 0.25, 0.32, 0.45);
    }
    addWindow(-7.5);
    addWindow(7.5);

    // 6. Dobbeltseng + sengebord med lampe (Nord-vest hjørne)
    addBox(v, c, -19.5, 0, -19.5, -13.0, 0.65, -11.5, 0.35, 0.20, 0.10); // Sengeramme
    addBox(v, c, -19.5, 0, -19.5, -13.0, 2.4, -19.1, 0.35, 0.20, 0.10);  // Sengegavl
    addBox(v, c, -19.2, 0.65, -19.0, -13.3, 1.05, -11.8, 0.96, 0.96, 0.96); // Madras
    addBox(v, c, -19.25, 0.68, -16.5, -13.25, 1.12, -11.7, 0.20, 0.40, 0.65); // Blå dyne
    addBox(v, c, -18.8, 1.05, -18.8, -16.5, 1.3, -17.4, 0.98, 0.98, 0.98); // Pude 1
    addBox(v, c, -16.0, 1.05, -18.8, -13.7, 1.3, -17.4, 0.98, 0.98, 0.98); // Pude 2

    // Sengebord + natlampe
    addBox(v, c, -12.6, 0, -19.5, -10.8, 1.1, -17.8, 0.38, 0.22, 0.11);
    addBox(v, c, -11.9, 1.1, -18.8, -11.5, 1.5, -18.4, 0.7, 0.6, 0.3); // Lampefod
    addBox(v, c, -12.2, 1.5, -19.1, -11.2, 2.0, -18.1, 1.0, 0.92, 0.70); // Skærm

    // 7. Stort klædeskab med spejl (Østvæg)
    addBox(v, c, 17.3, 0, -9, 19.8, 5.4, -1, 0.45, 0.28, 0.14);
    addBox(v, c, 17.22, 0.2, -8.8, 17.3, 5.2, -5.1, 0.52, 0.33, 0.17); // Venstre låge
    addBox(v, c, 17.22, 0.2, -4.9, 17.3, 5.2, -1.2, 0.52, 0.33, 0.17); // Højre låge
    addBox(v, c, 17.18, 1.0, -4.4, 17.22, 4.6, -1.7, 0.75, 0.88, 0.95); // Spejl på lågen
    addBox(v, c, 17.12, 2.4, -5.4, 17.22, 3.0, -5.3, 0.85, 0.75, 0.30); // Håndtag

    // 8. Skrivebord og stol (Syd-vest hjørne) + Bogreol (Syd-øst)
    addBox(v, c, -19.5, 1.4, 12.0, -16.0, 1.55, 18.5, 0.42, 0.26, 0.13); // Bordplade
    addBox(v, c, -19.4, 0, 12.1, -19.1, 1.4, 12.4, 0.2, 0.2, 0.2); // Ben
    addBox(v, c, -16.4, 0, 12.1, -16.1, 1.4, 12.4, 0.2, 0.2, 0.2);
    addBox(v, c, -19.4, 0, 18.1, -19.1, 1.4, 18.4, 0.2, 0.2, 0.2);
    addBox(v, c, -16.4, 0, 18.1, -16.1, 1.4, 18.4, 0.2, 0.2, 0.2);
    // Kontorstol
    addBox(v, c, -15.4, 0.8, 14.4, -13.8, 0.95, 16.0, 0.2, 0.2, 0.25);
    addBox(v, c, -14.1, 0.95, 14.4, -13.8, 2.1, 16.0, 0.2, 0.2, 0.25);
    addBox(v, c, -14.7, 0, 15.1, -14.5, 0.8, 15.3, 0.15, 0.15, 0.15);

    // 9. Maleri på vestvæggen og dør på sydvæggen
    addBox(v, c, -S + 0.05, 2.4, -3.5, -S + 0.18, 4.6, 3.5, 0.78, 0.62, 0.22); // Guldramme
    addBox(v, c, -S + 0.08, 2.6, -3.3, -S + 0.20, 4.4, 3.3, 0.20, 0.45, 0.35); // Landskabsmaleri

    // Hoveddør på sydvæggen
    addBox(v, c, -2.2, 0, S - 0.15, 2.2, 4.5, S - 0.05, 0.98, 0.98, 0.98); // Dørkarm
    addBox(v, c, -2.0, 0, S - 0.22, 2.0, 4.3, S - 0.10, 0.48, 0.30, 0.16); // Trædør
    addBox(v, c, 1.4, 2.0, S - 0.35, 1.7, 2.15, S - 0.22, 0.85, 0.75, 0.30); // Dørhåndtag

    return { vertices: v, colors: c };
}
