import { buildSchoolCampusMap } from './mapsPart1';
import { buildMangoFarmMap } from './mangoFarmMap';
import { buildOldMarketMap } from './oldMarketMap';
import { buildRailwayColonyMap } from './railwayColonyMap';
import { buildHauntedHaveliMap } from './hauntedHaveliMap';
import { buildRiverVillageMap } from './riverVillageMap';
import { buildFestivalVillageMap } from './mapsPart2';
import {
  buildCoastalLighthouseMap,
  buildDesertFortMap,
  buildHillStationMap,
  buildTeaEstateMap,
} from './pixarMapsPart1';
import {
  buildGrandMelaMap,
  buildPalaceGardensMap,
  buildSnowHamletMap,
} from './pixarMapsPart2';
import {
  buildCricketStadiumMap,
  buildIndiaGateMap,
  buildStatueOfUnityMap,
} from './modernMapsPart1';
import {
  buildIndianWeddingMap,
  buildInternationalAirportMap,
  buildUniversityCampusMap,
} from './modernMapsPart2';
import {
  buildHypermarketMap,
  buildLuxuryMegaMallMap,
  buildRioDeJaneiroMap,
  buildStatueOfLibertyMap,
} from './modernMapsPart3';
import { buildEiffelTowerParisMap } from './eiffelTowerMap';
import {
  buildBurjKhalifaDubaiMap,
  buildSydneyOperaHouseMap,
} from './worldLandmarksMaps';
import {
  buildShibuyaTokyoMap,
  buildVeniceGrandCanalMap,
} from './cinematicWorldMaps';
import { isPositionBlockedInWorld } from './collisionSolver';
import { VillageTextureSet } from './textures';
import { MapVehicleSpot, VehicleType } from './types';
import { createParkedVehicleMesh } from './vehicles';
import { buildIndianVillage, VillageBuildResult } from './village';

function isInsideWaterRect(
  x: number,
  z: number,
  built: VillageBuildResult,
): boolean {
  const waterRects = built.minimapLayout.waterRects ?? [];
  for (let i = 0; i < waterRects.length; i++) {
    const r = waterRects[i];
    if (
      Math.abs(x - r.x) <= r.width * 0.5 + 1.2 &&
      Math.abs(z - r.z) <= r.length * 0.5 + 1.2
    ) {
      return true;
    }
  }
  return false;
}

function isNearSpawnPoint(
  x: number,
  z: number,
  built: VillageBuildResult,
): boolean {
  const sp = built.spawnPoints;
  if (!sp) return false;
  if (Math.hypot(x - sp.seeker[0], z - sp.seeker[1]) < 2.8) return true;
  for (let i = 0; i < sp.hiders.length; i++) {
    if (Math.hypot(x - sp.hiders[i][0], z - sp.hiders[i][1]) < 2.4) {
      return true;
    }
  }
  return false;
}

/**
 * Ensures every playable level (1–25) has real physical parked bicycles and scooters
 * placed cleanly on open ground spots so players can walk up to a map vehicle to ride it.
 */
