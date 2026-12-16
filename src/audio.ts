// Music uses the approved 48-second PCM master. The UI oscillators below
// keep their original note sequences, envelope, timing and gain.
import failed from '../assets/2127-Mission-Failed-preview.wav'
import arrived from '../assets/2127-Signal-Received-preview.wav'

let cue: AudioBufferSourceNode | undefined
let generation = 0
export function cancelCue() {
  generation++
  cue?.stop()
  cue?.disconnect()
  cue = undefined
}
export async function finish(home: boolean) {
  cancelCue()
  if (!enabled || !ctx) return
  const c = ctx, current = generation
  try {
    const pcm = Uint8Array.from(atob(home ? arrived : failed), x => x.charCodeAt(0))
    const buffer = await c.decodeAudioData(pcm.buffer)
    if (!enabled || current !== generation) return
    const source = c.createBufferSource(), gain = c.createGain()
    source.buffer = buffer
    const start = c.currentTime
    if (home) {
      const level = 0.32 * 0.85
      const rise = Float32Array.from({ length: 65 }, (_, i) =>
        level * (1 - Math.cos(Math.PI * i / 64)) / 2)
      gain.gain.value = 0
      gain.gain.setValueCurveAtTime(rise, start, 0.14)
      gain.gain.setValueCurveAtTime(rise.slice().reverse(), start + buffer.duration - 0.45, 0.45)
    } else gain.gain.value = 0.32
    source.connect(gain).connect(c.destination)
    source.onended = () => {
      if (source === cue) cue = undefined
      source.disconnect()
      gain.disconnect()
    }
    cue = source
    source.start(home ? start : 0)
  } catch (error) { console.warn('结局音效无法播放', error) }
}

let ctx: AudioContext | undefined
let music: AudioBuffer | undefined
let decoding = false
let enabled = false
let loop: AudioBufferSourceNode | undefined
let channel: GainNode | undefined
let began = 0
let offset = 0
const effects = new Set<OscillatorNode>()
const musicGain = 0.12

function play(c: AudioContext) {
  if (!enabled || !music || loop || c !== ctx) return
  const source = c.createBufferSource()
  source.buffer = music
  source.loop = true
  source.loopStart = 0
  source.loopEnd = music.length / music.sampleRate
  const gain = c.createGain()
  began = c.currentTime
  gain.gain.setValueAtTime(0, began)
  gain.gain.linearRampToValueAtTime(musicGain, began + 0.08)
  source.connect(gain).connect(c.destination)
  source.start(began, offset)
  channel = gain
  loop = source
}

async function load(c: AudioContext) {
  if (decoding) return
  decoding = true
  try {
    const raw = atob(document.getElementById('music-wav')!.textContent!)
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    const decoded = await c.decodeAudioData(bytes.buffer)
    if (decoded.length !== 48 * decoded.sampleRate || decoded.numberOfChannels !== 2)
      throw Error('Unexpected master length or channels')
    music = decoded
    play(c) // A mute or pagehide during decode wins over the original click.
  } catch (error) {
    console.warn('无法播放《2127: Return Flight》', error)
  } finally {
    decoding = false
  }
}

function silence() {
  cancelCue()
  enabled = false
  if (loop && music && ctx) {
    const now = ctx.currentTime
    const frame = Math.round((offset + Math.max(0, now - began)) * music.sampleRate)
    offset = (frame % music.length) / music.sampleRate
    loop.stop()
    loop.disconnect()
    channel?.disconnect()
    loop = undefined
    channel = undefined
  }
  for (const osc of effects) {
    osc.stop()
    osc.disconnect()
  }
  effects.clear()
}

export function unlock() {
  try {
    if (!ctx) {
      try {
        ctx = new AudioContext({ sampleRate: 48000 })
      } catch {
        ctx = new AudioContext()
      }
    }
    enabled = true
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (music) play(ctx)
    else void load(ctx)
  } catch {}
}

let resumeOnReturn = false
window.addEventListener('pagehide', (event) => {
  resumeOnReturn = event.persisted && enabled
  silence()
  if (!event.persisted && ctx) void ctx.close().catch(() => {})
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted && resumeOnReturn) unlock()
  resumeOnReturn = false
})

export function chime(kind: string, muted: boolean) {
  if (muted) return silence()
  if (!ctx || !enabled) return
  const c = ctx
  const notes: Record<string, number[]> = {
    tap: [392, 523],
    tape: [659, 494, 523, 330],
    low: [196, 196],
    signal: [247, 370, 494],
  }
  const span = kind === 'tap' ? 0.053 : 0.16
  ;(notes[kind] || notes.tap).forEach((n, i) => {
    const osc = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + i * span
    osc.type = 'square'
    osc.frequency.value = n
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.028, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + span * 1.35)
    osc.connect(g).connect(c.destination)
    effects.add(osc)
    osc.onended = () => {
      effects.delete(osc)
    }
    osc.start(t)
    osc.stop(t + span * 1.4)
  })
}
