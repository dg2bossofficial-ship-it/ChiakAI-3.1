/**
 * Converts a Float32Array of audio samples to an ArrayBuffer of 16-bit PCM little-endian data.
 */
export function float32ToPcm16(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    const value = s < 0 ? s * 0x8000 : s * 0x7fff;
    view.setInt16(i * 2, value, true); // true for little-endian
  }
  return buffer;
}

/**
 * Converts a base64 string of 16-bit PCM little-endian audio to a Float32Array.
 */
export function base64ToFloat32(base64: string): Float32Array {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const arrayBuffer = bytes.buffer;
  const view = new DataView(arrayBuffer);
  const sampleCount = arrayBuffer.byteLength / 2;
  const float32 = new Float32Array(sampleCount);

  for (let i = 0; i < sampleCount; i++) {
    const int16Sample = view.getInt16(i * 2, true); // true for little-endian
    float32[i] = int16Sample < 0 ? int16Sample / 0x8000 : int16Sample / 0x7fff;
  }

  return float32;
}

/**
 * Helper to convert an ArrayBuffer directly to a base64 string.
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
