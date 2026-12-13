import {
  computeFootstepDistanceGain,
  computeStepIntervalSeconds,
  FootstepEnvironment,
  NearbyAudioActor,
  REMOTE_FOOTSTEP_MAX_DISTANCE,
} from './footstepSurface';
import { AudioSettings, CharacterAnimState, GamePhase } from './types';
import {
  AccompStyle,
  getLevelMusicTheme,
  LeadInstrument,
  LevelMusicTheme,
  PercussionGroove,
} from './levelMusicThemes';

export function createDefaultAudioSettings(): AudioSettings {
  return {
    musicVolume: 0.45,
    sfxVolume: 0.78,
    muted: false,
  };
}

// Village landmark positions for authentic proximity-weighted village ambience
const TEMPLE_POS = { x: 24.5, z: -25.5 };
const FARM_POS = { x: -22.5, z: 29.5 };
const MARKET_POS = { x: 27.6, z: 4.5 };
const HAND_PUMPS = [
  { x: -5.8, z: 3.0 },
  { x: -16.2, z: -17.8 },
  { x: 19.2, z: 14.5 },
];
const BICYCLES = [
  { x: -7.0, z: -6.8 },
  { x: -17.4, z: -22.2 },
  { x: 24.4, z: -1.8 },
  { x: 16.8, z: 7.4 },
];

// Per-level musical scales, melodies, instruments & percussion grooves live in levelMusicThemes.ts

function nearestDist(
  px: number,
  pz: number,
  points: Array<{ x: number; z: number }>,
): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(px - points[i].x, pz - points[i].z);
    if (d < best) best = d;
  }
  return best;
}

function proximityGain(dist: number, nearDist: number, farDist: number): number {
  if (dist <= nearDist) return 1;
  if (dist >= farDist) return 0.22;
  const t = (dist - nearDist) / (farDist - nearDist);
  return 1 - t * 0.78;
}

/**
 * 100% procedural Web Audio API soundscape & SFX synthesizer for
 * Gully Chhupan Chhupai 1995 (zero external audio files / zero 404s).
 */
