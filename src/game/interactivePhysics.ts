import * as THREE from 'three';
import {
  EscalatorZone,
  InteractiveDoor,
  MovingTrainCar,
  MovingTrainHazard,
  RotatingPlatformZone,
  SeatSpot,
} from './types';

export interface EscalatorStepResult {
  onEscalator: boolean;
  escalator: EscalatorZone | null;
  deltaX: number;
  deltaZ: number;
  targetY: number;
}

export interface RotatingPlatformStepResult {
  onPlatform: boolean;
  platform: RotatingPlatformZone | null;
  deltaX: number;
  deltaZ: number;
  deltaYaw: number;
  targetY: number;
}

export interface TrainCollisionResult {
  hit: boolean;
  hitCar: MovingTrainCar | null;
  hazard: MovingTrainHazard | null;
  pushX: number;
  pushZ: number;
}

/**
 * Computes automatic upward/downward escalator transport for an actor standing
 * inside any EscalatorZone. Moves the actor smoothly along the escalator track
 * and computes exact inclined surface Y without snagging.
 */
export function computeEscalatorTransport(
  pos: { x: number; y: number; z: number },
  escalators: EscalatorZone[],
  dt: number,
): EscalatorStepResult {
  for (let i = 0; i < escalators.length; i++) {
    const esc = escalators[i];
    if (
      pos.x < esc.minX ||
      pos.x > esc.maxX ||
      pos.z < esc.minZ ||
      pos.z > esc.maxZ
    ) {
      continue;
    }

    const vx = esc.endX - esc.startX;
    const vz = esc.endZ - esc.startZ;
    const runLen = Math.hypot(vx, vz);
    if (runLen < 0.05) continue;

    // Project actor onto escalator track [0..1]
    const rawT =
      ((pos.x - esc.startX) * vx + (pos.z - esc.startZ) * vz) /
      (runLen * runLen);
    if (rawT < -0.06 || rawT > 1.04) continue;

    const clampedT = Math.max(0, Math.min(1, rawT));
    const expectedY = esc.startY + (esc.endY - esc.startY) * clampedT;

    // Only engage if actor is vertically close to the escalator step surface
    // (prevents someone walking under a mezzanine or jumping far above from snapping onto it)
    if (Math.abs(pos.y - expectedY) > 1.35) continue;

    const dirX = vx / runLen;
    const dirZ = vz / runLen;
    const stepDist = esc.speed * dt;
    const nextT = Math.min(1.03, clampedT + stepDist / runLen);
    const targetY =
      esc.startY + (esc.endY - esc.startY) * Math.max(0, Math.min(1, nextT));

    return {
      onEscalator: true,
      escalator: esc,
      deltaX: dirX * stepDist,
      deltaZ: dirZ * stepDist,
      targetY,
    };
  }

  return {
    onEscalator: false,
    escalator: null,
    deltaX: 0,
    deltaZ: 0,
    targetY: pos.y,
  };
}

/**
 * Samples the exact inclined surface elevation along an escalator at the actor's
 * current XZ position (used after combining player walk + escalator conveyor motion
 * so walking/climbing faster up or down an escalator tracks smoothly with zero lag).
 */
export function sampleEscalatorSurfaceY(
  pos: { x: number; y: number; z: number },
  escalators: EscalatorZone[],
): number | null {
  for (let i = 0; i < escalators.length; i++) {
    const esc = escalators[i];
    if (
      pos.x < esc.minX ||
      pos.x > esc.maxX ||
      pos.z < esc.minZ ||
      pos.z > esc.maxZ
    ) {
      continue;
    }

    const vx = esc.endX - esc.startX;
    const vz = esc.endZ - esc.startZ;
    const runLen = Math.hypot(vx, vz);
    if (runLen < 0.05) continue;

    const rawT =
      ((pos.x - esc.startX) * vx + (pos.z - esc.startZ) * vz) /
      (runLen * runLen);
    if (rawT < -0.06 || rawT > 1.04) continue;

    const clampedT = Math.max(0, Math.min(1, rawT));
    const surfaceY = esc.startY + (esc.endY - esc.startY) * clampedT;
    if (Math.abs(pos.y - surfaceY) > 1.35) continue;

    return surfaceY;
  }
  return null;
}

