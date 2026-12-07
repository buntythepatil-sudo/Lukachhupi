import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LEVEL_CONFIGS } from '../levels';
import {
  applyPubgMaterialPass,
  computePubgAtmosphere,
  createPubgOutdoorEnvironmentScene,
  disposePubgEnvironmentScene,
  getPubgStylePreset,
  isPubgGraphicStyle,
  loadInitialGraphicsStyle,
  PUBG_GRAPHIC_STYLE_LIST,
  PUBG_QUALITY_OPTIONS,
  saveGraphicsStyle,
} from '../pubgGraphics';
import type { PubgGraphicStyle } from '../types';

describe('PUBG Graphics Style & PBR Pipeline', () => {
  it('defines all four PUBG graphic styles and Smooth/Balanced/HD quality options', () => {
    expect(PUBG_GRAPHIC_STYLE_LIST.map((s) => s.id)).toEqual([
      'realistic',
      'classic',
      'colorful',
      'movie',
    ]);
    expect(PUBG_QUALITY_OPTIONS.map((q) => q.label)).toEqual([
      'Smooth',
      'Balanced',
      'HD',
    ]);
    for (const style of PUBG_GRAPHIC_STYLE_LIST) {
      expect(isPubgGraphicStyle(style.id)).toBe(true);
      expect(style.sunIntensityMult).toBeGreaterThan(1.0);
      expect(style.hemiIntensityMult).toBeGreaterThan(0.5);
      expect(style.bumpScale).toBeGreaterThan(0);
    }
    expect(isPubgGraphicStyle('invalid')).toBe(false);
  });

  it('defaults to realistic style and safely handles persistence', () => {
    expect(loadInitialGraphicsStyle()).toBe('realistic');
    saveGraphicsStyle('movie');
    expect(getPubgStylePreset('movie').label).toBe('Movie');
    expect(getPubgStylePreset('realistic').label).toBe('Realistic');
  });

  it('applies lossless, reversible PBR calibration and micro-detail bump maps', () => {
    const group = new THREE.Group();
    const matteMat = new THREE.MeshStandardMaterial({
      color: 0xd99b52,
      roughness: 0.8,
      metalness: 0.05,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x3b6ea5,
      roughness: 0.28,
      metalness: 0.72,
    });
    const customBumpTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    const alreadyBumpedMat = new THREE.MeshStandardMaterial({
      color: 0x8a6b48,
      roughness: 0.85,
      bumpMap: customBumpTex,
      bumpScale: 0.07,
    });
    const detailBumpTex = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);

    const geo = new THREE.BoxGeometry(1, 1, 1);
    group.add(new THREE.Mesh(geo, matteMat));
    group.add(new THREE.Mesh(geo, metalMat));
    group.add(new THREE.Mesh(geo, alreadyBumpedMat));

    // Apply Realistic HD pass
    applyPubgMaterialPass(group, 'realistic', 'high', detailBumpTex);
    const realisticHex = matteMat.color.getHex();
    expect(matteMat.bumpMap).toBe(detailBumpTex);
    expect(matteMat.bumpScale).toBeGreaterThan(0);
    expect(metalMat.roughness).toBeLessThan(0.28);
    expect(alreadyBumpedMat.bumpMap).toBe(customBumpTex);
    expect(alreadyBumpedMat.bumpScale).toBeCloseTo(0.07, 4);

    // Cycle through Movie and Colorful and return to Realistic: zero color drift
    applyPubgMaterialPass(group, 'movie', 'high', detailBumpTex);
    const movieHex = matteMat.color.getHex();
    expect(movieHex).not.toBe(realisticHex);

    applyPubgMaterialPass(group, 'colorful', 'high', detailBumpTex);
    const colorfulHex = matteMat.color.getHex();
    expect(colorfulHex).not.toBe(movieHex);

    applyPubgMaterialPass(group, 'realistic', 'high', detailBumpTex);
    expect(matteMat.color.getHex()).toBe(realisticHex);

    // Switching to Smooth ('low') strips injected micro-detail bump cleanly without touching custom bump
    applyPubgMaterialPass(group, 'realistic', 'low', detailBumpTex);
    expect(matteMat.bumpMap).toBeNull();
    expect(alreadyBumpedMat.bumpMap).toBe(customBumpTex);

    geo.dispose();
    matteMat.dispose();
    metalMat.dispose();
    alreadyBumpedMat.dispose();
    customBumpTex.dispose();
    detailBumpTex.dispose();
  });

  it('computes valid PUBG-calibrated atmosphere across all 30 maps and 4 styles', () => {
    const styles: PubgGraphicStyle[] = ['realistic', 'classic', 'colorful', 'movie'];
    expect(LEVEL_CONFIGS.length).toBe(30);
    for (const config of LEVEL_CONFIGS) {
      for (const style of styles) {
        const cal = computePubgAtmosphere(config, style);
        expect(cal.fogDensity).toBeGreaterThanOrEqual(0.0028);
        expect(cal.fogDensity).toBeLessThanOrEqual(0.018);
        expect(cal.exposure).toBeGreaterThanOrEqual(0.78);
        expect(cal.exposure).toBeLessThanOrEqual(1.24);
        expect(cal.sunIntensity).toBeGreaterThan(0.5);
        expect(cal.hemiIntensity).toBeGreaterThan(0.2);
        expect(cal.skyTopHex).toMatch(/^#[0-9a-f]{6}$/);
        expect(cal.skyHorizonHex).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('creates and cleanly disposes the procedural outdoor sky PMREM environment scene', () => {
    const envScene = createPubgOutdoorEnvironmentScene();
    expect(envScene.children.length).toBeGreaterThanOrEqual(3);
    expect(() => disposePubgEnvironmentScene(envScene)).not.toThrow();
  });
});
