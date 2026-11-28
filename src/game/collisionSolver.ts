import * as THREE from 'three';
import type { VillageColliders } from './types';

export interface LargeAnimalColliderSpec {
  species: 'cow' | 'buffalo';
  x: number;
  z: number;
  rotY: number;
  isResting?: boolean;
  scale?: number;
}

export interface WorldCollisionResult {
  supportY: number;
  hitStatic: boolean;
  hitAnimal: boolean;
  pushX: number;
  pushZ: number;
  pushMag: number;
}

export interface ActorCollisionBody {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  /** Relative push resistance (0 = immovable, 1 = normal human). */
  invMass?: number;
}

export interface ActorBumpEvent {
  aIndex: number;
  bIndex: number;
  /** Unit separation normal pointing from B toward A. */
  nx: number;
  nz: number;
  overlap: number;
}

export const MAX_STEP_UP_HEIGHT = 0.3;
export const STAIR_RISER_BAND = 0.68;
export const STAIR_RISER_FOOT_RADIUS = 0.16;
export const ACTOR_BODY_RADIUS = 0.36;
export const ACTOR_VERTICAL_OVERLAP_HEIGHT = 1.38;

// ============================================================================
// Lightweight 2D Spatial Hash Broadphase (cached per VillageColliders)
// Cuts per-frame collision work on Android with 10 simultaneous players & NPCs
// with zero per-frame heap allocations.
// ============================================================================
const SPATIAL_CELL_SIZE = 4.5;

interface ColliderSpatialIndex {
  boxCount: number;
  circleCount: number;
  boxCells: Map<number, number[]>;
  circleCells: Map<number, number[]>;
  boxStamp: Int32Array;
  circleStamp: Int32Array;
  queryStamp: number;
  candidateBoxes: number[];
  candidateCircles: number[];
}

const spatialIndexCache = new WeakMap<VillageColliders, ColliderSpatialIndex>();

function cellKey(cx: number, cz: number): number {
  return ((cx + 512) << 11) ^ (cz + 512);
}

function getSpatialIndex(colliders: VillageColliders): ColliderSpatialIndex {
  const existing = spatialIndexCache.get(colliders);
  if (
    existing &&
    existing.boxCount === colliders.boxes.length &&
    existing.circleCount === colliders.circles.length
  ) {
    return existing;
  }

  const boxCells = new Map<number, number[]>();
  const circleCells = new Map<number, number[]>();
  const invCell = 1 / SPATIAL_CELL_SIZE;

  for (let i = 0; i < colliders.boxes.length; i++) {
    const b = colliders.boxes[i];
    const minCx = Math.floor(b.minX * invCell);
    const maxCx = Math.floor(b.maxX * invCell);
    const minCz = Math.floor(b.minZ * invCell);
    const maxCz = Math.floor(b.maxZ * invCell);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = cellKey(cx, cz);
        let bucket = boxCells.get(key);
        if (!bucket) {
          bucket = [];
          boxCells.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }

  for (let i = 0; i < colliders.circles.length; i++) {
    const c = colliders.circles[i];
    const minCx = Math.floor((c.x - c.radius) * invCell);
    const maxCx = Math.floor((c.x + c.radius) * invCell);
    const minCz = Math.floor((c.z - c.radius) * invCell);
    const maxCz = Math.floor((c.z + c.radius) * invCell);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = cellKey(cx, cz);
        let bucket = circleCells.get(key);
        if (!bucket) {
          bucket = [];
          circleCells.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }

  const created: ColliderSpatialIndex = {
    boxCount: colliders.boxes.length,
    circleCount: colliders.circles.length,
    boxCells,
    circleCells,
    boxStamp: new Int32Array(colliders.boxes.length),
    circleStamp: new Int32Array(colliders.circles.length),
    queryStamp: 1,
    candidateBoxes: [],
    candidateCircles: [],
  };
  spatialIndexCache.set(colliders, created);
  return created;
}

function queryNearbyColliders(
  index: ColliderSpatialIndex,
  x: number,
  z: number,
  pad: number,
): void {
  let stamp = index.queryStamp + 1;
  if (stamp >= 0x3fffffff) {
    index.boxStamp.fill(0);
    index.circleStamp.fill(0);
    stamp = 1;
  }
  index.queryStamp = stamp;

  const candBoxes = index.candidateBoxes;
  const candCircles = index.candidateCircles;
  candBoxes.length = 0;
  candCircles.length = 0;

  const invCell = 1 / SPATIAL_CELL_SIZE;
  const minCx = Math.floor((x - pad) * invCell);
  const maxCx = Math.floor((x + pad) * invCell);
  const minCz = Math.floor((z - pad) * invCell);
  const maxCz = Math.floor((z + pad) * invCell);

  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const key = cellKey(cx, cz);
      const bList = index.boxCells.get(key);
      if (bList) {
        for (let i = 0; i < bList.length; i++) {
          const idx = bList[i];
          if (index.boxStamp[idx] !== stamp) {
            index.boxStamp[idx] = stamp;
            candBoxes.push(idx);
          }
        }
      }
      const cList = index.circleCells.get(key);
      if (cList) {
        for (let i = 0; i < cList.length; i++) {
          const idx = cList[i];
          if (index.circleStamp[idx] !== stamp) {
            index.circleStamp[idx] = stamp;
            candCircles.push(idx);
          }
        }
      }
    }
  }
}

