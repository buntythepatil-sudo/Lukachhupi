import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildDetailedCharacterFace,
  CHARACTER_FACE_PROFILES,
  deriveAutoExpression,
  resolveExpressionTargets,
} from '../characterFaces';
import {
  createCustomizationFromPreset,
  VILLAGE_CHARACTER_PRESETS,
} from '../characterPresets';
import {
  createCharacterFromCustomization,
  disposeCharacterRig,
} from '../characters';
import { FacialExpression } from '../types';

function installMinimalCanvasMock() {
  if (typeof globalThis.document !== 'undefined') return;
  const noop = () => {};
  const gradStub = { addColorStop: noop };
  const ctx2dStub = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    fillText: noop,
    strokeText: noop,
    measureText: () => ({ width: 20 }),
    setLineDash: noop,
    drawImage: noop,
    createLinearGradient: () => gradStub,
    createRadialGradient: () => gradStub,
    createImageData: (w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
      width: w,
      height: h,
    }),
    getImageData: (x: number, y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
      width: w,
      height: h,
      x,
      y,
    }),
    putImageData: noop,
  };
  (globalThis as unknown as { document: unknown }).document = {
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 256,
          height: 256,
          getContext: () => ctx2dStub,
          toDataURL: () => '',
        };
      }
      return {};
    },
  };
}

