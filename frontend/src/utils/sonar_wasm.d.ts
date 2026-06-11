export interface SonarWasmModule {
  HEAPF32: Float32Array
  _generate_sonar_waveform: (distance: number, delayPerGrid: number) => number
  _free_buffer: (pointer: number) => void
}

declare function initSonarWasm(): Promise<SonarWasmModule>

export default initSonarWasm