/**
 * Computes tangential carry & yaw rotation for an actor standing on a rotating
 * ride platform (such as the Grand Village Mela Merry-Go-Round carousel).
 * Matches Three.js right-handed rotation around +Y (`rotation.y += angularSpeed * dt`).
 */
export function computeRotatingPlatformTransport(
  pos: { x: number; y: number; z: number },
  platforms: RotatingPlatformZone[],
  dt: number,
): RotatingPlatformStepResult {
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const rx = p.radius;
    const rz = p.radiusZ ?? p.radius;
    if (rx <= 0.05 || rz <= 0.05) continue;

    const dx = pos.x - p.centerX;
    const dz = pos.z - p.centerZ;
    const ux = dx / rx;
    const uz = dz / rz;
    const normDistSq = ux * ux + uz * uz;
    if (normDistSq > 1.0) continue;
    if (p.innerRadius) {
      const innerNorm = p.innerRadius / Math.min(rx, rz);
      if (normDistSq < innerNorm * innerNorm * 0.5) continue;
    }
    if (Math.abs(pos.y - p.surfaceY) > 0.24) continue;

    const dTheta = p.angularSpeed * dt;
    const cosT = Math.cos(dTheta);
    const sinT = Math.sin(dTheta);
    // Three.js +Y rotation transforms normalized (ux, uz) -> (ux*cos + uz*sin, -ux*sin + uz*cos)
    const nextUx = ux * cosT + uz * sinT;
    const nextUz = -ux * sinT + uz * cosT;
    const nextDx = nextUx * rx;
    const nextDz = nextUz * rz;

    return {
      onPlatform: true,
      platform: p,
      deltaX: nextDx - dx,
      deltaZ: nextDz - dz,
      deltaYaw: p.rotateYaw === false ? 0 : dTheta,
      targetY: p.surfaceY,
    };
  }

  return {
    onPlatform: false,
    platform: null,
    deltaX: 0,
    deltaZ: 0,
    deltaYaw: 0,
    targetY: pos.y,
  };
}

/**
 * Resolves solid oriented bounding box (OBB) collisions against moving train cars
 * so characters never clip through a hollow locomotive or coach. Pushes `pos` cleanly
 * outside the struck car and returns hit metadata for out/elimination handling.
 */
export function resolveMovingTrainCollisions(
  pos: { x: number; y: number; z: number },
  radius: number,
  hazards: MovingTrainHazard[],
): TrainCollisionResult {
  let hit = false;
  let hitCar: MovingTrainCar | null = null;
  let hitHazard: MovingTrainHazard | null = null;
  let totalPushX = 0;
  let totalPushZ = 0;
  const actorHeight = 1.55;

  for (let h = 0; h < hazards.length; h++) {
    const hazard = hazards[h];
    const cars = hazard.cars;
    for (let c = 0; c < cars.length; c++) {
      const car = cars[c];
      // Vertical overlap check (actors standing cleanly above roof do not collide)
      if (pos.y >= car.y + car.height || pos.y + actorHeight <= car.y) {
        continue;
      }

      // Broad-phase circle rejection
      const maxReach = Math.hypot(car.halfWidth, car.halfLength) + radius + 0.25;
      const relX = pos.x - car.x;
      const relZ = pos.z - car.z;
      if (relX * relX + relZ * relZ > maxReach * maxReach) {
        continue;
      }

      // Transform into car's local space (inverse of Three.js rotation.y = car.rotY)
      // Forward axis in world is (sin(rotY), cos(rotY)), right axis is (cos(rotY), -sin(rotY))
      const sinY = Math.sin(car.rotY);
      const cosY = Math.cos(car.rotY);
      const localX = relX * cosY - relZ * sinY;
      const localZ = relX * sinY + relZ * cosY;

      const clampedX = Math.max(-car.halfWidth, Math.min(car.halfWidth, localX));
      const clampedZ = Math.max(-car.halfLength, Math.min(car.halfLength, localZ));

      const diffX = localX - clampedX;
      const diffZ = localZ - clampedZ;
      const distSq = diffX * diffX + diffZ * diffZ;

      if (distSq >= radius * radius) {
        continue;
      }

      let pushLocalX = 0;
      let pushLocalZ = 0;
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const pen = radius - dist + 0.06;
        pushLocalX = (diffX / dist) * pen;
        pushLocalZ = (diffZ / dist) * pen;
      } else {
        // Actor center is strictly inside the car footprint: eject along nearest side
        const penX = car.halfWidth - Math.abs(localX) + radius + 0.08;
        const penZ = car.halfLength - Math.abs(localZ) + radius + 0.08;
        if (penX <= penZ) {
          pushLocalX = localX >= 0 ? penX : -penX;
        } else {
          pushLocalZ = localZ >= 0 ? penZ : -penZ;
        }
      }

      // Transform local push back into world space
      const worldPushX = pushLocalX * cosY + pushLocalZ * sinY;
      const worldPushZ = -pushLocalX * sinY + pushLocalZ * cosY;
      pos.x += worldPushX;
      pos.z += worldPushZ;
      totalPushX += worldPushX;
      totalPushZ += worldPushZ;

      if (!hit) {
        hit = true;
        hitCar = car;
        hitHazard = hazard;
      }
    }
  }

  return {
    hit,
    hitCar,
    hazard: hitHazard,
    pushX: totalPushX,
    pushZ: totalPushZ,
  };
}

