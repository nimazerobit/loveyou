import * as THREE from "three";

const TAU = Math.PI * 2;
const STEP = 0.043;
export const groundRadius = 2.52;
export const groundDepth = groundRadius * 0.78;
let seed = 62016;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

const foliage = [0x163c2b, 0x21583a, 0x347a4b, 0x419459, 0x67ad6c, 0x81bf87];
const cranberry = [0x84292c, 0xb83f3c, 0xe15d4d, 0xff876a, 0xffbb95];
const gold = [0x93602a, 0xb98230, 0xe0a747, 0xffcd6c, 0xffe6a1];
const blue = [0x1e4f76, 0x2a70a6, 0x428bc4, 0x61b2e2, 0xa2d9f1];
const violet = [0x53366c, 0x724d91, 0x9567b0, 0xb491cf, 0xe0b9e5];
const rose = [0x893d56, 0xa9576d, 0xcd7891, 0xe6a6b0, 0xffcede];
const ice = [0x557777, 0x729497, 0x96b6b5, 0xb9d4cb, 0xe4ebe0];

const tree = { xyz: [], rgb: [], props: [] };
const glow = { xyz: [], rgb: [], props: [] };
const snow = { xyz: [], rgb: [], props: [] };
const tint = new THREE.Color();

function add(
  layer,
  x,
  y,
  z,
  color,
  size = 1,
  sparkle = 0,
  glyph = Math.floor(random() * 8),
) {
  tint.setHex(color, THREE.LinearSRGBColorSpace);
  layer.xyz.push(x, y, z);
  layer.rgb.push(tint.r, tint.g, tint.b);
  layer.props.push(random(), size, sparkle, glyph);
}

const tiers = [
  { base: 0.52, height: 1.77, width: 1.86 },
  { base: 1.3, height: 1.62, width: 1.62 },
  { base: 2.1, height: 1.52, width: 1.38 },
  { base: 2.86, height: 1.45, width: 1.11 },
  { base: 3.58, height: 1.33, width: 0.85 },
  { base: 4.23, height: 1.09, width: 0.59 },
];

function tierRadius(tier, progress, angle) {
  const edge =
    1 +
    0.057 * Math.sin(angle * 9 + progress * 5 + tier.base) +
    0.038 * Math.sin(angle * 17 - progress * 6);
  return (
    tier.width *
    Math.pow(1 - progress, 1.2) *
    (0.76 + 0.24 * Math.min(progress * 16, 1)) *
    edge
  );
}

function treeRadius(y, angle) {
  let radius = 0.045;
  for (const tier of tiers) {
    const progress = (y - tier.base) / tier.height;
    if (progress >= 0 && progress < 1)
      radius = Math.max(radius, tierRadius(tier, progress, angle));
  }
  return radius;
}

for (const tier of tiers) {
  for (let height = 0; height < tier.height; height += STEP * 0.91) {
    const progress = height / tier.height;
    const radius = tierRadius(tier, progress, 0);
    const count = Math.max(4, Math.floor((TAU * radius) / STEP));
    for (let i = 0; i < count; i++) {
      if (random() < 0.08) continue;
      const angle = (TAU * (i + random() * 0.52)) / count;
      const r = tierRadius(tier, progress, angle) + (random() - 0.5) * 0.1;
      const drape =
        (Math.sin(angle * 7 + tier.base) + 0.6 * Math.sin(angle * 13)) *
        0.074 *
        (1 - progress);
      const y = tier.base + height + drape + (random() - 0.5) * 0.039;
      const light = (0.5 + 0.5 * Math.cos(angle + 0.78)) * 1.8;
      const index = Math.min(
        5,
        Math.floor(light + random() * 3.7 + (progress < 0.19 ? 0.55 : 0)),
      );
      const frosted = progress < 0.25 && Math.cos(angle * 5 + tier.base * 3) > 0.82;
      add(
        tree,
        Math.sin(angle) * r,
        y,
        Math.cos(angle) * r,
        frosted && index > 2 ? ice[index - 2] : foliage[index],
        0.78 + random() * 0.39,
        frosted ? 0.2 : 0,
      );
    }
  }
}

