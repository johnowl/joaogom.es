// ============================================================
//  Render quality: pick a starting tier from the device, then
//  adapt while running (resolution first, then costly effects)
//  so slower machines keep a smooth frame rate.
//  Force a tier with ?q=low|medium|high.
// ============================================================

export const TIERS = {
  high: { prCap: 1.75, prMin: 1.0, msaa: 4, sunShadow: 4096, softShadows: true, spotShadow: true, lamps: 5, bokeh: true, shadowEvery: 2 },
  medium: { prCap: 1.25, prMin: 0.85, msaa: 2, sunShadow: 2048, softShadows: true, spotShadow: true, lamps: 3, bokeh: false, shadowEvery: 3 },
  low: { prCap: 1.0, prMin: 0.7, msaa: 0, sunShadow: 1024, softShadows: false, spotShadow: false, lamps: 2, bokeh: false, shadowEvery: 6 },
};

function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name || '');
  } catch {
    return '';
  }
}

export function detectTier(isMobile, forced) {
  if (TIERS[forced]) return { name: forced, gpu: '', forced: true };
  const gpu = gpuName();
  const weakGpu = /swiftshader|llvmpipe|software|basic render|mali-[gt]?[2-7]\d\b|adreno[^\d]*[2-5]\d\d\b|powervr|intel.*(hd|gma)|intel\(r\) (hd|uhd) graphics/i;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  let name = 'high';
  if (weakGpu.test(gpu) || cores <= 2 || mem <= 2) name = 'low';
  else if (isMobile || /intel/i.test(gpu) || cores <= 4 || mem <= 4) name = 'medium';
  return { name, gpu, forced: false };
}

// Watches frame times and asks for cheaper rendering when frames run slow.
// `levers` is an ordered list of one-way downgrades applied once resolution is at its floor.
export function createGovernor({ tier, getRatio, setRatio, levers }) {
  const SLOW = 1000 / 42; // ms: below ~42 fps we start trading quality for smoothness
  const FAST = 1000 / 57;
  let sum = 0, n = 0, windowStart = 0, fastStreak = 0, lever = 0, warm = 0;
  let ceiling = tier.prCap; // never climb back to a resolution that already proved too slow
  return {
    // call once per rendered frame with the real (unclamped) frame time in ms
    sample(ms, now) {
      if (ms > 250) { sum = 0; n = 0; windowStart = now; return; } // tab switch, stall
      if (warm < 2000) { warm += ms; windowStart = now; return; } // let shaders and textures settle
      sum += ms; n++;
      if (now - windowStart < 1200 || n < 20) return;
      const avg = sum / n;
      sum = 0; n = 0; windowStart = now;
      const pr = getRatio();
      if (avg > SLOW) {
        fastStreak = 0;
        if (pr > tier.prMin + 0.01) { ceiling = Math.min(ceiling, pr - 0.05); setRatio(Math.max(tier.prMin, pr - (avg > SLOW * 1.5 ? 0.3 : 0.15))); }
        else if (lever < levers.length) levers[lever++]();
      } else if (avg < FAST && pr < ceiling - 0.01) {
        // only win resolution back after a sustained run of smooth frames
        if (++fastStreak >= 4) { fastStreak = 0; setRatio(Math.min(ceiling, pr + 0.1)); }
      } else {
        fastStreak = 0;
      }
    },
  };
}