/**
 * Smoothly updates hinged interactive classroom/building doors based on nearby actors.
 */
export function updateInteractiveDoors(
  doors: InteractiveDoor[],
  actorPositions: Array<{ x: number; y: number; z: number }>,
  dt: number,
): void {
  if (doors.length === 0) return;
  const smooth = 1 - Math.exp(-8.5 * dt);

  for (let i = 0; i < doors.length; i++) {
    const door = doors[i];
    let shouldOpen = false;
    const rSq = door.triggerRadius * door.triggerRadius;

    for (let j = 0; j < actorPositions.length; j++) {
      const a = actorPositions[j];
      if (Math.abs(a.y - door.floorY) > 1.6) continue;
      const dx = a.x - door.hingeX;
      const dz = a.z - door.hingeZ;
      if (dx * dx + dz * dz <= rSq) {
        shouldOpen = true;
        break;
      }
    }

    const targetAngle = shouldOpen ? door.openRotY : door.closedRotY;
    door.currentAngle += (targetAngle - door.currentAngle) * smooth;
    door.pivot.rotation.y = door.currentAngle;
  }
}

/**
 * Updates a playable swing's pendulum angle and returns the exact world position
 * for a seated player so they swing smoothly forward and backward.
 */
export function stepSwingSeatMotion(
  seat: SeatSpot,
  dt: number,
  isOccupied: boolean,
): { x: number; y: number; z: number; swingAngle: number } {
  const floorY = seat.floorY ?? 0;
  const radius = seat.swingRadius ?? 1.92;
  if (isOccupied) {
    seat.swingPhase = (seat.swingPhase ?? 0) + dt * 2.45;
  } else {
    seat.swingPhase = (seat.swingPhase ?? 0) + dt * 1.4;
  }

  const maxAmp = isOccupied ? 0.44 : 0.04;
  const targetAngle = Math.sin(seat.swingPhase) * maxAmp;

  if (seat.swingPivot) {
    const current = seat.swingPivot.rotation.x;
    const nextAngle = THREE.MathUtils.damp(current, -targetAngle, isOccupied ? 10 : 5, dt);
    seat.swingPivot.rotation.x = nextAngle;
    const activeAngle = -nextAngle;
    const localForward = Math.sin(activeAngle) * radius;
    const liftY = (1 - Math.cos(activeAngle)) * radius;
    return {
      x: seat.x + Math.sin(seat.rotY) * localForward,
      y: floorY + liftY,
      z: seat.z + Math.cos(seat.rotY) * localForward,
      swingAngle: activeAngle,
    };
  }

  return { x: seat.x, y: floorY, z: seat.z, swingAngle: 0 };
}

/**
 * Updates a swivel/spinning office chair's yaw rotation smoothly with playful
 * momentum while occupied and gentle coast-to-stop friction when vacated.
 */