/**
 * Resolves a single oriented 3D capsule collision between an actor (sphere/cylinder at `pos`)
 * and a cow or buffalo body matching the actual 3D animal mesh proportions (rump to head/horns).
 */
export function resolveLargeAnimalCapsuleCollision(
  pos: THREE.Vector3,
  actorRadius: number,
  animal: LargeAnimalColliderSpec,
): boolean {
  const scale = animal.scale && animal.scale > 0 ? animal.scale : 1;
  const isBuffalo = animal.species === 'buffalo';

  // 3D vertical height check so players on balconies/rooftops above never hit ground animals
  const bodyTopY =
    (animal.isResting ? 0.98 : isBuffalo ? 1.56 : 1.48) * scale;
  if (pos.y >= bodyTopY) return false;

  // Oriented 3D torso-to-head capsule segment matching cow/buffalo visual geometry
  const rearOffset = (isBuffalo ? -0.64 : -0.6) * scale;
  const frontOffset = (isBuffalo ? 0.78 : 0.74) * scale;
  const bodyHalfWidth = (isBuffalo ? 0.46 : 0.4) * scale;

  const fx = Math.sin(animal.rotY);
  const fz = Math.cos(animal.rotY);

  const ax = animal.x + fx * rearOffset;
  const az = animal.z + fz * rearOffset;
  const bx = animal.x + fx * frontOffset;
  const bz = animal.z + fz * frontOffset;

  const segX = bx - ax;
  const segZ = bz - az;
  const segLenSq = segX * segX + segZ * segZ;

  let t = 0.5;
  if (segLenSq > 1e-6) {
    t = ((pos.x - ax) * segX + (pos.z - az) * segZ) / segLenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }

  const closestX = ax + segX * t;
  const closestZ = az + segZ * t;
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const minDist = actorRadius + bodyHalfWidth;
  const dSq = dx * dx + dz * dz;

  if (dSq < minDist * minDist) {
    if (dSq > 1e-6) {
      const d = Math.sqrt(dSq);
      const overlap = minDist - d;
      pos.x += (dx / d) * overlap;
      pos.z += (dz / d) * overlap;
    } else {
      // Fallback push perpendicular to animal flank when centers coincide
      pos.x += fz * minDist;
      pos.z -= fx * minDist;
    }
    return true;
  }

  return false;
}

export interface Point3Like {
  x: number;
  y: number;
  z: number;
}

export function segmentIntersectsBox2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ax < minX || ax > maxX) return false;
  } else {
    let t1 = (minX - ax) / dx;
    let t2 = (maxX - ax) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < minZ || az > maxZ) return false;
  } else {
    let t1 = (minZ - az) / dz;
    let t2 = (maxZ - az) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return true;
}

export function segmentIntersectsCircle2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  radius: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return (ax - cx) * (ax - cx) + (az - cz) * (az - cz) < radius * radius;
  }
  const t = THREE.MathUtils.clamp(
    ((cx - ax) * dx + (cz - az) * dz) / lenSq,
    0,
    1,
  );
  const px = ax + t * dx;
  const pz = az + t * dz;
  const distSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
  return distSq < radius * radius;
}

