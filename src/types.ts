export type Vec3 = [number, number, number];

export type Expression =
  | 'neutral' | 'happy' | 'laugh' | 'closed_smile' | 'surprised' | 'sad'
  | 'scared' | 'smug' | 'angry' | 'blank' | 'talk';

export type Action =
  | 'idle' | 'walk' | 'run' | 'wave' | 'point' | 'hold' | 'talk' | 'scared'
  | 'write' | 'jump' | 'knock' | 'sad' | 'cry' | 'sit_idle' | 'sit_talk' | 'sit_write' | 'sit_hold';

export interface CharacterSpec {
  skin: string;
  hair?: 'bob' | 'spiky' | 'cap' | 'bald' | 'bun' | 'long' | 'tufts';
  hairColor?: string;
  shirt: string;
  pants: string;
  shoes?: string;
  skirt?: boolean;
  scale?: number;
  face?: {
    eyes?: 'oval' | 'rect' | 'dot';
    age?: 'kid' | 'adult' | 'old';
    blush?: boolean;
  };
  accessories?: Array<'hairclip' | 'glasses' | 'backpack' | 'ear_tufts' | 'beard' | 'headphones'>;
  accessoryColor?: string;
  outfit?: {
    sleeves?: 'short' | 'long';
    shorts?: boolean;
    socks?: string;
    hood?: boolean;
    pocket?: boolean;
    cardigan?: string; // inner shirt colour -> open front jacket
    pattern?: 'stripes' | 'emblem' | 'none';
    patternColor?: string;
    belt?: string;
  };
}

export interface TrackKey {
  t: number; // 0..1 progress of the scene
  pos?: Vec3;
  rotY?: number; // degrees
  action?: Action;
  expression?: Expression;
}

export interface ActorSpec {
  who: string;
  pos: Vec3;
  rotY?: number;
  action?: Action;
  expression?: Expression;
  speak?: boolean; // flap mouth during the whole scene
  scale?: number;
  ease?: 'linear' | 'inOut';
  track?: TrackKey[];
}

export interface PropSpec {
  type: string;
  pos?: Vec3;
  rotY?: number;
  scale?: number;
  size?: Vec3;
  color?: string;
  color2?: string;
  text?: string;
  lines?: string[];
  boxes?: Array<{pos: Vec3; size: Vec3; color: string}>;
  seed?: number;
  count?: number;
}

export interface CamPose {
  pos?: Vec3;
  look?: Vec3;
  focus?: Vec3 | {actor: string; offset?: Vec3};
  distance?: number;
  azimuth?: number; // degrees, 0 = camera on +z looking toward -z
  elevation?: number; // degrees
  roll?: number; // degrees
  fov?: number;
}

export interface CameraSpec extends CamPose {
  shot?: 'wide' | 'medium' | 'closeup' | 'extreme_closeup' | 'top_down' | 'low_angle';
  move?:
    | 'static' | 'dolly_in' | 'dolly_out' | 'orbit_left' | 'orbit_right'
    | 'truck_left' | 'truck_right' | 'rise' | 'fall' | 'drift' | 'push_roll' | 'dutch_spin';
  intensity?: number; // 0..1.5
  ease?: 'linear' | 'in' | 'out' | 'inOut';
  shake?: number; // 0..1
  from?: CamPose;
  to?: CamPose;
}

export type TimePreset = 'warm_interior' | 'day' | 'sunset' | 'dusk' | 'night' | 'overcast';

export interface SfxCue {
  at: 'start' | 'end' | 'emphasis' | number | string; // number = fraction 0..1, "word:xxx"
  type: string;
  gain?: number;
}

export interface SceneSpec {
  id: string;
  narration: string;
  set: {type: 'room' | 'outdoor' | 'road' | 'classroom' | 'void'; wall?: string; floor?: string; river?: boolean; clouds?: number; ground?: string; walls?: Array<'back' | 'left' | 'right'>; halfWidth?: number};
  time?: TimePreset;
  props?: PropSpec[];
  actors?: ActorSpec[];
  camera?: CameraSpec;
  subtitle?: 'lower' | 'lower_left' | 'center' | 'upper';
  sfx?: SfxCue[];
  vignette?: number;
}

export interface VideoSpec {
  meta: {
    title?: string;
    fps?: number;
    width?: number;
    height?: number;
    letterbox?: number;
    language?: string;
    voiceover: string;
    timing?: 'whisper' | 'even';
    tailSeconds?: number;
    music?: {mood: 'none' | 'ambient_pad' | 'tense_drone' | 'playful_marimba' | 'music_box' | 'file'; volume?: number; file?: string};
    sfx?: {enabled?: boolean; volume?: number; cutSound?: string | null; emphasisSound?: string | null};
    subtitles?: {maxWords?: number; maxChars?: number; font?: string; sizePx?: number};
  };
  characters: Record<string, CharacterSpec>;
  scenes: SceneSpec[];
}

export interface TimingWord { text: string; emph: boolean; start: number; end: number }
export interface TimingChunk { start: number; end: number; words: TimingWord[] }
export interface TimingScene { id: string; start: number; end: number; chunks: TimingChunk[] }
export interface TimingCue { t: number; type: string; gain: number }
export interface Timing { totalSeconds: number; scenes: TimingScene[]; cues: TimingCue[]; mode: string }
