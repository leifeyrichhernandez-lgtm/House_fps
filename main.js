import * as THREE from 'three';

// --- SPIL TILSTAND ---
let health = 100;
let ammo = 6;
const maxAmmo = 6;
let isReloading = false;
let wave = 1;
let kills = 0;
let isGameOver = false;
let isLocked = false;

// --- SCENE, KAMERA & RENDERER ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050608);
scene.fog = new THREE.FogExp2(0x050608, 0.065);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.7, 0);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- LYS (Svagt månelys + Lommelygte + Mundingsglimt) ---
const ambientLight = new THREE.AmbientLight(0x1a2233, 0.6);
scene.add(ambientLight);

const flashlight = new THREE.SpotLight(0xfffaed, 25, 35, Math.PI / 5, 0.4, 1);
flashlight.position.set(0.2, -0.1, 0);
flashlight.target.position.set(0, 0, -10);
camera.add(flashlight);
camera.add(flashlight.target);

const muzzleFlash = new THREE.PointLight(0xffaa33, 0, 12);
muzzleFlash.position.set(0.3, -0.2, -1.2);
camera.add(muzzleFlash);

scene.add(camera);

// --- BANE (Gulv og Søjler) ---
const floorGeo = new THREE.PlaneGeometry(100, 100);
const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1a, roughness: 0.9 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const obstacles = [];
const pillarGeo = new THREE.BoxGeometry(1.5, 5, 1.5);
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.8 });

for (let i = 0; i < 24; i++) {
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  let x = (Math.random() - 0.5) * 70;
  let z = (Math.random() - 0.5) * 70;
  if (Math.hypot(x, z) < 8) x += 12; // Hold midten fri ved start
  pillar.position.set(x, 2.5, z);
  scene.add(pillar);
  obstacles.push(pillar);
}

// --- 3D REVOLVER MODEL ---
const gunGroup = new THREE.Group();
const metalMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8, roughness: 0.3 });
const gripMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.8 });

const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.45), metalMat);
barrel.position.set(0, 0.04, -0.2);

const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), metalMat);
cylinder.rotation.x = Math.PI / 2;
cylinder.position.set(0, 0.02, -0.02);

const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.09), gripMat);
grip.position.set(0, -0.09, 0.06);
grip.rotation.x = 0.25;

gunGroup.add(barrel, cylinder, grip);
gunGroup.position.set(0.32, -0.28, -0.5);
camera.add(gunGroup);

let gunRecoil = 0;

// --- ZOMBIER ---
const zombies = [];
const zombieTargets = []; // Alle hitboxes til raycasting

function spawnZombie() {
  const group = new THREE.Group();

  // Krop
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2e4a32 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 0.4), bodyMat);
  body.position.y = 0.65;
  body.userData = { type: 'body', parentGroup: group };

  // Hoved (Headshot hitbox)
  const headMat = new THREE.MeshStandardMaterial({ color: 0x5c7a58 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), headMat);
  head.position.y = 1.55;
  head.userData = { type: 'head', parentGroup: group };

  // Øjne der lyser svagt i mørket
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.05), eyeMat);
  eyeL.position.set(-0.1, 1.58, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.1;

  group.add(body, head, eyeL, eyeR);

  // Spawn i en cirkel omkring spilleren i mørket
  const angle = Math.random() * Math.PI * 2;
  const dist = 22 + Math.random() * 15;
  group.position.set(
    camera.position.x + Math.cos(angle) * dist,
    0,
    camera.position.z + Math.sin(angle) * dist
  );

  group.userData = {
    hp: 100,
    speed: 2.2 + Math.random() * (0.4 + wave * 0.15),
    attackCooldown: 0
  };

  scene.add(group);
  zombies.push(group);
  zombieTargets.push(body, head);
}

function startWave(waveNum) {
  document.getElementById('wave-display').innerText = `BØLGE: ${waveNum}`;
  const count = 4 + waveNum * 2;
  for (let i = 0; i < count; i++) {
    spawnZombie();
  }
}

// --- STYRING & POINTER LOCK ---
const keys = {};
document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && !isReloading && ammo < maxAmmo && isLocked) reload();
});
document.addEventListener('keyup', (e) => (keys[e.code] = false));

const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', () => {
  if (isGameOver) location.reload();
  document.body.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  isLocked = document.pointerLockElement === document.body;
  overlay.style.display = isLocked ? 'none' : 'flex';
});

document.addEventListener('mousemove', (e) => {
  if (!isLocked) return;
  camera.rotation.y -= e.movementX * 0.0022;
  camera.rotation.x -= e.movementY * 0.0022;
  camera.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, camera.rotation.x));
});