function pointToSegmentDistSq2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return ex * ex + ez * ez;
  }
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  const cx = ax + t * dx;
  const cz = az + t * dz;
  const ex = px - cx;
  const ez = pz - cz;
  return ex * ex + ez * ez;
}

function segmentsCross2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): boolean {
  const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/**
 * Checks whether a large village animal (cow/buffalo) stands physically between two actors.
 */
export function segmentIntersectsLargeAnimal(
  from: Point3Like,
  to: Point3Like,
  animal: LargeAnimalColliderSpec,
): boolean {
  const scale = animal.scale && animal.scale > 0 ? animal.scale : 1;
  const isBuffalo = animal.species === 'buffalo';
  const bodyTopY =
    (animal.isResting ? 0.98 : isBuffalo ? 1.56 : 1.48) * scale;
  const reachMinY = Math.min(from.y, to.y) + 0.48;
  if (bodyTopY <= reachMinY) return false;

  const rearOffset = (isBuffalo ? -0.64 : -0.6) * scale;
  const frontOffset = (isBuffalo ? 0.78 : 0.74) * scale;
  const bodyHalfWidth = (isBuffalo ? 0.46 : 0.4) * scale;

  const fx = Math.sin(animal.rotY);
  const fz = Math.cos(animal.rotY);
  const ax = animal.x + fx * rearOffset;
  const az = animal.z + fz * rearOffset;
  const bx = animal.x + fx * frontOffset;
  const bz = animal.z + fz * frontOffset;

  if (segmentsCross2D(from.x, from.z, to.x, to.z, ax, az, bx, bz)) {
    return true;
  }

  const minDistSq = Math.min(
    pointToSegmentDistSq2D(from.x, from.z, ax, az, bx, bz),
    pointToSegmentDistSq2D(to.x, to.z, ax, az, bx, bz),
    pointToSegmentDistSq2D(ax, az, from.x, from.z, to.x, to.z),
    pointToSegmentDistSq2D(bx, bz, from.x, from.z, to.x, to.z),
  );
  return minDistSq < bodyHalfWidth * bodyHalfWidth;
}

/**
 * Checks whether two people have an unobstructed physical reach between them
 * for catching/tagging, slapping, shaking hands, or touching.
 * Unlike visual line-of-sight, ANY solid physical obstacle (walls, interior partitions,
 * tree trunks, pillars, fences, wells, furniture, vehicles, or large animals) that
 * intersects the arm/torso reach corridor blocks the interaction—even if `blocksSight` is false.
 */
export function hasClearPhysicalReach(
  from: Point3Like,
  to: Point3Like,
  colliders: VillageColliders,
  isBlockedByDynamicObstacle?: (from: Point3Like, to: Point3Like) => boolean,
): boolean {
  const minY = Math.min(from.y, to.y);
  const maxY = Math.max(from.y, to.y);
  const reachMinY = minY + 0.48;
  const reachMaxY = maxY + 1.48;

  for (let i = 0; i < colliders.boxes.length; i++) {
    const box = colliders.boxes[i];
    if (box.minY !== undefined && box.minY >= reachMaxY) continue;
    if (box.topY !== undefined && box.topY <= reachMinY) continue;

    // Allow touching/tagging someone who is seated directly on a low climbable bench/charpai
    if (box.climbable && box.topY !== undefined && box.topY <= maxY + 0.72) {
      const fromOnSeat =
        from.x >= box.minX - 0.12 &&
        from.x <= box.maxX + 0.12 &&
        from.z >= box.minZ - 0.12 &&
        from.z <= box.maxZ + 0.12;
      const toOnSeat =
        to.x >= box.minX - 0.12 &&
        to.x <= box.maxX + 0.12 &&
        to.z >= box.minZ - 0.12 &&
        to.z <= box.maxZ + 0.12;
      if (fromOnSeat || toOnSeat) continue;
    }

    if (
      segmentIntersectsBox2D(
        from.x,
        from.z,
        to.x,
        to.z,
        box.minX,
        box.maxX,
        box.minZ,
        box.maxZ,
      )
    ) {
      return false;
    }
  }

  for (let i = 0; i < colliders.circles.length; i++) {
    const c = colliders.circles[i];
    if (c.topY !== undefined && c.topY <= reachMinY) continue;
    if (
      segmentIntersectsCircle2D(
        from.x,
        from.z,
        to.x,
        to.z,
        c.x,
        c.z,
        c.radius,
      )
    ) {
      return false;
    }
  }

  if (isBlockedByDynamicObstacle?.(from, to)) {
    return false;
  }

  return true;
}

function pushOutOfBox(
  pos: THREE.Vector3,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  radius: number,
): boolean {
  const closestX = THREE.MathUtils.clamp(pos.x, minX, maxX);
  const closestZ = THREE.MathUtils.clamp(pos.z, minZ, maxZ);
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const dSq = dx * dx + dz * dz;

  if (dSq < radius * radius) {
    if (dSq > 1e-6) {
      const d = Math.sqrt(dSq);
      const overlap = radius - d;
      pos.x += (dx / d) * overlap;
      pos.z += (dz / d) * overlap;
    } else {
      const left = Math.abs(pos.x - minX);
      const right = Math.abs(maxX - pos.x);
      const top = Math.abs(pos.z - minZ);
      const bottom = Math.abs(maxZ - pos.z);
      const m = Math.min(left, right, top, bottom);
      if (m === left) pos.x = minX - radius;
      else if (m === right) pos.x = maxX + radius;
      else if (m === top) pos.z = minZ - radius;
      else pos.z = maxZ + radius;
    }
    return true;
  }
  return false;
}

/**
 * Fast spatial-grid blocked probe used by AI steering and spawn validation.
 */
export function isPositionBlockedInWorld(
  x: number,
  z: number,
  pad: number,
  colliders: VillageColliders,
  currentY = 0,
): boolean {
  const index = getSpatialIndex(colliders);
  queryNearbyColliders(index, x, z, pad + 0.35);

  const candBoxes = index.candidateBoxes;
  for (let i = 0; i < candBoxes.length; i++) {
    const box = colliders.boxes[candBoxes[i]];
    if (box.minY !== undefined && currentY + 1.5 < box.minY) continue;
    if (box.climbable && box.topY !== undefined && currentY >= box.topY - 0.28) {
      continue;
    }
    if (!box.climbable && box.topY !== undefined && currentY >= box.topY - 0.08) {
      continue;
    }
    if (
      x > box.minX - pad &&
      x < box.maxX + pad &&
      z > box.minZ - pad &&
      z < box.maxZ + pad
    ) {
      return true;
    }
  }

  const candCircles = index.candidateCircles;
  for (let i = 0; i < candCircles.length; i++) {
    const c = colliders.circles[candCircles[i]];
    if (c.climbable && c.topY !== undefined && currentY >= c.topY - 0.28) {
      continue;
    }
    const dx = x - c.x;
    const dz = z - c.z;
    const r = c.radius + pad;
    if (dx * dx + dz * dz < r * r) {
      return true;
    }
  }
  return false;
}

/**
 * Spatial-grid accelerated, multi-iteration 3D collision & climbable-staircase solver
 * returning both ground support elevation and wall/animal collision impact feedback.
 *
 * - Pass 1 discovers the highest walkable surface (`supportY`) under the actor's feet
 *   (climbable stairs/steps/ramps/terraces + solid flat tops when descending onto them).
 * - Pass 2 resolves solid walls, doorframes, furniture, unreached ledges, and circles
 *   up to 2 iterations so actors never clip or get wedged in tight corners.
 * - Pass 3 resolves dynamic cow/buffalo 3D capsules and re-clamps against static colliders.
 */
export function resolveWorldCollisionsDetailed(
  pos: THREE.Vector3,
  radius: number,
  colliders: VillageColliders,
  resolveLargeAnimals?: (pos: THREE.Vector3, radius: number) => boolean,
  out?: WorldCollisionResult,
): WorldCollisionResult {
  const result: WorldCollisionResult = out ?? {
    supportY: 0,
    hitStatic: false,
    hitAnimal: false,
    pushX: 0,
    pushZ: 0,
    pushMag: 0,
  };
  result.supportY = 0;
  result.hitStatic = false;
  result.hitAnimal = false;
  result.pushX = 0;
  result.pushZ = 0;
  result.pushMag = 0;

  if (!Number.isFinite(pos.x)) pos.x = 0;
  if (!Number.isFinite(pos.y)) pos.y = 0;
  if (!Number.isFinite(pos.z)) pos.z = 0;
  if (pos.y < 0) pos.y = 0;

  const startX = pos.x;
  const startZ = pos.z;

  let supportY = 0;
  const maxR = Math.max(1, colliders.worldRadius - radius);
  const distSq = pos.x * pos.x + pos.z * pos.z;
  if (distSq > maxR * maxR) {
    const dist = Math.sqrt(distSq);
    pos.x = (pos.x / dist) * maxR;
    pos.z = (pos.z / dist) * maxR;
    result.hitStatic = true;
  }

  const index = getSpatialIndex(colliders);
  queryNearbyColliders(index, pos.x, pos.z, radius + 0.9);
  const candBoxes = index.candidateBoxes;
  const candCircles = index.candidateCircles;

  const footTol = radius * 0.56;
  const solidTopFootTol = radius * 0.22;

  const sampleSupportAtCurrentPos = (): number => {
    let bestY = 0;
    for (let i = 0; i < candBoxes.length; i++) {
      const box = colliders.boxes[candBoxes[i]];
      if (box.topY === undefined || box.topY <= 0) continue;
      if (box.minY !== undefined && pos.y + 1.5 < box.minY) continue;

      if (box.climbable) {
        if (pos.y < box.topY - MAX_STEP_UP_HEIGHT) continue;
        if (
          pos.x > box.minX - footTol &&
          pos.x < box.maxX + footTol &&
          pos.z > box.minZ - footTol &&
          pos.z < box.maxZ + footTol
        ) {
          if (box.topY > bestY) bestY = box.topY;
        }
      } else {
        // Non-climbable solid flat top (low wall, crate, porch, table) supports actor if landing/standing on top
        if (pos.y < box.topY - 0.1) continue;
        if (
          pos.x > box.minX - solidTopFootTol &&
          pos.x < box.maxX + solidTopFootTol &&
          pos.z > box.minZ - solidTopFootTol &&
          pos.z < box.maxZ + solidTopFootTol
        ) {
          if (box.topY > bestY) bestY = box.topY;
        }
      }
    }

    for (let i = 0; i < candCircles.length; i++) {
      const c = colliders.circles[candCircles[i]];
      if (c.topY === undefined || c.topY <= 0) continue;
      if (c.climbable) {
        if (pos.y < c.topY - MAX_STEP_UP_HEIGHT) continue;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const climbR = c.radius + footTol;
        if (dx * dx + dz * dz < climbR * climbR) {
          if (c.topY > bestY) bestY = c.topY;
        }
      } else {
        if (pos.y < c.topY - 0.1) continue;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const topR = c.radius + solidTopFootTol;
        if (dx * dx + dz * dz < topR * topR) {
          if (c.topY > bestY) bestY = c.topY;
        }
      }
    }
    return bestY;
  };

  // Pass 1: Discover walkable support elevation under the actor's feet
  supportY = sampleSupportAtCurrentPos();
  const effectiveY = Math.max(pos.y, supportY);

  // Pass 2: Resolve horizontal blocking against solid walls, furniture, unreached ledges, and circles
  const resolveStaticPass = (): boolean => {
    let pushedAny = false;

    for (let i = 0; i < candBoxes.length; i++) {
      const box = colliders.boxes[candBoxes[i]];
      if (box.minY !== undefined && effectiveY + 1.5 < box.minY) {
        continue;
      }
      if (!box.climbable && box.topY !== undefined && effectiveY >= box.topY - 0.08) {
        continue;
      }
      if (
        box.climbable &&
        box.topY !== undefined &&
        effectiveY >= box.topY - MAX_STEP_UP_HEIGHT
      ) {
        continue;
      }

      // While actively climbing steps (`supportY > 0.05`), higher risers within the next 2-3 steps
      // use a tight foot-contact radius so they never push climbers off narrow treads (0.36m-0.46m),
      // while ground-level side approaches (`supportY <= 0.05`) and tall drops remain full-radius solid.
      let blockRadius = radius;
      if (
        box.climbable &&
        box.topY !== undefined &&
        supportY > 0.05 &&
        box.topY - effectiveY <= STAIR_RISER_BAND
      ) {
        blockRadius = Math.min(radius, STAIR_RISER_FOOT_RADIUS);
      }

      if (pushOutOfBox(pos, box.minX, box.maxX, box.minZ, box.maxZ, blockRadius)) {
        pushedAny = true;
      }
    }

    for (let i = 0; i < candCircles.length; i++) {
      const c = colliders.circles[candCircles[i]];
      if (
        c.climbable &&
        c.topY !== undefined &&
        effectiveY >= c.topY - MAX_STEP_UP_HEIGHT
      ) {
        continue;
      }
      if (!c.climbable && c.topY !== undefined && effectiveY >= c.topY - 0.08) {
        continue;
      }

      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const minDist = radius + c.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq) || 0.001;
        const overlap = minDist - d;
        pos.x += (dx / d) * overlap;
        pos.z += (dz / d) * overlap;
        pushedAny = true;
      }
    }

    return pushedAny;
  };

  if (resolveStaticPass()) {
    result.hitStatic = true;
    // Second pass eliminates corner pinching / wedging between adjacent wall/furniture boxes
    resolveStaticPass();
  }

  // Pass 3: Dynamic 3D oriented-capsule collisions against village cows & buffaloes
  if (resolveLargeAnimals?.(pos, radius)) {
    result.hitAnimal = true;
    // Safety re-clamp against static boxes, circles, and world perimeter so animals never push actors into walls
    if (Math.hypot(pos.x - startX, pos.z - startZ) > 0.5) {
      queryNearbyColliders(index, pos.x, pos.z, radius + 0.9);
    }
    resolveStaticPass();

    const postDistSq = pos.x * pos.x + pos.z * pos.z;
    if (postDistSq > maxR * maxR) {
      const postDist = Math.sqrt(postDistSq);
      pos.x = (pos.x / postDist) * maxR;
      pos.z = (pos.z / postDist) * maxR;
    }
  }

  // If horizontally pushed out of a ledge/wall, re-sample supportY at final XZ so actor doesn't hover
  const pushX = pos.x - startX;
  const pushZ = pos.z - startZ;
  const pushMag = Math.hypot(pushX, pushZ);
  if (pushMag > 0.02) {
    if (pushMag > 0.5) {
      queryNearbyColliders(index, pos.x, pos.z, radius + 0.9);
    }
    supportY = sampleSupportAtCurrentPos();
  }

  result.supportY = supportY;
  result.pushX = pushX;
  result.pushZ = pushZ;
  result.pushMag = pushMag;
  return result;
}

