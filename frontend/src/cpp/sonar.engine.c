#include <math.h>
#include <stdlib.h>
#include <emscripten.h>

#define SAMPLE_RATE 44100
#define PI 3.14159265358979323846

// 讓 JavaScript 呼叫的函式
EMSCRIPTEN_KEEPALIVE
float* generate_sonar_waveform(int dist, float delay_per_grid) {
    // 計算總長度：預留 3 秒鐘的緩衝區
    int total_samples = SAMPLE_RATE * 3;
    float* buffer = (float*)malloc(total_samples * sizeof(float));

    // 1. 初始化靜音
    for (int i = 0; i < total_samples; i++) buffer[i] = 0.0f;

    float freq = 440.0f; // 固定 A4 音高
    float pulse_duration = 0.1f; // 聲波持續 0.1 秒
    int pulse_samples = (int)(SAMPLE_RATE * pulse_duration);

    // 2. 產生「發射音」(立刻響起)
    for (int i = 0; i < pulse_samples; i++) {
        float t = (float)i / SAMPLE_RATE;
        float envelope = 1.0f - ((float)i / pulse_samples); // 淡出避免爆音
        buffer[i] = sinf(2.0f * PI * freq * t) * 0.4f * envelope;
    }

    // 3. 產生「回聲」(根據距離延遲)
    int delay_samples = (int)(dist * delay_per_grid * SAMPLE_RATE);
    
    if (delay_samples + pulse_samples < total_samples) {
        for (int i = 0; i < pulse_samples; i++) {
            int idx = delay_samples + i;
            float t = (float)i / SAMPLE_RATE;
            float envelope = 1.0f - ((float)i / pulse_samples);
            // 距離越遠，聲音越小
            float amplitude = 0.6f / (dist + 1.0f); 
            buffer[idx] = sinf(2.0f * PI * freq * t) * amplitude * envelope;
        }
    }

    return buffer; // 回傳記憶體指標
}

// 釋放記憶體，避免瀏覽器當掉 (資工系必做)
EMSCRIPTEN_KEEPALIVE
void free_buffer(float* ptr) {
    free(ptr);
}