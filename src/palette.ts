import type {TimePreset} from './types';

export const PAL = {
  skinWarm: '#C98A5B',
  skinLight: '#E3A97A',
  hairBlack: '#14142B',
  wallWarm: '#D9A066',
  wallLow: '#B8733F',
  floorWood: '#B8733F',
  grass: '#6BC22A',
  grass2: '#62B524',
  dirt: '#C98B52',
  sky: '#5BA5EC',
  umbrellaRed: '#8E2323',
  umbrellaCream: '#C9C39A',
  mustard: '#E0A010',
  cobalt: '#2A5FBF',
  navy: '#1A2A55',
  white: '#F4F1E8',
  subtitleOrange: '#FFA24A',
};

export interface TimeCfg {
  skyTop: string;
  skyBottom: string;
  ambient: string;
  ambientIntensity: number;
  groundBounce: string;
  sun: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  vignette: number;
  fog?: {color: string; near: number; far: number};
}

export const TIMES: Record<TimePreset, TimeCfg> = {
  warm_interior: {
    skyTop: '#6A3A1E', skyBottom: '#D98A4A', ambient: '#FFE8CC', ambientIntensity: 1.3,
    groundBounce: '#B07A48', sun: '#FFC58A', sunIntensity: 1.15, sunPos: [6, 8, 5], vignette: 0.32,
  },
  day: {
    skyTop: '#4A9BEA', skyBottom: '#C6E6FF', ambient: '#FFFFFF', ambientIntensity: 0.95,
    groundBounce: '#8EDC5A', sun: '#FFF3D6', sunIntensity: 1.7, sunPos: [-6, 12, 8], vignette: 0.1,
  },
  sunset: {
    skyTop: '#4B3A7A', skyBottom: '#FF9D6B', ambient: '#FFC9A0', ambientIntensity: 0.8,
    groundBounce: '#A8603A', sun: '#FF9B55', sunIntensity: 1.6, sunPos: [-10, 4, 6], vignette: 0.3,
    fog: {color: '#E58C6A', near: 30, far: 90},
  },
  dusk: {
    skyTop: '#2B2A5E', skyBottom: '#C9708A', ambient: '#B8A0D0', ambientIntensity: 0.7,
    groundBounce: '#5A3A5A', sun: '#E08AA0', sunIntensity: 1.1, sunPos: [-10, 3, 6], vignette: 0.35,
  },
  night: {
    skyTop: '#070B24', skyBottom: '#25356E', ambient: '#8EA2FF', ambientIntensity: 0.55,
    groundBounce: '#1B2A4A', sun: '#9DB4FF', sunIntensity: 0.7, sunPos: [8, 10, 4], vignette: 0.45,
  },
  overcast: {
    skyTop: '#8A98A8', skyBottom: '#D2D9E0', ambient: '#E8EEF4', ambientIntensity: 1.05,
    groundBounce: '#7A8A6A', sun: '#F0F4F8', sunIntensity: 0.9, sunPos: [0, 12, 4], vignette: 0.2,
  },
};
