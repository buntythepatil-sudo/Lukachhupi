import * as THREE from 'three';
import { EscalatorZone, InteractiveDoor, SeatSpot } from './types';

export interface EscalatorStepResult {
  onEscalator: boolean;
  escalator: EscalatorZone | null;
  deltaX: number;
  deltaZ: number;
  targetY: number;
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
