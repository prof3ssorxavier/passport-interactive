import { Howl } from 'howler';
import { assetUrl } from '@/utils/assetUrl';

function encodeWavDataUri(samples: Float32Array, sampleRate: number): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function createPaperTurnWav(): string {
  const sampleRate = 22050;
  const duration = 0.28;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return (seed / 4294967296) * 2 - 1;
  };

  let prev = 0;
  let lp = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    const envelope = Math.sin(t * Math.PI) * Math.pow(1 - t * 0.45, 1.2);
    const flutter = 0.78 + 0.22 * Math.sin(t * Math.PI * 7);
    const white = rand();
    const hp = white - prev * 0.72;
    prev = white;
    lp = lp * 0.62 + hp * 0.38;
    samples[i] = lp * envelope * flutter * 0.45;
  }

  return encodeWavDataUri(samples, sampleRate);
}

function createLeatherCoverWav(): string {
  const sampleRate = 22050;
  const duration = 0.36;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  let seed = 90210;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return (seed / 4294967296) * 2 - 1;
  };

  let lp = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    const thump = Math.sin(2 * Math.PI * (78 - 34 * t) * (i / sampleRate)) * Math.exp(-t * 9.5);
    const env = Math.sin(t * Math.PI) * Math.exp(-t * 2.2);
    lp = lp * 0.84 + rand() * 0.16;
    samples[i] = (thump * 0.42 + lp * env * 0.38) * 0.65;
  }

  return encodeWavDataUri(samples, sampleRate);
}

/**
 * Tactile wooden rubber-stamp press foley (crisp desk thump + soft rubber-ink squish).
 */
function createWoodenStampWav(): string {
  const sampleRate = 22050;
  const duration = 0.24;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  let seed = 55123;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return (seed / 4294967296) * 2 - 1;
  };

  let lp = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    const woodThud =
      Math.sin(2 * Math.PI * (125 - 65 * t) * (i / sampleRate)) * Math.exp(-t * 18);
    const inkTap = rand() * Math.exp(-t * 32);
    lp = lp * 0.72 + inkTap * 0.28;
    samples[i] = (woodThud * 0.62 + lp * 0.42) * 0.75;
  }

  return encodeWavDataUri(samples, sampleRate);
}

/**
 * Warm lo-fi golden-hour acoustic chord loop fallback (used automatically if `public/audio/tangerina.mp3` is absent).
 */
function createAmbientTangerinaLoopWav(): string {
  const sampleRate = 16000;
  const duration = 8.0;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);

  // Warm romantic bossa-nova / golden-hour progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C9
  const chords: readonly (readonly number[])[] = [
    [174.61, 220.0, 261.63, 329.63],
    [146.83, 220.0, 261.63, 349.23],
    [116.54, 174.61, 220.0, 293.66],
    [130.81, 196.0, 233.08, 293.66],
  ];

  const chordLen = length / chords.length;
  for (let i = 0; i < length; i += 1) {
    const chordIdx = Math.min(chords.length - 1, Math.floor(i / chordLen));
    const localT = (i % chordLen) / chordLen;
    const sec = i / sampleRate;
    const env = Math.sin(Math.min(1, localT * 10) * (Math.PI / 2)) * Math.exp(-localT * 1.45);
    const notes = chords[chordIdx] ?? chords[0]!;

    let sum = 0;
    for (let n = 0; n < notes.length; n += 1) {
      const f = notes[n] ?? 220;
      sum +=
        Math.sin(2 * Math.PI * f * sec) * 0.55 +
        Math.sin(2 * Math.PI * f * 2 * sec) * 0.14;
    }

    // Subtle warm vinyl crackle character
    const globalFade =
      i < 800 ? i / 800 : i > length - 800 ? (length - i) / 800 : 1;
    samples[i] = (sum / notes.length) * env * globalFade * 0.32;
  }

  return encodeWavDataUri(samples, sampleRate);
}

let pageHowl: Howl | null = null;
let coverHowl: Howl | null = null;
let stampHowl: Howl | null = null;
let stampFallbackHowl: Howl | null = null;
let musicHowl: Howl | null = null;
let musicFallbackHowl: Howl | null = null;
let usingMusicFallback = false;

function ensureFlipHowls(): void {
  if (!pageHowl) {
    pageHowl = new Howl({ src: [createPaperTurnWav()], volume: 0.45 });
  }
  if (!coverHowl) {
    coverHowl = new Howl({ src: [createLeatherCoverWav()], volume: 0.5 });
  }
}

export function playPageFlipSound(): void {
  try {
    ensureFlipHowls();
    pageHowl?.rate(0.94 + Math.random() * 0.12);
    pageHowl?.play();
  } catch {
    // Ignore autoplay blocks prior to user gesture
  }
}

export function playCoverFlipSound(): void {
  try {
    ensureFlipHowls();
    coverHowl?.rate(0.95 + Math.random() * 0.08);
    coverHowl?.play();
  } catch {
    // Ignore autoplay blocks prior to user gesture
  }
}

export function playStampSound(): void {
  try {
    if (!stampFallbackHowl) {
      stampFallbackHowl = new Howl({ src: [createWoodenStampWav()], volume: 0.65 });
    }
    if (!stampHowl) {
      stampHowl = new Howl({
        src: [assetUrl('audio/stamp.mp3')],
        volume: 0.7,
        onloaderror: () => {
          stampFallbackHowl?.play();
        },
      });
    }
    if (stampHowl.state() === 'loaded') {
      stampHowl.play();
    } else {
      stampFallbackHowl.play();
    }
  } catch {
    // Ignore audio errors
  }
}

export function setTangerinaPlaying(playing: boolean): void {
  try {
    if (playing) {
      if (!musicFallbackHowl) {
        musicFallbackHowl = new Howl({
          src: [createAmbientTangerinaLoopWav()],
          loop: true,
          volume: 0,
        });
      }
      if (!musicHowl) {
        musicHowl = new Howl({
          src: [assetUrl('audio/tangerina.mp3')],
          loop: true,
          volume: 0,
          onload: () => {
            if (!usingMusicFallback && musicHowl && !musicHowl.playing()) {
              musicHowl.play();
              musicHowl.fade(0, 0.42, 1200);
            }
          },
          onloaderror: () => {
            usingMusicFallback = true;
            if (musicFallbackHowl && !musicFallbackHowl.playing()) {
              musicFallbackHowl.play();
              musicFallbackHowl.fade(0, 0.36, 1200);
            }
          },
        });
      }

      if (usingMusicFallback) {
        if (!musicFallbackHowl.playing()) {
          musicFallbackHowl.play();
        }
        musicFallbackHowl.fade(musicFallbackHowl.volume(), 0.36, 1200);
      } else if (musicHowl.state() === 'loaded') {
        if (!musicHowl.playing()) {
          musicHowl.play();
        }
        musicHowl.fade(musicHowl.volume(), 0.42, 1200);
      }
    } else {
      if (musicHowl?.playing()) {
        const h = musicHowl;
        h.fade(h.volume(), 0, 700);
        window.setTimeout(() => h.pause(), 720);
      }
      if (musicFallbackHowl?.playing()) {
        const h = musicFallbackHowl;
        h.fade(h.volume(), 0, 700);
        window.setTimeout(() => h.pause(), 720);
      }
    }
  } catch {
    // Ignore audio errors
  }
}