for (let i = 0; i < 3750; i++) {
  const a = random() * TAU;
  const r = Math.sqrt(random());
  const x = Math.sin(a) * r * groundRadius;
  const z = Math.cos(a) * r * groundDepth;
  const y = -0.07 + 0.1 * (1 - r) + (random() - 0.5) * 0.12;
  const color = ice[Math.floor(random() * (r < 0.63 ? 3 : 5))];
  add(tree, x, y, z, color, 0.7 + random() * 0.48, 0.04);
}

for (let i = 0; i < 550; i++) {
  const angle = i * 0.058;
  const y = 0.91 + (i / 550) * 3.91;
  const r = treeRadius(y, angle) + 0.095;
  const b = Math.floor(random() * 4);
  add(
    tree,
    r * Math.sin(angle),
    y,
    r * Math.cos(angle),
    cranberry[b],
    1.12,
    0.14,
  );
  add(
    tree,
    r * Math.sin(angle),
    y - 0.034,
    r * Math.cos(angle),
    i % 4 === 0 ? gold[2] : cranberry[0],
    0.79,
  );
}

for (let i = 0; i < 210; i++) {
  const y = 0.63 + random() * 4.44;
  const angle = random() * TAU;
  const r = treeRadius(y, angle) + 0.07;
  const colors = [gold[4], gold[3], ice[4], rose[4], blue[4]];
  add(
    tree,
    Math.sin(angle) * r,
    y,
    Math.cos(angle) * r,
    colors[i % 5],
    0.91 + random() * 0.53,
    0.9,
    8,
  );
}

function ornament(x, y, z, radius, palette) {
  const count = Math.round(
    (4 * Math.PI * radius * radius) / (STEP * STEP * 0.72),
  );
  for (let i = 0; i < count; i++) {
    const v = 1 - (2 * (i + 0.5)) / count;
    const angle = i * 2.39996323;
    const r = Math.sqrt(1 - v * v);
    const sx = Math.cos(angle) * r;
    const sz = Math.sin(angle) * r;
    const light = -0.5 * sx + 0.57 * v + 0.66 * sz;
    const color =
      palette[
        Math.max(
          0,
          Math.min(4, Math.floor(2.2 + 2.65 * light + random() * 0.62)),
        )
      ];
    add(
      tree,
      x + radius * sx,
      y + radius * v,
      z + radius * sz,
      color,
      1.04,
      0.18,
    );
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * TAU) / 6;
    add(
      tree,
      x + 0.05 * Math.cos(angle),
      y + radius * 0.92 + Math.floor(i / 6) * 0.032,
      z + 0.05 * Math.sin(angle),
      gold[2 + (i % 3)],
      0.9,
    );
  }
}

const baubles = [
  [0.69, -0.94, 0.19, cranberry],
  [0.74, 0.28, 0.2, cranberry],
  [0.91, 1.1, 0.18, gold],
  [1.01, -0.39, 0.17, blue],
  [1.13, 0.66, 0.16, gold],
  [1.36, -1.11, 0.16, gold],
  [1.46, 1.4, 0.15, rose],
  [1.53, -0.68, 0.18, cranberry],
  [1.73, 0.13, 0.16, ice],
  [1.86, 0.86, 0.16, blue],
  [1.98, 1.35, 0.15, cranberry],
  [2.0, -1.39, 0.15, cranberry],
  [2.11, -0.36, 0.12, rose],
  [2.21, 0.53, 0.18, gold],
  [2.43, -1.23, 0.15, gold],
  [2.6, -0.58, 0.16, ice],
  [2.69, 0.66, 0.15, blue],
  [2.79, 1.43, 0.14, gold],
  [2.94, -0.14, 0.16, gold],
  [3.04, 1.07, 0.16, cranberry],
  [3.22, -1.14, 0.14, rose],
  [3.52, 0.47, 0.12, ice],
  [3.72, -0.83, 0.14, cranberry],
  [3.82, 0.96, 0.14, cranberry],
  [4.06, -0.22, 0.14, gold],
  [4.2, 0.52, 0.12, gold],
  [4.38, 1.19, 0.12, rose],
  [4.55, -0.99, 0.11, cranberry],
  [4.8, 0.42, 0.087, gold],
  [4.93, -0.33, 0.08, rose],
];
for (const [y, angle, radius, palette] of baubles) {
  const r = treeRadius(y, angle) + radius * 0.39;
  ornament(r * Math.sin(angle), y, r * Math.cos(angle), radius, palette);
}
for (let i = 0; i < 38; i++) {
  const y = 0.76 + random() * 4.12;
  const angle = 1.64 + random() * 3.0;
  const radius = 0.088 + random() * 0.065;
  const r = treeRadius(y, angle) + radius * 0.38;
  ornament(
    Math.sin(angle) * r,
    y,
    Math.cos(angle) * r,
    radius,
    [gold, rose, cranberry, blue, ice][i % 5],
  );
}