describe('Lifelike Character Facial Expressions & Android Optimization', () => {
  beforeAll(() => {
    installMinimalCanvasMock();
  });

  it('produces distinct, expressive facial muscle targets for all 10 expressions and walking/running states', () => {
    const allExpressions: FacialExpression[] = [
      'neutral',
      'happy',
      'laughing',
      'excited',
      'nervous',
      'fear',
      'surprise',
      'sad',
      'determined',
      'counting',
    ];

    for (const expr of allExpressions) {
      const t = resolveExpressionTargets(expr, 'idle', 0.4, 0, 0);
      expect(Number.isFinite(t.upperLidRot)).toBe(true);
      expect(Number.isFinite(t.browFurrow)).toBe(true);
      expect(Number.isFinite(t.cheekLift)).toBe(true);
      expect(Number.isFinite(t.nostrilFlare)).toBe(true);
    }

    const happy = resolveExpressionTargets('happy', 'idle', 0.5, 0, 0);
    const laughing = resolveExpressionTargets('laughing', 'emote_laugh', 0.12, 0, 0);
    const excited = resolveExpressionTargets('excited', 'idle', 0.2, 0, 0);
    const nervous = resolveExpressionTargets('nervous', 'hide_cover', 0.5, 0, 0);
    const fear = resolveExpressionTargets('fear', 'hide_cover', 0.5, 0, 0);
    const surprise = resolveExpressionTargets('surprise', 'idle', 0.5, 0, 0);
    const sad = resolveExpressionTargets('sad', 'idle', 0.5, 0, 0);
    const determined = resolveExpressionTargets('determined', 'walk', 0.5, 0, 3.0);

    // Duchenne smiles & laughter lift cheeks and pull mouth upward
    expect(happy.cheekLift).toBeGreaterThan(0.5);
    expect(laughing.cheekLift).toBeGreaterThan(happy.cheekLift);
    expect(laughing.mouthOpen).toBeGreaterThan(happy.mouthOpen);
    expect(excited.mouthSmile).toBeGreaterThan(0.8);

    // Nervous & fear when hiding knit eyebrows inward and raise inner brows
    expect(nervous.browFurrow).toBeGreaterThan(0.4);
    expect(nervous.browTilt).toBeLessThan(0);
    expect(fear.browFurrow).toBeGreaterThan(nervous.browFurrow);
    expect(fear.upperLidRot).toBeLessThan(nervous.upperLidRot);

    // Surprise opens eyes widest and lifts brows highest
    expect(surprise.upperLidRot).toBeLessThan(-0.7);
    expect(surprise.browYOffset).toBeGreaterThan(0.014);
    expect(surprise.mouthOpen).toBeGreaterThan(0.8);

    // Sad lowers smile and droops upper lids
    expect(sad.mouthSmile).toBeLessThan(-0.7);
    expect(sad.upperLidRot).toBeGreaterThan(-0.25);

    // Focused seeking knits brows sharply downward
    expect(determined.browFurrow).toBeGreaterThan(0.5);
    expect(determined.browYOffset).toBeLessThan(0);

    // Walking vs running locomotion modulation on neutral expression
    const walk = resolveExpressionTargets('neutral', 'walk', 0.25, 0, 2.2);
    const run = resolveExpressionTargets('neutral', 'run', 0.25, 0, 5.3);
    expect(run.mouthOpen).toBeGreaterThan(walk.mouthOpen);
    expect(run.nostrilFlare).toBeGreaterThan(walk.nostrilFlare);

    // Hiding auto-derives nervous for regular characters
    expect(deriveAutoExpression('hide_cover', 'happy', 0.5)).toBe('nervous');
    expect(deriveAutoExpression('crouch', 'happy', 0.5)).toBe('nervous');
    expect(deriveAutoExpression('counting_eyes_closed', 'happy', 0.5)).toBe('counting');
  });

  it('builds and animates all 10 unique character presets cleanly with shared geometries and safe disposal', () => {
    expect(VILLAGE_CHARACTER_PRESETS.length).toBeGreaterThanOrEqual(10);

    const dummyShadowTex = new THREE.Texture();
    for (const preset of VILLAGE_CHARACTER_PRESETS) {
      expect(CHARACTER_FACE_PROFILES[preset.id]).toBeDefined();
      const rig = createCharacterFromCustomization(
        createCustomizationFromPreset(preset),
        false,
        dummyShadowTex,
      );

      // Verify shared face geometries are marked so Android GPU buffers are reused safely
      let sharedGeoCount = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry.userData?.shared) {
          sharedGeoCount += 1;
        }
      });
      expect(sharedGeoCount).toBeGreaterThanOrEqual(6);

      // Run multiple expressions including blinking, gaze, speaking, hiding, running, and slap surprise
      const testStates: Array<{
        state: 'idle' | 'walk' | 'run' | 'hide_cover' | 'emote_laugh';
        expr: FacialExpression;
        speed: number;
      }> = [
        { state: 'idle', expr: 'neutral', speed: 0 },
        { state: 'walk', expr: 'neutral', speed: 2.1 },
        { state: 'run', expr: 'determined', speed: 5.4 },
        { state: 'hide_cover', expr: 'nervous', speed: 0 },
        { state: 'hide_cover', expr: 'fear', speed: 0 },
        { state: 'idle', expr: 'surprise', speed: 0 },
        { state: 'emote_laugh', expr: 'laughing', speed: 0 },
        { state: 'idle', expr: 'excited', speed: 0 },
        { state: 'idle', expr: 'sad', speed: 0 },
      ];

      for (const s of testStates) {
        for (let step = 0; step < 8; step++) {
          rig.updateAnimation({
            dt: 0.05,
            moveSpeed: s.speed,
            state: s.state,
            expression: s.expr,
            eyeLookX: 0.16,
            eyeLookY: -0.05,
            isConversing: s.expr === 'laughing',
            isSpeaking: s.expr === 'laughing',
          });
        }
      }

      // Ensure no NaN positions or rotations occurred anywhere on the head/face rig
      rig.head.traverse((obj) => {
        expect(Number.isFinite(obj.position.x)).toBe(true);
        expect(Number.isFinite(obj.position.y)).toBe(true);
        expect(Number.isFinite(obj.position.z)).toBe(true);
        expect(Number.isFinite(obj.rotation.x)).toBe(true);
        expect(Number.isFinite(obj.rotation.y)).toBe(true);
        expect(Number.isFinite(obj.rotation.z)).toBe(true);
      });

      disposeCharacterRig(rig);
    }

    // Rebuilding after dispose must still have intact shared geometries (never double-disposed)
    const head = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98b63 });
    const faceRig = buildDetailedCharacterFace(
      head,
      VILLAGE_CHARACTER_PRESETS[0],
      skinMat,
      VILLAGE_CHARACTER_PRESETS[0].hairColor,
    );
    expect(() =>
      faceRig.updateExpression({
        dt: 0.05,
        state: 'run',
        moveSpeed: 5.2,
        expression: 'excited',
        idlePhase: 1.2,
      }),
    ).not.toThrow();
  });

  it('raises the right hand high above the head in world space while ringing temple bells', () => {
    const preset = VILLAGE_CHARACTER_PRESETS[0];
    const rig = createCharacterFromCustomization(
      createCustomizationFromPreset(preset),
      false,
      new THREE.Texture(),
    );

    // Measure idle hand world Y before ringing
    rig.updateAnimation({ dt: 0.03, moveSpeed: 0, state: 'idle' });
    rig.root.updateMatrixWorld(true);
    const handLocalTip = new THREE.Vector3(0, -0.32, 0);
    const idleHandWorld = handLocalTip.clone();
    rig.rightForearm.localToWorld(idleHandWorld);

    // Advance into peak overhead bell-ring reach (interactionProgress ~ 0.40)
    for (let i = 0; i < 12; i++) {
      rig.updateAnimation({
        dt: 0.03,
        moveSpeed: 0,
        state: 'ring_bell',
        interactionProgress: 0.16 + (i / 12) * 0.32,
      });
    }
    rig.root.updateMatrixWorld(true);

    const raisedHandWorld = handLocalTip.clone();
    rig.rightForearm.localToWorld(raisedHandWorld);
    const headBaseWorld = new THREE.Vector3();
    rig.head.getWorldPosition(headBaseWorld);
    const headTopY = headBaseWorld.y + 0.34 * preset.heightScale;

    // Right shoulder must be raised nearly straight up, hand clearly higher than head top,
    // and clearly outward from center so it isn't hidden behind the head from behind-player view
    expect(rig.rightArm.rotation.x).toBeLessThan(-2.7);
    expect(rig.head.rotation.x).toBeLessThan(-0.2);
    expect(raisedHandWorld.y).toBeGreaterThan(idleHandWorld.y + 0.9);
    expect(raisedHandWorld.y).toBeGreaterThan(headTopY + 0.08);
    expect(Math.abs(raisedHandWorld.x)).toBeGreaterThan(0.24);

    // Finishing the animation (progress = 1) should smoothly lower the arm and shoulder back down
    for (let i = 0; i < 14; i++) {
      rig.updateAnimation({
        dt: 0.04,
        moveSpeed: 0,
        state: 'ring_bell',
        interactionProgress: 1.0,
      });
    }
    expect(rig.rightArm.rotation.x).toBeGreaterThan(-0.35);

    disposeCharacterRig(rig);
  });
});