export class VillageAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private indoorDelayNode: DelayNode | null = null;
  private indoorEchoFeedback: GainNode | null = null;

  private whiteNoise: AudioBuffer | null = null;
  private pinkNoise: AudioBuffer | null = null;

  private droneNodes: Array<{ stop: () => void }> = [];
  private droneOscs: OscillatorNode[] = [];
  private droneMasterGain: GainNode | null = null;
  private droneFilterNode: BiquadFilterNode | null = null;
  private cricketBedNodes: Array<{ stop: () => void }> = [];
  private cricketBedGain: GainNode | null = null;

  private settings: AudioSettings = createDefaultAudioSettings();
  private onSettingsChanged?: (settings: AudioSettings) => void;
  private disposed = false;
  private unlocked = false;

  // Schedulers & timers
  private footstepTimer = 0;
  private stepToggle = false;
  private localWasMoving = false;
  private remoteFootsteps = new Map<
    string,
    {
      timer: number;
      alt: boolean;
      wasGrounded: boolean;
      lastY: number;
      lastPlayedAt: number;
    }
  >();
  private recentStepTimes: number[] = [];
  private lastRemoteStepAt = 0;
  private musicBeatTimer = 0.08;
  private musicPhraseIdx = 0;
  private musicNoteIdx = 0;
  private tablaStep = 0;

  private birdTimer = 1.6;
  private cricketChirpTimer = 2.4;
  private dogTimer = 9.5;
  private cowTimer = 14.0;
  private villagerTimer = 7.0;
  private bikeBellTimer = 11.0;
  private handPumpTimer = 13.5;
  private templeBellTimer = 8.5;
  private announcementTimer = 19.0;
  private activeLevelId = 1;
  private schoolBellTimer = 10.5;
  private schoolChatterTimer = 3.6;
  private marketChatterTimer = 2.6;
  private marketHawkerTimer = 5.4;
  private marketClinkTimer = 4.2;
  private haveliWindTimer = 2.8;
  private haveliDoorCreakTimer = 9.5;
  private haveliFloorCreakTimer = 7.2;
  private orchardWindTimer = 3.2;
  private orchardInsectTimer = 2.4;
  private orchardWaterTimer = 4.2;
  private trainWhistleTimer = 6.5;
  private trainRumbleTimer = 11.5;
  private stationChimeTimer = 14.0;
  private riverFlowTimer = 2.6;
  private lastAnimalSoundAt = 0;
  private lastAnimalSpeciesAt = new Map<string, number>();

  constructor(onSettingsChanged?: (settings: AudioSettings) => void) {
    this.onSettingsChanged = onSettingsChanged;
    this.bindUnlockListeners();
  }

  public setActiveLevel(levelId: number): void {
    const levelChanged = this.activeLevelId !== levelId;
    this.activeLevelId = levelId;
    if (levelChanged) {
      this.musicPhraseIdx = 0;
      this.musicNoteIdx = 0;
      this.tablaStep = 0;
      this.musicBeatTimer = 0.08;
    }
    this.retuneMusicBedForLevel(levelId);

    if (levelId === 2) {
      this.schoolBellTimer = 8.5 + Math.random() * 6.0;
      this.schoolChatterTimer = 2.4 + Math.random() * 2.5;
    } else if (levelId === 3) {
      this.birdTimer = 1.4 + Math.random() * 1.8;
      this.orchardWindTimer = 2.2 + Math.random() * 2.8;
      this.orchardInsectTimer = 1.8 + Math.random() * 2.6;
      this.orchardWaterTimer = 3.0 + Math.random() * 3.2;
    } else if (levelId === 4) {
      this.marketChatterTimer = 1.4 + Math.random() * 2.0;
      this.marketHawkerTimer = 3.2 + Math.random() * 3.5;
      this.marketClinkTimer = 2.8 + Math.random() * 3.5;
    } else if (levelId === 5) {
      this.trainWhistleTimer = 4.2 + Math.random() * 4.8;
      this.trainRumbleTimer = 9.5 + Math.random() * 7.5;
      this.stationChimeTimer = 12.0 + Math.random() * 8.0;
    } else if (levelId === 6) {
      this.haveliWindTimer = 1.6 + Math.random() * 2.4;
      this.haveliDoorCreakTimer = 6.5 + Math.random() * 6.0;
      this.haveliFloorCreakTimer = 5.0 + Math.random() * 6.0;
    } else if (levelId === 7 || levelId === 11 || levelId === 12 || levelId === 13) {
      this.riverFlowTimer = 1.2 + Math.random() * 1.6;
      this.orchardWindTimer = 3.4 + Math.random() * 3.2;
      this.birdTimer = 1.6 + Math.random() * 2.2;
    } else if (levelId === 9) {
      this.trainWhistleTimer = 5.5 + Math.random() * 5.0;
      this.orchardWindTimer = 2.6 + Math.random() * 2.8;
      this.birdTimer = 1.8 + Math.random() * 2.2;
    } else if (levelId === 10 || levelId === 14) {
      this.marketChatterTimer = 1.8 + Math.random() * 2.2;
      this.marketClinkTimer = 3.0 + Math.random() * 3.4;
    } else if (levelId === 15) {
      this.orchardWindTimer = 2.0 + Math.random() * 2.4;
      this.birdTimer = 3.2 + Math.random() * 3.5;
    } else if (
      levelId === 16 ||
      levelId === 18 ||
      levelId === 24 ||
      levelId === 25 ||
      levelId === 26 ||
      levelId === 27 ||
      levelId === 28 ||
      levelId === 29
    ) {
      // Iconic outdoor monuments & waterfronts (Statue of Unity, India Gate, Liberty, Rio, Paris, Sydney, Dubai, Venice): breeze, birds & tourist chatter
      this.riverFlowTimer = 1.0 + Math.random() * 1.4;
      this.birdTimer = 1.4 + Math.random() * 2.0;
      this.marketChatterTimer = 2.6 + Math.random() * 2.8;
    } else if (levelId === 17) {
      // Cricket Stadium: crowd swell, cheers & stadium PA chime announcements
      this.marketChatterTimer = 1.2 + Math.random() * 1.8;
      this.stationChimeTimer = 6.5 + Math.random() * 5.0;
    } else if (levelId === 19 || levelId === 22 || levelId === 23 || levelId === 30) {
      // International Airport, Hypermarket, Luxury Mall & Shibuya Tokyo: lively concourse/crossing buzz & soft station chimes
      this.marketChatterTimer = 2.0 + Math.random() * 2.4;
      this.stationChimeTimer = 8.0 + Math.random() * 7.0;
      this.marketClinkTimer = 3.2 + Math.random() * 3.6;
    } else if (levelId === 20) {
      // University Campus: student chatter, outdoor breeze & campus bell
      this.schoolChatterTimer = 2.4 + Math.random() * 2.6;
      this.schoolBellTimer = 14.0 + Math.random() * 10.0;
      this.birdTimer = 2.0 + Math.random() * 2.6;
    } else if (levelId === 21) {
      // Indian Marriage Celebration: lively celebration chatter & baraat ambience
      this.marketChatterTimer = 1.8 + Math.random() * 2.2;
      this.stationChimeTimer = 8.0 + Math.random() * 6.0;
    }
  }

  public getActiveMusicTheme(): LevelMusicTheme {
    return getLevelMusicTheme(this.activeLevelId);
  }

  private retuneMusicBedForLevel(levelId: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const theme = getLevelMusicTheme(levelId);

    if (this.droneMasterGain) {
      this.droneMasterGain.gain.setTargetAtTime(theme.droneGain, now, 0.12);
    }
    if (this.droneFilterNode) {
      this.droneFilterNode.frequency.setTargetAtTime(theme.droneCutoff, now, 0.12);
    }
    for (let i = 0; i < this.droneOscs.length && i < theme.droneFreqs.length; i++) {
      this.droneOscs[i].frequency.setTargetAtTime(theme.droneFreqs[i], now, 0.12);
    }
    if (this.cricketBedGain) {
      const hasRuralCrickets =
        levelId === 1 ||
        levelId === 3 ||
        levelId === 6 ||
        levelId === 7 ||
        levelId === 8 ||
        levelId === 10 ||
        levelId === 11 ||
        levelId === 14;
      this.cricketBedGain.gain.setTargetAtTime(hasRuralCrickets ? 0.018 : 0.0001, now, 0.15);
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<AudioSettings>): void {
    let changed = false;
    if (typeof partial.musicVolume === 'number') {
      const next = Math.max(0, Math.min(1, Math.round(partial.musicVolume * 20) / 20));
      if (Math.abs(next - this.settings.musicVolume) > 1e-4) {
        this.settings.musicVolume = next;
        changed = true;
      }
    }
    if (typeof partial.sfxVolume === 'number') {
      const next = Math.max(0, Math.min(1, Math.round(partial.sfxVolume * 20) / 20));
      if (Math.abs(next - this.settings.sfxVolume) > 1e-4) {
        this.settings.sfxVolume = next;
        changed = true;
      }
    }
    if (typeof partial.muted === 'boolean') {
      if (partial.muted !== this.settings.muted) {
        this.settings.muted = partial.muted;
        changed = true;
      }
    }

    if (changed) {
      this.applyVolumes();
      this.onSettingsChanged?.(this.getSettings());
    }
  }

  public toggleMute(): void {
    this.ensureReady();
    this.updateSettings({ muted: !this.settings.muted });
  }

  public unlock(): void {
    this.ensureReady();
  }

  public setBackgroundPaused(paused: boolean): void {
    if (this.disposed || !this.ctx) return;
    if (paused) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (!this.settings.muted && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private handleFirstGesture = (): void => {
    this.ensureReady();
    if (this.unlocked) {
      this.unbindUnlockListeners();
    }
  };

  private bindUnlockListeners(): void {
    window.addEventListener('pointerdown', this.handleFirstGesture, {
      passive: true,
    });
    window.addEventListener('keydown', this.handleFirstGesture, {
      passive: true,
    });
    window.addEventListener('touchstart', this.handleFirstGesture, {
      passive: true,
    });
  }

  private unbindUnlockListeners(): void {
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);
    window.removeEventListener('touchstart', this.handleFirstGesture);
  }

  private ensureReady(): boolean {
    if (this.disposed) return false;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        const ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.008;
        compressor.release.value = 0.18;

        const masterGain = ctx.createGain();
        const musicGain = ctx.createGain();
        const sfxGain = ctx.createGain();
        const ambienceGain = ctx.createGain();

        // Warm village courtyard echo bus for flute, temple bell & distant megaphone
        const delayNode = ctx.createDelay(1.0);
        delayNode.delayTime.value = 0.27;
        const delayFilter = ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 2100;
        const delayFeedback = ctx.createGain();
        delayFeedback.gain.value = 0.26;
        const delayWet = ctx.createGain();
        delayWet.gain.value = 0.28;

        delayNode.connect(delayFilter);
        delayFilter.connect(delayFeedback);
        delayFeedback.connect(delayNode);
        delayFilter.connect(delayWet);
        delayWet.connect(masterGain);

        // Lightweight shared indoor echo bus (school corridors, haveli halls, house rooms)
        // Routed into sfxGain so it automatically respects SFX volume and mute settings.
        const indoorDelayNode = ctx.createDelay(0.4);
        indoorDelayNode.delayTime.value = 0.108;
        const indoorFilter = ctx.createBiquadFilter();
        indoorFilter.type = 'bandpass';
        indoorFilter.frequency.value = 1580;
        indoorFilter.Q.value = 0.72;
        const indoorEchoFeedback = ctx.createGain();
        indoorEchoFeedback.gain.value = 0.22;
        const indoorEchoWet = ctx.createGain();
        indoorEchoWet.gain.value = 0.32;

        indoorDelayNode.connect(indoorFilter);
        indoorFilter.connect(indoorEchoFeedback);
        indoorEchoFeedback.connect(indoorDelayNode);
        indoorFilter.connect(indoorEchoWet);
        indoorEchoWet.connect(sfxGain);

        musicGain.connect(masterGain);
        sfxGain.connect(masterGain);
        ambienceGain.connect(sfxGain);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = masterGain;
        this.musicGain = musicGain;
        this.sfxGain = sfxGain;
        this.ambienceGain = ambienceGain;
        this.delayNode = delayNode;
        this.delayFeedback = delayFeedback;
        this.indoorDelayNode = indoorDelayNode;
        this.indoorEchoFeedback = indoorEchoFeedback;

        this.buildNoiseBuffers(ctx);
        this.applyVolumes(true);
        this.startTanpuraDrone(ctx, musicGain);
        this.startEveningCricketBed(ctx, ambienceGain);
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.unlocked = this.ctx?.state === 'running';
      });
    } else if (this.ctx.state === 'running') {
      this.unlocked = true;
    }

    return this.ctx.state === 'running';
  }

  private buildNoiseBuffers(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 2.5);

    const white = ctx.createBuffer(1, length, ctx.sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoise = white;

    // Paul Kellet pink-noise approximation for warm earthen footsteps & breath
    const pink = ctx.createBuffer(1, length, ctx.sampleRate);
    const pData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.969 * b2 + wn * 0.153852;
      b3 = 0.8665 * b3 + wn * 0.3104856;
      b4 = 0.55 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.016898;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
      b6 = wn * 0.115926;
    }
    this.pinkNoise = pink;
  }

  private applyVolumes(immediate = false): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const masterTarget = this.settings.muted ? 0 : 0.92;
    const musicTarget = this.settings.musicVolume * 0.42;
    const sfxTarget = this.settings.sfxVolume * 0.9;

    if (immediate) {
      this.masterGain.gain.setValueAtTime(masterTarget, now);
      this.musicGain.gain.setValueAtTime(musicTarget, now);
      this.sfxGain.gain.setValueAtTime(sfxTarget, now);
    } else {
      this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.035);
      this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.035);
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.035);
    }
  }

  // ---------------------------------------------------------------------------
  // Continuous Background Beds (Key-Adaptive Harmonic Drone + Rural Crickets)
  // ---------------------------------------------------------------------------
  private startTanpuraDrone(ctx: AudioContext, dest: AudioNode): void {
    const theme = getLevelMusicTheme(this.activeLevelId);
    const droneGain = ctx.createGain();
    droneGain.gain.value = theme.droneGain;

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = theme.droneCutoff;
    droneFilter.Q.value = 1.1;

    droneFilter.connect(droneGain);
    droneGain.connect(dest);

    this.droneMasterGain = droneGain;
    this.droneFilterNode = droneFilter;
    this.droneOscs = [];

    // 3-voice harmonic drone/pad dynamically retuned per level
    const freqs = theme.droneFreqs;
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = freqs[i];

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = i === 0 ? 0.24 : i === 1 ? 0.2 : 0.18;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14 + i * 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = voiceGain.gain.value * 0.28;

      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);
      osc.connect(voiceGain);
      voiceGain.connect(droneFilter);

      osc.start();
      lfo.start();
      this.droneOscs.push(osc);
      this.droneNodes.push(osc, lfo);
    }
  }

  private startEveningCricketBed(ctx: AudioContext, dest: AudioNode): void {
    if (!this.whiteNoise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.whiteNoise;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4450;
    bp.Q.value = 12;

    const gain = ctx.createGain();
    const hasRuralCrickets =
      this.activeLevelId === 1 ||
      this.activeLevelId === 3 ||
      this.activeLevelId === 6 ||
      this.activeLevelId === 7 ||
      this.activeLevelId === 8 ||
      this.activeLevelId === 10 ||
      this.activeLevelId === 11 ||
      this.activeLevelId === 14;
    gain.gain.value = hasRuralCrickets ? 0.018 : 0.0001;
    this.cricketBedGain = gain;

    // Gentle rhythmic cricket shimmer pulse
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 5.4;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.006;

    lfo.connect(lfoDepth);
    lfoDepth.connect(gain.gain);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);

    src.start();
    lfo.start();
    this.cricketBedNodes.push(src, lfo);
  }

  // ---------------------------------------------------------------------------
  // Per-frame Tick: Music Sequencer + Organic Village Ambience + Footsteps
  // ---------------------------------------------------------------------------
  public resetFootstepTrackers(): void {
    this.footstepTimer = 0.05;
    this.localWasMoving = false;
    this.remoteFootsteps.clear();
    this.recentStepTimes = [];
    this.lastRemoteStepAt = 0;
  }

  public update(
    dt: number,
    phase: GamePhase,
    listenerX: number,
    listenerZ: number,
    playerAnimState: CharacterAnimState,
    playerMoveSpeed: number,
    listenerY = 0,
    localSurfaceEnv?: FootstepEnvironment,
    nearbyActors?: NearbyAudioActor[],
    resolveSurface?: (x: number, y: number, z: number) => FootstepEnvironment,
  ): void {
    if (this.disposed || !this.ctx || this.ctx.state !== 'running') return;

    this.updateBackgroundMusic(dt, phase);
    this.updateVillageAmbience(dt, listenerX, listenerZ);

    if (phase === 'playing') {
      const isModernIndoor =
        this.activeLevelId === 19 ||
        this.activeLevelId === 22 ||
        this.activeLevelId === 23;
      const fallbackEnv: FootstepEnvironment = localSurfaceEnv ?? {
        surface:
          this.activeLevelId === 6
            ? listenerY >= 2.1 && listenerY < 5.3
              ? 'wood'
              : 'haveli_interior'
            : this.activeLevelId === 2 || isModernIndoor
              ? 'school_corridor'
              : 'dirt',
        indoors:
          this.activeLevelId === 6 ||
          this.activeLevelId === 2 ||
          isModernIndoor,
        echoLevel:
          this.activeLevelId === 6
            ? 0.5
            : this.activeLevelId === 2
              ? 0.4
              : isModernIndoor
                ? 0.44
                : 0,
      };
      this.updateFootsteps(dt, playerAnimState, playerMoveSpeed, fallbackEnv);

      if (nearbyActors && nearbyActors.length > 0 && resolveSurface) {
        this.updateNearbyActorAudio(
          dt,
          listenerX,
          listenerY,
          listenerZ,
          nearbyActors,
          resolveSurface,
        );
      } else if (this.remoteFootsteps.size > 0) {
        this.remoteFootsteps.clear();
      }
    } else if (this.localWasMoving || this.remoteFootsteps.size > 0) {
      this.resetFootstepTrackers();
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Bespoke 25-Level Procedural Soundtrack Sequencer & Synthesizer
  // ---------------------------------------------------------------------------
  private updateBackgroundMusic(dt: number, phase: GamePhase): void {
    if (this.settings.musicVolume <= 0.001) return;

    this.musicBeatTimer -= dt;
    if (this.musicBeatTimer > 0) return;

    const theme = getLevelMusicTheme(this.activeLevelId);
    const baseBeat = phase === 'playing' ? theme.playBeatSec : theme.menuBeatSec;
    const swingFactor =
      theme.swing > 0 ? (this.tablaStep % 2 === 0 ? 1 + theme.swing : 1 - theme.swing) : 1;
    const beatLen = Math.max(0.14, baseBeat * swingFactor);
    this.musicBeatTimer = beatLen;

    const phraseIdx = this.musicPhraseIdx % theme.phrases.length;
    const phrase = theme.phrases[phraseIdx];
    const noteIdx = this.musicNoteIdx % phrase.length;
    const scaleIndex = phrase[noteIdx];
    const phaseGain = phase === 'playing' ? 1.0 : 0.72;

    // 1. Lead melody note using this level's signature instrument timbre
    if (scaleIndex >= 0 && scaleIndex < theme.scale.length) {
      const freq = theme.scale[scaleIndex];
      const nextNote = phrase[(noteIdx + 1) % phrase.length];
      const duration = nextNote === -1 ? beatLen * 1.75 : beatLen * 0.9;
      this.playLeadNote(
        theme.lead,
        freq,
        duration,
        theme.leadVolume * phaseGain,
        theme.reverbSend,
      );
    }

    // 2. Harmonic / bass accompaniment tailored to the level's genre
    this.playAccompStep(theme, this.tablaStep, beatLen, theme.accompVolume * phaseGain);

    // 3. Signature percussion groove (softer on start/preview, energetic during active play)
    const grooveScale = phase === 'playing' ? 1.0 : phase === 'start' ? 0.52 : 0.3;
    if (grooveScale > 0.05) {
      this.playGrooveStep(theme.groove, this.tablaStep, theme.grooveVolume * grooveScale);
    }

    this.tablaStep++;
    this.musicNoteIdx = noteIdx + 1;
    if (this.musicNoteIdx >= phrase.length) {
      this.musicNoteIdx = 0;
      this.musicPhraseIdx = (phraseIdx + 1) % theme.phrases.length;
    }
  }

  private sendToMusicEcho(node: AudioNode, amount: number): void {
    if (!this.ctx || !this.delayNode || amount <= 0.01) return;
    const send = this.ctx.createGain();
    send.gain.value = amount;
    node.connect(send);
    send.connect(this.delayNode);
  }

  private playLeadNote(
    instrument: LeadInstrument,
    freq: number,
    duration: number,
    volume: number,
    reverbSend: number,
  ): void {
    switch (instrument) {
      case 'bansuri':
        this.playBansuriNote(freq, duration, volume, reverbSend);
        break;
      case 'shehnai':
        this.playShehnaiNote(freq, duration, volume, reverbSend);
        break;
      case 'sitar':
        this.playSitarNote(freq, duration, volume, reverbSend);
        break;
      case 'santoor':
        this.playSantoorPluck(freq, volume * 0.95);
        break;
      case 'brass':
        this.playBrassNote(freq, duration, volume, reverbSend);
        break;
      case 'steelpan':
        this.playSteelpanNote(freq, duration, volume, reverbSend);
        break;
      case 'epiano':
        this.playEPianoNote(freq, duration, volume, reverbSend);
        break;
      case 'organ':
        this.playGothicOrganNote(freq, duration, volume, reverbSend);
        break;
      case 'accordion':
        this.playAccordionNote(freq, duration, volume, reverbSend);
        break;
      case 'bellchime':
        this.playBellChimeNote(freq, duration, volume, reverbSend);
        break;
    }
  }

  private playBansuriNote(freq: number, duration: number, volume: number, reverbSend = 0.35): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.975, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.09);

    const vib = this.ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 5.1;
    const vibGain = this.ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.009, now + duration * 0.45);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.08;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.09);
    env.gain.setValueAtTime(volume * 0.88, now + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.12);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    if (this.pinkNoise) {
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.pinkNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 1.8;
      bp.Q.value = 3.5;
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(volume * 0.14, now + 0.06);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.7);
      breath.connect(bp);
      bp.connect(bGain);
      bGain.connect(this.musicGain);
      breath.start(now);
      breath.stop(now + duration);
    }

    osc.start(now);
    overtone.start(now);
    vib.start(now);
    const stopAt = now + duration + 0.15;
    osc.stop(stopAt);
    overtone.stop(stopAt);
    vib.stop(stopAt);
  }

  /** Festive Indian double-reed Shehnai with nasal bandpass formant & joyful grace scoop */
  private playShehnaiNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.94, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045);

    const vib = this.ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 6.4;
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = freq * 0.012;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(Math.min(2600, freq * 2.15), now);
    formant.Q.value = 2.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.9, now + 0.03);
    env.gain.setValueAtTime(volume * 0.72, now + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.08);

    osc.connect(formant);
    formant.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    osc.start(now);
    vib.start(now);
    osc.stop(now + duration + 0.1);
    vib.stop(now + duration + 0.1);
  }

  /** Plucked resonant Indian Sitar with metallic jawari buzz and meend pitch bend */
  private playSitarNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.982, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);

    const symp = this.ctx.createOscillator();
    symp.type = 'triangle';
    symp.frequency.setValueAtTime(freq * 2.0, now);
    const sympGain = this.ctx.createGain();
    sympGain.gain.value = 0.22;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 3.8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.35), now + duration + 0.25);
    filter.Q.value = 2.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, duration + 0.28));

    osc.connect(filter);
    symp.connect(sympGain);
    sympGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    osc.start(now);
    symp.start(now);
    const stopAt = now + Math.max(0.5, duration + 0.32);
    osc.stop(stopAt);
    symp.stop(stopAt);
  }

  /** Warm celebratory Brass / Trumpet horn section (NYC Jazz, Stadium, Monumental Anthems) */
  private playBrassNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const oscA = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, now);
    const oscB = this.ctx.createOscillator();
    oscB.type = 'sawtooth';
    oscB.frequency.setValueAtTime(freq * 1.004, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 1.6, now);
    lp.frequency.linearRampToValueAtTime(Math.min(3200, freq * 4.4), now + 0.065);
    lp.frequency.exponentialRampToValueAtTime(freq * 2.1, now + duration + 0.08);
    lp.Q.value = 1.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.72, now + 0.045);
    env.gain.setValueAtTime(volume * 0.58, now + duration * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.1);

    oscA.connect(lp);
    oscB.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.12);
    oscB.stop(now + duration + 0.12);
  }

  /** Sunny Tropical Steelpan / Carnival Marimba (Rio de Janeiro Carnival & Lighthouse Cove!) */
  private playSteelpanNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const body = this.ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, now);

    const oct = this.ctx.createOscillator();
    oct.type = 'sine';
    oct.frequency.setValueAtTime(freq * 2.0, now);
    const octGain = this.ctx.createGain();
    octGain.gain.setValueAtTime(0.42, now);
    octGain.gain.exponentialRampToValueAtTime(0.04, now + 0.2);

    const ping = this.ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(freq * 3.0, now);
    const pingGain = this.ctx.createGain();
    pingGain.gain.setValueAtTime(0.18, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.32, duration + 0.18));

    body.connect(env);
    oct.connect(octGain);
    octGain.connect(env);
    ping.connect(pingGain);
    pingGain.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    const stopAt = now + Math.max(0.36, duration + 0.22);
    body.start(now);
    oct.start(now);
    ping.start(now);
    body.stop(stopAt);
    oct.stop(stopAt);
    ping.stop(stopAt);
  }

  /** Warm Rhodes Electric Piano (Airport, University Lo-Fi, Hypermarket & Luxury Mall) */
  private playEPianoNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const body = this.ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, now);

    const tine = this.ctx.createOscillator();
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2.0, now);
    const tineGain = this.ctx.createGain();
    tineGain.gain.setValueAtTime(0.28, now);
    tineGain.gain.exponentialRampToValueAtTime(0.02, now + 0.16);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.42, duration + 0.25));

    body.connect(env);
    tine.connect(tineGain);
    tineGain.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    const stopAt = now + Math.max(0.46, duration + 0.28);
    body.start(now);
    tine.start(now);
    body.stop(stopAt);
    tine.stop(stopAt);
  }

  /** Haunting Gothic Pipe Organ / Spooky Harmonium (Level 6 Haunted Haveli) */
  private playGothicOrganNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const f1 = this.ctx.createOscillator();
    f1.type = 'triangle';
    f1.frequency.setValueAtTime(freq, now);
    const f2 = this.ctx.createOscillator();
    f2.type = 'sawtooth';
    f2.frequency.setValueAtTime(freq * 0.5, now);
    const f2Gain = this.ctx.createGain();
    f2Gain.gain.value = 0.35;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(1400, freq * 2.5);

    const trem = this.ctx.createOscillator();
    trem.type = 'sine';
    trem.frequency.value = 4.2;
    const tremGain = this.ctx.createGain();
    tremGain.gain.value = volume * 0.16;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.8, now + 0.08);
    env.gain.setValueAtTime(volume * 0.68, now + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.25);

    trem.connect(tremGain);
    tremGain.connect(env.gain);
    f1.connect(lp);
    f2.connect(f2Gain);
    f2Gain.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    const stopAt = now + duration + 0.28;
    f1.start(now);
    f2.start(now);
    trem.start(now);
    f1.stop(stopAt);
    f2.stop(stopAt);
    trem.stop(stopAt);
  }

  /** Charming Musette Accordion / Harmonium (Railway Colony, Shimla Toy Town, Grand Mela) */
  private playAccordionNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const reedA = this.ctx.createOscillator();
    reedA.type = 'sawtooth';
    reedA.frequency.setValueAtTime(freq * 0.996, now);
    const reedB = this.ctx.createOscillator();
    reedB.type = 'triangle';
    reedB.frequency.setValueAtTime(freq * 1.005, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(2200, freq * 3.1);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.78, now + 0.032);
    env.gain.setValueAtTime(volume * 0.64, now + duration * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.09);

    reedA.connect(lp);
    reedB.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    reedA.start(now);
    reedB.start(now);
    reedA.stop(now + duration + 0.11);
    reedB.stop(now + duration + 0.11);
  }

  /** Crystalline Glockenspiel / Himalayan Singing Bells (School Campus & Himalayan Snow Hamlet) */
  private playBellChimeNote(freq: number, duration: number, volume: number, reverbSend: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq * 2.756, now);
    const chimeGain = this.ctx.createGain();
    chimeGain.gain.setValueAtTime(0.22, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    const tail = Math.max(0.55, duration + 0.45);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + tail);

    osc.connect(env);
    chime.connect(chimeGain);
    chimeGain.connect(env);
    env.connect(this.musicGain);
    this.sendToMusicEcho(env, reverbSend);

    osc.start(now);
    chime.start(now);
    osc.stop(now + tail + 0.05);
    chime.stop(now + tail + 0.05);
  }

  private playAccompStep(
    theme: LevelMusicTheme,
    step: number,
    beatLen: number,
    volume: number,
  ): void {
    const bassScaleIdx = theme.bassPattern[Math.floor(step / 2) % theme.bassPattern.length];
    const baseFreq = theme.scale[bassScaleIdx % theme.scale.length] * 0.5;
    const lowBassFreq = baseFreq > 155 ? baseFreq * 0.5 : baseFreq;
    const style: AccompStyle = theme.accomp;

    switch (style) {
      case 'santoor':
        if (step % 3 === 0) {
          const idx = (this.musicPhraseIdx + step) % Math.min(5, theme.scale.length);
          this.playSantoorPluck(theme.scale[idx] * 0.5, volume);
        }
        break;
      case 'tanpura_pluck':
        if (step % 2 === 0) {
          const idx = step % 4 === 0 ? 0 : Math.min(4, theme.scale.length - 1);
          this.playSantoorPluck(theme.scale[idx] * 0.5, volume * 0.92);
        }
        break;
      case 'walking_bass':
        if (step % 2 === 0) {
          const walkIdx = theme.bassPattern[(step / 2) % theme.bassPattern.length];
          const wf = theme.scale[walkIdx % theme.scale.length] * 0.25;
          this.playBassPluck(wf < 55 ? wf * 2 : wf, beatLen * 1.85, volume * 1.25);
        }
        break;
      case 'samba_bass': {
        // Syncopated Brazilian samba bass + occasional joyful carnival brass chord stabs!
        const c = step % 8;
        if (c === 0 || c === 3 || c === 4 || c === 6) {
          const bf = c === 4 ? lowBassFreq * 1.5 : lowBassFreq;
          this.playBassPluck(bf, beatLen * 1.35, volume * (c === 0 || c === 4 ? 1.3 : 0.95));
        }
        if (step % 16 === 0 || step % 16 === 6) {
          const root = theme.scale[0];
          const third = theme.scale[2];
          const fifth = theme.scale[4];
          this.playChordStab([root, third, fifth], beatLen * 1.2, volume * 0.65, true);
        }
        break;
      }
      case 'plucked_guitar':
        if (step % 2 === 0) {
          const chordRoot = theme.scale[bassScaleIdx % theme.scale.length] * 0.5;
          this.playSantoorPluck(chordRoot, volume * 0.9);
          if (step % 4 === 2) {
            this.playSantoorPluck(chordRoot * 1.25, volume * 0.65);
          }
        }
        break;
      case 'accordion_oompah':
        if (step % 2 === 0) {
          this.playBassPluck(lowBassFreq, beatLen * 1.2, volume * 1.15);
        } else {
          this.playChordStab(
            [theme.scale[0] * 0.5, theme.scale[2] * 0.5, theme.scale[4] * 0.5],
            beatLen * 0.7,
            volume * 0.55,
            false,
          );
        }
        break;
      case 'cello_drone':
        if (step % 4 === 0) {
          this.playWarmPadChord([lowBassFreq, lowBassFreq * 1.5], beatLen * 3.8, volume * 0.9);
        }
        break;
      case 'sub_pad':
        if (step % 6 === 0) {
          this.playWarmPadChord(
            [lowBassFreq, theme.scale[2] * 0.5, theme.scale[4] * 0.5],
            beatLen * 5.2,
            volume * 0.85,
          );
        }
        break;
      case 'synth_chords':
        if (step % 4 === 0 || step % 8 === 6) {
          const r = theme.scale[bassScaleIdx % theme.scale.length] * 0.5;
          this.playChordStab([r, r * 1.25, r * 1.5], beatLen * 1.9, volume * 0.65, false);
        }
        break;
      case 'brass_stabs':
        if (step % 4 === 0 || step % 8 === 6) {
          const r = theme.scale[bassScaleIdx % theme.scale.length] * 0.5;
          this.playBassPluck(lowBassFreq, beatLen * 1.4, volume * 1.15);
          this.playChordStab([r, r * 1.25, r * 1.5], beatLen * 1.1, volume * 0.68, true);
        }
        break;
    }
  }

  private playBassPluck(freq: number, duration: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(Math.max(48, freq), now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.08);

    osc.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  private playChordStab(
    freqs: number[],
    duration: number,
    volume: number,
    brassy: boolean,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(brassy ? 1850 : 1250, now);
    lp.frequency.exponentialRampToValueAtTime(brassy ? 750 : 520, now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + (brassy ? 0.025 : 0.04));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.08);

    lp.connect(env);
    env.connect(this.musicGain);

    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = brassy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    }
  }

  private playWarmPadChord(freqs: number[], duration: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 680;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.65, now + Math.min(0.4, duration * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.2);

    lp.connect(env);
    env.connect(this.musicGain);

    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + duration + 0.25);
    }
  }

  private playGrooveStep(groove: PercussionGroove, step: number, volume: number): void {
    const c8 = step % 8;
    const c16 = step % 16;

    switch (groove) {
      case 'tabla':
        if (c8 === 0) this.playSoftTabla(true, volume);
        else if (c8 === 2 || c8 === 6) this.playSoftTabla(false, volume * 0.55);
        else if (c8 === 4) this.playSoftTabla(true, volume * 0.72);
        break;

      case 'dholak':
        // Energetic Indian folk Dholak + sparkling ghungroo/manjira shimmer
        if (c8 === 0 || c8 === 3 || c8 === 4) {
          this.playDrumHit(145, 72, 0.18, volume * (c8 === 0 ? 1.0 : 0.78));
        }
        if (c8 === 2 || c8 === 5 || c8 === 6 || c8 === 7) {
          this.playDrumHit(410, 310, 0.08, volume * 0.55);
        }
        if (c8 % 2 === 1) {
          this.playNoisePerc(6800, 3.0, 0.045, volume * 0.24);
        }
        break;

      case 'samba':
        // RIO DE JANEIRO CARNIVAL BATUCADA: Surdo bass + Agogo twin bells + Caixa snare + Ganza shaker!
        // 1. Surdo bass drum (muffled beat 0/8, booming open accent on beat 4/12 + pickup 15)
        if (c16 === 0 || c16 === 8) {
          this.playDrumHit(96, 56, 0.18, volume * 0.85);
        } else if (c16 === 4 || c16 === 12) {
          this.playDrumHit(124, 68, 0.24, volume * 1.15);
        } else if (c16 === 15) {
          this.playDrumHit(110, 64, 0.12, volume * 0.65);
        }
        // 2. Classic Brazilian Agogô twin metallic bells (high/low syncopated carnival pattern)
        if (c16 === 0 || c16 === 3 || c16 === 6 || c16 === 10 || c16 === 12) {
          const isHigh = c16 === 0 || c16 === 6 || c16 === 12;
          this.playAgogoBell(isHigh ? 920 : 690, volume * 0.42);
        }
        // 3. Crisp Caixa snare accents & continuous Ganzá shaker
        if (c16 === 2 || c16 === 5 || c16 === 10 || c16 === 14) {
          this.playNoisePerc(2600, 1.4, 0.06, volume * 0.46);
        } else {
          this.playNoisePerc(7200, 2.2, 0.035, volume * 0.22);
        }
        break;

      case 'jazz_swing':
        // NYC Swing Jazz: shimmering ride cymbal spang-a-lang + cross-stick on 2 & 4 + soft kick
        if (c8 === 0 || c8 === 2 || c8 === 3 || c8 === 4 || c8 === 6 || c8 === 7) {
          this.playNoisePerc(6200, 2.8, 0.075, volume * (c8 % 2 === 0 ? 0.34 : 0.22));
        }
        if (c8 === 2 || c8 === 6) {
          this.playAgogoBell(760, volume * 0.24); // woody rim click
        }
        if (c8 === 0 || c8 === 4) {
          this.playDrumHit(102, 54, 0.15, volume * 0.65);
        }
        break;

      case 'stadium_rock':
        // Cricket Stadium Arena Stomp-Stomp-Clap groove!
        if (c8 === 0 || c8 === 1 || c8 === 4 || c8 === 5) {
          this.playDrumHit(135, 52, 0.17, volume * 1.12);
        }
        if (c8 === 2 || c8 === 6) {
          this.playNoisePerc(1650, 0.9, 0.11, volume * 0.72); // stadium handclap
        }
        this.playNoisePerc(7800, 2.5, 0.035, volume * 0.22);
        break;

      case 'marching_band':
        // Ceremonial Parade Snare Cadence & Kettle Timpani
        if (c8 === 0 || c8 === 4) {
          this.playDrumHit(115, 72, 0.24, volume * 0.95);
        }
        if (c8 === 0 || c8 === 2 || c8 === 3 || c8 === 4 || c8 === 6) {
          this.playNoisePerc(2400, 1.2, 0.075, volume * (c8 === 2 || c8 === 6 ? 0.55 : 0.32));
        }
        break;

      case 'train_chug':
        // Nostalgic Railway Chugga-Chugga Track Groove
        this.playNoisePerc(
          c8 % 2 === 0 ? 1800 : 3200,
          1.8,
          0.065,
          volume * (c8 === 0 || c8 === 4 ? 0.48 : 0.26),
        );
        if (c8 === 0 || c8 === 4) {
          this.playDrumHit(108, 62, 0.14, volume * 0.62);
        }
        break;

      case 'eerie_pulse':
        // Haunted Haveli heartbeat sub-thump & grandfather clock tick-tock
        if (c8 === 0 || c8 === 1) {
          this.playDrumHit(76, 42, 0.26, volume * (c8 === 0 ? 0.9 : 0.55));
        }
        if (c8 % 2 === 0) {
          this.playAgogoBell(c8 % 4 === 0 ? 1120 : 940, volume * 0.16);
        }
        break;

      case 'bossa_lounge':
        // Smooth Bossa / Modern Mall & Airport Chill Beat
        if (c8 === 0 || c8 === 4) {
          this.playDrumHit(98, 52, 0.14, volume * 0.62);
        }
        if (c8 === 0 || c8 === 3 || c8 === 6) {
          this.playAgogoBell(840, volume * 0.22);
        }
        this.playNoisePerc(7400, 2.4, 0.032, volume * 0.2);
        break;

      case 'folk_clap':
        // Cheerful Woodblock, Handclap & Shaker
        if (c8 === 0 || c8 === 4) {
          this.playDrumHit(120, 68, 0.13, volume * 0.58);
        }
        if (c8 === 2 || c8 === 6) {
          this.playNoisePerc(1950, 1.3, 0.07, volume * 0.42);
        }
        if (c8 === 1 || c8 === 5) {
          this.playAgogoBell(980, volume * 0.22);
        }
        break;
    }
  }

  private playDrumHit(startHz: number, endHz: number, dur: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, endHz), now + dur * 0.65);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  private playAgogoBell(freq: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 1.48, now);
    const oGain = this.ctx.createGain();
    oGain.gain.value = 0.35;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(env);
    overtone.connect(oGain);
    oGain.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.13);
    overtone.stop(now + 0.13);
  }

  private playNoisePerc(centerHz: number, q: number, dur: number, volume: number): void {
    if (!this.ctx || !this.musicGain || !this.whiteNoise) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoise;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerHz, now);
    bp.Q.value = q;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.musicGain);
    src.start(now, Math.random() * 0.8);
    src.stop(now + dur + 0.02);
  }

  private playSantoorPluck(freq: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 5.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.9);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + 1.2);
  }

  private playSoftTabla(isBayan: boolean, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const env = this.ctx.createGain();

    if (isBayan) {
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(73.42, now + 0.14);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    } else {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.05);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    }

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // ---------------------------------------------------------------------------
  // 1 & 3. Organic 1990s Village Ambience & Landmark Sounds
  // ---------------------------------------------------------------------------
  private updateVillageAmbience(dt: number, lx: number, lz: number): void {
    if (this.settings.sfxVolume <= 0.001) return;

    // Level 6 (Haunted Haveli): Mysterious abandoned 1990s mansion evening soundscape
    // — gentle wind gusts, occasional creaking wooden doors & floorboards, soft night crickets.
    if (this.activeLevelId === 6) {
      this.haveliWindTimer -= dt;
      if (this.haveliWindTimer <= 0) {
        this.haveliWindTimer = 5.5 + Math.random() * 6.5;
        this.playHaveliWindGust(0.11 + Math.random() * 0.06);
      }

      this.haveliDoorCreakTimer -= dt;
      if (this.haveliDoorCreakTimer <= 0) {
        this.haveliDoorCreakTimer = 11.5 + Math.random() * 12.5;
        this.playHaveliDoorCreak(0.085 + Math.random() * 0.045);
      }

      this.haveliFloorCreakTimer -= dt;
      if (this.haveliFloorCreakTimer <= 0) {
        this.haveliFloorCreakTimer = 9.0 + Math.random() * 11.0;
        this.playHaveliWoodCreak(0.07 + Math.random() * 0.04);
      }

      this.cricketChirpTimer -= dt;
      if (this.cricketChirpTimer <= 0) {
        this.cricketChirpTimer = 2.4 + Math.random() * 3.8;
        this.playCricketTrill(0.032 + Math.random() * 0.02);
      }
      return;
    }

    // Level 3 (Mango Farm): Authentic 1990s Indian orchard soundscape
    // — lively songbirds & koels, mango-leaf breeze, buzzing orchard insects,
    //   gentle irrigation channel trickle, courtyard hand pump & farm animals.
    if (this.activeLevelId === 3) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 2.0 + Math.random() * 3.2;
        if (Math.random() < 0.36) {
          this.playKoelCall(0.12 + Math.random() * 0.06);
        } else {
          this.playBirdChirp(0.11 + Math.random() * 0.06);
        }
      }

      this.orchardWindTimer -= dt;
      if (this.orchardWindTimer <= 0) {
        this.orchardWindTimer = 5.4 + Math.random() * 6.2;
        this.playOrchardWindRustle(0.11 + Math.random() * 0.06);
      }

      this.orchardInsectTimer -= dt;
      if (this.orchardInsectTimer <= 0) {
        this.orchardInsectTimer = 2.6 + Math.random() * 3.6;
        if (Math.random() < 0.55) {
          this.playOrchardInsects(0.048 + Math.random() * 0.03);
        } else {
          this.playCricketTrill(0.036 + Math.random() * 0.024);
        }
      }

      this.orchardWaterTimer -= dt;
      if (this.orchardWaterTimer <= 0) {
        this.orchardWaterTimer = 4.6 + Math.random() * 4.8;
        const channelDist = Math.min(
          Math.abs(lz - 11.2),
          Math.abs(lz + 24.5),
          Math.abs(lx + 15.5),
          Math.abs(lx - 15.5),
          Math.hypot(lx + 11.5, lz - 7.5),
        );
        const waterGain = 0.13 * proximityGain(channelDist, 5, 28);
        this.playIrrigationTrickle(waterGain);
      }

      this.handPumpTimer -= dt;
      if (this.handPumpTimer <= 0) {
        this.handPumpTimer = 16.0 + Math.random() * 14.0;
        const pumpDist = Math.hypot(lx - 7.6, lz + 2.2);
        const gain = 0.2 * proximityGain(pumpDist, 7, 36);
        this.playHandPump(gain);
      }

      this.cowTimer -= dt;
      if (this.cowTimer <= 0) {
        this.cowTimer = 15.5 + Math.random() * 15.0;
        this.playCowMoo(0.11 + Math.random() * 0.05);
      }

      this.dogTimer -= dt;
      if (this.dogTimer <= 0) {
        this.dogTimer = 16.0 + Math.random() * 16.0;
        this.playDistantDogBark(0.085 + Math.random() * 0.045);
      }
      return;
    }

    // Level 5 (Railway Colony): Authentic 1990s Indian Railways residential colony ambience
    // — distant dual-tone train whistles, passing rail clatter, nostalgic station chimes,
    //   gentle afternoon birds & colony chatter (strictly atmospheric — no playable trains).
    if (this.activeLevelId === 5) {
      const stationDist = Math.hypot(lx, lz + 16.0);
      const trackProximity = proximityGain(Math.abs(lz + 30.0), 8, 52);
      const stationProximity = proximityGain(stationDist, 10, 48);

      this.trainWhistleTimer -= dt;
      if (this.trainWhistleTimer <= 0) {
        this.trainWhistleTimer = 12.5 + Math.random() * 14.5;
        this.playDistantTrainWhistle(0.14 * trackProximity);
      }

      this.trainRumbleTimer -= dt;
      if (this.trainRumbleTimer <= 0) {
        this.trainRumbleTimer = 18.0 + Math.random() * 16.0;
        this.playDistantTrainRumble(0.12 * trackProximity);
      }

      this.stationChimeTimer -= dt;
      if (this.stationChimeTimer <= 0) {
        this.stationChimeTimer = 21.0 + Math.random() * 17.0;
        this.playRailwayStationChime(0.15 * stationProximity);
      }

      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 3.2 + Math.random() * 4.5;
        if (Math.random() < 0.25) {
          this.playKoelCall(0.09 + Math.random() * 0.05);
        } else {
          this.playBirdChirp(0.08 + Math.random() * 0.05);
        }
      }

      this.villagerTimer -= dt;
      if (this.villagerTimer <= 0) {
        this.villagerTimer = 7.5 + Math.random() * 9.5;
        this.playDistantVillagersTalking(0.1 * stationProximity);
      }

      this.dogTimer -= dt;
      if (this.dogTimer <= 0) {
        this.dogTimer = 15.0 + Math.random() * 15.0;
        this.playDistantDogBark(0.08 + Math.random() * 0.045);
      }
      return;
    }

    // Level 7 (River Village): Natural 1990s riverside village soundscape
    // — flowing river water & lapping ghats, bamboo breeze, riverside birds & distant village life.
    if (this.activeLevelId === 7) {
      const riverDist = Math.max(0, Math.abs(lx) - 5.2);
      const riverPresence = proximityGain(riverDist, 4, 34);

      this.riverFlowTimer -= dt;
      if (this.riverFlowTimer <= 0) {
        this.riverFlowTimer = 3.0 + Math.random() * 2.6;
        this.playRiverFlow(0.16 * riverPresence);
      }

      this.orchardWindTimer -= dt;
      if (this.orchardWindTimer <= 0) {
        this.orchardWindTimer = 5.8 + Math.random() * 6.5;
        this.playOrchardWindRustle(0.1 + Math.random() * 0.05);
      }

      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 2.2 + Math.random() * 3.4;
        if (Math.random() < 0.32) {
          this.playKoelCall(0.11 + Math.random() * 0.06);
        } else {
          this.playBirdChirp(0.1 + Math.random() * 0.06);
        }
      }

      this.villagerTimer -= dt;
      if (this.villagerTimer <= 0) {
        this.villagerTimer = 9.0 + Math.random() * 10.5;
        this.playDistantVillagersTalking(0.095);
      }

      this.handPumpTimer -= dt;
      if (this.handPumpTimer <= 0) {
        this.handPumpTimer = 16.5 + Math.random() * 14.0;
        const pumpDist = Math.min(
          Math.hypot(lx + 23.5, lz - 3.5),
          Math.hypot(lx - 23.5, lz + 3.5),
        );
        this.playHandPump(0.18 * proximityGain(pumpDist, 7, 36));
      }

      this.cowTimer -= dt;
      if (this.cowTimer <= 0) {
        this.cowTimer = 16.0 + Math.random() * 16.0;
        this.playCowMoo(0.1 + Math.random() * 0.05);
      }
      return;
    }

    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 2.6 + Math.random() * 4.2;
      if (Math.random() < 0.28) {
        this.playKoelCall(0.11 + Math.random() * 0.06);
      } else {
        this.playBirdChirp(0.09 + Math.random() * 0.06);
      }
    }

    this.cricketChirpTimer -= dt;
    if (this.cricketChirpTimer <= 0) {
      this.cricketChirpTimer = 1.8 + Math.random() * 3.1;
      this.playCricketTrill(0.04 + Math.random() * 0.03);
    }

    this.dogTimer -= dt;
    if (this.dogTimer <= 0) {
      this.dogTimer = 13.0 + Math.random() * 14.0;
      this.playDistantDogBark(0.11 + Math.random() * 0.06);
    }

    this.cowTimer -= dt;
    if (this.cowTimer <= 0) {
      this.cowTimer = 15.0 + Math.random() * 16.0;
      const farmDist = Math.hypot(lx - FARM_POS.x, lz - FARM_POS.z);
      const gain = 0.16 * proximityGain(farmDist, 10, 46);
      this.playCowMoo(gain);
    }

    this.villagerTimer -= dt;
    if (this.villagerTimer <= 0) {
      this.villagerTimer = 8.5 + Math.random() * 10.5;
      const marketDist = Math.hypot(lx - MARKET_POS.x, lz - MARKET_POS.z);
      const gain = 0.11 * proximityGain(marketDist, 9, 44);
      this.playDistantVillagersTalking(gain);
    }

    this.bikeBellTimer -= dt;
    if (this.bikeBellTimer <= 0) {
      this.bikeBellTimer = 12.5 + Math.random() * 13.0;
      const d = nearestDist(lx, lz, BICYCLES);
      const gain = 0.16 * proximityGain(d, 7, 38);
      this.playBicycleBell(gain);
    }

    this.handPumpTimer -= dt;
    if (this.handPumpTimer <= 0) {
      this.handPumpTimer = 14.5 + Math.random() * 14.0;
      const d = nearestDist(lx, lz, HAND_PUMPS);
      const gain = 0.2 * proximityGain(d, 7, 36);
      this.playHandPump(gain);
    }

    this.templeBellTimer -= dt;
    if (this.templeBellTimer <= 0) {
      this.templeBellTimer = 11.5 + Math.random() * 13.5;
      const d = Math.hypot(lx - TEMPLE_POS.x, lz - TEMPLE_POS.z);
      const gain = 0.24 * proximityGain(d, 10, 48);
      this.playTempleBell(gain);
    }

    this.announcementTimer -= dt;
    if (this.announcementTimer <= 0) {
      this.announcementTimer = 24.0 + Math.random() * 18.0;
      const d = Math.hypot(lx - MARKET_POS.x, lz - MARKET_POS.z);
      const gain = 0.12 * proximityGain(d, 12, 50);
      this.playVillageAnnouncement(gain);
    }

    // Gentle warm afternoon breeze rustling through the banyan tree & village fields on Level 1
    if (this.activeLevelId === 1) {
      this.orchardWindTimer -= dt;
      if (this.orchardWindTimer <= 0) {
        this.orchardWindTimer = 8.0 + Math.random() * 7.5;
        this.playOrchardWindRustle(0.075 + Math.random() * 0.04);
      }
    }

    // Nostalgic 1995 Village School Soundscape when on Level 2 (School Campus)
    if (this.activeLevelId === 2) {
      this.schoolBellTimer -= dt;
      if (this.schoolBellTimer <= 0) {
        this.schoolBellTimer = 18.0 + Math.random() * 16.0;
        const bellDist = Math.hypot(lx - 11.4, lz - -11.45);
        const gain = 0.22 * proximityGain(bellDist, 14, 52);
        this.playSchoolBell(gain);
      }

      this.schoolChatterTimer -= dt;
      if (this.schoolChatterTimer <= 0) {
        this.schoolChatterTimer = 5.2 + Math.random() * 5.8;
        const yardDist = Math.hypot(lx - 0, lz - -4);
        const gain = 0.14 * proximityGain(yardDist, 16, 48);
        this.playSchoolChildrenTalking(gain);
      }
    }

    // Lively 1990s Indian Village Bazaar Soundscape when on Level 4 (Old Market)
    if (this.activeLevelId === 4) {
      const bazaarDist = Math.hypot(lx, lz);
      const presence = proximityGain(bazaarDist, 22, 58);

      this.marketChatterTimer -= dt;
      if (this.marketChatterTimer <= 0) {
        this.marketChatterTimer = 3.2 + Math.random() * 3.8;
        this.playMarketChatter(0.14 * presence);
      }

      this.marketHawkerTimer -= dt;
      if (this.marketHawkerTimer <= 0) {
        this.marketHawkerTimer = 6.8 + Math.random() * 7.2;
        this.playMarketVendorCall(0.15 * presence);
      }

      this.marketClinkTimer -= dt;
      if (this.marketClinkTimer <= 0) {
        this.marketClinkTimer = 5.5 + Math.random() * 6.5;
        this.playBazaarClink(0.08 * presence);
      }
    }

    // Level 17: International Cricket Stadium — crowd ambience & stadium PA announcements
    if (this.activeLevelId === 17) {
      this.marketChatterTimer -= dt;
      if (this.marketChatterTimer <= 0) {
        this.marketChatterTimer = 2.6 + Math.random() * 2.8;
        this.playStadiumCrowdSwell(0.14 + Math.random() * 0.08);
      }
      this.stationChimeTimer -= dt;
      if (this.stationChimeTimer <= 0) {
        this.stationChimeTimer = 14.0 + Math.random() * 11.0;
        this.playStadiumAnnouncementChime(0.13);
      }
    }

    // Level 21: Indian Marriage Celebration — festive guest ambience (full Shaadi Baraat BGM plays on music channel)
    if (this.activeLevelId === 21) {
      this.marketChatterTimer -= dt;
      if (this.marketChatterTimer <= 0) {
        this.marketChatterTimer = 3.8 + Math.random() * 3.5;
        this.playMarketChatter(0.11);
      }
    }

    // Levels 16, 24, 25, 26, 27, 28: Waterfront monuments & skyline plazas — breeze, birds & lively city buzz
    if (
      this.activeLevelId === 16 ||
      this.activeLevelId === 24 ||
      this.activeLevelId === 25 ||
      this.activeLevelId === 26 ||
      this.activeLevelId === 27 ||
      this.activeLevelId === 28
    ) {
      this.riverFlowTimer -= dt;
      if (this.riverFlowTimer <= 0) {
        this.riverFlowTimer = 3.2 + Math.random() * 2.4;
        this.playOrchardWindRustle(this.activeLevelId === 25 ? 0.13 : 0.09);
      }
      this.marketChatterTimer -= dt;
      if (this.marketChatterTimer <= 0) {
        this.marketChatterTimer = 4.5 + Math.random() * 4.2;
        this.playMarketChatter(this.activeLevelId === 25 ? 0.11 : 0.075);
      }
    }

    // Levels 18, 19, 22, 23: Shopping Malls, Airport & ValueMart Hypermarket — indoor concourse & PA/checkout chimes
    if (
      this.activeLevelId === 18 ||
      this.activeLevelId === 19 ||
      this.activeLevelId === 22 ||
      this.activeLevelId === 23
    ) {
      this.marketChatterTimer -= dt;
      if (this.marketChatterTimer <= 0) {
        this.marketChatterTimer = 3.6 + Math.random() * 3.4;
        this.playMarketChatter(0.085);
      }
      this.stationChimeTimer -= dt;
      if (this.stationChimeTimer <= 0) {
        this.stationChimeTimer = this.activeLevelId === 19 ? 11.0 + Math.random() * 9.0 : 16.0 + Math.random() * 12.0;
        this.playStadiumAnnouncementChime(this.activeLevelId === 19 ? 0.12 : 0.08);
      }
      if (this.activeLevelId === 22) {
        this.marketClinkTimer -= dt;
        if (this.marketClinkTimer <= 0) {
          this.marketClinkTimer = 4.2 + Math.random() * 4.5;
          this.playCheckoutBeep(0.065);
        }
      }
    }

    // Level 20: Modern University Campus — lively student chatter & periodic campus lecture chime
    if (this.activeLevelId === 20) {
      this.schoolChatterTimer -= dt;
      if (this.schoolChatterTimer <= 0) {
        this.schoolChatterTimer = 5.0 + Math.random() * 4.8;
        this.playSchoolChildrenTalking(0.095);
      }
      this.schoolBellTimer -= dt;
      if (this.schoolBellTimer <= 0) {
        this.schoolBellTimer = 22.0 + Math.random() * 16.0;
        this.playStadiumAnnouncementChime(0.09);
      }
    }
  }

  /** Layered stadium crowd cheer & murmur swell for Level 17 */
  private playStadiumCrowdSwell(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.pinkNoise) return;
    const now = this.ctx.currentTime;
    const dur = 2.8 + Math.random() * 1.8;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(640, now);
    bp.frequency.linearRampToValueAtTime(1180 + Math.random() * 360, now + dur * 0.42);
    bp.frequency.exponentialRampToValueAtTime(580, now + dur);
    bp.Q.value = 1.15;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  /** Clean 3-tone stadium / international airport / mall PA announcement chime */
  private playStadiumAnnouncementChime(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.ambienceGain) return;
      const t0 = now + idx * 0.22;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(volume, t0 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
      osc.connect(env);
      env.connect(this.ambienceGain);
      osc.start(t0);
      osc.stop(t0 + 0.6);
    });
  }

  /** Subtle supermarket barcode checkout beep for Level 22 ValueMart */
  private playCheckoutBeep(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2150, now);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(env);
    env.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Gentle warm afternoon wind rustling through mango tree leaves */
  private playOrchardWindRustle(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.pinkNoise) return;
    const now = this.ctx.currentTime;
    const dur = 2.6 + Math.random() * 1.4;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.linearRampToValueAtTime(1180 + Math.random() * 280, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(480, now + dur);
    bp.Q.value = 1.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + dur * 0.36);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    src.start(now, Math.random() * 0.9);
    src.stop(now + dur + 0.05);
  }

  /** Warm daytime orchard cicada / buzzing insect hum */
  private playOrchardInsects(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 1.15 + Math.random() * 0.75;
    const baseFreq = 5100 + Math.random() * 900;

    const carrier = this.ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(baseFreq, now);

    const mod = this.ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(24 + Math.random() * 14, now);
    const modGain = this.ctx.createGain();
    modGain.gain.value = volume * 0.45;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.2);
    env.gain.setValueAtTime(volume * 0.85, now + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    mod.connect(modGain);
    modGain.connect(env.gain);
    carrier.connect(env);
    env.connect(this.ambienceGain);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + dur + 0.04);
    mod.stop(now + dur + 0.04);
  }

  /** Soft trickling water running through earthen orchard irrigation channels */
  private playIrrigationTrickle(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.whiteNoise) return;
    const now = this.ctx.currentTime;
    const dur = 1.8 + Math.random() * 0.9;

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.frequency.linearRampToValueAtTime(2200, now + dur * 0.5);
    bp.frequency.linearRampToValueAtTime(1320, now + dur);
    bp.Q.value = 3.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume * 0.55, now + 0.3);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    src.start(now, Math.random() * 0.8);
    src.stop(now + dur + 0.04);
  }

  /** Classic 1990s Indian Railways distant dual-tone locomotive horn/whistle */
  private playDistantTrainWhistle(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    // Iconic warm dual-tone railway horn chord (F#4 + A#4 / distant muted brassy timbre)
    const freqs = Math.random() < 0.5 ? [369.99, 466.16] : [329.63, 415.3];
    const blasts = Math.random() < 0.6 ? [0.0, 1.45] : [0.0];

    for (let b = 0; b < blasts.length; b++) {
      const start = now + blasts[b];
      const dur = b === 0 ? 1.15 : 1.55;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, start);
      lp.frequency.exponentialRampToValueAtTime(640, start + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(volume, start + 0.18);
      env.gain.setValueAtTime(volume * 0.9, start + dur * 0.68);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      lp.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode) env.connect(this.delayNode);

      for (const f of freqs) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.992, start);
        osc.frequency.linearRampToValueAtTime(f, start + 0.12);
        osc.frequency.linearRampToValueAtTime(f * 0.985, start + dur);
        osc.connect(lp);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      }
    }
  }

  /** Soft rhythmic distant train clackety-clack & low passing track rumble */
  private playDistantTrainRumble(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.pinkNoise) return;
    const now = this.ctx.currentTime;
    const dur = 4.2;

    // Warm distant low rumble bed
    const bed = this.ctx.createBufferSource();
    bed.buffer = this.pinkNoise;
    bed.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const bedEnv = this.ctx.createGain();
    bedEnv.gain.setValueAtTime(0.0001, now);
    bedEnv.gain.linearRampToValueAtTime(volume * 0.85, now + 1.4);
    bedEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    bed.connect(lp);
    lp.connect(bedEnv);
    bedEnv.connect(this.ambienceGain);
    bed.start(now, Math.random() * 0.6);
    bed.stop(now + dur + 0.05);

    // Subtle "da-dum... da-dum..." rail joint clacks
    for (let i = 0; i < 6; i++) {
      const pairT = now + 0.45 + i * 0.56;
      const pairFade = Math.sin(((i + 0.5) / 6) * Math.PI);
      for (const dtClick of [0, 0.14]) {
        const t = pairT + dtClick;
        const click = this.ctx.createOscillator();
        click.type = 'triangle';
        click.frequency.setValueAtTime(165, t);
        click.frequency.exponentialRampToValueAtTime(72, t + 0.055);
        const cEnv = this.ctx.createGain();
        cEnv.gain.setValueAtTime(0.0001, t);
        cEnv.gain.linearRampToValueAtTime(volume * 0.48 * pairFade, t + 0.006);
        cEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        click.connect(cEnv);
        cEnv.connect(this.ambienceGain);
        click.start(t);
        click.stop(t + 0.075);
      }
    }
  }

  /** Classic nostalgic 3-note Indian Railways Station Announcement Chime ("Ding-Dong-Ding") */
  private playRailwayStationChime(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 523.25, 783.99]; // E5 -> C5 -> G5 classic railway PA chime

    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.34;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 1.6;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume * 0.52, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(bp);
      bp.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode) env.connect(this.delayNode);

      osc.start(t);
      osc.stop(t + 0.7);
    }
  }

  /** Natural gently flowing river water & soft riverbank lapping */
  private playRiverFlow(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.pinkNoise) return;
    const now = this.ctx.currentTime;
    const dur = 3.6 + Math.random() * 1.4;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.frequency.linearRampToValueAtTime(1120 + Math.random() * 240, now + dur * 0.5);
    bp.frequency.linearRampToValueAtTime(620, now + dur);
    bp.Q.value = 1.1;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    src.start(now, Math.random() * 0.8);
    src.stop(now + dur + 0.05);
  }

  private playBirdChirp(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const chirps = 2 + Math.floor(Math.random() * 3);
    const baseFreq = 2500 + Math.random() * 1500;

    for (let i = 0; i < chirps; i++) {
      const t = now + i * (0.095 + Math.random() * 0.045);
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * (0.92 + Math.random() * 0.12), t);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq * (1.28 + Math.random() * 0.2),
        t + 0.035,
      );
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, t + 0.075);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

      osc.connect(env);
      env.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  /** Classic nostalgic Indian summer/afternoon Koel bird "Ku-oo!" call */
  private playKoelCall(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;

    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.65;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const pitchShift = 1 + i * 0.06;
      osc.frequency.setValueAtTime(980 * pitchShift, t);
      osc.frequency.exponentialRampToValueAtTime(1260 * pitchShift, t + 0.16);
      osc.frequency.exponentialRampToValueAtTime(1420 * pitchShift, t + 0.34);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

      osc.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode) env.connect(this.delayNode);
      osc.start(t);
      osc.stop(t + 0.45);
    }
  }

  private playCricketTrill(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const pulses = 3 + Math.floor(Math.random() * 3);
    const freq = 4200 + Math.random() * 650;

    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.062;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

      osc.connect(env);
      env.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.05);
    }
  }

  private playDistantDogBark(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const barks = Math.random() < 0.65 ? 2 : 3;

    for (let i = 0; i < barks; i++) {
      const t = now + i * (0.28 + Math.random() * 0.08);
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const pitch = 215 + Math.random() * 45;
      osc.frequency.setValueAtTime(pitch * 1.25, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.62, t + 0.14);

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(680, t);
      formant.frequency.exponentialRampToValueAtTime(390, t + 0.14);
      formant.Q.value = 2.8;

      const distLp = this.ctx.createBiquadFilter();
      distLp.type = 'lowpass';
      distLp.frequency.value = 1150;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

      osc.connect(formant);
      formant.connect(distLp);
      distLp.connect(env);
      env.connect(this.ambienceGain);

      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  private playCowMoo(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 1.45;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(126, now);
    osc.frequency.linearRampToValueAtTime(162, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(114, now + dur);

    // Dual nasal vocal-tract formant filters for realistic warm village cow moo
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(320, now);
    f1.frequency.linearRampToValueAtTime(430, now + 0.5);
    f1.frequency.linearRampToValueAtTime(280, now + dur);
    f1.Q.value = 3.2;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 790;
    f2.Q.value = 4.0;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.25);
    env.gain.setValueAtTime(volume * 0.85, now + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(env);
    f2.connect(env);
    env.connect(this.ambienceGain);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  /**
   * Plays a distance-attenuated, non-overlapping procedural sound for a nearby 3D village animal.
   * Respects mute, ambience volume, and strict per-species cooldowns so village life stays peaceful.
   */
  public playAnimalSound(
    species: 'cow' | 'buffalo' | 'goat' | 'dog' | 'cat' | 'chicken',
    distance: number,
    excited = false,
  ): boolean {
    if (this.disposed || this.settings.muted || this.settings.sfxVolume <= 0.001) {
      return false;
    }
    if (!this.ctx || !this.ambienceGain || this.ctx.state !== 'running') {
      return false;
    }
    if (!Number.isFinite(distance) || distance > 24) {
      return false;
    }

    const nowMs = Date.now();
    const minGlobalGap = excited ? 650 : 1500;
    if (nowMs - this.lastAnimalSoundAt < minGlobalGap) {
      return false;
    }
    const minSpeciesGap = excited ? 2200 : 4500;
    const prevSpeciesAt = this.lastAnimalSpeciesAt.get(species) ?? 0;
    if (nowMs - prevSpeciesAt < minSpeciesGap) {
      return false;
    }

    this.lastAnimalSoundAt = nowMs;
    this.lastAnimalSpeciesAt.set(species, nowMs);

    // Smooth inverse-distance attenuation: clear up close (< 4m), gentle atmospheric fade out to 24m
    const norm = Math.max(0, 1 - distance / 24);
    const atten = norm * norm * 0.72 + norm * 0.28;

    switch (species) {
      case 'cow':
        this.playCowMoo(0.085 * atten);
        return true;
      case 'buffalo':
        this.playBuffaloGrunt(0.095 * atten);
        return true;
      case 'goat':
        this.playGoatBleat((excited ? 0.095 : 0.072) * atten);
        return true;
      case 'dog':
        this.playDistantDogBark((excited ? 0.09 : 0.068) * atten);
        return true;
      case 'cat':
        this.playCatMeow(0.068 * atten);
        return true;
      case 'chicken':
        this.playChickenCluck((excited ? 0.09 : 0.065) * atten, excited);
        return true;
      default:
        return false;
    }
  }

  private playBuffaloGrunt(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 1.25;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.linearRampToValueAtTime(102, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(72, now + dur);

    const throat = this.ctx.createBiquadFilter();
    throat.type = 'bandpass';
    throat.frequency.setValueAtTime(220, now);
    throat.frequency.linearRampToValueAtTime(295, now + 0.4);
    throat.frequency.linearRampToValueAtTime(190, now + dur);
    throat.Q.value = 3.0;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.18);
    env.gain.setValueAtTime(volume * 0.8, now + dur * 0.68);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(throat);
    throat.connect(lp);
    lp.connect(env);
    env.connect(this.ambienceGain);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playGoatBleat(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 0.68;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const baseFreq = 295 + (Math.floor(now * 10) % 5) * 12;
    osc.frequency.setValueAtTime(baseFreq * 0.92, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.12, now + 0.16);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.96, now + dur);

    // Classic goat vocal tremolo LFO ("maa-aa-aa")
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 16.5;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(980, now);
    formant.frequency.linearRampToValueAtTime(760, now + dur);
    formant.Q.value = 3.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.05);
    env.gain.setValueAtTime(volume * 0.82, now + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(formant);
    formant.connect(env);
    env.connect(this.ambienceGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);
  }

  private playCatMeow(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 0.56;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(510, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(430, now + dur);

    const harmonic = this.ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(1020, now);
    harmonic.frequency.exponentialRampToValueAtTime(1520, now + 0.18);
    harmonic.frequency.exponentialRampToValueAtTime(860, now + dur);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.28;

    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(1180, now);
    formant.frequency.linearRampToValueAtTime(1580, now + 0.2);
    formant.frequency.linearRampToValueAtTime(920, now + dur);
    formant.Q.value = 2.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.09);
    env.gain.setValueAtTime(volume * 0.78, now + dur * 0.62);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(formant);
    harmonic.connect(hGain);
    hGain.connect(formant);
    formant.connect(env);
    env.connect(this.ambienceGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + dur + 0.04);
    harmonic.stop(now + dur + 0.04);
  }

  private playChickenCluck(volume: number, startled = false): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const syllables = startled ? 4 : 3;

    for (let i = 0; i < syllables; i++) {
      const t = now + i * (startled ? 0.115 : 0.17);
      const dur = startled ? 0.09 : 0.11;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const pitch = (startled ? 520 : 410) + (i % 2) * 85;
      osc.frequency.setValueAtTime(pitch * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.28, t + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.74, t + dur);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(startled ? 1480 : 1120, t);
      bp.Q.value = 3.2;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(bp);
      bp.connect(env);
      env.connect(this.ambienceGain);

      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  private playDistantVillagersTalking(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const syllables = 5 + Math.floor(Math.random() * 4);
    const voicePitch = 148 + Math.random() * 68;

    let t = now;
    for (let i = 0; i < syllables; i++) {
      const sylDur = 0.09 + Math.random() * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const p = voicePitch * (0.9 + Math.random() * 0.22);
      osc.frequency.setValueAtTime(p, t);
      osc.frequency.linearRampToValueAtTime(p * (0.95 + Math.random() * 0.14), t + sylDur);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 540 + Math.random() * 380;
      bp.Q.value = 2.4;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + sylDur * 0.25);
      env.gain.exponentialRampToValueAtTime(0.0001, t + sylDur);

      osc.connect(bp);
      bp.connect(env);
      env.connect(this.ambienceGain);

      osc.start(t);
      osc.stop(t + sylDur + 0.02);
      t += sylDur + 0.03 + Math.random() * 0.05;
    }
  }

  /** Classic 1990s Atlas/Hero brass bicycle bell ("Tring-Tring!") */
  public playBicycleBell(volume = 0.16): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const partials = [1840, 3690, 5480, 6210];

    for (let ring = 0; ring < 2; ring++) {
      const start = now + ring * 0.165;
      for (let i = 0; i < partials.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(partials[i], start);

        const env = this.ctx.createGain();
        const partVol = volume * (i === 0 ? 0.55 : i === 1 ? 0.35 : 0.18);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(partVol, start + 0.004);
        env.gain.exponentialRampToValueAtTime(
          0.0001,
          start + (ring === 1 ? 0.65 : 0.24),
        );

        osc.connect(env);
        env.connect(this.ambienceGain);
        osc.start(start);
        osc.stop(start + 0.7);
      }
    }
  }

  /** Player-triggered bicycle brass bell ("Tring-Tring!") or vintage scooter horn ("Peep-Peep!") */
  public playVehicleHorn(vehicle: 'bicycle' | 'scooter'): void {
    if (this.disposed || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    if (this.settings.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime;

    if (vehicle === 'bicycle') {
      const partials = [1880, 3760, 5610, 6420];
      for (let ring = 0; ring < 2; ring++) {
        const start = now + ring * 0.145;
        for (let i = 0; i < partials.length; i++) {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(partials[i], start);
          const env = this.ctx.createGain();
          const partVol = 0.24 * (i === 0 ? 0.55 : i === 1 ? 0.35 : 0.16);
          env.gain.setValueAtTime(0.0001, start);
          env.gain.linearRampToValueAtTime(partVol, start + 0.004);
          env.gain.exponentialRampToValueAtTime(
            0.0001,
            start + (ring === 1 ? 0.58 : 0.2),
          );
          osc.connect(env);
          env.connect(this.sfxGain);
          osc.start(start);
          osc.stop(start + 0.62);
        }
      }
      return;
    }

    // Classic 1995 Chetak two-tone "Peep-Peep!" scooter horn
    for (let beep = 0; beep < 2; beep++) {
      const start = now + beep * 0.175;
      const dur = beep === 1 ? 0.16 : 0.11;
      for (const freq of [438, 554]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, start);
        filter.Q.setValueAtTime(1.8, start);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.11, start + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(filter);
        filter.connect(env);
        env.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      }
    }
  }

  /** Lightweight procedural scooter 2-stroke putt-putt or bicycle chain-tick pulse */
  public playVehicleDrivePulse(
    vehicle: 'bicycle' | 'scooter',
    speedRatio: number,
  ): void {
    if (this.disposed || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    if (this.settings.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.2, speedRatio));

    if (vehicle === 'bicycle') {
      // Crisp freewheel/chain metallic click while pedaling
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980 + clamped * 260, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.032 + clamped * 0.018, now + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.038);
      return;
    }

    // Classic Indian 2-stroke Chetak scooter rhythmic putt-putt exhaust thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const baseHz = 56 + clamped * 44;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.72, now + 0.065);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210 + clamped * 220, now);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055 + clamped * 0.04, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
    osc.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Classic Indian cast-iron Hand Pump (Chapakal): squeaky lever + clank + water splash */
  public playHandPump(volume = 0.2): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;

    for (let stroke = 0; stroke < 2; stroke++) {
      const t = now + stroke * 0.58;

      // 1. Iron lever squeak
      const squeak = this.ctx.createOscillator();
      squeak.type = 'triangle';
      squeak.frequency.setValueAtTime(610, t);
      squeak.frequency.exponentialRampToValueAtTime(920, t + 0.14);
      squeak.frequency.exponentialRampToValueAtTime(540, t + 0.24);
      const sFilter = this.ctx.createBiquadFilter();
      sFilter.type = 'bandpass';
      sFilter.frequency.value = 780;
      sFilter.Q.value = 6;
      const sEnv = this.ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, t);
      sEnv.gain.linearRampToValueAtTime(volume * 0.28, t + 0.04);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      squeak.connect(sFilter);
      sFilter.connect(sEnv);
      sEnv.connect(this.ambienceGain);
      squeak.start(t);
      squeak.stop(t + 0.26);

      // 2. Iron clank
      const clank = this.ctx.createOscillator();
      clank.type = 'sine';
      clank.frequency.setValueAtTime(240, t + 0.2);
      clank.frequency.exponentialRampToValueAtTime(125, t + 0.3);
      const cEnv = this.ctx.createGain();
      cEnv.gain.setValueAtTime(0.0001, t + 0.2);
      cEnv.gain.linearRampToValueAtTime(volume * 0.4, t + 0.21);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      clank.connect(cEnv);
      cEnv.connect(this.ambienceGain);
      clank.start(t + 0.2);
      clank.stop(t + 0.34);

      // 3. Water gush splash
      if (this.whiteNoise) {
        const splash = this.ctx.createBufferSource();
        splash.buffer = this.whiteNoise;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1100, t + 0.22);
        bp.frequency.exponentialRampToValueAtTime(2150, t + 0.42);
        bp.Q.value = 1.6;
        const wEnv = this.ctx.createGain();
        wEnv.gain.setValueAtTime(0.0001, t + 0.22);
        wEnv.gain.linearRampToValueAtTime(volume * 0.42, t + 0.28);
        wEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
        splash.connect(bp);
        bp.connect(wEnv);
        wEnv.connect(this.ambienceGain);
        splash.start(t + 0.22);
        splash.stop(t + 0.58);
      }
    }
  }

  /**
   * Player-triggered cast-iron Hand Pump (Chapakal) SFX routed through sfxGain:
   * tactile iron lever press squeak, fulcrum clank, and pressurized water stream gushing into bucket.
   */
  public playHandPumpUse(volume = 0.68): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.95 + Math.random() * 0.1;

    // 1. Iron lever press squeak
    const squeak = this.ctx.createOscillator();
    squeak.type = 'triangle';
    squeak.frequency.setValueAtTime(590 * pitchJitter, now);
    squeak.frequency.exponentialRampToValueAtTime(940 * pitchJitter, now + 0.14);
    squeak.frequency.exponentialRampToValueAtTime(520 * pitchJitter, now + 0.28);
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.value = 820;
    sFilter.Q.value = 5.5;
    const sEnv = this.ctx.createGain();
    sEnv.gain.setValueAtTime(0.0001, now);
    sEnv.gain.linearRampToValueAtTime(volume * 0.34, now + 0.035);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    squeak.connect(sFilter);
    sFilter.connect(sEnv);
    sEnv.connect(this.sfxGain);
    squeak.start(now);
    squeak.stop(now + 0.3);

    // 2. Heavy iron fulcrum clank at bottom of press
    const clank = this.ctx.createOscillator();
    clank.type = 'sine';
    clank.frequency.setValueAtTime(255 * pitchJitter, now + 0.16);
    clank.frequency.exponentialRampToValueAtTime(118 * pitchJitter, now + 0.28);
    const cEnv = this.ctx.createGain();
    cEnv.gain.setValueAtTime(0.0001, now + 0.16);
    cEnv.gain.linearRampToValueAtTime(volume * 0.45, now + 0.175);
    cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    clank.connect(cEnv);
    cEnv.connect(this.sfxGain);
    clank.start(now + 0.16);
    clank.stop(now + 0.32);

    // 3. Pressurized water gush + bucket splash
    if (this.whiteNoise) {
      const gush = this.ctx.createBufferSource();
      gush.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, now + 0.15);
      bp.frequency.exponentialRampToValueAtTime(2350, now + 0.45);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 1.05);
      bp.Q.value = 1.35;
      const wEnv = this.ctx.createGain();
      wEnv.gain.setValueAtTime(0.0001, now + 0.15);
      wEnv.gain.linearRampToValueAtTime(volume * 0.54, now + 0.24);
      wEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      gush.connect(bp);
      bp.connect(wEnv);
      wEnv.connect(this.sfxGain);
      gush.start(now + 0.15);
      gush.stop(now + 1.18);
    }
  }

  /** Resonant brass Village Temple Bell (Mandir Ghanta) */
  public playTempleBell(volume = 0.22): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const fundamental = 415; // Warm bronze temple bell pitch
    const ratios = [1.0, 2.0, 2.76, 4.07, 5.42];
    const decays = [3.2, 2.4, 1.8, 1.2, 0.8];

    for (let i = 0; i < ratios.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratios[i], now);

      const env = this.ctx.createGain();
      const gainLevel = volume * (i === 0 ? 0.55 : 0.36 / (i + 0.5));
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);

      osc.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode && i < 2) {
        env.connect(this.delayNode);
      }

      osc.start(now);
      osc.stop(now + decays[i] + 0.05);
    }
  }

  /**
   * Player-triggered loud, resonant brass Temple Bell (Mandir Ghanta) SFX
   * with metallic clapper strike transient and courtyard echo.
   */
  public playTempleBellRing(volume = 0.68): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.985 + Math.random() * 0.03;
    const fundamental = 412 * pitchJitter;

    // 1. Crisp metallic brass clapper impact strike
    const strikeOsc = this.ctx.createOscillator();
    strikeOsc.type = 'triangle';
    strikeOsc.frequency.setValueAtTime(1640 * pitchJitter, now);
    strikeOsc.frequency.exponentialRampToValueAtTime(760 * pitchJitter, now + 0.055);
    const strikeGain = this.ctx.createGain();
    strikeGain.gain.setValueAtTime(0.0001, now);
    strikeGain.gain.linearRampToValueAtTime(volume * 0.42, now + 0.004);
    strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    strikeOsc.connect(strikeGain);
    strikeGain.connect(this.sfxGain);
    strikeOsc.start(now);
    strikeOsc.stop(now + 0.09);

    // 2. Rich bronze bell harmonic partials (authentic Mandir Ghanta shimmer)
    const ratios = [1.0, 2.0, 2.756, 4.07, 5.404, 6.72];
    const decays = [3.6, 2.7, 2.0, 1.35, 0.9, 0.55];

    for (let i = 0; i < ratios.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratios[i], now);

      const env = this.ctx.createGain();
      const gainLevel = volume * (i === 0 ? 0.58 : 0.36 / (i + 0.45));
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainLevel, now + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);

      osc.connect(env);
      env.connect(this.sfxGain);
      if (this.delayNode && i < 3) {
        const echoSend = this.ctx.createGain();
        echoSend.gain.value = 0.42;
        env.connect(echoSend);
        echoSend.connect(this.delayNode);
      }

      osc.start(now);
      osc.stop(now + decays[i] + 0.06);
    }
  }

  /**
   * Authentic 1995 Indian village school period bell (3 rhythmic metallic brass/iron strikes)
   */
  public playSchoolBell(volume = 0.2): void {
    if (!this.ctx || !this.ambienceGain || volume <= 0.005) return;
    const now = this.ctx.currentTime;
    const fundamental = 640; // Brighter village school ghanti pitch
    const ratios = [1.0, 2.02, 2.94, 4.18, 5.6];
    const decays = [1.65, 1.2, 0.85, 0.55, 0.35];

    for (let strike = 0; strike < 3; strike++) {
      const t0 = now + strike * 0.42;
      const strikeVol = volume * (strike === 2 ? 1.05 : 0.88);
      for (let i = 0; i < ratios.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fundamental * ratios[i], t0);

        const env = this.ctx.createGain();
        const level = strikeVol * (i === 0 ? 0.5 : 0.32 / (i + 0.4));
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(level, t0 + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);

        osc.connect(env);
        env.connect(this.ambienceGain);
        if (this.delayNode && i < 2) env.connect(this.delayNode);
        osc.start(t0);
        osc.stop(t0 + decays[i] + 0.05);
      }
    }
  }

  /**
   * Player-triggered crisp double-clang School Bell SFX under the veranda corridor
   */
  public playSchoolBellRing(volume = 0.72): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const jitter = 0.985 + Math.random() * 0.03;
    const fundamental = 635 * jitter;
    const ratios = [1.0, 2.01, 2.93, 4.16, 5.58, 7.05];
    const decays = [2.4, 1.8, 1.25, 0.85, 0.55, 0.32];

    for (let strike = 0; strike < 2; strike++) {
      const t0 = now + strike * 0.28;
      const strikeOsc = this.ctx.createOscillator();
      strikeOsc.type = 'triangle';
      strikeOsc.frequency.setValueAtTime(2180 * jitter, t0);
      strikeOsc.frequency.exponentialRampToValueAtTime(980 * jitter, t0 + 0.045);
      const strikeGain = this.ctx.createGain();
      strikeGain.gain.setValueAtTime(0.0001, t0);
      strikeGain.gain.linearRampToValueAtTime(volume * 0.36, t0 + 0.003);
      strikeGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      strikeOsc.connect(strikeGain);
      strikeGain.connect(this.sfxGain);
      strikeOsc.start(t0);
      strikeOsc.stop(t0 + 0.08);

      for (let i = 0; i < ratios.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fundamental * ratios[i], t0);
        const env = this.ctx.createGain();
        const level = volume * (strike === 0 ? 1.0 : 0.78) * (i === 0 ? 0.54 : 0.34 / (i + 0.4));
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(level, t0 + 0.005);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);

        osc.connect(env);
        env.connect(this.sfxGain);
        if (this.delayNode && i < 3) {
          const echoSend = this.ctx.createGain();
          echoSend.gain.value = 0.38;
          env.connect(echoSend);
          echoSend.connect(this.delayNode);
        }
        osc.start(t0);
        osc.stop(t0 + decays[i] + 0.06);
      }
    }
  }

  /**
   * Lively procedural schoolyard children talking, reciting, & recess chatter bursts
   */
  private playSchoolChildrenTalking(volume: number): void {
    if (!this.ctx || !this.ambienceGain || volume <= 0.004) return;
    const now = this.ctx.currentTime;
    const voiceCount = 3 + Math.floor(Math.random() * 3);

    for (let v = 0; v < voiceCount; v++) {
      const startOffset = v * (0.14 + Math.random() * 0.22);
      const syllables = 3 + Math.floor(Math.random() * 4);
      const childPitch = 285 + Math.random() * 145; // Bright children's vocal register

      for (let s = 0; s < syllables; s++) {
        const t = now + startOffset + s * (0.13 + Math.random() * 0.07);
        const dur = 0.085 + Math.random() * 0.065;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        const f0 = childPitch * (0.9 + Math.random() * 0.24);
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.exponentialRampToValueAtTime(
          f0 * (0.86 + Math.random() * 0.32),
          t + dur,
        );

        const formant = this.ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.value = 950 + Math.random() * 820;
        formant.Q.value = 3.2;

        const env = this.ctx.createGain();
        const peak = volume * (0.28 + Math.random() * 0.24);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(formant);
        formant.connect(env);
        env.connect(this.ambienceGain);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }
    }
  }

  /**
   * Nostalgic 1990s Indian Village Horn-Loudspeaker / Megaphone Announcement
   * (Panchayat / Bazaar PA chime + bandpass-filtered distant announcement cadence)
   */
  public playVillageAnnouncement(volume = 0.12): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;

    // Bandpass horn-loudspeaker tone shaper
    const hornBp = this.ctx.createBiquadFilter();
    hornBp.type = 'bandpass';
    hornBp.frequency.value = 1380;
    hornBp.Q.value = 2.1;

    const hornOut = this.ctx.createGain();
    hornOut.gain.value = volume;
    hornBp.connect(hornOut);
    hornOut.connect(this.ambienceGain);
    if (this.delayNode) {
      const echoSend = this.ctx.createGain();
      echoSend.gain.value = 0.55;
      hornOut.connect(echoSend);
      echoSend.connect(this.delayNode);
    }

    // 1. Brief nostalgic PA horn chime / attention tone ("Ding-dong!")
    const chimeNotes = [784, 988];
    for (let i = 0; i < chimeNotes.length; i++) {
      const t = now + i * 0.22;
      const chime = this.ctx.createOscillator();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(chimeNotes[i], t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.55, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      chime.connect(env);
      env.connect(hornBp);
      chime.start(t);
      chime.stop(t + 0.3);
    }

    // 2. Subtle horn static hiss during announcement
    if (this.whiteNoise) {
      const staticSrc = this.ctx.createBufferSource();
      staticSrc.buffer = this.whiteNoise;
      const sEnv = this.ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, now + 0.45);
      sEnv.gain.linearRampToValueAtTime(0.11, now + 0.55);
      sEnv.gain.setValueAtTime(0.11, now + 2.35);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.55);
      staticSrc.connect(sEnv);
      sEnv.connect(hornBp);
      staticSrc.start(now + 0.45);
      staticSrc.stop(now + 2.58);
    }

    // 3. Muffled distant loudspeaker speech cadence (warm village PA rhythm)
    let t = now + 0.55;
    const phrasePitches = [185, 205, 195, 220, 190, 0, 200, 215, 180, 172];
    for (let i = 0; i < phrasePitches.length; i++) {
      const p = phrasePitches[i];
      if (p === 0) {
        t += 0.22;
        continue;
      }
      const dur = 0.14 + (i % 3) * 0.035;
      const voice = this.ctx.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(p, t);
      voice.frequency.linearRampToValueAtTime(p * 1.08, t + dur * 0.5);
      voice.frequency.linearRampToValueAtTime(p * 0.94, t + dur);

      const vEnv = this.ctx.createGain();
      vEnv.gain.setValueAtTime(0.0001, t);
      vEnv.gain.linearRampToValueAtTime(0.35, t + 0.025);
      vEnv.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      voice.connect(vEnv);
      vEnv.connect(hornBp);
      voice.start(t);
      voice.stop(t + dur + 0.02);
      t += dur + 0.035;
    }
  }

  // ---------------------------------------------------------------------------
  // Level 4 Old Market Atmospheric Sounds (Bazaar Chatter & Vendor Calls)
  // ---------------------------------------------------------------------------
  private playMarketChatter(volume: number): void {
    if (!this.ctx || !this.ambienceGain || volume < 0.005) return;
    const now = this.ctx.currentTime;
    const voices = 2 + Math.floor(Math.random() * 2);

    for (let v = 0; v < voices; v++) {
      let t = now + v * (0.16 + Math.random() * 0.24);
      const basePitch = 140 + Math.random() * 145;
      const syllables = 4 + Math.floor(Math.random() * 4);

      for (let i = 0; i < syllables; i++) {
        const dur = 0.08 + Math.random() * 0.08;
        const osc = this.ctx.createOscillator();
        osc.type = v % 2 === 0 ? 'triangle' : 'sawtooth';
        const p = basePitch * (0.9 + Math.random() * 0.22);
        osc.frequency.setValueAtTime(p, t);
        osc.frequency.linearRampToValueAtTime(p * (0.96 + Math.random() * 0.12), t + dur);

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 540 + Math.random() * 480;
        bp.Q.value = 2.6;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(volume * 0.55, t + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(bp);
        bp.connect(env);
        env.connect(this.ambienceGain);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur + 0.04 + Math.random() * 0.05;
      }
    }
  }

  /** Melodic 1990s Indian shopkeeper / sabzi-vendor call cadence to passing shoppers */
  private playMarketVendorCall(volume: number): void {
    if (!this.ctx || !this.ambienceGain || volume < 0.005) return;
    const now = this.ctx.currentTime;

    // Characteristic sing-song 4-syllable Indian market hawker contour (e.g. "Taaza sabzi le lo!")
    const base = 175 + Math.random() * 55;
    const ratios = Math.random() < 0.5 ? [1.0, 1.18, 1.32, 1.12] : [1.15, 1.34, 1.24, 0.96];
    const durs = [0.16, 0.14, 0.24, 0.34];
    let t = now;

    for (let i = 0; i < ratios.length; i++) {
      const dur = durs[i];
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const fStart = base * ratios[i];
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.linearRampToValueAtTime(
        fStart * (i === ratios.length - 1 ? 0.88 : 1.07),
        t + dur,
      );

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(860 + i * 110, t);
      formant.Q.value = 3.2;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1750;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume * (i === 2 ? 1.1 : 0.85), t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(formant);
      formant.connect(lp);
      lp.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode) env.connect(this.delayNode);

      osc.start(t);
      osc.stop(t + dur + 0.04);
      t += dur + 0.055;
    }
  }

  /** Subtle brass weighing-scale pan / stainless-steel chai cup clink */
  private playBazaarClink(volume: number): void {
    if (!this.ctx || !this.ambienceGain || volume < 0.004) return;
    const now = this.ctx.currentTime;
    const strikes = Math.random() < 0.5 ? 2 : 3;

    for (let i = 0; i < strikes; i++) {
      const t = now + i * (0.11 + Math.random() * 0.06);
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2100 + Math.random() * 680, t);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

      osc.connect(env);
      env.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  // ---------------------------------------------------------------------------
  // Level 6 Haunted Haveli Atmospheric Sounds (Wind, Creaking Doors & Wood Floors)
  // ---------------------------------------------------------------------------
  private playHaveliWindGust(volume: number): void {
    if (!this.ctx || !this.ambienceGain || !this.pinkNoise) return;
    const now = this.ctx.currentTime;
    const dur = 3.6 + Math.random() * 2.2;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const startFreq = 260 + Math.random() * 120;
    bp.frequency.setValueAtTime(startFreq, now);
    bp.frequency.exponentialRampToValueAtTime(startFreq * 1.95, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(startFreq * 0.85, now + dur);
    bp.Q.value = 3.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + dur * 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    src.start(now, Math.random() * 1.5, dur + 0.08);
    src.stop(now + dur + 0.1);
  }

  private playHaveliDoorCreak(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const dur = 0.85 + Math.random() * 0.55;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 185 + Math.random() * 95;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + dur * 0.42);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + dur);

    // Subtle hinge stick-slip modulation
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 18 + Math.random() * 10;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 14;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720 + Math.random() * 260;
    bp.Q.value = 5.5;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.14);
    env.gain.linearRampToValueAtTime(volume * 0.65, now + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    if (this.delayNode) env.connect(this.delayNode);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  private playHaveliWoodCreak(volume: number, dest?: AudioNode | null): void {
    if (!this.ctx) return;
    const out = dest ?? this.ambienceGain;
    if (!out) return;
    const now = this.ctx.currentTime;
    const dur = 0.24 + Math.random() * 0.18;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const p = 135 + Math.random() * 75;
    osc.frequency.setValueAtTime(p, now);
    osc.frequency.exponentialRampToValueAtTime(p * 1.32, now + dur * 0.5);
    osc.frequency.exponentialRampToValueAtTime(p * 0.78, now + dur);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 460;
    bp.Q.value = 4.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(bp);
    bp.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  /**
   * Spooky Skeleton Vampire apparition sound for Bhutiya Haveli (Level 6):
   * chilling spectral draft, hollow gothic resonance, and eerie echoing vampire laugh.
   */
  public playVampireAppearSound(distanceToCamera: number): void {
    if (
      !this.unlocked ||
      !this.ctx ||
      !this.ambienceGain ||
      this.settings.muted ||
      this.activeLevelId !== 6
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const prox = Math.max(0.28, proximityGain(distanceToCamera, 9, 52));
    const baseVol = 0.22 * prox;

    // 1. Cold spectral mist whoosh as the vampire materializes
    if (this.pinkNoise) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.pinkNoise;
      noise.loop = true;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(220, now);
      bp.frequency.exponentialRampToValueAtTime(920, now + 0.75);
      bp.frequency.exponentialRampToValueAtTime(280, now + 2.1);
      bp.Q.value = 2.6;

      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(baseVol * 0.75, now + 0.45);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      noise.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.ambienceGain);
      if (this.delayNode) nEnv.connect(this.delayNode);
      noise.start(now, Math.random() * 1.2, 2.3);
      noise.stop(now + 2.35);
    }

    // 2. Haunting gothic minor-second bowed chord swell (low eerie tension)
    for (const freq of [110, 116.54, 220]) {
      const drone = this.ctx.createOscillator();
      drone.type = 'triangle';
      drone.frequency.setValueAtTime(freq, now);
      drone.frequency.linearRampToValueAtTime(freq * 0.96, now + 2.2);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 540;

      const dEnv = this.ctx.createGain();
      dEnv.gain.setValueAtTime(0.0001, now);
      dEnv.gain.linearRampToValueAtTime(baseVol * 0.24, now + 0.55);
      dEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

      drone.connect(lp);
      lp.connect(dEnv);
      dEnv.connect(this.ambienceGain);
      drone.start(now);
      drone.stop(now + 2.35);
    }

    // 3. Creepy hollow echoing skeleton vampire laugh ("Haa-ha-ha-ha-haa...")
    const laughSyllables = [
      { offset: 0.32, pitch: 238, dur: 0.28, amp: 0.85 },
      { offset: 0.64, pitch: 218, dur: 0.24, amp: 1.0 },
      { offset: 0.92, pitch: 196, dur: 0.22, amp: 0.95 },
      { offset: 1.18, pitch: 174, dur: 0.24, amp: 0.85 },
      { offset: 1.46, pitch: 148, dur: 0.42, amp: 0.72 },
    ];

    for (const syl of laughSyllables) {
      const t0 = now + syl.offset;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(syl.pitch * 1.06, t0);
      osc.frequency.exponentialRampToValueAtTime(syl.pitch * 0.84, t0 + syl.dur);

      // Sinister skeletal vocal tremble (LFO vibrato)
      const vib = this.ctx.createOscillator();
      vib.type = 'sine';
      vib.frequency.value = 11.5;
      const vibGain = this.ctx.createGain();
      vibGain.gain.value = 9.5;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      // Dual formant bandpass filters for hollow raspy vampire voice timbre
      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 560;
      f1.Q.value = 4.6;

      const f2 = this.ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1380;
      f2.Q.value = 5.2;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(baseVol * 0.65 * syl.amp, t0 + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + syl.dur);

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(env);
      f2.connect(env);
      env.connect(this.ambienceGain);
      if (this.delayNode) env.connect(this.delayNode);

      osc.start(t0);
      vib.start(t0);
      osc.stop(t0 + syl.dur + 0.05);
      vib.stop(t0 + syl.dur + 0.05);
    }
  }

  /** Mysterious smoky fade-out whoosh when the Skeleton Vampire disappears in Bhutiya Haveli */
  public playVampireDisappearSound(distanceToCamera: number): void {
    if (
      !this.unlocked ||
      !this.ctx ||
      !this.ambienceGain ||
      !this.pinkNoise ||
      this.settings.muted ||
      this.activeLevelId !== 6
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const prox = Math.max(0.24, proximityGain(distanceToCamera, 9, 52));
    const vol = 0.16 * prox;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoise;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 1.35);
    bp.Q.value = 3.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.ambienceGain);
    if (this.delayNode) env.connect(this.delayNode);

    src.start(now, Math.random() * 1.4, 1.5);
    src.stop(now + 1.55);
  }

  // ---------------------------------------------------------------------------
  // 2. Realistic Environment-Specific Footsteps, Jumps, Landings & Multiplayer Audio
  // ---------------------------------------------------------------------------
  private canPlayStepVoice(isRemote: boolean): boolean {
    if (!this.ctx || !this.sfxGain || this.settings.muted || this.settings.sfxVolume <= 0.001) {
      return false;
    }
    const now = this.ctx.currentTime;
    // Prune step timestamps older than 120ms
    while (this.recentStepTimes.length > 0 && now - this.recentStepTimes[0] > 0.12) {
      this.recentStepTimes.shift();
    }
    if (isRemote) {
      // Prevent simultaneous remote footsteps from overlapping or glitching on Android
      if (now - this.lastRemoteStepAt < 0.048) return false;
      if (this.recentStepTimes.length >= 4) return false;
      this.lastRemoteStepAt = now;
    } else {
      // Local player always gets priority, capped only against extreme frame spikes
      if (this.recentStepTimes.length >= 6) return false;
    }
    this.recentStepTimes.push(now);
    return true;
  }

  private updateFootsteps(
    dt: number,
    animState: CharacterAnimState,
    moveSpeed: number,
    env: FootstepEnvironment,
  ): void {
    const isMoving =
      moveSpeed >= 0.18 &&
      (animState === 'walk' || animState === 'run' || animState === 'sneak');

    // Stop footsteps immediately the moment the player stops moving or leaves the ground
    if (!isMoving) {
      this.localWasMoving = false;
      this.footstepTimer = 0.055;
      return;
    }

    if (!this.localWasMoving) {
      this.localWasMoving = true;
      // Short responsive lead-in so first step feels crisp without double-triggering
      this.footstepTimer = Math.min(this.footstepTimer, 0.065);
    }

    this.footstepTimer -= dt;
    if (this.footstepTimer > 0) return;

    this.stepToggle = !this.stepToggle;
    const mode: 'walk' | 'run' | 'sneak' =
      animState === 'run'
        ? 'run'
        : animState === 'sneak'
          ? 'sneak'
          : 'walk';
    this.footstepTimer = computeStepIntervalSeconds(mode, moveSpeed);
    this.playSurfaceFootstep(mode, this.stepToggle, env, 1.0, false);
  }

  private updateNearbyActorAudio(
    dt: number,
    listenerX: number,
    listenerY: number,
    listenerZ: number,
    nearbyActors: NearbyAudioActor[],
    resolveSurface: (x: number, y: number, z: number) => FootstepEnvironment,
  ): void {
    if (
      !this.ctx ||
      !this.sfxGain ||
      this.settings.muted ||
      this.settings.sfxVolume <= 0.001
    ) {
      return;
    }

    const activeIds = new Set<string>();
    const audibleCandidates: Array<{ actor: NearbyAudioActor; dist: number }> = [];

    for (let i = 0; i < nearbyActors.length; i++) {
      const a = nearbyActors[i];
      activeIds.add(a.id);
      const dist = Math.hypot(
        a.x - listenerX,
        (a.y - listenerY) * 1.4,
        a.z - listenerZ,
      );
      if (dist < REMOTE_FOOTSTEP_MAX_DISTANCE) {
        audibleCandidates.push({ actor: a, dist });
      } else {
        const existing = this.remoteFootsteps.get(a.id);
        if (existing) {
          existing.wasGrounded = a.grounded;
          existing.lastY = a.y;
          existing.timer = 0.08;
        }
      }
    }

    // Prune players who left the room or were caught
    for (const id of this.remoteFootsteps.keys()) {
      if (!activeIds.has(id)) {
        this.remoteFootsteps.delete(id);
      }
    }

    if (audibleCandidates.length === 0) return;

    // Prioritize closest 4 nearby players for clean Android performance
    if (audibleCandidates.length > 4) {
      audibleCandidates.sort((a, b) => a.dist - b.dist);
      audibleCandidates.length = 4;
    }

    const now = this.ctx.currentTime;
    for (let i = 0; i < audibleCandidates.length; i++) {
      const { actor, dist } = audibleCandidates[i];
      const gainScale = computeFootstepDistanceGain(dist);
      if (gainScale <= 0.025) continue;

      let tracker = this.remoteFootsteps.get(actor.id);
      if (!tracker) {
        tracker = {
          timer: 0.06 + (i % 3) * 0.04,
          alt: i % 2 === 0,
          wasGrounded: actor.grounded,
          lastY: actor.y,
          lastPlayedAt: 0,
        };
        this.remoteFootsteps.set(actor.id, tracker);
      }

      // Detect remote jump takeoff and landing from synced vertical state (zero extra packets)
      if (tracker.wasGrounded && !actor.grounded && actor.animState === 'jump') {
        const env = resolveSurface(actor.x, actor.y, actor.z);
        this.playJump(env, gainScale * 0.82, true);
      } else if (!tracker.wasGrounded && actor.grounded) {
        const dropHeight = Math.max(0, tracker.lastY - actor.y);
        const estimatedImpact = Math.min(11, 4.2 + dropHeight * 2.4);
        const env = resolveSurface(actor.x, actor.y, actor.z);
        this.playLand(env, estimatedImpact, gainScale * 0.88, true);
      }
      tracker.wasGrounded = actor.grounded;
      tracker.lastY = actor.y;

      const isMoving =
        actor.grounded &&
        actor.moveSpeed >= 0.22 &&
        (actor.animState === 'walk' ||
          actor.animState === 'run' ||
          actor.animState === 'sneak');

      if (!isMoving) {
        tracker.timer = 0.07;
        continue;
      }

      tracker.timer -= dt;
      if (tracker.timer > 0) continue;

      // Per-actor minimum cadence guard prevents duplicate rapid-fire steps
      if (now - tracker.lastPlayedAt < 0.21) {
        tracker.timer = 0.05;
        continue;
      }

      const mode: 'walk' | 'run' | 'sneak' =
        actor.animState === 'run' || actor.moveSpeed > 3.6
          ? 'run'
          : actor.animState === 'sneak'
            ? 'sneak'
            : 'walk';
      tracker.timer = computeStepIntervalSeconds(mode, actor.moveSpeed);
      tracker.alt = !tracker.alt;
      tracker.lastPlayedAt = now;

      const env = resolveSurface(actor.x, actor.y, actor.z);
      this.playSurfaceFootstep(mode, tracker.alt, env, gainScale, true);
    }
  }

  private routeIndoorEcho(
    sourceNode: AudioNode,
    echoLevel: number,
    isHaveli = false,
  ): void {
    if (!this.ctx || echoLevel <= 0.02 || !this.indoorDelayNode) return;
    const send = this.ctx.createGain();
    send.gain.value = Math.min(0.65, echoLevel);
    sourceNode.connect(send);
    send.connect(this.indoorDelayNode);

    // Subtle longer gothic reflection inside Bhutiya Haveli halls (still gated by sfxVolume/mute)
    if (isHaveli && this.delayNode && this.settings.sfxVolume > 0.01 && !this.settings.muted) {
      const hallSend = this.ctx.createGain();
      hallSend.gain.value = 0.16 * this.settings.sfxVolume;
      sourceNode.connect(hallSend);
      hallSend.connect(this.delayNode);
    }
  }

  public playSurfaceFootstep(
    mode: 'walk' | 'run' | 'sneak',
    alt: boolean,
    env: FootstepEnvironment,
    volumeScale = 1.0,
    isRemote = false,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.pinkNoise || !this.whiteNoise) return;
    if (volumeScale <= 0.02) return;
    if (!this.canPlayStepVoice(isRemote)) return;

    const now = this.ctx.currentTime;
    const pitchJitter = (alt ? 1.055 : 0.945) * (0.97 + Math.random() * 0.06);
    const modeAmp =
      mode === 'run' ? 1.0 : mode === 'sneak' ? 0.34 : 0.66;
    const amp = modeAmp * Math.min(1.0, volumeScale);
    const surface = env.surface;

    // Master output node for this single step (allows clean echo send + balanced leveling)
    const stepBus = this.ctx.createGain();
    stepBus.gain.value = 1.0;
    stepBus.connect(this.sfxGain);

    const effectiveEcho =
      mode === 'sneak' ? env.echoLevel * 0.35 : env.echoLevel;
    if (effectiveEcho > 0.03) {
      this.routeIndoorEcho(
        stepBus,
        effectiveEcho,
        surface === 'haveli_interior',
      );
    }

    if (surface === 'grass') {
      // Soft natural grass swish + muffled cushioned earth body
      const swish = this.ctx.createBufferSource();
      swish.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((mode === 'run' ? 3150 : 2550) * pitchJitter, now);
      bp.frequency.exponentialRampToValueAtTime(1650 * pitchJitter, now + 0.085);
      bp.Q.value = 1.35;
      const sEnv = this.ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, now);
      sEnv.gain.linearRampToValueAtTime(0.16 * amp, now + 0.018);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + (mode === 'run' ? 0.11 : 0.095));
      swish.connect(bp);
      bp.connect(sEnv);
      sEnv.connect(stepBus);
      swish.start(now, Math.random() * 1.4, 0.13);

      const earth = this.ctx.createOscillator();
      earth.type = 'sine';
      earth.frequency.setValueAtTime(86 * pitchJitter, now);
      earth.frequency.exponentialRampToValueAtTime(44, now + 0.06);
      const eEnv = this.ctx.createGain();
      eEnv.gain.setValueAtTime(0.0001, now);
      eEnv.gain.linearRampToValueAtTime(0.1 * amp, now + 0.008);
      eEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      earth.connect(eEnv);
      eEnv.connect(stepBus);
      earth.start(now);
      earth.stop(now + 0.08);
      return;
    }

    if (surface === 'water') {
      // Subtle shallow water splash + tiny liquid droplet shimmer
      const splash = this.ctx.createBufferSource();
      splash.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1050 * pitchJitter, now);
      bp.frequency.exponentialRampToValueAtTime((mode === 'run' ? 3100 : 2350) * pitchJitter, now + 0.07);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.15);
      bp.Q.value = 1.6;
      const wEnv = this.ctx.createGain();
      wEnv.gain.setValueAtTime(0.0001, now);
      wEnv.gain.linearRampToValueAtTime(0.22 * amp, now + 0.014);
      wEnv.gain.exponentialRampToValueAtTime(0.0001, now + (mode === 'run' ? 0.17 : 0.13));
      splash.connect(bp);
      bp.connect(wEnv);
      wEnv.connect(stepBus);
      splash.start(now, Math.random() * 1.3, 0.19);

      // Soft droplet plip
      const drop = this.ctx.createOscillator();
      drop.type = 'sine';
      const dropFreq = (920 + Math.random() * 520) * pitchJitter;
      drop.frequency.setValueAtTime(dropFreq * 0.72, now + 0.022);
      drop.frequency.exponentialRampToValueAtTime(dropFreq * 1.25, now + 0.062);
      const dEnv = this.ctx.createGain();
      dEnv.gain.setValueAtTime(0.0001, now + 0.02);
      dEnv.gain.linearRampToValueAtTime(0.065 * amp, now + 0.032);
      dEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      drop.connect(dEnv);
      dEnv.connect(stepBus);
      drop.start(now + 0.02);
      drop.stop(now + 0.085);
      return;
    }

    if (surface === 'wood') {
      // Hollow resonant wooden plank step + natural subtle creak
      const knock = this.ctx.createOscillator();
      knock.type = 'triangle';
      knock.frequency.setValueAtTime((mode === 'run' ? 172 : 142) * pitchJitter, now);
      knock.frequency.exponentialRampToValueAtTime(64, now + 0.075);
      const kEnv = this.ctx.createGain();
      kEnv.gain.setValueAtTime(0.0001, now);
      kEnv.gain.linearRampToValueAtTime(0.24 * amp, now + 0.005);
      kEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      knock.connect(kEnv);
      kEnv.connect(stepBus);
      knock.start(now);
      knock.stop(now + 0.1);

      // Dry wooden plank slap texture
      const grain = this.ctx.createBufferSource();
      grain.buffer = this.pinkNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(780 * pitchJitter, now);
      bp.Q.value = 2.4;
      const gEnv = this.ctx.createGain();
      gEnv.gain.setValueAtTime(0.0001, now);
      gEnv.gain.linearRampToValueAtTime(0.18 * amp, now + 0.006);
      gEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      grain.connect(bp);
      bp.connect(gEnv);
      gEnv.connect(stepBus);
      grain.start(now, Math.random() * 1.4, 0.085);

      // Subtle authentic wooden board creak
      if (mode !== 'sneak') {
        const creakChance =
          this.activeLevelId === 6 ? 0.34 : mode === 'run' ? 0.24 : 0.18;
        if (Math.random() < creakChance) {
          this.playHaveliWoodCreak(0.085 * amp, stepBus);
        }
      }
      return;
    }

    if (
      surface === 'stone' ||
      surface === 'temple_steps' ||
      surface === 'school_corridor'
    ) {
      // Crisp hard mineral / terrazzo sole tap + tight solid body
      const isTemple = surface === 'temple_steps';
      const isCorridor = surface === 'school_corridor';

      const tap = this.ctx.createBufferSource();
      tap.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const tapFreq = isTemple ? 2750 : isCorridor ? 2350 : 2150;
      bp.frequency.setValueAtTime(tapFreq * pitchJitter, now);
      bp.Q.value = isTemple ? 2.4 : 1.9;
      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime((isCorridor ? 0.2 : 0.21) * amp, now + 0.004);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + (mode === 'run' ? 0.058 : 0.048));
      tap.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(stepBus);
      tap.start(now, Math.random() * 1.4, 0.075);

      const body = this.ctx.createOscillator();
      body.type = isTemple ? 'triangle' : 'sine';
      const bodyStart = isTemple ? 235 : isCorridor ? 195 : 182;
      body.frequency.setValueAtTime(bodyStart * pitchJitter, now);
      body.frequency.exponentialRampToValueAtTime(isTemple ? 88 : 68, now + 0.052);
      const bEnv = this.ctx.createGain();
      bEnv.gain.setValueAtTime(0.0001, now);
      bEnv.gain.linearRampToValueAtTime(0.18 * amp, now + 0.004);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
      body.connect(bEnv);
      bEnv.connect(stepBus);
      body.start(now);
      body.stop(now + 0.072);
      return;
    }

    if (surface === 'haveli_interior') {
      // Eerie cold hollow Haveli indoor step + dusty stone grit + occasional antique creak
      const grit = this.ctx.createBufferSource();
      grit.buffer = this.pinkNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((mode === 'run' ? 1460 : 1120) * pitchJitter, now);
      bp.Q.value = 1.9;
      const gEnv = this.ctx.createGain();
      gEnv.gain.setValueAtTime(0.0001, now);
      gEnv.gain.linearRampToValueAtTime(0.21 * amp, now + 0.008);
      gEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      grit.connect(bp);
      bp.connect(gEnv);
      gEnv.connect(stepBus);
      grit.start(now, Math.random() * 1.5, 0.11);

      const hollow = this.ctx.createOscillator();
      hollow.type = 'triangle';
      hollow.frequency.setValueAtTime((mode === 'run' ? 148 : 118) * pitchJitter, now);
      hollow.frequency.exponentialRampToValueAtTime(52, now + 0.078);
      const hEnv = this.ctx.createGain();
      hEnv.gain.setValueAtTime(0.0001, now);
      hEnv.gain.linearRampToValueAtTime(0.2 * amp, now + 0.006);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.088);
      hollow.connect(hEnv);
      hEnv.connect(stepBus);
      hollow.start(now);
      hollow.stop(now + 0.1);

      if (mode !== 'sneak' && Math.random() < 0.14) {
        this.playHaveliWoodCreak(0.065 * amp, stepBus);
      }
      return;
    }

    // Default: 'dirt' — Soft dusty village road footsteps
    const dust = this.ctx.createBufferSource();
    dust.buffer = this.pinkNoise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((mode === 'run' ? 1520 : 1080) * pitchJitter, now);
    filter.Q.value = 1.3;
    const nEnv = this.ctx.createGain();
    nEnv.gain.setValueAtTime(0.0001, now);
    nEnv.gain.linearRampToValueAtTime(0.22 * amp, now + 0.011);
    nEnv.gain.exponentialRampToValueAtTime(0.0001, now + (mode === 'run' ? 0.092 : 0.078));
    dust.connect(filter);
    filter.connect(nEnv);
    nEnv.connect(stepBus);
    dust.start(now, Math.random() * 1.5, 0.11);

    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime((mode === 'run' ? 124 : 96) * pitchJitter, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.065);
    const tEnv = this.ctx.createGain();
    tEnv.gain.setValueAtTime(0.0001, now);
    tEnv.gain.linearRampToValueAtTime(0.17 * amp, now + 0.007);
    tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.076);
    thump.connect(tEnv);
    tEnv.connect(stepBus);
    thump.start(now);
    thump.stop(now + 0.088);
  }

  /** Natural surface-aware takeoff sound when jumping */
  public playJump(
    env: FootstepEnvironment,
    volumeScale = 1.0,
    isRemote = false,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.pinkNoise) return;
    if (volumeScale <= 0.03) return;
    if (!this.canPlayStepVoice(isRemote)) return;

    const now = this.ctx.currentTime;
    const amp = Math.min(1.0, volumeScale);

    // 1. Light upward cloth & air push-off swoosh
    const whoosh = this.ctx.createBufferSource();
    whoosh.buffer = this.pinkNoise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1480, now + 0.11);
    bp.Q.value = 1.4;
    const wEnv = this.ctx.createGain();
    wEnv.gain.setValueAtTime(0.0001, now);
    wEnv.gain.linearRampToValueAtTime(0.14 * amp, now + 0.02);
    wEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    whoosh.connect(bp);
    bp.connect(wEnv);
    wEnv.connect(this.sfxGain);
    whoosh.start(now, Math.random() * 1.2, 0.15);

    // 2. Subtle surface push-off impulse (water splash / wood tap / stone push)
    const push = this.ctx.createOscillator();
    push.type = env.surface === 'wood' ? 'triangle' : 'sine';
    const baseF =
      env.surface === 'stone' || env.surface === 'temple_steps'
        ? 165
        : env.surface === 'wood'
          ? 140
          : 112;
    push.frequency.setValueAtTime(baseF, now);
    push.frequency.exponentialRampToValueAtTime(baseF * 1.45, now + 0.065);
    const pEnv = this.ctx.createGain();
    pEnv.gain.setValueAtTime(0.0001, now);
    pEnv.gain.linearRampToValueAtTime(0.11 * amp, now + 0.008);
    pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    push.connect(pEnv);
    pEnv.connect(this.sfxGain);
    push.start(now);
    push.stop(now + 0.095);
  }

  /** Weighted surface-aware landing sound scaled by fall impact speed */
  public playLand(
    env: FootstepEnvironment,
    impactSpeed: number,
    volumeScale = 1.0,
    isRemote = false,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.pinkNoise || !this.whiteNoise) return;
    if (volumeScale <= 0.03) return;
    if (!this.canPlayStepVoice(isRemote)) return;

    const now = this.ctx.currentTime;
    const intensity = Math.max(0.45, Math.min(1.15, impactSpeed / 7.5));
    const amp = intensity * Math.min(1.0, volumeScale);

    const landBus = this.ctx.createGain();
    landBus.gain.value = 1.0;
    landBus.connect(this.sfxGain);
    if (env.echoLevel > 0.03) {
      this.routeIndoorEcho(
        landBus,
        Math.min(0.65, env.echoLevel * 1.15),
        env.surface === 'haveli_interior',
      );
    }

    // Double-foot staggered impact (0ms & 28ms) feels much more physical than a single thump
    const offsets = [0, 0.028];
    for (let i = 0; i < offsets.length; i++) {
      const t = now + offsets[i];
      const footAmp = i === 0 ? amp : amp * 0.62;

      const thump = this.ctx.createOscillator();
      thump.type = env.surface === 'wood' ? 'triangle' : 'sine';
      const f0 =
        env.surface === 'stone' ||
        env.surface === 'temple_steps' ||
        env.surface === 'school_corridor'
          ? 168
          : env.surface === 'wood'
            ? 148
            : env.surface === 'grass'
              ? 88
              : 112;
      thump.frequency.setValueAtTime(f0 * (i === 0 ? 1.0 : 0.91), t);
      thump.frequency.exponentialRampToValueAtTime(42, t + 0.095);
      const tEnv = this.ctx.createGain();
      tEnv.gain.setValueAtTime(0.0001, t);
      tEnv.gain.linearRampToValueAtTime(0.24 * footAmp, t + 0.006);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      thump.connect(tEnv);
      tEnv.connect(landBus);
      thump.start(t);
      thump.stop(t + 0.125);
    }

    // Surface landing texture burst
    const tex = this.ctx.createBufferSource();
    tex.buffer =
      env.surface === 'water' ||
      env.surface === 'grass' ||
      env.surface === 'stone' ||
      env.surface === 'temple_steps'
        ? this.whiteNoise
        : this.pinkNoise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    if (env.surface === 'water') {
      bp.frequency.setValueAtTime(980, now);
      bp.frequency.exponentialRampToValueAtTime(2950, now + 0.08);
      bp.frequency.exponentialRampToValueAtTime(860, now + 0.22);
      bp.Q.value = 1.4;
    } else if (env.surface === 'grass') {
      bp.frequency.setValueAtTime(2650, now);
      bp.Q.value = 1.25;
    } else if (
      env.surface === 'stone' ||
      env.surface === 'temple_steps' ||
      env.surface === 'school_corridor'
    ) {
      bp.frequency.setValueAtTime(2150, now);
      bp.Q.value = 1.8;
    } else {
      bp.frequency.setValueAtTime(1080, now);
      bp.Q.value = 1.3;
    }
    const nDur = env.surface === 'water' ? 0.24 : 0.12;
    const nEnv = this.ctx.createGain();
    nEnv.gain.setValueAtTime(0.0001, now);
    nEnv.gain.linearRampToValueAtTime(
      (env.surface === 'water' ? 0.28 : 0.22) * amp,
      now + 0.01,
    );
    nEnv.gain.exponentialRampToValueAtTime(0.0001, now + nDur);
    tex.connect(bp);
    bp.connect(nEnv);
    nEnv.connect(landBus);
    tex.start(now, Math.random() * 1.2, nDur + 0.03);

    if (
      (env.surface === 'wood' || env.surface === 'haveli_interior') &&
      intensity > 0.65
    ) {
      this.playHaveliWoodCreak(0.11 * amp, landBus);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Gameplay SFX: Hiding, Seeking, Tagging & Game Winning
  // ---------------------------------------------------------------------------
  public playHide(isHiding: boolean): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain || !this.pinkNoise) {
      return;
    }
    const now = this.ctx.currentTime;

    // Soft cotton cloth rustle
    const rustle = this.ctx.createBufferSource();
    rustle.buffer = this.pinkNoise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isHiding ? 1150 : 780, now);
    bp.frequency.exponentialRampToValueAtTime(isHiding ? 620 : 1450, now + 0.16);
    bp.Q.value = 1.6;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    rustle.connect(bp);
    bp.connect(env);
    env.connect(this.sfxGain);
    rustle.start(now, Math.random() * 1.2, 0.22);

    // Subtle tonal settle cue
    const cue = this.ctx.createOscillator();
    cue.type = 'sine';
    cue.frequency.setValueAtTime(isHiding ? 320 : 240, now);
    cue.frequency.exponentialRampToValueAtTime(isHiding ? 185 : 370, now + 0.13);
    const cEnv = this.ctx.createGain();
    cEnv.gain.setValueAtTime(0.0001, now);
    cEnv.gain.linearRampToValueAtTime(0.09, now + 0.015);
    cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    cue.connect(cEnv);
    cEnv.connect(this.sfxGain);
    cue.start(now);
    cue.stop(now + 0.17);
  }

  public playCountdownTick(secondsLeft: number): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const base = secondsLeft <= 1 ? 520 : 390;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.11);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Warm bamboo wood-tap sound for Main Menu navigation & unlocks Web Audio */
  public playUiClick(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.055);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playSeekStart(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [440, 587.33, 739.99];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.24, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  public playSeekerAlert(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Dramatic quick village dhol-thump + rising alert string
    const notes = [293.66, 369.99];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      osc.frequency.exponentialRampToValueAtTime(notes[i] * 1.07, t + 0.13);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    }
  }

  /** Dramatic steam train whistle blast + metallic bumper impact when struck by a moving train */
  public playTrainHit(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Heavy metallic bumper thud
    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(155, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.28);
    const thudEnv = this.ctx.createGain();
    thudEnv.gain.setValueAtTime(0.0001, now);
    thudEnv.gain.linearRampToValueAtTime(0.55, now + 0.012);
    thudEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    thud.connect(thudEnv);
    thudEnv.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.36);

    // 2. Classic two-tone Indian steam locomotive warning whistle
    const whistleFreqs = [493.88, 622.25]; // B4 + D#5 harmonic chime
    for (const freq of whistleFreqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.02);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, now + 0.65);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1850;
      lp.Q.value = 1.6;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.02);
      env.gain.linearRampToValueAtTime(0.24, now + 0.06);
      env.gain.setValueAtTime(0.22, now + 0.42);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      osc.connect(lp);
      lp.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + 0.02);
      osc.stop(now + 0.74);
    }

    // 3. Also trigger the playful "out" chime slightly delayed
    this.playTagCaught();
  }

  /** Playful "Dhappa!" hand-tag slap + funny cartoon caught boing & dizzy star chimes */
  public playTagCaught(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Crisp playful slap pop
    if (this.whiteNoise) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 1.4;
      const sEnv = this.ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, now);
      sEnv.gain.linearRampToValueAtTime(0.45, now + 0.006);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      slap.connect(bp);
      bp.connect(sEnv);
      sEnv.connect(this.sfxGain);
      slap.start(now, 0, 0.1);
    }

    // 2. Funny elastic boing-whistle matching the surprised jump & wobble animation
    const boing = this.ctx.createOscillator();
    boing.type = 'sine';
    boing.frequency.setValueAtTime(280, now + 0.03);
    boing.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    boing.frequency.exponentialRampToValueAtTime(340, now + 0.34);
    boing.frequency.exponentialRampToValueAtTime(520, now + 0.48);

    const bEnv = this.ctx.createGain();
    bEnv.gain.setValueAtTime(0.0001, now + 0.03);
    bEnv.gain.linearRampToValueAtTime(0.32, now + 0.05);
    bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    boing.connect(bEnv);
    bEnv.connect(this.sfxGain);
    boing.start(now + 0.03);
    boing.stop(now + 0.56);

    // 3. Orbiting dizzy-star sparkle notes
    const stars = [880, 1174.66, 987.77, 1318.51];
    for (let i = 0; i < stars.length; i++) {
      const t = now + 0.25 + i * 0.11;
      const star = this.ctx.createOscillator();
      star.type = 'triangle';
      star.frequency.setValueAtTime(stars[i], t);
      const stEnv = this.ctx.createGain();
      stEnv.gain.setValueAtTime(0.0001, t);
      stEnv.gain.linearRampToValueAtTime(0.14, t + 0.01);
      stEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      star.connect(stEnv);
      stEnv.connect(this.sfxGain);
      star.start(t);
      star.stop(t + 0.2);
    }
  }

  /** Playful comedic slap pop when one hider slaps another nearby hider */
  public playHiderSlap(): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Crisp hand-clap / slap transient
    if (this.whiteNoise) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, now);
      bp.frequency.exponentialRampToValueAtTime(950, now + 0.085);
      bp.Q.value = 1.25;
      const sEnv = this.ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, now);
      sEnv.gain.linearRampToValueAtTime(0.52, now + 0.004);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      slap.connect(bp);
      bp.connect(sEnv);
      sEnv.connect(this.sfxGain);
      slap.start(now, Math.random() * 0.8, 0.11);
    }

    // 2. Quick playful "thwack-pop" pitch drop
    const pop = this.ctx.createOscillator();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(340, now);
    pop.frequency.exponentialRampToValueAtTime(145, now + 0.09);
    const pEnv = this.ctx.createGain();
    pEnv.gain.setValueAtTime(0.0001, now);
    pEnv.gain.linearRampToValueAtTime(0.28, now + 0.006);
    pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    pop.connect(pEnv);
    pEnv.connect(this.sfxGain);
    pop.start(now);
    pop.stop(now + 0.12);
  }

  /** Celebratory 1990s Indian bansuri + brass chime victory fanfare (or gentle defeat cadence) */
  public playMatchEnd(playerWon: boolean): void {
    if (!this.ensureReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (playerWon) {
      const melody = [293.66, 369.99, 440.0, 587.33, 659.25, 739.99, 880.0];
      const times = [0, 0.11, 0.22, 0.34, 0.48, 0.62, 0.78];
      for (let i = 0; i < melody.length; i++) {
        const t = now + times[i];
        const dur = i === melody.length - 1 ? 0.9 : 0.22;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(melody[i], t);

        const harm = this.ctx.createOscillator();
        harm.type = 'triangle';
        harm.frequency.setValueAtTime(melody[i] * 2, t);
        const hGain = this.ctx.createGain();
        hGain.gain.value = 0.16;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.28, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(env);
        harm.connect(hGain);
        hGain.connect(env);
        env.connect(this.sfxGain);
        if (this.delayNode) env.connect(this.delayNode);

        osc.start(t);
        harm.start(t);
        osc.stop(t + dur + 0.05);
        harm.stop(t + dur + 0.05);
      }

      // Celebratory temple bell shimmer on final victory note
      this.playTempleBell(0.2);
    } else {
      const melody = [493.88, 440.0, 369.99, 329.63, 293.66];
      for (let i = 0; i < melody.length; i++) {
        const t = now + i * 0.18;
        const dur = i === melody.length - 1 ? 0.75 : 0.26;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(melody[i], t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.22, t + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(env);
        env.connect(this.sfxGain);
        if (this.delayNode) env.connect(this.delayNode);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
    }
  }

  /**
   * Lightweight spatialized audio cue for synchronized multiplayer seat/swing
   * and interactive hinged door transitions heard by nearby players.
   */
  public playRemoteInteractionCue(kind: 'sit' | 'door', distance: number): void {
    if (this.disposed || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    if (this.settings.sfxVolume <= 0.001 || !Number.isFinite(distance) || distance >= 16) {
      return;
    }
    const atten = Math.pow(Math.max(0, 1 - distance / 16), 1.6);
    const vol = (kind === 'door' ? 0.14 : 0.11) * atten;
    if (vol < 0.004) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (kind === 'door') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(118, now + 0.12);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.Q.setValueAtTime(2.4, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(filter);
      filter.connect(env);
      env.connect(this.sfxGain);
      if (this.indoorDelayNode) env.connect(this.indoorDelayNode);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.085);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(filter);
      filter.connect(env);
      env.connect(this.sfxGain);
      if (this.indoorDelayNode) env.connect(this.indoorDelayNode);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  }

  private lastFunnyCueAt = new Map<string, number>();

  /**
   * Harmless, playful spatialized procedural Web Audio sound cues for funny NPC
   * gags, animals, spinning chairs, pigeons, mall photo booths, and stadium waves.
   */
  public playFunnyWorldCue(
    kind:
      | 'laugh'
      | 'selfie_flash'
      | 'slip'
      | 'wave'
      | 'dance'
      | 'chicken'
      | 'nagin'
      | 'robot'
      | 'tease'
      | 'pigeon_flutter'
      | 'chair_spin'
      | 'crowd_wave'
      | 'trolley_rattle'
      | 'beach_bounce'
      | 'dog_tail'
      | 'goat_munch',
    distance: number,
  ): void {
    if (this.disposed || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const maxRange = kind === 'crowd_wave' ? 68 : 24;
    if (this.settings.sfxVolume <= 0.001 || !Number.isFinite(distance) || distance >= maxRange) {
      return;
    }
    const now = this.ctx.currentTime;
    const minCd = kind === 'chair_spin' ? 0.55 : kind === 'crowd_wave' ? 4.5 : 1.4;
    const prev = this.lastFunnyCueAt.get(kind) ?? -99;
    if (now - prev < minCd) return;
    this.lastFunnyCueAt.set(kind, now);

    const atten = Math.pow(Math.max(0, 1 - distance / maxRange), 1.55);
    const vol = Math.min(0.24, 0.16 * atten);
    if (vol < 0.004) return;

    if (kind === 'laugh') {
      // Three cheerful bouncy "ha-ha-ha" vocal formant pops
      const pitches = [440, 520, 480];
      for (let i = 0; i < pitches.length; i++) {
        const t = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitches[i], t);
        osc.frequency.exponentialRampToValueAtTime(pitches[i] * 0.78, t + 0.085);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150, t);
        bp.Q.setValueAtTime(2.6, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.9, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
        osc.connect(bp);
        bp.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.11);
      }
      return;
    }

    if (kind === 'selfie_flash') {
      // Crisp mechanical camera shutter click + tiny sparkle chime
      if (this.whiteNoise) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoise;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2600, now);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(vol * 1.15, now + 0.003);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        src.connect(hp);
        hp.connect(env);
        env.connect(this.sfxGain);
        src.start(now, Math.random() * 0.5, 0.055);
      }
      const ping = this.ctx.createOscillator();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1560, now + 0.025);
      ping.frequency.exponentialRampToValueAtTime(2090, now + 0.1);
      const pEnv = this.ctx.createGain();
      pEnv.gain.setValueAtTime(0.0001, now + 0.025);
      pEnv.gain.linearRampToValueAtTime(vol * 0.45, now + 0.035);
      pEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      ping.connect(pEnv);
      pEnv.connect(this.sfxGain);
      ping.start(now + 0.025);
      ping.stop(now + 0.13);
      return;
    }

    if (kind === 'slip') {
      // Classic gentle cartoon slide-whistle whoop up then down
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.34);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol * 0.85, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (kind === 'pigeon_flutter') {
      // Rapid soft wing-flap bursts using filtered pink/white noise
      const noiseBuf = this.pinkNoise ?? this.whiteNoise;
      if (!noiseBuf) return;
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.068;
        const src = this.ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(720 + i * 90, t);
        bp.Q.setValueAtTime(1.4, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.95, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        src.connect(bp);
        bp.connect(env);
        env.connect(this.sfxGain);
        src.start(t, Math.random() * 0.6, 0.07);
      }
      return;
    }

    if (kind === 'chair_spin') {
      // Playful swivel chair gentle whirr-squeak
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(430, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.22);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol * 0.55, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
      return;
    }

    if (kind === 'crowd_wave') {
      // Stadium wave cheer swell (band-passed noise rising & falling)
      const noiseBuf = this.pinkNoise ?? this.whiteNoise;
      if (!noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(1180, now + 0.65);
      bp.frequency.exponentialRampToValueAtTime(560, now + 1.45);
      bp.Q.setValueAtTime(0.9, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol * 1.1, now + 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      src.connect(bp);
      bp.connect(env);
      env.connect(this.sfxGain);
      src.start(now, Math.random() * 0.4, 1.6);
      return;
    }

    if (kind === 'trolley_rattle') {
      // Soft shopping cart wheel rattle click-clack
      if (this.whiteNoise) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoise;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(980, now);
        bp.Q.setValueAtTime(2.5, now);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(vol * 0.55, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        src.connect(bp);
        bp.connect(env);
        env.connect(this.sfxGain);
        src.start(now, Math.random() * 0.8, 0.26);
      }
      return;
    }

    if (kind === 'beach_bounce') {
      // Hollow bouncy beach-ball "boing!"
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.19);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol * 0.8, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
      return;
    }

    if (kind === 'dog_tail') {
      // Happy playful puppy double-yap while chasing tail!
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.13;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520 + i * 50, t);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.085);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.65, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        osc.connect(lp);
        lp.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.1);
      }
      return;
    }

    if (kind === 'chicken') {
      // Playful comedic rooster/chicken "bawk-bawk-bawk!" formant clucks
      const freqs = [620, 740, 580];
      for (let i = 0; i < freqs.length; i++) {
        const t = now + i * 0.105;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freqs[i], t);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.62, t + 0.075);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1350, t);
        bp.Q.setValueAtTime(3.2, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.85, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
        osc.connect(bp);
        bp.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.095);
      }
      return;
    }

    if (kind === 'nagin') {
      // Iconic 1990s Indian Been / Pungi snake-charmer trill!
      const notes = [659.25, 698.46, 659.25, 554.37, 523.25];
      const step = 0.078;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[0], now);
      for (let i = 1; i < notes.length; i++) {
        osc.frequency.setValueAtTime(notes[i], now + i * step);
      }
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.Q.setValueAtTime(3.4, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol * 0.78, now + 0.025);
      env.gain.setValueAtTime(vol * 0.72, now + notes.length * step - 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, now + notes.length * step + 0.08);
      osc.connect(bp);
      bp.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + notes.length * step + 0.1);
      return;
    }

    if (kind === 'robot') {
      // Retro 90s 8-bit square-wave "beep-boop-bop!"
      const freqs = [660, 440, 880];
      for (let i = 0; i < freqs.length; i++) {
        const t = now + i * 0.095;
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freqs[i], t);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2200, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.48, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        osc.connect(lp);
        lp.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.085);
      }
      return;
    }

    if (kind === 'tease') {
      // Playful cheeky spring-boing double hop ("catch me!")
      const pairs: [number, number][] = [
        [360, 620],
        [420, 740],
      ];
      for (let i = 0; i < pairs.length; i++) {
        const t = now + i * 0.14;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pairs[i][0], t);
        osc.frequency.exponentialRampToValueAtTime(pairs[i][1], t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(pairs[i][0] * 1.12, t + 0.125);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol * 0.78, t + 0.014);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        osc.connect(env);
        env.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.14);
      }
      return;
    }

    // Default gentle cheerful pop (wave, dance, goat_munch)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const baseF = kind === 'goat_munch' ? 240 : kind === 'dance' ? 392 : 523;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.28, now + 0.11);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol * 0.55, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public dispose(): void {
    this.disposed = true;
    this.unbindUnlockListeners();

    for (const node of this.droneNodes) {
      try {
        node.stop();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.droneNodes = [];
    this.droneOscs = [];
    this.droneMasterGain = null;
    this.droneFilterNode = null;

    for (const node of this.cricketBedNodes) {
      try {
        node.stop();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.cricketBedNodes = [];
    this.cricketBedGain = null;

    if (this.delayFeedback) {
      this.delayFeedback.gain.value = 0;
    }
    if (this.indoorEchoFeedback) {
      this.indoorEchoFeedback.gain.value = 0;
    }
    this.resetFootstepTrackers();

    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
