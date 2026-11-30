"use client"

import { normalizeGachaTier, type GachaTier } from "./gacha-fx"

const STORAGE_KEY = "ccpnl-demo-sound"

let audioContext: AudioContext | null = null
let master: GainNode | null = null
let ripStop: (() => void) | null = null

function context(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioContext) {
    audioContext = new Ctor()
    master = audioContext.createGain()
    master.gain.value = 0.28
    master.connect(audioContext.destination)
  }
  return audioContext
}

export function isDemoSoundOn(): boolean {
  if (typeof window === "undefined") return true
  return window.localStorage.getItem(STORAGE_KEY) !== "off"
}

export function setDemoSoundOn(on: boolean): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  if (!on) stopRipLoop()
}

export async function unlockGachaAudio(): Promise<void> {
  const ctx = context()
  if (!ctx || !master) return
  if (ctx.state === "suspended") {
    try {
      await ctx.resume()
    } catch {
      // Autoplay may still be blocked; a later gesture can retry.
    }
  }
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(master)
  source.start()
}

function now(): number {
  return context()?.currentTime ?? 0
}

function dest(): AudioNode | null {
  return master
}

function envelope(
  ctx: AudioContext,
  start: number,
  attack: number,
  hold: number,
  release: number,
  peak: number,
): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(peak, start + attack)
  gain.gain.setValueAtTime(peak, start + attack + hold)
  gain.gain.exponentialRampToValueAtTime(0.0008, start + attack + hold + release)
  return gain
}

function tone(
  ctx: AudioContext,
  frequency: number,
  type: OscillatorType,
  start: number,
  duration: number,
  peak: number,
  output: AudioNode,
): void {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, start)
  const gain = envelope(ctx, start, Math.min(0.02, duration / 8), duration * 0.35, duration * 0.55, peak)
  osc.connect(gain)
  gain.connect(output)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

function noise(ctx: AudioContext, duration: number): AudioBufferSourceNode {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  return source
}

function playNoiseBurst(
  ctx: AudioContext,
  output: AudioNode,
  start: number,
  duration: number,
  peak: number,
  filterType: BiquadFilterType,
  frequency: number,
  q = 4,
  freqEnd?: number,
): void {
  const source = noise(ctx, duration + 0.05)
  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(frequency, start)
  if (freqEnd != null) filter.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 40), start + duration)
  filter.Q.value = q
  const gain = envelope(ctx, start, 0.01, duration * 0.3, duration * 0.7, peak)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(output)
  source.start(start)
  source.stop(start + duration + 0.06)
}

export function stopRipLoop(): void {
  if (ripStop) {
    ripStop()
    ripStop = null
  }
}

/** Pack shake ticks and paper-tear noise, looped while the pack is ripping. */
export function startRipLoop(): void {
  if (!isDemoSoundOn()) return
  const ctx = context()
  const output = dest()
  if (!ctx || !output) return
  stopRipLoop()
  let stopped = false
  const playCycle = (origin: number) => {
    if (stopped) return
    playNoiseBurst(ctx, output, origin, 0.16, 0.22, "bandpass", 1400, 3, 700)
    playNoiseBurst(ctx, output, origin + 0.12, 0.1, 0.16, "highpass", 2200, 2)
    tone(ctx, 90, "sine", origin, 0.08, 0.12, output)
    tone(ctx, 140, "triangle", origin + 0.18, 0.07, 0.08, output)
    playNoiseBurst(ctx, output, origin + 0.28, 0.07, 0.14, "bandpass", 900, 5)
    tone(ctx, 70, "sine", origin + 0.38, 0.09, 0.1, output)
  }
  playCycle(now())
  const interval = window.setInterval(() => playCycle(now()), 420)
  ripStop = () => {
    stopped = true
    window.clearInterval(interval)
  }
}

export function playWhoosh(): void {
  if (!isDemoSoundOn()) return
  const ctx = context()
  const output = dest()
  if (!ctx || !output) return
  const t = now()
  playNoiseBurst(ctx, output, t, 0.38, 0.28, "lowpass", 2400, 0.8, 280)
  tone(ctx, 420, "sine", t, 0.22, 0.08, output)
}

function playRevealStinger(ctx: AudioContext, output: AudioNode, t: number): void {
  tone(ctx, 880, "triangle", t, 0.16, 0.1, output)
  tone(ctx, 1320, "sine", t + 0.04, 0.18, 0.08, output)
}