function present(x, z, width, height, depth, angle, palette) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  function point(px, py, pz, color, sparkle = 0) {
    add(
      tree,
      x + px * cos + pz * sin,
      py,
      z + pz * cos - px * sin,
      color,
      0.94 + random() * 0.22,
      sparkle,
    );
  }
  const columns = Math.ceil(width / STEP);
  const rows = Math.ceil(height / STEP);
  const layers = Math.ceil(depth / STEP);
  for (let iy = 0; iy <= rows; iy++) {
    const y = (iy * height) / rows;
    for (let ix = 0; ix <= columns; ix++) {
      const px = (ix / columns - 0.5) * width;
      for (let iz = 0; iz <= layers; iz++) {
        const pz = (iz / layers - 0.5) * depth;
        const xEdge = ix === 0 || ix === columns;
        const zEdge = iz === 0 || iz === layers;
        const lid = iy === rows;
        if (!xEdge && !zEdge && !lid) continue;
        const ribbon =
          (Math.abs(px) < 0.083 && (zEdge || lid)) ||
          (Math.abs(pz) < 0.076 && (xEdge || lid));
        const light = lid ? 3 : zEdge ? 2 : 1;
        const color = ribbon
          ? gold[light + 1]
          : palette[
              Math.min(palette.length - 1, light + Math.floor(random() * 2))
            ];
        point(px, y, pz, color, ribbon ? 0.18 : 0.03);
      }
    }
  }
  for (const direction of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const a = (TAU * i) / 25;
      point(
        direction * (0.112 + Math.cos(a) * 0.105),
        height + 0.07 + Math.sin(a) * 0.055,
        Math.sin(a) * 0.077,
        gold[2 + (i % 3)],
        0.18,
      );
    }
  }
  point(0, height + 0.059, 0, gold[4], 0.22);
}

present(-1.59, 0.93, 0.61, 0.67, 0.54, -0.37, violet);
present(-0.97, 1.51, 0.77, 0.6, 0.63, 0.18, foliage);
present(-0.06, 1.78, 0.51, 0.39, 0.49, -0.21, cranberry);
present(0.7, 1.5, 0.72, 0.56, 0.64, 0.18, blue);
present(1.63, 0.91, 0.73, 0.63, 0.63, -0.32, cranberry);
present(-1.66, -0.67, 0.62, 0.51, 0.56, 0.26, blue);
present(1.52, -0.68, 0.66, 0.54, 0.58, 0.31, violet);
present(0.18, -1.51, 0.62, 0.5, 0.62, -0.2, cranberry);

const starY = 5.52;
const nameBase = 6.18;
export const nameTop = 6.93;
const star = Array.from({ length: 10 }, (_, i) => {
  const angle = Math.PI / 2 + (i * Math.PI) / 5;
  const radius = i % 2 === 0 ? 0.413 : 0.185;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
});