/**
 * Backwards-compatible wrapper returning `supportY` directly.
 */
export function resolveWorldCollisions(
  pos: THREE.Vector3,
  radius: number,
  colliders: VillageColliders,
  resolveLargeAnimals?: (pos: THREE.Vector3, radius: number) => boolean,
): number {
  return resolveWorldCollisionsDetailed(
    pos,
    radius,
    colliders,
    resolveLargeAnimals,
  ).supportY;
}

const _substepRes: WorldCollisionResult = {
  supportY: 0,
  hitStatic: false,
  hitAnimal: false,
  pushX: 0,
  pushZ: 0,
  pushMag: 0,
};

/**
 * Sub-stepped horizontal movement + collision solver.
 * Subdivides large horizontal steps (fast sprints or Android frame-drop spikes) so characters
 * can never tunnel through thin walls, doors, fences, or animals.
 */
export function moveAndCollideHorizontal(
  pos: THREE.Vector3,
  deltaX: number,
  deltaZ: number,
  radius: number,
  colliders: VillageColliders,
  resolveLargeAnimals?: (pos: THREE.Vector3, radius: number) => boolean,
  out?: WorldCollisionResult,
): WorldCollisionResult {
  const result: WorldCollisionResult = out ?? {
    supportY: 0,
    hitStatic: false,
    hitAnimal: false,
    pushX: 0,
    pushZ: 0,
    pushMag: 0,
  };

  const moveDist = Math.hypot(deltaX, deltaZ);
  const maxStep = Math.max(0.14, radius * 0.48);
  const substeps =
    moveDist > maxStep ? Math.min(4, Math.ceil(moveDist / maxStep)) : 1;

  const stepX = deltaX / substeps;
  const stepZ = deltaZ / substeps;

  let accumPushX = 0;
  let accumPushZ = 0;
  let hitStatic = false;
  let hitAnimal = false;
  let lastSupportY = 0;

  for (let s = 0; s < substeps; s++) {
    pos.x += stepX;
    pos.z += stepZ;
    resolveWorldCollisionsDetailed(
      pos,
      radius,
      colliders,
      resolveLargeAnimals,
      _substepRes,
    );
    lastSupportY = _substepRes.supportY;
    if (_substepRes.hitStatic) hitStatic = true;
    if (_substepRes.hitAnimal) hitAnimal = true;
    accumPushX += _substepRes.pushX;
    accumPushZ += _substepRes.pushZ;
  }

  result.supportY = lastSupportY;
  result.hitStatic = hitStatic;
  result.hitAnimal = hitAnimal;
  result.pushX = accumPushX;
  result.pushZ = accumPushZ;
  result.pushMag = Math.hypot(accumPushX, accumPushZ);
  return result;
}

