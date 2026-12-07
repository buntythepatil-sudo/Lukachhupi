import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  computeFootstepDistanceGain,
  computeStepIntervalSeconds,
  detectFootstepEnvironment,
  FootstepEnvironment,
  NearbyAudioActor,
  REMOTE_FOOTSTEP_MAX_DISTANCE,
} from '../footstepSurface';
import { VillageAudioEngine } from '../audioEngine';
import { LEVEL_MUSIC_THEMES, getLevelMusicTheme } from '../levelMusicThemes';
import { buildLevelMap } from '../levelBuilder';
import { createVillageTextures, type VillageTextureSet } from '../textures';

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

class MockAudioParam {
  public value = 0;
  public calls: Array<{ fn: string; args: number[] }> = [];

  public setValueAtTime(v: number, t: number): void {
    this.value = v;
    this.calls.push({ fn: 'setValueAtTime', args: [v, t] });
  }
  public linearRampToValueAtTime(v: number, t: number): void {
    this.value = v;
    this.calls.push({ fn: 'linearRampToValueAtTime', args: [v, t] });
  }
  public exponentialRampToValueAtTime(v: number, t: number): void {
    this.value = v;
    this.calls.push({ fn: 'exponentialRampToValueAtTime', args: [v, t] });
  }
  public setTargetAtTime(v: number, t: number, tc: number): void {
    this.value = v;
    this.calls.push({ fn: 'setTargetAtTime', args: [v, t, tc] });
  }
  public cancelScheduledValues(t: number): void {
    this.calls.push({ fn: 'cancelScheduledValues', args: [t] });
  }
}

class MockAudioNode {
  public connections: unknown[] = [];
  public connect(dest: unknown): unknown {
    this.connections.push(dest);
    return dest;
  }
  public disconnect(): void {}
}

class MockGainNode extends MockAudioNode {
  public gain = new MockAudioParam();
}

class MockBiquadFilterNode extends MockAudioNode {
  public type = 'lowpass';
  public frequency = new MockAudioParam();
  public Q = new MockAudioParam();
  public gain = new MockAudioParam();
}

class MockDelayNode extends MockAudioNode {
  public delayTime = new MockAudioParam();
}

class MockCompressorNode extends MockAudioNode {
  public threshold = new MockAudioParam();
  public knee = new MockAudioParam();
  public ratio = new MockAudioParam();
  public attack = new MockAudioParam();
  public release = new MockAudioParam();
}

class MockBufferSourceNode extends MockAudioNode {
  public buffer: unknown = null;
  public loop = false;
  public playbackRate = new MockAudioParam();
  public startedAt: number | null = null;
  public start(when = 0): void {
    this.startedAt = when;
  }
  public stop(): void {}
}

class MockOscillatorNode extends MockAudioNode {
  public type = 'sine';
  public frequency = new MockAudioParam();
  public detune = new MockAudioParam();
  public startedAt: number | null = null;
  public start(when = 0): void {
    this.startedAt = when;
  }
  public stop(): void {}
}

class MockAudioContext {
  public state: 'running' | 'suspended' | 'closed' = 'running';
  public sampleRate = 44100;
  public currentTime = 1.0;
  public destination = new MockAudioNode();

  public bufferSourcesCreated = 0;
  public oscillatorsCreated = 0;
  public gainsCreated: MockGainNode[] = [];
  public delaysCreated: MockDelayNode[] = [];

  public resetCounters(): void {
    this.bufferSourcesCreated = 0;
    this.oscillatorsCreated = 0;
    this.gainsCreated = [];
  }

  public createGain(): MockGainNode {
    const g = new MockGainNode();
    this.gainsCreated.push(g);
    return g;
  }

  public createBiquadFilter(): MockBiquadFilterNode {
    return new MockBiquadFilterNode();
  }

  public createDelay(): MockDelayNode {
    const d = new MockDelayNode();
    this.delaysCreated.push(d);
    return d;
  }

  public createDynamicsCompressor(): MockCompressorNode {
    return new MockCompressorNode();
  }

  public createBuffer(_channels: number, length: number): { getChannelData: () => Float32Array } {
    const arr = new Float32Array(Math.min(length, 1024));
    return {
      getChannelData: () => arr,
    };
  }