function inStar(x, y) {
  let inside = false;
  for (let i = 0, j = star.length - 1; i < star.length; j = i++) {
    const [x1, y1] = star[i];
    const [x2, y2] = star[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
      inside = !inside;
  }
  return inside;
}

add(glow, 0, starY, 0, 0xffb345, 23, 0.36, 9);
for (let y = -0.37; y <= 0.42; y += 0.035) {
  for (let x = -0.4; x <= 0.4; x += 0.035) {
    if (!inStar(x, y)) continue;
    for (const side of [-1, 1]) {
      const z = side * (0.09 - 0.07 * Math.min(1, Math.hypot(x, y) / 0.4));
      add(
        tree,
        x,
        starY + y,
        z,
        gold[2 + Math.floor(random() * 3)],
        0.91,
        0.38,
      );
    }
  }
}
for (let i = 0; i < star.length; i++) {
  const [x1, y1] = star[i];
  const [x2, y2] = star[(i + 1) % star.length];
  for (let j = 0; j < 10; j++) {
    add(
      tree,
      THREE.MathUtils.lerp(x1, x2, j / 10),
      starY + THREE.MathUtils.lerp(y1, y2, j / 10),
      0,
      gold[3 + (j % 2)],
      0.84,
      0.48,
    );
  }
}

for (let i = 0; i < 850; i++) {
  const x = random() * 2.12 - 1.06;
  const y = random() * 2.12 - 1.06;
  const z = (random() - 0.5) * 14;
  const size = i % 19 === 0 ? 0.78 : 0.18 + random() * 0.44;
  add(
    snow,
    x,
    y,
    z,
    [0x8db6a5, 0xa6c8b7, 0xd5e6db][i % 3],
    size,
    0.22,
    i % 19 === 0 ? 8 : 10,
  );
}

function makeAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = 16 * 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.font = "bold 25px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [i, glyph] of ["=", "·", ":", "+", "−", "≡", "x", "▪"].entries()) {
    ctx.fillText(glyph, i * 32 + 16, 17);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

function makeName() {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 160;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.font = "bold 116px Georgia, serif";
  ctx.textBaseline = "alphabetic";
  const name = "Hannah";
  const metrics = ctx.measureText(name);
  const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  const baseline = 20 + metrics.actualBoundingBoxAscent;
  ctx.fillStyle = "#fff";
  ctx.fillText(name, 16, baseline);

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const layer = { xyz: [], rgb: [], props: [] };
  const step = 4;
  for (let y = 20; y <= 20 + height; y += step) {
    for (let x = 16; x < 16 + metrics.width; x += step) {
      if (data[(y * canvas.width + x) * 4 + 3] < 145) continue;
      const px = ((x - 16) / metrics.width - 0.5) * 3.75;
      const py = nameTop - ((y - 20) / height) * (nameTop - nameBase);
      const tintIndex = Math.min(4, 2 + Math.floor(random() * 2 + (py - nameBase)));
      const thickness = 0.065 + 0.03 * random();
      add(layer, px, py, thickness, gold[tintIndex], 0.86 + random() * 0.22, 0.52, 7);
      add(layer, px, py, -thickness, gold[tintIndex - 1], 0.78, 0.22, 7);
    }
  }
  return layer;
}

export function createScene() {
  const atlas = makeAtlas();
  const uniforms = {
    uAtlas: { value: atlas },
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uPixels: { value: 100 },
    uSnowPixels: { value: 5 },
    uFrame: { value: new THREE.Vector2() },
  };
  const vertexShader = `
    uniform float uTime, uIntro, uPixels, uSnowPixels;
    uniform vec2 uFrame;
    attribute vec3 tint;
    attribute vec4 info;
    varying vec3 vTint;
    varying float vAlpha, vGlyph;
    void main() {
      vec3 p = position;
      float settle = 1.0;
      float phase = info.x * 6.28318;
      float pulse = .5 + .5 * sin(uTime * (1.3 + info.x * 2.1) + phase * 3.0);
      #ifdef SNOW
        p.y = mod(p.y + 1.06 - uTime * (.14 + .26 * info.x) / uFrame.y, 2.12) - 1.06;
        p.x += (sin(uTime * .46 + phase) * .13 + cos(uTime * .19 + phase) * .19) / uFrame.x;
        p.x = mod(p.x + 1.06, 2.12) - 1.06;
        vec4 viewPosition = vec4(p.xy * uFrame, p.z - 12.0, 1.0);
        viewPosition.y -= projectionMatrix[3].y * uFrame.y;
        vAlpha = (.22 + .53 * info.x) * (.68 + .32 * pulse);
        float pointPixels = uSnowPixels;
      #else
        vAlpha = .79 + .18 * pulse;
        if (uIntro < 2.85) {
          float start = .12 + clamp((p.y + .15) / 6.2, 0.0, 1.0) * 1.50 + info.x * .21;
          #ifdef NAME
            start = 1.94 + info.x * .14;
          #endif
          if (info.w == 9.0) start = 1.98;
          settle = smoothstep(start, start + .76, uIntro);
          float spread = 1.0 - settle;
          float rotation = spread * (1.58 + p.y * .28);
          float sine = sin(rotation);
          float cosine = cos(rotation);
          p.xz = mat2(cosine, -sine, sine, cosine) * p.xz;
          p.xz *= 1.0 + spread * 3.0;
          p.x += cos(phase) * spread * 2.1;
          p.z += sin(phase) * spread * 2.1;
          p.y += spread * (.92 + info.x * 1.32);
          float wave = exp(-8.0 * abs((uIntro - start) - .55)) * (1.0 - smoothstep(2.35, 2.85, uIntro));
          vAlpha = smoothstep(0.0, .64, settle) * (vAlpha + .28 * wave);
        }
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
        float pointPixels = uPixels * .070;
      #endif
      vTint = tint * (.88 + info.z * (.14 + .48 * pulse * pulse * pulse));
      vGlyph = info.w;
      float depth = clamp(12.0 / -viewPosition.z, .63, 1.55);
      gl_PointSize = max(1.0, pointPixels * info.y * depth * mix(.48, 1.0, settle));
      gl_Position = projectionMatrix * viewPosition;
    }
  `;
  const fragmentShader = `
    uniform sampler2D uAtlas;
    varying vec3 vTint;
    varying float vAlpha, vGlyph;
    void main() {
      vec2 p = abs(gl_PointCoord - .5);
      float radius = length(p) * 2.0;
      float shape;
      if (vGlyph == 9.0) {
        shape = exp(-radius * radius * 9.0) * .17;
      } else if (vGlyph == 8.0) {
        shape = max(exp(-radius * radius * 7.0) * .54,
          max((1.0 - smoothstep(.035, .105, p.x)) * (1.0 - smoothstep(.08, .50, p.y)),
              (1.0 - smoothstep(.035, .105, p.y)) * (1.0 - smoothstep(.08, .50, p.x))));
      } else if (vGlyph == 10.0) {
        shape = 1.0 - smoothstep(.08, .94, radius);
      } else {
        vec2 uv = vec2((vGlyph + gl_PointCoord.x) / 16.0, gl_PointCoord.y);
        shape = texture2D(uAtlas, uv).a;
      }
      float alpha = vAlpha * shape;
      if (alpha < .038) discard;
      gl_FragColor = vec4(vTint, alpha);
    }
  `;

  function points(layer, defines = {}, depthWrite = true) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(layer.xyz, 3),
    );
    geometry.setAttribute(
      "tint",
      new THREE.Float32BufferAttribute(layer.rgb, 3),
    );
    geometry.setAttribute(
      "info",
      new THREE.Float32BufferAttribute(layer.props, 4),
    );
    const material = new THREE.ShaderMaterial({
      uniforms,
      defines,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite,
    });
    const cloud = new THREE.Points(geometry, material);
    cloud.frustumCulled = false;
    return cloud;
  }

  // Draw the star's glow separately so it doesn't write depth over its own glyphs.
  const group = new THREE.Group();
  group.add(points(tree));
  const halo = points(glow, {}, false);
  halo.renderOrder = 1;
  halo.material.depthTest = false;
  group.add(halo);
  const snowfall = points(snow, { SNOW: 1 }, false);
  snowfall.renderOrder = 2;
  const name = points(makeName(), { NAME: 1 });
  return { group, snowfall, name, uniforms };
}
