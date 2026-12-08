import { vec3Normalize, type Vec3 } from '../engine/math3d';
import { computeSignedVolume, MeshBuilder } from '../engine/meshBuilder';
import { ALL_SHADERS } from '../engine/shaders';
import { buildArenaMeshes } from '../engine/arenaGeometry';
import {
  buildBarrierFrameMesh,
  buildBossCrystalMesh,
  buildDesertSpireMesh,
  buildEnemyMesh,
  buildEnergyOrbMesh,
  buildGrappleAnchorMesh,
  buildGrenadeMesh,
  buildJumpPadMesh,
  buildMissileMesh,
  buildObjectiveNodeMesh,
  buildRiftPylonMesh,
  buildShrineMesh,
  buildSlotMachineMesh,
  buildSwordWaveMesh,
  buildUpgradeStationMesh,
  buildVaultCoinMesh,
  buildVaultPortalMesh,
} from '../engine/enemyGeometry';
import {
  buildGunLeftHandMesh,
  buildGunLeftOpenHandMesh,
  buildGunRightHandMesh,
  buildKnifeRightHandMesh,
} from '../engine/handGeometry';
import { buildKnifeMesh, KNIFE_SKINS } from '../engine/knifeGeometry';
import { buildThrownWeaponMesh, buildWeaponMesh } from '../engine/weaponGeometry';
import {
  CITADEL_DECK_Y,
  getArenaConfig,
  JUMP_PAD_SPOTS,
  PLATFORM_Y,
  PLAYER_EYE_PRONE,
  PLAYER_HEIGHT,
  PLAYER_HEIGHT_PRONE,
  PLAYER_RADIUS,
  setActiveArena,
} from './arenaLayout';
import { computeElementalMultiplier, FpsGameEngine } from './fpsEngine';
import { JIAHAO_VOICE_BASE64, type JiahaoVoiceKey } from './jiahaoVoices';
import {
  CAMPAIGN_STAGES,
  createJiahaoAwm,
  createNamedLegendaryWeapon,
  createSeededRng,
  createWeapon,
  DEFAULT_CROSSHAIR_PREFS,
  ELEMENT_TABLE,
  MANUFACTURER_STYLES,
  NAMED_LEGENDARIES,
  RARITY_TABLE,
  STYLE_RANK_META,
  STYLE_RANK_ORDER,
} from './lootGenerator';
import { getMusicTrackScore, MUSIC_TRACK_LIST } from './musicTracks';
import {
  raycastCombatShot,
  raycastWorldGeometry,
  resolveHorizontalCollision,
  sampleSupportHeight,
} from './physics3d';
import { FpsSoundSynth } from './soundSynth';
import type { ArenaId, EnemyKind } from './types';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Verification failed: ${message}`);
  }
}

export interface VerificationReport {
  passed: string[];
}

export function runHeadlessVerification(): VerificationReport {
  const passed: string[] = [];

  // 1. 3D Ramp Height Continuity, Ramp Flank Wall Push-Out, Pillar Collision & Destructible Crate Sync
  {
    const hExactToe = sampleSupportHeight(-21.5, 16.78, 0, 0);
    const hToe = sampleSupportHeight(-21.5, 16.75, 0, PLAYER_RADIUS);
    const hMid = sampleSupportHeight(-21.5, 13.4, 1.2, PLAYER_RADIUS);
    const hTop = sampleSupportHeight(-21.5, 10.05, 2.5, PLAYER_RADIUS);
    assert(hExactToe < 0.03, `Exact ramp toe point expected < 0.03, got ${hExactToe}`);
    assert(hToe > 0 && hToe < 0.25, `Cylinder ramp toe height expected (0, 0.25), got ${hToe}`);
    assert(hMid > 1.0 && hMid < 1.65 && hToe < hMid && hMid < hTop, `Ramp mid height expected monotonic 1.0..1.65, got ${hMid}`);
    assert(Math.abs(hTop - PLATFORM_Y) < 0.12, `Ramp top height expected ~${PLATFORM_Y}, got ${hTop}`);

    // Approaching tall flank of ramp-w-s at ground level (y=0) must NOT snap onto ramp & must push horizontally out!
    const groundAtFlank = sampleSupportHeight(-19.5, 10.6, 0, PLAYER_RADIUS);
    assert(groundAtFlank === 0, `Ground actor next to tall ramp flank snapped to ${groundAtFlank}`);
    const pushedFlank = resolveHorizontalCollision(-19.1, 0, 10.8, PLAYER_RADIUS, PLAYER_HEIGHT, []);
    assert(
      pushedFlank.x >= -19.2 + PLAYER_RADIUS - 0.01,
      `Ramp flank collision failed to push actor outside x=-19.2: got x=${pushedFlank.x}`
    );

    // Pillar NW collision push-out (pillar-nw spans x: -12.1..-8.9, z: -12.1..-8.9)
    const pushedPillar = resolveHorizontalCollision(-10.5, 0, -8.8, PLAYER_RADIUS, PLAYER_HEIGHT, []);
    assert(
      pushedPillar.z >= -8.9 + PLAYER_RADIUS - 0.01,
      `Pillar collision push-out failed: z=${pushedPillar.z}`
    );

    // Live vs destroyed supply crate collision sync
    const liveCrate = { id: 1, x: 0, y: 0, z: 5, halfSize: 0.68, height: 1.06, hp: 55, maxHp: 55, flash: 0 };
    const blocked = resolveHorizontalCollision(0, 0, 5.9, PLAYER_RADIUS, PLAYER_HEIGHT, [liveCrate]);
    assert(blocked.z >= 5 + 0.68 + PLAYER_RADIUS - 0.01, 'Live crate should block player horizontally');
    const brokenCrate = { ...liveCrate, hp: 0 };
    const unblocked = resolveHorizontalCollision(0, 0, 5.9, PLAYER_RADIUS, PLAYER_HEIGHT, [brokenCrate]);
    assert(Math.abs(unblocked.z - 5.9) < 0.01, 'Destroyed crate left invisible ghost collider');
    passed.push('1. 3D ramp continuity, ramp side-wall push-out, pillar collision & destructible crate sync');
  }

  // 2. 3D Raycast Wall Occlusion, Ground Plane & Swept Enemy Projectile Parapet Blocking
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    // Place enemy behind pillar-nw (-12.1..-8.9, -12.1..-8.9) from origin (0, 1.66, 0)
    engine.spawnEnemy('trooper', [-14.5, 0, -14.5]);
    const dirToHidden = vec3Normalize([-14.5, 0, -14.5]);
    const occluded = raycastCombatShot([0, 1.66, 0], dirToHidden, 80, engine.enemies, []);
    assert(occluded.enemyHits.length === 0, 'Shot pierced solid pillar-nw to hit hidden enemy');
    assert(occluded.wallDist < 15, `Expected pillar wall hit < 15m, got ${occluded.wallDist}`);

    // Dais top hit at origin (y=0.65 -> dist=1.35) & open ground plane hit at z=20 (y=0 -> dist=2.0)
    const daisRay = raycastWorldGeometry([0, 2.0, 0], [0, -1, 0], 50);
    assert(daisRay.hit && Math.abs(daisRay.dist - 1.35) < 0.05, `Central dais raycast mismatch: ${daisRay.dist}`);
    const downRay = raycastWorldGeometry([0, 2.0, 20], [0, -1, 0], 50);
    assert(downRay.hit && Math.abs(downRay.dist - 2.0) < 0.05, `Ground plane raycast mismatch: ${downRay.dist}`);

    // Swept projectile against 1.05m West platform parapet (para-w-n: x -17.3..-16.5, y 2.6..3.65, z -9.5..-2.4)
    const parapetHit = raycastWorldGeometry([-15.0, 3.1, -6.0], [-1, 0, 0], 4.0);
    assert(parapetHit.hit && parapetHit.dist < 1.6, 'Swept ray failed to block projectile at 1.05m parapet');
    passed.push('2. 3D raycast wall occlusion, ground plane hit & swept parapet blocking');
  }

  // 3. Independent Head Weakpoint Hitbox Priority (Ground Trooper + Flying Drone)
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    const trooper = engine.spawnEnemy('trooper', [0, 0, -10]);
    const headOrigin: Vec3 = [0, trooper.headOffsetY, 0];
    const headShot = raycastCombatShot(headOrigin, [0, 0, -1], 50, engine.enemies, []);
    assert(
      headShot.enemyHits.length === 1 && headShot.enemyHits[0].isHeadshot,
      'Direct head-level ray must trigger isHeadshot === true'
    );

    const bodyShot = raycastCombatShot([0, 1.0, 0], [0, 0, -1], 50, engine.enemies, []);
    assert(
      bodyShot.enemyHits.length === 1 && !bodyShot.enemyHits[0].isHeadshot,
      'Torso-level ray must register non-headshot body hit'
    );

    const drone = engine.spawnEnemy('drone', [3, 2.8, -10]);
    const droneAim = vec3Normalize([3, drone.y + drone.headOffsetY - 1.66, -10]);
    const droneHit = raycastCombatShot([0, 1.66, 0], droneAim, 50, engine.enemies, []);
    assert(
      droneHit.enemyHits.length === 1 && droneHit.enemyHits[0].enemy.id === drone.id && droneHit.enemyHits[0].isHeadshot,
      'Aerial drone core weakpoint hit failed'
    );
    passed.push('3. Independent head weakpoint hitbox priority (trooper + aerial drone)');
  }

  // 4. Elemental Multipliers Verification
  {
    assert(computeElementalMultiplier('shock', 'shield') === 2.2, 'Shock vs Shield must be 2.2x');
    assert(computeElementalMultiplier('corrosive', 'armor') === 2.0, 'Corrosive vs Armor must be 2.0x');
    assert(computeElementalMultiplier('incendiary', 'flesh') === 2.0, 'Incendiary vs Flesh must be 2.0x');
    assert(ELEMENT_TABLE.cryo.critBonus === 0.25, 'Cryo crit bonus must be +0.25');
    passed.push('4. BL4 5-element multiplier matrix');
  }

  // 5. Pitfall #1: Multi-Kill Snapshot Traversal & Idempotent Kill Guard (Nova + Drone Chain Explosion)
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    const kinds: EnemyKind[] = ['raider', 'raider', 'trooper', 'drone', 'drone', 'raider'];
    for (let i = 0; i < kinds.length; i++) {
      const e = engine.spawnEnemy(kinds[i], [engine.playerX + (i - 2.5) * 1.1, 0, engine.playerZ - 3.5]);
      e.shield = 10;
      e.armor = 10;
      e.flesh = 10;
    }
    engine.triggerOrbitalNova();
    assert(engine.enemies.length === 0, `Expected all 6 enemies cleared by Nova, left=${engine.enemies.length}`);
    assert(engine.kills === 6, `Expected exact 6 kills without double-counting, got ${engine.kills}`);
    passed.push('5. Pitfall #1: Multi-kill snapshot traversal & idempotent kill count');
  }

  // 6. Pitfall #2: Kamikaze Drone Self-Destruct Isolation (No free Second Wind, no kills)
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.invulnTimer = 0;
    engine.enterFightForYourLife();
    const drone = engine.spawnEnemy('drone', [engine.playerX, 1.2, engine.playerZ - 0.5]);
    engine.detonateKamikazeDrone(drone);
    assert(engine.kills === 0, `Drone self-destruct wrongly incremented kills to ${engine.kills}`);
    assert(engine.ffylActive === true, 'Drone self-destruct wrongly awarded free Second Wind revival');
    assert(engine.enemies.length === 0, 'Detonated drone was not removed');
    passed.push('6. Pitfall #2: Kamikaze drone self-destruct isolation (no free Second Wind or kill)');
  }

  // 7. Pitfall #3: baseMagSize Immutability across quick-hands + 10x repeated E-key swaps
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.phase = 'upgrade';
    engine.applyUpgrade('quick-hands'); // magMult = 1.35
    const w0Base = engine.weapons[0].baseMagSize;
    const expectedW0 = Math.round(w0Base * engine.mods.magMult);
    assert(engine.weapons[0].magSize === expectedW0, `quick-hands magSize mismatch: ${engine.weapons[0].magSize} vs ${expectedW0}`);

    const loot = engine.dropLootAt(engine.playerX, engine.playerZ - 1.5, 2, 'legendary');
    loot.y = engine.playerY;
    const wLootBase = loot.weapon.baseMagSize;
    const expectedLootMag = Math.round(wLootBase * engine.mods.magMult);

    for (let i = 0; i < 10; i++) {
      // Position dropped loot right in front of player so findInspectedLoot picks it cleanly
      const latest = engine.loots[engine.loots.length - 1];
      latest.x = engine.playerX;
      latest.y = engine.playerY;
      latest.z = engine.playerZ - 1.4;
      const swapped = engine.pickupInspectedLoot();
      assert(swapped, `Swap iteration ${i} failed to pick up loot`);
      const eq = engine.getActiveWeapon()!;
      const targetExp = Math.round(eq.baseMagSize * engine.mods.magMult);
      assert(
        eq.magSize === targetExp && (targetExp === expectedW0 || targetExp === expectedLootMag),
        `Swap #${i} compounded magSize: got ${eq.magSize}, expected ${targetExp}`
      );
      const dropped = engine.loots[engine.loots.length - 1].weapon;
      assert(
        dropped.magSize === dropped.baseMagSize,
        `Dropped weapon did not restore unscaled baseMagSize (${dropped.magSize} vs ${dropped.baseMagSize})`
      );
    }
    passed.push('7. Pitfall #3: baseMagSize idempotency across quick-hands & 10x repeated E swaps');
  }

  // 8. Pitfall #4: Wave Clear Instant Enemy-Bullet Purge & Instant FFYL Exit (<1.15s left!)
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.enemyProjectiles.push({
      id: 999,
      x: 0,
      y: 1.5,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 10,
      radius: 0.25,
      damage: 20,
      rgb: [1, 0, 0],
      life: 3,
      maxLife: 3,
    });
    engine.enterFightForYourLife();
    engine.ffylTimeLeft = 0.35; // Less than 1.15s waveClearDelay!

    engine.step(0.05);
    assert(engine.enemyProjectiles.length === 0, 'Wave clear did not immediately purge lingering enemy projectiles');
    assert(engine.ffylActive === false, 'Wave clear did not immediately exit FFYL on clearing tick');

    for (let i = 0; i < 30; i++) {
      engine.step(0.05);
    }
    assert(engine.phase === 'upgrade', `Expected phase === "upgrade" after wave clear, got "${engine.phase}"`);
    passed.push('8. Pitfall #4: Wave-clear immediate enemy-bullet purge & <1.15s FFYL safe exit');
  }

  // 9. MeshBuilder Outward-Normal Signed Volume Proof + All Geometry Builders Smoke Check
  {
    const testVol = (label: string, fn: (mb: MeshBuilder) => void) => {
      const mb = new MeshBuilder();
      fn(mb);
      const v = computeSignedVolume(mb.build());
      assert(v > 0.001, `MeshBuilder primitive ${label} has non-positive signed volume: ${v}`);
    };
    testVol('box', (mb) => mb.addBox(2, 3, 4, [1, 1, 1]));
    testVol('chamferBeamX', (mb) => mb.addChamferBeamX(2, 1, 1, 0.2, [1, 1, 1]));
    testVol('cylinderX', (mb) => mb.addCylinder(0.5, 0.5, 2, 10, 'x', [1, 1, 1]));
    testVol('cylinderY', (mb) => mb.addCylinder(0.5, 0.5, 2, 10, 'y', [1, 1, 1]));
    testVol('cylinderZ', (mb) => mb.addCylinder(0.5, 0.5, 2, 10, 'z', [1, 1, 1]));
    testVol('rampWedge', (mb) => mb.addRampWedge(-2, 2, -3, 3, 'z', 0, 2.6, 1, [1, 1, 1]));
    testVol('octahedron', (mb) => mb.addOctahedron(1.0, [1, 1, 1]));

    // Smoke-build arena (both themes), all 5 enemy kinds, and all 5 weapon barrels (including seeker)
    const arenaMocha = buildArenaMeshes('mocha');
    const arenaLight = buildArenaMeshes('light');
    assert(arenaMocha.archMesh.vertexCount > 100 && arenaMocha.propsMesh.vertexCount > 100, 'Arena mocha mesh empty');
    assert(arenaLight.archMesh.vertexCount > 100, 'Arena light mesh empty');
    for (const k of ['raider', 'trooper', 'loader', 'drone', 'boss'] as const) {
      assert(buildEnemyMesh(k, true).vertexCount > 30, `Enemy mesh ${k} empty`);
    }
    for (const arch of ['carbine', 'twin', 'rail', 'scatter', 'seeker', 'sidearm'] as const) {
      const wLeg = createWeapon({ wave: 5, archetype: arch, rarity: 'legendary' });
      const wRare = createWeapon({ wave: 1, archetype: arch, rarity: 'rare' });
      assert(buildWeaponMesh(wLeg).mesh.vertexCount > 100, `Weapon mesh ${arch} (vault) empty`);
      assert(buildWeaponMesh(wRare).mesh.vertexCount > 100, `Weapon mesh ${arch} (std optic) empty`);
    }
    passed.push('9. MeshBuilder outward-normal signed volumes (> 0) & arena/enemy/weapon geometry smoke check');
  }

  // 10. Static GLSL smoothstep(lo, hi, x) Strict lo < hi Audit
  {
    const re = /smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g;
    let checked = 0;
    for (const sh of ALL_SHADERS) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(sh.source)) !== null) {
        const lo = Number(m[1]);
        const hi = Number(m[2]);
        checked += 1;
        assert(lo < hi, `GLSL ${sh.name} violates smoothstep(lo < hi): smoothstep(${lo}, ${hi}, ...)`);
      }
    }
    assert(checked >= 12, `Expected >= 12 smoothstep calls audited, found ${checked}`);
    passed.push(`10. GLSL ES 3.00 smoothstep(lo < hi) static audit (${checked} calls verified)`);
  }

  // 11. 6-Skin 3D Knife Geometry + Tediore/Maliwan & Thrown Weapon Outward Signed Volumes
  {
    assert(KNIFE_SKINS.length === 6, `Expected 6 knife skins, got ${KNIFE_SKINS.length}`);
    for (const skin of KNIFE_SKINS) {
      const mesh = buildKnifeMesh(skin.id);
      assert(mesh.vertexCount > 60, `Knife mesh ${skin.id} too sparse: ${mesh.vertexCount}`);
      const vol = computeSignedVolume(mesh);
      assert(vol > 0.0005, `Knife mesh ${skin.id} has non-positive signed volume: ${vol}`);
    }
    const tedWpn = createWeapon({ wave: 2, manufacturer: 'tediore', archetype: 'carbine', element: 'incendiary' });
    const malWpn = createWeapon({ wave: 2, manufacturer: 'maliwan', archetype: 'scatter', element: 'shock', altElement: 'corrosive' });
    assert(buildWeaponMesh(tedWpn).mesh.vertexCount > 100, 'Tediore weapon mesh empty');
    assert(buildWeaponMesh(malWpn).mesh.vertexCount > 100, 'Maliwan weapon mesh empty');
    assert(malWpn.altElement === 'corrosive', 'Maliwan weapon missing distinct altElement');
    const thrownMesh = buildThrownWeaponMesh([1, 0.5, 0.1]);
    assert(computeSignedVolume(thrownMesh) > 0.001, 'Thrown Tediore weapon mesh non-positive signed volume');
    passed.push('11. 6x 3D knife skins, Tediore/Maliwan chassis & thrown ordnance signed volume proof');
  }

  // 12. 4th-Slot Melee Knife Attacks, Backstab/Crate Breach & Dual F-Key Inspect Cancel
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];

    // Gun inspect -> interrupted cleanly by firing
    assert(engine.triggerInspect() === true, 'Gun F-key inspect failed to trigger');
    assert(engine.getRenderState().viewModel.inspectKind === 'weapon', 'Expected weapon inspectKind');
    engine.fireActiveWeapon();
    assert(engine.getRenderState().viewModel.inspectKind === 'none', 'Firing did not cancel gun inspect immediately');

    // Switch to 4th knife slot and step through swap midpoint
    engine.switchSlot(3);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    assert(engine.isKnifeActive() === true, 'Failed to equip 4th melee knife slot');

    // Verify knife +14% move speed bonus exceeds base gun moveSpeed under forward input
    engine.enemies = [engine.spawnEnemy('raider', [0, 0, -28])];
    const kKeys = (engine as unknown as { keys: Set<string> }).keys;
    kKeys.add('KeyW');
    for (let i = 0; i < 14; i++) engine.step(0.05);
    const knifeSpeed = Math.hypot(engine.playerVx, engine.playerVz);
    kKeys.clear();
    assert(
      knifeSpeed > engine.moveSpeed * 1.08,
      `Expected knife move speed > ${(engine.moveSpeed * 1.08).toFixed(2)}, got ${knifeSpeed.toFixed(2)}`
    );
    engine.enemies = [];

    // Cycle knife skins (immediately showcases skin) & verify explicit F-key re-trigger
    const nextSkin = engine.cycleKnifeSkin();
    assert(engine.knifeSkin === nextSkin, 'Knife skin cycle did not update active skin');
    assert(engine.getRenderState().viewModel.inspectKind === nextSkin, 'Knife skin cycle did not start inspect showcase');
    assert(engine.triggerInspect() === true, 'Knife F-key inspect failed to re-trigger');
    assert(engine.getRenderState().viewModel.inspectKind === nextSkin, 'Knife inspectKind mismatch');

    // Real stepped flanking backstab: enemy starts facing away, player steps behind it (finite turn speed keeps back open!)
    const raider = engine.spawnEnemy('raider', [engine.playerX, engine.playerY, engine.playerZ - 2.3]);
    raider.yaw = Math.PI; // facing -Z (away from player)
    raider.flesh = 50;
    engine.floatingTexts = [];
    // Advance real physics frames (0.15s) to prove enemy does NOT 180-snap instantaneously
    for (let i = 0; i < 3; i++) engine.step(0.05);
    const swung = engine.triggerMeleeAttack(true);
    assert(swung === true, 'Heavy melee stab failed to execute');
    assert(engine.getRenderState().viewModel.inspectKind === 'none', 'Melee stab did not cancel knife inspect');
    assert(engine.enemies.length === 0 && engine.kills === 1, 'Heavy melee backstab did not eliminate close raider');
    assert(
      engine.floatingTexts.some((ft) => ft.text.includes('BACKSTAB')),
      'Stepped flank heavy stab failed to trigger genuine BACKSTAB crit'
    );
    assert(engine.getRenderState().hitMarkerKill === true, 'Kill hitmarker flag not set on melee elimination');

    // Verify lastGunSlot alignment when switching from slot 2 (idx=1) -> knife slot 4 (idx=3) & pressing E
    engine.switchSlot(1);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.switchSlot(3);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const hudWithKnife = engine.buildHudSnapshot();
    assert(hudWithKnife.isKnifeActive && hudWithKnife.lastGunSlot === 1, `Expected lastGunSlot === 1 while holding knife, got ${hudWithKnife.lastGunSlot}`);
    const origSlot0Id = engine.weapons[0].id;
    const dropped = engine.dropLootAt(engine.playerX, engine.playerZ - 1.3, 2, 'epic');
    dropped.x = engine.playerX;
    dropped.y = engine.playerY;
    dropped.z = engine.playerZ - 1.3;
    const replaced = engine.pickupInspectedLoot();
    assert(
      replaced && engine.weapons[1].id === dropped.weapon.id && engine.weapons[0].id === origSlot0Id && engine.activeSlot === 1,
      'E pickup while holding knife did not replace lastGunSlot (slot 2) cleanly'
    );
    passed.push('12. 4th-slot knife attacks, stepped backstab crit, lastGunSlot E-swap, skin cycling & F-key inspect cancel');
  }

  // 13. Tediore Reload-Throw Explosion (baseMagSize safe + multi-kill) & Maliwan C-Key Dual Element Swap
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('titan'); // Slot 2 is Tediore carbine
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.switchSlot(2);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const ted = engine.getActiveWeapon()!;
    assert(ted.manufacturer === 'tediore', `Expected Titan slot 2 to be Tediore, got ${ted.manufacturer}`);
    const origBaseMag = ted.baseMagSize;
    ted.ammo = Math.max(1, ted.magSize - 2);

    // Spawn 2 close low-HP enemies inside blast radius + 1 distant survivor so wave stays active through reload
    const e1 = engine.spawnEnemy('raider', [engine.playerX, engine.playerY, engine.playerZ - 4.0]);
    const e2 = engine.spawnEnemy('raider', [engine.playerX + 1.0, engine.playerY, engine.playerZ - 4.2]);
    const farSurvivor = engine.spawnEnemy('raider', [engine.playerX, engine.playerY, engine.playerZ - 26.0]);
    e1.flesh = 20;
    e2.flesh = 20;
    farSurvivor.flesh = 200;

    engine.startReload();
    assert(engine.thrownWeapons.length === 1, 'Tediore reload did not spawn thrown weapon projectile');
    for (let i = 0; i < 35; i++) engine.step(0.05);
    assert(engine.thrownWeapons.length === 0, 'Tediore thrown weapon never detonated');
    assert(
      engine.kills === 2 && engine.enemies.length === 1 && !farSurvivor.dead,
      `Tediore explosion expected 2 close kills + 1 distant survivor, got kills=${engine.kills}, left=${engine.enemies.length}`
    );
    assert(ted.baseMagSize === origBaseMag && ted.ammo === ted.magSize, 'Tediore reload mutated baseMagSize or failed to refill');

    // Maliwan dual-element swap on VEX slot 2
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.switchSlot(2);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const mal = engine.getActiveWeapon()!;
    assert(mal.manufacturer === 'maliwan' && Boolean(mal.altElement), 'Expected VEX slot 2 to be dual-element Maliwan');
    const firstEl = mal.element;
    const secondEl = mal.altElement!;
    assert(engine.toggleWeaponElement() === true, 'Maliwan C-key toggleWeaponElement failed');
    assert(mal.element === secondEl && mal.altElement === firstEl, 'Maliwan elements did not swap cleanly');
    passed.push('13. Tediore reload-throw multi-kill explosion & Maliwan C-key dual-element swap');
  }

  // 14. Shotgun Per-Shot Damage Aggregation, Target Damage Accumulator & Leaderboard Ordering
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('titan'); // Slot 0 is Jakobs 6-pellet scatter
    engine.enemies = [];
    engine.spawnQueue = [];
    for (let i = 0; i < 4; i++) engine.step(0.05);

    const boss = engine.spawnEnemy('boss', [engine.playerX, engine.playerY, engine.playerZ - 5.0]);
    engine.floatingTexts = [];
    engine.fireActiveWeapon();
    const dmgTextsAfter1 = engine.floatingTexts.filter((t) => t.kind === 'damage');
    assert(
      dmgTextsAfter1.length === 1 && (dmgTextsAfter1[0].pelletCount ?? 0) >= 2,
      `Expected 1 aggregated shotgun damage pop with >=2 pellets, got count=${dmgTextsAfter1.length}, pellets=${dmgTextsAfter1[0]?.pelletCount}`
    );

    // Fire a second shot to verify cumulative Σ target damage accumulator activates (hits >= 2)
    for (let i = 0; i < 12; i++) engine.step(0.05);
    engine.fireActiveWeapon();
    const accums = engine.getRenderState().targetDamageAccums;
    const bossAcc = accums.find((a) => a.enemyId === boss.id);
    assert(Boolean(bossAcc) && bossAcc!.hits >= 2 && bossAcc!.total > Number(dmgTextsAfter1[0].text), 'Target cumulative damage accumulator did not aggregate consecutive shots');

    // Leaderboard recording & descending sort check
    engine.score = 1500;
    const r1 = engine.recordRunToLeaderboard();
    engine.score = 4200;
    const r2 = engine.recordRunToLeaderboard();
    assert(r1 === 1 && r2 === 1 && engine.leaderboard[0].score === 4200 && engine.leaderboard[1].score === 1500, 'Leaderboard did not sort descending properly');
    passed.push('14. Shotgun per-shot damage aggregation, Σ cumulative tracker & leaderboard ranking');
  }

  // 15. Sprint (Shift), Crouch (Ctrl), Sprint+Crouch Slide, Slide-Jump Momentum & Custom Keybind Rebind/Swap
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [engine.spawnEnemy('raider', [0, 0, -28])];
    engine.spawnQueue = [];
    engine.mods.dashMines = true;
    const keys = (engine as unknown as { keys: Set<string> }).keys;

    // 15a. Sprint boost (KeyW + ShiftLeft)
    keys.add('KeyW');
    keys.add('ShiftLeft');
    for (let i = 0; i < 12; i++) engine.step(0.05);
    const sprintSpeed = Math.hypot(engine.playerVx, engine.playerVz);
    assert(
      engine.isSprinting && engine.getMovementStance() === 'sprint' && sprintSpeed > engine.moveSpeed * 1.3,
      `Sprint failed: isSprinting=${engine.isSprinting}, speed=${sprintSpeed.toFixed(2)}`
    );

    // 15b. Sprint + Crouch => Slide (press ControlLeft while sprinting)
    keys.add('ControlLeft');
    engine.step(0.05);
    engine.step(0.05);
    const slideSpeed = Math.hypot(engine.playerVx, engine.playerVz);
    assert(
      engine.isSliding && engine.getMovementStance() === 'slide' && slideSpeed > 16.0 && engine.eyeHeight < 1.35,
      `Sprint+Crouch slide failed: isSliding=${engine.isSliding}, speed=${slideSpeed.toFixed(2)}, eye=${engine.eyeHeight.toFixed(2)}`
    );
    assert(engine.mines.length === 1, 'Sprint+Crouch slide did not deploy dash-mines upgrade');

    // 15c. Slide + Jump => Slide-Jump airborne momentum preservation
    (engine as unknown as { jumpBufferTimer: number }).jumpBufferTimer = 0.14;
    engine.step(0.05);
    assert(
      !engine.isSliding && !engine.grounded && engine.getMovementStance() === 'slidejump',
      `Slide-jump did not launch cleanly: sliding=${engine.isSliding}, grounded=${engine.grounded}, stance=${engine.getMovementStance()}`
    );
    for (let i = 0; i < 4; i++) engine.step(0.05);
    const airCarrySpeed = Math.hypot(engine.playerVx, engine.playerVz);
    assert(
      !engine.grounded && airCarrySpeed > engine.moveSpeed * 1.55,
      `Slide-jump failed to preserve high airborne momentum: airCarrySpeed=${airCarrySpeed.toFixed(2)}`
    );

    // Land & settle, then verify stationary/walking Crouch (ControlLeft without sprint)
    keys.clear();
    for (let i = 0; i < 24; i++) engine.step(0.05);
    assert(engine.grounded, 'Player did not land after slide-jump');
    keys.add('KeyW');
    keys.add('ControlLeft');
    for (let i = 0; i < 12; i++) engine.step(0.05);
    const crouchSpeed = Math.hypot(engine.playerVx, engine.playerVz);
    assert(
      engine.isCrouching &&
        !engine.isSliding &&
        engine.getMovementStance() === 'crouch' &&
        engine.eyeHeight < 1.25 &&
        engine.getPlayerBodyHeight() < 1.35 &&
        crouchSpeed < engine.moveSpeed * 0.72,
      `Crouch failed: crouching=${engine.isCrouching}, eye=${engine.eyeHeight.toFixed(2)}, spd=${crouchSpeed.toFixed(2)}`
    );

    // 15d. Custom keybind rebind (Crouch -> KeyC auto-swaps switchElement -> ControlLeft), live activation & reset
    keys.clear();
    engine.step(0.05);
    engine.rebindKey('crouch', 'KeyC');
    assert(
      engine.controlPrefs.keybinds.crouch === 'KeyC' &&
        engine.controlPrefs.keybinds.switchElement === 'ControlLeft',
      'Rebinding crouch to KeyC did not auto-swap conflicting switchElement to ControlLeft'
    );
    keys.add('KeyC');
    for (let i = 0; i < 6; i++) engine.step(0.05);
    assert(engine.isCrouching === true, 'Rebound crouch key (KeyC) did not trigger crouching');
    engine.resetKeybinds();
    assert(
      engine.controlPrefs.keybinds.crouch === 'ControlLeft' &&
        engine.controlPrefs.keybinds.switchElement === 'KeyC',
      'resetKeybinds did not restore defaults'
    );

    // 15e. crouchToggle=true regression: toggling crouch OFF while holding W+Shift stands up into sprint (NEVER triggers slide!)
    keys.clear();
    engine.dashCooldown = 0;
    engine.setMovementToggle('crouch', true);
    engine.handleCrouchPress(); // toggle crouch ON
    engine.step(0.05);
    assert(engine.isCrouching && !engine.isSliding, 'crouchToggle ON failed to enter crouch');
    keys.add('KeyW');
    keys.add('ShiftLeft');
    engine.handleCrouchPress(); // toggle crouch OFF to stand up while sprinting
    engine.step(0.05);
    engine.step(0.05);
    assert(
      !engine.isSliding && !engine.isCrouching && engine.isSprinting,
      `crouchToggle stand-up wrongly triggered slide or failed sprint: slide=${engine.isSliding}, crouch=${engine.isCrouching}, sprint=${engine.isSprinting}`
    );
    engine.resetKeybinds();
    passed.push('15. Sprint, Crouch, Sprint+Crouch Slide, Slide-Jump airborne momentum, crouchToggle stand-up & keybind auto-swap');
  }

  // 16. 6 Manufacturer Perks, Maliwan Dynamic Name Sync & [X] Ground Loot Salvage
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];

    // 16a. Maliwan [C] element switch updates weapon name dynamically
    engine.switchSlot(2);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const mal = engine.getActiveWeapon()!;
    const oldElem = mal.element;
    const oldName = mal.name;
    assert(engine.toggleWeaponElement(), 'Maliwan element toggle failed');
    assert(
      mal.element !== oldElem && mal.name !== oldName && mal.name.includes(ELEMENT_TABLE[mal.element].shortName),
      `Maliwan name did not sync dynamically: old=${oldName}, new=${mal.name}, elem=${mal.element}`
    );

    // 16b. Order ADS charge ramp & shot consumption (keep distant enemy so wave doesn't clear mid-ADS)
    engine.spawnEnemy('raider', [0, 0, -28]);
    engine.switchSlot(1); // Order rail
    for (let i = 0; i < 6; i++) engine.step(0.05);
    (engine as unknown as { adsHeld: boolean }).adsHeld = true;
    for (let i = 0; i < 26; i++) engine.step(0.05);
    assert(engine.orderCharge >= 0.85, `Order ADS charge failed to ramp: ${engine.orderCharge.toFixed(2)}`);
    engine.fireActiveWeapon();
    assert(engine.orderCharge < 0.1, 'Order ADS charge did not consume on shot');
    (engine as unknown as { adsHeld: boolean }).adsHeld = false;

    // 16c. Ripper heat ramp on sustained fire
    engine.weapons[0] = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'ripper', archetype: 'twin', element: 'incendiary' });
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    for (let i = 0; i < 10; i++) {
      engine.fireActiveWeapon();
      engine.step(0.08);
    }
    assert(engine.ripperHeat > 0.35, `Ripper heat failed to build during fire: ${engine.ripperHeat.toFixed(2)}`);

    // 16d. Daedalus kill auto-refill 30% mag
    engine.weapons[0] = createWeapon({ wave: 2, rarity: 'epic', manufacturer: 'daedalus', archetype: 'carbine', element: 'kinetic' });
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const dae = engine.getActiveWeapon()!;
    dae.ammo = 4;
    const weakTarget = engine.spawnEnemy('raider', [engine.playerX, engine.playerY, engine.playerZ - 6]);
    weakTarget.shield = 0;
    weakTarget.armor = 0;
    weakTarget.flesh = 5;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.fireActiveWeapon();
    assert(weakTarget.dead && dae.ammo > 4, `Daedalus kill did not auto-refill ammo: dead=${weakTarget.dead}, ammo=${dae.ammo}`);

    // 16e. Jakobs innate crit ricochet + [X] salvageInspectedLoot
    engine.weapons[0] = createWeapon({ wave: 3, rarity: 'epic', manufacturer: 'jakobs', archetype: 'rail', element: 'kinetic' });
    engine.switchSlot(0);
    (engine as unknown as { adsHeld: boolean }).adsHeld = true;
    for (let i = 0; i < 10; i++) engine.step(0.05);
    engine.enemies = [];
    const primary = engine.spawnEnemy('loader', [engine.playerX, engine.playerY, engine.playerZ - 5.5]);
    const neighbor = engine.spawnEnemy('loader', [engine.playerX + 2.4, engine.playerY, engine.playerZ - 5.5]);
    const neighborHpBefore = neighbor.armor + neighbor.flesh;
    engine.yaw = 0;
    engine.pitch = Math.atan2(primary.headOffsetY - engine.eyeHeight, 5.5);
    engine.fireActiveWeapon();
    (engine as unknown as { adsHeld: boolean }).adsHeld = false;
    assert(
      neighbor.armor + neighbor.flesh < neighborHpBefore,
      'Jakobs innate headshot crit ricochet did not strike nearby enemy'
    );

    // [X] Salvage ground loot -> restores shield, adds skill charge, awards Vault Shards
    engine.enemies = [];
    engine.shield = 10;
    engine.novaCooldown = 10;
    const shardsBefore = engine.meta.vaultShards;
    const legLoot = createNamedLegendaryWeapon('hellwalker', 3);
    engine.loots = [
      {
        id: 9901,
        x: engine.playerX,
        y: engine.playerY,
        z: engine.playerZ - 2.6,
        vx: 0,
        vy: 0,
        vz: 0,
        weapon: legLoot,
        age: 1,
        pulsePhase: 0,
      },
    ];
    engine.yaw = 0;
    engine.pitch = -0.35;
    engine.step(0.05);
    assert(engine.salvageInspectedLoot(), 'salvageInspectedLoot failed on aimed loot pillar');
    assert(
      engine.loots.length === 0 &&
        engine.shield > 10 &&
        engine.novaCooldown < 10 &&
        engine.meta.vaultShards > shardsBefore,
      `Loot salvage payout incomplete: loots=${engine.loots.length}, shield=${engine.shield}, cd=${engine.novaCooldown}, shards=${engine.meta.vaultShards}`
    );
    passed.push('16. 6 manufacturer perks, Maliwan dynamic name sync & [X] ground loot salvage');
  }

  // 17. All 10 Named Red-Text Legendaries (Catalog Integrity + Signature Mechanics)
  {
    assert(NAMED_LEGENDARIES.length === 10, `Expected 10 named legendaries, got ${NAMED_LEGENDARIES.length}`);
    for (const def of NAMED_LEGENDARIES) {
      const w = createNamedLegendaryWeapon(def.id, 3);
      assert(
        w.legendaryId === def.id && Boolean(w.redText) && Boolean(w.legendaryTag) && w.itemScore > 0,
        `Named legendary ${def.id} failed creation integrity`
      );
    }

    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.yaw = 0;
    engine.pitch = 0;

    // 17a. Infinity: zero ammo consumption across repeated shots
    engine.weapons[0] = createNamedLegendaryWeapon('infinity', 3);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    for (let i = 0; i < 5; i++) {
      engine.fireActiveWeapon();
      engine.step(0.15);
    }
    assert(engine.getActiveWeapon()!.ammo === 1 && !engine.reloading, 'Infinity consumed ammo or triggered reload');

    // 17b. Norfleet: spawns EnergyOrb3D and blasts nearby enemy
    engine.weapons[0] = createNamedLegendaryWeapon('norfleet', 3);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const orbTarget = engine.spawnEnemy('loader', [engine.playerX, engine.playerY, engine.playerZ - 7]);
    const orbHp0 = orbTarget.armor + orbTarget.flesh;
    engine.fireActiveWeapon();
    assert(engine.energyOrbs.length >= 1, 'Norfleet did not spawn EnergyOrb3D');
    for (let i = 0; i < 20; i++) engine.step(0.05);
    assert(orbTarget.armor + orbTarget.flesh < orbHp0, 'Norfleet EnergyOrb3D did not detonate on target');

    // 17c. Chrono-Rift: headshot applies stasis chronoSlowTimer to nearby enemy
    engine.enemies = [];
    engine.weapons[0] = createNamedLegendaryWeapon('chrono-rift', 3);
    engine.switchSlot(0);
    (engine as unknown as { adsHeld: boolean }).adsHeld = true;
    for (let i = 0; i < 10; i++) engine.step(0.05);
    const crTarget = engine.spawnEnemy('loader', [engine.playerX, engine.playerY, engine.playerZ - 5.5]);
    const crBystander = engine.spawnEnemy('trooper', [engine.playerX + 3.0, engine.playerY, engine.playerZ - 5.5]);
    engine.yaw = 0;
    engine.pitch = Math.atan2(crTarget.headOffsetY - engine.eyeHeight, 5.5);
    engine.fireActiveWeapon();
    (engine as unknown as { adsHeld: boolean }).adsHeld = false;
    assert(crBystander.chronoSlowTimer > 0.5, `Chrono-Rift headshot did not slow nearby enemy: ${crBystander.chronoSlowTimer}`);

    // 17d. Conference Call: spawns crosswise beams hitting lateral enemy
    engine.enemies = [];
    engine.weapons[0] = createNamedLegendaryWeapon('conference-call', 3);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const ccMain = engine.spawnEnemy('loader', [engine.playerX, engine.playerY, engine.playerZ - 7]);
    const ccSide = engine.spawnEnemy('loader', [engine.playerX + 4.0, engine.playerY, engine.playerZ - 7]);
    const ccSideHp0 = ccSide.armor + ccSide.flesh;
    engine.yaw = 0;
    engine.pitch = Math.atan2(1.4 - engine.eyeHeight, 7);
    engine.fireActiveWeapon();
    assert(ccMain.hitFlash > 0 && ccSide.armor + ccSide.flesh < ccSideHp0, 'Conference Call crosswise beams failed to hit lateral enemy');

    // 17e. Anarchy stacks + Hellwalker fire ring
    engine.enemies = [];
    engine.weapons[0] = createNamedLegendaryWeapon('anarchy', 4);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const anaEnemy = engine.spawnEnemy('raider', [engine.playerX, engine.playerY, engine.playerZ - 4]);
    anaEnemy.flesh = 5;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.fireActiveWeapon();
    assert(engine.anarchyStacks >= 1, `Anarchy did not increment stacks on kill: ${engine.anarchyStacks}`);

    // 17f. Plasma Coil fires true 4-round plasma burst + Hellwalker fire ring & knockback
    engine.enemies = [];
    engine.weapons[0] = createNamedLegendaryWeapon('plasma-coil', 4);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const pcWeapon = engine.getActiveWeapon()!;
    assert(pcWeapon.pellets === 4, `Plasma Coil expected 4 pellets, got ${pcWeapon.pellets}`);
    const tracersBeforePc = engine.getRenderState().tracers.length;
    engine.fireActiveWeapon();
    assert(
      engine.getRenderState().tracers.length >= tracersBeforePc + 4,
      `Plasma Coil expected >=4 plasma burst tracers, got ${engine.getRenderState().tracers.length - tracersBeforePc}`
    );

    engine.weapons[0] = createNamedLegendaryWeapon('hellwalker', 4);
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    const hwTarget = engine.spawnEnemy('loader', [engine.playerX, engine.playerY, engine.playerZ - 5.0]);
    const hwZ0 = hwTarget.z;
    const ringsBefore = engine.getRenderState().rings.length;
    engine.fireActiveWeapon();
    assert(
      engine.getRenderState().rings.length > ringsBefore && hwTarget.z < hwZ0 - 0.5,
      `Hellwalker did not emit fire ring & knockback target: rings=${engine.getRenderState().rings.length}, z=${hwTarget.z} vs ${hwZ0}`
    );
    passed.push('17. All 10 named red-text legendaries (Infinity, Norfleet, Chrono-Rift, Conference Call, Plasma Coil x4, Anarchy, Hellwalker)');
  }

  // 18. 3 Unique Hunter Q Action Skills (VEX Phase Hunt, TITAN Kairos Aegis, RIFT Blade Storm)
  {
    // 18a. VEX Phase Hunt: bullet time, headshot ammo refund & duration extension
    const vex = new FpsGameEngine(() => {});
    vex.startNewRun('vex');
    vex.enemies = [];
    vex.spawnQueue = [];
    vex.novaCooldown = 0;
    const vexTarget = vex.spawnEnemy('loader', [vex.playerX, vex.playerY, vex.playerZ - 5.5]);
    vex.switchSlot(1);
    (vex as unknown as { adsHeld: boolean }).adsHeld = true;
    for (let i = 0; i < 10; i++) vex.step(0.05);
    assert(vex.triggerActionSkill(), 'VEX Phase Hunt failed to activate');
    assert(vex.actionSkillActive && vex.actionSkillRemaining > 4.0, 'VEX Phase Hunt duration inactive');
    vex.step(0.5);
    assert(vex.getRenderState().timeWarpAlpha > 0.3, 'VEX Phase Hunt timeWarpAlpha did not ramp');
    const remBeforeHs = vex.actionSkillRemaining;
    const ammoBeforeHs = vex.getActiveWeapon()!.ammo;
    vex.yaw = 0;
    vex.pitch = Math.atan2(vexTarget.headOffsetY - vex.eyeHeight, 5.5);
    const vexTracers0 = vex.getRenderState().tracers.length;
    vex.fireActiveWeapon();
    (vex as unknown as { adsHeld: boolean }).adsHeld = false;
    const vexNewTracers = vex.getRenderState().tracers.slice(vexTracers0);
    assert(
      vexNewTracers.length >= 2 && vexNewTracers.some((tr) => tr.maxLife >= 0.22),
      'VEX Phase Hunt did not emit extended cyan-white temporal afterimage tracers'
    );
    assert(
      vex.actionSkillRemaining > remBeforeHs && vex.getActiveWeapon()!.ammo === ammoBeforeHs,
      `VEX Phase Hunt headshot did not refund ammo & extend duration: rem=${vex.actionSkillRemaining.toFixed(2)} vs ${remBeforeHs.toFixed(2)}, ammo=${vex.getActiveWeapon()!.ammo} vs ${ammoBeforeHs}`
    );

    // 18b. TITAN Kairos Aegis: slam AoE + ActiveBarrier3D blocking enemy projectiles & amping player shots
    const titan = new FpsGameEngine(() => {});
    titan.startNewRun('titan');
    titan.enemies = [];
    titan.spawnQueue = [];
    titan.novaCooldown = 0;
    titan.yaw = 0;
    titan.pitch = 0;
    const titanFoe = titan.spawnEnemy('loader', [titan.playerX, titan.playerY, titan.playerZ - 8]);
    const foeHp0 = titanFoe.armor + titanFoe.flesh;
    assert(titan.triggerActionSkill(), 'TITAN Kairos Aegis failed to activate');
    assert(Boolean(titan.activeBarrier) && titanFoe.armor + titanFoe.flesh < foeHp0, 'TITAN Aegis did not deploy barrier or slam enemy');
    titan.step(0.05);
    assert(titan.getRenderState().ampCrosshairActive, 'TITAN ampCrosshairActive did not detect aiming through Aegis barrier');
    // Inject enemy projectile heading straight into the barrier and verify it gets blocked!
    const bar = titan.activeBarrier!;
    titan.enemyProjectiles.push({
      id: 777,
      x: bar.x,
      y: bar.y + 1.2,
      z: bar.z - 0.6,
      vx: 0,
      vy: 0,
      vz: 24,
      radius: 0.25,
      damage: 25,
      rgb: [1, 0.3, 0.2],
      life: 2.0,
      maxLife: 2.0,
    });
    titan.step(0.05);
    assert(titan.enemyProjectiles.length === 0, 'TITAN Aegis barrier failed to block incoming enemy projectile');

    // 18c. RIFT Blade Storm: auto-equips knife preserving lastGunSlot, zero slide CD, emits piercing SwordWave3D
    const rift = new FpsGameEngine(() => {});
    rift.startNewRun('rift');
    rift.enemies = [];
    rift.spawnQueue = [];
    rift.switchSlot(1);
    for (let i = 0; i < 6; i++) rift.step(0.05);
    rift.novaCooldown = 0;
    rift.yaw = 0;
    rift.pitch = 0;
    const riftFoe = rift.spawnEnemy('loader', [rift.playerX, rift.playerY, rift.playerZ - 9]);
    const riftHp0 = riftFoe.armor + riftFoe.flesh;
    assert(rift.triggerActionSkill(), 'RIFT Blade Storm failed to activate');
    assert(rift.isKnifeActive() && rift.buildHudSnapshot().lastGunSlot === 1, 'RIFT Blade Storm did not switch to knife preserving lastGunSlot');
    assert(rift.triggerMeleeAttack(true), 'RIFT Blade Storm heavy melee failed');
    assert(rift.swordWaves.length === 2, `RIFT Blade Storm heavy melee expected 2 crossed sword waves, got ${rift.swordWaves.length}`);
    const riftParts0 = rift.getRenderState().particles.length;
    rift.step(0.05);
    assert(rift.getRenderState().particles.length > riftParts0, 'RIFT SwordWave3D did not emit flying ribbon trail particles');
    for (let i = 0; i < 15; i++) rift.step(0.05);
    assert(riftFoe.armor + riftFoe.flesh < riftHp0, 'RIFT SwordWave3D failed to damage distant enemy');
    passed.push('18. 3 unique Hunter Q Action Skills (VEX Phase Hunt, TITAN Kairos Aegis, RIFT Blade Storm)');
  }

  // 19. 3 Elemental Reactions (Melt / Overload / Shatter) & New Build / Chaos Upgrades
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];

    // Melt: Cryo + Incendiary
    const e1 = engine.spawnEnemy('loader', [0, 0, -10]);
    const e1Near = engine.spawnEnemy('loader', [2.2, 0, -10]);
    e1.cryoTimer = 3.0;
    const nearHp0 = e1Near.armor + e1Near.flesh;
    const meltRes = engine.triggerElementalReaction(e1, 'incendiary', 60);
    assert(meltRes === 'melt' && e1Near.armor + e1Near.flesh < nearHp0, 'Melt reaction (Cryo+Fire) failed AoE burst');

    // Overload: Shock + Corrosive
    const e2 = engine.spawnEnemy('loader', [-8, 0, -10]);
    const e2Near = engine.spawnEnemy('loader', [-4, 0, -10]);
    e2.shockTimer = 3.0;
    const ovHp0 = e2Near.armor + e2Near.flesh;
    const ovRes = engine.triggerElementalReaction(e2, 'corrosive', 50);
    assert(ovRes === 'overload' && e2Near.armor + e2Near.flesh < ovHp0, 'Overload reaction (Shock+Corrosive) failed chain');

    // Shatter: Cryo + Melee/Rail Crit
    const e3 = engine.spawnEnemy('loader', [8, 0, -10]);
    e3.cryoTimer = 3.0;
    const shHp0 = e3.armor + e3.flesh;
    const shRes = engine.triggerElementalReaction(e3, 'kinetic', 70, true);
    assert(shRes === 'shatter' && e3.armor + e3.flesh < shHp0, 'Shatter reaction (Cryo+Melee/Rail) failed burst');

    // Build & Chaos Upgrades
    const maxHpBefore = engine.maxHp;
    engine.phase = 'upgrade';
    engine.applyUpgrade('aerial-gunsmith');
    engine.phase = 'upgrade';
    engine.applyUpgrade('elemental-catalyst');
    engine.phase = 'upgrade';
    engine.applyUpgrade('chaos-blood-pact');
    assert(
      engine.mods.aerialDamageMult > 1.5 &&
        engine.mods.reactionDamageMult > 1.5 &&
        engine.mods.shieldLockedZero &&
        engine.maxShield === 0 &&
        engine.shield === 0 &&
        engine.maxHp >= maxHpBefore + 110,
      'V4 build / Chaos Blood Pact upgrade modifiers did not apply properly'
    );
    passed.push('19. 3 elemental reactions (Melt / Overload / Shatter) & V4 build/Chaos cards');
  }

  // 20. Zero Elemental Barrels, Jump Pads, Loot Goblin Fountain, Wave Contracts & Boss Phase 2 Crystals + Laser
  {
    const engine = new FpsGameEngine(() => {});
    engine.startNewRun('titan');
    engine.enemies = [];
    engine.spawnQueue = [];

    // 20a. Verify elemental barrels are completely removed from engine & both arena configs
    assert(
      !('barrels' in engine) &&
        !('heldBarrelElement' in engine) &&
        !('thrownBarrels' in engine) &&
        !('barrelSpots' in getArenaConfig('plaza')) &&
        !('barrelSpots' in getArenaConfig('citadel')),
      'Elemental barrel state or arena barrelSpots still present after V6 removal'
    );
    assert(
      Boolean(engine.waveContract) && (engine.waveContract!.kind as string) !== 'barrel-kills',
      `Invalid wave contract after V6 barrel removal: ${engine.waveContract?.kind}`
    );

    // 20b. Jump Pad launch
    const pad = JUMP_PAD_SPOTS[0];
    engine.playerX = pad.pos[0];
    engine.playerY = 0;
    engine.playerZ = pad.pos[2];
    engine.playerVy = 0;
    engine.grounded = true;
    engine.step(0.05);
    assert(!engine.grounded && engine.playerVy > 11.0 && engine.isAirborne(), `Jump pad failed to launch player: vy=${engine.playerVy.toFixed(2)}`);

    // 20c. Golden Loot Goblin V7 curated payout via weapon elimination (1 legendary + >=12 shards + full skill reset)
    engine.loots = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = -2;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.switchSlot(1);
    for (let k = 0; k < 8; k++) engine.step(0.05);
    const shards0 = engine.meta.vaultShards;
    engine.novaCooldown = 10;
    engine.grenadeCooldown = 6;
    const gob = engine.spawnEnemy('goblin', [0, 0, -6.5]);
    gob.shield = 0;
    gob.armor = 0;
    gob.flesh = 1;
    engine.pitch = Math.atan2(0.85 - engine.eyeHeight, 4.5);
    engine.fireActiveWeapon();
    const highLoot = engine.loots.filter((l) => l.weapon.rarity === 'legendary' || l.weapon.rarity === 'pearl' || l.weapon.rarity === 'seraph');
    assert(
      gob.dead &&
        engine.loots.length === 1 &&
        highLoot.length === 1 &&
        engine.meta.vaultShards >= shards0 + 12 &&
        engine.novaCooldown === 0 &&
        engine.grenadeCooldown === 0,
      `Loot goblin V7 payout failed: dead=${gob.dead}, loots=${engine.loots.length}, high=${highLoot.length}, shards=${engine.meta.vaultShards - shards0}, novaCd=${engine.novaCooldown}`
    );

    // 20d. Boss Phase 2 Shield Crystals (invuln until both shattered -> stun) & Sweep Laser
    engine.enemies = [];
    engine.bossCrystals = [];
    engine.bossLaser = null;
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = -6;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = 0;
    const boss = engine.spawnEnemy('boss', [0, 0, -13]);
    boss.shield = 0;
    boss.armor = 0;
    boss.flesh = Math.round(boss.maxFlesh * 0.48);
    engine.switchSlot(1);
    for (let k = 0; k < 10; k++) engine.step(0.05);
    engine.fireActiveWeapon();
    assert(
      Boolean(boss.phase2Triggered && boss.shieldInvuln && engine.bossCrystals.length === 2),
      `Boss Phase 2 did not activate crystals: p2=${boss.phase2Triggered}, invuln=${boss.shieldInvuln}, crystals=${engine.bossCrystals.length}`
    );
    // Verify boss is invulnerable while shield crystals are alive
    const invulnShield0 = boss.shield;
    for (let k = 0; k < 10; k++) engine.step(0.05);
    engine.fireActiveWeapon();
    assert(boss.shield === invulnShield0, 'Boss took damage while Phase 2 shieldInvuln crystals were alive');
    // Destroy both crystals via direct raycast fire from below each crystal
    for (const cry of engine.bossCrystals) {
      cry.hp = 1;
      engine.playerX = cry.x;
      engine.playerY = 0;
      engine.playerZ = cry.z + 4;
      engine.yaw = 0;
      engine.pitch = Math.atan2(cry.y - engine.eyeHeight, 4);
      engine.switchSlot(1);
      for (let k = 0; k < 10; k++) engine.step(0.05);
      engine.fireActiveWeapon();
    }
    assert(
      !boss.shieldInvuln && boss.state === 'stunned' && (boss.stunTimer ?? 0) > 2.5,
      `Breaking both boss crystals failed to remove invuln & stun boss: invuln=${boss.shieldInvuln}, state=${boss.state}`
    );
    // Verify 1.5x stunned vulnerability damage multiplier on Boss vs normal non-stunned hit
    boss.shield = 0;
    boss.armor = 0;
    boss.flesh = 5000;
    const dmgStun = (engine as unknown as {
      damageEnemy: (e: typeof boss, dmg: number, el: 'kinetic', crit: boolean, cm: number) => { dealt: number };
    }).damageEnemy(boss, 100, 'kinetic', false, 1);
    boss.state = 'chase';
    boss.stunTimer = 0;
    const dmgNormal = (engine as unknown as {
      damageEnemy: (e: typeof boss, dmg: number, el: 'kinetic', crit: boolean, cm: number) => { dealt: number };
    }).damageEnemy(boss, 100, 'kinetic', false, 1);
    assert(
      dmgNormal.dealt > 0 && Math.abs(dmgStun.dealt / dmgNormal.dealt - 1.5) < 0.05,
      `Boss stunned vulnerability expected 1.5x, got ${dmgStun.dealt}/${dmgNormal.dealt}`
    );
    // Verify Boss Phase 2 sweep laser spawns & advances from telegraph -> active sweep
    boss.stunTimer = 0;
    boss.state = 'chase';
    boss.laserCooldown = 0;
    for (let k = 0; k < 4; k++) engine.step(0.05);
    const laserTele = engine.getRenderState().bossLaser;
    assert(Boolean(laserTele && laserTele.active && laserTele.telegraph), 'Boss Phase 2 laser telegraph did not trigger');
    for (let k = 0; k < 28; k++) engine.step(0.05);
    const laserActive = engine.getRenderState().bossLaser;
    assert(Boolean(laserActive && laserActive.active && !laserActive.telegraph), 'Boss Phase 2 laser did not transition from telegraph to active sweep');
    // Verify wave contract exists
    assert(Boolean(engine.waveContract), 'Wave contract was not initialized on run start');
    passed.push('20. Zero elemental barrels, jump pads, Loot Goblin fountain, contracts & Boss Phase 2 crystals');
  }

  // 21. Style Rank (D->SSS), Active Reload, Mayhem 0..5, Daily Seed Determinism & Meta Persistence
  {
    const engine = new FpsGameEngine(() => {});
    engine.setMayhemLevel(3);
    engine.setDailySeedEnabled(true);
    engine.startNewRun('vex');
    assert(engine.mayhemLevel === 3 && Boolean(engine.dailySeed), 'Mayhem 3 or Daily Seed failed to initialize');

    // Deterministic PRNG check for Daily Seed
    const rngA = createSeededRng('KAIROS-2026-12-06');
    const rngB = createSeededRng('KAIROS-2026-12-06');
    const seqA = [rngA(), rngA(), rngA(), rngA()];
    const seqB = [rngB(), rngB(), rngB(), rngB()];
    assert(seqA.every((v, idx) => v === seqB[idx]), 'Daily seed Mulberry32 PRNG is non-deterministic');

    // Zero-Penalty Perfect Active Reload:
    // 1. Early accidental double-tap guard (progress < 0.12) returns 'ignored' without consuming attempt
    const w = engine.getActiveWeapon()!;
    w.ammo = 2;
    engine.startReload();
    engine.step(0.04);
    assert(engine.activeReload.progress < 0.12, `Expected early reload progress < 0.12, got ${engine.activeReload.progress}`);
    const earlyRes = engine.attemptActiveReload();
    assert(
      earlyRes === 'ignored' && engine.reloading && !engine.activeReload.attempted && engine.activeReload.active,
      `Early double-tap guard failed: res=${earlyRes}, attempted=${engine.activeReload.attempted}, active=${engine.activeReload.active}`
    );

    // 2. Miss path (outside [0.44, 0.68]): ZERO failure/jam/slowdown penalty — normal reload completes cleanly!
    while (engine.reloading && engine.activeReload.progress < 0.24) {
      engine.step(0.04);
    }
    assert(
      engine.activeReload.progress >= 0.2 && engine.activeReload.progress < engine.activeReload.sweetMin,
      `Expected miss window progress ~0.25, got ${engine.activeReload.progress}`
    );
    const timerBeforeMiss = engine.reloadTimer;
    const missRes = engine.attemptActiveReload();
    assert(
      missRes === 'missed' &&
        engine.reloading &&
        engine.activeReload.attempted &&
        !engine.activeReload.active &&
        engine.activeReload.jammedTimer === 0 &&
        Math.abs(engine.reloadTimer - timerBeforeMiss) < 1e-6,
      `Miss path should have ZERO penalty: res=${missRes}, jam=${engine.activeReload.jammedTimer}, timer=${engine.reloadTimer}/${timerBeforeMiss}`
    );
    for (let k = 0; k < 60 && engine.reloading; k++) {
      engine.step(0.05);
    }
    assert(!engine.reloading && w.ammo === w.magSize, `Missed reload failed to finish normally: ammo=${w.ammo}/${w.magSize}`);

    // 3. Perfect path (inside [0.44, 0.68]): instant full-mag refill + full-mag damage buff + zero jam!
    w.ammo = 1;
    engine.startReload();
    while (engine.reloading && engine.activeReload.progress < engine.activeReload.sweetMin) {
      engine.step(0.03);
    }
    assert(
      engine.activeReload.progress >= engine.activeReload.sweetMin &&
        engine.activeReload.progress <= engine.activeReload.sweetMax,
      `Failed to step into sweet spot [${engine.activeReload.sweetMin}, ${engine.activeReload.sweetMax}]: got ${engine.activeReload.progress}`
    );
    const perfRes = engine.attemptActiveReload();
    assert(
      perfRes === 'perfect' &&
        !engine.reloading &&
        w.ammo === w.magSize &&
        engine.activeReload.perfectBuffShots === w.magSize &&
        engine.activeReload.jammedTimer === 0 &&
        engine.activeReload.perfectFlashTimer > 0.8,
      `Perfect Active Reload failed: res=${perfRes}, reloading=${engine.reloading}, ammo=${w.ammo}/${w.magSize}, buff=${engine.activeReload.perfectBuffShots}`
    );

    // Style Rank escalation from D to >= B via stylish actions & score escalation
    engine.styleScore = 120;
    engine.step(0.05);
    assert(
      STYLE_RANK_ORDER.indexOf(engine.styleRank) >= STYLE_RANK_ORDER.indexOf('S'),
      `Style rank failed to escalate for styleScore=120: got ${engine.styleRank}`
    );

    // Meta progression rank upgrade, refund reset & mayhem-survivor non-premature unlock guard
    engine.meta.vaultShards = 50;
    engine.meta.highestMayhemCleared = 0;
    engine.meta.achievements = engine.meta.achievements.filter((a) => a !== 'mayhem-survivor');
    engine.wave = 5;
    engine.enemies = [engine.spawnEnemy('raider', [0, 0, -25])];
    engine.spawnQueue = [];
    // Mid-Wave-5 before clearing MUST NOT unlock mayhem-survivor
    (engine as unknown as { evaluateAchievements: () => void }).evaluateAchievements();
    assert(
      !engine.meta.achievements.includes('mayhem-survivor'),
      'mayhem-survivor unlocked prematurely before clearing Wave 5'
    );
    // Clearing Wave 5 at Mayhem 3 MUST update highestMayhemCleared and unlock mayhem-survivor
    engine.enemies = [];
    engine.step(0.05);
    assert(
      engine.meta.highestMayhemCleared >= 3 && engine.meta.achievements.includes('mayhem-survivor'),
      `mayhem-survivor failed to unlock after clearing Wave 5 at M3: highestMayhem=${engine.meta.highestMayhemCleared}`
    );

    const shardsBeforeUpgrade = engine.meta.vaultShards;
    const upgraded = engine.upgradeMetaRank('shield');
    assert(upgraded && engine.meta.ranks.shield === 1 && engine.meta.vaultShards < shardsBeforeUpgrade, 'Meta rank upgrade failed');
    engine.resetMetaRanks();
    assert(engine.meta.ranks.shield === 0 && engine.meta.vaultShards === shardsBeforeUpgrade, 'Meta rank reset did not refund shards cleanly');
    passed.push('21. Style Rank D->SSS, Active Reload, Mayhem 0..5, Daily Seed determinism & Meta ranks');
  }

  // 22. All V4 3D Procedural Meshes Positive Signed Volume Proof (Barrels Removed in V6)
  {
    const goblinMesh = buildEnemyMesh('goblin');
    assert(
      goblinMesh.vertexCount > 60 && computeSignedVolume(goblinMesh) > 0,
      `Goblin mesh invalid: verts=${goblinMesh.vertexCount}, vol=${computeSignedVolume(goblinMesh)}`
    );

    const v4Meshes = [
      { label: 'JumpPad', mesh: buildJumpPadMesh() },
      { label: 'BossCrystal', mesh: buildBossCrystalMesh() },
      { label: 'SwordWave', mesh: buildSwordWaveMesh() },
      { label: 'BarrierFrame', mesh: buildBarrierFrameMesh() },
      { label: 'EnergyOrb', mesh: buildEnergyOrbMesh([0, 0.82, 1]) },
    ];
    for (const item of v4Meshes) {
      const vol = computeSignedVolume(item.mesh);
      assert(
        item.mesh.vertexCount > 18 && item.mesh.creaseVertexCount > 0 && vol > 0,
        `${item.label} mesh failed outward volume proof: verts=${item.mesh.vertexCount}, creases=${item.mesh.creaseVertexCount}, vol=${vol}`
      );
    }
    passed.push('22. V4 3D meshes (Goblin, JumpPad, BossCrystal, SwordWave, BarrierFrame, EnergyOrb) positive volume proof');
  }

  // 23. Stage 2 Citadel Multi-Level Physics, Seamless Vault Portal Warp & Orbital Low-Grav Pulse
  {
    setActiveArena('citadel');
    const cToe = sampleSupportHeight(0, 10.6, 0, PLAYER_RADIUS);
    const cMid = sampleSupportHeight(0, 14.25, 1.4, PLAYER_RADIUS);
    const cTop = sampleSupportHeight(0, 18.5, 3.0, PLAYER_RADIUS);
    assert(
      cToe >= 0 && cToe < 0.35 && cMid > 1.2 && cMid < 2.0 && Math.abs(cTop - CITADEL_DECK_Y) < 0.1,
      `Citadel ramp continuity failed: toe=${cToe.toFixed(2)}, mid=${cMid.toFixed(2)}, top=${cTop.toFixed(2)}`
    );
    // Approaching tall flank of cit-ramp-s (x: -2.8..2.8, z: 10.5..18) at ground level must push out
    const citFlank = resolveHorizontalCollision(3.0, 0, 17.0, PLAYER_RADIUS, PLAYER_HEIGHT, []);
    assert(citFlank.x >= 2.8 + PLAYER_RADIUS - 0.02, `Citadel ramp flank failed push-out: x=${citFlank.x}`);
    setActiveArena('plaza');

    // Stage 1 Wave 5 Boss kill -> Boss loot fountain intact -> Wave 5 clear UpgradeModal -> Vault Portal intermission (NO plaza W6!) -> Citadel W6 warp
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('vex');
    engine.wave = 5;
    engine.waveContract = null; // isolate Boss 2-drop check from random speed-clear contract drop
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.loots = [];
    engine.score = 12345;
    engine.anarchyStacks = 4;
    const savedGunId = engine.weapons[0].id;
    const boss = engine.spawnEnemy('boss', [0, 0, -10]);
    boss.shield = 0;
    boss.armor = 0;
    boss.flesh = 5;
    boss.phase2Triggered = true;
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = -4;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.fireActiveWeapon();
    assert(
      boss.dead && engine.loots.length === 2 && !engine.vaultPortal?.active,
      `Wave 5 Boss kill must preserve 2 curated Boss loot drops & defer portal until UpgradeModal: loots=${engine.loots.length}`
    );
    // Advance through 1.15s wave-clear delay -> UpgradeModal opens cleanly without wiping Boss loot
    for (let i = 0; i < 28 && engine.phase !== 'upgrade'; i++) engine.step(0.05);
    assert(
      engine.phase === 'upgrade' && engine.loots.length === 2,
      `Wave 5 clear did not reach upgrade phase keeping Boss loot: phase=${engine.phase}, loots=${engine.loots.length}`
    );
    // Pick Wave 5 upgrade -> enters Plaza Vault Portal intermission (MUST NOT spawn W6 enemies in Plaza!)
    engine.applyUpgrade('heavy-caliber');
    assert(
      engine.phase === 'playing' &&
        engine.arenaId === 'plaza' &&
        engine.enemies.length === 0 &&
        engine.spawnQueue.length === 0 &&
        engine.loots.length === 2 &&
        Boolean(engine.vaultPortal && engine.vaultPortal.active),
      `Wave 5 applyUpgrade failed to enter Plaza Portal intermission: arena=${engine.arenaId}, enemies=${engine.enemies.length}, portal=${Boolean(engine.vaultPortal?.active)}`
    );
    // Confirm stepping in intermission does NOT re-trigger UpgradeModal before entering portal
    for (let i = 0; i < 28; i++) engine.step(0.05);
    assert(engine.phase === 'playing' && engine.arenaId === 'plaza', 'Portal intermission wrongly re-triggered UpgradeModal');
    // Enter Vault Portal -> warps to Citadel Wave 6 preserving full build
    assert(engine.enterVaultPortal(), 'enterVaultPortal() returned false');
    assert(
      engine.arenaId === 'citadel' &&
        engine.wave === 6 &&
        engine.weapons[0].id === savedGunId &&
        engine.appliedUpgrades.includes('heavy-caliber') &&
        engine.anarchyStacks === 4 &&
        engine.score >= 12345 &&
        Math.abs(engine.playerY - CITADEL_DECK_Y) < 0.15,
      `Vault Portal warp failed to preserve build or place player on Citadel deck: arena=${engine.arenaId}, w=${engine.wave}, y=${engine.playerY}`
    );

    // Direct Citadel start initializes at Wave 6 with scaled guns and Orbital Low-Gravity Pulse triggers cleanly
    const citDirect = new FpsGameEngine(() => {});
    citDirect.setStartArena('citadel');
    citDirect.startNewRun('titan');
    assert(
      citDirect.arenaId === 'citadel' && citDirect.wave === 6 && citDirect.weapons[0].level >= 6,
      `Direct Citadel launch failed: arena=${citDirect.arenaId}, w=${citDirect.wave}, lvl=${citDirect.weapons[0].level}`
    );
    // Advance low-grav cycle to trigger pulse
    (citDirect as unknown as { lowGravPulseCooldown: number }).lowGravPulseCooldown = 0.02;
    citDirect.step(0.05);
    assert(citDirect.lowGravPulseTimer > 4.0, `Citadel low-gravity pulse did not activate: ${citDirect.lowGravPulseTimer}`);
    setActiveArena('plaza');
    passed.push('23. Stage 2 Citadel ramps/skywalks, Vault Portal build-preserving warp, direct W6 start & low-grav pulse');
  }

  // 24. New Tactical Enemies (Stalker, Weaver) & Flying Boss Crimson Archon (Meteors + Interceptable Missiles)
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('citadel');
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 6;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;

    // 24a. Stalker sniper telegraph + sniperAimPos + fast bolt
    const stalker = engine.spawnEnemy('stalker', [0, 0, -8]);
    stalker.fireCooldown = 0;
    for (let i = 0; i < 6; i++) engine.step(0.05);
    assert(
      stalker.state === 'telegraph' && Boolean(stalker.sniperAimPos),
      `Stalker failed to enter sniper telegraph state: state=${stalker.state}`
    );
    const shieldBeforeSnipe = engine.shield;
    let sawSniperBolt = false;
    for (let i = 0; i < 34; i++) {
      engine.step(0.05);
      if (engine.enemyProjectiles.length > 0) sawSniperBolt = true;
    }
    assert(
      sawSniperBolt || engine.shield < shieldBeforeSnipe,
      'Stalker sniper telegraph did not fire rail bolt'
    );

    // 24b. Weaver blink & exact +35% ally shield link buff
    engine.enemies = [];
    engine.enemyProjectiles = [];
    const weaver = engine.spawnEnemy('weaver', [0, 0, -8]);
    const ally = engine.spawnEnemy('trooper', [3.0, 0, -8]);
    ally.shield = 10;
    const expectedShieldAfter = Math.min(ally.maxShield, 10 + Math.round(ally.maxShield * 0.35));
    const weaverX0 = weaver.x;
    const weaverZ0 = weaver.z;
    weaver.blinkCooldown = 0.02;
    weaver.aiTimer = 0.02;
    for (let i = 0; i < 6; i++) engine.step(0.05);
    assert(
      Math.hypot(weaver.x - weaverX0, weaver.z - weaverZ0) > 1.0 &&
        ally.shield === expectedShieldAfter &&
        (weaver.buffLinkTargetIds?.length ?? 0) >= 1,
      `Weaver blink or +35% shield link failed: moved=${Math.hypot(weaver.x - weaverX0, weaver.z - weaverZ0).toFixed(2)}, allyShield=${ally.shield} vs ${expectedShieldAfter}`
    );

    // 24c. Flying Boss Crimson Archon: vantage blink (no obelisk clip), meteors, Overdrive twin salvo (8 missiles), 4m splash intercept (+18 style) & citadel-conqueror
    engine.enemies = [];
    engine.homingMissiles = [];
    engine.meteorStrikes = [];
    const archon = engine.spawnEnemy('archon', [0, 3.6, -12]);
    // Verify Rift Blink lands cleanly at obstacle-free elevated vantage point outside every Citadel box
    archon.blinkCooldown = 0.02;
    engine.step(0.05);
    const citBoxes = getArenaConfig('citadel').boxes;
    const insideAnyBox = citBoxes.some(
      (b) =>
        archon.x >= b.minX - 0.5 &&
        archon.x <= b.maxX + 0.5 &&
        archon.z >= b.minZ - 0.5 &&
        archon.z <= b.maxZ + 0.5 &&
        archon.y <= b.maxY
    );
    assert(!insideAnyBox, `Archon Rift Blink clipped into Citadel box at (${archon.x.toFixed(1)}, ${archon.y.toFixed(1)}, ${archon.z.toFixed(1)})`);

    // Trigger Overdrive (<50% HP) -> 6 meteors & twin staggered 4+4 missile salvoes!
    archon.phase2Triggered = true;
    archon.meteorCooldown = 0.02;
    archon.missileCooldown = 0.02;
    for (let i = 0; i < 16; i++) engine.step(0.05);
    assert(
      engine.meteorStrikes.length >= 6 && engine.homingMissiles.length >= 8,
      `Crimson Archon Overdrive failed 6 meteors (${engine.meteorStrikes.length}) or twin 8-missile salvo (${engine.homingMissiles.length})`
    );
    // Aim directly at first homing missile with a nearby enemy within 4m -> verify mid-air intercept deals 4m AoE splash & awards +18 style!
    const m0 = engine.homingMissiles[0];
    engine.switchSlot(0);
    for (let i = 0; i < 8; i++) engine.step(0.05);
    m0.x = engine.playerX;
    m0.y = engine.playerY + engine.eyeHeight;
    m0.z = engine.playerZ - 4.0;
    m0.hp = 1;
    const splashVictim = engine.spawnEnemy('loader', [m0.x + 2.2, 0, m0.z]);
    const splashHp0 = splashVictim.armor + splashVictim.flesh;
    engine.yaw = 0;
    engine.pitch = 0;
    const mCountBefore = engine.homingMissiles.length;
    const styleBefore = engine.styleScore;
    engine.fireActiveWeapon();
    assert(
      engine.homingMissiles.length < mCountBefore &&
        engine.styleScore >= styleBefore + 17 &&
        splashVictim.armor + splashVictim.flesh < splashHp0,
      `Mid-air gun interception failed 4m splash or +18 style: styleDelta=${(engine.styleScore - styleBefore).toFixed(1)}, hp=${splashVictim.armor + splashVictim.flesh}/${splashHp0}`
    );
    // Kill Archon and verify citadel-conqueror achievement + comic callout
    for (let i = 0; i < 6; i++) engine.step(0.05);
    archon.shield = 0;
    archon.armor = 0;
    archon.flesh = 5;
    archon.x = engine.playerX;
    archon.z = engine.playerZ - 5.5;
    engine.yaw = 0;
    engine.pitch = Math.atan2(archon.y + 1.6 - (engine.playerY + engine.eyeHeight), 5.5);
    engine.loots = [];
    engine.fireActiveWeapon();
    assert(
      archon.dead &&
        engine.meta.achievements.includes('citadel-conqueror') &&
        engine.loots.length === 2 &&
        engine.loots.every((l) => l.weapon.rarity === 'pearl' || l.weapon.rarity === 'seraph') &&
        engine.loots.some((l) => l.weapon.rarity === 'seraph'),
      `Killing Crimson Archon did not unlock citadel-conqueror or drop 2 curated weapons (pearl+seraph): dead=${archon.dead}, loots=${engine.loots.length}`
    );
    setActiveArena('plaza');
    passed.push('24. Stalker sniper laser, Weaver blink+shield link & flying Crimson Archon meteors + missile intercept');
  }

  // 25. [G] Tactical Grenade Mods (Singularity Pull+Implode, Cluster Bounce, Arc Seeker)
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14;
    engine.yaw = 0;
    engine.pitch = -0.2;

    // 25a. Singularity Vortex Grenade pulls distant enemy toward singularity center & damages on implode
    engine.setGrenadeMod('singularity');
    const pullTarget = engine.spawnEnemy('loader', [4.5, 0, 5.0]);
    const hp0 = pullTarget.armor + pullTarget.flesh;
    assert(engine.triggerGrenade() && engine.activeGrenades.length === 1, 'Singularity grenade failed to launch');
    for (let i = 0; i < 24 && engine.singularities.length === 0; i++) engine.step(0.05);
    assert(engine.singularities.length === 1, 'Singularity grenade did not deploy SingularityField3D');
    const sing = engine.singularities[0];
    const distBeforePull = Math.hypot(pullTarget.x - sing.x, pullTarget.z - sing.z);
    for (let i = 0; i < 16; i++) engine.step(0.05);
    const distDuringPull = Math.hypot(pullTarget.x - sing.x, pullTarget.z - sing.z);
    for (let i = 0; i < 32; i++) engine.step(0.05);
    assert(
      distDuringPull < distBeforePull - 0.3 && pullTarget.armor + pullTarget.flesh < hp0,
      `Singularity failed pull (${distBeforePull.toFixed(2)}->${distDuringPull.toFixed(2)}) or implode dmg`
    );

    // 25b. Cluster Bounce Grenade splits into cluster children
    engine.grenadeCooldown = 0;
    engine.activeGrenades = [];
    engine.setGrenadeMod('cluster-bounce');
    assert(engine.triggerGrenade(), 'Cluster-bounce grenade failed to launch');
    let sawChildren = false;
    for (let i = 0; i < 36; i++) {
      engine.step(0.05);
      if (engine.activeGrenades.some((g) => g.isClusterChild)) {
        sawChildren = true;
        break;
      }
    }
    assert(sawChildren, 'Cluster-bounce grenade did not spawn MIRV cluster children');

    // 25c. Arc Seeker Grenade tracks priority enemy and deals shock damage
    engine.grenadeCooldown = 0;
    engine.activeGrenades = [];
    engine.enemies = [];
    const seekerTarget = engine.spawnEnemy('trooper', [0, 0, 7]);
    const shield0 = seekerTarget.shield;
    engine.setGrenadeMod('arc-seeker');
    engine.pitch = 0;
    assert(engine.triggerGrenade(), 'Arc-seeker grenade failed to launch');
    for (let i = 0; i < 40; i++) engine.step(0.05);
    assert(seekerTarget.dead || seekerTarget.shield < shield0, 'Arc-seeker grenade failed to damage priority target');
    passed.push('25. [G] Tactical Grenades (Singularity vortex pull+implode, Cluster MIRV bounce & Arc Seeker)');
  }

  // 26. [V] Pure BL4 Aerial Grapple Anchor Zipline + Aerial-Grapple Achievement, Mayhem M3 Grenade Overdrive & Double Jet Jump
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.setMayhemLevel(0);
    engine.startNewRun('rift');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.grenadeCooldown = 0;
    assert(engine.triggerGrenade(), 'M0 grenade failed to throw');
    const cdM0 = engine.grenadeCooldown;
    engine.setMayhemLevel(3);
    engine.grenadeCooldown = 0;
    assert(engine.triggerGrenade(), 'M3 grenade failed to throw');
    const cdM3 = engine.grenadeCooldown;
    engine.activeGrenades = [];
    engine.singularities = [];
    assert(
      cdM3 < cdM0 && Math.abs(cdM3 / cdM0 - 0.7) < 0.02,
      `Mayhem M3 grenade overdrive expected 0.7x cooldown, got M0=${cdM0.toFixed(2)}s vs M3=${cdM3.toFixed(2)}s`
    );
    engine.setMayhemLevel(0);

    // 26a. Pure Aerial Grapple Anchor zipline + mid-air kill unlocks aerial-grapple achievement & comicCallout
    engine.grappleCooldown = 0;
    engine.meta.achievements = engine.meta.achievements.filter((a) => a !== 'aerial-grapple');
    const anchor = engine.grappleAnchors[5];
    engine.playerX = anchor.x;
    engine.playerY = 0;
    engine.playerZ = anchor.z + 10;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = Math.atan2(anchor.y - engine.eyeHeight, 10);
    assert(
      engine.triggerGrapple() &&
        Boolean(engine.grappleBeam && engine.grappleBeam.mode === 'anchor') &&
        engine.playerVy >= 9.5,
      `BL4 Grapple Anchor zipline failed: vy=${engine.playerVy.toFixed(2)}`
    );

    // Advance one frame airborne, then snipe an enemy within the 3.5s grappleAirKillWindow
    const airVictim = engine.spawnEnemy('raider', [engine.playerX, 0, engine.playerZ - 7.0]);
    airVictim.shield = 0;
    airVictim.armor = 0;
    airVictim.flesh = 5;
    engine.spawnEnemy('raider', [0, 0, -26]); // keep wave active
    engine.step(0.05);
    assert(engine.isAirborne(), `Expected player airborne right after grapple launch: y=${engine.playerY.toFixed(2)}, grounded=${engine.grounded}`);
    engine.yaw = Math.atan2(engine.playerX - airVictim.x, engine.playerZ - airVictim.z);
    const horizDist = Math.hypot(airVictim.x - engine.playerX, airVictim.z - engine.playerZ);
    engine.pitch = Math.atan2(airVictim.y + 1.0 - (engine.playerY + engine.eyeHeight), Math.max(0.5, horizDist));
    engine.fireActiveWeapon();
    assert(
      airVictim.dead &&
        engine.meta.achievements.includes('aerial-grapple') &&
        Boolean(engine.buildHudSnapshot().comicCallout),
      `Grapple aerial kill failed to unlock aerial-grapple or comicCallout: dead=${airVictim.dead}`
    );

    // 26b. Double Jet Jump in mid-air (once per airborne phase, resets on landing)
    engine.playerY = 3.0;
    engine.playerVy = -1.5;
    engine.grounded = false;
    (engine as unknown as { coyoteTimer: number }).coyoteTimer = 0;
    engine.doubleJumpAvailable = true;
    (engine as unknown as { jumpBufferTimer: number }).jumpBufferTimer = 0.14;
    engine.step(0.05);
    assert(
      !engine.doubleJumpAvailable && engine.playerVy > 8.5,
      `Double Jet Jump failed in mid-air: avail=${engine.doubleJumpAvailable}, vy=${engine.playerVy.toFixed(2)}`
    );
    // Landing resets doubleJumpAvailable
    for (let i = 0; i < 45; i++) engine.step(0.05);
    assert(engine.grounded && engine.doubleJumpAvailable, 'Double Jet Jump did not reset on landing');
    passed.push('26. [V] Pure aerial Grapple zipline + aerial-grapple achievement, Mayhem M3 grenade overdrive & Double Jet Jump');
  }

  // 27. Moxxi Slot Machine (5 Outcomes + shieldLockedZero), Marcus Weapon Forge, Crosshair Prefs & 21-Key Swap
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('titan');
    engine.enemies = [engine.spawnEnemy('raider', [0, 0, -26])];
    engine.spawnQueue = [];
    engine.meta.vaultShards = 50;

    // 27a. Moxxi Slot Machine all 5 outcomes (incl. overcharge respecting shieldLockedZero!)
    const outcomes: Array<'jackpot' | 'goblin' | 'overcharge' | 'shards' | 'bomb'> = [
      'jackpot',
      'goblin',
      'overcharge',
      'shards',
      'bomb',
    ];
    for (const out of outcomes) {
      engine.slotMachine.cooldown = 0;
      engine.slotMachine.spinningTimer = 0;
      if (out === 'overcharge') {
        engine.mods.shieldLockedZero = true;
        engine.maxShield = 0;
        engine.shield = 0;
      }
      const lootsBefore = engine.loots.length;
      const shardsBefore = engine.meta.vaultShards;
      const gobsBefore = engine.enemies.filter((e) => e.kind === 'goblin').length;
      assert(engine.spinSlotMachine(out), `spinSlotMachine(${out}) failed to start`);
      for (let i = 0; i < 30; i++) engine.step(0.05);
      if (out === 'jackpot') assert(engine.loots.length > lootsBefore, 'Slot jackpot did not drop legendary loot');
      if (out === 'goblin') assert(engine.enemies.filter((e) => e.kind === 'goblin').length > gobsBefore, 'Slot goblin did not spawn goblin');
      if (out === 'overcharge') assert(engine.shield === 0 && engine.maxShield === 0, 'Slot overcharge leaked shield under shieldLockedZero');
      if (out === 'shards') assert(engine.meta.vaultShards > shardsBefore, 'Slot shards did not increase vaultShards');
      if (out === 'bomb') assert(engine.activeGrenades.some((g) => g.isSlotTrap), 'Slot bomb did not spawn live trap grenade');
    }

    // 27b. Marcus Weapon Level-Up Forge upgrades level & damage while keeping baseMagSize immutable
    engine.wave = 7;
    engine.meta.vaultShards = 20;
    engine.upgradeStation.cooldown = 0;
    const gunBefore = engine.weapons[0];
    const origBaseMag = gunBefore.baseMagSize;
    const origDmg = gunBefore.damage;
    assert(engine.useUpgradeStation(), 'Marcus Weapon Forge failed to upgrade weapon');
    const gunAfter = engine.weapons[0];
    assert(
      gunAfter.level >= 7 &&
        gunAfter.damage > origDmg &&
        gunAfter.baseMagSize === origBaseMag &&
        engine.meta.vaultShards === 17,
      `Weapon Forge failed upgrade, V7 3-shard cost (${engine.meta.vaultShards}), or mutated baseMagSize: lvl=${gunAfter.level}, dmg=${gunAfter.damage}/${origDmg}`
    );

    // 27c. Custom Crosshair Workshop prefs + 21-key rebind swap for grenade/grapple
    engine.setCrosshairPrefs({ shape: 'diamond', color: '#FFB900', thickness: 3, centerDot: false, dynamicSpread: false });
    assert(engine.crosshairPrefs.shape === 'diamond' && engine.crosshairPrefs.color === '#FFB900', 'setCrosshairPrefs failed');
    engine.resetCrosshairPrefs();
    assert(engine.crosshairPrefs.shape === DEFAULT_CROSSHAIR_PREFS.shape, 'resetCrosshairPrefs failed');

    engine.rebindKey('grenade', 'KeyV');
    assert(
      engine.controlPrefs.keybinds.grenade === 'KeyV' && engine.controlPrefs.keybinds.grapple === 'KeyG',
      '21-key rebind auto-swap between grenade and grapple failed'
    );
    engine.resetKeybinds();
    passed.push('27. Moxxi Slot Machine (5 outcomes), Marcus Weapon Forge, Crosshair Workshop & 21-key swap');
  }

  // 28. All V5 3D Procedural Meshes & Citadel Arena Positive Signed Volume Proof
  {
    const newEnemies: EnemyKind[] = ['stalker', 'weaver', 'archon'];
    for (const kind of newEnemies) {
      const m = buildEnemyMesh(kind);
      assert(
        m.vertexCount > 60 && m.creaseVertexCount > 0 && computeSignedVolume(m) > 0,
        `V5 enemy mesh (${kind}) failed outward volume proof: verts=${m.vertexCount}, vol=${computeSignedVolume(m)}`
      );
    }

    const v5Props = [
      { label: 'Missile', mesh: buildMissileMesh() },
      { label: 'Grenade', mesh: buildGrenadeMesh([0.71, 0.42, 1.0]) },
      { label: 'GrappleAnchor', mesh: buildGrappleAnchorMesh() },
      { label: 'VaultPortal', mesh: buildVaultPortalMesh() },
      { label: 'SlotMachine', mesh: buildSlotMachineMesh() },
      { label: 'UpgradeStation', mesh: buildUpgradeStationMesh() },
    ];
    for (const item of v5Props) {
      const vol = computeSignedVolume(item.mesh);
      assert(
        item.mesh.vertexCount > 18 && item.mesh.creaseVertexCount > 0 && vol > 0,
        `V5 prop mesh (${item.label}) failed outward volume proof: verts=${item.mesh.vertexCount}, creases=${item.mesh.creaseVertexCount}, vol=${vol}`
      );
    }

    const citMocha = buildArenaMeshes('mocha', 'citadel');
    const citLight = buildArenaMeshes('light', 'citadel');
    assert(
      citMocha.archMesh.vertexCount > 200 &&
        citMocha.propsMesh.vertexCount > 200 &&
        computeSignedVolume(citMocha.propsMesh) > 0 &&
        citLight.archMesh.vertexCount === citMocha.archMesh.vertexCount &&
        getArenaConfig('citadel').grappleAnchors.length === 6,
      'Citadel dual-theme 3D arena geometry smoke check failed'
    );
    passed.push('28. V5 3D meshes (Stalker/Weaver/Archon, Missile/Grenade/Anchor/Portal/Slot/Forge & Citadel arena) positive volume proof');
  }

  // 29. V6 Independent ECHO-4 Backpack (Safe Pause, 8-Slot Stash CRUD, baseMagSize & shieldLockedZero Safety, Portal Persistence & 21-Key Rebind)
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.loots = [];

    // 29a. Opening inventory safely pauses simulation (enemies, cooldowns, combo), flushes in-flight pendingSlot, and allows instant slot selection
    const patrol = engine.spawnEnemy('raider', [0, 0, -18]);
    const patrolZ0 = patrol.z;
    engine.novaCooldown = 8.5;
    engine.comboTimer = 3.2;
    const novaCd0 = engine.novaCooldown;
    const comboT0 = engine.comboTimer;
    // Start a weapon swap mid-flight and immediately open inventory (<120ms before midpoint)
    engine.switchSlot(1);
    engine.setInventoryOpen(true);
    assert(
      engine.phase === 'inventory' && engine.activeSlot === 1,
      `setInventoryOpen(true) failed to flush in-flight pendingSlot: phase=${engine.phase}, activeSlot=${engine.activeSlot}`
    );
    for (let i = 0; i < 10; i++) engine.step(0.05);
    assert(
      patrol.z === patrolZ0 && engine.novaCooldown === novaCd0 && engine.comboTimer === comboT0,
      `Inventory phase failed to freeze combat simulation: z=${patrol.z}/${patrolZ0}, novaCd=${engine.novaCooldown}/${novaCd0}, comboT=${engine.comboTimer}/${comboT0}`
    );
    engine.switchSlot(2);
    assert(engine.activeSlot === 2, `switchSlot(2) inside inventory did not update activeSlot immediately: ${engine.activeSlot}`);
    engine.toggleInventory();
    assert(engine.phase === 'playing', `toggleInventory() failed to resume playing: ${engine.phase}`);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    assert(engine.activeSlot === 2, `Stale pendingSlot reverted activeSlot after resuming combat: ${engine.activeSlot}`);

    // 29b. 14m nearbyGroundLoots sorting + 8-slot stow cap + Codex discovery + unscaled baseMagSize
    engine.setInventoryOpen(true);
    const farLoot = engine.dropLootAt(engine.playerX, engine.playerZ - 20.0, 2, 'rare');
    farLoot.y = engine.playerY;
    const nearIds: number[] = [];
    for (let i = 0; i < 9; i++) {
      const dist = 2.0 + i * 0.9;
      const item = engine.dropLootAt(engine.playerX + (i % 2 === 0 ? 0.4 : -0.4), engine.playerZ - dist, 3, 'epic');
      item.y = engine.playerY;
      if (i === 0) {
        item.weapon = createNamedLegendaryWeapon('norfleet', 3);
      }
      nearIds.push(item.id);
    }
    const hudOpen = engine.buildHudSnapshot();
    assert(
      hudOpen.backpackCapacity === 8 &&
        hudOpen.nearbyGroundLoots.length === 9 &&
        !hudOpen.nearbyGroundLoots.some((n) => n.id === farLoot.id) &&
        hudOpen.nearbyGroundLoots[0].distance <= hudOpen.nearbyGroundLoots[hudOpen.nearbyGroundLoots.length - 1].distance,
      `nearbyGroundLoots 14m filter or distance sort failed: count=${hudOpen.nearbyGroundLoots.length}`
    );
    assert(
      hudOpen.playerStats.moveSpeed > 0 &&
        hudOpen.playerStats.damageMult > 0 &&
        hudOpen.playerStats.elementBonus === 1,
      `HudSnapshot.playerStats missing or invalid elementBonus (${hudOpen.playerStats.elementBonus})`
    );

    engine.meta.discoveredLegendaries = engine.meta.discoveredLegendaries.filter((id) => id !== 'norfleet');
    for (let i = 0; i < 8; i++) {
      assert(engine.stowGroundLootToBackpack(nearIds[i]), `stowGroundLootToBackpack failed at slot ${i}`);
    }
    assert(
      engine.backpack.length === 8 &&
        !engine.stowGroundLootToBackpack(nearIds[8]) &&
        engine.meta.discoveredLegendaries.includes('norfleet') &&
        engine.backpack.every((w) => w.magSize === w.baseMagSize),
      '8-slot backpack capacity guard, Codex discovery, or unscaled baseMagSize failed'
    );

    // 29c. quick-hands (magMult = 1.35) + equipFromBackpack preserves baseMagSize on both equipped & displaced weapons
    engine.phase = 'upgrade';
    engine.applyUpgrade('quick-hands');
    engine.setInventoryOpen(true);
    const incomingId = engine.backpack[0].id;
    const incomingBase = engine.backpack[0].baseMagSize;
    const displacedId = engine.weapons[0].id;
    const displacedBase = engine.weapons[0].baseMagSize;
    assert(engine.equipFromBackpack(0, 0), 'equipFromBackpack(0, 0) returned false');
    assert(
      engine.weapons[0].id === incomingId &&
        engine.weapons[0].magSize === Math.round(incomingBase * engine.mods.magMult) &&
        engine.backpack[0].id === displacedId &&
        engine.backpack[0].magSize === displacedBase &&
        engine.backpack[0].ammo === displacedBase,
      `equipFromBackpack failed magMult/baseMagSize invariants: eq=${engine.weapons[0].magSize}, stowed=${engine.backpack[0].magSize}/${displacedBase}`
    );

    // 29d. swapWeaponSlots, toggleSlotWeaponElement (Maliwan), dropFromBackpack, equipGroundLootDirect & salvage (shieldLockedZero safe)
    const slot0BeforeSwap = engine.weapons[0].id;
    const slot1BeforeSwap = engine.weapons[1].id;
    assert(engine.swapWeaponSlots(0, 1), 'swapWeaponSlots(0, 1) returned false');
    assert(
      engine.weapons[0].id === slot1BeforeSwap && engine.weapons[1].id === slot0BeforeSwap,
      'swapWeaponSlots did not swap weapons cleanly'
    );

    engine.weapons[1] = createWeapon({ wave: 3, manufacturer: 'maliwan', archetype: 'scatter', element: 'shock', altElement: 'corrosive' });
    const malNameBefore = engine.weapons[1].name;
    assert(engine.toggleSlotWeaponElement(1), 'toggleSlotWeaponElement(1) failed on Maliwan');
    assert(
      engine.weapons[1].element === 'corrosive' &&
        engine.weapons[1].name !== malNameBefore &&
        engine.weapons[1].name.includes(ELEMENT_TABLE.corrosive.shortName),
      'toggleSlotWeaponElement did not swap element & sync dynamic name'
    );

    const dropId = engine.backpack[0].id;
    assert(engine.dropFromBackpack(0) && engine.backpack.length === 7, 'dropFromBackpack(0) failed');
    const droppedOnFloor = engine.loots.find((l) => l.weapon.id === dropId);
    assert(
      Boolean(droppedOnFloor) && droppedOnFloor!.weapon.magSize === droppedOnFloor!.weapon.baseMagSize,
      'dropFromBackpack did not place unscaled weapon onto arena floor'
    );
    const prevSlot1Id = engine.weapons[1].id;
    assert(engine.equipGroundLootDirect(droppedOnFloor!.id, 1), 'equipGroundLootDirect failed');
    assert(
      engine.weapons[1].id === dropId &&
        engine.weapons[1].magSize === Math.round(engine.weapons[1].baseMagSize * engine.mods.magMult) &&
        engine.backpack.length === 8 &&
        engine.backpack.some((w) => w.id === prevSlot1Id && w.magSize === w.baseMagSize),
      'equipGroundLootDirect did not scale incoming weapon or auto-stow displaced weapon'
    );

    // Overflow equipGroundLootDirect when backpack is full (8/8) drops displaced gun cleanly onto floor (never lost)
    // Also verify holding knife (slot 3) preserves isKnifeActive & lastGunSlot across backpack/ground equips
    engine.switchSlot(2);
    engine.switchSlot(3);
    assert(engine.isKnifeActive() && engine.buildHudSnapshot().lastGunSlot === 2, 'Knife slot setup failed before overflow test');
    const overflowLoot = engine.dropLootAt(engine.playerX, engine.playerZ - 2.2, 4, 'legendary');
    overflowLoot.y = engine.playerY;
    const displacedWhenFullId = engine.weapons[0].id;
    const displacedWhenFullBase = engine.weapons[0].baseMagSize;
    assert(engine.backpack.length === 8 && engine.equipGroundLootDirect(overflowLoot.id, 0), 'Full-backpack equipGroundLootDirect failed');
    const overflowDropped = engine.loots.find((l) => l.weapon.id === displacedWhenFullId);
    assert(
      engine.backpack.length === 8 &&
        engine.weapons[0].id === overflowLoot.weapon.id &&
        Boolean(overflowDropped) &&
        overflowDropped!.weapon.magSize === displacedWhenFullBase &&
        engine.isKnifeActive() &&
        engine.buildHudSnapshot().lastGunSlot === 2,
      'Full-backpack equipGroundLootDirect overflow drop or knife lastGunSlot preservation failed'
    );
    assert(
      engine.equipFromBackpack(0, 1) && engine.isKnifeActive() && engine.buildHudSnapshot().lastGunSlot === 2,
      'equipFromBackpack while holding knife broke knife active state or lastGunSlot'
    );

    // Salvage from backpack & ground while respecting shieldLockedZero (heals +15% HP, zero shield leak)!
    engine.mods.shieldLockedZero = true;
    engine.maxShield = 0;
    engine.shield = 0;
    engine.hp = Math.floor(engine.maxHp * 0.5);
    const hpBeforeSalvage = engine.hp;
    const shardsBeforeSalvage = engine.meta.vaultShards;
    assert(engine.salvageFromBackpack(0) && engine.backpack.length === 7, 'salvageFromBackpack failed');
    assert(
      engine.meta.vaultShards > shardsBeforeSalvage &&
        engine.shield === 0 &&
        engine.maxShield === 0 &&
        engine.hp > hpBeforeSalvage,
      `salvageFromBackpack failed shard payout, HP heal (${engine.hp}/${hpBeforeSalvage}), or leaked shield under shieldLockedZero`
    );
    // Stale unprotected farLoot was swept on Wave 2 start; drop a fresh ground loot to verify salvageGroundLootById
    assert(!engine.loots.some((l) => l.id === farLoot.id), 'Stale unprotected ground loot was not swept on startWave');
    const salvageGroundTarget = engine.dropLootAt(engine.playerX, engine.playerZ - 5.0, 2, 'rare');
    const shardsBeforeGroundSalvage = engine.meta.vaultShards;
    assert(engine.salvageGroundLootById(salvageGroundTarget.id), 'salvageGroundLootById failed');
    assert(
      !engine.loots.some((l) => l.id === salvageGroundTarget.id) &&
        engine.meta.vaultShards > shardsBeforeGroundSalvage &&
        engine.shield === 0,
      'salvageGroundLootById failed removal, payout, or shieldLockedZero guard'
    );

    // 29e. Backpack items persist across Stage 1 -> Stage 2 Vault Portal warp
    engine.setInventoryOpen(false);
    const stowedIdsBeforeWarp = engine.backpack.map((w) => w.id);
    engine.vaultPortal = { active: true, x: 0, y: 0, z: 0, radius: 2.2, targetArena: 'citadel', pulse: 0 };
    assert(engine.enterVaultPortal(), 'enterVaultPortal() failed during V6 backpack persistence test');
    const stowedIdsAfterWarp = engine.backpack.map((w) => w.id);
    assert(
      engine.arenaId === 'citadel' &&
        stowedIdsAfterWarp.length === stowedIdsBeforeWarp.length &&
        stowedIdsAfterWarp.every((id, i) => id === stowedIdsBeforeWarp[i]),
      'Backpack items were not preserved across Vault Portal warp'
    );
    setActiveArena('plaza');

    // 29f. 21-key inventory rebind & reset
    engine.rebindKey('inventory', 'KeyI');
    assert(engine.controlPrefs.keybinds.inventory === 'KeyI', 'Rebinding inventory key to KeyI failed');
    engine.resetKeybinds();
    assert(engine.controlPrefs.keybinds.inventory === 'Tab', 'resetKeybinds did not restore inventory to Tab');
    passed.push('29. V6 ECHO-4 Backpack (safe pause, 8-slot CRUD, baseMagSize & shieldLockedZero, Portal persistence & 21-key Tab)');
  }

  // 30. V7 Tactical Skill Overhaul (Rarity Compression, Style Combat Buffs, Mobility/Headshot/Execute, Zero Trash Drops + Sweep, 4 Elite Affixes & FFYL Decay)
  {
    // 30a. Rarity compression & harsher off-element resistance (while preserving Check #4 core 2.2x/2.0x/2.0x/0.25)
    assert(
      RARITY_TABLE.seraph.damageMult <= 1.38 &&
        RARITY_TABLE.legendary.damageMult <= 1.28 &&
        STYLE_RANK_META.SSS.damageMult >= 1.6 &&
        STYLE_RANK_META.SSS.cooldownRate >= 1.55,
      `V7 rarity compression or style buff metadata out of range: seraph=${RARITY_TABLE.seraph.damageMult}, SSS=${STYLE_RANK_META.SSS.damageMult}`
    );
    assert(
      computeElementalMultiplier('incendiary', 'shield') <= 0.6 &&
        computeElementalMultiplier('shock', 'armor') <= 0.6 &&
        computeElementalMultiplier('corrosive', 'shield') <= 0.6,
      'V7 off-element resistance penalties did not tighten cleanly'
    );

    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.loots = [];

    // Deterministic zero-crit kinetic carbine for clean multiplier ratios (cancels hunter innate critBonus)
    const testGun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'kinetic' });
    testGun.critChance = -1;
    testGun.spreadRad = 0;
    testGun.adsSpreadMult = 0;
    engine.weapons[0] = testGun;
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);

    // 30b. Style Rank D vs SSS combat damage & cooldown acceleration (open flat courtyard z=14 -> target z=8)
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 6.0);

    const dummyD = engine.spawnEnemy('raider', [0, 0, 8.0]);
    dummyD.flesh = 5000;
    dummyD.maxFlesh = 5000;
    engine.styleScore = 0;
    engine.styleRank = 'D';
    engine.fireActiveWeapon();
    const dealtD = 5000 - dummyD.flesh;

    const dummySSS = engine.spawnEnemy('raider', [0, 0, 8.0]);
    dummySSS.flesh = 5000;
    dummySSS.maxFlesh = 5000;
    engine.enemies = [dummySSS];
    engine.styleScore = 240;
    engine.styleRank = 'SSS';
    engine.fireActiveWeapon();
    const dealtSSS = 5000 - dummySSS.flesh;
    const styleRatio = dealtSSS / Math.max(1, dealtD);
    assert(
      styleRatio >= 1.55 && styleRatio <= 1.72,
      `V7 SSS vs D combat damage multiplier mismatch: dealtD=${dealtD}, dealtSSS=${dealtSSS}, ratio=${styleRatio.toFixed(2)}`
    );
    const hudSSS = engine.buildHudSnapshot();
    assert(
      hudSSS.styleDamageMult === STYLE_RANK_META.SSS.damageMult &&
        hudSSS.styleCooldownRate === STYLE_RANK_META.SSS.cooldownRate,
      'HudSnapshot styleDamageMult / styleCooldownRate mismatch'
    );

    // Verify combat-triggered Melt reaction scales linearly with Style Rank SSS (~1.62x, NEVER quadratic 2.62x!)
    const fireGun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'incendiary' });
    fireGun.critChance = -1;
    fireGun.spreadRad = 0;
    fireGun.adsSpreadMult = 0;
    engine.weapons[0] = fireGun;
    const meltD = engine.spawnEnemy('raider', [0, 0, 8.0]);
    const meltBystanderD = engine.spawnEnemy('raider', [1.8, 0, 8.0]);
    meltD.flesh = 5000;
    meltD.maxFlesh = 5000;
    meltD.cryoTimer = 3.0;
    meltBystanderD.flesh = 5000;
    meltBystanderD.maxFlesh = 5000;
    engine.enemies = [meltD, meltBystanderD];
    engine.styleScore = 0;
    engine.styleRank = 'D';
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    const meltSplashD = 5000 - meltBystanderD.flesh;

    const meltSSS = engine.spawnEnemy('raider', [0, 0, 8.0]);
    const meltBystanderSSS = engine.spawnEnemy('raider', [1.8, 0, 8.0]);
    meltSSS.flesh = 5000;
    meltSSS.maxFlesh = 5000;
    meltSSS.cryoTimer = 3.0;
    meltBystanderSSS.flesh = 5000;
    meltBystanderSSS.maxFlesh = 5000;
    engine.enemies = [meltSSS, meltBystanderSSS];
    engine.styleScore = 240;
    engine.styleRank = 'SSS';
    engine.fireActiveWeapon();
    const meltSplashSSS = 5000 - meltBystanderSSS.flesh;
    const meltRatio = meltSplashSSS / Math.max(1, meltSplashD);
    assert(
      meltSplashD > 0 && meltRatio >= 1.5 && meltRatio <= 1.78,
      `V7 Melt reaction at SSS double-counted styleDmgMult: D=${meltSplashD}, SSS=${meltSplashSSS}, ratio=${meltRatio.toFixed(2)}`
    );
    engine.weapons[0] = testGun;

    // Verify SSS accelerates novaCooldown & grenadeCooldown decay ~1.6x faster than D
    engine.styleScore = 0;
    engine.styleRank = 'D';
    engine.novaCooldown = 12;
    engine.grenadeCooldown = 8;
    for (let i = 0; i < 10; i++) engine.step(0.05);
    const novaDeltaD = 12 - engine.novaCooldown;
    const grenDeltaD = 8 - engine.grenadeCooldown;

    engine.styleScore = 240;
    engine.styleRank = 'SSS';
    engine.novaCooldown = 12;
    engine.grenadeCooldown = 8;
    for (let i = 0; i < 10; i++) engine.step(0.05);
    const novaDeltaSSS = 12 - engine.novaCooldown;
    const grenDeltaSSS = 8 - engine.grenadeCooldown;
    assert(
      novaDeltaSSS / Math.max(0.01, novaDeltaD) > 1.45 &&
        grenDeltaSSS / Math.max(0.01, grenDeltaD) > 1.45,
      `V7 SSS cooldown acceleration failed: nova=${novaDeltaSSS.toFixed(2)}/${novaDeltaD.toFixed(2)}, gren=${grenDeltaSSS.toFixed(2)}/${grenDeltaD.toFixed(2)}`
    );

    // 30c. Native airborne/slide +25% mobility firepower, headshot CD refund & Melee Execute (<=35% HP)
    engine.styleScore = 0;
    engine.styleRank = 'D';
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.isSliding = false;
    engine.yaw = 0;
    const mobDummy = engine.spawnEnemy('raider', [0, 0, 8.0]);
    mobDummy.flesh = 5000;
    mobDummy.maxFlesh = 5000;
    engine.enemies = [mobDummy];
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    const standDmg = 5000 - mobDummy.flesh;

    mobDummy.flesh = 5000;
    engine.playerY = 2.4;
    engine.grounded = false;
    engine.pitch = Math.atan2(1.0 - (engine.playerY + engine.eyeHeight), 6.0);
    engine.fireActiveWeapon();
    const airDmg = 5000 - mobDummy.flesh;
    assert(
      airDmg / Math.max(1, standDmg) >= 1.2,
      `V7 native mobility +25% firepower failed: stand=${standDmg}, air=${airDmg}`
    );

    // Headshot refunds novaCooldown (-0.6s) & grenadeCooldown (-0.4s) — capped at once per trigger pull even on 6-pellet shotgun!
    const hsShotgun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'scatter', element: 'kinetic' });
    hsShotgun.spreadRad = 0;
    hsShotgun.adsSpreadMult = 0;
    engine.weapons[0] = hsShotgun;
    engine.playerY = 0;
    engine.grounded = true;
    engine.novaCooldown = 10;
    engine.grenadeCooldown = 6;
    engine.pitch = Math.atan2(mobDummy.headOffsetY - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    assert(
      engine.novaCooldown >= 9.35 &&
        engine.novaCooldown <= 9.45 &&
        engine.grenadeCooldown >= 5.55 &&
        engine.grenadeCooldown <= 5.65,
      `V7 shotgun headshot cooldown refund not capped at once-per-pull (-0.6s/-0.4s): nova=${engine.novaCooldown.toFixed(2)}, gren=${engine.grenadeCooldown.toFixed(2)}`
    );

    // One-shot overflow Shock shield-break MUST still grant -2.0s Q CD refund & 3.5m micro-stun!
    const shockTarget = engine.spawnEnemy('trooper', [0, 0, 8.0]);
    shockTarget.shield = 15;
    shockTarget.flesh = 5;
    const shockNeighbor = engine.spawnEnemy('raider', [2.0, 0, 8.0]);
    shockNeighbor.chronoSlowTimer = 0;
    engine.enemies = [shockTarget, shockNeighbor];
    engine.novaCooldown = 10;
    engine.damageEnemy(shockTarget, 120, 'shock', false, 1);
    assert(
      shockTarget.dead &&
        engine.novaCooldown <= 8.05 &&
        shockNeighbor.chronoSlowTimer >= 0.8,
      `V7 one-shot overflow shock shield-break lost CD refund or micro-stun: nova=${engine.novaCooldown.toFixed(2)}, slow=${shockNeighbor.chronoSlowTimer.toFixed(2)}`
    );
    engine.weapons[0] = testGun;

    // Melee Execute on <=35% HP non-Boss target -> restores shield (+30) & refunds novaCooldown (-3.5s)
    engine.switchSlot(3);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.enemies = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    const execVictim = engine.spawnEnemy('raider', [0, 0, 12.0]);
    execVictim.shield = 0;
    execVictim.armor = 0;
    execVictim.flesh = Math.max(10, Math.floor(execVictim.maxFlesh * 0.3));
    engine.spawnEnemy('raider', [0, 0, -26]); // keep wave active
    engine.shield = 10;
    engine.novaCooldown = 12;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.floatingTexts = [];
    assert(engine.triggerMeleeAttack(false), 'Melee Execute swing failed');
    assert(
      execVictim.dead &&
        engine.shield >= 40 &&
        engine.novaCooldown <= 8.6 &&
        engine.floatingTexts.some((ft) => ft.text.includes('EXECUTE')),
      `V7 Melee Execute failed: dead=${execVictim.dead}, shield=${engine.shield}, novaCd=${engine.novaCooldown.toFixed(2)}`
    );

    // Melee Execute under shieldLockedZero heals HP (+25) with zero shield leak
    engine.mods.shieldLockedZero = true;
    engine.maxShield = 0;
    engine.shield = 0;
    engine.hp = Math.floor(engine.maxHp * 0.5);
    const hpBeforeExec = engine.hp;
    const execVictim2 = engine.spawnEnemy('raider', [0, 0, 12.0]);
    execVictim2.flesh = Math.max(10, Math.floor(execVictim2.maxFlesh * 0.3));
    for (let i = 0; i < 12; i++) engine.step(0.05);
    assert(engine.triggerMeleeAttack(false), 'Second Melee Execute swing failed');
    assert(
      execVictim2.dead && engine.shield === 0 && engine.hp >= hpBeforeExec + 20,
      `V7 Melee Execute under shieldLockedZero failed: shield=${engine.shield}, hp=${engine.hp}/${hpBeforeExec}`
    );

    // 30d. Zero Battlefield Trash Drops (regulars + loader + crate = 0 loots) + Curated Wave-Clear Drop + Clean Next-Wave Sweep
    const lootTest = new FpsGameEngine(() => {});
    lootTest.setStartArena('plaza');
    lootTest.startNewRun('titan');
    lootTest.enemies = [];
    lootTest.spawnQueue = [];
    lootTest.loots = [];
    const loaderShards0 = lootTest.meta.vaultShards;
    lootTest.novaCooldown = 10;
    const kindsToClear: EnemyKind[] = [
      'raider', 'raider', 'raider', 'trooper', 'trooper', 'trooper',
      'drone', 'stalker', 'weaver', 'loader', 'raider', 'trooper',
    ];
    for (const k of kindsToClear) {
      const f = lootTest.spawnEnemy(k, [lootTest.playerX, 0, lootTest.playerZ - 5]);
      f.shield = 0;
      f.armor = 0;
      f.flesh = 1;
      lootTest.damageEnemy(f, 50, 'kinetic', false, 1);
    }
    // Destroy a supply crate too -> must NOT drop a gun!
    if (lootTest.crates.length > 0) {
      const c = lootTest.crates[0];
      c.hp = 1;
      lootTest.playerX = c.x;
      lootTest.playerY = 0;
      lootTest.playerZ = c.z + 3.0;
      lootTest.yaw = 0;
      lootTest.pitch = Math.atan2(0.5 - lootTest.eyeHeight, 3.0);
      lootTest.fireActiveWeapon();
    }
    assert(
      lootTest.loots.length === 0 &&
        lootTest.meta.vaultShards >= loaderShards0 + 2 &&
        lootTest.novaCooldown < 10,
      `V7 zero-trash-drop violated: loots=${lootTest.loots.length}, shardsDelta=${lootTest.meta.vaultShards - loaderShards0}`
    );

    // Wave 1 clear -> step past loader hitstop so waveClearDelay === 0 triggers curated drop!
    lootTest.waveContract = null;
    lootTest.enemies = [];
    lootTest.spawnQueue = [];
    lootTest.step(0.05);
    lootTest.step(0.05);
    assert(
      lootTest.loots.length === 1 &&
        (lootTest.loots[0].weapon.rarity === 'rare' ||
          lootTest.loots[0].weapon.rarity === 'epic' ||
          lootTest.loots[0].weapon.rarity === 'legendary' ||
          lootTest.loots[0].weapon.rarity === 'pearl' ||
          lootTest.loots[0].weapon.rarity === 'seraph'),
      `V7 wave-clear curated drop failed: count=${lootTest.loots.length}, rarity=${lootTest.loots[0]?.weapon.rarity}`
    );
    const wave1RewardId = lootTest.loots[0].id;
    for (let i = 0; i < 28 && lootTest.phase !== 'upgrade'; i++) lootTest.step(0.05);
    assert(lootTest.phase === 'upgrade', `Expected upgrade phase after Wave 1 clear, got ${lootTest.phase}`);
    lootTest.applyUpgrade('heavy-caliber'); // starts Wave 2 -> protected Wave 1 reward MUST survive!
    assert(
      lootTest.wave === 2 && lootTest.loots.some((l) => l.id === wave1RewardId),
      'V7 protected Wave 1 curated reward was prematurely swept on Wave 2 start'
    );
    // Clearing Wave 2 & starting Wave 3 must sweep the unpicked stale Wave 1 reward into shards!
    const shardsBeforeSweep = lootTest.meta.vaultShards;
    lootTest.waveContract = null; // isolate wave-clear reward from random speed-clear contract drop
    lootTest.enemies = [];
    lootTest.spawnQueue = [];
    lootTest.step(0.05);
    for (let i = 0; i < 28 && lootTest.phase !== 'upgrade'; i++) lootTest.step(0.05);
    lootTest.applyUpgrade('overclock-rof'); // starts Wave 3
    assert(
      lootTest.wave === 3 &&
        !lootTest.loots.some((l) => l.id === wave1RewardId) &&
        lootTest.loots.length === 1 &&
        lootTest.meta.vaultShards > shardsBeforeSweep,
      `V7 stale loot sweep failed on Wave 3 start: loots=${lootTest.loots.length}`
    );

    // Verify lucky-vault drop & goblin legendary drop BOTH survive immediate startWave() sweep!
    lootTest.phase = 'upgrade';
    lootTest.loots = [];
    lootTest.applyUpgrade('lucky-vault'); // drops Epic+ weapon AND synchronously starts Wave 4!
    assert(
      lootTest.wave === 4 && lootTest.loots.length === 1,
      `V7 lucky-vault drop was destroyed by synchronous startWave sweep: wave=${lootTest.wave}, loots=${lootTest.loots.length}`
    );
    lootTest.loots = [];
    const waveEndGob = lootTest.spawnEnemy('goblin', [0, 0, -6]);
    waveEndGob.shield = 0;
    waveEndGob.armor = 0;
    waveEndGob.flesh = 1;
    lootTest.damageEnemy(waveEndGob, 50, 'kinetic', false, 1);
    const gobLootId = lootTest.loots[0]?.id;
    assert(Boolean(gobLootId), 'Goblin did not drop curated legendary');
    lootTest.phase = 'upgrade';
    lootTest.applyUpgrade('heavy-caliber'); // starts Wave 5 -> Goblin legendary MUST survive!
    assert(
      lootTest.loots.some((l) => l.id === gobLootId),
      'V7 Goblin curated legendary was wiped by immediate startWave sweep'
    );

    // 30e. 4 Elite Affixes (aegis additive shield, berserk, vampiric heal, cryo-nova shield-break + slow reset) & FFYL Decay
    const eliteEng = new FpsGameEngine(() => {});
    eliteEng.setStartArena('plaza');
    eliteEng.startNewRun('titan');
    eliteEng.enemies = [];
    eliteEng.spawnQueue = [];
    const normalTrooper = eliteEng.spawnEnemy('trooper', [0, 0, -24]);
    const aegisElite = eliteEng.spawnEnemy('trooper', [4, 0, -24], 'aegis');
    const berserkElite = eliteEng.spawnEnemy('trooper', [-4, 0, -24], 'berserk');
    const vampElite = eliteEng.spawnEnemy('raider', [eliteEng.playerX, 0, eliteEng.playerZ - 1.0], 'vampiric');
    const cryoElite = eliteEng.spawnEnemy('trooper', [eliteEng.playerX, 0, eliteEng.playerZ - 2.4], 'cryo-nova');
    assert(
      aegisElite.eliteAffix === 'aegis' &&
        aegisElite.maxShield > berserkElite.maxShield &&
        berserkElite.eliteAffix === 'berserk' &&
        berserkElite.speed > normalTrooper.speed * 1.2 &&
        vampElite.eliteAffix === 'vampiric' &&
        cryoElite.eliteAffix === 'cryo-nova',
      `V7 4 Elite Affix spawn stat boosts failed: aegis=${aegisElite.maxShield} vs berserk=${berserkElite.maxShield}`
    );
    // Verify aegis shield regeneration after 4.6s
    aegisElite.shield = 10;
    aegisElite.eliteRegenTimer = 0.05;
    eliteEng.step(0.05);
    eliteEng.step(0.05);
    assert(aegisElite.shield > 10, `Aegis elite failed periodic shield regen: ${aegisElite.shield}`);

    // Verify vampiric elite heals itself when hitting player in melee
    eliteEng.invulnTimer = 0;
    vampElite.flesh = Math.floor(vampElite.maxFlesh * 0.4);
    const vampHp0 = vampElite.flesh;
    vampElite.x = eliteEng.playerX;
    vampElite.z = eliteEng.playerZ - 0.8;
    eliteEng.step(0.05);
    assert(vampElite.flesh > vampHp0, `Vampiric elite failed to heal on hitting player: ${vampElite.flesh}/${vampHp0}`);
    // Move vampElite away so it doesn't interfere with cryo-nova test
    vampElite.z = -24;

    // Verify cryo-nova elite shield-break (non-lethal) pulses damage & slows player, and startWave resets slow cleanly
    eliteEng.invulnTimer = 0;
    const shieldBeforeCryo = eliteEng.shield;
    cryoElite.x = eliteEng.playerX;
    cryoElite.z = eliteEng.playerZ - 2.2;
    cryoElite.shield = 10;
    cryoElite.flesh = 500;
    eliteEng.damageEnemy(cryoElite, 25, 'kinetic', false, 1);
    assert(
      !cryoElite.dead &&
        eliteEng.shield < shieldBeforeCryo &&
        (eliteEng as unknown as { playerCryoSlowTimer: number }).playerCryoSlowTimer > 0.5,
      `Cryo-nova elite shield-break pulse or slow failed: shield=${eliteEng.shield}/${shieldBeforeCryo}`
    );

    // Verify FFYL diminishing returns across 4 downs in one wave & clean reset on next wave (plus playerCryoSlowTimer reset!)
    const ffylTimes: number[] = [];
    for (let k = 0; k < 4; k++) {
      eliteEng.ffylActive = false;
      eliteEng.enterFightForYourLife();
      ffylTimes.push(eliteEng.ffylMaxTime);
    }
    assert(
      eliteEng.waveFfylCount === 4 &&
        ffylTimes[0] === 6.0 &&
        ffylTimes[1] === 4.2 &&
        ffylTimes[2] === 2.8 &&
        ffylTimes[3] === 1.8,
      `V7 FFYL diminishing returns mismatch: ${ffylTimes.join(' -> ')}`
    );
    eliteEng.ffylActive = false;
    eliteEng.phase = 'upgrade';
    eliteEng.applyUpgrade('overclock-rof');
    assert(
      eliteEng.waveFfylCount === 0 &&
        (eliteEng as unknown as { playerCryoSlowTimer: number }).playerCryoSlowTimer === 0,
      `waveFfylCount or playerCryoSlowTimer did not reset on new wave: ffyl=${eliteEng.waveFfylCount}`
    );
    eliteEng.enterFightForYourLife();
    assert(eliteEng.ffylMaxTime === 6.0, `FFYL time did not reset to 6.0s on new wave: ${eliteEng.ffylMaxTime}`);

    passed.push('30. V7 Tactical Skill Overhaul (rarity compression, SSS combat buffs, mobility/headshot/execute, zero trash drops + sweep, 4 elite affixes & FFYL decay)');
  }

  // 31. V8 Punchy Gunfeel & Audio (Spring Camera Punch/FOV Recovery, Enemy Flinch & Wall-Safe Knockback, Micro-Hitstop, Material Hitmarker & 3-Layer Synth)
  {
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = 0;

    // 31a. Spring camera punch & FOV kick impulse on fire + clean zero recovery + volumetric tracer width
    const scatter = createWeapon({ wave: 2, rarity: 'rare', manufacturer: 'daedalus', archetype: 'scatter', element: 'incendiary' });
    scatter.spreadRad = 0;
    scatter.adsSpreadMult = 0;
    engine.weapons[0] = scatter;
    engine.spawnEnemy('raider', [18, 0, -24]); // off-axis wave keeper
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.fireActiveWeapon();
    const rsAfterFire = engine.getRenderState();
    assert(
      rsAfterFire.tracers.some((t) => (t.width ?? 0) >= 0.025),
      'V8 volumetric tracer width missing on fired weapon'
    );
    engine.step(0.02);
    const rsPeak = engine.getRenderState();
    assert(
      rsPeak.camPunchPitch > 0 && rsPeak.fovKick > 0,
      `V8 spring camera punch or FOV kick failed to engage: punch=${rsPeak.camPunchPitch.toFixed(4)}, fovKick=${rsPeak.fovKick.toFixed(3)}`
    );
    for (let i = 0; i < 20; i++) engine.step(0.05);
    const rsSettled = engine.getRenderState();
    assert(
      rsSettled.camPunchPitch === 0 && rsSettled.camPunchRoll === 0 && rsSettled.fovKick === 0,
      `V8 spring camera punch/FOV failed to settle cleanly to 0: pitch=${rsSettled.camPunchPitch}, roll=${rsSettled.camPunchRoll}, fov=${rsSettled.fovKick}`
    );

    // 31b. Enemy physical hit-flinch, uniform scale pop, open-space knockback & solid-pillar wall-safe knockback
    engine.enemies = [];
    engine.spawnEnemy('raider', [18, 0, -24]); // off-axis wave keeper
    const target = engine.spawnEnemy('raider', [0, 0, 8.0]);
    target.flesh = 5000;
    target.maxFlesh = 5000;
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.yaw = 0;
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    assert(
      (target.flinchTimer ?? 0) > 0.1 &&
        (target.flinchPitch ?? 0) > 0.1 &&
        (target.hitScalePop ?? 0) > 0.5 &&
        target.z < 7.95,
      `V8 enemy flinch/pop/knockback failed: flinch=${target.flinchTimer}, pitch=${target.flinchPitch}, pop=${target.hitScalePop}, z=${target.z}`
    );
    for (let i = 0; i < 12; i++) engine.step(0.05);
    assert(
      (target.flinchTimer ?? 0) === 0 && (target.hitScalePop ?? 0) === 0,
      `V8 enemy flinch/pop did not decay cleanly: flinch=${target.flinchTimer}, pop=${target.hitScalePop}`
    );

    // Pillar-NW wall-safe knockback proof (pillar-nw spans x: -12.1..-8.9, z: -12.1..-8.9)
    const wallPinned = engine.spawnEnemy('raider', [-10.5, 0, -8.32]);
    wallPinned.flesh = 5000;
    wallPinned.maxFlesh = 5000;
    engine.playerX = -10.5;
    engine.playerY = 0;
    engine.playerZ = -3.0;
    engine.yaw = 0;
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 5.32);
    engine.fireActiveWeapon();
    assert(
      wallPinned.z >= -8.9 + wallPinned.bodyRadius - 0.02,
      `V8 knockback pushed enemy inside pillar-nw: z=${wallPinned.z.toFixed(3)}`
    );

    // Boss receives flinch/pop WITHOUT horizontal knockback displacement
    engine.enemies = [engine.spawnEnemy('raider', [18, 0, -24])];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.yaw = 0;
    const bossStill = engine.spawnEnemy('boss', [0, 0, 6.0]);
    const bossX0 = bossStill.x;
    const bossZ0 = bossStill.z;
    engine.pitch = Math.atan2(1.8 - engine.eyeHeight, 8.0);
    engine.fireActiveWeapon();
    assert(
      (bossStill.flinchTimer ?? 0) > 0 &&
        (bossStill.hitScalePop ?? 0) > 0 &&
        bossStill.x === bossX0 &&
        bossStill.z === bossZ0,
      `V8 Boss flinch without knockback failed: flinch=${bossStill.flinchTimer}, dx=${bossStill.x - bossX0}, dz=${bossStill.z - bossZ0}`
    );

    // 31c. Calibrated micro-hitstop (0ms normal body hit, >=18ms shield break, >=28ms headshot kill) + material hitMarkerLayer & killFlashTimer
    const carbine = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'shock' });
    carbine.critChance = -1;
    carbine.spreadRad = 0;
    carbine.adsSpreadMult = 0;
    engine.weapons[0] = carbine;
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.yaw = 0;
    engine.enemies = [engine.spawnEnemy('raider', [18, 0, -24])];
    const shielded = engine.spawnEnemy('trooper', [0, 0, 8.0]);
    shielded.shield = 5000;
    shielded.maxShield = 5000;
    shielded.flesh = 5000;
    (engine as unknown as { hitstopTimer: number }).hitstopTimer = 0;
    engine.pitch = Math.atan2(1.0 - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    const rsShieldHit = engine.getRenderState();
    assert(
      (engine as unknown as { hitstopTimer: number }).hitstopTimer === 0 &&
        rsShieldHit.hitMarkerLayer === 'shield' &&
        rsShieldHit.hitMarkerMaxTimer > 0,
      `V8 normal body hit failed 0ms hitstop or shield hitMarkerLayer: hitstop=${(engine as unknown as { hitstopTimer: number }).hitstopTimer}, layer=${rsShieldHit.hitMarkerLayer}`
    );

    // Shield break -> micro-hitstop >= 0.015s & hitMarkerBreak === 'shield'
    shielded.shield = 10;
    engine.fireActiveWeapon();
    const rsBreak = engine.getRenderState();
    assert(
      (engine as unknown as { hitstopTimer: number }).hitstopTimer >= 0.015 &&
        rsBreak.hitMarkerBreak === 'shield',
      `V8 shield-break micro-hitstop failed: hitstop=${(engine as unknown as { hitstopTimer: number }).hitstopTimer}, break=${rsBreak.hitMarkerBreak}`
    );

    // Headshot kill -> micro-hitstop >= 0.025s, killFlashTimer > 0.15, hitMarkerKill & hitMarkerHeadshot
    (engine as unknown as { hitstopTimer: number }).hitstopTimer = 0;
    engine.enemies = [engine.spawnEnemy('raider', [18, 0, -24])];
    const hsTarget = engine.spawnEnemy('raider', [0, 0, 8.0]);
    hsTarget.flesh = 5;
    engine.pitch = Math.atan2(hsTarget.headOffsetY - engine.eyeHeight, 6.0);
    engine.fireActiveWeapon();
    const rsHsKill = engine.getRenderState();
    assert(
      hsTarget.dead &&
        (engine as unknown as { hitstopTimer: number }).hitstopTimer >= 0.025 &&
        rsHsKill.killFlashTimer > 0.15 &&
        rsHsKill.hitMarkerKill &&
        rsHsKill.hitMarkerHeadshot,
      `V8 headshot-kill micro-hitstop or killFlashTimer failed: hitstop=${(engine as unknown as { hitstopTimer: number }).hitstopTimer}, killFlash=${rsHsKill.killFlashTimer}`
    );

    // Regression: hitMarkerHeadshot & hitMarkerCrit MUST clear on timer expiry and NEVER leak into subsequent AoE/grenade hits!
    for (let i = 0; i < 10; i++) engine.step(0.05);
    const rsAfterDecay = engine.getRenderState();
    assert(
      rsAfterDecay.hitMarkerTimer === 0 && !rsAfterDecay.hitMarkerHeadshot && !rsAfterDecay.hitMarkerCrit,
      `V8 hitMarkerHeadshot/Crit leaked after timer expiry: hs=${rsAfterDecay.hitMarkerHeadshot}, crit=${rsAfterDecay.hitMarkerCrit}`
    );
    const grenVictim = engine.spawnEnemy('loader', [0, 0, 8.0]);
    grenVictim.armor = 5000;
    grenVictim.flesh = 5000;
    engine.setGrenadeMod('cluster-bounce');
    engine.grenadeCooldown = 0;
    engine.pitch = -0.1;
    engine.triggerGrenade();
    for (let i = 0; i < 30 && engine.getRenderState().hitMarkerTimer === 0; i++) engine.step(0.05);
    assert(
      engine.getRenderState().hitMarkerTimer > 0 && !engine.getRenderState().hitMarkerHeadshot,
      `V8 grenade AoE hit leaked stale hitMarkerHeadshot: hs=${engine.getRenderState().hitMarkerHeadshot}`
    );

    // Melee camera whip (camPunchRoll & fovKick) + clean spring/hitmarker reset across enterVaultPortal()
    engine.switchSlot(3);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.triggerMeleeAttack(true);
    engine.step(0.02);
    const rsWhip = engine.getRenderState();
    assert(
      Math.abs(rsWhip.camPunchRoll) > 0.001 && rsWhip.fovKick > 0,
      `V8 melee camera whip failed: roll=${rsWhip.camPunchRoll.toFixed(4)}, fov=${rsWhip.fovKick.toFixed(3)}`
    );
    engine.vaultPortal = { active: true, x: 0, y: 0, z: 0, radius: 2.2, targetArena: 'citadel', pulse: 0 };
    assert(engine.enterVaultPortal(), 'enterVaultPortal failed during V8 reset check');
    const rsPortal = engine.getRenderState();
    assert(
      rsPortal.camPunchPitch === 0 &&
        rsPortal.camPunchRoll === 0 &&
        rsPortal.fovKick === 0 &&
        rsPortal.killFlashTimer === 0 &&
        rsPortal.hitMarkerTimer === 0 &&
        !rsPortal.hitMarkerHeadshot,
      'V8 spring or hitmarker state leaked across enterVaultPortal()'
    );
    setActiveArena('plaza');

    // 31d. 3-Layer & Material Web Audio Synth headless no-throw smoke check
    const synth = new FpsSoundSynth();
    for (const arch of ['carbine', 'twin', 'rail', 'scatter', 'seeker', 'sidearm'] as const) {
      synth.playShoot(arch, 'shock');
    }
    for (const layer of ['shield', 'armor', 'flesh'] as const) {
      synth.playHit(false, layer);
      synth.playHit(true, layer);
      synth.playLayerBreak(layer);
    }
    synth.playHeadshotDing();
    synth.playKillConfirm(1);
    synth.playKillConfirm(5);
    synth.playMeleeHit(false, false, false);
    synth.playMeleeHit(true, true, true);

    passed.push('31. V8 Punchy Gunfeel & Audio (spring camera/FOV recovery, enemy flinch & wall-safe knockback, micro-hitstop, material hitmarker & 3-layer synth)');
  }

  // 32. V9 Ultimate Gameplay Revolution (3D Coin/Pylon/Shrine Meshes, Coin Ricochet + Knife Parry, 4 Wave Modes, Route Gates + Shrines, 5 Weapon Enchants & Optional 120 BPM Rhythm Mode)
  {
    // 32a. New V9 3D Procedural Meshes Positive Signed Volume Proof
    const v9Meshes = [
      { label: 'VaultCoin', mesh: buildVaultCoinMesh() },
      { label: 'RiftPylon', mesh: buildRiftPylonMesh() },
      { label: 'ShrineMountain', mesh: buildShrineMesh('mountain') },
      { label: 'ShrineBlood', mesh: buildShrineMesh('blood') },
    ];
    for (const item of v9Meshes) {
      const vol = computeSignedVolume(item.mesh);
      assert(
        item.mesh.vertexCount > 24 && item.mesh.creaseVertexCount > 0 && vol > 0,
        `V9 mesh (${item.label}) failed outward volume proof: verts=${item.mesh.vertexCount}, creases=${item.mesh.creaseVertexCount}, vol=${vol}`
      );
    }

    // 32b. ULTRAKILL Coin Toss + Multi-Coin Chain Ricochet Lock-On + 4th-Slot Knife Parry (incl. shieldLockedZero)
    const engine = new FpsGameEngine(() => {});
    engine.setStartArena('plaza');
    engine.setRhythmMode(false);
    engine.startNewRun('vex');
    engine.enemies = [];
    engine.spawnQueue = [];
    engine.playerX = 0;
    engine.playerY = 0;
    engine.playerZ = 14.0;
    engine.playerVx = 0;
    engine.playerVy = 0;
    engine.playerVz = 0;
    engine.grounded = true;
    engine.yaw = 0;
    engine.pitch = 0;

    const sideTarget = engine.spawnEnemy('loader', [10.0, 0, 8.0]);
    sideTarget.armor = 5000;
    sideTarget.flesh = 5000;
    const sideHp0 = sideTarget.armor + sideTarget.flesh;
    assert(engine.tossVaultCoin() && engine.tossVaultCoin(), 'Failed to toss 2 Vault Coins');
    assert(engine.coinCharges === 1 && engine.vaultCoins.length === 2, `Coin charges/count mismatch: charges=${engine.coinCharges}, coins=${engine.vaultCoins.length}`);
    // Place both airborne coins directly ahead of player and shoot coin #0
    const eyePos = [engine.playerX, engine.playerY + engine.eyeHeight, engine.playerZ];
    engine.vaultCoins[0].x = 0;
    engine.vaultCoins[0].y = eyePos[1];
    engine.vaultCoins[0].z = 10.0;
    engine.vaultCoins[1].x = 2.0;
    engine.vaultCoins[1].y = eyePos[1] + 0.3;
    engine.vaultCoins[1].z = 9.0;
    const coinGun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'kinetic' });
    coinGun.spreadRad = 0;
    coinGun.adsSpreadMult = 0;
    coinGun.magSize = 24;
    coinGun.ammo = 1; // Final bullet in mag! Hitting coin MUST instantly refill full mag without triggering reload!
    engine.weapons[0] = coinGun;
    engine.switchSlot(0);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.mods.perfectReloadShield = 20;
    engine.shield = 20;
    engine.vaultCoins[0].x = 0;
    engine.vaultCoins[0].y = engine.playerY + engine.eyeHeight;
    engine.vaultCoins[0].z = 10.0;
    engine.vaultCoins[1].x = 2.0;
    engine.vaultCoins[1].y = engine.playerY + engine.eyeHeight + 0.3;
    engine.vaultCoins[1].z = 9.0;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.fireActiveWeapon();
    assert(
      engine.vaultCoins.length === 0 &&
        sideTarget.armor + sideTarget.flesh < sideHp0 &&
        coinGun.ammo === coinGun.magSize &&
        !engine.reloading &&
        engine.activeReload.perfectBuffShots === coinGun.magSize &&
        engine.shield >= 40 &&
        (engine as unknown as { hitstopTimer: number }).hitstopTimer >= 0.03,
      `V9.2 multi-coin ricochet + instant reload failed: coinsLeft=${engine.vaultCoins.length}, hp=${sideTarget.armor + sideTarget.flesh}/${sideHp0}, ammo=${coinGun.ammo}/${coinGun.magSize}, rel=${engine.reloading}, buff=${engine.activeReload.perfectBuffShots}, shield=${engine.shield}`
    );

    // Regression: Coin hit in empty sky STILL grants instant full-mag reload, but MUST NOT grant headshot marker, Q/G CD refund, or style exploit!
    engine.enemies = [];
    engine.bossCrystals = [];
    engine.riftPylons = [];
    engine.coinCharges = 2;
    engine.novaCooldown = 10;
    engine.grenadeCooldown = 6;
    coinGun.ammo = 2;
    const styleBeforeSkyCoin = engine.styleScore;
    engine.tossVaultCoin();
    engine.vaultCoins[0].x = 0;
    engine.vaultCoins[0].y = engine.playerY + engine.eyeHeight;
    engine.vaultCoins[0].z = 10.0;
    const hmRef = engine as unknown as { hitMarkerTimer: number; hitMarkerHeadshot: boolean };
    hmRef.hitMarkerTimer = 0;
    hmRef.hitMarkerHeadshot = false;
    engine.yaw = 0;
    engine.pitch = 0;
    engine.fireActiveWeapon();
    assert(
      coinGun.ammo === coinGun.magSize &&
        !engine.reloading &&
        !engine.getRenderState().hitMarkerHeadshot &&
        engine.novaCooldown === 10 &&
        engine.grenadeCooldown === 6 &&
        engine.styleScore === styleBeforeSkyCoin,
      `V9.2 empty-sky coin instant reload or anti-exploit failed: ammo=${coinGun.ammo}/${coinGun.magSize}, hs=${engine.getRenderState().hitMarkerHeadshot}, nova=${engine.novaCooldown}, style=${engine.styleScore}/${styleBeforeSkyCoin}`
    );

    // Regression: Coin Ricochet into RiftPylon damages pylon with hitMarkerHeadshot === false!
    engine.riftPylons = [
      { id: 9155, x: 5.0, y: 0, z: 8.0, radius: 1.0, height: 3.4, hp: 500, maxHp: 500, flash: 0, spawnTimer: 5, active: true },
    ];
    engine.coinCharges = 1;
    engine.tossVaultCoin();
    engine.vaultCoins[0].x = 0;
    engine.vaultCoins[0].y = engine.playerY + engine.eyeHeight;
    engine.vaultCoins[0].z = 10.0;
    engine.fireActiveWeapon();
    assert(
      engine.riftPylons[0].hp < 500 && !engine.getRenderState().hitMarkerHeadshot,
      `V9 coin ricochet to RiftPylon leaked hitMarkerHeadshot or missed pylon: hp=${engine.riftPylons[0].hp}, hs=${engine.getRenderState().hitMarkerHeadshot}`
    );
    engine.riftPylons = [];

    // 4th-slot Knife Parry reflects both EnemyProjectile3D & HomingMissile3D, clears hitMarkerHeadshot on blast & respects shieldLockedZero
    engine.enemies = [engine.spawnEnemy('raider', [18, 0, -24])];
    engine.switchSlot(3);
    for (let i = 0; i < 6; i++) engine.step(0.05);
    engine.shield = 20;
    engine.enemyProjectiles.push({
      id: 9101,
      x: engine.playerX,
      y: engine.playerY + engine.eyeHeight,
      z: engine.playerZ - 2.2,
      vx: 0,
      vy: 0,
      vz: 24,
      radius: 0.25,
      damage: 25,
      rgb: [1, 0.2, 0.2],
      life: 2.0,
      maxLife: 2.0,
    });
    assert(engine.triggerMeleeAttack(false), 'Knife parry swing failed');
    assert(
      engine.enemyProjectiles.length === 0 &&
        engine.parriedProjectiles.length === 1 &&
        engine.shield === engine.maxShield &&
        engine.getRenderState().parryFlashTimer > 0.2 &&
        (engine as unknown as { hitstopTimer: number }).hitstopTimer >= 0.05,
      `V9 Knife Parry failed: proj=${engine.enemyProjectiles.length}, parried=${engine.parriedProjectiles.length}, shield=${engine.shield}/${engine.maxShield}`
    );

    // HomingMissile3D parry + parried blast clears stale hitMarkerHeadshot
    engine.homingMissiles.push({
      id: 9103,
      x: engine.playerX,
      y: engine.playerY + engine.eyeHeight,
      z: engine.playerZ - 2.4,
      vx: 0,
      vy: 0,
      vz: 18,
      radius: 0.45,
      hp: 40,
      damage: 30,
      life: 5,
      maxLife: 5,
      rgb: [1, 0.35, 0.16],
    });
    assert(engine.triggerMeleeAttack(false) && engine.homingMissiles.length === 0 && engine.parriedProjectiles.length === 2, 'HomingMissile3D Knife Parry failed');
    // Force stale hitMarkerHeadshot = true, then detonate parried blast onto a shielded trooper -> must clear hitMarkerHeadshot!
    (engine as unknown as { hitstopTimer: number }).hitstopTimer = 0;
    hmRef.hitMarkerTimer = 0.15;
    hmRef.hitMarkerHeadshot = true;
    const parryBlastTarget = engine.spawnEnemy('trooper', [0, 0, 8.0]);
    parryBlastTarget.shield = 15;
    parryBlastTarget.flesh = 5000;
    engine.enemies.push(parryBlastTarget);
    const pp = engine.parriedProjectiles[0];
    pp.x = 0;
    pp.y = 1.0;
    pp.z = 8.0;
    pp.life = 0.01;
    engine.step(0.05);
    assert(
      parryBlastTarget.shield === 0 &&
        parryBlastTarget.flesh < 5000 &&
        !engine.getRenderState().hitMarkerHeadshot &&
        engine.getRenderState().hitMarkerTimer > 0,
      `V9 ParriedProjectile blast leaked stale hitMarkerHeadshot or missed target: shield=${parryBlastTarget.shield}, flesh=${parryBlastTarget.flesh}, hs=${engine.getRenderState().hitMarkerHeadshot}`
    );
    // Parry under shieldLockedZero -> heals HP, zero shield leak!
    engine.mods.shieldLockedZero = true;
    engine.maxShield = 0;
    engine.shield = 0;
    engine.hp = 40;
    engine.enemyProjectiles.push({
      id: 9102,
      x: engine.playerX,
      y: engine.playerY + engine.eyeHeight,
      z: engine.playerZ - 2.0,
      vx: 0,
      vy: 0,
      vz: 24,
      radius: 0.25,
      damage: 25,
      rgb: [1, 0.2, 0.2],
      life: 2.0,
      maxLife: 2.0,
    });
    assert(engine.triggerMeleeAttack(false), 'Second Knife Parry under shieldLockedZero failed');
    assert(
      engine.shield === 0 && engine.hp > 40,
      `V9 Knife Parry leaked shield or skipped HP heal under shieldLockedZero: shield=${engine.shield}, hp=${engine.hp}`
    );

    // 32c & 32d. V9.2 Pure Exterminate Wave Flow (Zero Route Gates, 1-Click Card Launch), Boss Free Scroll & Mountain/Blood Vault Shrines
    const modeEng = new FpsGameEngine(() => {});
    modeEng.setStartArena('plaza');
    modeEng.setRhythmMode(false);
    modeEng.startNewRun('titan');
    for (const wNum of [2, 3, 4]) {
      modeEng.startWave(wNum);
      assert(
        modeEng.waveMode === 'exterminate' &&
          modeEng.adrenalineTimer === 0 &&
          modeEng.vaultBeacon === null &&
          modeEng.riftPylons.length === 0 &&
          modeEng.routeChoices.length === 0,
        `V9.2 Wave ${wNum} leaked non-exterminate mode or route gate: mode=${modeEng.waveMode}, adr=${modeEng.adrenalineTimer}, pylons=${modeEng.riftPylons.length}`
      );
    }
    modeEng.spawnQueue = [];
    modeEng.enemies = [];
    modeEng.waveContract = null;
    for (let i = 0; i < 28 && modeEng.phase !== 'upgrade'; i++) modeEng.step(0.05);
    assert(
      modeEng.phase === 'upgrade' && modeEng.routeChoices.length === 0 && modeEng.pendingExtraUpgrades === 0,
      `V9.2 wave clear should enter 1-step upgrade modal with 0 routeChoices: phase=${modeEng.phase}, routes=${modeEng.routeChoices.length}`
    );
    modeEng.applyUpgrade('heavy-caliber');
    assert(modeEng.phase === 'playing', '1-click applyUpgrade failed to launch next wave immediately');

    // Mountain Shrine Wave 3+ payout: 2 drops bumped +1 tier (epic -> legendary+) & +6 shards!
    modeEng.startWave(3);
    modeEng.enemies = [];
    modeEng.spawnQueue = [];
    modeEng.loots = [];
    modeEng.waveContract = null;
    modeEng.vaultShrine = { id: 9201, kind: 'mountain', x: modeEng.playerX, y: modeEng.playerY, z: modeEng.playerZ - 1.5, used: false, pulse: 0 };
    assert(modeEng.activateShrine() && modeEng.mountainStacks === 1 && modeEng.enemies.filter((e) => Boolean(e.eliteAffix)).length >= 2, 'Mountain Shrine failed to summon 2 elites or stack reward');
    const shardsBeforeMountClear = modeEng.meta.vaultShards;
    modeEng.enemies = [];
    modeEng.step(0.05);
    assert(
      modeEng.loots.length === 2 &&
        modeEng.loots.every((l) => l.weapon.rarity === 'legendary' || l.weapon.rarity === 'pearl' || l.weapon.rarity === 'seraph') &&
        modeEng.meta.vaultShards >= shardsBeforeMountClear + 6,
      `V9 Wave 3 Mountain Shrine payout failed 2x drops, +1 tier bump (legendary+), or +6 shards: loots=${modeEng.loots.length}, rarities=${modeEng.loots.map((l) => l.weapon.rarity).join(',')}`
    );

    // Mountain Shrine on Wave 5 Boss wave ALSO pays out extra pearl+ drop, +6 shards & +1 Boss Enchant Scroll!
    modeEng.startWave(5);
    modeEng.enemies = [];
    modeEng.spawnQueue = [];
    modeEng.loots = [];
    modeEng.waveContract = null;
    const scrollsBeforeBoss = modeEng.enchantScrolls;
    modeEng.vaultShrine = { id: 9203, kind: 'mountain', x: modeEng.playerX, y: modeEng.playerY, z: modeEng.playerZ - 1.5, used: false, pulse: 0 };
    assert(modeEng.activateShrine() && modeEng.mountainStacks === 1, 'Wave 5 Mountain Shrine activation failed');
    const shardsBeforeW5Mount = modeEng.meta.vaultShards;
    modeEng.enemies = [];
    modeEng.step(0.05);
    assert(
      modeEng.loots.length === 1 &&
        (modeEng.loots[0].weapon.rarity === 'pearl' || modeEng.loots[0].weapon.rarity === 'seraph') &&
        modeEng.meta.vaultShards >= shardsBeforeW5Mount + 6 &&
        modeEng.enchantScrolls === scrollsBeforeBoss + 1,
      `V9.2 Wave 5 Boss Mountain Shrine + free scroll payout failed: loots=${modeEng.loots.length}, rarity=${modeEng.loots[0]?.weapon.rarity}, scrolls=${modeEng.enchantScrolls}/${scrollsBeforeBoss + 1}`
    );

    const shardsBeforeBlood = modeEng.meta.vaultShards;
    const scrollsBeforeBlood = modeEng.enchantScrolls;
    modeEng.hp = 100;
    modeEng.novaCooldown = 12;
    modeEng.grenadeCooldown = 8;
    modeEng.vaultShrine = { id: 9202, kind: 'blood', x: modeEng.playerX, y: modeEng.playerY, z: modeEng.playerZ - 1.5, used: false, pulse: 0 };
    assert(
      modeEng.activateShrine() &&
        modeEng.hp >= 1 &&
        modeEng.hp < 100 &&
        modeEng.meta.vaultShards >= shardsBeforeBlood + 8 &&
        modeEng.novaCooldown === 0 &&
        modeEng.grenadeCooldown === 0 &&
        modeEng.enchantScrolls === scrollsBeforeBlood + 1,
      'Blood Shrine failed HP cost, shard payout, skill reset, or enchant scroll grant'
    );

    // 32e. All 5 Weapon Enchantments Crafting (Scroll-First & 5-Shard) & Runtime Mechanics
    const enchEng = new FpsGameEngine(() => {});
    enchEng.setStartArena('plaza');
    enchEng.setRhythmMode(false);
    enchEng.startNewRun('vex');
    enchEng.enemies = [enchEng.spawnEnemy('raider', [18, 0, -24])];
    enchEng.spawnQueue = [];
    enchEng.enchantScrolls = 1;
    enchEng.meta.vaultShards = 10;
    assert(
      enchEng.enchantWeaponSlot(0, 'micro-missiles') &&
        enchEng.weapons[0].enchant === 'micro-missiles' &&
        enchEng.enchantScrolls === 0 &&
        enchEng.meta.vaultShards === 10,
      'Scroll-first enchantWeaponSlot failed'
    );
    assert(
      enchEng.enchantWeaponSlot(1, 'acid-pool') &&
        enchEng.weapons[1].enchant === 'acid-pool' &&
        enchEng.meta.vaultShards === 5,
      '5-shard fallback enchantWeaponSlot failed'
    );
    // Micro-missiles spawns missile on 3rd shot
    enchEng.switchSlot(0);
    for (let i = 0; i < 6; i++) enchEng.step(0.05);
    enchEng.fireActiveWeapon();
    enchEng.fireActiveWeapon();
    enchEng.fireActiveWeapon();
    assert(enchEng.microMissiles.length >= 1, 'micro-missiles enchant did not launch MicroMissile3D on 3rd shot');

    // Acid-pool & Gravity-crit on headshot/crit
    enchEng.playerX = 0;
    enchEng.playerY = 0;
    enchEng.playerZ = 14.0;
    enchEng.yaw = 0;
    const poolGun = createWeapon({ wave: 2, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'corrosive' });
    poolGun.spreadRad = 0;
    poolGun.adsSpreadMult = 0;
    poolGun.critChance = 1.0;
    poolGun.enchant = 'acid-pool';
    enchEng.weapons[0] = poolGun;
    const eMain = enchEng.spawnEnemy('loader', [0, 0, 8.0]);
    eMain.armor = 5000;
    eMain.flesh = 5000;
    // Aim strictly at loader's head weakpoint for 100% deterministic crit (avoids 0.96 crit cap RNG flake!)
    enchEng.pitch = Math.atan2(eMain.y + eMain.headOffsetY - enchEng.eyeHeight, 6.0);
    enchEng.fireActiveWeapon();
    assert(enchEng.hazardPools.length >= 1, 'acid-pool enchant did not spawn HazardPool3D on crit');

    poolGun.enchant = 'gravity-crit';
    const ePull = enchEng.spawnEnemy('raider', [3.2, 0, 8.0]);
    const pullX0 = ePull.x;
    enchEng.fireActiveWeapon();
    assert(ePull.x < pullX0 - 0.3, `gravity-crit enchant failed to pull nearby enemy inward: x=${ePull.x}/${pullX0}`);

    // Frost-reload freezes nearby enemy (6.5m on normal reload, amplified 9.0m on Coin Hit Instant Reload!)
    poolGun.enchant = 'frost-reload';
    const eFrost = enchEng.spawnEnemy('raider', [0, 0, 10.5]);
    const eFrostFar = enchEng.spawnEnemy('raider', [0, 0, 6.2]); // 7.8m from player (outside 6.5m, inside 9.0m!)
    eFrost.cryoTimer = 0;
    eFrostFar.cryoTimer = 0;
    poolGun.ammo = 2;
    enchEng.startReload();
    assert(
      eFrost.cryoTimer >= 2.0 && eFrostFar.cryoTimer === 0,
      `frost-reload normal 6.5m nova mismatch: near=${eFrost.cryoTimer}, far=${eFrostFar.cryoTimer}`
    );
    enchEng.reloading = false;
    poolGun.ammo = 2;
    enchEng.coinCharges = 1;
    enchEng.tossVaultCoin();
    enchEng.vaultCoins[0].x = 0;
    enchEng.vaultCoins[0].y = enchEng.playerY + enchEng.eyeHeight;
    enchEng.vaultCoins[0].z = 10.0;
    enchEng.yaw = 0;
    enchEng.pitch = 0;
    enchEng.fireActiveWeapon();
    assert(
      poolGun.ammo === poolGun.magSize && eFrostFar.cryoTimer >= 2.0,
      `V9.2 Coin Instant Reload did not refill mag or trigger 9m frost-reload nova: ammo=${poolGun.ammo}/${poolGun.magSize}, farCryo=${eFrostFar.cryoTimer}`
    );

    // Coin-surge secondary beam + 50% coin CD refund (clean 2-enemy arena to verify BOTH secondary hit & 50% recharge!)
    enchEng.reloading = false;
    poolGun.ammo = poolGun.magSize;
    poolGun.enchant = 'coin-surge';
    enchEng.enemies = [];
    const priEnemy = enchEng.spawnEnemy('loader', [4.0, 0, 8.0]);
    const secEnemy = enchEng.spawnEnemy('loader', [-4.5, 0, 8.0]);
    priEnemy.armor = 5000;
    priEnemy.flesh = 5000;
    secEnemy.armor = 5000;
    secEnemy.flesh = 5000;
    const secHp0 = secEnemy.armor + secEnemy.flesh;
    enchEng.coinCharges = 1;
    enchEng.tossVaultCoin();
    enchEng.vaultCoins[0].x = 0;
    enchEng.vaultCoins[0].y = enchEng.playerY + enchEng.eyeHeight;
    enchEng.vaultCoins[0].z = 10.0;
    enchEng.yaw = 0;
    enchEng.pitch = 0;
    enchEng.fireActiveWeapon();
    const hudAfterSurge = enchEng.buildHudSnapshot();
    assert(
      secEnemy.armor + secEnemy.flesh < secHp0 && (enchEng.coinCharges >= 1 || hudAfterSurge.coinChargePct >= 48),
      `coin-surge enchant failed secondary beam or 50% coin refund: secHp=${secEnemy.armor + secEnemy.flesh}/${secHp0}, charges=${enchEng.coinCharges}, pct=${hudAfterSurge.coinChargePct}`
    );

    // Verify w.enchant survives backpack swap, Marcus Forge upgrade & enterVaultPortal()!
    enchEng.meta.vaultShards = 20;
    enchEng.upgradeStation.cooldown = 0;
    assert(enchEng.useUpgradeStation() && enchEng.weapons[0].enchant === 'coin-surge', 'Marcus Forge stripped w.enchant');
    enchEng.vaultPortal = { active: true, x: 0, y: 0, z: 0, radius: 2.2, targetArena: 'citadel', pulse: 0 };
    assert(enchEng.enterVaultPortal() && enchEng.weapons[0].enchant === 'coin-surge', 'enterVaultPortal() stripped w.enchant');
    setActiveArena('plaza');

    // 32f. Optional 120 BPM Cyber-Synthwave Rhythm Mode (Engage-on-Beat + Auto-Hold Flow + Anti-Spam + Zero Off-Beat Jam), 22-key tossCoin & V9.1 Audio Smoke
    const rhyEng = new FpsGameEngine(() => {});
    rhyEng.setStartArena('plaza');
    rhyEng.startNewRun('vex');
    rhyEng.setRhythmMode(true);
    rhyEng.enemies = [rhyEng.spawnEnemy('raider', [18, 0, -24])];
    rhyEng.spawnQueue = [];
    rhyEng.playerX = 0;
    rhyEng.playerY = 0;
    rhyEng.playerZ = 14.0;
    rhyEng.yaw = 0;
    const rhyGun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'kinetic' });
    rhyGun.critChance = -1;
    rhyGun.spreadRad = 0;
    rhyGun.adsSpreadMult = 0;
    rhyGun.magSize = 40;
    rhyGun.ammo = 40;
    rhyEng.weapons[0] = rhyGun;
    rhyEng.switchSlot(0);
    for (let i = 0; i < 6; i++) rhyEng.step(0.05);
    const rhyTarget = rhyEng.spawnEnemy('raider', [0, 0, 8.0]);
    rhyTarget.flesh = 5000;
    rhyTarget.maxFlesh = 5000;
    rhyEng.pitch = Math.atan2(1.0 - rhyEng.eyeHeight, 6.0);

    const rhyPriv = rhyEng as unknown as { beatClock: number; fireHeld: boolean };

    // Off-beat fresh shot (beatPhase = 0.5) -> fires normally (never jams!), beatStreak === 0, beatFlowActive === false
    rhyPriv.fireHeld = true;
    rhyPriv.beatClock = 0.25;
    rhyEng.fireActiveWeapon(false);
    const offBeatDmg = 5000 - rhyTarget.flesh;
    assert(
      offBeatDmg > 0 && rhyEng.beatStreak === 0 && !rhyEng.beatFlowActive,
      `Off-beat shot jammed or wrongly engaged flow: dmg=${offBeatDmg}, streak=${rhyEng.beatStreak}, flow=${rhyEng.beatFlowActive}`
    );

    // Engage-on-Beat while holding trigger (beat 1: beatClock = 0.51) -> ~1.35x boost, beatStreak === 1 & locks beatFlowActive === true!
    rhyTarget.flesh = 5000;
    rhyPriv.fireHeld = true;
    rhyPriv.beatClock = 0.51;
    rhyEng.fireActiveWeapon(false);
    const onBeatDmg = 5000 - rhyTarget.flesh;
    assert(
      onBeatDmg / Math.max(1, offBeatDmg) >= 1.28 &&
        rhyEng.beatStreak === 1 &&
        rhyEng.beatFlowActive &&
        rhyEng.getRenderState().beatFlowActive,
      `Engage-on-Beat failed to lock Auto-Hold Flow: off=${offBeatDmg}, on=${onBeatDmg}, streak=${rhyEng.beatStreak}, flow=${rhyEng.beatFlowActive}`
    );

    // Same-beat high-RoF held shot (beatClock = 0.56, still inside Beat #1) -> deduped! MUST NOT double-farm beatStreak!
    rhyTarget.flesh = 5000;
    rhyPriv.beatClock = 0.56;
    rhyEng.fireActiveWeapon(true);
    assert(
      rhyEng.beatStreak === 1 && rhyEng.beatFlowActive,
      `High-RoF shot inside same beat double-farmed streak: streak=${rhyEng.beatStreak}`
    );

    // Mid-spray off-beat held shot (beatClock = 0.75) -> fires freely at native RoF & NEVER breaks beatStreak!
    rhyTarget.flesh = 5000;
    rhyPriv.beatClock = 0.75;
    rhyEng.fireActiveWeapon(true);
    const flowMidDmg = 5000 - rhyTarget.flesh;
    assert(
      flowMidDmg > 0 && rhyEng.beatStreak === 1 && rhyEng.beatFlowActive,
      `Auto-Hold Flow off-beat bullet broke streak or jammed: dmg=${flowMidDmg}, streak=${rhyEng.beatStreak}, flow=${rhyEng.beatFlowActive}`
    );

    // Crossing Beat #2 (1.01) while still holding trigger -> auto-upgrades to golden heavy-beat bullet (~1.35x) & streak === 2!
    rhyTarget.flesh = 5000;
    rhyPriv.beatClock = 1.01;
    rhyEng.fireActiveWeapon(true);
    const flowAutoBeatDmg = 5000 - rhyTarget.flesh;
    assert(
      flowAutoBeatDmg / Math.max(1, offBeatDmg) >= 1.28 && rhyEng.beatStreak === 2 && rhyEng.beatFlowActive,
      `Auto-Hold Flow did not auto-upgrade Beat #2 shot: autoBeat=${flowAutoBeatDmg}, off=${offBeatDmg}, streak=${rhyEng.beatStreak}`
    );

    // Continuing through Beat #3 (1.51) & Beat #4 (2.01) under shieldLockedZero -> 4-streak reward (+10 HP, 0 shield leak, -0.8s Q CD)!
    rhyEng.mods.shieldLockedZero = true;
    rhyEng.maxShield = 0;
    rhyEng.shield = 0;
    rhyEng.hp = 50;
    rhyEng.novaCooldown = 10;
    for (const tBeat of [1.51, 2.01]) {
      rhyTarget.flesh = 5000;
      rhyPriv.beatClock = tBeat;
      rhyEng.fireActiveWeapon(true);
    }
    assert(
      rhyEng.beatStreak === 4 && rhyEng.shield === 0 && rhyEng.hp >= 60 && rhyEng.novaCooldown <= 9.25,
      `V9.1 Rhythm Flow 4-streak reward failed: streak=${rhyEng.beatStreak}, shield=${rhyEng.shield}, hp=${rhyEng.hp}, novaCd=${rhyEng.novaCooldown.toFixed(2)}`
    );

    // Manual reload off-beat clears beatFlowActive cleanly WITHOUT wiping player's beatStreak (reload timing removed in V9.2!)
    rhyPriv.beatClock = 2.25;
    rhyGun.ammo = 5;
    rhyEng.startReload(false);
    assert(
      !rhyEng.beatFlowActive && rhyEng.beatStreak === 4,
      `Manual reload off-beat wrongly wiped beatStreak or leaked flow: flow=${rhyEng.beatFlowActive}, streak=${rhyEng.beatStreak}`
    );
    rhyEng.setRhythmMode(false);

    // 22-key tossCoin rebind & reset
    rhyEng.rebindKey('tossCoin', 'KeyY');
    assert(rhyEng.controlPrefs.keybinds.tossCoin === 'KeyY', '22-key tossCoin rebind failed');
    rhyEng.resetKeybinds();
    assert(rhyEng.controlPrefs.keybinds.tossCoin === 'KeyT', 'resetKeybinds did not restore tossCoin to KeyT');

    // V9 + V9.1 Audio Synth headless smoke (including full 128-step 8-bar Cyber-Synthwave soundtrack)
    const v9Synth = new FpsSoundSynth();
    v9Synth.playCoinToss();
    v9Synth.playCoinRicochet(3);
    v9Synth.playParryClang();
    v9Synth.playShrineActivate('mountain');
    v9Synth.playShrineActivate('blood');
    v9Synth.playEnchantForge();
    v9Synth.playBeaconComplete();
    v9Synth.playBeatPulse(true);
    v9Synth.playBeatPulse(false);
    v9Synth.playBeatFlowLock();
    v9Synth.playBeatHit(4);
    for (let st = 0; st < 128; st++) {
      v9Synth.playMusicStep(st, st % 3, st >= 64);
    }

    passed.push('32. V9.2 Streamlined Gameplay (Coin Ricochet + Instant Reload, Knife Parry, Pure Exterminate + Shrines, 5 Enchants & 120 BPM Flow Synthwave)');
  }

  // 33. V10 Four Worlds + Global SUPERHOT Bullet Time Verification
  {
    // 33a. V10/V11 3D World Geometry & Objective/Scenery Meshes Positive Signed Volume Proof
    const v10Arenas: readonly ArenaId[] = [
      'sky-islands',
      'train-heist',
      'speedrun-1',
      'speedrun-2',
      'speedrun-3',
      'speedrun-4',
      'speedrun-5',
    ];
    for (const aid of v10Arenas) {
      for (const theme of ['mocha', 'light'] as const) {
        const pair = buildArenaMeshes(theme, aid);
        const archVol = computeSignedVolume(pair.archMesh);
        const propsVol = pair.propsMesh.vertexCount > 0 ? computeSignedVolume(pair.propsMesh) : 1;
        assert(
          pair.archMesh.vertexCount > 0 && archVol > 0 && propsVol > 0,
          `V10 arena mesh signed volume invalid for ${aid}/${theme}: archVol=${archVol.toFixed(2)}, propsVol=${propsVol.toFixed(2)}`
        );
      }
    }
    for (const kind of ['sky-core', 'train-engine', 'extract-pod', 'finish-gate'] as const) {
      const m = buildObjectiveNodeMesh(kind);
      const vol = computeSignedVolume(m);
      assert(vol > 0 && m.creaseVertexCount > 0, `V10 objective mesh ${kind} invalid: vol=${vol.toFixed(2)}, creases=${m.creaseVertexCount}`);
    }
    const spireMesh = buildDesertSpireMesh();
    assert(
      computeSignedVolume(spireMesh) > 0 && spireMesh.creaseVertexCount > 0,
      `V10 DesertSpire mesh invalid: vol=${computeSignedVolume(spireMesh).toFixed(2)}`
    );

    // 33b. Dynamic Arena Bounds + hasGroundPlane=false Void Physics & Phantom y=0 Raycast Guard
    setActiveArena('sky-islands');
    const farHoriz = resolveHorizontalCollision(42.0, 8.0, 7.0, PLAYER_RADIUS, PLAYER_HEIGHT, [], 'sky-islands');
    assert(farHoriz.x > 40.0, `sky-islands dynamic bounds wrongly clamped at ARENA_HALF: x=${farHoriz.x}`);
    const abyssSupport = sampleSupportHeight(24.0, 26.0, 2.0, PLAYER_RADIUS, 'sky-islands');
    assert(abyssSupport <= -10, `sky-islands open void returned phantom y=0 floor: ${abyssSupport}`);
    const voidRay = raycastWorldGeometry([24.0, 4.0, 26.0], [0, -1, 0], 40, 'sky-islands');
    assert(!voidRay.hit, `sky-islands downward ray over void hit phantom y=0 plane at y=${voidRay.point[1].toFixed(2)}`);

    // 33c. World 1 — Sky Islands (V11 5 Sky Cores + Mid-Run Upgrade Drafts -> Crystal Archon Boss -> Victory + Updraft Rescue)
    const skyEng = new FpsGameEngine(() => {});
    skyEng.setRhythmMode(false);
    skyEng.setBulletTimeMode(false);
    skyEng.setGameMode('sky-islands');
    skyEng.startNewRun('vex');
    const skyHud0 = skyEng.buildHudSnapshot();
    assert(
      skyEng.gameMode === 'sky-islands' &&
        skyEng.arenaId === 'sky-islands' &&
        skyHud0.skyCoresTotal === 5 &&
        skyHud0.skyCoresBroken === 0,
      `Sky Islands init failed: mode=${skyEng.gameMode}, arena=${skyEng.arenaId}, cores=${skyHud0.skyCoresBroken}/${skyHud0.skyCoresTotal}`
    );
    // Regression (Review #2): toggling Rhythm Mode mid-run MUST NOT wipe V10/V11 objectiveNodes!
    skyEng.setRhythmMode(true);
    skyEng.setRhythmMode(false);
    assert(
      skyEng.objectiveNodes.filter((n) => n.kind === 'sky-core').length === 5,
      `setRhythmMode() wiped Sky Islands objectiveNodes: remaining=${skyEng.objectiveNodes.length}`
    );
    // Updraft void rescue
    skyEng.playerX = 24.0;
    skyEng.playerZ = 26.0;
    skyEng.playerY = -13.2;
    skyEng.playerVy = -6.0;
    skyEng.step(0.05);
    assert(
      skyEng.phase === 'playing' && skyEng.playerVy >= 15.0,
      `Sky Islands updraft rescue failed: phase=${skyEng.phase}, vy=${skyEng.playerVy.toFixed(2)}`
    );
    // Destroy all 5 sky cores (picking upgrade drafts at Core #2 & #4) -> spawns Sky Colossus (archon) Boss!
    const shardsBeforeSky = skyEng.meta.vaultShards;
    const skyCores = skyEng.objectiveNodes.filter((n) => n.kind === 'sky-core');
    assert(skyCores.length === 5, `Expected 5 sky-core nodes, got ${skyCores.length}`);
    for (const c of skyCores) {
      skyEng.damageObjectiveNode(c, c.maxHp + 50, [c.x, c.y + 1.0, c.z]);
      if (skyEng.phase === 'upgrade' && skyEng.upgradeChoices.length > 0) {
        skyEng.applyUpgrade(skyEng.upgradeChoices[0].id);
      }
    }
    const skyHudBoss = skyEng.buildHudSnapshot();
    const skyBoss = skyEng.enemies.find((e) => e.kind === 'archon' && !e.dead);
    assert(
      skyHudBoss.skyCoresBroken === 5 &&
        skyHudBoss.skyBossSpawned &&
        Boolean(skyBoss) &&
        skyEng.meta.vaultShards >= shardsBeforeSky + 25,
      `Breaking 5 sky cores failed to spawn Archon Boss or pay shards: broken=${skyHudBoss.skyCoresBroken}, boss=${Boolean(skyBoss)}`
    );
    // Defeating Archon Boss -> phase === 'victory' with VictorySummary & zero residual shake!
    skyEng.damageEnemy(skyBoss!, 99999, 'shock', true, 2.0);
    skyEng.step(0.05);
    const skyVicHud = skyEng.buildHudSnapshot();
    assert(
      skyEng.phase === 'victory' && skyVicHud.victorySummary?.mode === 'sky-islands',
      `Killing Sky Colossus did not enter victory phase: phase=${skyEng.phase}, summary=${skyVicHud.victorySummary?.mode}`
    );

    // 33d. World 2 — Speeding Train Heist (Parallax, Slide Under Laser, Track Knock-Off, Engine Break -> 25s Escape -> Victory & Timeout)
    const trEng = new FpsGameEngine(() => {});
    trEng.setRhythmMode(false);
    trEng.setBulletTimeMode(false);
    trEng.setGameMode('train-heist');
    trEng.startNewRun('titan');
    const scroll0 = trEng.getRenderState().trainScrollDist;
    trEng.step(0.05);
    assert(
      trEng.getRenderState().trainScrollDist > scroll0 + 2.0 && trEng.trainLasers.length === 2,
      `Train Heist scroll or laser gates failed: scroll=${trEng.getRenderState().trainScrollDist}, lasers=${trEng.trainLasers.length}`
    );
    // Sliding underneath beamOn Car 3 laser takes 0 damage; standing tall takes damage!
    const laser0 = trEng.trainLasers[0];
    laser0.phase = 0.2;
    laser0.beamOn = true;
    trEng.playerX = 0;
    trEng.playerY = 1.0;
    trEng.playerZ = laser0.z;
    trEng.invulnTimer = 0;
    trEng.isSliding = true;
    trEng.dashTimer = 0.55;
    (trEng as unknown as { slideElapsed: number; dashDirX: number; dashDirZ: number }).slideElapsed = 0.02;
    (trEng as unknown as { slideElapsed: number; dashDirX: number; dashDirZ: number }).dashDirX = 0;
    (trEng as unknown as { slideElapsed: number; dashDirX: number; dashDirZ: number }).dashDirZ = 0;
    trEng.shield = trEng.maxShield;
    const hpBeforeSlide = trEng.hp + trEng.shield;
    trEng.step(0.05);
    assert(
      trEng.hp + trEng.shield === hpBeforeSlide,
      `Sliding under Car 3 train laser wrongly damaged player: before=${hpBeforeSlide}, after=${trEng.hp + trEng.shield}`
    );
    // Standing tall inside active laser MUST deal damage
    trEng.isSliding = false;
    trEng.dashTimer = 0;
    trEng.playerX = 0;
    trEng.playerY = 1.0;
    trEng.playerZ = laser0.z;
    trEng.invulnTimer = 0;
    trEng.step(0.05);
    assert(
      trEng.hp + trEng.shield < hpBeforeSlide,
      `Standing tall inside active Car 3 train laser dealt 0 damage: before=${hpBeforeSlide}, after=${trEng.hp + trEng.shield}`
    );
    // Knocking enemy off train into desert tracks kills them immediately
    const offTrackEnemy = trEng.spawnEnemy('raider', [8.5, -7.2, -18.0]);
    offTrackEnemy.flesh = 500;
    trEng.step(0.05);
    assert(offTrackEnemy.dead, 'Enemy knocked off train onto desert tracks did not die immediately');

    // Break Car 5 engine core (after unlocking Car 3 Vault Beacon) -> activates 35s self-destruct escape & extract-pod -> Victory!
    const engineNode = trEng.objectiveNodes.find((n) => n.kind === 'train-engine');
    const extractPod = trEng.objectiveNodes.find((n) => n.kind === 'extract-pod');
    assert(
      Boolean(engineNode && engineNode.locked && extractPod && !extractPod.active),
      'Train engine or extract-pod initial locked state invalid'
    );
    // Complete Car 3 Vault Hack Beacon to unlock engine core
    assert(Boolean(trEng.vaultBeacon && trEng.vaultBeacon.active), 'Train Heist missing Car 3 Vault Hack Beacon');
    trEng.playerX = trEng.vaultBeacon!.x;
    trEng.playerY = trEng.vaultBeacon!.y;
    trEng.playerZ = trEng.vaultBeacon!.z;
    trEng.vaultBeacon!.progress = 99.6;
    trEng.step(0.05);
    if (trEng.phase === 'upgrade' && trEng.upgradeChoices.length > 0) {
      trEng.applyUpgrade(trEng.upgradeChoices[0].id);
    }
    assert(trEng.trainVaultUnlocked && !engineNode!.locked, 'Car 3 Vault Hack failed to unlock Train Engine Core');
    trEng.damageObjectiveNode(engineNode!, engineNode!.maxHp + 50, [engineNode!.x, engineNode!.y + 1, engineNode!.z]);
    assert(
      trEng.trainEscapeActive && trEng.trainEscapeTimer >= 34.0 && extractPod!.active,
      `Breaking train engine failed to activate 35s escape & extract-pod: esc=${trEng.trainEscapeActive}, t=${trEng.trainEscapeTimer}, pod=${extractPod!.active}`
    );
    trEng.playerX = extractPod!.x;
    trEng.playerY = extractPod!.y;
    trEng.playerZ = extractPod!.z;
    for (let i = 0; i < 3 && trEng.phase === 'playing'; i++) trEng.step(0.05);
    assert(
      trEng.phase === 'victory' && trEng.buildHudSnapshot().victorySummary?.mode === 'train-heist',
      `Reaching Train Extraction Pod did not trigger victory: phase=${trEng.phase}`
    );

    // 33e. World 3 — 20s Micro-Sandbox Speedrun + Neon White Discard Skills + 0.08s Restart + ACE Medal + Next Course
    const srEng = new FpsGameEngine(() => {});
    srEng.setRhythmMode(false);
    srEng.setBulletTimeMode(false);
    srEng.setSpeedrunCourse('speedrun-1');
    srEng.startNewRun('rift');
    assert(
      srEng.gameMode === 'speedrun' &&
        srEng.arenaId === 'speedrun-1' &&
        srEng.enemies.length === 8 &&
        srEng.weapons.length === 3 &&
        srEng.weapons[0].archetype === 'carbine' &&
        srEng.weapons[1].archetype === 'scatter',
      `Speedrun-1 init failed: mode=${srEng.gameMode}, targets=${srEng.enemies.length}, w0=${srEng.weapons[0]?.archetype}, w1=${srEng.weapons[1]?.archetype}`
    );
    // Regression (Review #1, #3, #4, #5):
    // - After discarding 1 gun (weapons.length === 2), switchSlot(2) MUST reject while switchSlot(3) (knife) MUST work
    // - Discarding ALL 3 guns (weapons.length === 0) MUST NOT crash step/getRenderState/buildHudSnapshot/dashMines
    // - getActiveDiscardSkill reflects current slot (null on 0 guns), while RenderFrameState.lastDiscardSkill preserves sacrificed skill
    // - Non-lethal elemental reaction in Speedrun MUST NOT grant a free weapon
    // - Discard AoE clears stale hitMarkerHeadshot
    srEng.switchSlot(1);
    for (let i = 0; i < 6; i++) srEng.step(0.05);
    const srHmRef = srEng as unknown as { hitMarkerTimer: number; hitMarkerHeadshot: boolean };
    srHmRef.hitMarkerTimer = 0.2;
    srHmRef.hitMarkerHeadshot = true;
    const nearVictim = srEng.enemies[0];
    nearVictim.x = srEng.playerX + 1.5;
    nearVictim.y = srEng.playerY;
    nearVictim.z = srEng.playerZ;
    nearVictim.flesh = 5000;
    assert(srEng.triggerDiscardSkill() && srEng.playerVy >= 13.0 && srEng.weapons.length === 2, `Scatter blast-jump discard failed: vy=${srEng.playerVy}, weapons=${srEng.weapons.length}`);
    assert(
      !srEng.getRenderState().hitMarkerHeadshot && srEng.getRenderState().lastDiscardSkill === 'blast-jump',
      `Discard AoE leaked stale hitMarkerHeadshot or wrong lastDiscardSkill: hs=${srEng.getRenderState().hitMarkerHeadshot}, last=${srEng.getRenderState().lastDiscardSkill}`
    );
    // Slot bounds check at weapons.length === 2
    srEng.switchSlot(2);
    for (let i = 0; i < 6; i++) srEng.step(0.05);
    assert(srEng.activeSlot !== 2, `switchSlot(2) wrongly accepted empty slot when weapons.length=2`);
    srEng.switchSlot(3);
    for (let i = 0; i < 6; i++) srEng.step(0.05);
    assert(srEng.isKnifeActive(), `switchSlot(3) (knife) rejected when weapons.length=2`);
    srEng.switchSlot(0);
    for (let i = 0; i < 6; i++) srEng.step(0.05);
    // Non-lethal elemental reaction MUST NOT grant free weapon
    nearVictim.burnTimer = 2.0;
    srEng.damageEnemy(nearVictim, 10, 'cryo', false, 1.0);
    assert(srEng.weapons.length === 2, `Non-lethal elemental reaction wrongly granted a speedrun soul weapon: weapons=${srEng.weapons.length}`);
    // Aim up & away from targets so discards #2 & #3 do not kill enemies & auto-replenish, genuinely hitting 0 weapons!
    nearVictim.x = 0;
    nearVictim.z = -75;
    srEng.playerX = 0;
    srEng.playerY = 2.0;
    srEng.playerZ = 12.0;
    srEng.yaw = Math.PI;
    srEng.pitch = 0.55;
    // Discard remaining 2 guns -> 0 guns -> step + getRenderState + buildHudSnapshot + dashMines MUST NOT crash!
    assert(srEng.triggerDiscardSkill() && srEng.weapons.length === 1, `Second speedrun discard failed: weapons=${srEng.weapons.length}`);
    assert(srEng.triggerDiscardSkill() && srEng.weapons.length === 0, `Third speedrun discard failed: weapons=${srEng.weapons.length}`);
    srEng.mods.dashMines = true;
    srEng.dashCooldown = 0;
    srEng.triggerSlideDash();
    srEng.step(0.05);
    const zeroGunState = srEng.getRenderState();
    const zeroGunHud = srEng.buildHudSnapshot();
    assert(
      zeroGunState.activeWeapon === null &&
        zeroGunState.isKnifeActive &&
        zeroGunHud.activeDiscardSkill === null &&
        zeroGunState.lastDiscardSkill !== null,
      `0-weapon speedrun state invalid: activeW=${Boolean(zeroGunState.activeWeapon)}, knife=${zeroGunState.isKnifeActive}, discardHud=${zeroGunHud.activeDiscardSkill}`
    );
    // Killing a speedrun target immediately replenishes a fresh soul weapon from 0 -> 1!
    srEng.damageEnemy(srEng.enemies[0], 9999, 'kinetic', true, 1.5);
    assert(srEng.weapons.length === 1 && !srEng.isKnifeActive(), `Killing speedrun target did not replenish soul weapon from 0 guns: weapons=${srEng.weapons.length}`);
    // V11.2 Void fall seamlessly respawns at current stage checkpoint (keeps cleared target dead, refills 3 soul guns & adds +1.5s)!
    srEng.playerY = -9.5;
    srEng.step(0.05);
    assert(
      srEng.phase === 'playing' &&
        srEng.enemies.length === 7 &&
        srEng.weapons.length === 3 &&
        srEng.speedrunRespawns === 1 &&
        srEng.speedrunTimerSec >= 1.5,
      `Speedrun void fall did not respawn cleanly at checkpoint: phase=${srEng.phase}, enemies=${srEng.enemies.length}, weapons=${srEng.weapons.length}, respawns=${srEng.speedrunRespawns}, t=${srEng.speedrunTimerSec}`
    );
    // Clear all 8 targets & cross Finish Gate at 11.2s -> Victory with ACE medal + next course speedrun-2!
    for (const e of [...srEng.enemies]) {
      srEng.damageEnemy(e, 9999, 'kinetic', true, 1.5);
    }
    const finishGate = srEng.objectiveNodes.find((n) => n.kind === 'finish-gate');
    assert(Boolean(finishGate), 'Speedrun-1 missing finish-gate objective node');
    srEng.speedrunTimerSec = 11.2;
    srEng.playerX = finishGate!.x;
    srEng.playerY = finishGate!.y;
    srEng.playerZ = finishGate!.z;
    for (let i = 0; i < 3 && srEng.phase === 'playing'; i++) srEng.step(0.05);
    const srVic = srEng.buildHudSnapshot().victorySummary;
    assert(
      srEng.phase === 'victory' && srVic?.medal === 'ACE' && srVic?.nextSpeedrunCourse === 'speedrun-2',
      `Speedrun ACE victory check failed: phase=${srEng.phase}, medal=${srVic?.medal}, next=${srVic?.nextSpeedrunCourse}`
    );
    srEng.launchNextSpeedrunCourse();
    assert(
      srEng.phase === 'playing' && srEng.arenaId === 'speedrun-2' && srEng.enemies.length === 9,
      `launchNextSpeedrunCourse did not launch speedrun-2: phase=${srEng.phase}, arena=${srEng.arenaId}, targets=${srEng.enemies.length}`
    );

    // 33f. Global SUPERHOT Bullet Time ("Time Moves When You Move") + V10 Audio Smoke
    const btEng = new FpsGameEngine(() => {});
    btEng.setRhythmMode(false);
    btEng.setGameMode('train-heist');
    btEng.setBulletTimeMode(true);
    btEng.startNewRun('vex');
    // Standing completely still -> worldTimeScale decays toward 0.055x!
    for (let i = 0; i < 18; i++) btEng.step(0.05);
    const frozenScale = btEng.getRenderState().worldTimeScale;
    const scrollFrozen0 = btEng.getRenderState().trainScrollDist;
    btEng.step(0.05);
    const scrollFrozenDelta = btEng.getRenderState().trainScrollDist - scrollFrozen0;
    assert(
      frozenScale <= 0.12 && scrollFrozenDelta < 0.6,
      `SUPERHOT Bullet Time failed to slow world while still: scale=${frozenScale.toFixed(3)}, trainDelta=${scrollFrozenDelta.toFixed(3)}`
    );
    // Firing weapon snaps worldTimeScale back toward 1.0x!
    btEng.fireActiveWeapon();
    for (let i = 0; i < 4; i++) btEng.step(0.05);
    assert(
      btEng.getRenderState().worldTimeScale >= 0.72,
      `SUPERHOT Bullet Time failed to resume on action: scale=${btEng.getRenderState().worldTimeScale.toFixed(3)}`
    );
    btEng.setBulletTimeMode(false);

    // V10 Audio Synth headless smoke
    const v10Synth = new FpsSoundSynth();
    v10Synth.playBulletTimeShift(true);
    v10Synth.playBulletTimeShift(false);
    v10Synth.playDiscardBoost('blast-jump');
    v10Synth.playDiscardBoost('phantom-dash');
    v10Synth.playDiscardBoost('meteor-slam');
    v10Synth.playObjectiveBreak();
    v10Synth.playTrainAlarm();
    v10Synth.playVictoryFanfare(true);
    v10Synth.playUpdraftBoost();

    // Restore default active arena to 'plaza' cleanly
    setActiveArena('plaza');

    passed.push('33. V10 Four Worlds + Global SUPERHOT Bullet Time (5 new 3D worlds/meshes, void physics, Sky Islands, Train Heist, 3 Speedruns + Discard Skills & Bullet Time)');
  }

  // 34. V10.1 Movement Silkiness & Physics Regressions (Impact-Only Hitstop, Full-Arc Air Momentum, Slope Snap & Train Ceiling Clamp)
  {
    // 34a. Impact-Only Hitstop: player locomotion advances smoothly during hitstop without freezing!
    const hsEng = new FpsGameEngine(() => {});
    hsEng.setRhythmMode(false);
    hsEng.setBulletTimeMode(false);
    hsEng.setStartArena('plaza');
    hsEng.startNewRun('vex');
    hsEng.enemies = [hsEng.spawnEnemy('raider', [18, 0, -24])];
    hsEng.spawnQueue = [];
    hsEng.playerX = 0;
    hsEng.playerY = 0;
    hsEng.playerZ = 14.0;
    hsEng.playerVx = 0;
    hsEng.playerVy = 0;
    hsEng.playerVz = -8.6;
    hsEng.yaw = 0;
    hsEng.pitch = 0;
    const hsPriv = hsEng as unknown as { hitstopTimer: number; keys: Set<string> };
    hsPriv.keys.add('KeyW');
    hsPriv.hitstopTimer = 0.048;
    const zBeforeHs = hsEng.playerZ;
    hsEng.step(0.03);
    assert(
      hsEng.playerZ < zBeforeHs - 0.15 && hsPriv.hitstopTimer > 0 && hsPriv.hitstopTimer < 0.048,
      `Impact-only hitstop wrongly froze player locomotion: zBefore=${zBeforeHs.toFixed(3)}, zAfter=${hsEng.playerZ.toFixed(3)}, hs=${hsPriv.hitstopTimer.toFixed(4)}`
    );

    // 34b. Full-Arc Airborne Momentum on low-G Sky Islands (no mid-air brake wall past 1.1s!) + Updraft boost
    const airEng = new FpsGameEngine(() => {});
    airEng.setRhythmMode(false);
    airEng.setBulletTimeMode(false);
    airEng.setGameMode('sky-islands');
    airEng.startNewRun('rift');
    airEng.enemies = [];
    airEng.playerX = 0;
    airEng.playerY = 18.0;
    airEng.playerZ = 35.0;
    airEng.playerVx = 0;
    airEng.playerVy = 14.0;
    airEng.playerVz = -20.0;
    airEng.grounded = false;
    const airPriv = airEng as unknown as { keys: Set<string>; jumpBufferTimer: number };
    airPriv.keys.add('KeyW');
    // Simulate 1.25s of airborne low-G flight (previously hit an abrupt air-brake wall at 0.72-0.95s!)
    for (let i = 0; i < 25; i++) airEng.step(0.05);
    const lateAirSpd = Math.hypot(airEng.playerVx, airEng.playerVz);
    assert(
      !airEng.grounded && lateAirSpd > 14.5,
      `Low-G Sky Islands flight hit an air-brake wall past 1.2s: grounded=${airEng.grounded}, speed=${lateAirSpd.toFixed(2)}`
    );
    // Mid-air directional Double Jump redirects toward strafe key (KeyD) without losing speed
    airPriv.keys.delete('KeyW');
    airPriv.keys.add('KeyD');
    airEng.doubleJumpAvailable = true;
    airPriv.jumpBufferTimer = 0.14;
    airEng.step(0.05);
    assert(
      !airEng.doubleJumpAvailable && airEng.playerVx > 5.0 && airEng.playerVy > 9.0,
      `Directional double-jump redirect failed: vx=${airEng.playerVx.toFixed(2)}, vy=${airEng.playerVy.toFixed(2)}`
    );

    // 34c. Downhill Ramp Ground-Snap: sprinting down West Plaza ramp keeps grounded=true continuously (zero micro-bounce!)
    const rampEng = new FpsGameEngine(() => {});
    rampEng.setRhythmMode(false);
    rampEng.setBulletTimeMode(false);
    rampEng.setStartArena('plaza');
    rampEng.startNewRun('vex');
    rampEng.enemies = [rampEng.spawnEnemy('raider', [20, 0, -24])];
    rampEng.spawnQueue = [];
    // West-South ramp: minX=-23.8..-19.2, minZ=10..16.8, yLow=0..yHigh=2.6 (dir=-1 => descending toward +Z!)
    rampEng.playerX = -21.5;
    rampEng.playerZ = 10.6;
    rampEng.playerY = sampleSupportHeight(-21.5, 10.6, 3.0, PLAYER_RADIUS, 'plaza');
    rampEng.playerVx = 0;
    rampEng.playerVy = 0;
    rampEng.playerVz = 10.5;
    rampEng.grounded = true;
    rampEng.yaw = Math.PI; // Facing +Z downhill
    const rampPriv = rampEng as unknown as { keys: Set<string> };
    rampPriv.keys.add('KeyW');
    rampPriv.keys.add('ShiftLeft');
    let airFlickers = 0;
    for (let i = 0; i < 14; i++) {
      rampEng.step(1 / 60);
      if (!rampEng.grounded) airFlickers += 1;
    }
    assert(
      airFlickers === 0 && rampEng.playerZ > 12.2 && rampEng.playerY < 2.0,
      `Downhill ramp ground-snap flickered airborne: airFlickers=${airFlickers}, z=${rampEng.playerZ.toFixed(2)}, y=${rampEng.playerY.toFixed(2)}`
    );

    // 34d. Train Heist Indoor Ceiling Clamp: jumping under Car 3 roof (minY=3.7) & Car 4 deck (minY=3.1) never ejects sideways!
    const ceilEng = new FpsGameEngine(() => {});
    ceilEng.setRhythmMode(false);
    ceilEng.setBulletTimeMode(false);
    ceilEng.setGameMode('train-heist');
    ceilEng.startNewRun('titan');
    ceilEng.enemies = [];
    const ceilPriv = ceilEng as unknown as { jumpBufferTimer: number };
    // Car 3 vault interior (z = -43, roof minY = 3.7)
    ceilEng.playerX = 0;
    ceilEng.playerY = 1.0;
    ceilEng.playerZ = -43.0;
    ceilEng.playerVx = 0;
    ceilEng.playerVy = 0;
    ceilEng.playerVz = 0;
    ceilEng.grounded = true;
    ceilPriv.jumpBufferTimer = 0.14;
    for (let i = 0; i < 16; i++) ceilEng.step(0.05);
    assert(
      Math.abs(ceilEng.playerX) < 1.0 && ceilEng.playerY >= 0.95 && ceilEng.playerY <= 2.0,
      `Train Car 3 indoor jump ejected player sideways through roof: x=${ceilEng.playerX.toFixed(2)}, y=${ceilEng.playerY.toFixed(2)}`
    );
    // Car 4 under upper deck (z = -71, deck minY = 3.1)
    ceilEng.playerX = 0;
    ceilEng.playerY = 1.0;
    ceilEng.playerZ = -71.0;
    ceilEng.playerVx = 0;
    ceilEng.playerVy = 0;
    ceilEng.playerVz = 0;
    ceilEng.grounded = true;
    ceilPriv.jumpBufferTimer = 0.14;
    for (let i = 0; i < 16; i++) ceilEng.step(0.05);
    assert(
      Math.abs(ceilEng.playerX) < 1.0 && ceilEng.playerY >= 0.95 && ceilEng.playerY <= 1.5,
      `Train Car 4 indoor jump ejected player sideways through upper deck: x=${ceilEng.playerX.toFixed(2)}, y=${ceilEng.playerY.toFixed(2)}`
    );

    setActiveArena('plaza');
    passed.push('34. V10.1 Movement Silkiness (impact-only hitstop, full-arc air momentum + double-jump redirect, downhill ramp snap & Train ceiling clamp)');
  }

  // 35. V11 Zero-Shake Safeguard across Victory / Pause / Inventory / Upgrade / GameOver
  {
    const zsEng = new FpsGameEngine(() => {});
    zsEng.setRhythmMode(false);
    zsEng.setBulletTimeMode(false);
    zsEng.setGameMode('sky-islands');
    zsEng.startNewRun('vex');
    // Break all 5 cores -> spawn Archon -> kill Archon (which sets shakeMag=1.5 right before triggerVictory!)
    for (const c of zsEng.objectiveNodes.filter((n) => n.kind === 'sky-core')) {
      zsEng.damageObjectiveNode(c, c.maxHp + 50, [c.x, c.y + 1, c.z]);
      if (zsEng.phase === 'upgrade' && zsEng.upgradeChoices.length > 0) {
        // Also assert Upgrade modal cleared camera shake immediately!
        assert(
          zsEng.getRenderState().shakeMag === 0 && zsEng.getRenderState().camPunchPitch === 0,
          `Upgrade modal left non-zero camera shake: shake=${zsEng.getRenderState().shakeMag}`
        );
        zsEng.applyUpgrade(zsEng.upgradeChoices[0].id);
      }
    }
    const archon = zsEng.enemies.find((e) => e.kind === 'archon' && !e.dead);
    assert(Boolean(archon), 'Zero-shake test failed to spawn Sky Islands Archon');
    zsEng.damageEnemy(archon!, 99999, 'shock', true, 2.0);
    assert(zsEng.phase === 'victory', `Expected victory after Archon kill, got ${zsEng.phase}`);
    const vicState0 = zsEng.getRenderState();
    assert(
      vicState0.shakeMag === 0 && vicState0.camPunchPitch === 0 && vicState0.camPunchRoll === 0 && vicState0.fovKick === 0,
      `Victory screen leaked camera shake/punch: shake=${vicState0.shakeMag}, pitch=${vicState0.camPunchPitch}, fovKick=${vicState0.fovKick}`
    );
    // Simulate 25 RAF frames on Victory screen (elapsed advances, shake MUST stay 0!)
    for (let i = 0; i < 25; i++) zsEng.step(0.05);
    const vicStateAfter = zsEng.getRenderState();
    assert(
      vicStateAfter.shakeMag === 0 && vicStateAfter.camPunchPitch === 0 && vicStateAfter.camPunchRoll === 0,
      `Victory screen shook after stepping elapsed frames: shake=${vicStateAfter.shakeMag}`
    );
    // Pause, Inventory, GameOver & ReturnToTitle zero-shake check
    zsEng.startNewRun('vex');
    (zsEng as unknown as { shakeMag: number }).shakeMag = 1.4;
    zsEng.setPaused(true);
    assert(zsEng.getRenderState().shakeMag === 0, `Pause screen leaked shakeMag=${zsEng.getRenderState().shakeMag}`);
    zsEng.setPaused(false);
    (zsEng as unknown as { shakeMag: number }).shakeMag = 1.2;
    zsEng.setInventoryOpen(true);
    assert(zsEng.getRenderState().shakeMag === 0, `Inventory screen leaked shakeMag=${zsEng.getRenderState().shakeMag}`);
    zsEng.setInventoryOpen(false);
    // FFYL GameOver zero-shake check
    (zsEng as unknown as { shakeMag: number }).shakeMag = 1.5;
    zsEng.ffylActive = true;
    zsEng.ffylTimeLeft = 0.02;
    zsEng.step(0.05);
    assert(zsEng.phase === 'gameover' && zsEng.getRenderState().shakeMag === 0, `GameOver leaked shakeMag=${zsEng.getRenderState().shakeMag}`);
    // ReturnToTitle zero-shake check
    zsEng.startNewRun('vex');
    (zsEng as unknown as { shakeMag: number }).shakeMag = 1.3;
    zsEng.returnToTitle();
    assert(zsEng.phase === 'title' && zsEng.getRenderState().shakeMag === 0, `Title leaked shakeMag=${zsEng.getRenderState().shakeMag}`);

    passed.push('35. V11 Zero-Shake Safeguard (Victory, Upgrade, Pause, Inventory, GameOver & Title guaranteed 0 shake/punch)');
  }

  // 36. V11 Sky Islands Deep Expansion (9 Islands, 5 Cores, Shrine/Goblin/Pylon, Archon 3-Crystal Phase 2 & Tier Escalation)
  {
    const s11 = new FpsGameEngine(() => {});
    s11.setRhythmMode(false);
    s11.setBulletTimeMode(false);
    s11.setGameMode('sky-islands');
    s11.startNewRun('rift');
    assert(
      Boolean(s11.vaultShrine && !s11.vaultShrine.used) &&
        s11.riftPylons.length === 1 &&
        s11.enemies.some((e) => e.kind === 'goblin' && !e.dead),
      `Sky Islands V11 events missing: shrine=${Boolean(s11.vaultShrine)}, pylons=${s11.riftPylons.length}, goblin=${s11.enemies.some((e) => e.kind === 'goblin')}`
    );
    // Regression (Review Blocking #3): step 3.0s at South Spawn -> NE Golden Loot Goblin MUST stay alive on sky-ne (never fall into -14m abyss or tick down while unengaged!)
    const neGoblin = s11.enemies.find((e) => e.kind === 'goblin' && !e.dead)!;
    const gobEsc0 = neGoblin.escapeTimer ?? 22;
    for (let i = 0; i < 60; i++) s11.step(0.05);
    assert(
      !neGoblin.dead &&
        neGoblin.y >= 6.0 &&
        neGoblin.x >= 19.2 &&
        neGoblin.x <= 34.8 &&
        neGoblin.z >= -32.8 &&
        neGoblin.z <= -17.2 &&
        (neGoblin.escapeTimer ?? 0) === gobEsc0,
      `NE Island Goblin fell off island or expired prematurely: dead=${neGoblin.dead}, pos=(${neGoblin.x.toFixed(1)},${neGoblin.y.toFixed(1)},${neGoblin.z.toFixed(1)}), esc=${neGoblin.escapeTimer}`
    );
    // Activate NW Island Vault Shrine
    assert(s11.activateShrine() && s11.mountainStacks === 1, 'Sky Islands NW Mountain Shrine failed to activate');
    // Break all 5 cores & verify UpgradeModal triggers at Core #2 and #4 WITHOUT switching out of sky-islands!
    let upgradeDraftCount = 0;
    for (const c of s11.objectiveNodes.filter((n) => n.kind === 'sky-core')) {
      s11.damageObjectiveNode(c, c.maxHp + 50, [c.x, c.y + 1, c.z]);
      if (s11.phase === 'upgrade') {
        upgradeDraftCount += 1;
        s11.applyUpgrade(s11.upgradeChoices[0].id);
        const resumedHud = s11.buildHudSnapshot();
        assert(
          resumedHud.phase === 'playing' && s11.gameMode === 'sky-islands' && s11.arenaId === 'sky-islands',
          `Sky Islands applyUpgrade corrupted mode/phase: phase=${resumedHud.phase}, mode=${s11.gameMode}`
        );
      }
    }
    assert(upgradeDraftCount === 2, `Expected 2 mid-run Upgrade Drafts on 5 Sky Cores, got ${upgradeDraftCount}`);
    // Sky Colossus Archon half-HP Phase 2 spawns 3 floating shield crystals & becomes shieldInvuln!
    const archon = s11.enemies.find((e) => e.kind === 'archon' && !e.dead)!;
    assert(Boolean(archon), 'Sky Islands Archon missing after 5 cores');
    // Strip Archon shield & armor cleanly to cross the <= 50% Phase 2 threshold
    s11.damageEnemy(archon, archon.maxShield + 50, 'shock', false, 1.0);
    s11.damageEnemy(archon, Math.round(archon.maxArmor * 0.85), 'corrosive', false, 1.0);
    assert(
      Boolean(archon.shieldInvuln) && s11.bossCrystals.length === 3,
      `Sky Archon half-HP did not spawn 3 shield crystals: invuln=${archon.shieldInvuln}, crystals=${s11.bossCrystals.length}`
    );
    // Damage while shieldInvuln MUST deal 0
    const blocked = s11.damageEnemy(archon, 500, 'shock', false, 1.0);
    assert(blocked.dealt === 0, `Shielded Sky Archon took damage before crystals broke: dealt=${blocked.dealt}`);
    // Shatter all 3 crystals via private shatter or direct shot damage
    for (const cr of [...s11.bossCrystals]) {
      (s11 as unknown as { shatterBossCrystal: (c: typeof cr) => void }).shatterBossCrystal(cr);
    }
    assert(!archon.shieldInvuln && archon.state === 'stunned', 'Breaking 3 crystals did not stun & unshield Sky Archon');
    // Regression (Review Blocking #1): verify Archon actually freezes during 3.5s stun AND recovers to 'chase' afterward!
    const stunX0 = archon.x;
    const stunZ0 = archon.z;
    for (let i = 0; i < 10; i++) s11.step(0.05);
    assert(
      archon.state === 'stunned' && Math.hypot(archon.x - stunX0, archon.z - stunZ0) < 0.01,
      `Stunned Sky Archon failed to freeze: state=${archon.state}, moved=${Math.hypot(archon.x - stunX0, archon.z - stunZ0).toFixed(2)}`
    );
    for (let i = 0; i < 65; i++) s11.step(0.05);
    assert(
      archon.state === 'chase' && (archon.stunTimer ?? 0) <= 0,
      `Sky Archon stayed permanently locked in stunned state after 3.5s: state=${archon.state}, timer=${archon.stunTimer}`
    );
    // Kill Archon -> Victory with canContinueTier=true -> Continue to SKY TIER 2 preserving upgrades & arsenal!
    const savedUpgrades = s11.appliedUpgrades.length;
    const savedWeaponId = s11.weapons[0]?.id;
    s11.damageEnemy(archon, 99999, 'shock', true, 2.0);
    const vSum = s11.buildHudSnapshot().victorySummary;
    assert(
      s11.phase === 'victory' && vSum?.canContinueTier === true && vSum?.worldTier === 1,
      `Sky Islands Tier 1 victory missing escalation option: phase=${s11.phase}, tier=${vSum?.worldTier}`
    );
    assert(s11.continueNextWorldTier(), 'continueNextWorldTier() returned false on Sky Islands');
    assert(
      s11.phase === 'playing' &&
        s11.worldTier === 2 &&
        s11.appliedUpgrades.length === savedUpgrades &&
        s11.weapons[0]?.id === savedWeaponId &&
        s11.objectiveNodes.filter((n) => n.kind === 'sky-core' && !n.completed).length === 5 &&
        s11.vaultShrine?.kind === 'blood',
      `Sky Islands Tier 2 escalation lost build or failed reset: tier=${s11.worldTier}, upgs=${s11.appliedUpgrades.length}, shrine=${s11.vaultShrine?.kind}`
    );

    passed.push('36. V11 Sky Islands Deep Expansion (9 islands, 5 cores, Shrine/Goblin/Pylon, 2 Upgrade Drafts, 3-Crystal Archon & Tier 2 Loop)');
  }

  // 37. V11 Train Heist 4-Stage Expansion (Locked Engine, Car 3 Vault Beacon + Pincer Ambush + Upgrade Draft, Car 5 Warden Boss & Tier 2 Loop)
  {
    const t11 = new FpsGameEngine(() => {});
    t11.setRhythmMode(false);
    t11.setBulletTimeMode(false);
    t11.setGameMode('train-heist');
    t11.startNewRun('titan');
    const engNode = t11.objectiveNodes.find((n) => n.kind === 'train-engine')!;
    assert(Boolean(engNode && engNode.locked), 'Train Engine Core should start shield-locked');
    const hp0 = engNode.hp;
    t11.damageObjectiveNode(engNode, 500, [engNode.x, engNode.y + 1, engNode.z]);
    assert(engNode.hp === hp0, `Locked Train Engine Core took damage before Car 3 Vault Hack: hp=${engNode.hp}/${hp0}`);
    // Regression (Review Blocking #2): Vault Coin ricochet [T] MUST skip locked train-engine and hit live Car 1 enemy!
    assert(t11.tossVaultCoin() && t11.vaultCoins.length === 1, 'Train Heist tossVaultCoin failed');
    const coinObj = t11.vaultCoins[0];
    const car1Target = t11.enemies.find((e) => !e.dead)!;
    const car1HpBefore = car1Target.shield + car1Target.armor + car1Target.flesh;
    const coinHitRes = (
      t11 as unknown as {
        resolveCoinRicochet: (
          startCoin: typeof coinObj,
          hitPoint: [number, number, number],
          w: typeof t11.weapons[0],
          shotBaseDmg: number,
          isAmped: boolean
        ) => { hit: boolean; killed: boolean };
      }
    ).resolveCoinRicochet(coinObj, [coinObj.x, coinObj.y, coinObj.z], t11.weapons[0], 180, false);
    const car1HpAfter = car1Target.dead ? 0 : car1Target.shield + car1Target.armor + car1Target.flesh;
    assert(
      coinHitRes.hit &&
        engNode.hp === hp0 &&
        (car1HpAfter < car1HpBefore ||
          t11.enemies.some((e) => e.dead || e.shield + e.armor + e.flesh < e.maxShield + e.maxArmor + e.maxFlesh)),
      `Vault Coin ricochet wrongly locked onto invulnerable train-engine instead of live enemy: engHp=${engNode.hp}/${hp0}, hit=${coinHitRes.hit}`
    );

    // Enter Car 3 & hold Vault Hack Beacon from 0 -> 100% (verifies pincer ambush + laser shutdown + Upgrade Draft!)
    const vb = t11.vaultBeacon!;
    assert(Boolean(vb && vb.active), 'Train Heist Car 3 Vault Beacon missing');
    t11.playerX = vb.x;
    t11.playerY = vb.y;
    t11.playerZ = vb.z;
    t11.invulnTimer = 20;
    for (let i = 0; i < 240 && t11.phase === 'playing'; i++) {
      t11.step(0.05);
    }
    assert(
      t11.phase === 'upgrade' &&
        t11.trainVaultUnlocked &&
        !engNode.locked &&
        t11.trainLasers.every((g) => !g.active) &&
        t11.enchantScrolls >= 1,
      `Car 3 Vault Hack completion failed: phase=${t11.phase}, unlocked=${t11.trainVaultUnlocked}, scrolls=${t11.enchantScrolls}`
    );
    t11.applyUpgrade(t11.upgradeChoices[0].id);
    assert(t11.phase === 'playing' && t11.gameMode === 'train-heist', 'Train Heist applyUpgrade did not resume playing');

    // Advance to Car 5 -> spawns Armored Warden Boss -> destroy Engine Core -> re-arms lasers & 35s escape -> Extract -> Tier 2!
    t11.playerZ = -86;
    t11.step(0.05);
    assert(t11.trainBossSpawned && t11.enemies.some((e) => e.kind === 'boss'), 'Car 5 did not spawn Express Warden Boss');
    t11.damageObjectiveNode(engNode, engNode.maxHp + 100, [engNode.x, engNode.y + 1, engNode.z]);
    assert(
      t11.trainEscapeActive && t11.trainEscapeTimer >= 34.0 && t11.trainLasers.every((g) => g.active),
      `Engine break did not re-arm lasers or start 35s escape: timer=${t11.trainEscapeTimer}`
    );
    const pod = t11.objectiveNodes.find((n) => n.kind === 'extract-pod')!;
    t11.playerX = pod.x;
    t11.playerY = pod.y;
    t11.playerZ = pod.z;
    for (let i = 0; i < 3 && t11.phase === 'playing'; i++) t11.step(0.05);
    assert(
      t11.phase === 'victory' && t11.buildHudSnapshot().victorySummary?.canContinueTier === true,
      `Train Heist victory missing Tier 2 continuation: phase=${t11.phase}`
    );
    assert(t11.continueNextWorldTier() && t11.worldTier === 2 && t11.appliedUpgrades.length === 1 && !t11.trainVaultUnlocked, 'Train Heist Tier 2 escalation failed');

    passed.push('37. V11 Train Heist 4-Stage Loop (Locked Engine, Car 3 Vault Beacon + Upgrade Draft, Car 5 Warden Boss, 35s Escape & Tier 2 Loop)');
  }

  // 38. V11 Speedrun 5 Courses + DEV Red Medal + 5-Stage Seamless RUSH MARATHON
  {
    const sr11 = new FpsGameEngine(() => {});
    sr11.setRhythmMode(false);
    sr11.setBulletTimeMode(false);
    // 38a. DEV Red Medal verification on speedrun-1 (<= 10.8s)
    sr11.setSpeedrunCourse('speedrun-1');
    sr11.startNewRun('vex');
    for (const e of [...sr11.enemies]) sr11.damageEnemy(e, 9999, 'kinetic', true, 1.5);
    const g1 = sr11.objectiveNodes.find((n) => n.kind === 'finish-gate')!;
    sr11.speedrunTimerSec = 9.4;
    sr11.playerX = g1.x;
    sr11.playerY = g1.y;
    sr11.playerZ = g1.z;
    for (let i = 0; i < 3 && sr11.phase === 'playing'; i++) sr11.step(0.05);
    assert(
      sr11.phase === 'victory' && sr11.buildHudSnapshot().victorySummary?.medal === 'DEV',
      `Speedrun DEV Red Medal check failed: medal=${sr11.buildHudSnapshot().victorySummary?.medal}`
    );

    // 38b. 5-Stage Seamless RUSH MARATHON (speedrun-1 -> speedrun-5 without leaving 'playing')
    sr11.startSpeedrunRush();
    assert(
      sr11.phase === 'playing' && sr11.speedrunRushActive && sr11.arenaId === 'speedrun-1' && sr11.speedrunRushStageIndex === 0,
      `startSpeedrunRush init failed: arena=${sr11.arenaId}, rush=${sr11.speedrunRushActive}`
    );
    const expectedArenas: readonly ArenaId[] = ['speedrun-1', 'speedrun-2', 'speedrun-3', 'speedrun-4', 'speedrun-5'];
    for (let stage = 0; stage < 5; stage++) {
      assert(sr11.arenaId === expectedArenas[stage], `Rush stage ${stage + 1} arena mismatch: ${sr11.arenaId}`);
      for (const e of [...sr11.enemies]) sr11.damageEnemy(e, 9999, 'kinetic', true, 1.5);
      const gate = sr11.objectiveNodes.find((n) => n.kind === 'finish-gate')!;
      sr11.playerX = gate.x;
      sr11.playerY = gate.y;
      sr11.playerZ = gate.z;
      sr11.step(0.05);
      if (stage < 4) {
        assert(
          sr11.phase === 'playing' && sr11.speedrunRushStageIndex === stage + 1,
          `Rush stage ${stage + 1} did not seamlessly transition to stage ${stage + 2}: phase=${sr11.phase}, idx=${sr11.speedrunRushStageIndex}`
        );
      }
    }
    const rushVic = sr11.buildHudSnapshot().victorySummary;
    const rushBest = sr11.buildHudSnapshot().speedrunRushBest;
    assert(
      sr11.phase === 'victory' &&
        rushVic?.isSpeedrunRush === true &&
        rushVic?.rushStageSplits?.length === 5 &&
        rushBest?.stageSplits?.length === 5 &&
        rushVic?.medal === 'DEV' &&
        sr11.getRenderState().shakeMag === 0,
      `5-Stage Rush Marathon victory invalid: phase=${sr11.phase}, rush=${rushVic?.isSpeedrunRush}, splits=${rushVic?.rushStageSplits?.length}, savedSplits=${rushBest?.stageSplits?.length}, medal=${rushVic?.medal}`
    );
    // Restarting from Rush Victory cleanly restarts Stage 1 of Rush!
    sr11.restartSpeedrun();
    assert(
      sr11.phase === 'playing' && sr11.speedrunRushActive && sr11.arenaId === 'speedrun-1' && sr11.speedrunRushStageIndex === 0,
      'restartSpeedrun() from Rush did not restart Stage 1 of Rush'
    );

    setActiveArena('plaza');
    passed.push('38. V11 Speedrun 5 Courses + DEV Red Medal + 5-Stage Seamless RUSH MARATHON');
  }

  // 39. V11.2 Multi-Train Routes (3 Distinct Express Trains, Car 4 Pylons, Orbital Archon, Foundry Twin Cores & Tier Auto-Rotation)
  {
    const cpMesh = buildObjectiveNodeMesh('checkpoint');
    assert(computeSignedVolume(cpMesh) > 0, `Checkpoint 3D mesh non-positive volume: ${computeSignedVolume(cpMesh)}`);
    for (const trainId of ['train-heist', 'train-orbital', 'train-foundry'] as const) {
      const m = buildArenaMeshes('mocha', trainId);
      assert(
        computeSignedVolume(m.archMesh) > 0 && computeSignedVolume(m.propsMesh) > 0,
        `Train route ${trainId} mesh signed volume invalid: arch=${computeSignedVolume(m.archMesh)}, props=${computeSignedVolume(m.propsMesh)}`
      );
    }

    // 39a. Route 1 (train-heist) Car 4 Rift Pylons -> Tier 2 auto-rotates to Route 2 (train-orbital)!
    const trRot = new FpsGameEngine(() => {});
    trRot.setRhythmMode(false);
    trRot.setBulletTimeMode(false);
    trRot.setTrainRoute('train-heist');
    trRot.startNewRun('titan');
    trRot.playerZ = -65;
    trRot.step(0.05);
    assert(
      trRot.riftPylons.length === 2,
      `Train Car 4 did not spawn 2 onboard Rift Pylons: count=${trRot.riftPylons.length}`
    );
    // Regression (Review Blocking #1): void fall near Car 5 nose (-107) MUST snap clear of solid nose wall (maxZ = -103.5)!
    trRot.playerZ = -107;
    trRot.playerY = -8;
    trRot.step(0.05);
    assert(
      trRot.playerZ >= -102.0 && trRot.playerY >= 1.0,
      `Train Car 5 nose void rescue clipped inside prow wall: z=${trRot.playerZ}, y=${trRot.playerY}`
    );
    assert(
      trRot.continueNextWorldTier() && trRot.arenaId === 'train-orbital' && trRot.trainRouteId === 'train-orbital',
      `Train Tier 2 did not rotate from train-heist -> train-orbital: arena=${trRot.arenaId}`
    );

    // 39b. Route 2 (train-orbital): Car 3 Goblin, Car 5 Flying Archon (3 crystals) & open-gap safe deck snap!
    trRot.playerZ = -48;
    trRot.step(0.05);
    assert(
      trRot.enemies.some((e) => e.kind === 'goblin'),
      'Orbital Maglev Car 3 did not spawn Golden Loot Goblin'
    );
    trRot.playerZ = -96;
    trRot.step(0.05);
    const orbArchon = trRot.enemies.find((e) => e.kind === 'archon');
    assert(Boolean(orbArchon), 'Orbital Maglev Car 5 did not spawn Flying Archon Boss');
    trRot.damageEnemy(orbArchon!, orbArchon!.maxShield + 50, 'shock', false, 1.0, false, true);
    trRot.damageEnemy(orbArchon!, Math.round(orbArchon!.maxArmor + orbArchon!.maxFlesh * 0.55), 'corrosive', false, 1.0, false, true);
    assert(
      Boolean(orbArchon!.shieldInvuln) && trRot.bossCrystals.length === 3,
      `Orbital Archon half-HP did not spawn 3 shield crystals: invuln=${orbArchon!.shieldInvuln}, crystals=${trRot.bossCrystals.length}`
    );
    // Void fall right inside open 6m gap (z = -33) snaps cleanly onto a walkable deck!
    trRot.playerZ = -33;
    trRot.playerY = -12;
    trRot.step(0.05);
    assert(
      trRot.playerY >= 1.5 && (trRot.playerZ >= -31 || trRot.playerZ <= -37),
      `Orbital open-gap void rescue failed to snap onto nearest deck: y=${trRot.playerY}, z=${trRot.playerZ}`
    );

    // 39c. Tier 3 auto-rotates to Route 3 (train-foundry): Car 2 Risk Shrine + Car 5 Twin Engine Cores + floor-safe drops!
    assert(
      trRot.continueNextWorldTier() && trRot.arenaId === 'train-foundry' && trRot.trainRouteId === 'train-foundry',
      `Train Tier 3 did not rotate to train-foundry: arena=${trRot.arenaId}`
    );
    assert(Boolean(trRot.vaultShrine && !trRot.vaultShrine.used), 'Hellfire Foundry Car 2 Vault Shrine missing');
    // Regression (Review Blocking #4): Car 2 Shrine activation MUST drop reward loot on Car 2 floor (NOT sucked onto roof y>=4.2)!
    trRot.playerX = trRot.vaultShrine!.x;
    trRot.playerY = trRot.vaultShrine!.y;
    trRot.playerZ = trRot.vaultShrine!.z;
    assert(trRot.activateShrine() && trRot.loots.length >= 1, 'Hellfire Foundry Car 2 Shrine failed to drop reward loot');
    for (let i = 0; i < 18; i++) trRot.step(0.05);
    assert(
      trRot.loots.every((l) => l.y < 2.5),
      `Enclosed train loot was sucked onto roof: maxY=${Math.max(...trRot.loots.map((l) => l.y))}`
    );
    const foundryEngines = trRot.objectiveNodes.filter((n) => n.kind === 'train-engine');
    assert(foundryEngines.length === 2, `Hellfire Foundry should have 2 twin engine cores: count=${foundryEngines.length}`);
    // Unlock engine shields via Car 3 beacon flag & verify 1/2 does NOT start escape while 2/2 DOES!
    for (const eng of foundryEngines) eng.locked = false;
    trRot.trainVaultUnlocked = true;
    trRot.damageObjectiveNode(foundryEngines[0], foundryEngines[0].maxHp + 100);
    assert(
      !trRot.trainEscapeActive && trRot.buildHudSnapshot().trainEnginesBroken === 1 && trRot.buildHudSnapshot().trainEnginesTotal === 2,
      `Breaking 1/2 Foundry cores prematurely triggered escape: escape=${trRot.trainEscapeActive}`
    );
    trRot.damageObjectiveNode(foundryEngines[1], foundryEngines[1].maxHp + 100);
    assert(
      trRot.trainEscapeActive && trRot.trainEscapeTimer >= 34.0,
      `Breaking 2/2 Foundry cores did not start 35s escape: escape=${trRot.trainEscapeActive}`
    );
    // Tier 4 cycles cleanly back to train-heist
    assert(
      trRot.continueNextWorldTier() && trRot.arenaId === 'train-heist',
      `Train Tier 4 did not wrap back to train-heist: arena=${trRot.arenaId}`
    );

    // 39d. Regression: Car 3 Vault Beacon & Couplings 2->3 / 3->4 MUST stay 100% unobstructed by ground jump pads!
    for (const routeId of ['train-heist', 'train-foundry'] as const) {
      const cfg = getArenaConfig(routeId);
      const padRadius = 1.85;
      for (const pad of cfg.jumpPadSpots) {
        if (pad.pos[1] > 1.5) continue;
        const hitsCpl23 = pad.pos[2] + padRadius >= -33 && pad.pos[2] - padRadius <= -27 && Math.abs(pad.pos[0]) - padRadius < 1.5;
        const hitsCpl34 = pad.pos[2] + padRadius >= -57 && pad.pos[2] - padRadius <= -53 && Math.abs(pad.pos[0]) - padRadius < 1.5;
        assert(
          !hitsCpl23 && !hitsCpl34,
          `Ground jump pad ${pad.id} on ${routeId} blocks center coupling corridor: pos=${JSON.stringify(pad.pos)}`
        );
      }

      const walkEng = new FpsGameEngine(() => {});
      walkEng.setRhythmMode(false);
      walkEng.setBulletTimeMode(false);
      walkEng.setTrainRoute(routeId);
      walkEng.startNewRun('titan');
      walkEng.enemies = [];
      walkEng.trainLasers = [];
      walkEng.playerX = 0;
      walkEng.playerY = 1.0;
      walkEng.playerZ = -24.0;
      walkEng.playerVx = 0;
      walkEng.playerVy = 0;
      walkEng.playerVz = 0;
      walkEng.yaw = 0;
      walkEng.grounded = true;
      const walkPriv = walkEng as unknown as { keys: Set<string>; invulnTimer: number };
      walkPriv.keys.add('KeyW');
      walkPriv.invulnTimer = 20;
      let maxWalkY = 1.0;
      for (let i = 0; i < 60 && walkEng.playerZ > -41.5; i++) {
        walkEng.step(0.05);
        maxWalkY = Math.max(maxWalkY, walkEng.playerY);
      }
      assert(
        Math.abs(maxWalkY - 1.0) < 1e-4 &&
          walkEng.playerZ <= -41.0 &&
          Boolean(walkEng.vaultBeacon?.inside),
        `Walking x=0 from z=-24 into ${routeId} Car 3 Vault Beacon failed or got catapulted: maxY=${maxWalkY.toFixed(2)}, z=${walkEng.playerZ.toFixed(2)}, inside=${walkEng.vaultBeacon?.inside}`
      );

      // Also verify unobstructed center walkthrough across Coupling 3->4 (z=-51.5 -> -56.2, zero jump-pad launch!)
      walkEng.playerX = 0;
      walkEng.playerY = 1.0;
      walkEng.playerZ = -51.5;
      walkEng.playerVx = 0;
      walkEng.playerVy = 0;
      walkEng.playerVz = 0;
      walkEng.grounded = true;
      let cpl34Launched = false;
      for (let i = 0; i < 20 && walkEng.playerZ > -56.1; i++) {
        walkEng.step(0.05);
        if (!walkEng.grounded || walkEng.playerVy > 0.5 || walkEng.playerY > 1.35) {
          cpl34Launched = true;
        }
      }
      assert(
        !cpl34Launched && walkEng.playerZ <= -55.5,
        `Walking x=0 across ${routeId} Coupling 3->4 got catapulted by jump pad: y=${walkEng.playerY.toFixed(2)}, vy=${walkEng.playerVy.toFixed(2)}, z=${walkEng.playerZ.toFixed(2)}`
      );
    }
    // Also verify train-orbital to-pad-1 clears Coupling 1->2 center corridor (z in [-8, -2], |x| < 1.5)
    {
      const orbCfg = getArenaConfig('train-orbital');
      const padRadius = 1.85;
      for (const pad of orbCfg.jumpPadSpots) {
        if (pad.pos[1] > 1.5) continue;
        const hitsCpl12 = pad.pos[2] + padRadius >= -8 && pad.pos[2] - padRadius <= -2 && Math.abs(pad.pos[0]) - padRadius < 1.5;
        assert(!hitsCpl12, `Ground jump pad ${pad.id} on train-orbital blocks Coupling 1->2: pos=${JSON.stringify(pad.pos)}`);
      }
    }

    passed.push('39. V11.2 Three Distinct Express Train Routes (Car 4 Pylons, Orbital Archon, Foundry Twin Cores & Tier Auto-Rotation)');
  }

  // 40. V11.2 Speedrun 3D Checkpoints + Rush Stage-Preserving Respawn & Stage Restart
  {
    for (const cid of ['speedrun-1', 'speedrun-2', 'speedrun-3', 'speedrun-4', 'speedrun-5'] as const) {
      const cfg = getArenaConfig(cid);
      const cpCount = (cfg.objectiveSpots ?? []).filter((s) => s.kind === 'checkpoint').length;
      assert(cpCount >= 2, `Speedrun course ${cid} missing checkpoints: count=${cpCount}`);
    }

    const cpEng = new FpsGameEngine(() => {});
    cpEng.setRhythmMode(false);
    cpEng.setBulletTimeMode(false);
    cpEng.startSpeedrunRush();
    // Advance cleanly from Stage 1 -> Stage 2 -> Stage 3 (speedrun-3, index 2)
    for (let st = 0; st < 2; st++) {
      for (const e of [...cpEng.enemies]) cpEng.damageEnemy(e, 9999, 'kinetic', true, 1.5);
      const gate = cpEng.objectiveNodes.find((n) => n.kind === 'finish-gate')!;
      cpEng.playerX = gate.x;
      cpEng.playerY = gate.y;
      cpEng.playerZ = gate.z;
      cpEng.step(0.05);
    }
    assert(
      cpEng.arenaId === 'speedrun-3' && cpEng.speedrunRushStageIndex === 2 && cpEng.enemies.length === 10,
      `Rush did not reach Stage 3 cleanly: arena=${cpEng.arenaId}, idx=${cpEng.speedrunRushStageIndex}, enemies=${cpEng.enemies.length}`
    );

    // Kill 2 targets, trigger Checkpoint 1A on Stage 3, discard a gun, then fall into the void!
    cpEng.damageEnemy(cpEng.enemies[0], 9999, 'kinetic', true, 1.5);
    cpEng.damageEnemy(cpEng.enemies[0], 9999, 'kinetic', true, 1.5);
    const cp1 = cpEng.objectiveNodes.find((n) => n.kind === 'checkpoint')!;
    cpEng.playerX = cp1.x;
    cpEng.playerY = cp1.y;
    cpEng.playerZ = cp1.z;
    cpEng.step(0.05);
    assert(
      cp1.completed && cpEng.speedrunCheckpointIndex === 1,
      `Stage 3 checkpoint failed to activate: completed=${cp1.completed}, idx=${cpEng.speedrunCheckpointIndex}`
    );
    // Switch to slot 0 (carbine phantom-dash) facing backward (+Z) away from enemies so discard cleanly drops weapons 3 -> 2
    cpEng.activeSlot = 0;
    cpEng.yaw = Math.PI;
    cpEng.pitch = 0.4;
    assert(cpEng.triggerDiscardSkill() && cpEng.weapons.length === 2, `Discard before fall failed: weapons=${cpEng.weapons.length}`);

    // Void fall MUST stay on Stage 3 at Checkpoint 1A, keep 2 kills dead, and replenish 3 full-mag guns!
    cpEng.playerY = -10.5;
    cpEng.step(0.05);
    assert(
      cpEng.phase === 'playing' &&
        cpEng.arenaId === 'speedrun-3' &&
        cpEng.speedrunRushStageIndex === 2 &&
        Math.hypot(cpEng.playerX - cp1.x, cpEng.playerZ - cp1.z) < 0.5 &&
        cpEng.enemies.length === 8 &&
        cpEng.weapons.length === 3 &&
        cpEng.speedrunRespawns === 1,
      `Void fall broke Rush stage or checkpoint respawn: arena=${cpEng.arenaId}, idx=${cpEng.speedrunRushStageIndex}, enemies=${cpEng.enemies.length}, weapons=${cpEng.weapons.length}, respawns=${cpEng.speedrunRespawns}`
    );

    // Lethal enemy damage in Speedrun/Rush MUST respawn at checkpoint (NO FFYL, NO GameOver, NO Stage 1 reset!)
    cpEng.invulnTimer = 0;
    cpEng.damagePlayer(99999, 0, -40);
    assert(
      cpEng.phase === 'playing' &&
        !cpEng.ffylActive &&
        cpEng.arenaId === 'speedrun-3' &&
        cpEng.speedrunRushStageIndex === 2 &&
        cpEng.speedrunRespawns === 2 &&
        cpEng.hp === cpEng.maxHp,
      `Lethal damage in Rush did not seamlessly respawn at checkpoint: phase=${cpEng.phase}, ffyl=${cpEng.ffylActive}, idx=${cpEng.speedrunRushStageIndex}`
    );

    // Pressing [R] / restartSpeedrun() mid-Rush restarts ONLY Stage 3 (never kicks back to Stage 1!)
    cpEng.restartSpeedrun();
    assert(
      cpEng.phase === 'playing' &&
        cpEng.arenaId === 'speedrun-3' &&
        cpEng.speedrunRushStageIndex === 2 &&
        cpEng.enemies.length === 10 &&
        cpEng.speedrunCheckpointIndex === 0,
      `restartSpeedrun() mid-Rush wrongly kicked back to Stage 1: arena=${cpEng.arenaId}, idx=${cpEng.speedrunRushStageIndex}`
    );

    // Explicit restartSpeedrunRushFromStart() resets back to Stage 1!
    cpEng.restartSpeedrunRushFromStart();
    assert(
      cpEng.phase === 'playing' && cpEng.arenaId === 'speedrun-1' && cpEng.speedrunRushStageIndex === 0,
      `restartSpeedrunRushFromStart() did not reset to Stage 1: arena=${cpEng.arenaId}, idx=${cpEng.speedrunRushStageIndex}`
    );

    setActiveArena('plaza');
    passed.push('40. V11.2 Speedrun 3D Checkpoints + Rush Stage-Preserving Respawn & Stage Restart');
  }

  // 41. V11.3 Grand Campaign 11-Stage Seamless Marathon (Plaza W5 -> Citadel W10 -> Sky -> 3 Trains -> Speedrun 01-05, Retry & Zero-Shake)
  {
    assert(CAMPAIGN_STAGES.length === 11, `CAMPAIGN_STAGES should have 11 stages: len=${CAMPAIGN_STAGES.length}`);
    const camp = new FpsGameEngine(() => {});
    camp.setRhythmMode(false);
    camp.setBulletTimeMode(false);
    camp.startCampaignRun('vex');
    assert(
      camp.phase === 'playing' &&
        camp.campaignActive &&
        camp.campaignStageIndex === 0 &&
        camp.arenaId === 'plaza' &&
        camp.gameMode === 'arena' &&
        camp.wave === 1,
      `Grand Campaign did not start on Stage 1 Plaza: phase=${camp.phase}, active=${camp.campaignActive}, arena=${camp.arenaId}, wave=${camp.wave}`
    );

    // Apply a signature build upgrade during Stage 1 to verify cross-world carryover across Stages 1..6!
    const setCampPhase = (p: typeof camp.phase) => {
      camp.phase = p;
    };
    setCampPhase('upgrade');
    camp.applyUpgrade('heavy-caliber');
    assert(
      camp.phase === 'playing' && camp.appliedUpgrades.includes('heavy-caliber'),
      'Failed to apply heavy-caliber during Campaign Stage 1'
    );

    // 41a. Stage 1 (Plaza W5) clear -> 0.15s seamless advance to Stage 2 (Citadel W6), NO UpgradeModal / NO Portal stop!
    camp.wave = 5;
    camp.spawnQueue = [];
    camp.enemies = [];
    camp.riftPylons = [];
    camp.waveClearDelay = 0;
    for (let i = 0; i < 4; i++) camp.step(0.05);
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 1 &&
        camp.arenaId === 'citadel' &&
        camp.gameMode === 'arena' &&
        camp.wave === 6 &&
        camp.campaignSplits.length === 1 &&
        camp.weapons[0].level >= 6 &&
        camp.appliedUpgrades.includes('heavy-caliber') &&
        camp.backpack.length >= 1,
      `Stage 1 -> Stage 2 seamless transition failed: phase=${camp.phase}, idx=${camp.campaignStageIndex}, arena=${camp.arenaId}, wave=${camp.wave}, splits=${camp.campaignSplits.length}`
    );

    // 41b. Stage 2 (Citadel W10) clear -> 0.15s seamless advance to Stage 3 (Sky Islands T2) keeping full gear & build!
    camp.wave = 10;
    camp.spawnQueue = [];
    camp.enemies = [];
    camp.riftPylons = [];
    camp.waveClearDelay = 0;
    for (let i = 0; i < 4; i++) camp.step(0.05);
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 2 &&
        camp.arenaId === 'sky-islands' &&
        camp.gameMode === 'sky-islands' &&
        camp.worldTier === 2 &&
        camp.campaignSplits.length === 2 &&
        camp.appliedUpgrades.includes('heavy-caliber'),
      `Stage 2 -> Stage 3 seamless transition failed: phase=${camp.phase}, idx=${camp.campaignStageIndex}, arena=${camp.arenaId}, tier=${camp.worldTier}`
    );

    // 41c. Stage 3 (Sky Islands): break all 5 cores -> kill Archon with >=2 active projectiles -> deferred 0.12s advance to Stage 4 (zero mid-loop crash!)
    const skyCores = camp.objectiveNodes.filter((n) => n.kind === 'sky-core');
    assert(skyCores.length === 5, `Campaign Sky Islands should have 5 cores: ${skyCores.length}`);
    for (const c of skyCores) {
      camp.damageObjectiveNode(c, c.maxHp + 500);
      // If Core 3/5 opened mid-stage upgrade draft, pick cleanly (avoid 'vamp-siphon' reserved for 41e rollback assertion)
      if (camp.phase === 'upgrade' && camp.upgradeChoices.length > 0) {
        const safePick = camp.upgradeChoices.find((u) => u.id !== 'vamp-siphon') ?? camp.upgradeChoices[0];
        camp.applyUpgrade(safePick.id);
      }
    }
    const skyArchon = camp.enemies.find((e) => e.kind === 'archon');
    assert(Boolean(skyArchon), 'Campaign Sky Islands Archon did not spawn after 5 cores');
    // Regression (Review Blocking #1): killing Sky Archon while 2 micro-missiles are live MUST NOT crash backward-indexed loops!
    camp.microMissiles.push(
      { id: 99001, x: skyArchon!.x, y: skyArchon!.y + 1, z: skyArchon!.z, vx: 0, vy: 0, vz: 0, element: 'shock', rgb: [0, 0.8, 1], damage: 999999, life: 2, maxLife: 2 },
      { id: 99002, x: skyArchon!.x, y: skyArchon!.y + 1, z: skyArchon!.z, vx: 0, vy: 0, vz: 0, element: 'incendiary', rgb: [1, 0.3, 0.1], damage: 999999, life: 2, maxLife: 2 }
    );
    camp.damageEnemy(skyArchon!, 999999, 'shock', false, 1.0, false, true);
    if (skyArchon!.shieldInvuln) {
      for (const cr of camp.bossCrystals) cr.hp = 0;
      camp.bossCrystals = [];
      skyArchon!.shieldInvuln = false;
    }
    for (let i = 0; i < 6 && camp.campaignStageIndex === 2; i++) camp.step(0.05);
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 3 &&
        camp.arenaId === 'train-heist' &&
        camp.gameMode === 'train-heist' &&
        camp.worldTier === 2 &&
        camp.campaignSplits.length === 3 &&
        camp.appliedUpgrades.includes('heavy-caliber'),
      `Stage 3 -> Stage 4 deferred transition failed: phase=${camp.phase}, idx=${camp.campaignStageIndex}, arena=${camp.arenaId}`
    );

    // Helper to clear current Campaign Train stage cleanly (step past 48ms engine-kill hitstop)
    const clearCampaignTrain = () => {
      const startIdx = camp.campaignStageIndex;
      camp.trainVaultUnlocked = true;
      for (const eng of camp.objectiveNodes.filter((n) => n.kind === 'train-engine')) {
        eng.locked = false;
        camp.damageObjectiveNode(eng, eng.maxHp + 500);
      }
      assert(camp.trainEscapeActive, `Train engine kill did not activate escape on ${camp.arenaId}`);
      const pod = camp.objectiveNodes.find((n) => n.kind === 'extract-pod')!;
      camp.playerX = pod.x;
      camp.playerY = pod.y;
      camp.playerZ = pod.z;
      for (let i = 0; i < 3 && camp.campaignStageIndex === startIdx && camp.phase === 'playing'; i++) {
        camp.step(0.05);
      }
    };

    // 41d. Stage 4 (train-heist) -> Stage 5 (train-orbital T3)
    clearCampaignTrain();
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 4 &&
        camp.arenaId === 'train-orbital' &&
        camp.worldTier === 3 &&
        camp.campaignSplits.length === 4,
      `Stage 4 -> Stage 5 seamless transition failed: idx=${camp.campaignStageIndex}, arena=${camp.arenaId}, tier=${camp.worldTier}`
    );

    // 41e. Stage 5 Mid-Stage GameOver + Stage-Preserving Retry Snapshot Proof (NO stage-1 reset, NO upgrade/score/shard/leaderboard farming, transient reset!)
    const scoreAtStage5Entry = camp.score;
    const killsAtStage5Entry = camp.kills;
    const shardsBeforeFail = camp.meta.vaultShards;
    const lbLenBeforeFail = camp.leaderboard.length;
    setCampPhase('upgrade');
    camp.applyUpgrade('vamp-siphon');
    camp.score += 750;
    camp.kills += 3;
    camp.anarchyStacks = 9;
    camp.activeReload.perfectBuffShots = 4;
    (camp as unknown as { crouchToggleActive: boolean }).crouchToggleActive = true;
    assert(camp.appliedUpgrades.includes('vamp-siphon'), 'Mid-stage upgrade failed before retry test');
    camp.trainEscapeActive = true;
    camp.trainEscapeTimer = 0.01;
    camp.step(0.05);
    assert(
      camp.phase === 'gameover' &&
        camp.meta.vaultShards === shardsBeforeFail &&
        camp.leaderboard.length === lbLenBeforeFail,
      `Campaign gameover leaked shards or leaderboard entry: phase=${camp.phase}, shards=${camp.meta.vaultShards}/${shardsBeforeFail}, lb=${camp.leaderboard.length}/${lbLenBeforeFail}`
    );
    assert(camp.retryCurrentCampaignStage(), 'retryCurrentCampaignStage() returned false');
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 4 &&
        camp.arenaId === 'train-orbital' &&
        camp.campaignRetries === 1 &&
        camp.score === scoreAtStage5Entry &&
        camp.kills === killsAtStage5Entry &&
        camp.anarchyStacks === 0 &&
        camp.activeReload.perfectBuffShots === 0 &&
        !(camp as unknown as { crouchToggleActive: boolean }).crouchToggleActive &&
        camp.appliedUpgrades.includes('heavy-caliber') &&
        !camp.appliedUpgrades.includes('vamp-siphon'),
      `Campaign retry failed snapshot/transient restore: phase=${camp.phase}, idx=${camp.campaignStageIndex}, score=${camp.score}/${scoreAtStage5Entry}, anarchy=${camp.anarchyStacks}`
    );

    // 41f. Stage 5 (train-orbital) -> Stage 6 (train-foundry T3) -> Stage 7 (speedrun-1 w/ wave=1, backpack cleared, inventory blocked, Slot 1 Carbine)
    clearCampaignTrain();
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 5 &&
        camp.arenaId === 'train-foundry' &&
        camp.worldTier === 3,
      `Stage 5 -> Stage 6 transition failed: idx=${camp.campaignStageIndex}, arena=${camp.arenaId}`
    );
    camp.anarchyStacks = 7;
    clearCampaignTrain();
    camp.setInventoryOpen(true);
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 6 &&
        camp.arenaId === 'speedrun-1' &&
        camp.gameMode === 'speedrun' &&
        camp.wave === 1 &&
        camp.backpack.length === 0 &&
        camp.anarchyStacks === 0 &&
        camp.weapons.length === 3 &&
        camp.weapons[0].archetype === 'carbine',
      `Stage 6 -> Stage 7 (Speedrun 01) isolation failed: phase=${camp.phase}, idx=${camp.campaignStageIndex}, wave=${camp.wave}, bp=${camp.backpack.length}, anarchy=${camp.anarchyStacks}`
    );

    // Helper to clear current Campaign Speedrun stage cleanly (step past enemy-kill hitstop)
    const clearCampaignSpeedrun = () => {
      const startIdx = camp.campaignStageIndex;
      for (const e of [...camp.enemies]) camp.damageEnemy(e, 9999, 'kinetic', true, 1.5);
      const gate = camp.objectiveNodes.find((n) => n.kind === 'finish-gate')!;
      camp.playerX = gate.x;
      camp.playerY = gate.y;
      camp.playerZ = gate.z;
      for (let i = 0; i < 3 && camp.campaignStageIndex === startIdx && camp.phase === 'playing'; i++) {
        camp.step(0.05);
      }
    };

    // 41g. Speedrun 01 -> 02 -> 03 (Stage 9/11): verify checkpoint respawn + [R] current-stage restart!
    clearCampaignSpeedrun();
    clearCampaignSpeedrun();
    assert(
      camp.phase === 'playing' && camp.campaignStageIndex === 8 && camp.arenaId === 'speedrun-3',
      `Campaign did not reach Stage 9 speedrun-3: idx=${camp.campaignStageIndex}, arena=${camp.arenaId}`
    );
    const cpNode = camp.objectiveNodes.find((n) => n.kind === 'checkpoint')!;
    camp.playerX = cpNode.x;
    camp.playerY = cpNode.y;
    camp.playerZ = cpNode.z;
    camp.step(0.05);
    const elapsedBeforeFall = camp.campaignElapsedSec;
    camp.playerY = -10.5;
    camp.step(0.05);
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 8 &&
        camp.arenaId === 'speedrun-3' &&
        camp.speedrunRespawns === 1 &&
        camp.campaignElapsedSec >= elapsedBeforeFall + 1.45,
      `Campaign speedrun void respawn failed: idx=${camp.campaignStageIndex}, respawns=${camp.speedrunRespawns}, elapsed=${camp.campaignElapsedSec}/${elapsedBeforeFall}`
    );
    camp.restartSpeedrun();
    assert(
      camp.phase === 'playing' &&
        camp.campaignStageIndex === 8 &&
        camp.arenaId === 'speedrun-3' &&
        camp.campaignRetries === 2,
      `Campaign [R] restartSpeedrun wrongly kicked back to Stage 1: idx=${camp.campaignStageIndex}, arena=${camp.arenaId}, retries=${camp.campaignRetries}`
    );

    // 41h. Finish Speedrun 03 -> 04 -> 05 (Stage 11/11) -> Grand Campaign Victory Summary + Zero-Shake!
    clearCampaignSpeedrun();
    clearCampaignSpeedrun();
    assert(
      camp.phase === 'playing' && camp.campaignStageIndex === 10 && camp.arenaId === 'speedrun-5',
      `Campaign did not reach Stage 11 speedrun-5: idx=${camp.campaignStageIndex}, arena=${camp.arenaId}`
    );
    clearCampaignSpeedrun();
    const finalHud = camp.buildHudSnapshot();
    const finalRender = camp.getRenderState();
    assert(
      camp.phase === 'victory' &&
        !camp.retryCurrentCampaignStage() &&
        Boolean(finalHud.victorySummary?.isCampaign) &&
        finalHud.victorySummary?.campaignSplits?.length === 11 &&
        Boolean(finalHud.victorySummary?.medal) &&
        finalHud.victorySummary?.campaignRetries === 2 &&
        finalRender.shakeMag === 0 &&
        finalRender.camPunchPitch === 0,
      `Grand Campaign final victory summary failed: phase=${camp.phase}, isCamp=${finalHud.victorySummary?.isCampaign}, splits=${finalHud.victorySummary?.campaignSplits?.length}, shake=${finalRender.shakeMag}`
    );

    // 41i. returnToTitle() resets preview cleanly to Stage 1 plaza & switching standalone mode disables campaignEnabled!
    camp.returnToTitle();
    assert(
      camp.phase === 'title' && camp.campaignEnabled && !camp.campaignActive && camp.arenaId === 'plaza',
      `returnToTitle() did not reset campaign preview cleanly: phase=${camp.phase}, enabled=${camp.campaignEnabled}, arena=${camp.arenaId}`
    );
    camp.setGameMode('sky-islands');
    assert(
      !camp.campaignEnabled && camp.gameMode === 'sky-islands' && camp.arenaId === 'sky-islands',
      `setGameMode() did not cleanly disable campaignEnabled`
    );

    setActiveArena('plaza');
    passed.push('41. V11.3 Grand Campaign 11-Stage Seamless Marathon (Full 4-World Chain, Gear Carryover, Stage Retry & Final Summary)');
  }

  // 42. V11.3.1 High-Speed Teleport & Camera Flicker Root-Cause Regressions
  {
    // 42a. Speedrun 01 steep 0.50 ramp sr1-r1 -> sr1-p3 at 26 m/s (dt=0.05s): zero lateral ramp-eject teleport + reaches y>=6.15!
    const rampHighEng = new FpsGameEngine(() => {});
    rampHighEng.setRhythmMode(false);
    rampHighEng.setBulletTimeMode(false);
    rampHighEng.setSpeedrunCourse('speedrun-1');
    rampHighEng.startNewRun('rift');
    rampHighEng.enemies = [];
    rampHighEng.playerX = 0;
    rampHighEng.playerY = 3.2;
    rampHighEng.playerZ = -23.5;
    rampHighEng.playerVx = 0;
    rampHighEng.playerVy = 0;
    rampHighEng.playerVz = -26.0;
    rampHighEng.grounded = true;
    rampHighEng.yaw = 0;
    const rampHighPriv = rampHighEng as unknown as {
      keys: Set<string>;
      camStepOffsetY: number;
      hitstopTimer: number;
      shakeMag: number;
      slideSpeedLines: number;
    };
    rampHighPriv.keys.add('KeyW');
    let maxAbsXOnRamp = 0;
    for (let i = 0; i < 10; i++) {
      if (rampHighEng.playerZ > -32.0) {
        rampHighEng.playerVz = -26.0;
      }
      rampHighEng.step(0.05);
      maxAbsXOnRamp = Math.max(maxAbsXOnRamp, Math.abs(rampHighEng.playerX));
    }
    assert(
      maxAbsXOnRamp < 0.25 && rampHighEng.playerY >= 6.15 && rampHighEng.playerZ < -30.5,
      `High-speed 26m/s steep ramp climb failed: maxAbsX=${maxAbsXOnRamp.toFixed(3)}, y=${rampHighEng.playerY.toFixed(2)}, z=${rampHighEng.playerZ.toFixed(2)}`
    );

    // Also verify Jump Pad additive horizontal speed cap (<= 26.0 m/s)
    rampHighEng.playerX = 0;
    rampHighEng.playerY = 3.2;
    rampHighEng.playerZ = -21.5;
    rampHighEng.playerVx = 0;
    rampHighEng.playerVy = 0;
    rampHighEng.playerVz = -24.0;
    for (const pad of rampHighEng.jumpPads) pad.cooldown = 0;
    rampHighEng.step(1 / 60);
    const postPadSpd = Math.hypot(rampHighEng.playerVx, rampHighEng.playerVz);
    assert(
      postPadSpd <= 26.05 && rampHighEng.playerVy > 12.0,
      `Jump Pad additive horizontal speed exceeded 26 m/s cap: spd=${postPadSpd.toFixed(2)}, vy=${rampHighEng.playerVy.toFixed(2)}`
    );

    // 42b. Speedrun 03 thin 0.6m wall sr3-w1r (x=5.5..6.1) direct impact at 28 m/s (dt=0.05s): zero tunnel + wall-slide velocity projection!
    const wallEng = new FpsGameEngine(() => {});
    wallEng.setRhythmMode(false);
    wallEng.setBulletTimeMode(false);
    wallEng.setSpeedrunCourse('speedrun-3');
    wallEng.startNewRun('rift');
    wallEng.enemies = [];
    wallEng.playerX = 4.6;
    wallEng.playerY = 2.0;
    wallEng.playerZ = -6.0;
    wallEng.playerVx = 28.0;
    wallEng.playerVy = 0;
    wallEng.playerVz = -8.0;
    wallEng.grounded = false;
    wallEng.step(0.05);
    assert(
      wallEng.playerX <= 5.5 - PLAYER_RADIUS + 0.05 && wallEng.playerVx <= 0.1 && wallEng.playerVz < -4.0,
      `28m/s thin-wall impact tunneled or failed wall-slide projection: x=${wallEng.playerX.toFixed(3)}, vx=${wallEng.playerVx.toFixed(2)}, vz=${wallEng.playerVz.toFixed(2)}`
    );

    // 42c. High-speed ground -> slide -> jump -> ramp -> landing FOV & camStepOffsetY stability + hitstop decay
    const fovEng = new FpsGameEngine(() => {});
    fovEng.setRhythmMode(false);
    fovEng.setBulletTimeMode(false);
    fovEng.setStartArena('plaza');
    fovEng.startNewRun('vex');
    fovEng.enemies = [fovEng.spawnEnemy('raider', [22, 0, -24])];
    fovEng.spawnQueue = [];
    fovEng.playerX = -21.5;
    fovEng.playerY = 0;
    fovEng.playerZ = 18.0;
    fovEng.yaw = 0; // Facing -Z up West-South ramp
    fovEng.grounded = true;
    const fovPriv = fovEng as unknown as {
      keys: Set<string>;
      camStepOffsetY: number;
      jumpBufferTimer: number;
      crouchBufferTimer: number;
      hitstopTimer: number;
      shakeMag: number;
      slideSpeedLines: number;
    };
    fovPriv.keys.add('KeyW');
    fovPriv.keys.add('ShiftLeft');
    let prevFov = fovEng.getRenderState().fovDeg;
    let maxDeltaFov = 0;
    let maxAbsCamStep = 0;
    for (let i = 0; i < 60; i++) {
      if (i === 10) {
        fovPriv.crouchBufferTimer = 0.12;
      }
      if (i === 18) {
        fovPriv.jumpBufferTimer = 0.12;
      }
      fovEng.step(1 / 60);
      const curFov = fovEng.getRenderState().fovDeg;
      const dFov = Math.abs(curFov - prevFov);
      if (dFov > maxDeltaFov) maxDeltaFov = dFov;
      prevFov = curFov;
      maxAbsCamStep = Math.max(maxAbsCamStep, Math.abs(fovPriv.camStepOffsetY));
    }
    assert(
      maxDeltaFov < 2.2 && maxAbsCamStep <= 0.22 + 1e-6,
      `High-speed FOV or camStepOffsetY flickered: maxDeltaFov=${maxDeltaFov.toFixed(3)}, maxAbsCamStep=${maxAbsCamStep.toFixed(3)}`
    );
    // Hitstop decay check: shakeMag and slideSpeedLines must decay cleanly during hitstop
    fovPriv.hitstopTimer = 0.06;
    fovPriv.shakeMag = 0.8;
    fovPriv.slideSpeedLines = 0.9;
    fovEng.step(0.04);
    assert(
      fovPriv.shakeMag < 0.7 && fovPriv.slideSpeedLines < 0.85,
      `Hitstop failed to decay shakeMag/slideSpeedLines: shake=${fovPriv.shakeMag.toFixed(3)}, lines=${fovPriv.slideSpeedLines.toFixed(3)}`
    );

    // 42d. Train Car 4 (minY=3.1) & Car 5 tight catwalk overhang (minY=2.6, clearance 1.60m < PLAYER_HEIGHT) uncrouch headroom stability
    const lowCeilEng = new FpsGameEngine(() => {});
    lowCeilEng.setRhythmMode(false);
    lowCeilEng.setBulletTimeMode(false);
    lowCeilEng.setGameMode('train-heist');
    lowCeilEng.startNewRun('titan');
    lowCeilEng.enemies = [];
    const lowCeilPriv = lowCeilEng as unknown as { camStepOffsetY: number; isCrouching: boolean };
    // Car 5 catwalk overhang (tr-c5-cat-l minY=2.6 over floor y=1.0 => 1.60m clearance < 1.82m stand height)
    lowCeilEng.playerX = -5.2;
    lowCeilEng.playerY = 1.0;
    lowCeilEng.playerZ = -90.0;
    lowCeilEng.playerVx = 0;
    lowCeilEng.playerVy = 0;
    lowCeilEng.playerVz = 0;
    lowCeilEng.grounded = true;
    lowCeilPriv.isCrouching = true;
    for (let i = 0; i < 16; i++) {
      lowCeilEng.step(0.05);
      assert(
        lowCeilPriv.isCrouching && Math.abs(lowCeilEng.playerY - 1.0) < 1e-4 && Math.abs(lowCeilPriv.camStepOffsetY) < 1e-4,
        `Low overhang (1.60m) failed forced crouch hold or oscillated: step=${i}, crouch=${lowCeilPriv.isCrouching}, y=${lowCeilEng.playerY.toFixed(4)}, camStep=${lowCeilPriv.camStepOffsetY.toFixed(4)}`
      );
    }
    // Car 4 deck under tr-c4-hi (minY=3.1 over floor y=1.0): uncrouch stays rock-steady at playerY === 1.0 with zero oscillation
    lowCeilEng.playerX = 0;
    lowCeilEng.playerY = 1.0;
    lowCeilEng.playerZ = -71.0;
    lowCeilEng.grounded = true;
    lowCeilPriv.isCrouching = true;
    for (let i = 0; i < 16; i++) {
      lowCeilEng.step(0.05);
      assert(
        Math.abs(lowCeilEng.playerY - 1.0) < 1e-4 && Math.abs(lowCeilPriv.camStepOffsetY) < 1e-4,
        `Train Car 4 uncrouch oscillated: step=${i}, y=${lowCeilEng.playerY.toFixed(4)}, camStep=${lowCeilPriv.camStepOffsetY.toFixed(4)}`
      );
    }

    setActiveArena('plaza');
    passed.push('42. V11.3.1 High-Speed Teleport & Camera Flicker Fixes (26m/s steep ramp, 28m/s thin-wall slide, smooth FOV/hitstop & low-ceiling hold)');
  }

  // 43. V11.3.1 8-Track Dynamic Soundtrack & Dynamic-BPM ROBOBEAT
  {
    // 43a. Validate MUSIC_TRACK_LIST catalog (8 unique tracks, BPM 90..150, valid scaleIntervals)
    assert(MUSIC_TRACK_LIST.length === 8, `Expected 8 music tracks, got ${MUSIC_TRACK_LIST.length}`);
    const trackIds = new Set(MUSIC_TRACK_LIST.map((t) => t.id));
    assert(trackIds.size === 8, `Duplicate MusicTrackId entries detected`);
    for (const t of MUSIC_TRACK_LIST) {
      assert(
        t.bpm >= 90 && t.bpm <= 150 && t.name.length > 0 && t.scaleIntervals.length >= 5,
        `Invalid MusicTrackMeta for ${t.id}: bpm=${t.bpm}, scaleLen=${t.scaleIntervals.length}`
      );
    }

    // 43b. Auto track resolution across Title + all worlds + Boss override
    const musEng = new FpsGameEngine(() => {});
    musEng.setMusicSelection('auto');
    musEng.setMusicVolume(0.68);
    musEng.setRhythmMode(false);
    assert(
      musEng.phase === 'title' && musEng.resolveAutoMusicTrack() === 'lobby-horizon' && musEng.getActiveMusicBpm() === 96,
      `Title auto music track mismatch: track=${musEng.resolveAutoMusicTrack()}, bpm=${musEng.getActiveMusicBpm()}`
    );

    // 43c. Global BGM ticks & advances steps cleanly even when rhythmMode === false (Title + Playing + Paused, zero heavyMode leak!)
    let musicStepCalls = 0;
    let fadeOutCalls = 0;
    const stepLog: Array<{ intensity: number; heavyMode: boolean; trackId?: string }> = [];
    const origPlayMusicStep = musEng.sound.playMusicStep.bind(musEng.sound);
    musEng.sound.playMusicStep = (stepIdx, intensity, heavyMode, trackId) => {
      musicStepCalls += 1;
      stepLog.push({ intensity, heavyMode: Boolean(heavyMode), trackId });
      origPlayMusicStep(stepIdx, intensity, heavyMode, trackId);
    };
    const origStopMusicFadeOut = musEng.sound.stopMusicFadeOut.bind(musEng.sound);
    musEng.sound.stopMusicFadeOut = (fadeSec) => {
      fadeOutCalls += 1;
      origStopMusicFadeOut(fadeSec);
    };
    // Verify Title (including when Citadel is selected on Title!) stays calm: intensity === 0 && heavyMode === false
    musEng.setStartArena('citadel');
    for (let i = 0; i < 10; i++) musEng.step(0.05);
    assert(
      musicStepCalls >= 3 &&
        stepLog.every((e) => e.trackId === 'lobby-horizon' && e.intensity === 0 && !e.heavyMode),
      `Title BGM failed to tick calmly with rhythmMode=false: calls=${musicStepCalls}, bad=${JSON.stringify(stepLog.find((e) => e.intensity !== 0 || e.heavyMode))}`
    );

    // Plaza -> plaza-synthwave (120 BPM)
    musEng.setGameMode('arena');
    musEng.setStartArena('plaza');
    musEng.startNewRun('vex');
    musEng.enemies = [musEng.spawnEnemy('raider', [14, 0, -14])];
    musEng.spawnQueue = [];
    assert(
      musEng.resolveAutoMusicTrack() === 'plaza-synthwave' && musEng.getActiveMusicTrackId() === 'plaza-synthwave' && musEng.getActiveMusicBpm() === 120,
      `Plaza auto track mismatch: ${musEng.getActiveMusicTrackId()} (${musEng.getActiveMusicBpm()} BPM)`
    );
    const callsBeforePlay = musicStepCalls;
    for (let i = 0; i < 10; i++) musEng.step(0.05);
    assert(
      musicStepCalls > callsBeforePlay + 2,
      `Combat BGM failed to tick with rhythmMode=false: delta=${musicStepCalls - callsBeforePlay}`
    );

    // Live Boss override -> boss-overlord (132 BPM) triggers clean stopMusicFadeOut() so stage BGM & Boss never overlap!
    const fadeBeforeBoss = fadeOutCalls;
    const boss = musEng.spawnEnemy('boss', [0, 0, -18]);
    assert(musEng.resolveAutoMusicTrack() === 'boss-overlord', `Boss auto track mismatch: ${musEng.resolveAutoMusicTrack()}`);
    musEng.step(0.05);
    assert(
      musEng.getActiveMusicTrackId() === 'boss-overlord' &&
        musEng.getActiveMusicBpm() === 132 &&
        fadeOutCalls > fadeBeforeBoss,
      `Boss track transition failed or skipped stopMusicFadeOut: track=${musEng.getActiveMusicTrackId()}, fades=${fadeOutCalls}/${fadeBeforeBoss}`
    );
    musEng.setPaused(true);
    const pauseLogStart = stepLog.length;
    for (let i = 0; i < 10; i++) musEng.step(0.05);
    const pauseEntries = stepLog.slice(pauseLogStart);
    assert(
      pauseEntries.length >= 2 && pauseEntries.every((e) => e.intensity === 0 && !e.heavyMode),
      `Paused BGM leaked combat layer/heavyMode during Boss fight: entries=${JSON.stringify(pauseEntries)}`
    );
    musEng.setPaused(false);
    const fadeBeforeBossEnd = fadeOutCalls;
    boss.dead = true;
    musEng.enemies = [];
    musEng.step(0.05);
    assert(
      musEng.getActiveMusicTrackId() === 'plaza-synthwave' && fadeOutCalls > fadeBeforeBossEnd,
      `Leaving Boss failed to hand back cleanly with stopMusicFadeOut: track=${musEng.getActiveMusicTrackId()}, fades=${fadeOutCalls}/${fadeBeforeBossEnd}`
    );

    // Citadel -> citadel-industrial (126 BPM) with adaptive layers (heavyMode === false when no boss!)
    musEng.setStartArena('citadel');
    musEng.startNewRun('vex');
    musEng.enemies = [];
    const citLogStart = stepLog.length;
    for (let i = 0; i < 10; i++) musEng.step(0.05);
    const citEntries = stepLog.slice(citLogStart);
    assert(
      musEng.resolveAutoMusicTrack() === 'citadel-industrial' &&
        citEntries.length >= 2 &&
        citEntries.every((e) => !e.heavyMode),
      `Citadel auto track or adaptive heavyMode mismatch: track=${musEng.resolveAutoMusicTrack()}, entries=${JSON.stringify(citEntries)}`
    );

    // Sky Islands -> sky-aurora (112 BPM)
    musEng.setGameMode('sky-islands');
    musEng.startNewRun('vex');
    musEng.enemies = [];
    assert(musEng.resolveAutoMusicTrack() === 'sky-aurora', `Sky Islands auto track mismatch: ${musEng.resolveAutoMusicTrack()}`);

    // Train Heist -> train-desperado (138 BPM); killed Car 5 Boss hands back cleanly before escape!
    musEng.setTrainRoute('train-heist');
    musEng.startNewRun('titan');
    musEng.enemies = [];
    musEng.trainBossSpawned = true;
    musEng.trainEscapeActive = false;
    assert(
      musEng.resolveAutoMusicTrack() === 'train-desperado',
      `Train Heist auto track stuck on Boss after Car 5 Boss kill: ${musEng.resolveAutoMusicTrack()}`
    );
    musEng.trainEscapeActive = true;
    assert(
      musEng.resolveAutoMusicTrack() === 'boss-overlord',
      `Train Escape did not elevate to boss-overlord: ${musEng.resolveAutoMusicTrack()}`
    );
    musEng.trainEscapeActive = false;
    musEng.trainBossSpawned = false;
    musEng.setTrainRoute('train-orbital');
    musEng.startNewRun('titan');
    musEng.enemies = [];
    assert(musEng.resolveAutoMusicTrack() === 'foundry-overdrive', `Train Orbital auto track mismatch: ${musEng.resolveAutoMusicTrack()}`);
    musEng.setTrainRoute('train-foundry');
    musEng.startNewRun('titan');
    musEng.enemies = [];
    assert(musEng.resolveAutoMusicTrack() === 'foundry-overdrive', `Train Foundry auto track mismatch: ${musEng.resolveAutoMusicTrack()}`);

    // Speedrun -> speedrun-hyper (144 BPM)
    musEng.setSpeedrunCourse('speedrun-1');
    musEng.startNewRun('rift');
    musEng.enemies = [];
    assert(
      musEng.resolveAutoMusicTrack() === 'speedrun-hyper' && musEng.getActiveMusicBpm() === 144,
      `Speedrun auto track mismatch: ${musEng.resolveAutoMusicTrack()} (${musEng.getActiveMusicBpm()} BPM)`
    );

    // 43d. Dynamic BPM ROBOBEAT beat window alignment: 144 BPM (beatSec=60/144) vs 120 BPM (beatSec=0.5)
    // At beatClock = 120/144 = 0.83333s: exact beat #2 at 144 BPM (ON BEAT!), but phase 0.6667 at 120 BPM (OFF BEAT!)
    const musPriv = musEng as unknown as {
      beatClock: number;
      isOnBeatWindow: () => boolean;
    };
    musEng.setRhythmMode(true);
    musPriv.beatClock = 120 / 144;
    assert(musPriv.isOnBeatWindow(), `144 BPM ROBOBEAT failed to treat exact beat #2 (0.8333s) as ON BEAT`);
    musPriv.beatClock = 30 / 144;
    assert(!musPriv.isOnBeatWindow(), `144 BPM ROBOBEAT wrongly treated half-beat (0.2083s) as ON BEAT`);
    musEng.setGameMode('arena');
    musEng.setStartArena('plaza');
    musEng.startNewRun('vex');
    musEng.enemies = [];
    musPriv.beatClock = 120 / 144;
    assert(!musPriv.isOnBeatWindow(), `120 BPM Plaza ROBOBEAT wrongly treated 0.8333s (phase 0.667) as ON BEAT`);
    musPriv.beatClock = 0.5;
    assert(musPriv.isOnBeatWindow(), `120 BPM Plaza ROBOBEAT failed to treat 0.5s as ON BEAT`);

    // 43e. Manual track override, 'off' suppression, and volume clamping in HudSnapshot
    musEng.setMusicSelection('citadel-industrial');
    assert(
      musEng.getActiveMusicTrackId() === 'citadel-industrial' &&
        musEng.getActiveMusicBpm() === 126 &&
        musEng.buildHudSnapshot().activeMusicTrackId === 'citadel-industrial' &&
        musEng.buildHudSnapshot().activeMusicBpm === 126,
      `Manual track override failed: ${musEng.getActiveMusicTrackId()}`
    );

    const fadeBeforeOff = fadeOutCalls;
    musEng.setMusicSelection('off');
    assert(fadeOutCalls > fadeBeforeOff, `setMusicSelection('off') did not trigger stopMusicFadeOut()`);
    const callsWhenOffStart = musicStepCalls;
    const beatClockBeforeOff = musPriv.beatClock;
    for (let i = 0; i < 16; i++) musEng.step(0.05);
    assert(
      musicStepCalls === callsWhenOffStart && musPriv.beatClock > beatClockBeforeOff + 0.5,
      `Music 'off' failed to suppress playMusicStep or stopped ROBOBEAT beatClock: deltaCalls=${musicStepCalls - callsWhenOffStart}, dtClock=${(musPriv.beatClock - beatClockBeforeOff).toFixed(3)}`
    );

    // 43f. One-shot stopMusicFadeOut() on entering 'victory' (never spammed across subsequent victory frames!)
    musEng.setMusicSelection('auto');
    musEng.setMusicVolume(0.68);
    for (let i = 0; i < 5; i++) musEng.step(0.05); // ensure active playback
    const fadeBeforeVictory = fadeOutCalls;
    (musEng as unknown as { phase: string }).phase = 'victory';
    musEng.step(0.05);
    const fadeAfterFirstVictoryFrame = fadeOutCalls;
    for (let i = 0; i < 10; i++) musEng.step(0.05);
    assert(
      fadeAfterFirstVictoryFrame === fadeBeforeVictory + 1 && fadeOutCalls === fadeAfterFirstVictoryFrame,
      `Victory stopMusicFadeOut was not strictly one-shot: before=${fadeBeforeVictory}, after1=${fadeAfterFirstVictoryFrame}, after11=${fadeOutCalls}`
    );

    // 43g. All-8-track studio mix integrity (zero discordant echoMix, sparse breathing arps & zero self-overlapping pad triggers!)
    for (const meta of MUSIC_TRACK_LIST) {
      const score = getMusicTrackScore(meta.id);
      assert(
        (!score.lead.echoMix || score.lead.echoMix === 0) && score.arp.echoMix === 0,
        `Track ${meta.id} has non-zero echoMix: lead=${score.lead.echoMix}, arp=${score.arp.echoMix}`
      );
      const restCount = score.arp.pattern.filter((idx) => idx < 0).length;
      assert(
        restCount >= 4,
        `Track ${meta.id} arp.pattern is too dense (needs >=4 rests per 16 steps): rests=${restCount}`
      );
      const padTriggers = [...(score.pad.intenseTriggerSteps ?? score.pad.triggerSteps)].sort((a, b) => a - b);
      let minPadGap = 16;
      for (let i = 0; i < padTriggers.length; i++) {
        const next = i + 1 < padTriggers.length ? padTriggers[i + 1] : padTriggers[0] + 16;
        minPadGap = Math.min(minPadGap, next - padTriggers[i]);
      }
      assert(
        minPadGap >= score.pad.durSteps,
        `Track ${meta.id} pad triggers overlap themselves: minGap=${minPadGap}, durSteps=${score.pad.durSteps}`
      );
    }

    // 43h. Sample-accurate Web Audio lookahead scheduling (0.000ms RAF jitter + clean track-switch reset!)
    {
      const lookEng = new FpsGameEngine(() => {});
      lookEng.setMusicSelection('auto');
      lookEng.setMusicVolume(0.68);
      lookEng.setRhythmMode(false);
      lookEng.setGameMode('arena');
      lookEng.setStartArena('plaza');
      lookEng.startNewRun('vex');
      lookEng.enemies = [lookEng.spawnEnemy('raider', [14, 0, -14])];
      lookEng.spawnQueue = [];

      let mockAudioNow = 10.0;
      lookEng.sound.getAudioTime = () => mockAudioNow;
      const scheduled: Array<{ stepIdx: number; trackId?: string; scheduledTime?: number }> = [];
      lookEng.sound.playMusicStep = (stepIdx, _intensity, _heavyMode, trackId, scheduledTime) => {
        scheduled.push({ stepIdx, trackId, scheduledTime });
      };

      for (let i = 0; i < 12; i++) {
        mockAudioNow = 10.0 + i * 0.05;
        lookEng.step(0.05);
      }
      const plazaStep16 = 60 / 120 / 4;
      assert(
        scheduled.length >= 4 && scheduled.every((s) => s.trackId === 'plaza-synthwave' && typeof s.scheduledTime === 'number'),
        `Lookahead scheduler failed on Plaza: count=${scheduled.length}`
      );
      for (let k = 1; k < scheduled.length; k++) {
        const dtSched = scheduled[k].scheduledTime! - scheduled[k - 1].scheduledTime!;
        assert(
          Math.abs(dtSched - plazaStep16) < 1e-6,
          `Lookahead scheduler introduced jitter on Plaza step ${k}: dt=${dtSched.toFixed(9)}, expected=${plazaStep16}`
        );
      }

      // Spawn Boss -> track switch MUST reset musicNextStepAudioTime and lock onto 132 BPM exact grid!
      const beforeBossCount = scheduled.length;
      lookEng.spawnEnemy('boss', [0, 0, -18]);
      for (let i = 0; i < 10; i++) {
        mockAudioNow = 10.6 + i * 0.05;
        lookEng.step(0.05);
      }
      const bossScheduled = scheduled.slice(beforeBossCount);
      const bossStep16 = 60 / 132 / 4;
      assert(
        bossScheduled.length >= 4 &&
          bossScheduled.every((s) => s.trackId === 'boss-overlord' && typeof s.scheduledTime === 'number') &&
          Math.abs(bossScheduled[0].scheduledTime! - (10.6 + 0.025)) < 1e-6,
        `Lookahead scheduler failed clean reset on Boss switch: count=${bossScheduled.length}, firstT=${bossScheduled[0]?.scheduledTime}`
      );
      for (let k = 1; k < bossScheduled.length; k++) {
        const dtSched = bossScheduled[k].scheduledTime! - bossScheduled[k - 1].scheduledTime!;
        assert(
          Math.abs(dtSched - bossStep16) < 1e-6,
          `Lookahead scheduler jittered on Boss step ${k}: dt=${dtSched.toFixed(9)}, expected=${bossStep16}`
        );
      }
    }

    musEng.setMusicSelection('off');
    musEng.setMusicVolume(1.8);
    assert(musEng.buildHudSnapshot().musicVolume === 1 && musEng.sound.getMusicVolume() === 1, `setMusicVolume failed upper clamp`);
    musEng.setMusicVolume(-0.5);
    assert(musEng.buildHudSnapshot().musicVolume === 0 && musEng.sound.getMusicVolume() === 0, `setMusicVolume failed lower clamp`);
    musEng.setMusicVolume(0.55);
    const snapMus = musEng.buildHudSnapshot();
    assert(
      Math.abs(snapMus.musicVolume - 0.55) < 1e-6 &&
        snapMus.musicSelection === 'off' &&
        snapMus.activeMusicTrackName.length > 0,
      `Music HudSnapshot fields mismatch: vol=${snapMus.musicVolume}, sel=${snapMus.musicSelection}, name=${snapMus.activeMusicTrackName}`
    );
    musEng.setRhythmMode(false);
    musEng.setMusicSelection('auto');
    musEng.setMusicVolume(0.68);

    // 43i. Fresh origin empty localStorage (getItem -> null) must keep default masterVolume=0.85 & musicVolume=0.68 (no Number(null)===0 mute!)
    {
      const g = globalThis as unknown as { window?: unknown };
      const prevWin = g.window;
      try {
        g.window = {
          localStorage: {
            getItem: () => null,
            setItem: () => {},
          },
        };
        const freshEng = new FpsGameEngine(() => {});
        assert(
          Math.abs(freshEng.masterVolume - 0.85) < 1e-6 &&
            Math.abs(freshEng.sound.masterVolume - 0.85) < 1e-6 &&
            Math.abs(freshEng.sound.getMusicVolume() - 0.68) < 1e-6,
          `Fresh browser origin wrongly coerced empty localStorage volume to 0: master=${freshEng.masterVolume}, synth=${freshEng.sound.masterVolume}, music=${freshEng.sound.getMusicVolume()}`
        );
      } finally {
        if (prevWin === undefined) {
          delete g.window;
        } else {
          g.window = prevWin;
        }
      }
    }

    setActiveArena('plaza');
    passed.push('43. V11.3.1 8-Track Dynamic Soundtrack & Dynamic-BPM ROBOBEAT (8 tracks, auto/manual/off routing, decoupled BGM & 144/120 BPM sync)');
  }

  // 44. V11.4 Mobile Touch Input Engine (Analog Stick, Touch Slide, Look w/o PointerLock, Double Jump, Fire, Perfect Reload & Input Cleanup)
  {
    const tEng = new FpsGameEngine(() => {});
    tEng.setRhythmMode(false);
    tEng.setBulletTimeMode(false);
    tEng.setGameMode('arena');
    tEng.setStartArena('plaza');
    tEng.setTouchMode(true);
    assert(tEng.touchModeActive, 'setTouchMode(true) failed to activate touchModeActive');

    tEng.startNewRun('vex');
    tEng.enemies = [tEng.spawnEnemy('raider', [0, 0, -24])];
    tEng.spawnQueue = [];
    tEng.playerX = 0;
    tEng.playerY = 0;
    tEng.playerZ = 14.0;
    tEng.yaw = 0;
    tEng.pitch = 0;
    tEng.grounded = true;

    // 44a. Virtual joystick forward + autoSprint accelerates past sprint speed (> moveSpeed * 1.15)
    tEng.setTouchMove(0, 1, true);
    for (let i = 0; i < 12; i++) tEng.step(0.05);
    const sprintSpd = Math.hypot(tEng.playerVx, tEng.playerVz);
    assert(
      sprintSpd > tEng.moveSpeed * 1.15 && tEng.playerZ < 10.0,
      `Touch joystick auto-sprint failed: spd=${sprintSpd.toFixed(2)}, moveSpeed=${tEng.moveSpeed}, z=${tEng.playerZ.toFixed(2)}`
    );

    // 44b. 1-tap Touch Slide launches slide (isSliding === true) & stands back up cleanly when slide ends!
    tEng.triggerTouchSlideOrCrouch();
    tEng.step(0.05);
    assert(tEng.isSliding, 'triggerTouchSlideOrCrouch() while sprinting did not launch slide');
    for (let i = 0; i < 14; i++) tEng.step(0.05);
    const tPriv = tEng as unknown as {
      isCrouching: boolean;
      touchMoveX: number;
      touchMoveY: number;
      fireHeld: boolean;
      adsHeld: boolean;
      fireTimer: number;
    };
    assert(
      !tEng.isSliding && !tPriv.isCrouching,
      `Touch 1-tap slide did not stand back up cleanly after slide completion: sliding=${tEng.isSliding}, crouch=${tPriv.isCrouching}`
    );

    // 44c. applyTouchLook works cleanly WITHOUT pointerLocked
    const yaw0 = tEng.yaw;
    const pitch0 = tEng.pitch;
    assert(!tEng.pointerLocked, 'Headless engine should have pointerLocked === false');
    tEng.applyTouchLook(40, -15);
    assert(
      tEng.yaw > yaw0 + 0.05 && tEng.pitch > pitch0 + 0.02,
      `applyTouchLook(40, -15) failed without pointer lock: dYaw=${(tEng.yaw - yaw0).toFixed(4)}, dPitch=${(tEng.pitch - pitch0).toFixed(4)}`
    );

    // 44d. Touch Jump & Mid-Air Double Jump
    tEng.setTouchMove(0, 0, false);
    tEng.playerX = 0;
    tEng.playerY = 0;
    tEng.playerZ = 14.0;
    tEng.playerVx = 0;
    tEng.playerVy = 0;
    tEng.playerVz = 0;
    tEng.grounded = true;
    tEng.doubleJumpAvailable = true;
    tEng.triggerTouchJump();
    tEng.step(0.05);
    assert(!tEng.grounded && tEng.playerVy > 0, `First triggerTouchJump() failed: grounded=${tEng.grounded}, vy=${tEng.playerVy.toFixed(2)}`);
    for (let i = 0; i < 4; i++) tEng.step(0.05);
    assert(tEng.doubleJumpAvailable, 'doubleJumpAvailable unexpectedly consumed before second touch jump');
    tEng.triggerTouchJump();
    tEng.step(0.05);
    assert(!tEng.doubleJumpAvailable && tEng.playerVy > 5.0, `Mid-air second triggerTouchJump() failed double jump: avail=${tEng.doubleJumpAvailable}, vy=${tEng.playerVy.toFixed(2)}`);

    // 44e. setTouchFire(true/false) fires weapon, consumes ammo & stops cleanly
    const tw = tEng.getActiveWeapon()!;
    const ammoBefore = tw.ammo;
    tEng.setTouchFire(true);
    tEng.step(0.05);
    const ammoAfterFire = tw.ammo;
    assert(ammoAfterFire < ammoBefore, `setTouchFire(true) failed to fire active weapon: ${ammoAfterFire}/${ammoBefore}`);
    tEng.setTouchFire(false);
    tPriv.fireTimer = 0;
    for (let i = 0; i < 6; i++) tEng.step(0.05);
    assert(tw.ammo === ammoAfterFire && !tPriv.fireHeld, `setTouchFire(false) failed to stop firing: ammo=${tw.ammo}/${ammoAfterFire}`);

    // 44f. triggerTouchReload starts reload & second call inside [0.44, 0.68] triggers zero-penalty Perfect Reload!
    tw.ammo = 1;
    tEng.triggerTouchReload();
    assert(tEng.reloading && tEng.activeReload.active, 'First triggerTouchReload() did not start reload');
    while (tEng.reloading && tEng.activeReload.progress < tEng.activeReload.sweetMin) {
      tEng.step(0.03);
    }
    tEng.triggerTouchReload();
    assert(
      !tEng.reloading && tw.ammo === tw.magSize && tEng.activeReload.perfectBuffShots === tw.magSize,
      `Second triggerTouchReload() failed Perfect Reload: reloading=${tEng.reloading}, ammo=${tw.ammo}/${tw.magSize}, buff=${tEng.activeReload.perfectBuffShots}`
    );

    // 44g. clearTouchInputs() & setPaused(true) zero all virtual controls cleanly (zero stuck inputs!)
    tEng.setTouchMove(0.6, 0.8, true);
    tEng.setTouchFire(true);
    tEng.toggleTouchAds();
    assert(tPriv.fireHeld && tPriv.adsHeld && tPriv.touchMoveY > 0.5, 'Touch states were not active before pause test');
    tEng.setPaused(true);
    assert(
      tPriv.touchMoveX === 0 && tPriv.touchMoveY === 0 && !tPriv.fireHeld && !tPriv.adsHeld,
      `setPaused(true) failed to clear touch inputs: mx=${tPriv.touchMoveX}, my=${tPriv.touchMoveY}, fire=${tPriv.fireHeld}, ads=${tPriv.adsHeld}`
    );
    tEng.setPaused(false);
    tEng.setTouchMove(-0.7, 0.5, true);
    tEng.setTouchAds(true);
    tEng.clearTouchInputs();
    assert(
      tPriv.touchMoveX === 0 && tPriv.touchMoveY === 0 && !tPriv.fireHeld && !tPriv.adsHeld,
      'clearTouchInputs() failed to zero touch inputs'
    );

    // 44h. Desktop parity: setTouchMode(false) cleanly disables touchModeActive
    tEng.setTouchMode(false);
    assert(!tEng.touchModeActive, 'setTouchMode(false) failed to disable touchModeActive');

    setActiveArena('plaza');
    passed.push('44. V11.4 Mobile Touch Input Engine (Analog Stick, Touch Slide, Look w/o PointerLock, Double Jump, Fire, Perfect Reload & Cleanup)');
  }

  // 45. V11.5 Loadout 1/2-Knife-Sidearm, 6 Knife Skins & Chain-Inspect Verification
  {
    // 45a. Sidearm 3D mesh & all 6 Knife Skin meshes positive signed volume proof
    const sidearmWpn = createWeapon({ wave: 3, rarity: 'legendary', manufacturer: 'jakobs', archetype: 'sidearm', element: 'shock' });
    const sidearmVol = computeSignedVolume(buildWeaponMesh(sidearmWpn).mesh);
    assert(sidearmVol > 0.0005, `Sidearm 3D mesh non-positive signed volume: ${sidearmVol}`);
    const expectedKnifeIds = ['butterfly', 'karambit', 'katana', 'phase', 'kunai', 'scythe'] as const;
    assert(
      KNIFE_SKINS.length === 6 && expectedKnifeIds.every((id, i) => KNIFE_SKINS[i]?.id === id),
      `Expected exact 6 knife skins order [${expectedKnifeIds.join(',')}], got [${KNIFE_SKINS.map((k) => k.id).join(',')}]`
    );
    for (const kId of expectedKnifeIds) {
      const kVol = computeSignedVolume(buildKnifeMesh(kId));
      assert(kVol > 0.0005, `Knife skin ${kId} non-positive signed volume: ${kVol}`);
    }

    // 45b. Starter loadout for all 3 hunters (vex, titan, rift): 2 primaries + Slot 4 sidearm (weapons[2])
    const loadEng = new FpsGameEngine(() => {});
    loadEng.setRhythmMode(false);
    loadEng.setBulletTimeMode(false);
    for (const h of ['vex', 'titan', 'rift'] as const) {
      loadEng.setGameMode('arena');
      loadEng.setStartArena('plaza');
      loadEng.startNewRun(h);
      assert(
        loadEng.weapons.length === 3 &&
          loadEng.weapons[0].archetype !== 'sidearm' &&
          loadEng.weapons[1].archetype !== 'sidearm' &&
          loadEng.weapons[2].archetype === 'sidearm',
        `Hunter ${h} starter loadout mismatch: [${loadEng.weapons.map((w) => w.archetype).join(', ')}]`
      );
    }

    // 45c. Slot keys (1/2/3/4) & mouse wheel cycle strictly map to 0 / 1 / KNIFE_SLOT(3) / 2 in BOTH Arena & Speedrun!
    const verifySlotMapping = (eng: FpsGameEngine, label: string) => {
      eng.pressSlotKey('slot1');
      for (let i = 0; i < 6; i++) eng.step(0.05);
      assert(eng.activeSlot === 0 && !eng.isKnifeActive(), `${label}: slot1 did not equip weapons[0]`);

      eng.pressSlotKey('slot2');
      for (let i = 0; i < 6; i++) eng.step(0.05);
      assert(eng.activeSlot === 1 && !eng.isKnifeActive(), `${label}: slot2 did not equip weapons[1]`);

      eng.pressSlotKey('slot3');
      assert(eng.activeSlot === 3 && eng.isKnifeActive(), `${label}: slot3 did not immediately equip knife (slot 3)`);

      eng.pressSlotKey('slot4');
      for (let i = 0; i < 5; i++) eng.step(0.05);
      assert(
        eng.activeSlot === 2 && !eng.isKnifeActive() && eng.getActiveWeapon()?.archetype === 'sidearm',
        `${label}: slot4 did not equip Slot 4 sidearm (weapons[2])`
      );

      // Wheel down cycles: 2 -> 0 -> 1 -> 3 (knife) -> 2
      const expectedCycle = [0, 1, 3, 2];
      for (const expSlot of expectedCycle) {
        eng.cycleWeaponWheel(1);
        for (let i = 0; i < 6; i++) eng.step(0.05);
        assert(eng.activeSlot === expSlot, `${label}: wheel cycle expected slot ${expSlot}, got ${eng.activeSlot}`);
      }
    };

    loadEng.setGameMode('arena');
    loadEng.setStartArena('plaza');
    loadEng.startNewRun('vex');
    loadEng.enemies = [loadEng.spawnEnemy('raider', [24, 0, -24])];
    loadEng.spawnQueue = [];
    verifySlotMapping(loadEng, 'Arena');

    loadEng.setSpeedrunCourse('speedrun-1');
    loadEng.startNewRun('rift');
    loadEng.enemies = [loadEng.spawnEnemy('raider', [0, 4.5, -75])];
    verifySlotMapping(loadEng, 'Speedrun');

    // 45d. Immediate Knife Draw (0ms attack delay even during 65ms holster tuck!) & ZERO-delay melee cancel!
    loadEng.setGameMode('arena');
    loadEng.setStartArena('plaza');
    loadEng.startNewRun('vex');
    loadEng.enemies = [loadEng.spawnEnemy('raider', [24, 0, -24])];
    loadEng.spawnQueue = [];
    const loadPriv = loadEng as unknown as { swapTimer: number; quickSwitchStreak: number };
    loadEng.pressSlotKey('slot3');
    const rsGrace = loadEng.getRenderState();
    assert(
      loadEng.isKnifeActive() &&
        loadPriv.swapTimer === 0 &&
        !rsGrace.isKnifeActive &&
        rsGrace.viewModel.quickSwitchTuck > 0,
      `Knife holster tuck grace failed: logicKnife=${loadEng.isKnifeActive()}, renderKnife=${rsGrace.isKnifeActive}, tuck=${rsGrace.viewModel.quickSwitchTuck}`
    );
    // Step 80ms across real 20ms frames (past 65ms grace) -> seamless transition into full silky knife draw flourish
    for (let i = 0; i < 4; i++) loadEng.step(0.02);
    const rsAfterDraw = loadEng.getRenderState();
    assert(
      loadEng.isKnifeActive() &&
        rsAfterDraw.isKnifeActive &&
        loadPriv.swapTimer === 0 &&
        rsAfterDraw.viewModel.knifeDrawProgress > 0 &&
        rsAfterDraw.viewModel.knifeDrawProgress <= 1,
      `Knife draw flourish failed: knife=${loadEng.isKnifeActive()}, renderKnife=${rsAfterDraw.isKnifeActive}, swapTimer=${loadPriv.swapTimer}, drawProg=${rsAfterDraw.viewModel.knifeDrawProgress}`
    );
    // Immediate melee attack cancels draw flourish with zero delay!
    assert(loadEng.triggerMeleeAttack(false), 'Immediate melee attack during knife draw flourish was blocked');
    loadEng.step(0.02);
    const rsAfterSlash = loadEng.getRenderState();
    assert(
      rsAfterSlash.viewModel.knifeDrawProgress === 0 && rsAfterSlash.viewModel.meleeSwingProgress > 0,
      `Melee attack did not cancel knife draw flourish cleanly: drawProg=${rsAfterSlash.viewModel.knifeDrawProgress}, swingProg=${rsAfterSlash.viewModel.meleeSwingProgress}`
    );
    // Step past melee swing so we can inspect cleanly
    for (let i = 0; i < 12; i++) loadEng.step(0.05);

    // 45e. Chain-Inspect on Knife (F + F + Digit3) + Sidearm Inspect (inspectIsSidearm === true) + Fire/ADS cancel
    loadEng.setKnifeSkin('kunai', false);
    assert(loadEng.triggerInspect(), 'Knife fresh inspect failed');
    let rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectKind === 'kunai' &&
        rsInsp.viewModel.inspectChainCount === 0 &&
        !rsInsp.viewModel.inspectIsSidearm,
      `Knife fresh inspect mismatch: kind=${rsInsp.viewModel.inspectKind}, chain=${rsInsp.viewModel.inspectChainCount}`
    );
    assert(loadEng.triggerInspect(), 'Knife chained F-key inspect failed');
    rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectChainCount === 1 && loadEng.buildHudSnapshot().inspectBanner?.chainCount === 1,
      `Knife chained inspect did not increment chainCount to 1: got ${rsInsp.viewModel.inspectChainCount}`
    );
    // Pressing Digit3 while already holding knife chains inspect again!
    loadEng.pressSlotKey('slot3');
    rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectChainCount === 2 && loadEng.buildHudSnapshot().inspectBanner?.chainCount === 2,
      `Re-pressing slot3 while holding knife did not chain inspect to 2: got ${rsInsp.viewModel.inspectChainCount}`
    );

    // Switch to Slot 4 Sidearm -> inspectIsSidearm === true -> chain -> fire cancels -> re-inspect -> ADS cancels!
    loadEng.pressSlotKey('slot4');
    for (let i = 0; i < 5; i++) loadEng.step(0.05);
    assert(loadEng.triggerInspect(), 'Sidearm inspect failed');
    rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectKind === 'weapon' &&
        rsInsp.viewModel.inspectIsSidearm &&
        rsInsp.viewModel.inspectChainCount === 0,
      `Sidearm inspect flags mismatch: kind=${rsInsp.viewModel.inspectKind}, isSidearm=${rsInsp.viewModel.inspectIsSidearm}`
    );
    assert(loadEng.triggerInspect() && loadEng.getRenderState().viewModel.inspectChainCount === 1, 'Sidearm chain inspect failed');
    loadEng.fireActiveWeapon();
    rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectKind === 'none' && rsInsp.viewModel.inspectChainCount === 0,
      `Firing sidearm did not cancel inspect cleanly: kind=${rsInsp.viewModel.inspectKind}, chain=${rsInsp.viewModel.inspectChainCount}`
    );
    assert(loadEng.triggerInspect(), 'Second sidearm inspect failed');
    loadEng.setTouchAds(true);
    rsInsp = loadEng.getRenderState();
    assert(
      rsInsp.viewModel.inspectKind === 'none' && rsInsp.viewModel.inspectChainCount === 0,
      `ADS did not cancel sidearm inspect cleanly: kind=${rsInsp.viewModel.inspectKind}`
    );
    loadEng.setTouchAds(false);

    // 45f. V11.5.1 CS/Valorant Rapid 3-1 Quick-Switch Gun-Twitch (no knife strobe during spam, instant gun snap, seamless knife on hold!)
    loadEng.pressSlotKey('slot1');
    for (let i = 0; i < 6; i++) loadEng.step(0.05);
    assert(loadEng.activeSlot === 0, '45f setup failed: slot1 not active');
    // Tap 3 -> 30ms -> Tap 1: zero knife flash, immediate activeSlot=0 gun twitch!
    loadEng.pressSlotKey('slot3');
    loadEng.step(0.03);
    let rsQs = loadEng.getRenderState();
    assert(
      !rsQs.isKnifeActive && rsQs.viewModel.quickSwitchTuck > 0,
      `45f tap1 tuck flashed knife prematurely: renderKnife=${rsQs.isKnifeActive}, tuck=${rsQs.viewModel.quickSwitchTuck}`
    );
    loadEng.pressSlotKey('slot1');
    rsQs = loadEng.getRenderState();
    assert(
      loadEng.activeSlot === 0 &&
        !rsQs.isKnifeActive &&
        rsQs.viewModel.weaponTwitchProgress > 0 &&
        loadPriv.quickSwitchStreak >= 1 &&
        loadPriv.swapTimer <= 0.09,
      `45f rapid 3-1 gun-twitch failed: slot=${loadEng.activeSlot}, twitch=${rsQs.viewModel.weaponTwitchProgress}, streak=${loadPriv.quickSwitchStreak}`
    );
    // Second rapid 3-1 at 90ms rhythm (3 × 30ms frames, inside extended 135ms streak grace): still pure gun-twitch, zero knife strobe!
    loadEng.step(0.04);
    loadEng.pressSlotKey('slot3');
    for (let i = 0; i < 3; i++) loadEng.step(0.03);
    rsQs = loadEng.getRenderState();
    assert(
      !rsQs.isKnifeActive && rsQs.viewModel.quickSwitchTuck > 0,
      `45f streak 3-1 at 90ms flashed knife: renderKnife=${rsQs.isKnifeActive}, tuck=${rsQs.viewModel.quickSwitchTuck}`
    );
    loadEng.pressSlotKey('slot1');
    rsQs = loadEng.getRenderState();
    assert(
      loadEng.activeSlot === 0 && rsQs.viewModel.weaponTwitchProgress > 0 && loadPriv.quickSwitchStreak >= 2,
      `45f second 3-1 twitch failed: twitch=${rsQs.viewModel.weaponTwitchProgress}, streak=${loadPriv.quickSwitchStreak}`
    );
    // Now press 3 and hold past 135ms -> seamlessly pulls out full silky knife flourish (and melee works even during grace!)
    loadEng.pressSlotKey('slot3');
    assert(loadEng.triggerMeleeAttack(false), '45f zero-delay melee during holster grace was blocked');
    for (let i = 0; i < 12; i++) loadEng.step(0.05);
    loadEng.pressSlotKey('slot1');
    for (let i = 0; i < 6; i++) loadEng.step(0.05);
    loadEng.pressSlotKey('slot3');
    for (let i = 0; i < 4; i++) loadEng.step(0.04);
    rsQs = loadEng.getRenderState();
    assert(
      rsQs.isKnifeActive && rsQs.viewModel.knifeDrawProgress > 0,
      `45f holding slot3 past grace did not flow into knife draw flourish: renderKnife=${rsQs.isKnifeActive}, drawProg=${rsQs.viewModel.knifeDrawProgress}`
    );
    // Pausing mid-holster-grace cleanly clears transient tuck so Knife renders cleanly behind Pause
    loadEng.pressSlotKey('slot1');
    for (let i = 0; i < 6; i++) loadEng.step(0.05);
    loadEng.pressSlotKey('slot3');
    loadEng.step(0.02);
    loadEng.setPaused(true);
    rsQs = loadEng.getRenderState();
    assert(
      rsQs.phase === 'paused' &&
        rsQs.isKnifeActive &&
        rsQs.viewModel.quickSwitchTuck === 0 &&
        rsQs.viewModel.knifeDrawProgress === 0,
      `45f pause mid-holster-grace left stale tuck: renderKnife=${rsQs.isKnifeActive}, tuck=${rsQs.viewModel.quickSwitchTuck}`
    );
    loadEng.setPaused(false);

    // Speedrun discard right after 3-1 quick-twitch clears stale weaponTwitchTimer cleanly
    loadEng.setSpeedrunCourse('speedrun-1');
    loadEng.startNewRun('rift');
    loadEng.pressSlotKey('slot3');
    loadEng.step(0.02);
    loadEng.pressSlotKey('slot1');
    assert(loadEng.getRenderState().viewModel.weaponTwitchProgress > 0, '45f speedrun 3-1 setup failed');
    assert(loadEng.triggerDiscardSkill(), '45f speedrun discard failed');
    rsQs = loadEng.getRenderState();
    assert(
      rsQs.viewModel.weaponTwitchProgress === 0 && rsQs.viewModel.quickSwitchTuck === 0,
      `45f speedrun discard leaked stale twitch=${rsQs.viewModel.weaponTwitchProgress}`
    );

    // Ensure all 6 knife draw/inspect & quick-switch audio calls are headless safe
    const sfx45 = new FpsSoundSynth();
    sfx45.playShoot('sidearm', 'shock');
    sfx45.playSwap(false);
    sfx45.playSwap(true);
    sfx45.playQuickSwitchTick(false, 'tuck', 1);
    sfx45.playQuickSwitchTick(false, 'snap', 2);
    sfx45.playQuickSwitchTick(true, 'snap', 3);
    for (const kId of expectedKnifeIds) {
      sfx45.playKnifeDraw(kId);
      sfx45.playInspect(true, kId, false, 1);
    }
    sfx45.playInspect(false, undefined, true, 1);

    setActiveArena('plaza');
    passed.push('45. V11.5 Loadout 1/2-Knife-Sidearm, 6 Knife Skins, 3-1 Quick-Twitch & Chain-Inspect Verification');
  }

  // 46. V12.1 Wave B: First-Person Hands, Dual-Layer Recoil, 16ms Impact Frame, Comic Onomatopoeia & Maliwan 2+1 Palette
  {
    // 46a. All 5 Anatomical Stylized First-Person Hand meshes have positive signed volume & crisp creases
    const handMeshes = [
      { name: 'gun-right', mesh: buildGunRightHandMesh() },
      { name: 'gun-left', mesh: buildGunLeftHandMesh() },
      { name: 'gun-left-open', mesh: buildGunLeftOpenHandMesh() },
      { name: 'knife-closed', mesh: buildKnifeRightHandMesh('closed') },
      { name: 'knife-open', mesh: buildKnifeRightHandMesh('open') },
    ];
    for (const h of handMeshes) {
      const vol = computeSignedVolume(h.mesh);
      assert(
        h.mesh.vertexCount > 0 && h.mesh.creaseVertexCount > 0 && Number.isFinite(vol) && vol > 0,
        `46a hand mesh ${h.name} invalid: verts=${h.mesh.vertexCount}, creases=${h.mesh.creaseVertexCount}, vol=${vol}`
      );
    }
    // Verify Plaza title camera remains strictly unobstructed across full title sweep (no wall/tower clipping!)
    {
      const titleEng = new FpsGameEngine(() => {});
      titleEng.setStartArena('plaza');
      const plazaBoxes = getArenaConfig('plaza').boxes;
      for (let i = 0; i < 40; i++) {
        titleEng.step(0.5);
        const trs = titleEng.getRenderState();
        const [tx, ty, tz] = trs.eyePos;
        assert(ty >= 8.5, `46a title camera too low (risk clipping): y=${ty}`);
        for (const b of plazaBoxes) {
          const inside =
            tx > b.minX - 0.6 &&
            tx < b.maxX + 0.6 &&
            ty > b.minY - 0.6 &&
            ty < b.maxY + 0.6 &&
            tz > b.minZ - 0.6 &&
            tz < b.maxZ + 0.6;
          assert(!inside, `46a title camera clipped collider ${b.id} at (${tx.toFixed(2)}, ${ty.toFixed(2)}, ${tz.toFixed(2)})`);
        }
      }
    }

    // 46b. Dual-Layer Snappy Recoil (Fast Kick k=900,c=42 + Sustained Climb k=135,c=18) snaps, recovers, stays bounded & clears on swap/reset
    const wbEng = new FpsGameEngine(() => {});
    wbEng.setStartArena('plaza');
    wbEng.setRhythmMode(false);
    wbEng.setBulletTimeMode(false);
    wbEng.startNewRun('vex');
    wbEng.enemies = [wbEng.spawnEnemy('raider', [18, 0, -24])];
    wbEng.spawnQueue = [];
    const recoilGun = createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'maliwan', archetype: 'carbine', element: 'shock' });
    recoilGun.spreadRad = 0;
    recoilGun.adsSpreadMult = 0;
    recoilGun.recoilKick = 1.0;
    recoilGun.critChance = -1;
    wbEng.weapons[0] = recoilGun;
    wbEng.switchSlot(0);
    for (let i = 0; i < 6; i++) wbEng.step(0.05);
    wbEng.fireActiveWeapon();
    wbEng.step(0.016);
    const rSnap = wbEng.getRenderState().viewModel.recoilPos;
    assert(
      Number.isFinite(rSnap) && rSnap > 0.02 && rSnap <= 0.55,
      `46b dual-layer recoil did not snap cleanly on fire: rSnap=${rSnap}`
    );
    // Step through micro-hitstop + normal recovery at coarse 50ms steps (tests unconditional substep stability!)
    (wbEng as unknown as { hitstopTimer: number }).hitstopTimer = 0.03;
    for (let i = 0; i < 16; i++) {
      wbEng.step(0.05);
      const rp = wbEng.getRenderState().viewModel.recoilPos;
      assert(Number.isFinite(rp) && rp >= -0.06 && rp <= 0.55, `46b recoil out of bounds or NaN: ${rp}`);
    }
    const rSettled = wbEng.getRenderState().viewModel.recoilPos;
    assert(Math.abs(rSettled) < 0.015, `46b dual-layer recoil did not recover near 0: ${rSettled}`);
    // Weapon swap clears fast/slow recoil immediately
    wbEng.fireActiveWeapon();
    wbEng.step(0.016);
    assert(wbEng.getRenderState().viewModel.recoilPos > 0.02, '46b pre-swap recoil setup failed');
    wbEng.switchSlot(1);
    const wbPriv = wbEng as unknown as {
      vmRecoilFast: number;
      vmRecoilFastVel: number;
      vmRecoilSlow: number;
      vmRecoilSlowVel: number;
    };
    assert(
      wbEng.getRenderState().viewModel.recoilPos === 0 &&
        wbPriv.vmRecoilFast === 0 &&
        wbPriv.vmRecoilFastVel === 0 &&
        wbPriv.vmRecoilSlow === 0 &&
        wbPriv.vmRecoilSlowVel === 0,
      '46b switchSlot did not clear dual-layer recoil state cleanly'
    );

    // 46c. 16ms Impact Frame: triggers on headshot kill, melee heavy/backstab kill, parry; decays in real dt (>0.02s -> 0); zeroes immediately on pause
    wbEng.switchSlot(0);
    for (let i = 0; i < 6; i++) wbEng.step(0.05);
    wbEng.floatingTexts = [];
    const hsVictim = wbEng.spawnEnemy('raider', [0, 0, 8]);
    hsVictim.flesh = 10;
    wbEng.damageEnemy(hsVictim, 500, 'kinetic', true, 2.0, true, false, undefined, false, false, {
      killSource: 'gun',
      weaponArchetype: 'carbine',
    });
    const rsHsImpact = wbEng.getRenderState();
    assert(
      rsHsImpact.impactFrameAlpha > 0.9 &&
        rsHsImpact.impactVictimId === hsVictim.id &&
        rsHsImpact.impactVictimPose?.id === hsVictim.id &&
        rsHsImpact.impactVictimPose?.kind === hsVictim.kind &&
        rsHsImpact.impactVictimPose?.scale === 1.0 &&
        !rsHsImpact.impactVictimPose?.isElite &&
        !rsHsImpact.impactVictimPose?.isBossOrArchon,
      `46c headshot kill did not trigger 16ms impact frame + pose snapshot: alpha=${rsHsImpact.impactFrameAlpha}, victim=${rsHsImpact.impactVictimId}/${hsVictim.id}, pose=${JSON.stringify(rsHsImpact.impactVictimPose)}`
    );
    assert(
      wbEng.floatingTexts.some((ft) => ft.kind === 'sfx' && ft.text === '砰!' && ft.color === '#FFE14D'),
      `46d headshot kill did not emit '砰!' (#FFE14D) comic sfx`
    );
    // Must decay in real dt even while hitstopTimer > 0!
    assert((wbEng as unknown as { hitstopTimer: number }).hitstopTimer > 0, '46c expected active hitstop after headshot kill');
    wbEng.step(0.024);
    const rsAfterDecay = wbEng.getRenderState();
    assert(
      rsAfterDecay.impactFrameAlpha === 0 &&
        rsAfterDecay.impactVictimId === null &&
        rsAfterDecay.impactVictimPose === null,
      `46c impact frame stalled on hitstop or failed >20ms decay: alpha=${rsAfterDecay.impactFrameAlpha}, victim=${rsAfterDecay.impactVictimId}, pose=${JSON.stringify(rsAfterDecay.impactVictimPose)}`
    );
    // Advance past 0.14s sfx cooldown, then melee heavy+backstab kill -> triggers impact frame & pose snapshot & emits '嚓!' (#FF4D6D); pause zeroes impact frame immediately
    for (let i = 0; i < 4; i++) wbEng.step(0.05);
    const meleeVictim = wbEng.spawnEnemy('raider', [0, 0, 7]);
    meleeVictim.flesh = 10;
    meleeVictim.eliteAffix = 'berserk';
    wbEng.damageEnemy(meleeVictim, 500, 'kinetic', true, 2.0, false, false, undefined, false, true, {
      killSource: 'melee',
      isHeavyMelee: true,
    });
    const rsMeleeImpact = wbEng.getRenderState();
    assert(
      rsMeleeImpact.impactFrameAlpha > 0.9 &&
        rsMeleeImpact.impactVictimId === meleeVictim.id &&
        rsMeleeImpact.impactVictimPose?.id === meleeVictim.id &&
        rsMeleeImpact.impactVictimPose?.kind === 'raider' &&
        rsMeleeImpact.impactVictimPose?.isElite &&
        Math.abs((rsMeleeImpact.impactVictimPose?.scale ?? 0) - 1.12) < 1e-4,
      `46c melee backstab/heavy kill did not trigger impact frame + elite pose: ${JSON.stringify(rsMeleeImpact.impactVictimPose)}`
    );
    assert(
      wbEng.floatingTexts.some((ft) => ft.kind === 'sfx' && ft.text === '嚓!' && ft.color === '#FF4D6D'),
      `46d melee kill did not emit '嚓!' (#FF4D6D) comic sfx`
    );
    wbEng.setPaused(true);
    const rsPausedImpact = wbEng.getRenderState();
    assert(
      rsPausedImpact.impactFrameAlpha === 0 &&
        rsPausedImpact.impactVictimId === null &&
        rsPausedImpact.impactVictimPose === null,
      `46c pause failed to immediately zero impact frame: alpha=${rsPausedImpact.impactFrameAlpha}, victim=${rsPausedImpact.impactVictimId}`
    );
    wbEng.setPaused(false);
    // Projectile parry triggers impact frame with impactVictimId === null & impactVictimPose === null & emits '叮!'
    for (let i = 0; i < 10; i++) wbEng.step(0.05);
    wbEng.switchSlot(3);
    for (let i = 0; i < 6; i++) wbEng.step(0.05);
    wbEng.floatingTexts = [];
    wbEng.yaw = 0;
    wbEng.pitch = 0;
    wbEng.enemyProjectiles.push({
      id: 9461,
      x: wbEng.playerX,
      y: wbEng.playerY + wbEng.eyeHeight,
      z: wbEng.playerZ - 2.0,
      vx: 0,
      vy: 0,
      vz: 20,
      radius: 0.25,
      damage: 20,
      rgb: [1, 0.2, 0.2],
      life: 2.0,
      maxLife: 2.0,
    });
    assert(wbEng.triggerMeleeAttack(false), '46c knife parry swing failed');
    const rsParryImpact = wbEng.getRenderState();
    assert(
      rsParryImpact.impactFrameAlpha > 0.9 &&
        rsParryImpact.impactVictimId === null &&
        rsParryImpact.impactVictimPose === null,
      `46c parry impact frame mismatch: alpha=${rsParryImpact.impactFrameAlpha}, victim=${rsParryImpact.impactVictimId}, pose=${JSON.stringify(rsParryImpact.impactVictimPose)}`
    );
    const parrySfx = wbEng.floatingTexts.filter((ft) => ft.kind === 'sfx');
    assert(
      parrySfx.length === 1 && parrySfx[0].text === '叮!' && Math.abs(parrySfx[0].maxLife - 0.35) < 1e-4,
      `46d parry '叮!' sfx missing or wrong maxLife: count=${parrySfx.length}, text=${parrySfx[0]?.text}`
    );

    // 46d. Comic onomatopoeia rate-limiting (>= 0.14s cooldown, max 2 concurrent) across break/kill events
    // Immediate second trigger within 0.00s MUST be suppressed by 0.14s cooldown!
    const breakTarget = wbEng.spawnEnemy('trooper', [0, 0, 6]);
    breakTarget.shield = 10;
    breakTarget.flesh = 5000;
    wbEng.damageEnemy(breakTarget, 100, 'shock', false, 1.0, false);
    assert(
      wbEng.floatingTexts.filter((ft) => ft.kind === 'sfx').length === 1,
      `46d rate-limit failed: allowed second sfx within 0.14s cooldown`
    );
    // Advance 0.16s (past 0.14s cooldown, but < 0.35s life so 1st sfx still active!) -> 2nd sfx ('碎!') spawns
    (wbEng as unknown as { hitstopTimer: number }).hitstopTimer = 0;
    for (let i = 0; i < 4; i++) wbEng.step(0.04);
    breakTarget.shield = 10;
    wbEng.damageEnemy(breakTarget, 100, 'shock', false, 1.0, false);
    let activeSfx = wbEng.floatingTexts.filter((ft) => ft.kind === 'sfx');
    assert(
      activeSfx.length === 2 && activeSfx[1].text === '碎!',
      `46d second sfx '碎!' did not spawn after cooldown: len=${activeSfx.length}, texts=${activeSfx.map((s) => s.text).join(',')}`
    );
    // Advance another 0.15s (total ~0.31s < 0.35s, so 2 sfx STILL active!) -> 3rd trigger MUST be capped at max 2 concurrent!
    for (let i = 0; i < 3; i++) wbEng.step(0.05);
    const boomVictim = wbEng.spawnEnemy('raider', [0, 0, 6]);
    boomVictim.flesh = 10;
    wbEng.damageEnemy(boomVictim, 200, 'incendiary', false, 1.0, false, false, undefined, false, false, {
      killSource: 'grenade',
    });
    activeSfx = wbEng.floatingTexts.filter((ft) => ft.kind === 'sfx');
    assert(activeSfx.length <= 2, `46d max 2 concurrent sfx cap exceeded: ${activeSfx.length}`);
    // Advance past 0.35s -> old sfx expires -> explosive '轰!' spawns cleanly
    for (let i = 0; i < 6; i++) wbEng.step(0.05);
    const boomVictim2 = wbEng.spawnEnemy('raider', [0, 0, 6]);
    boomVictim2.flesh = 10;
    wbEng.damageEnemy(boomVictim2, 200, 'incendiary', false, 1.0, false, false, undefined, false, false, {
      killSource: 'grenade',
    });
    activeSfx = wbEng.floatingTexts.filter((ft) => ft.kind === 'sfx');
    assert(
      activeSfx.some((s) => s.text === '轰!' && s.color === '#FF7A2F'),
      `46d explosive kill '轰!' did not spawn cleanly: texts=${activeSfx.map((s) => s.text).join(',')}`
    );

    // 46e. Maliwan 2+1 Palette Restraint (#3B2A5C violet + #FF4FA3 magenta) & positive signed volumes
    const malStyle = MANUFACTURER_STYLES.maliwan;
    assert(
      malStyle.accentHex === '#FF4FA3' &&
        Math.abs(malStyle.bodyColor[0] - 0.23) < 1e-3 &&
        Math.abs(malStyle.trimColor[0] - 1.0) < 1e-3,
      `46e Maliwan 2+1 palette mismatch: ${JSON.stringify(malStyle)}`
    );
    for (const arch of ['carbine', 'twin', 'rail', 'scatter', 'seeker', 'sidearm'] as const) {
      const mw = createWeapon({ wave: 2, rarity: 'epic', manufacturer: 'maliwan', archetype: arch, element: 'cryo' });
      const mb = buildWeaponMesh(mw);
      assert(computeSignedVolume(mb.mesh) > 0, `46e Maliwan ${arch} weapon signed volume <= 0`);
    }

    setActiveArena('plaza');
    passed.push('46. V12.1 Wave B (First-Person Hands, Dual-Layer Recoil, 16ms Impact Frame, Comic SFX & Maliwan 2+1 Palette)');
  }

  // 47. V12.2 Hunter Jiahao (VH-04 // 嘉豪): Exclusive Infinite Bolt-Action AWM, Parry-Only Knife, [E] Jet + Kill Refresh, [G] Sticky C4, 0.6s Inescapable Foot-C4, Manual Z<->Shift Dragon-Step & Embedded Radio Voices
  {
    // 47a. createJiahaoAwm() builds with isAwm === true and positive signed volume 3D mesh
    const awm = createJiahaoAwm(1);
    assert(
      awm.isAwm === true &&
        awm.ammo === 999 &&
        awm.magSize === 999 &&
        awm.reloadTime === 0 &&
        awm.damage === 245,
      `47a createJiahaoAwm invalid stats: isAwm=${awm.isAwm}, ammo=${awm.ammo}, dmg=${awm.damage}`
    );
    const awmMesh = buildWeaponMesh(awm);
    const awmVol = computeSignedVolume(awmMesh.mesh);
    assert(
      awmMesh.mesh.vertexCount > 60 && awmMesh.mesh.creaseVertexCount > 0 && Number.isFinite(awmVol) && awmVol > 0,
      `47a AWM 3D mesh invalid volume: verts=${awmMesh.mesh.vertexCount}, creases=${awmMesh.mesh.creaseVertexCount}, vol=${awmVol}`
    );

    const jh = new FpsGameEngine(() => {});
    jh.setStartArena('plaza');
    jh.setRhythmMode(false);
    jh.setBulletTimeMode(false);
    jh.startNewRun('jiahao');
    jh.enemies = [];
    jh.spawnQueue = [];
    jh.crates = [];
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 14;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.yaw = 0;
    jh.pitch = 0;
    jh.grounded = true;

    // Verify loadout lock (only [awm], slot2/slot4 & pickup refused, Q/V/T/slide disabled)
    assert(
      jh.weapons.length === 1 && jh.weapons[0].isAwm === true && jh.activeSlot === 0,
      `47a Jiahao starter loadout lock failed: len=${jh.weapons.length}, isAwm=${jh.weapons[0]?.isAwm}`
    );
    jh.pressSlotKey('slot2');
    assert(jh.activeSlot === 0, `47a slot2 should be locked for Jiahao: activeSlot=${jh.activeSlot}`);
    jh.pressSlotKey('slot4');
    assert(jh.activeSlot === 0, `47a slot4 should be locked for Jiahao: activeSlot=${jh.activeSlot}`);
    const lootGun = jh.dropLootAt(jh.playerX, jh.playerZ - 1.5, 1, 'legendary');
    lootGun.y = jh.playerY;
    assert(!jh.pickupInspectedLoot() && jh.weapons[0].isAwm === true, '47a Jiahao pickupInspectedLoot must refuse replacing AWM');
    jh.loots = [];
    assert(
      !jh.triggerActionSkill() && !jh.triggerGrapple() && !jh.tossVaultCoin() && !jh.triggerSlideDash(),
      '47a Jiahao Q/V/T/slide-dash must be disabled'
    );

    // 47b. Firing AWM hitting an enemy does NOT reduce ammo, startReload() is no-op, bolt timer activates & NO foot C4 triggers!
    const targetB = jh.spawnEnemy('loader', [0, 0, 6]);
    targetB.shield = 5000;
    targetB.armor = 5000;
    targetB.flesh = 5000;
    jh.yaw = 0;
    jh.pitch = 0;
    jh.fireActiveWeapon();
    const hudAfterShot = jh.buildHudSnapshot();
    assert(
      jh.weapons[0].ammo === 999 &&
        hudAfterShot.awmBoltPct > 0 &&
        jh.jiahaoFootC4Timer === 0 &&
        targetB.shield < 5000,
      `47b AWM shot failed infinite ammo, bolt cycle, or connected hit check: ammo=${jh.weapons[0].ammo}, boltPct=${hudAfterShot.awmBoltPct}, footC4=${jh.jiahaoFootC4Timer}`
    );
    jh.startReload();
    assert(!jh.reloading, '47b startReload() must be no-op for AWM');
    // Step past 0.08s recoil peak so boltPullProgress > 0 in ViewModel
    jh.step(0.05);
    jh.step(0.05);
    assert(
      jh.getRenderState().viewModel.boltPullProgress > 0,
      `47b AWM boltPullProgress did not activate: ${jh.getRenderState().viewModel.boltPullProgress}`
    );

    // 47c. Jiahao 3-slot knife parries enemy projectiles cleanly while dealing 0 damage to an enemy directly in front!
    jh.switchSlot(3);
    for (let i = 0; i < 6; i++) jh.step(0.05);
    assert(jh.isKnifeActive(), '47c Jiahao failed to equip slot 3 knife');
    const knifeTarget = jh.spawnEnemy('raider', [jh.playerX, jh.playerY, jh.playerZ - 2.0]);
    knifeTarget.shield = 50;
    knifeTarget.armor = 25;
    knifeTarget.flesh = 100;
    jh.enemyProjectiles.push({
      id: 94701,
      x: jh.playerX,
      y: jh.playerY + jh.eyeHeight,
      z: jh.playerZ - 1.8,
      vx: 0,
      vy: 0,
      vz: 18,
      radius: 0.25,
      damage: 20,
      rgb: [1, 0.2, 0.2],
      life: 2.0,
      maxLife: 2.0,
    });
    jh.parriedProjectiles = [];
    jh.floatingTexts = [];
    jh.yaw = 0;
    jh.pitch = 0;
    assert(jh.triggerMeleeAttack(false), '47c Jiahao knife swing failed');
    assert(
      jh.parriedProjectiles.length === 1 &&
        !knifeTarget.dead &&
        knifeTarget.shield === 50 &&
        knifeTarget.armor === 25 &&
        knifeTarget.flesh === 100 &&
        jh.floatingTexts.some((ft) => ft.text === '禁砍人!'),
      `47c Jiahao knife parry-only rule failed: parried=${jh.parriedProjectiles.length}, hp=${knifeTarget.shield}/${knifeTarget.armor}/${knifeTarget.flesh}`
    );
    jh.parriedProjectiles = [];
    jh.enemies = [];

    // 47d. [E] V12.2.3 Weilong 2-Stage Jet: 0.25s burst + 0.22s fire/ADS lock buffer -> 0.32s mid-air brake & hover stall -> touchdown + kill refresh
    jh.switchSlot(0);
    jh.enemies = [];
    jh.crates = [];
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 14;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.grounded = true;
    for (let i = 0; i < 16; i++) jh.step(0.05); // finish prior 47b AWM bolt fireTimer (~1.05s)
    const jetStartZ = jh.playerZ;
    jh.yaw = 0;
    jh.pitch = -0.22;
    const jetBufTarget = jh.spawnEnemy('loader', [0, 0, 2]);
    jetBufTarget.shield = 500;
    jetBufTarget.armor = 500;
    jetBufTarget.flesh = 500;
    const jetBufHp0 = jetBufTarget.shield + jetBufTarget.armor + jetBufTarget.flesh;
    assert(jh.triggerJiahaoJet(), '47d triggerJiahaoJet() returned false');
    assert(
      Math.abs(jh.novaCooldown - 6.0) < 0.05 &&
        jh.getRenderState().jiahaoJetBoostAlpha > 0.9 &&
        jh.getRenderState().jiahaoJetStallAlpha === 0 &&
        jh.buildHudSnapshot().comicCallout?.text === '我来同你玩',
      `47d Jet cooldown/boost/callout mismatch: cd=${jh.novaCooldown}, boostAlpha=${jh.getRenderState().jiahaoJetBoostAlpha}`
    );
    // During first 0.22s burst tuck: ADS is locked at 0 and LMB fire is buffered (does not fire yet, does not drop click)
    jh.setTouchAds(true);
    jh.step(0.04); // t=0.04s
    jh.step(0.04); // t=0.08s
    jh.fireActiveWeapon(); // buffered while lockTimer > 0
    assert(
      jh.adsAlpha === 0 &&
        jetBufTarget.shield + jetBufTarget.armor + jetBufTarget.flesh === jetBufHp0,
      `47d Jet burst lock failed to defer ADS/fire: ads=${jh.adsAlpha.toFixed(3)}, hp=${jetBufTarget.shield + jetBufTarget.armor + jetBufTarget.flesh}/${jetBufHp0}`
    );
    for (let i = 0; i < 4; i++) jh.step(0.04); // t=0.24s (lock just cleared at 0.22s!)
    const burstEndSpeed = Math.hypot(jh.playerVx, jh.playerVz);
    assert(
      Math.abs(jh.playerZ - jetStartZ) > 3.5 &&
        jh.adsAlpha > 0.25 &&
        jetBufTarget.shield + jetBufTarget.armor + jetBufTarget.flesh < jetBufHp0 &&
        jh.jiahaoFootC4Timer === 0,
      `47d Jet burst displacement or buffered fire/ADS failed: dz=${(jh.playerZ - jetStartZ).toFixed(2)}, ads=${jh.adsAlpha.toFixed(2)}, hp=${jetBufTarget.shield + jetBufTarget.armor + jetBufTarget.flesh}/${jetBufHp0}, c4=${jh.jiahaoFootC4Timer}`
    );
    jh.setTouchAds(false);
    // Enter Stage 2 mid-air stall (0.25s -> 0.57s): sharp horizontal air-brake + sustained hover hang
    jh.step(0.04); // t=0.28s -> entered stall
    const stallStartState = jh.getRenderState();
    const stallStartY = jh.playerY;
    assert(
      stallStartState.jiahaoJetBoostAlpha === 0 &&
        stallStartState.jiahaoJetStallAlpha > 0.7 &&
        !jh.grounded &&
        stallStartY > 0.6,
      `47d Jet failed to enter mid-air stall: boostA=${stallStartState.jiahaoJetBoostAlpha.toFixed(2)}, stallA=${stallStartState.jiahaoJetStallAlpha.toFixed(2)}, y=${stallStartY.toFixed(2)}, grounded=${jh.grounded}`
    );
    for (let i = 0; i < 6; i++) jh.step(0.04); // t=0.52s (0.24s deep inside stall)
    const stallEndSpeed = Math.hypot(jh.playerVx, jh.playerVz);
    assert(
      !jh.grounded &&
        jh.playerY > 0.55 &&
        Math.abs(jh.playerY - stallStartY) < 0.35 &&
        stallEndSpeed < burstEndSpeed * 0.45,
      `47d Jet mid-air stall brake/hover failed: y0=${stallStartY.toFixed(2)}->y1=${jh.playerY.toFixed(2)}, spd=${burstEndSpeed.toFixed(1)}->${stallEndSpeed.toFixed(1)}, grounded=${jh.grounded}`
    );
    // Finish stall & smoothly touch down
    for (let i = 0; i < 16; i++) jh.step(0.04); // t=1.16s
    assert(
      jh.grounded && jh.getRenderState().jiahaoJetStallAlpha === 0,
      `47d Jet failed smooth post-stall landing: grounded=${jh.grounded}, stallA=${jh.getRenderState().jiahaoJetStallAlpha}`
    );
    // 47d edge-case regressions: pause clears buffered shot (no accidental AWM self-C4 on resume), early touchdown unlocks immediately, FFYL clears jet flight state
    jh.novaCooldown = 0;
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 14;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.grounded = true;
    jh.pitch = 0.5;
    for (let i = 0; i < 8; i++) jh.step(0.05); // finish AWM fireTimer
    assert(jh.triggerJiahaoJet(), '47d edge-case jet #2 failed');
    jh.step(0.04);
    jh.fireActiveWeapon(); // buffered during 0.22s lock
    jh.setPaused(true);
    jh.setPaused(false);
    for (let i = 0; i < 6; i++) jh.step(0.04); // past lock window — buffered shot must have been cleared by pause!
    assert(
      jh.jiahaoFootC4Timer === 0,
      `47d Pause failed to clear buffered jet fire (would auto-shoot AWM on resume): c4=${jh.jiahaoFootC4Timer}`
    );
    // Early touchdown during <0.22s burst clears lock immediately & FFYL clears active jet/stall state
    jh.novaCooldown = 0;
    jh.playerY = 0;
    jh.playerVy = 0;
    jh.grounded = true;
    assert(jh.triggerJiahaoJet(), '47d edge-case jet #3 failed');
    jh.playerY = 0.01;
    jh.playerVy = -5.0; // force immediate ground touchdown during <0.22s burst
    jh.step(0.02);
    jh.setTouchAds(true);
    jh.step(0.04);
    assert(
      jh.grounded && jh.getRenderState().jiahaoJetBoostAlpha === 0 && jh.adsAlpha > 0.2,
      `47d Early landing did not unlock jet lockTimer: grounded=${jh.grounded}, boostA=${jh.getRenderState().jiahaoJetBoostAlpha}, ads=${jh.adsAlpha.toFixed(2)}`
    );
    jh.setTouchAds(false);
    jh.novaCooldown = 0;
    assert(jh.triggerJiahaoJet(), '47d edge-case jet #4 failed');
    jh.enterFightForYourLife();
    assert(
      jh.getRenderState().jiahaoJetBoostAlpha === 0 && jh.getRenderState().jiahaoJetStallAlpha === 0,
      '47d enterFightForYourLife did not clear active jet flight state'
    );
    jh.ffylActive = false;
    jh.ffylTimeLeft = 0;
    jh.waveFfylCount = 0;
    jh.enemies = [];
    jh.pitch = 0;
    // Kill 1 of 2 enemies -> jet cooldown resets immediately to 0 & callout = '你不行，下一个'
    const jetKill1 = jh.spawnEnemy('raider', [0, 0, -4]);
    const jetKill2 = jh.spawnEnemy('raider', [8, 0, -14]);
    jetKill1.shield = 0;
    jetKill1.armor = 0;
    jetKill1.flesh = 5;
    jh.damageEnemy(jetKill1, 500, 'kinetic', true, 2.0, true);
    assert(
      jetKill1.dead &&
        jh.novaCooldown === 0 &&
        jh.dashCooldown === 0 &&
        jh.buildHudSnapshot().novaReadyPct === 100 &&
        jh.buildHudSnapshot().comicCallout?.text === '你不行，下一个',
      `47d Kill failed to refresh Jet CD or play kill callout: cd=${jh.novaCooldown}, callout=${jh.buildHudSnapshot().comicCallout?.text}`
    );
    // Kill final enemy -> wipe callout = '我从来都唔会输'
    jetKill2.shield = 0;
    jetKill2.armor = 0;
    jetKill2.flesh = 5;
    jh.damageEnemy(jetKill2, 500, 'kinetic', true, 2.0, true);
    assert(
      jetKill2.dead && jh.buildHudSnapshot().comicCallout?.text === '我从来都唔会输',
      `47d Wipe callout mismatch: ${jh.buildHudSnapshot().comicCallout?.text}`
    );

    // 47e. [G] Sticky C4 throw + stick + second [G] remote detonation damages nearby enemy
    jh.enemies = [];
    jh.activeGrenades = [];
    jh.grenadeCooldown = 0;
    jh.waveClearDelay = 0;
    const c4Victim = jh.spawnEnemy('loader', [0, 0, 5]);
    const c4Hp0 = c4Victim.shield + c4Victim.armor + c4Victim.flesh;
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 12;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.grounded = true;
    jh.yaw = 0;
    jh.pitch = -0.12;
    assert(jh.triggerGrenade(), '47e first [G] sticky C4 throw failed');
    assert(
      jh.buildHudSnapshot().activeC4Count === 1 &&
        jh.activeGrenades.some((g) => g.isStickyC4 && !g.isFootSelfC4),
      `47e sticky C4 did not spawn: activeC4=${jh.buildHudSnapshot().activeC4Count}`
    );
    // Advance until C4 sticks to enemy/floor
    for (let i = 0; i < 14; i++) {
      jh.step(0.04);
      if (jh.activeGrenades.some((g) => g.isStickyC4 && g.stuck)) break;
    }
    assert(
      jh.activeGrenades.some((g) => g.isStickyC4 && g.stuck),
      '47e thrown C4 did not stick to enemy or surface'
    );
    // Press [G] a second time to remotely detonate!
    assert(jh.triggerGrenade(), '47e second [G] remote detonate returned false');
    assert(
      jh.buildHudSnapshot().activeC4Count === 0 &&
        c4Victim.shield + c4Victim.armor + c4Victim.flesh < c4Hp0,
      `47e remote C4 detonation did not clear C4 or damage enemy: count=${jh.buildHudSnapshot().activeC4Count}`
    );

    // 47g. Manual Z <-> Shift Dragon-Step vs normal WASD walking (tested BEFORE 47f self-kill!)
    const leftOpenHandVol = computeSignedVolume(buildGunLeftOpenHandMesh());
    assert(leftOpenHandVol > 0.001, `47g buildGunLeftOpenHandMesh signed volume invalid: ${leftOpenHandVol}`);
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 14;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.grounded = true;
    jh.yaw = 0;
    jh.pitch = 0;
    const jhKeys = (jh as unknown as { keys: Set<string> }).keys;
    jhKeys.clear();
    jhKeys.add('KeyW');
    for (let i = 0; i < 8; i++) jh.step(0.05);
    assert(
      jh.dragonStepStreak === 0 && !jh.isProne,
      `47g normal WASD walking wrongly triggered dragon-step or prone: streak=${jh.dragonStepStreak}, prone=${jh.isProne}`
    );
    // Rapid Z tap dips smoothly (~30% push-up partial drop at 0.08s, zero wild roll), then holding Z settles cleanly to 0.52m!
    assert(jh.triggerJiahaoPronePress() && jh.isProne && jh.getPlayerBodyHeight() === PLAYER_HEIGHT_PRONE, '47g KeyZ prone failed');
    jh.step(0.04);
    jh.step(0.04);
    const partialPushupEye = jh.eyeHeight;
    assert(
      partialPushupEye > 1.0 && partialPushupEye < 1.5,
      `47g rapid 0.08s push-up dip should stay smooth partial height (1.0..1.5m), got eye=${partialPushupEye.toFixed(3)}`
    );
    for (let i = 0; i < 4; i++) jh.step(0.05);
    const proneEye = jh.eyeHeight;
    assert(
      proneEye < 0.72 && Math.abs(proneEye - PLAYER_EYE_PRONE) < 0.08,
      `47g full prone hold did not settle cleanly to ${PLAYER_EYE_PRONE}: eye=${proneEye.toFixed(3)}`
    );
    assert(jh.triggerJiahaoSprintCancelProne() && !jh.isProne && jh.dragonStepStreak === 1, `47g Shift cancel failed: streak=${jh.dragonStepStreak}`);
    jh.step(0.04);
    assert(jh.triggerJiahaoPronePress() && jh.isProne && jh.dragonStepStreak === 2, `47g second Z cancel failed: streak=${jh.dragonStepStreak}`);
    assert(jh.buildHudSnapshot().isProne && jh.buildHudSnapshot().dragonStepStreak === 2, '47g HUD snapshot dragonStep/prone mismatch');
    jhKeys.clear();

    // 47f. Missing an AWM shot spawns inescapable 0.6s foot C4 that stays glued through [E] jet and kills player skipping FFYL!
    jh.enemies = [jh.spawnEnemy('raider', [20, 0, -20])]; // off-axis so wave stays active and forward shot misses cleanly
    jh.crates = [];
    jh.playerX = 0;
    jh.playerY = 0;
    jh.playerZ = 14;
    jh.playerVx = 0;
    jh.playerVy = 0;
    jh.playerVz = 0;
    jh.grounded = true;
    jh.yaw = 0;
    jh.pitch = 0.6; // aim up into empty sky -> guaranteed miss
    jh.switchSlot(0);
    for (let i = 0; i < 24; i++) jh.step(0.05); // finish prior AWM fireTimer
    jh.novaCooldown = 0;
    jh.fireActiveWeapon();
    assert(
      Math.abs(jh.jiahaoFootC4Timer - 0.6) < 0.02 &&
        jh.activeGrenades.some((g) => g.isFootSelfC4),
      `47f AWM miss did not attach 0.6s foot C4: timer=${jh.jiahaoFootC4Timer}`
    );
    // Attempt to escape with [E] Jet Boost! Foot C4 MUST stay glued to player's boots and still kill at 0.6s!
    assert(jh.triggerJiahaoJet(), '47f jet during foot C4 failed');
    jh.step(0.05);
    jh.step(0.05);
    const gluedC4 = jh.activeGrenades.find((g) => g.isFootSelfC4);
    assert(
      Boolean(gluedC4) &&
        Math.hypot((gluedC4?.x ?? 999) - jh.playerX, (gluedC4?.z ?? 999) - jh.playerZ) < 0.05,
      `47f foot C4 detached from player during jet escape!`
    );
    for (let i = 0; i < 15 && jh.phase === 'playing'; i++) {
      jh.step(0.05);
    }
    assert(
      jh.phase === 'gameover' && jh.hp === 0 && !jh.ffylActive,
      `47f foot C4 failed inescapable kill skipping FFYL: phase=${jh.phase}, hp=${jh.hp}, ffyl=${jh.ffylActive}`
    );

    // 47h. Embedded Heavy-radio Cantonese voice base64 MP3 entries ('jet', 'kill', 'wipe') & headless sound safety
    const voiceKeys: readonly JiahaoVoiceKey[] = ['jet', 'kill', 'wipe'];
    const b64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
    for (const vk of voiceKeys) {
      const b64 = JIAHAO_VOICE_BASE64[vk];
      assert(
        typeof b64 === 'string' && b64.length > 4000 && b64Regex.test(b64) && b64.startsWith('SUQz'),
        `47h JIAHAO_VOICE_BASE64.${vk} is not a valid embedded MP3 base64 string (len=${b64?.length})`
      );
      if (typeof atob === 'function') {
        const bin = atob(b64.slice(0, 16));
        assert(
          bin.charCodeAt(0) === 0x49 && bin.charCodeAt(1) === 0x44 && bin.charCodeAt(2) === 0x33,
          `47h JIAHAO_VOICE_BASE64.${vk} decoded header is not ID3 MP3`
        );
      }
    }
    const sfx47 = new FpsSoundSynth();
    sfx47.playJiahaoVoice('jet');
    sfx47.playJiahaoVoice('kill');
    sfx47.playJiahaoVoice('wipe');
    sfx47.playAwmBoltRack();
    sfx47.playJetBoost();
    sfx47.playJetStallBrake();
    sfx47.playC4Beep(false);
    sfx47.playC4Beep(true);
    sfx47.playC4Detonate();
    sfx47.playProneCancel(true);
    sfx47.playProneCancel(false);

    // 47i. Regression (Verifier #1a): Sky Islands 1-HP Archon next to Jiahao + AWM miss Foot-C4 -> gameover, victorySummary === null, NO '我从来都唔会输' wipe callout!
    const skyReg = new FpsGameEngine(() => {});
    skyReg.setGameMode('sky-islands');
    skyReg.setRhythmMode(false);
    skyReg.setBulletTimeMode(false);
    skyReg.startNewRun('jiahao');
    skyReg.enemies = [];
    skyReg.spawnQueue = [];
    skyReg.playerX = 0;
    skyReg.playerY = 2.0;
    skyReg.playerZ = 42.0;
    skyReg.playerVx = 0;
    skyReg.playerVy = 0;
    skyReg.playerVz = 0;
    skyReg.grounded = true;
    const lowArchon = skyReg.spawnEnemy('archon', [0, 2.2, 40.2]);
    lowArchon.shield = 0;
    lowArchon.armor = 0;
    lowArchon.flesh = 1;
    skyReg.yaw = Math.PI; // face away from Archon into open sky -> guaranteed miss, Archon still inside 5.5m C4 blast
    skyReg.pitch = 0.8;
    skyReg.fireActiveWeapon();
    assert(skyReg.jiahaoFootC4Timer > 0.5, '47i Sky Islands miss did not arm Foot-C4');
    for (let i = 0; i < 16 && skyReg.phase === 'playing'; i++) skyReg.step(0.05);
    assert(
      skyReg.phase === 'gameover' &&
        skyReg.hp === 0 &&
        skyReg.victorySummary === null &&
        skyReg.buildHudSnapshot().comicCallout?.text !== '我从来都唔会输',
      `47i Foot-C4 Archon blast corrupted gameover/victory/callout: phase=${skyReg.phase}, victory=${Boolean(skyReg.victorySummary)}, callout=${skyReg.buildHudSnapshot().comicCallout?.text}`
    );

    // 47j. Regression (Verifier #1b): Speedrun AWM miss Foot-C4 MUST NOT kill nearby targets AND respawn resets novaCooldown === 0!
    const srReg = new FpsGameEngine(() => {});
    srReg.setSpeedrunCourse('speedrun-1');
    srReg.setRhythmMode(false);
    srReg.setBulletTimeMode(false);
    srReg.startNewRun('jiahao');
    const srTargetsBefore = srReg.enemies.length;
    assert(srTargetsBefore > 0, '47j Speedrun did not spawn targets');
    // Move first target right next to Jiahao to verify Foot-C4 never cheese-kills it
    srReg.enemies[0].x = srReg.playerX + 1.5;
    srReg.enemies[0].y = srReg.playerY;
    srReg.enemies[0].z = srReg.playerZ;
    srReg.enemies[0].flesh = 1;
    srReg.novaCooldown = 4.5;
    srReg.yaw = 0;
    srReg.pitch = 1.1;
    srReg.fireActiveWeapon();
    for (let i = 0; i < 16; i++) srReg.step(0.05);
    assert(
      srReg.phase === 'playing' &&
        srReg.enemies.length === srTargetsBefore &&
        srReg.novaCooldown === 0 &&
        srReg.jiahaoFootC4Timer === 0,
      `47j Speedrun Foot-C4 cheesed target or left stale jet CD: phase=${srReg.phase}, targets=${srReg.enemies.length}/${srTargetsBefore}, novaCd=${srReg.novaCooldown}`
    );

    // 47k. Regression (Verifier #2): Pending Foot-C4 clears cleanly when entering Wave-Clear 'upgrade' phase!
    const wcReg = new FpsGameEngine(() => {});
    wcReg.setGameMode('arena');
    wcReg.setStartArena('plaza');
    wcReg.setRhythmMode(false);
    wcReg.setBulletTimeMode(false);
    wcReg.startNewRun('jiahao');
    wcReg.enemies = [];
    wcReg.spawnQueue = [];
    wcReg.waveClearDelay = 1.0; // about to enter 'upgrade' in 0.15s
    wcReg.yaw = 0;
    wcReg.pitch = 1.1;
    wcReg.fireActiveWeapon();
    assert(wcReg.jiahaoFootC4Timer > 0.5 && wcReg.activeGrenades.some((g) => g.isFootSelfC4), '47k setup failed');
    for (let i = 0; i < 6 && wcReg.phase === 'playing'; i++) wcReg.step(0.04);
    assert(
      wcReg.phase === 'upgrade' &&
        wcReg.jiahaoFootC4Timer === 0 &&
        !wcReg.activeGrenades.some((g) => g.isFootSelfC4),
      `47k Wave-clear upgrade transition leaked Foot-C4: phase=${wcReg.phase}, timer=${wcReg.jiahaoFootC4Timer}`
    );

    // 47l. Regression (Verifier #3): setPaused(true) & setInventoryOpen(true) clear prone/dragonStepStreak while keeping armed Foot-C4 intact!
    const stReg = new FpsGameEngine(() => {});
    stReg.setGameMode('arena');
    stReg.setStartArena('plaza');
    stReg.setRhythmMode(false);
    stReg.setBulletTimeMode(false);
    stReg.startNewRun('jiahao');
    stReg.enemies = [stReg.spawnEnemy('raider', [20, 0, -20])];
    stReg.spawnQueue = [];
    stReg.triggerJiahaoPronePress();
    stReg.step(0.04);
    stReg.triggerJiahaoSprintCancelProne();
    stReg.step(0.04);
    stReg.triggerJiahaoPronePress();
    stReg.yaw = 0;
    stReg.pitch = 1.1;
    stReg.fireActiveWeapon();
    assert(stReg.isProne && stReg.dragonStepStreak >= 2 && stReg.jiahaoFootC4Timer > 0.4, '47l pause setup failed');
    stReg.setPaused(true);
    assert(
      !stReg.isProne && stReg.dragonStepStreak === 0 && stReg.jiahaoFootC4Timer > 0.4,
      `47l setPaused(true) failed stance reset or wrongly cleared Foot-C4: prone=${stReg.isProne}, streak=${stReg.dragonStepStreak}, footC4=${stReg.jiahaoFootC4Timer}`
    );
    stReg.setPaused(false);
    stReg.triggerJiahaoPronePress();
    stReg.step(0.04);
    stReg.triggerJiahaoSprintCancelProne();
    stReg.step(0.04);
    stReg.triggerJiahaoPronePress();
    stReg.setInventoryOpen(true);
    assert(
      !stReg.isProne && stReg.dragonStepStreak === 0 && stReg.jiahaoFootC4Timer > 0.3,
      `47l setInventoryOpen(true) failed stance reset or wrongly cleared Foot-C4: prone=${stReg.isProne}, streak=${stReg.dragonStepStreak}, footC4=${stReg.jiahaoFootC4Timer}`
    );

    setActiveArena('plaza');
    passed.push('47. V12.2 Hunter Jiahao (AWM, Parry-Only Knife, [E] Jet+Kill Refresh, [G] Sticky C4, 0.6s Self-Kill C4, Dragon-Step & Radio Voices)');
  }

  return { passed };
}