  public createBufferSource(): MockBufferSourceNode {
    this.bufferSourcesCreated += 1;
    return new MockBufferSourceNode();
  }

  public createOscillator(): MockOscillatorNode {
    this.oscillatorsCreated += 1;
    return new MockOscillatorNode();
  }

  public resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }

  public close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

function createMockedAudioEngine() {
  let activeMockCtx: MockAudioContext | null = null;
  class InstrumentedAudioContext extends MockAudioContext {
    constructor() {
      super();
      activeMockCtx = this;
    }
  }
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    AudioContext: InstrumentedAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const engine = new VillageAudioEngine();
  engine.updateSettings({
    musicVolume: 0, // Isolate SFX & footstep nodes during audio tests
    sfxVolume: 0.8,
    muted: false,
  });
  engine.unlock();
  expect(activeMockCtx).not.toBeNull();
  // Reset post-init drone/cricket counters so assertions measure only active SFX
  activeMockCtx!.resetCounters();
  return { engine, ctx: activeMockCtx! };
}

describe('Footstep Surface Detection across 15 Maps', () => {
  let textures: VillageTextureSet;

  beforeAll(() => {
    installMinimalCanvasMock();
    const fakeRenderer = {
      capabilities: { getMaxAnisotropy: () => 4 },
    } as unknown as THREE.WebGLRenderer;
    textures = createVillageTextures(fakeRenderer);
  });

  it('detects all 8 distinct environment surfaces across real built maps', () => {
    const level1 = buildLevelMap(1, textures);
    const level2 = buildLevelMap(2, textures);
    const level3 = buildLevelMap(3, textures);
    const level6 = buildLevelMap(6, textures);
    const level7 = buildLevelMap(7, textures);
    const level11 = buildLevelMap(11, textures);

    // 1. Dirt & village roads (Level 1 main earthen lane away from central stone well)
    const dirtRoad = detectFootstepEnvironment(
      1,
      0,
      0,
      12,
      level1.minimapLayout,
      level1.houseInteriors,
    );
    expect(dirtRoad.surface).toBe('dirt');
    expect(dirtRoad.indoors).toBe(false);

    // 2. Grass & farms (Level 3 open orchard grass away from channels/roads)
    const grassFarm = detectFootstepEnvironment(
      3,
      -28,
      0,
      20,
      level3.minimapLayout,
      level3.houseInteriors,
    );
    expect(grassFarm.surface).toBe('grass');

    // 3. Stone paths (Level 11 Monsoon Tea Estate stone bridge or Level 4/5/8 stone roads)
    const level4 = buildLevelMap(4, textures);
    const road4 = level4.minimapLayout.roads[0];
    expect(road4).toBeDefined();
    const stonePath = detectFootstepEnvironment(
      4,
      road4.x,
      0,
      road4.z,
      level4.minimapLayout,
      level4.houseInteriors,
    );
    expect(stonePath.surface).toBe('stone');

    // 4. Wooden floors (Level 7 wooden river bridge + Level 6 Haveli upper wooden balcony)
    const bridge7 = level7.minimapLayout.buildings.find((b) => b.kind === 'bridge');
    expect(bridge7).toBeDefined();
    const woodBridge = detectFootstepEnvironment(
      7,
      bridge7!.x,
      0.5,
      bridge7!.z,
      level7.minimapLayout,
      level7.houseInteriors,
    );
    expect(woodBridge.surface).toBe('wood');

    const haveliBalcony = detectFootstepEnvironment(
      6,
      0,
      3.4,
      -8,
      level6.minimapLayout,
      level6.houseInteriors,
    );
    expect(haveliBalcony.surface).toBe('wood');
    expect(haveliBalcony.indoors).toBe(true);
    expect(haveliBalcony.echoLevel).toBeGreaterThan(0.25);

    // 5. Temple steps (Level 1 village temple plinth & entrance stairs)
    const templeStep = detectFootstepEnvironment(
      1,
      24.5,
      0.45,
      -21.5,
      level1.minimapLayout,
      level1.houseInteriors,
    );
    expect(templeStep.surface).toBe('temple_steps');

    // 6. Haveli interiors (Level 6 ground floor hall)
    const haveliHall = detectFootstepEnvironment(
      6,
      0,
      0,
      -8,
      level6.minimapLayout,
      level6.houseInteriors,
    );
    expect(haveliHall.surface).toBe('haveli_interior');
    expect(haveliHall.indoors).toBe(true);
    expect(haveliHall.echoLevel).toBeGreaterThanOrEqual(0.5);

    // 7. School corridors (Level 2 main corridor & upper veranda)
    const schoolCorridor = detectFootstepEnvironment(
      2,
      0,
      0,
      -11.5,
      level2.minimapLayout,
      level2.houseInteriors,
    );
    expect(schoolCorridor.surface).toBe('school_corridor');
    expect(schoolCorridor.indoors).toBe(true);
    expect(schoolCorridor.echoLevel).toBeGreaterThanOrEqual(0.4);

    // 8. Water areas (Level 1 pond margin + Level 3 irrigation channel)
    const pond = level1.minimapLayout.landmarks.find((lm) => lm.kind === 'pond');
    expect(pond).toBeDefined();
    const waterEdge = detectFootstepEnvironment(
      1,
      pond!.x + pond!.radius + 0.5,
      0,
      pond!.z,
      level1.minimapLayout,
      level1.houseInteriors,
    );
    expect(waterEdge.surface).toBe('water');

    // Stone bridge on Level 11 takes precedence over stream water underneath
    const bridge11 = level11.minimapLayout.buildings.find((b) => b.kind === 'bridge');
    if (bridge11) {
      const stoneBridge = detectFootstepEnvironment(
        11,
        bridge11.x,
        0.5,
        bridge11.z,
        level11.minimapLayout,
        level11.houseInteriors,
      );
      expect(stoneBridge.surface).toBe('stone');
    }
  });
});

