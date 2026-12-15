// Figma shader module "Foresight Grain Dunes" (v3) as authored on the emi panel (node 213:34808).
// setup/render are verbatim from Figma; only the ES `export` keywords are replaced by a global.
// Property metadata (defineProperties) is a Figma-editor no-op and is omitted.
window.FS_SHADERS = window.FS_SHADERS || {};
window.FS_SHADERS.emi = (function () {
function setup(device, frame) {
    var wgsl = `diagnostic(off,derivative_uniformity);
struct U {
  a: vec4f,
  b: vec4f,
  c: vec4f,
  ink: vec4f,
  bg: vec4f,
  acc: vec4f,
  wv: vec4f,
};
@group(0) @binding(0) var<uniform> u: U;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

fn pcg2(v: vec2u) -> vec2u {
  var w = v * 1664525u + vec2u(1013904223u);
  w.x = w.x + w.y * 1664525u;
  w.y = w.y + w.x * 1664525u;
  w = w ^ (w >> vec2u(16u));
  w.x = w.x + w.y * 1664525u;
  w.y = w.y + w.x * 1664525u;
  w = w ^ (w >> vec2u(16u));
  return w;
}
fn hashU(id: vec2f, salt: u32) -> f32 {
  let ip = vec2i(floor(id)) + vec2i(1048576, 1048576);
  let h = pcg2(vec2u(u32(ip.x) + salt * 7919u, u32(ip.y) ^ (salt * 104729u)));
  return f32(h.x) * (1.0 / 4294967295.0);
}

fn ridge(v: f32) -> f32 { return 1.0 - sqrt(v * v + 0.03); }

fn dunesH(x: f32, z: f32) -> f32 {
  let s1 = sin(x * 0.45 + z * 0.35 + 0.5 * sin(z * 0.3));
  let s2 = sin(x * 0.9 - z * 0.6 + 2.0);
  return -1.3 + 0.7 * ridge(s1) + 0.35 * ridge(s2);
}

fn rawH(x: f32, z: f32) -> f32 {
  let comp = u.a.w;
  if (comp < 0.5) {
    return dunesH(x, z);
  } else if (comp < 1.5) {
    let z0 = 2.2 - 0.12 * x * x;
    let dz = z - z0;
    let prof = select(exp(-dz * dz * 0.7), exp(-dz * dz * 3.0), dz > 0.0);
    return -1.2 + 1.6 * prof + 0.02 * sin(z * 8.0 + x * 0.6);
  } else if (comp < 2.5) {
    return -1.0 + 0.07 * sin(z * 7.0 + 0.9 * sin(x * 0.8)) + 0.2 * sin(x * 0.35 + z * 0.2);
  } else if (comp < 3.5) {
    let dz = z - 2.5 - 0.3 * sin(0.4 * x);
    let prof = select(exp(-dz * dz * 0.35), exp(-dz * dz * 1.6), dz > 0.0);
    return -1.2 + 1.9 * prof * (0.85 + 0.15 * sin(0.5 * x));
  } else if (comp < 4.5) {
    return -1.2 + 0.45 * (dunesH(x, z) + 1.3);
  }
  let r = length(vec2f(x, z - 1.0));
  return -1.0 + 0.9 * exp(-r * r * 0.5) + 0.06 * sin(r * 7.0) * exp(-0.12 * r) * smoothstep(0.6, 1.4, r);
}

fn hgt(x: f32, z: f32) -> f32 {
  let amp = u.wv.x;
  let sc = max(u.wv.y, 0.1);
  let base = -1.2;
  let h = rawH(x / sc, (z - 1.0) / sc + 1.0);
  return base + (h - base) * amp * sc;
}

fn peakPos(comp: f32) -> vec3f {
  if (comp > 0.5 && comp < 1.5) { return vec3f(0.0, 0.47, 2.2); }
  if (comp > 3.5 && comp < 4.5) { return vec3f(0.0, 0.27, 1.0); }
  if (comp > 4.5) { return vec3f(0.0, -0.03, 1.0); }
  return vec3f(0.0, 100.0, 0.0);
}

fn objects(p: vec3f) -> f32 {
  var d: f32 = 100000.0;
  if (u.a.w > 3.5 && u.a.w < 4.5) { d = length(p - vec3f(0.0, -1.1, 1.0)) - 1.3; }
  if (u.bg.w > 0.5) { d = min(d, length(p - peakPos(u.a.w)) - 0.07); }
  return d;
}

fn scene(p: vec3f) -> f32 {
  let k = 0.28 / max(u.wv.x, 1.0);
  return min((p.y - hgt(p.x, p.z)) * k, objects(p));
}

fn march(ro: vec3f, rd: vec3f) -> f32 {
  var t: f32 = 0.0;
  for (var i: i32 = 0; i < 360; i = i + 1) {
    let d = scene(ro + rd * t);
    if (d < 0.0005 * (1.0 + t)) { return t; }
    t = t + d;
    if (t > 45.0) { break; }
  }
  return -1.0;
}

fn calcNormal(p: vec3f) -> vec3f {
  let e = vec2f(0.002, 0.0);
  return normalize(vec3f(
    scene(p + e.xyy) - scene(p - e.xyy),
    scene(p + e.yxy) - scene(p - e.yxy),
    scene(p + e.yyx) - scene(p - e.yyx)));
}

fn softShadow(ro: vec3f, rd: vec3f) -> f32 {
  var res: f32 = 1.0;
  var t: f32 = 0.04;
  for (var i: i32 = 0; i < 64; i = i + 1) {
    let h = scene(ro + rd * t);
    res = min(res, 10.0 * h / t);
    t = t + clamp(h, 0.02, 0.35);
    if (res < 0.001 || t > 14.0) { break; }
  }
  return clamp(res, 0.0, 1.0);
}

@fragment fn fs_main(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = u.a.xy;
  let rs = max(u.a.z, 0.0001);
  let uv = (pos.xy - 0.5 * res) / res.y * vec2f(1.0, -1.0);
  let zoom = u.c.w;
  let shift = u.ink.w;
  let camH = u.acc.w;
  let ro = vec3f(-shift * 3.0, camH, -7.0);
  let ta = vec3f(-shift * 3.0, -0.9, 2.0);
  let fw = normalize(ta - ro);
  let rt = normalize(cross(vec3f(0.0, 1.0, 0.0), fw));
  let up = cross(fw, rt);
  let rd = normalize(uv.x * rt + uv.y * up + fw * (2.0 * zoom));
  let la = u.b.z;
  let lh = u.b.w;
  let L = normalize(vec3f(cos(la) * cos(lh), sin(lh), sin(la) * cos(lh)));

  var lum: f32 = 0.0;
  var accent: f32 = 0.0;
  let t = march(ro, rd);
  if (t > 0.0) {
    let p = ro + rd * t;
    if (u.bg.w > 0.5 && length(p - peakPos(u.a.w)) < 0.075) { accent = 1.0; }
    let n = calcNormal(p);
    let dif = max(dot(n, L), 0.0);
    let sh = softShadow(p + n * 0.02, L);
    let rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * max(dot(n, L) + 0.3, 0.0);
    let spec = pow(max(dot(reflect(-L, n), -rd), 0.0), 8.0);
    lum = dif * sh * 0.95 + rim * 0.15 + spec * 0.12 * sh + 0.008;
    lum = lum * exp(-0.07 * max(t - 7.0, 0.0));
  } else {
    lum = 0.07 * exp(-2.5 * length(uv - vec2f(L.x, L.y) * 0.7));
  }
  lum = clamp(lum, 0.0, 1.0);
  let vig = 1.0 - u.c.z * smoothstep(0.35, 1.2, length(uv));
  lum = lum * vig;
  let tgt = pow(lum, u.b.y);

  let q = pos.xy / rs;
  let g = max(u.b.x, 0.3);
  let seedU = u32(max(u.c.y, 0.0));
  var cov: f32 = 0.0;
  for (var k: i32 = 0; k < 2; k = k + 1) {
    let fine = k == 1;
    let cell = g * select(1.0, 0.62, fine);
    let gp = q / cell;
    let id = floor(gp);
    let f = fract(gp);
    let base = seedU * 16u + u32(k) * 8u;
    let o = vec2f(hashU(id, base + 1u), hashU(id, base + 2u)) * 0.6 + 0.2;
    let r = 0.28 + 0.12 * hashU(id, base + 3u);
    let d = length(f - o);
    let aa = 0.7 / max(cell * rs, 0.5);
    let dotm = 1.0 - smoothstep(r - aa, r + aa, d);
    let thresh = select(tgt, max(tgt * 1.4 - 0.25, 0.0), fine);
    let on = step(hashU(id, base + 4u), thresh);
    cov = max(cov, dotm * on);
  }
  let solidTone = smoothstep(0.93, 1.0, tgt);
  let v = clamp(max(cov, solidTone) + u.c.x * tgt, 0.0, 1.0);
  var col = mix(u.bg.rgb, u.ink.rgb, v);
  col = mix(col, u.acc.rgb, accent);
  return vec4f(col, 1.0);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniforms = device.createBuffer({
        size: 112,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
function render(device, frame) {
    var params = frame.params || {};
    function num(v, fallback) {
        var n = Number(v);
        return Number.isFinite(n) ? n : fallback;
    }
    function ch(color, c, fallback) {
        if (!color)
            return fallback;
        return num(color[c], fallback);
    }
    var ink = params.ink;
    var bg = params.background;
    var acc = params.accent;
    var accentOn = params.showAccent === true ? 1 : 0;
    var deg = Math.PI / 180;
    device.queue.writeBuffer(frame.state.uniforms, 0, new Float32Array([
        frame.output.width, frame.output.height, num(frame.renderScale, 1), num(params.composition, 0),
        num(params.grain, 1.6), num(params.contrast, 1.3), num(params.lightAngle, 160) * deg, num(params.lightHeight, 14) * deg,
        num(params.tone, 0.04), num(params.seed, 7), num(params.vignette, 0.55), num(params.zoom, 1),
        ch(ink, 'r', 1), ch(ink, 'g', 1), ch(ink, 'b', 1), num(params.subjectX, 0),
        ch(bg, 'r', 0), ch(bg, 'g', 0), ch(bg, 'b', 0), accentOn,
        ch(acc, 'r', 0.55), ch(acc, 'g', 0.95), ch(acc, 'b', 0.72), num(params.cameraHeight, 1),
        num(params.waveHeight, 1), num(params.waveScale, 1), 0, 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: frame.state.uniforms } }],
    });
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
var manifest = {
  "isAnimated": false,
  "name": "Foresight Grain Dunes",
  "renderScaleAware": true,
  "usesMouse": false,
  "version": 3
};
return { setup: setup, render: render, manifest: manifest };
})();

// Figma shader module "Foresight Grain Dunes" (v3, 14 compositions) as authored on the
// "You stay in control" panel (node 213:35001). setup/render are verbatim from Figma; only the
// ES `export` keywords are replaced by a global. Property metadata (Figma-editor no-op) is omitted.
window.FS_SHADERS = window.FS_SHADERS || {};
window.FS_SHADERS.control = (function () {
function setup(device, frame) {
    var wgsl = `diagnostic(off,derivative_uniformity);
struct U {
  a: vec4f,
  b: vec4f,
  c: vec4f,
  ink: vec4f,
  bg: vec4f,
  acc: vec4f,
  wv: vec4f,
};
@group(0) @binding(0) var<uniform> u: U;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

fn pcg2(v: vec2u) -> vec2u {
  var w = v * 1664525u + vec2u(1013904223u);
  w.x = w.x + w.y * 1664525u;
  w.y = w.y + w.x * 1664525u;
  w = w ^ (w >> vec2u(16u));
  w.x = w.x + w.y * 1664525u;
  w.y = w.y + w.x * 1664525u;
  w = w ^ (w >> vec2u(16u));
  return w;
}
fn hashU(id: vec2f, salt: u32) -> f32 {
  let ip = vec2i(floor(id)) + vec2i(1048576, 1048576);
  let h = pcg2(vec2u(u32(ip.x) + salt * 7919u, u32(ip.y) ^ (salt * 104729u)));
  return f32(h.x) * (1.0 / 4294967295.0);
}

fn hashF(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn vnoise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let w = f * f * (3.0 - 2.0 * f);
  let a = hashF(i);
  let b = hashF(i + vec2f(1.0, 0.0));
  let c = hashF(i + vec2f(0.0, 1.0));
  let d = hashF(i + vec2f(1.0, 1.0));
  return mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
}

fn ridge(v: f32) -> f32 {
  let c = mix(0.03, 1.6, clamp(u.wv.z, 0.0, 1.0));
  let top = sqrt(1.0 + c);
  let lo = sqrt(c);
  return 0.83 * (top - sqrt(v * v + c)) / (top - lo);
}

fn dunesH(x: f32, z: f32) -> f32 {
  let s1 = sin(x * 0.45 + z * 0.35 + 0.5 * sin(z * 0.3));
  let s2 = sin(x * 0.9 - z * 0.6 + 2.0);
  return -1.3 + 0.7 * ridge(s1) + 0.35 * ridge(s2);
}

fn asymProf(s: f32, lw: f32) -> f32 {
  return smoothstep(0.0, 1.0 - lw, s) * (1.0 - smoothstep(1.0 - lw, 1.0, s));
}

fn rip(x: f32, z: f32, f: f32, w: f32) -> f32 {
  let warp = w * (vnoise(vec2f(x * 0.35, z * 0.35)) * 2.0 - 1.0) + 0.5 * w * (vnoise(vec2f(x * 0.9 + 7.0, z * 0.9)) - 0.5);
  let ph = f * (z * 0.95 + x * 0.3) + warp;
  return asymProf(fract(ph), 0.24);
}

fn asymPhase(x: f32, z: f32) -> f32 {
  return 0.32 * z + 0.18 * x + 0.9 * vnoise(vec2f(x * 0.18, z * 0.12));
}
fn asymDune(x: f32, z: f32) -> f32 {
  let s = fract(asymPhase(x, z));
  let lw = mix(0.12, 0.38, clamp(u.wv.z, 0.0, 1.0));
  let hv = 0.7 + 0.5 * vnoise(vec2f(x * 0.15 + 3.0, z * 0.1));
  return asymProf(s, lw) * hv;
}

fn rdist(x: f32, z: f32, cx: f32, cz: f32, sxL: f32, sxR: f32, wob: f32) -> f32 {
  let dx = x - cx;
  let sx = select(sxR, sxL, dx < 0.0);
  return length(vec2f(dx * sx, z - cz)) + wob * (vnoise(vec2f(x * 0.4 + 11.0, z * 0.4)) - 0.5);
}
fn rings(r: f32, f: f32, amp: f32) -> f32 {
  return amp * asymProf(fract(r * f), 0.3) * exp(-0.1 * r) * smoothstep(0.5, 1.3, r);
}

fn rawH(x: f32, z: f32) -> f32 {
  let comp = u.a.w;
  if (comp < 0.5) {
    return dunesH(x, z);
  } else if (comp < 1.5) {
    let z0 = 2.2 - 0.12 * x * x;
    let dz = z - z0;
    let prof = select(exp(-dz * dz * 0.7), exp(-dz * dz * 3.0), dz > 0.0);
    return -1.2 + 1.6 * prof + 0.02 * sin(z * 8.0 + x * 0.6);
  } else if (comp < 2.5) {
    return -1.0 + 0.07 * sin(z * 7.0 + 0.9 * sin(x * 0.8)) + 0.2 * sin(x * 0.35 + z * 0.2);
  } else if (comp < 3.5) {
    let dz = z - 2.5 - 0.3 * sin(0.4 * x);
    let prof = select(exp(-dz * dz * 0.35), exp(-dz * dz * 1.6), dz > 0.0);
    return -1.2 + 1.9 * prof * (0.85 + 0.15 * sin(0.5 * x));
  } else if (comp < 4.5) {
    return -1.2 + 0.45 * (dunesH(x, z) + 1.3);
  } else if (comp < 5.5) {
    let r = length(vec2f(x, z - 1.0));
    return -1.0 + 0.9 * exp(-r * r * 0.5) + 0.06 * sin(r * 7.0) * exp(-0.12 * r) * smoothstep(0.6, 1.4, r);
  } else if (comp < 6.5) {
    return -1.25 + 1.0 * asymDune(x, z) + 0.07 * rip(x, z, 1.2, 1.0);
  } else if (comp < 7.5) {
    return -1.0 + 0.3 * (vnoise(vec2f(x * 0.2, z * 0.2)) - 0.5) + 0.11 * rip(x, z, 1.0, 1.6);
  } else if (comp < 8.5) {
    let r = length(vec2f((x - 1.6) * 0.8, z - 1.5));
    let mound = 0.9 * exp(-r * r * 0.35);
    let ph = 1.3 * (z * 0.9 + x * 0.35) + 1.2 * vnoise(vec2f(x * 0.3, z * 0.3)) + 1.8 * exp(-r * r * 0.25);
    let damp = 1.0 - smoothstep(0.3, 0.8, mound / 0.9);
    return -1.0 + mound + 0.09 * asymProf(fract(ph), 0.24) * damp;
  } else if (comp < 9.5) {
    let s = fract(asymPhase(x, z));
    let lw = mix(0.12, 0.38, clamp(u.wv.z, 0.0, 1.0));
    let windward = 1.0 - smoothstep(0.55, 1.0 - lw, s);
    return -1.25 + 1.1 * asymDune(x, z) + 0.07 * rip(x, z, 1.3, 0.8) * windward;
  } else if (comp < 10.5) {
    let r0 = length(vec2f(x + 1.8, z - 1.2));
    let r = rdist(x, z, -1.8, 1.2, 0.85, 0.85, 0.6);
    return -1.0 + 0.85 * exp(-r0 * r0 * 0.5) + rings(r, 1.1, 0.1);
  } else if (comp < 11.5) {
    let r1 = length(vec2f(x + 1.4, z - 0.8));
    let r2 = length(vec2f(x - 2.0, z - 2.4));
    let m = 0.8 * exp(-r1 * r1 * 0.5) + 0.45 * exp(-r2 * r2 * 0.9);
    let a = rdist(x, z, -1.4, 0.8, 1.0, 1.0, 0.4);
    let b = rdist(x, z, 2.0, 2.4, 1.0, 1.0, 0.4) + 0.3;
    let k = 0.8;
    let hh = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    let d = mix(b, a, hh) - k * hh * (1.0 - hh);
    return -1.0 + m + 0.09 * asymProf(fract(d * 1.1), 0.3) * exp(-0.08 * d) * smoothstep(0.4, 1.1, min(r1, r2 * 1.4));
  } else if (comp < 12.5) {
    let r0 = length(vec2f(x - 1.2, z - 1.4));
    let r = rdist(x, z, 1.2, 1.4, 1.0, 0.7, 0.5);
    let bowl = -0.35 * exp(-r0 * r0 * 0.6) + 0.12 * exp(-(r0 - 1.3) * (r0 - 1.3) * 3.0);
    return -1.0 + bowl + rings(r, 1.2, 0.1) * smoothstep(1.0, 1.8, r0);
  }
  let r0 = length(vec2f(x - 0.6, z - 1.3));
  let r = rdist(x, z, 0.6, 1.3, 1.0, 0.6, 0.4);
  return -1.0 + 0.75 * exp(-r0 * r0 * 0.55) + rings(r, 1.1, 0.1);
}

fn hgt(x: f32, z: f32) -> f32 {
  let amp = u.wv.x;
  let sc = max(u.wv.y, 0.1);
  let base = -1.2;
  let h = rawH(x / sc, (z - 1.0) / sc + 1.0);
  return base + (h - base) * amp * sc;
}

fn peakPos(comp: f32) -> vec3f {
  if (comp > 0.5 && comp < 1.5) { return vec3f(0.0, 0.47, 2.2); }
  if (comp > 3.5 && comp < 4.5) { return vec3f(0.0, 0.27, 1.0); }
  if (comp > 4.5 && comp < 5.5) { return vec3f(0.0, -0.03, 1.0); }
  return vec3f(0.0, 100.0, 0.0);
}

fn objects(p: vec3f) -> f32 {
  var d: f32 = 100000.0;
  if (u.a.w > 3.5 && u.a.w < 4.5) { d = length(p - vec3f(0.0, -1.1, 1.0)) - 1.3; }
  if (u.bg.w > 0.5) { d = min(d, length(p - peakPos(u.a.w)) - 0.07); }
  return d;
}

fn scene(p: vec3f) -> f32 {
  let k = 0.28 / max(u.wv.x, 1.0);
  return min((p.y - hgt(p.x, p.z)) * k, objects(p));
}

fn march(ro: vec3f, rd: vec3f) -> f32 {
  var t: f32 = 0.0;
  for (var i: i32 = 0; i < 360; i = i + 1) {
    let d = scene(ro + rd * t);
    if (d < 0.0005 * (1.0 + t)) { return t; }
    t = t + d;
    if (t > 45.0) { break; }
  }
  return -1.0;
}

fn calcNormal(p: vec3f) -> vec3f {
  let e = vec2f(0.002, 0.0);
  return normalize(vec3f(
    scene(p + e.xyy) - scene(p - e.xyy),
    scene(p + e.yxy) - scene(p - e.yxy),
    scene(p + e.yyx) - scene(p - e.yyx)));
}

fn softShadow(ro: vec3f, rd: vec3f) -> f32 {
  var res: f32 = 1.0;
  var t: f32 = 0.04;
  for (var i: i32 = 0; i < 64; i = i + 1) {
    let h = scene(ro + rd * t);
    res = min(res, 10.0 * h / t);
    t = t + clamp(h, 0.02, 0.35);
    if (res < 0.001 || t > 14.0) { break; }
  }
  return clamp(res, 0.0, 1.0);
}

@fragment fn fs_main(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = u.a.xy;
  let rs = max(u.a.z, 0.0001);
  let uv = (pos.xy - 0.5 * res) / res.y * vec2f(1.0, -1.0);
  let zoom = u.c.w;
  let shift = u.ink.w;
  let camH = u.acc.w;
  let ro = vec3f(-shift * 3.0, camH, -7.0);
  let ta = vec3f(-shift * 3.0, -0.9, 2.0);
  let fw = normalize(ta - ro);
  let rt = normalize(cross(vec3f(0.0, 1.0, 0.0), fw));
  let up = cross(fw, rt);
  let rd = normalize(uv.x * rt + uv.y * up + fw * (2.0 * zoom));
  let la = u.b.z;
  let lh = u.b.w;
  let L = normalize(vec3f(cos(la) * cos(lh), sin(lh), sin(la) * cos(lh)));

  var lum: f32 = 0.0;
  var accent: f32 = 0.0;
  let t = march(ro, rd);
  if (t > 0.0) {
    let p = ro + rd * t;
    if (u.bg.w > 0.5 && length(p - peakPos(u.a.w)) < 0.075) { accent = 1.0; }
    let n = calcNormal(p);
    let dif = max(dot(n, L), 0.0);
    let sh = softShadow(p + n * 0.02, L);
    let rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * max(dot(n, L) + 0.3, 0.0);
    let spec = pow(max(dot(reflect(-L, n), -rd), 0.0), 8.0);
    lum = dif * sh * 0.95 + rim * 0.15 + spec * 0.12 * sh + 0.008;
    lum = lum * exp(-0.07 * max(t - 7.0, 0.0));
  } else {
    lum = 0.07 * exp(-2.5 * length(uv - vec2f(L.x, L.y) * 0.7));
  }
  lum = clamp(lum, 0.0, 1.0);
  let vig = 1.0 - u.c.z * smoothstep(0.35, 1.2, length(uv));
  lum = lum * vig;
  let tgt = pow(lum, u.b.y);

  let q = pos.xy / rs;
  let g = max(u.b.x, 0.3);
  let seedU = u32(max(u.c.y, 0.0));
  var cov: f32 = 0.0;
  for (var k: i32 = 0; k < 2; k = k + 1) {
    let fine = k == 1;
    let cell = g * select(1.0, 0.62, fine);
    let gp = q / cell;
    let id = floor(gp);
    let f = fract(gp);
    let base = seedU * 16u + u32(k) * 8u;
    let o = vec2f(hashU(id, base + 1u), hashU(id, base + 2u)) * 0.6 + 0.2;
    let r = 0.28 + 0.12 * hashU(id, base + 3u);
    let d = length(f - o);
    let aa = 0.7 / max(cell * rs, 0.5);
    let dotm = 1.0 - smoothstep(r - aa, r + aa, d);
    let thresh = select(tgt, max(tgt * 1.4 - 0.25, 0.0), fine);
    let on = step(hashU(id, base + 4u), thresh);
    cov = max(cov, dotm * on);
  }
  let solidTone = smoothstep(0.93, 1.0, tgt);
  let v = clamp(max(cov, solidTone) + u.c.x * tgt, 0.0, 1.0);
  var col = mix(u.bg.rgb, u.ink.rgb, v);
  col = mix(col, u.acc.rgb, accent);
  return vec4f(col, 1.0);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniforms = device.createBuffer({
        size: 112,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
function render(device, frame) {
    var params = frame.params || {};
    function num(v, fallback) {
        var n = Number(v);
        return Number.isFinite(n) ? n : fallback;
    }
    function ch(color, c, fallback) {
        if (!color)
            return fallback;
        return num(color[c], fallback);
    }
    var ink = params.ink;
    var bg = params.background;
    var acc = params.accent;
    var accentOn = params.showAccent === true ? 1 : 0;
    var deg = Math.PI / 180;
    device.queue.writeBuffer(frame.state.uniforms, 0, new Float32Array([
        frame.output.width, frame.output.height, num(frame.renderScale, 1), num(params.composition, 0),
        num(params.grain, 1.6), num(params.contrast, 1.3), num(params.lightAngle, 160) * deg, num(params.lightHeight, 14) * deg,
        num(params.tone, 0.04), num(params.seed, 7), num(params.vignette, 0.55), num(params.zoom, 1),
        ch(ink, 'r', 1), ch(ink, 'g', 1), ch(ink, 'b', 1), num(params.subjectX, 0),
        ch(bg, 'r', 0), ch(bg, 'g', 0), ch(bg, 'b', 0), accentOn,
        ch(acc, 'r', 0.55), ch(acc, 'g', 0.95), ch(acc, 'b', 0.72), num(params.cameraHeight, 1),
        num(params.waveHeight, 1), num(params.waveScale, 1), num(params.roundness, 0.6), 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: frame.state.uniforms } }],
    });
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
var manifest = {
  "isAnimated": false,
  "name": "Foresight Grain Dunes",
  "renderScaleAware": true,
  "usesMouse": false,
  "version": 3
};
return { setup: setup, render: render, manifest: manifest };
})();

/* ---------- Figma shader module: "Foresight BG · Dappled" (paper ground for the Hybrid light bands, Figma 258:16154). Verbatim. ---------- */
window.FS_SHADERS = window.FS_SHADERS || {};
window.FS_SHADERS.paper = (function () {
function setup(device, frame) {
    var wgsl = `diagnostic(off,derivative_uniformity);
struct U {
  paper: vec4f,
  ink: vec4f,
  a: vec4f,
  b: vec4f,
  c: vec4f,
};
@group(0) @binding(0) var<uniform> u: U;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs_main(in: VsIn) -> VsOut {
  var o: VsOut;
  o.position = vec4f(in.pos, 0.0, 1.0);
  o.uv = in.uv;
  return o;
}

fn hash(p0: vec2f) -> f32 {
  var p = fract(p0 * vec2f(123.34, 456.21));
  p = p + dot(p, p + 45.32);
  return fract(p.x * p.y);
}

fn vnoise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), w.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), w.x), w.y);
}

fn fbm(p0: vec2f) -> f32 {
  var p = p0;
  var v = 0.0;
  var amp = 0.5;
  for (var i = 0; i < 5; i = i + 1) {
    v = v + amp * vnoise(p);
    p = vec2f(1.6 * p.x - 1.2 * p.y, 1.2 * p.x + 1.6 * p.y);
    amp = amp * 0.5;
  }
  return v;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let res = u.a.xy / u.a.z;
  let p = uv * res;
  let t = u.a.w * u.b.z * 0.018;
  let q0 = p / (900.0 * max(u.b.y, 0.05));
  let q = vec2f(fbm(q0 * 1.1 + vec2f(0.0, t)), fbm(q0 * 1.1 + vec2f(5.2, 1.3) - t));
  let n = fbm(q0 * 1.5 + q * 1.9 + vec2f(t * 0.6, -t * 0.4));
  let shade = clamp(smoothstep(0.38, 0.70, n) * 0.85 * u.b.x, 0.0, 1.0);
  var col = mix(u.paper.rgb, u.ink.rgb, shade);
  let weave = step(0.5, fract(p.x * 0.5)) * step(0.5, fract(p.y * 0.5));
  col = col - vec3f(weave * 0.012 * shade);
  col = col + vec3f((hash(floor(p)) - 0.5) * 0.06 * u.b.w);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniforms = device.createBuffer({
        size: 80,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
function render(device, frame) {
    var params = frame.params || {};
    function num(v, fallback) {
        var n = Number(v);
        return Number.isFinite(n) ? n : fallback;
    }
    function rgba(c, fallback) {
        var src = c || {};
        return [num(src.r, fallback[0]), num(src.g, fallback[1]), num(src.b, fallback[2]), num(src.a, 1)];
    }
    var seconds = (num(frame.time, 0) * 0.001) % 10000;
    var data = new Float32Array(20);
    data.set(rgba(params.paper, [0.996, 0.992, 0.98]), 0);
    data.set(rgba(params.shadow, [0.87, 0.864, 0.852]), 4);
    data.set([frame.output.width, frame.output.height, num(frame.renderScale, 1) || 1, seconds], 8);
    data.set([num(params.intensity, 1), num(params.scale, 1), num(params.speed, 1), num(params.grain, 0.5)], 12);
    data.set([0, 0, 0, 0], 16);
    device.queue.writeBuffer(frame.state.uniforms, 0, data);
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: frame.state.uniforms } }],
    });
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
var manifest = {
  "isAnimated": true,
  "name": "Foresight BG · Dappled",
  "renderScaleAware": true,
  "usesMouse": false,
  "version": 3
}
return { setup: setup, render: render, manifest: manifest };
})();

/* ---------- Shader host: runs the Figma shader modules' setup/render on WebGPU ---------- */
(function () {
  var PARAMS = {
    emi: { background: { r: 0, g: 0, b: 0, a: 1 }, zoom: 1, subjectX: 0, composition: 0, lightAngle: 160, vignette: 0.550000011920929, tone: 0.03999999910593033, grain: 1.600000023841858, accent: { r: 0.550000011920929, g: 0.949999988079071, b: 0.7200000286102295, a: 1 }, waveScale: 1, showAccent: false, cameraHeight: 1, ink: { r: 1, g: 1, b: 1, a: 1 }, lightHeight: 14, contrast: 1.2999999523162842, waveHeight: 1, seed: 7 },
    'control-light': null, // filled below: the control params with a white ground and grey grain (Hybrid)
    paper: { grain: 0.5, scale: 1, intensity: 1, shadow: { r: 0.8700000047683716, g: 0.8640000224113464, b: 0.8519999980926514, a: 1 }, paper: { r: 0.9959999918937683, g: 0.9919999837875366, b: 0.9800000190734863, a: 1 }, speed: 1 },
    control: { background: { r: 0, g: 0, b: 0, a: 1 }, zoom: 1, subjectX: 0, composition: 0, lightAngle: 160, vignette: 0.550000011920929, tone: 0.03999999910593033, roundness: 0.6000000238418579, grain: 1.600000023841858, accent: { r: 0.550000011920929, g: 0.949999988079071, b: 0.7200000286102295, a: 1 }, waveScale: 1, showAccent: false, cameraHeight: 1, ink: { r: 1, g: 1, b: 1, a: 1 } /* white, to match the diagram panel (Agentation note; Figma had mint) */, lightHeight: 14, contrast: 1.2999999523162842, waveHeight: 1, seed: 7 }
  };
  PARAMS['control-light'] = Object.assign({}, PARAMS.control, { background: { r: 1, g: 1, b: 1, a: 1 }, ink: { r: 0.62, g: 0.62, b: 0.6, a: 1 } });
  window.FS_SHADERS['control-light'] = window.FS_SHADERS.control;
  function rgb(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number);
    return v.length === 3 && v.every(Number.isFinite) ? { r: v[0] / 255, g: v[1] / 255, b: v[2] / 255, a: 1 } : fallback;
  }
  async function start() {
    if (!navigator.gpu) return;
    Object.keys(PARAMS).forEach(function (k) {
      if (k === 'paper' || k === 'control-light') return;
      PARAMS[k].background = rgb('--shader-bg', PARAMS[k].background);
      PARAMS[k].ink = rgb('--shader-ink', PARAMS[k].ink);
    });
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return;
    var device = await adapter.requestDevice();
    var format = navigator.gpu.getPreferredCanvasFormat();
    document.querySelectorAll('canvas[data-shader]').forEach(function (canvas) {
      var key = canvas.dataset.shader, mod = window.FS_SHADERS[key];
      var ctx = canvas.getContext('webgpu');
      ctx.configure({ device: device, format: format, alphaMode: 'premultiplied' });
      var frame = { state: {}, params: PARAMS[key], renderScale: 1, output: null, time: 0 };
      mod.setup(device, frame);
      var pending = false;
      var animated = mod.manifest && mod.manifest.isAnimated;
      var maxDpr = key === 'paper' ? 1 : 2; // the paper is a soft texture; 1x keeps the full-screen pass cheap
      function draw() {
        pending = false;
        var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        frame.renderScale = dpr;
        frame.output = ctx.getCurrentTexture();
        mod.render(device, frame);
      }
      new ResizeObserver(function () { if (!pending) { pending = true; requestAnimationFrame(draw); } }).observe(canvas);
      // Animated modules (the paper) drift slowly: ~20fps is plenty, and nothing runs for reduced motion.
      if (animated && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        var last = 0;
        (function tick(t) {
          if (t - last > 50) { last = t; frame.time = t; draw(); }
          requestAnimationFrame(tick);
        })(0);
      }
    });
  }
  start().catch(function (e) { console.warn('Shader fill unavailable:', e); });
})();

/* ---------- Rail: mark the pieces that currently sit over the hero photo ---------- */
(function () {
  var hero = document.getElementById('top');
  if (!hero) return;
  var rail = document.querySelector('.rail');
  var parts = Array.prototype.slice.call(document.querySelectorAll('.wordmark, .index, .demo'));
  function update() {
    var edge = hero.getBoundingClientRect().bottom;
    parts.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var over = (r.top + r.bottom) / 2 < edge;
      el.classList.toggle('over-hero', over);
      if (el.classList.contains('wordmark')) rail.classList.toggle('over-hero', over);
    });
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* ---------- You stay in control: timed accordion + stacking layers (was scroll-linked) ---------- */
/* Scroll drives both the layers stacking and each step's 3px progress line (--fill) together (Agentation note) */
(function () {
  var track = document.getElementById('control-track');
  if (!track) return;
  var items = Array.prototype.slice.call(document.querySelectorAll('.acc-item'));
  var slabs = Array.prototype.slice.call(document.querySelectorAll('.slab'));
  var stack = document.getElementById('stack');
  var fit = document.getElementById('stack-fit');
  var stage = document.getElementById('stage');
  var N = items.length, GAP = 41.55, DROP = 240;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = -1;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  // Time drives the steps now, not scroll (Agentation notes): each step's bar fills over STEP ms, then the next step
  // opens and its layer drops in. It runs only while the section is on screen and pauses while the pointer is over the
  // text column; after the last step it holds, then the layers lift away and it starts again.
  var STEP = 4500, HOLD = 1200, REWIND = 600; // a bit quicker (Agentation note)
  var tp = 0, phase = 'run', phaseT = 0, last = 0, hovering = false, onScreen = false;
  function progress() { return tp; }

  function fitStack() {
    var cs = getComputedStyle(stage);
    var aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var s = Math.min(1, aw / 459.92, ah / 319.52);
    fit.style.transform = 'scale(' + Math.max(s, 0.3) + ')';
  }

  function render() {
    var p = progress();
    var seg = 1 / N;
    // Slab k arrives across the boundary into its segment; slab 0 is there from the start.
    var arrived = slabs.map(function (_, k) {
      if (k === 0) return 1;
      var t = clamp((p - (k * seg - 0.10)) / 0.16);
      return reduce ? (t > 0.5 ? 1 : 0) : ease(t);
    });
    var count = arrived.reduce(function (a, b) { return a + b; }, 0);
    // Keep the visible stack centred in the panel as it grows.
    stack.style.transform = 'translateY(' + (-(N - count) * GAP / 2) + 'px)';
    slabs.forEach(function (el, k) {
      var e = arrived[k];
      el.style.transform = 'translateY(' + (-(1 - e) * DROP) + 'px)';
      el.style.opacity = e;
      var isTop = k === N - 1 || arrived[k + 1] < 0.5;
      el.querySelector('.slab-label').style.opacity = isTop ? 1 : 0;
      el.classList.toggle('is-top', isTop);   // active layer: teal top face (CSS)
    });

    var active = 0;
    for (var k = 0; k < N; k++) if (arrived[k] >= 0.5) active = k;
    // Each step's bar runs 0 -> 1 across the exact stretch where that step is open (a step opens once its slab is
    // half arrived, a little before its segment starts), so a bar never snaps to full or sits empty (Agentation note).
    function openAt(k) {
      if (k <= 0) return 0;
      if (k >= N) return 1;
      return k * seg - 0.10 + (reduce ? 0.5 : 1 - Math.pow(0.5, 1 / 3)) * 0.16;
    }
    items.forEach(function (it, k) {
      var fill = k !== active ? 0 : clamp((p - openAt(k)) / (openAt(k + 1) - openAt(k))); // finished steps go back to the grey track (Agentation note)
      it.style.setProperty('--fill', fill.toFixed(3));
    });
    if (active !== current) {
      current = active;
      items.forEach(function (it, k) {
        var open = k === active;
        it.classList.toggle('is-open', open);
        it.querySelector('.acc-head').setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }

  var left = document.querySelector('.control-left');
  if (left) {
    left.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    left.addEventListener('pointerleave', function () { hovering = false; });
  }
  new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }, { threshold: 0.35 }).observe(track);
  function tick(now) {
    var dt = last ? Math.min(now - last, 100) : 0; last = now;
    if (onScreen && !hovering && !document.hidden) {
      if (phase === 'run') {
        tp = Math.min(1, tp + dt / (N * STEP));
        if (tp >= 1) { phase = 'hold'; phaseT = 0; }
      } else if (phase === 'hold') {
        phaseT += dt; if (phaseT >= HOLD) { phase = 'rewind'; phaseT = 0; }
      } else {
        phaseT += dt; tp = Math.max(0, 1 - phaseT / REWIND);
        if (tp <= 0) { tp = 0; phase = 'run'; }
      }
      render();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener('resize', function () { fitStack(); render(); });
  new ResizeObserver(fitStack).observe(stage);

  // Clicking a step jumps straight to it (its bar starts from empty).
  items.forEach(function (it, k) {
    it.querySelector('.acc-head').addEventListener('click', function () {
      var seg = 1 / N;
      tp = k === 0 ? 0 : Math.min(1, k * seg - 0.10 + 0.034); phase = 'run'; render();
    });
  });

  fitStack();
  render();
})();

/* ---------- Emi diagram: beads flow Foresight-1 -> each card -> outcomes (mint),
   rest 1s, then feed back outcomes -> Foresight-1 (white). Agentation note. ---------- */
(function () {
  var inners = document.querySelectorAll('.emi-inner');
  if (!inners.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; // still: wires drawn, beads stay hidden
  var NS = 'http://www.w3.org/2000/svg';
  var FWD = 7000, REST = 1000, BACK = 7000, TRAIN = 2, GAP = 0.03; // two equal beads per route, close together (Agentation notes)
  var CYCLE = FWD + REST + BACK + REST;

  // Polyline with rounded corners (radius r), as SVG path data.
  function rounded(pts, r) {
    var p = pts.filter(function (q, i) { return i === 0 || Math.abs(q[0] - pts[i - 1][0]) > .5 || Math.abs(q[1] - pts[i - 1][1]) > .5; });
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1];
      var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var rr = Math.min(r, l1 / 2, l2 / 2);
      var s = [b[0] - (b[0] - a[0]) / l1 * rr, b[1] - (b[1] - a[1]) / l1 * rr];
      var e = [b[0] + (c[0] - b[0]) / l2 * rr, b[1] + (c[1] - b[1]) / l2 * rr];
      d += ' L' + s[0] + ' ' + s[1] + ' Q' + b[0] + ' ' + b[1] + ' ' + e[0] + ' ' + e[1];
    }
    var z = p[p.length - 1];
    return d + ' L' + z[0] + ' ' + z[1];
  }

  inners.forEach(function (inner) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'emi-flow');
    svg.setAttribute('aria-hidden', 'true');
    inner.insertBefore(svg, inner.firstChild);
    inner.classList.add('has-wires'); // the HTML wire pieces step aside for the drawn ones
    var paths = [], beads = [];

    function build() {
      var box = inner.getBoundingClientRect();
      if (!box.width) return;
      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      svg.innerHTML = '';
      paths = []; beads = [];
      function R(el) { var r = el.getBoundingClientRect(); return { l: r.left - box.left, t: r.top - box.top, r: r.right - box.left, b: r.bottom - box.top, cx: (r.left + r.right) / 2 - box.left, cy: (r.top + r.bottom) / 2 - box.top }; }
      var orch = R(inner.querySelector('.orch-frame'));
      var rows = inner.querySelectorAll('.row3');
      var busOut = R(rows[0].querySelector('.bus')).cy;
      var cells = rows[0].querySelectorAll('.cell');
      var cards = rows[1].querySelectorAll('.tilecard');
      var busBack = R(rows[2].querySelector('.bus')).cy;
      var loop = R(inner.querySelector('.loop'));
      var x0 = orch.cx;
      // the visible wires (Agentation notes): each network is ONE path, so joints are continuous at any pixel density
      // (the HTML pieces they replace snapped to the pixel grid separately). Centred on half pixels for a crisp 1px line.
      function px(v) { return Math.floor(v) + .5; }
      var wx0 = px(x0), wOut = px(busOut), wBack = px(busBack), dOut = '', dBack = '';
      for (var w = 0; w < cells.length; w++) {
        var cx = R(cells[w]).cx, wx = Math.abs(cx - x0) < 2 ? wx0 : px(cx), wc = R(cards[w]); // the middle line shares the trunk's exact x, so the intersection has no 1px jog
        dOut += rounded([[wx0, orch.b], [wx0, wOut], [wx, wOut], [wx, wc.t]], 14.84) + ' ';
        dBack += rounded([[wx, wc.b], [wx, wBack], [wx0, wBack], [wx0, loop.t]], 14.84) + ' ';
      }
      [['emi-wire', dOut], ['emi-wire emi-wire--m', dBack]].forEach(function (wd) {
        var wp = document.createElementNS(NS, 'path');
        wp.setAttribute('class', wd[0]); wp.setAttribute('d', wd[1]); wp.setAttribute('fill', 'none');
        svg.appendChild(wp);
      });
      for (var i = 0; i < cells.length; i++) {
        var xi = R(cells[i]).cx, card = R(cards[i]);
        var pts = [[x0, orch.b], [x0, busOut], [xi, busOut], [xi, card.t], [xi, card.b], [xi, busBack], [x0, busBack], [x0, loop.t]];
        var path = document.createElementNS(NS, 'path');
        path.setAttribute('d', rounded(pts, 14.84));
        path.setAttribute('fill', 'none');
        svg.appendChild(path);
        var len = path.getTotalLength();
        paths.push({ el: path, len: len });
        for (var k = 0; k < TRAIN; k++) {
          var c = document.createElementNS(NS, 'circle');
          c.setAttribute('r', 2.6); // both beads the same size (Agentation note)
          c.setAttribute('class', 'emi-bead'); c.style.opacity = 0;
          svg.appendChild(c);
          beads.push({ c: c, p: i, k: k });
        }
      }
    }

    var visible = false, start = performance.now(), raf = 0;
    function frame(now) {
      raf = 0;
      if (!visible || !paths.length) return;
      var t = (now - start) % CYCLE, prog = null, back = false;
      if (t < FWD) prog = t / FWD;
      else if (t >= FWD + REST && t < FWD + REST + BACK) { prog = (t - FWD - REST) / BACK; back = true; }
      svg.classList.toggle('is-back', back);
      beads.forEach(function (bd) {
        if (prog === null) { bd.c.style.opacity = 0; return; }
        var u = prog * (1 + GAP * (TRAIN - 1)) - bd.k * GAP;         // trailing beads start a little later
        if (u < 0 || u > 1) { bd.c.style.opacity = 0; return; }
        var e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;  // ease in-out
        var P = paths[bd.p], at = (back ? 1 - e : e) * P.len;
        var pt = P.el.getPointAtLength(at);
        bd.c.setAttribute('cx', pt.x); bd.c.setAttribute('cy', pt.y);
        bd.c.style.opacity = (1 - bd.k * .15) * Math.min(1, u * 12, (1 - u) * 12);
      });
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (visible && !raf && !reduce) raf = requestAnimationFrame(frame); }

    build();
    if ('ResizeObserver' in window) new ResizeObserver(build).observe(inner);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }).observe(inner);
  });
})();


/* ---------- Hybrid: rail ink follows the band underneath (light paper vs black) ---------- */
(function () {
  var bands = Array.prototype.slice.call(document.querySelectorAll('.tone-light, .tone-dark, .hero, .msi-hero, .cm-hero, .co-hero'));
  if (!bands.length) return;
  var rail = document.querySelector('.rail');
  var parts = Array.prototype.slice.call(document.querySelectorAll('.wordmark, .index-links a, .demo')); // each link switches on its own (Agentation note)
  function lightAt(y) {
    for (var i = 0; i < bands.length; i++) {
      var r = bands[i].getBoundingClientRect();
      if (y >= r.top && y < r.bottom) return bands[i].classList.contains('tone-light') && !bands[i].closest('.tone-dark');
    }
    return false;
  }
  var ticking = false;
  function update() {
    ticking = false;
    parts.forEach(function (el) {
      var r = el.getBoundingClientRect();
      el.classList.toggle('on-light', lightAt((r.top + r.bottom) / 2));
    });
    var w = document.querySelector('.wordmark');
    if (w && rail) rail.classList.toggle('on-light', w.classList.contains('on-light'));
    // The bar's tint blends with scroll instead of flipping: it takes the share of its own height that sits over a
    // light band (sampled at 9 points), mixing near-black (10) to white (255) as a band edge passes under it (Agentation note)
    if (rail) {
      var rr = rail.getBoundingClientRect(), n = 0, K = 8;
      for (var i = 0; i <= K; i++) if (lightAt(rr.top + (rr.height - 1) * i / K)) n++;
      var v = Math.round(10 + 245 * (n / (K + 1)));
      rail.style.setProperty('--rail-wash', v + ',' + v + ',' + v);
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
})();



/* Email and phone links. Many visitors have no default mail app (webmail only), so a bare mailto: can do nothing:
   clicking copies the address and shows a short "Copied" note under the link, and the mailto still goes
   through for anyone with a mail app. Phone links open the dialer on phones (coarse pointer); on computers,
   which usually can't place calls, the click copies the number and shows "Copied" instead. */
(function () {
  function note(a, text) {
    var n = a.querySelector('.copy-note');
    if (!n) { n = document.createElement('span'); n.className = 'copy-note'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); a.appendChild(n); }
    n.textContent = text;
    clearTimeout(n._t); n.classList.add('is-on');
    n._t = setTimeout(function () { n.classList.remove('is-on'); }, 2200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); } finally { t.remove(); }
    });
  }
  var phone = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"], a[href^="tel:"]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('tel:') === 0) {
      if (phone) return; // let the phone open its dialer
      e.preventDefault();
      var num = (a.textContent.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/) || [href.slice(4)])[0];
      copy(num).then(function () { note(a, 'Copied'); }, function () { note(a, num); });
      return;
    }
    var addr = decodeURIComponent(href.slice(7).split('?')[0]);
    copy(addr).then(function () { note(a, 'Copied'); }, function () { note(a, addr); });
  });
})();

/* Phone menu (Agentation note): at 900px and narrower the top bar's Book a demo gives way to a three-line menu button.
   It opens a black panel from the right with the three pages and Book a demo in one column. Esc, the close button,
   the dimmed backdrop or any link closes it. Built here so all four pages get the same menu. */
(function () {
  var rail = document.querySelector('.rail'), links = document.querySelector('.rail .index-links'), demo = document.querySelector('.rail .demo');
  if (!rail || !links) return;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'menu-btn'; btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'menu-panel');
  // drawn as one SVG on whole-pixel rows so all three lines render at the same weight (Agentation note)
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  rail.appendChild(btn);

  var back = document.createElement('div'); back.className = 'menu-backdrop';
  var panel = document.createElement('div');
  panel.className = 'menu-panel'; panel.id = 'menu-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Menu');
  panel.innerHTML = '<button type="button" class="menu-close" aria-label="Close menu"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="4.5"/><path d="M15.5 8v8"/></svg></button><nav class="menu-links" aria-label="Pages"></nav>';
  var nav = panel.querySelector('.menu-links');
  Array.prototype.forEach.call(links.querySelectorAll('a'), function (a) {
    var c = document.createElement('a'); c.href = a.getAttribute('href'); c.textContent = a.textContent;
    if (a.classList.contains('is-current')) { c.className = 'is-current'; c.setAttribute('aria-current', 'page'); }
    nav.appendChild(c);
  });
  if (demo) { var d = demo.cloneNode(true); d.className = 'demo menu-demo'; d.removeAttribute('id'); nav.appendChild(d); }
  document.body.appendChild(back); document.body.appendChild(panel);

  function set(open) {
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('.menu-close').focus(); else if (panel.contains(document.activeElement)) btn.focus();
  }
  btn.addEventListener('click', function () { set(true); });
  panel.querySelector('.menu-close').addEventListener('click', function () { set(false); });
  back.addEventListener('click', function () { set(false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.documentElement.classList.contains('menu-open')) set(false); });
  var wide = window.matchMedia('(min-width: 901px)');
  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function (m) { if (m.matches) set(false); });
})();

/* Models diagram on narrow screens (Agentation note): when it's wider than the screen it starts centred on Foresight-1,
   and visitors can swipe left or right to see the rest. Re-centres on resize until the visitor scrolls it themselves. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.emi-inner'), function (inner) {
    var sc = inner.parentNode, touched = false;
    function centre() { if (!touched && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; }
    ['pointerdown', 'wheel', 'touchstart'].forEach(function (ev) { sc.addEventListener(ev, function () { touched = true; }, { passive: true }); });
    centre();
    window.addEventListener('load', centre);
    if ('ResizeObserver' in window) new ResizeObserver(centre).observe(sc);
  });
})();

/* Nav page switch (Agentation note): on a plain click of another page in the rail, the current square scales down and fades out
   (styles.css .is-leaving, 140ms), then the page changes; the new page's square scales back in on load. Skipped for reduced motion,
   modifier or middle clicks, and new-tab links. */
(function () {
  var links = document.querySelector('.rail .index-links');
  if (!links) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  links.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || a.classList.contains('is-current') || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    if (still.matches || !links.querySelector('a.is-current')) return;
    e.preventDefault();
    links.classList.add('is-leaving');
    var href = a.href;
    setTimeout(function () { window.location.href = href; }, 140);
  });
  // coming back via the back button restores the page as it was left; show the square again
  window.addEventListener('pageshow', function (e) { if (e.persisted) links.classList.remove('is-leaving'); });
})();
