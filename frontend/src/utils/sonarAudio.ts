import initSonarWasm, { type SonarWasmModule } from './sonar_wasm.js'

const SAMPLE_RATE = 44_100
const BUFFER_SECONDS = 3
const DELAY_PER_GRID_SECONDS = 0.4

type WebkitAudioWindow = typeof window & {
  webkitAudioContext?: typeof AudioContext
}

export class SonarAudioPlayer {
  private wasmModule: SonarWasmModule | null = null
  private wasmPromise: Promise<SonarWasmModule> | null = null
  private audioContext: AudioContext | null = null

  async initialize() {
    if (this.wasmModule) return
    if (!this.wasmPromise) {
      this.wasmPromise = initSonarWasm()
    }
    this.wasmModule = await this.wasmPromise
  }

  async play(distance: number) {
    await this.initialize()
    const wasmModule = this.wasmModule
    if (!wasmModule) {
      throw new Error('Sonar WASM module is not available')
    }

    const audioContext = await this.getAudioContext()
    const bufferPointer = wasmModule._generate_sonar_waveform(
      distance,
      DELAY_PER_GRID_SECONDS,
    )
    if (bufferPointer === 0) {
      throw new Error('Sonar WASM memory allocation failed')
    }

    try {
      const sampleCount = SAMPLE_RATE * BUFFER_SECONDS
      const samples = new Float32Array(
        wasmModule.HEAPF32.buffer,
        bufferPointer,
        sampleCount,
      )
      const audioBuffer = audioContext.createBuffer(1, sampleCount, SAMPLE_RATE)
      audioBuffer.getChannelData(0).set(samples)

      const source = audioContext.createBufferSource()
      source.buffer = audioBuffer
      source.connect(audioContext.destination)
      source.start()
    } finally {
      wasmModule._free_buffer(bufferPointer)
    }
  }

  close() {
    if (this.audioContext) {
      void this.audioContext.close()
      this.audioContext = null
    }
  }

  private async getAudioContext() {
    if (!this.audioContext) {
      const AudioContextConstructor = window.AudioContext
        || (window as WebkitAudioWindow).webkitAudioContext
      if (!AudioContextConstructor) {
        throw new Error('Web Audio API is not supported')
      }
      this.audioContext = new AudioContextConstructor()
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }
    return this.audioContext
  }
}