describe('Movement Cadence & Spatial Attenuation Helpers', () => {
  it('makes running faster than walking and sneaking slower than walking', () => {
    const runStep = computeStepIntervalSeconds('run', 5.35);
    const walkStep = computeStepIntervalSeconds('walk', 2.4);
    const sneakStep = computeStepIntervalSeconds('sneak', 1.6);

    expect(runStep).toBeLessThan(walkStep);
    expect(walkStep).toBeLessThan(sneakStep);
  });

  it('attenuates nearby multiplayer footsteps smoothly and cuts off beyond max distance', () => {
    const veryClose = computeFootstepDistanceGain(1.0);
    const midRange = computeFootstepDistanceGain(8.0);
    const farEdge = computeFootstepDistanceGain(16.0);
    const outOfRange = computeFootstepDistanceGain(REMOTE_FOOTSTEP_MAX_DISTANCE + 0.1);

    expect(veryClose).toBeCloseTo(0.72, 3);
    expect(midRange).toBeGreaterThan(0);
    expect(midRange).toBeLessThan(veryClose);
    expect(farEdge).toBeGreaterThan(0);
    expect(farEdge).toBeLessThan(midRange);
    expect(outOfRange).toBe(0);
  });
});

describe('VillageAudioEngine Realistic Footsteps, Jumps & Multiplayer Spatial Audio', () => {
  it('triggers footsteps faster when running than walking and stops immediately when idle', () => {
    const { engine, ctx } = createMockedAudioEngine();
    const stepSpy = vi.spyOn(
      engine as unknown as {
        playSurfaceFootstep: (
          mode: 'walk' | 'run' | 'sneak',
          alt: boolean,
          env: FootstepEnvironment,
          volumeScale?: number,
          isRemote?: boolean,
        ) => void;
      },
      'playSurfaceFootstep',
    );
    const dirtEnv: FootstepEnvironment = {
      surface: 'dirt',
      indoors: false,
      echoLevel: 0,
    };

    // Simulate 1.2s of walking (20 steps x 0.06s)
    for (let i = 0; i < 20; i++) {
      ctx.currentTime += 0.06;
      engine.update(0.06, 'playing', 0, 0, 'walk', 2.2, 0, dirtEnv);
    }
    const walkSteps = stepSpy.mock.calls.length;
    expect(walkSteps).toBeGreaterThanOrEqual(2);
    expect(ctx.bufferSourcesCreated).toBeGreaterThan(0);

    // Stop moving immediately -> 0 additional footsteps over the next 1.0s
    stepSpy.mockClear();
    for (let i = 0; i < 20; i++) {
      ctx.currentTime += 0.05;
      engine.update(0.05, 'playing', 0, 0, 'idle', 0, 0, dirtEnv);
    }
    expect(stepSpy).not.toHaveBeenCalled();

    // Simulate 1.2s of running -> noticeably more steps than walking
    stepSpy.mockClear();
    for (let i = 0; i < 20; i++) {
      ctx.currentTime += 0.06;
      engine.update(0.06, 'playing', 0, 0, 'run', 5.35, 0, dirtEnv);
    }
    const runSteps = stepSpy.mock.calls.length;
    expect(runSteps).toBeGreaterThan(walkSteps);

    engine.dispose();
  });

  it('plays surface-aware jump and landing sounds and routes indoor echoes when indoors', () => {
    const { engine, ctx } = createMockedAudioEngine();
    const indoorDelay = ctx.delaysCreated[1]; // 0 = courtyard delay, 1 = indoor echo bus
    expect(indoorDelay).toBeDefined();

    const corridorEnv: FootstepEnvironment = {
      surface: 'school_corridor',
      indoors: true,
      echoLevel: 0.48,
    };

    ctx.resetCounters();
    engine.playJump(corridorEnv, 1.0, false);
    expect(ctx.bufferSourcesCreated).toBeGreaterThan(0);
    expect(ctx.oscillatorsCreated).toBeGreaterThan(0);

    ctx.currentTime += 0.35;
    ctx.resetCounters();
    engine.playLand(corridorEnv, 7.2, 1.0, false);
    expect(ctx.bufferSourcesCreated).toBeGreaterThan(0);
    // Verify at least one created gain node connected into the shared indoor echo bus
    const connectedToIndoorEcho = ctx.gainsCreated.some((g) =>
      g.connections.includes(indoorDelay),
    );
    expect(connectedToIndoorEcho).toBe(true);

    engine.dispose();
  });

  it('respects mute and zero SFX volume with zero AudioNode allocations for footsteps/jumps/lands', () => {
    const { engine, ctx } = createMockedAudioEngine();
    const haveliEnv: FootstepEnvironment = {
      surface: 'haveli_interior',
      indoors: true,
      echoLevel: 0.56,
    };

    engine.updateSettings({ muted: true });
    ctx.resetCounters();

    // Direct footsteps, jumps, and landings must allocate 0 nodes when muted
    const engineAny = engine as unknown as {
      playSurfaceFootstep: (
        mode: 'walk' | 'run' | 'sneak',
        alt: boolean,
        env: FootstepEnvironment,
        volumeScale?: number,
        isRemote?: boolean,
      ) => void;
    };
    engineAny.playSurfaceFootstep('run', false, haveliEnv, 1.0, false);
    engine.playJump(haveliEnv, 1.0, false);
    engine.playLand(haveliEnv, 7.5, 1.0, false);

    expect(ctx.bufferSourcesCreated).toBe(0);
    expect(ctx.oscillatorsCreated).toBe(0);

    // Unmute but set sfxVolume = 0 -> still 0 allocations
    engine.updateSettings({ muted: false, sfxVolume: 0 });
    engineAny.playSurfaceFootstep('run', true, haveliEnv, 1.0, false);
    engine.playJump(haveliEnv, 1.0, false);
    engine.playLand(haveliEnv, 7.5, 1.0, false);
    expect(ctx.bufferSourcesCreated).toBe(0);
    expect(ctx.oscillatorsCreated).toBe(0);

    engine.dispose();
  });

  it('plays distance-attenuated footsteps for nearby multiplayer players, skips distant ones, and caps overlap for 10 players', () => {
    const { engine, ctx } = createMockedAudioEngine();
    const stepSpy = vi.spyOn(
      engine as unknown as {
        playSurfaceFootstep: (
          mode: 'walk' | 'run' | 'sneak',
          alt: boolean,
          env: FootstepEnvironment,
          volumeScale?: number,
          isRemote?: boolean,
        ) => void;
      },
      'playSurfaceFootstep',
    );
    const jumpSpy = vi.spyOn(engine, 'playJump');
    const landSpy = vi.spyOn(engine, 'playLand');

    const stoneEnv: FootstepEnvironment = {
      surface: 'stone',
      indoors: false,
      echoLevel: 0.08,
    };
    const resolveSurface = () => stoneEnv;

    // 1. Only distant players (> 18.5m away) -> zero remote footsteps triggered
    const farActors: NearbyAudioActor[] = Array.from({ length: 9 }, (_, i) => ({
      id: `far-${i}`,
      x: 30 + i * 2,
      y: 0,
      z: 30,
      moveSpeed: 5.2,
      animState: 'run',
      grounded: true,
    }));

    for (let i = 0; i < 15; i++) {
      ctx.currentTime += 0.06;
      engine.update(
        0.06,
        'playing',
        0,
        0,
        'idle',
        0,
        0,
        stoneEnv,
        farActors,
        resolveSurface,
      );
    }
    expect(stepSpy).not.toHaveBeenCalled();

    // 2. 9 nearby running players simultaneously (10 total players in room)
    const nearbyActors: NearbyAudioActor[] = Array.from({ length: 9 }, (_, i) => ({
      id: `near-${i}`,
      x: 2.0 + i * 1.4,
      y: 0,
      z: 1.5,
      moveSpeed: 5.3,
      animState: 'run',
      grounded: true,
    }));

    ctx.resetCounters();
    // Single frame burst: anti-overlap guard must cap how many remote footsteps actually synthesize audio in the same instant
    ctx.currentTime += 0.1;
    engine.update(
      0.1,
      'playing',
      0,
      0,
      'idle',
      0,
      0,
      stoneEnv,
      nearbyActors,
      resolveSurface,
    );
    // Stone step uses 2 buffer sources; anti-overlap allows at most 1 remote step in the same 48ms instant
    const singleFrameSources = ctx.bufferSourcesCreated;
    expect(singleFrameSources).toBeGreaterThan(0);
    expect(singleFrameSources).toBeLessThanOrEqual(4);

    // Over 1.2s of movement, nearby players produce staggered distance-attenuated footsteps
    stepSpy.mockClear();
    for (let i = 0; i < 20; i++) {
      ctx.currentTime += 0.06;
      engine.update(
        0.06,
        'playing',
        0,
        0,
        'idle',
        0,
        0,
        stoneEnv,
        nearbyActors,
        resolveSurface,
      );
    }
    expect(stepSpy.mock.calls.length).toBeGreaterThan(2);
    // Every remote step must pass isRemote = true and attenuated volumeScale <= 0.72
    for (const call of stepSpy.mock.calls) {
      expect(call[4]).toBe(true);
      expect(call[3]).toBeGreaterThan(0);
      expect(call[3]).toBeLessThanOrEqual(0.72);
    }

    // 3. Remote player jump & land detection without extra network traffic
    jumpSpy.mockClear();
    landSpy.mockClear();
    const jumper: NearbyAudioActor[] = [
      {
        id: 'jumper-1',
        x: 3.0,
        y: 0,
        z: 0,
        moveSpeed: 0,
        animState: 'idle',
        grounded: true,
      },
    ];
    ctx.currentTime += 0.08;
    engine.update(0.08, 'playing', 0, 0, 'idle', 0, 0, stoneEnv, jumper, resolveSurface);
    expect(jumpSpy).not.toHaveBeenCalled();
    expect(landSpy).not.toHaveBeenCalled();

    // Remote jumps
    jumper[0].grounded = false;
    jumper[0].animState = 'jump';
    jumper[0].y = 1.2;
    ctx.currentTime += 0.08;
    engine.update(0.08, 'playing', 0, 0, 'idle', 0, 0, stoneEnv, jumper, resolveSurface);
    expect(jumpSpy).toHaveBeenCalledTimes(1);
    expect(jumpSpy.mock.calls[0][2]).toBe(true);

    // Remote lands
    jumper[0].grounded = true;
    jumper[0].animState = 'idle';
    jumper[0].y = 0;
    ctx.currentTime += 0.35;
    engine.update(0.35, 'playing', 0, 0, 'idle', 0, 0, stoneEnv, jumper, resolveSurface);
    expect(landSpy).toHaveBeenCalledTimes(1);
    expect(landSpy.mock.calls[0][3]).toBe(true);

    engine.dispose();
  });

  it('synthesizes realistic sounds for all 6 village animal species with distance, mute, and cooldown guards', () => {
    const { engine, ctx } = createMockedAudioEngine();
    engine.updateSettings({
      musicVolume: 0,
      sfxVolume: 0.8,
      muted: false,
    });

    const speciesList = ['cow', 'buffalo', 'goat', 'dog', 'cat', 'chicken'] as const;
    let fakeNow = 10_000;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => fakeNow);

    try {
      // Beyond 24m max hearing range -> returns false and allocates 0 nodes
      ctx.resetCounters();
      expect(engine.playAnimalSound('cow', 28, false)).toBe(false);
      expect(ctx.oscillatorsCreated).toBe(0);
      expect(ctx.bufferSourcesCreated).toBe(0);

      // Every species synthesizes audio cleanly when within range and past cooldown
      for (const species of speciesList) {
        fakeNow += 5000;
        ctx.currentTime += 5.0;
        ctx.resetCounters();
        const played = engine.playAnimalSound(species, 6.0, species === 'chicken');
        expect(played, `playAnimalSound(${species})`).toBe(true);
        expect(
          ctx.oscillatorsCreated + ctx.bufferSourcesCreated,
          `${species} audio nodes`,
        ).toBeGreaterThan(0);
      }

      // Immediate repeat within cooldown is throttled (no harsh overlapping spam)
      ctx.resetCounters();
      expect(engine.playAnimalSound('goat', 4.0, false)).toBe(false);
      expect(ctx.oscillatorsCreated + ctx.bufferSourcesCreated).toBe(0);

      // Respects muted setting with 0 allocations
      fakeNow += 6000;
      ctx.currentTime += 6.0;
      engine.updateSettings({ muted: true });
      ctx.resetCounters();
      expect(engine.playAnimalSound('cat', 3.0, true)).toBe(false);
      expect(ctx.oscillatorsCreated + ctx.bufferSourcesCreated).toBe(0);
    } finally {
      nowSpy.mockRestore();
      engine.dispose();
    }
  });

  it('defines distinct, valid procedural music themes for every level 1 through 30', () => {
    const titles = new Set<string>();
    const melodicSignatures = new Set<string>();

    for (let levelId = 1; levelId <= 30; levelId++) {
      const theme = LEVEL_MUSIC_THEMES[levelId];
      expect(theme, `theme exists for level ${levelId}`).toBeDefined();
      expect(theme.levelId).toBe(levelId);
      expect(getLevelMusicTheme(levelId).levelId).toBe(levelId);

      // Unique title and musical identity per level
      expect(titles.has(theme.title), `unique title for L${levelId}: ${theme.title}`).toBe(false);
      titles.add(theme.title);

      expect(theme.scale.length, `L${levelId} scale non-empty`).toBeGreaterThanOrEqual(5);
      for (const hz of theme.scale) {
        expect(hz).toBeGreaterThan(60);
        expect(hz).toBeLessThan(4000);
      }

      expect(theme.phrases.length, `L${levelId} has 4 melodic phrases`).toBe(4);
      for (const phrase of theme.phrases) {
        expect(phrase.length).toBeGreaterThanOrEqual(8);
        for (const idx of phrase) {
          if (idx !== -1) {
            expect(idx, `L${levelId} note index >= 0`).toBeGreaterThanOrEqual(0);
            expect(idx, `L${levelId} note index within scale`).toBeLessThan(theme.scale.length);
          }
        }
      }

      expect(theme.bassPattern.length).toBeGreaterThanOrEqual(4);
      expect(theme.playBeatSec).toBeGreaterThan(0.1);
      expect(theme.menuBeatSec).toBeGreaterThan(theme.playBeatSec);
      expect(theme.droneFreqs.length).toBe(3);

      const sig = JSON.stringify({
        scale: theme.scale,
        phrases: theme.phrases,
        lead: theme.lead,
        accomp: theme.accomp,
        groove: theme.groove,
      });
      expect(melodicSignatures.has(sig), `L${levelId} unique musical signature`).toBe(false);
      melodicSignatures.add(sig);
    }

    // Iconic level-specific genre & instrumentation checks
    expect(getLevelMusicTheme(25).groove).toBe('samba');
    expect(getLevelMusicTheme(25).lead).toBe('steelpan');
    expect(getLevelMusicTheme(25).accomp).toBe('samba_bass');

    expect(getLevelMusicTheme(26).lead).toBe('accordion');
    expect(getLevelMusicTheme(26).accomp).toBe('accordion_oompah');
    expect(getLevelMusicTheme(26).groove).toBe('bossa_lounge');

    expect(getLevelMusicTheme(27).lead).toBe('epiano');
    expect(getLevelMusicTheme(27).accomp).toBe('plucked_guitar');
    expect(getLevelMusicTheme(27).groove).toBe('bossa_lounge');

    expect(getLevelMusicTheme(28).lead).toBe('santoor');
    expect(getLevelMusicTheme(28).accomp).toBe('synth_chords');
    expect(getLevelMusicTheme(28).groove).toBe('tabla');

    expect(getLevelMusicTheme(29).lead).toBe('accordion');
    expect(getLevelMusicTheme(29).accomp).toBe('plucked_guitar');
    expect(getLevelMusicTheme(29).groove).toBe('bossa_lounge');

    expect(getLevelMusicTheme(30).lead).toBe('epiano');
    expect(getLevelMusicTheme(30).accomp).toBe('synth_chords');
    expect(getLevelMusicTheme(30).groove).toBe('jazz_swing');

    expect(getLevelMusicTheme(24).groove).toBe('jazz_swing');
    expect(getLevelMusicTheme(24).lead).toBe('brass');
    expect(getLevelMusicTheme(24).accomp).toBe('walking_bass');

    expect(getLevelMusicTheme(6).lead).toBe('organ');
    expect(getLevelMusicTheme(6).groove).toBe('eerie_pulse');

    expect(getLevelMusicTheme(17).groove).toBe('stadium_rock');
    expect(getLevelMusicTheme(17).lead).toBe('brass');

    expect(getLevelMusicTheme(21).lead).toBe('shehnai');
    expect(getLevelMusicTheme(21).groove).toBe('dholak');
  });

  it('synthesizes level-specific background music across all 30 levels and respects musicVolume=0', () => {
    const { engine, ctx } = createMockedAudioEngine();
    engine.updateSettings({
      musicVolume: 0.55,
      sfxVolume: 0,
      muted: false,
    });

    const outdoorEnv: FootstepEnvironment = {
      surface: 'dirt',
      indoors: false,
      echoLevel: 0,
    };

    try {
      for (let levelId = 1; levelId <= 30; levelId++) {
        engine.setActiveLevel(levelId);
        expect(engine.getActiveMusicTheme().levelId).toBe(levelId);

        ctx.resetCounters();
        // Step through ~2.4 seconds of gameplay so lead, accompaniment, and percussion grooves all fire
        for (let tick = 0; tick < 16; tick++) {
          ctx.currentTime += 0.15;
          engine.update(0.15, 'playing', 0, 0, 'idle', 0, 0, outdoorEnv);
        }

        expect(
          ctx.oscillatorsCreated + ctx.bufferSourcesCreated,
          `Level ${levelId} (${engine.getActiveMusicTheme().title}) should synthesize music`,
        ).toBeGreaterThan(0);
      }

      // With musicVolume=0 and sfxVolume=0, no music nodes should be spawned
      engine.setActiveLevel(25);
      engine.updateSettings({ musicVolume: 0, sfxVolume: 0, muted: false });
      ctx.resetCounters();
      for (let tick = 0; tick < 12; tick++) {
        ctx.currentTime += 0.15;
        engine.update(0.15, 'playing', 0, 0, 'idle', 0, 0, outdoorEnv);
      }
      expect(ctx.oscillatorsCreated + ctx.bufferSourcesCreated).toBe(0);
    } finally {
      engine.dispose();
    }
  });
});