export function stepSpinningChairMotion(
  seat: SeatSpot,
  dt: number,
  isOccupied: boolean,
  steerInput = 0,
): { x: number; y: number; z: number; worldRotY: number; spinVelocity: number } {
  const floorY = seat.floorY ?? 0;
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  let angle = seat.spinAngle ?? 0;
  let vel = seat.spinVelocity ?? 0;

  if (isOccupied) {
    // Playful gentle continuous spin (plus responsive boost if player nudges left/right)
    const targetVel =
      Math.abs(steerInput) > 0.08
        ? Math.sign(steerInput) * 4.2
        : 2.35;
    vel = THREE.MathUtils.damp(vel, targetVel, 4.5, safeDt);
  } else {
    vel = THREE.MathUtils.damp(vel, 0, 3.8, safeDt);
    if (Math.abs(vel) < 0.015) vel = 0;
  }

  angle += vel * safeDt;
  // Normalize angle to [-PI, PI] for floating-point stability over long matches
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;

  seat.spinAngle = angle;
  seat.spinVelocity = vel;
  if (seat.spinPivot) {
    seat.spinPivot.rotation.y = angle;
  }

  return {
    x: seat.x,
    y: floorY,
    z: seat.z,
    worldRotY: seat.rotY + angle,
    spinVelocity: vel,
  };
}

/**
 * Selects a collision-free exit spot when dismounting from any swing, bench,
 * sofa, charpai, or spinning office chair so players never clip into walls
 * or get stuck inside furniture colliders.
 */
export function findSafeSeatDismountPosition(
  seat: SeatSpot,
  preferredPos: { x: number; z: number } | null | undefined,
  actorRadius: number,
  resolveCollisions: (pos: THREE.Vector3, radius: number) => number,
): { x: number; y: number; z: number } {
  const floorY = seat.floorY ?? 0;
  const facingYaw = seat.rotY + (seat.kind === 'spin_chair' ? seat.spinAngle ?? 0 : 0);
  const sinF = Math.sin(facingYaw);
  const cosF = Math.cos(facingYaw);
  const sinR = Math.cos(facingYaw);
  const cosR = -Math.sin(facingYaw);

  const standOffset = seat.kind === 'swing' ? 1.15 : seat.kind === 'sofa' ? 1.05 : 0.92;
  const candidates: Array<{ x: number; z: number }> = [];

  if (preferredPos && Number.isFinite(preferredPos.x) && Number.isFinite(preferredPos.z)) {
    const dSeat = Math.hypot(preferredPos.x - seat.x, preferredPos.z - seat.z);
    if (dSeat >= 0.55 && dSeat <= 2.6) {
      candidates.push({ x: preferredPos.x, z: preferredPos.z });
    }
  }
  // Front, front-right, front-left, right, left, back
  candidates.push(
    { x: seat.x + sinF * standOffset, z: seat.z + cosF * standOffset },
    { x: seat.x + (sinF * 0.78 + sinR * 0.62) * standOffset, z: seat.z + (cosF * 0.78 + cosR * 0.62) * standOffset },
    { x: seat.x + (sinF * 0.78 - sinR * 0.62) * standOffset, z: seat.z + (cosF * 0.78 - cosR * 0.62) * standOffset },
    { x: seat.x + sinR * (standOffset + 0.12), z: seat.z + cosR * (standOffset + 0.12) },
    { x: seat.x - sinR * (standOffset + 0.12), z: seat.z - cosR * (standOffset + 0.12) },
    { x: seat.x - sinF * (standOffset + 0.15), z: seat.z - cosF * (standOffset + 0.15) },
  );

  const probe = new THREE.Vector3();
  let bestX = candidates[0].x;
  let bestZ = candidates[0].z;
  let bestPenalty = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    probe.set(c.x, floorY, c.z);
    resolveCollisions(probe, actorRadius);
    const pushDist = Math.hypot(probe.x - c.x, probe.z - c.z);
    const distFromSeat = Math.hypot(probe.x - seat.x, probe.z - seat.z);
    // Prefer spots that weren't pushed far by walls and stand cleanly outside the seat center
    const penalty = pushDist * 2.2 + (distFromSeat < 0.52 ? 1.5 : 0);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestX = probe.x;
      bestZ = probe.z;
    }
    if (pushDist < 0.08 && distFromSeat >= 0.58) {
      return { x: probe.x, y: floorY, z: probe.z };
    }
  }

  return { x: bestX, y: floorY, z: bestZ };
}