function ensureMapParkedVehicles(
  built: VillageBuildResult,
  levelId: number,
): VillageBuildResult {
  const vehicles: MapVehicleSpot[] = built.vehicles ? [...built.vehicles] : [];
  const targetBicycles = levelId <= 15 ? 2 : 1;
  const targetScooters = 1;

  const existingBicycles = vehicles.filter((v) => v.type === 'bicycle').length;
  const existingScooters = vehicles.filter((v) => v.type === 'scooter').length;
  const needed: VehicleType[] = [];
  for (let i = existingBicycles; i < targetBicycles; i++) needed.push('bicycle');
  for (let i = existingScooters; i < targetScooters; i++) needed.push('scooter');

  if (needed.length === 0) {
    built.vehicles = vehicles;
    return built;
  }

  // Build deterministic candidate anchors from ground-level patrol points + mild street-edge offsets
  const candidates: Array<{ x: number; z: number; rotY: number }> = [];
  const offsets: Array<[number, number]> = [
    [1.8, 0.9],
    [-1.8, -0.9],
    [0.9, -1.8],
    [-0.9, 1.8],
    [0, 0],
  ];
  const groundPatrols = built.patrolPoints.filter((p) => p.y <= 0.05);
  for (let i = 0; i < groundPatrols.length; i++) {
    const p = groundPatrols[i];
    const [ox, oz] = offsets[(i + levelId) % offsets.length];
    candidates.push({
      x: p.x + ox,
      z: p.z + oz,
      rotY: ((i * 1.17 + levelId * 0.63) % (Math.PI * 2)) - Math.PI,
    });
  }
  // Fallback courtyard offsets if patrol points are sparse
  candidates.push(
    { x: 4.2, z: 6.2, rotY: 0.45 },
    { x: -4.8, z: 5.4, rotY: -0.6 },
    { x: 6.5, z: -5.2, rotY: 1.3 },
    { x: -6.5, z: -5.5, rotY: -1.2 },
  );

  const worldLimit = Math.max(8, built.colliders.worldRadius - 3.5);

  for (const vehicleType of needed) {
    let placed = false;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (Math.hypot(c.x, c.z) > worldLimit) continue;
      if (isInsideWaterRect(c.x, c.z, built)) continue;
      if (isNearSpawnPoint(c.x, c.z, built)) continue;
      if (isPositionBlockedInWorld(c.x, c.z, 1.05, built.colliders, 0)) continue;

      let tooClose = false;
      for (let j = 0; j < vehicles.length; j++) {
        if (Math.hypot(c.x - vehicles[j].x, c.z - vehicles[j].z) < 6.0) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const mesh = createParkedVehicleMesh(vehicleType, c.x, 0, c.z, c.rotY);
      built.group.add(mesh);
      const vRadius = vehicleType === 'scooter' ? 0.56 : 0.46;
      const vCircle = { x: c.x, z: c.z, radius: vRadius, blocksSight: false };
      built.colliders.circles.push(vCircle);
      vehicles.push({
        id: `level-${levelId}-${vehicleType}-${vehicles.length + 1}`,
        type: vehicleType,
        label: vehicleType === 'scooter' ? 'Vintage Scooter' : 'Classic Bicycle',
        x: c.x,
        y: 0,
        z: c.z,
        rotY: c.rotY,
        homeX: c.x,
        homeY: 0,
        homeZ: c.z,
        homeRotY: c.rotY,
        mesh,
        colliderCircle: vCircle,
        origCircle: { x: c.x, z: c.z, radius: vRadius },
      });
      placed = true;
      break;
    }

    // Secondary relaxed pass if tight map had all spots < 6m apart
    if (!placed) {
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        if (Math.hypot(c.x, c.z) > worldLimit) continue;
        if (isInsideWaterRect(c.x, c.z, built)) continue;
        if (isPositionBlockedInWorld(c.x, c.z, 0.65, built.colliders, 0)) continue;

        let tooClose = false;
        for (let j = 0; j < vehicles.length; j++) {
          if (Math.hypot(c.x - vehicles[j].x, c.z - vehicles[j].z) < 3.0) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const mesh = createParkedVehicleMesh(vehicleType, c.x, 0, c.z, c.rotY);
        built.group.add(mesh);
        const vRadius = vehicleType === 'scooter' ? 0.56 : 0.46;
        const vCircle = { x: c.x, z: c.z, radius: vRadius, blocksSight: false };
        built.colliders.circles.push(vCircle);
        vehicles.push({
          id: `level-${levelId}-${vehicleType}-${vehicles.length + 1}`,
          type: vehicleType,
          label: vehicleType === 'scooter' ? 'Vintage Scooter' : 'Classic Bicycle',
          x: c.x,
          y: 0,
          z: c.z,
          rotY: c.rotY,
          homeX: c.x,
          homeY: 0,
          homeZ: c.z,
          homeRotY: c.rotY,
          mesh,
          colliderCircle: vCircle,
          origCircle: { x: c.x, z: c.z, radius: vRadius },
        });
        break;
      }
    }
  }

  built.vehicles = vehicles;
  return built;
}

/**
 * Builds the 3D environment, colliders, hiding spots, patrol points,
 * minimap layout, and optional animation/interactive rigs for all 25 playable levels.
 */
export function buildLevelMap(
  levelId: number,
  textures: VillageTextureSet,
): VillageBuildResult {
  let built: VillageBuildResult;
  switch (levelId) {
    case 2:
      built = buildSchoolCampusMap(textures);
      break;
    case 3:
      built = buildMangoFarmMap(textures);
      break;
    case 4:
      built = buildOldMarketMap(textures);
      break;
    case 5:
      built = buildRailwayColonyMap(textures);
      break;
    case 6:
      built = buildHauntedHaveliMap(textures);
      break;
    case 7:
      built = buildRiverVillageMap(textures);
      break;
    case 8:
      built = buildFestivalVillageMap(textures);
      break;
    case 9:
      built = buildHillStationMap(textures);
      break;
    case 10:
      built = buildDesertFortMap(textures);
      break;
    case 11:
      built = buildTeaEstateMap(textures);
      break;
    case 12:
      built = buildCoastalLighthouseMap(textures);
      break;
    case 13:
      built = buildPalaceGardensMap(textures);
      break;
    case 14:
      built = buildGrandMelaMap(textures);
      break;
    case 15:
      built = buildSnowHamletMap(textures);
      break;
    case 16:
      built = buildStatueOfUnityMap(textures);
      break;
    case 17:
      built = buildCricketStadiumMap(textures);
      break;
    case 18:
      built = buildIndiaGateMap(textures);
      break;
    case 19:
      built = buildInternationalAirportMap(textures);
      break;
    case 20:
      built = buildUniversityCampusMap(textures);
      break;
    case 21:
      built = buildIndianWeddingMap(textures);
      break;
    case 22:
      built = buildHypermarketMap(textures);
      break;
    case 23:
      built = buildLuxuryMegaMallMap(textures);
      break;
    case 24:
      built = buildStatueOfLibertyMap(textures);
      break;
    case 25:
      built = buildRioDeJaneiroMap(textures);
      break;
    case 26:
      built = buildEiffelTowerParisMap(textures);
      break;
    case 27:
      built = buildSydneyOperaHouseMap(textures);
      break;
    case 28:
      built = buildBurjKhalifaDubaiMap(textures);
      break;
    case 29:
      built = buildVeniceGrandCanalMap(textures);
      break;
    case 30:
      built = buildShibuyaTokyoMap(textures);
      break;
    case 1:
    default:
      built = buildIndianVillage(textures);
      break;
  }
  return ensureMapParkedVehicles(built, levelId);
}