function playCommon(ctx: AudioContext, output: AudioNode, t: number): void {
  tone(ctx, 520, "sine", t, 0.18, 0.22, output)
  tone(ctx, 780, "sine", t + 0.03, 0.14, 0.1, output)
}

function playUncommon(ctx: AudioContext, output: AudioNode, t: number): void {
  tone(ctx, 523.25, "triangle", t, 0.2, 0.18, output)
  tone(ctx, 659.25, "sine", t + 0.08, 0.28, 0.2, output)
  tone(ctx, 783.99, "sine", t + 0.16, 0.32, 0.14, output)
}

function playRare(ctx: AudioContext, output: AudioNode, t: number): void {
  const notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53]
  notes.forEach((freq, index) => {
    tone(ctx, freq, "sine", t + index * 0.07, 0.22, 0.16, output)
    tone(ctx, freq * 2, "triangle", t + index * 0.07 + 0.02, 0.12, 0.05, output)
  })
}

function playEpic(ctx: AudioContext, output: AudioNode, t: number): void {
  const swell = ctx.createOscillator()
  swell.type = "sawtooth"
  swell.frequency.setValueAtTime(110, t)
  swell.frequency.exponentialRampToValueAtTime(330, t + 0.55)
  const swellGain = envelope(ctx, t, 0.12, 0.28, 0.35, 0.12)
  const filter = ctx.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(400, t)
  filter.frequency.exponentialRampToValueAtTime(1800, t + 0.5)
  swell.connect(filter)
  filter.connect(swellGain)
  swellGain.connect(output)
  swell.start(t)
  swell.stop(t + 0.85)
  // Bass hit
  tone(ctx, 55, "sine", t + 0.5, 0.45, 0.45, output)
  tone(ctx, 82, "triangle", t + 0.5, 0.28, 0.2, output)
  playNoiseBurst(ctx, output, t + 0.5, 0.22, 0.22, "lowpass", 600, 1, 120)
  playRare(ctx, output, t + 0.55)
}

function playLegendary(ctx: AudioContext, output: AudioNode, t: number): void {
  const chords = [
    [261.63, 329.63, 392.0],
    [329.63, 392.0, 523.25],
    [392.0, 523.25, 659.25],
    [523.25, 659.25, 783.99],
  ]
  chords.forEach((chord, index) => {
    const start = t + index * 0.16
    for (const freq of chord) {
      tone(ctx, freq, "sawtooth", start, 0.32, 0.08, output)
      tone(ctx, freq, "triangle", start, 0.36, 0.1, output)
    }
  })
  const boomAt = t + 0.62
  tone(ctx, 46, "sine", boomAt, 0.7, 0.55, output)
  tone(ctx, 69, "sine", boomAt, 0.45, 0.28, output)
  playNoiseBurst(ctx, output, boomAt, 0.35, 0.28, "lowpass", 500, 0.8, 80)
  playRare(ctx, output, t + 0.7)
}

export function playReveal(tier: string): void {
  if (!isDemoSoundOn()) return
  const ctx = context()
  const output = dest()
  if (!ctx || !output) return
  stopRipLoop()
  playWhoosh()
  const t = now() + 0.18
  playRevealStinger(ctx, output, t)
  const kind: GachaTier = normalizeGachaTier(tier)
  if (kind === "legendary") playLegendary(ctx, output, t + 0.05)
  else if (kind === "epic") playEpic(ctx, output, t + 0.05)
  else if (kind === "rare") playRare(ctx, output, t + 0.05)
  else if (kind === "uncommon") playUncommon(ctx, output, t + 0.05)
  else playCommon(ctx, output, t + 0.05)
}

export function playSuspenseHint(): void {
  if (!isDemoSoundOn()) return
  const ctx = context()
  const output = dest()
  if (!ctx || !output) return
  stopRipLoop()
  const t = now()
  const osc = ctx.createOscillator()
  osc.type = "sine"
  osc.frequency.setValueAtTime(180, t)
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.8)
  const gain = envelope(ctx, t, 0.15, 0.4, 0.4, 0.1)
  osc.connect(gain)
  gain.connect(output)
  osc.start(t)
  osc.stop(t + 1.05)
}