/**
 * Resolves solid body-to-body collisions between active human characters on the same floor
 * so players cannot pass through one another unnaturally, while players on different floors
 * (e.g., terrace vs ground) never interfere.
 *
 * Returns bump impact events so characters can play subtle shoulder-recoil body physics.
 */
export function resolveActorPairCollisions(
  bodies: ActorCollisionBody[],
  colliders?: VillageColliders,
  worldRadius?: number,
  resolveLargeAnimals?: (pos: THREE.Vector3, radius: number) => boolean,
  outEvents?: ActorBumpEvent[],
): ActorBumpEvent[] {
  const events: ActorBumpEvent[] = outEvents ?? [];
  events.length = 0;
  const count = bodies.length;
  if (count < 2) return events;

  const pushedFlags = new Uint8Array(count);

  // Three gentle relaxation iterations handle dense 10-player clusters near walls/animals cleanly
  for (let iter = 0; iter < 3; iter++) {
    let anyOverlap = false;
    pushedFlags.fill(0);
    for (let i = 0; i < count; i++) {
      const a = bodies[i];
      const invMassA = a.invMass ?? 1;
      for (let j = i + 1; j < count; j++) {
        const b = bodies[j];
        const invMassB = b.invMass ?? 1;
        const invSum = invMassA + invMassB;
        if (invSum <= 0) continue;

        // Vertical separation check: terrace/balcony players never collide with ground players
        if (Math.abs(a.pos.y - b.pos.y) >= ACTOR_VERTICAL_OVERLAP_HEIGHT) {
          continue;
        }

        const minDist = a.radius + b.radius;
        const dx = a.pos.x - b.pos.x;
        const dz = a.pos.z - b.pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minDist * minDist) continue;

        anyOverlap = true;
        let d: number;
        let nx: number;
        let nz: number;
        if (dSq > 1e-6) {
          d = Math.sqrt(dSq);
          nx = dx / d;
          nz = dz / d;
        } else {
          // Deterministic separation angle when two characters share identical coordinates
          const angle = ((i * 7 + j * 13) % 16) * ((Math.PI * 2) / 16);
          d = 0;
          nx = Math.cos(angle);
          nz = Math.sin(angle);
        }

        const overlap = minDist - d;
        const pushA = overlap * (invMassA / invSum);
        const pushB = overlap * (invMassB / invSum);

        if (pushA > 0) {
          a.pos.x += nx * pushA;
          a.pos.z += nz * pushA;
          pushedFlags[i] = 1;
        }
        if (pushB > 0) {
          b.pos.x -= nx * pushB;
          b.pos.z -= nz * pushB;
          pushedFlags[j] = 1;
        }

        if (iter === 0) {
          events.push({ aIndex: i, bIndex: j, nx, nz, overlap });
        }
      }
    }

    // Re-clamp any pushed actor against static world walls & animals so bumps never force anyone into a wall
    if (colliders && anyOverlap) {
      const fallbackR = worldRadius ?? 0.42;
      for (let i = 0; i < count; i++) {
        if (pushedFlags[i]) {
          resolveWorldCollisionsDetailed(
            bodies[i].pos,
            fallbackR,
            colliders,
            resolveLargeAnimals,
            _substepRes,
          );
        }
      }
    }

    if (!anyOverlap) break;
  }

  return events;
}