// --- SKYD & RELOAD ---
const raycaster = new THREE.Raycaster();

function updateHUD() {
  document.getElementById('health-display').innerText = `LIV: ${Math.max(0, health)}`;
  document.getElementById('ammo-display').innerText = isReloading ? 'RELOADER...' : `AMMO: ${ammo} / ${maxAmmo}`;
  document.getElementById('score-display').innerText = `DRAB: ${kills}`;
  document.getElementById('reload-hint').style.display = ammo === 0 && !isReloading ? 'block' : 'none';
}

function reload() {
  isReloading = true;
  updateHUD();
  gunGroup.rotation.z = -0.8; // Vip våbnet til siden
  setTimeout(() => {
    ammo = maxAmmo;
    isReloading = false;
    gunGroup.rotation.z = 0;
    updateHUD();
  }, 1100);
}

function showHitmarker() {
  const hm = document.getElementById('hitmarker');
  hm.style.opacity = '1';
  setTimeout(() => (hm.style.opacity = '0'), 120);
}

document.addEventListener('mousedown', (e) => {
  if (!isLocked || e.button !== 0 || isReloading || isGameOver) return;
  if (ammo <= 0) {
    document.getElementById('reload-hint').style.display = 'block';
    return;
  }

  ammo--;
  gunRecoil = 0.25;
  muzzleFlash.intensity = 15;
  setTimeout(() => (muzzleFlash.intensity = 0), 60);
  updateHUD();

  // Skyd stråle fra midten af skærmen
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(zombieTargets);

  if (hits.length > 0) {
    const hitObj = hits[0].object;
    const zombie = hitObj.userData.parentGroup;
    const damage = hitObj.userData.type === 'head' ? 100 : 50;

    zombie.userData.hp -= damage;
    showHitmarker();

    // Skub zombien lidt baglæns ved træf
    const pushDir = new THREE.Vector3().subVectors(zombie.position, camera.position).normalize();
    zombie.position.addScaledVector(pushDir, 0.5);

    if (zombie.userData.hp <= 0) {
      kills++;
      updateHUD();
      scene.remove(zombie);
      const idx = zombies.indexOf(zombie);
      if (idx > -1) zombies.splice(idx, 1);

      // Fjern hitboxes
      zombie.children.forEach((child) => {
        const tIdx = zombieTargets.indexOf(child);
        if (tIdx > -1) zombieTargets.splice(tIdx, 1);
      });

      if (zombies.length === 0) {
        wave++;
        setTimeout(() => startWave(wave), 1500);
      }
    }
  }
});

// --- GAME LOOP ---
const clock = new THREE.Clock();
startWave(wave);
updateHUD();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (isLocked && !isGameOver) {
    // Spiller bevægelse (WASD)
    const speed = 6.5;
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);

    if (keys['KeyW']) camera.position.addScaledVector(forward, speed * dt);
    if (keys['KeyS']) camera.position.addScaledVector(forward, -speed * dt);
    if (keys['KeyA']) camera.position.addScaledVector(right, -speed * dt);
    if (keys['KeyD']) camera.position.addScaledVector(right, speed * dt);

    // Hold spiller inden for banen
    camera.position.x = Math.max(-45, Math.min(45, camera.position.x));
    camera.position.z = Math.max(-45, Math.min(45, camera.position.z));

    // Rekyl animation tilbage til normal
    if (gunRecoil > 0) {
      gunRecoil = Math.max(0, gunRecoil - dt * 1.5);
      gunGroup.rotation.x = gunRecoil;
      gunGroup.position.z = -0.5 + gunRecoil * 0.2;
    }

    // Opdater zombier
    for (const z of zombies) {
      const toPlayer = new THREE.Vector3(
        camera.position.x - z.position.x,
        0,
        camera.position.z - z.position.z
      );
      const dist = toPlayer.length();
      toPlayer.normalize();

      z.lookAt(camera.position.x, 0, camera.position.z);

      if (dist > 1.3) {
        z.position.addScaledVector(toPlayer, z.userData.speed * dt);
      } else {
        // Zombie angriber
        z.userData.attackCooldown -= dt;
        if (z.userData.attackCooldown <= 0) {
          health -= 20;
          z.userData.attackCooldown = 1.0;
          updateHUD();

          if (health <= 0) {
            isGameOver = true;
            document.exitPointerLock();
            document.getElementById('overlay-title').innerText = 'DU DØDE';
            document.getElementById('overlay-desc').innerText = `Du nåede til bølge ${wave} og fik ${kills} drab.`;
            startBtn.innerText = 'PRØV IGEN';
            overlay.style.display = 'flex';
          }
        }
      }
    }
  }

  renderer.render(scene, camera);
}
