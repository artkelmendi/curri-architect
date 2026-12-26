import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { ARCHITECT_LETTERS, CURRI_LETTERS, LOGO_PIECE_BOTTOM, LOGO_PIECE_TOP } from "./logo-artwork";

/**
 * The studio front, modelled from the signage drawing (ZYRE_Curri-Architect_Reklama.pdf).
 * Every rectangle below is [left, top, right, bottom] in the drawing's own millimetres.
 * The room behind the glass follows a photo of the real studio, with sizes estimated from it.
 * The wall finish and the pavement are our own.
 */
type Rect = [number, number, number, number];
type Placement = { s: number; x: number; y: number };

const U = 0.01;
const X = (mm: number) => (mm - 206.8) * U;
const Y = (mm: number) => (297 - mm) * U;

const OPENING: Rect = [54.4, 59.2, 354.4, 297];
const FRAME: Rect[] = [
  [54.4, 59.2, 354.4, 64.4], [54.4, 64.4, 59.8, 297], [349.2, 64.4, 354.4, 297],
  [207.5, 64.4, 212.8, 297], [300.2, 64.4, 305.5, 297],
  [59.8, 108.1, 207.5, 113.3], [212.8, 108.1, 300.2, 113.3], [305.5, 108.1, 349.2, 113.3],
  [59.8, 291.7, 207.5, 297], [305.5, 291.7, 349.2, 297],
  [212.8, 113.3, 300.2, 117.3], [212.8, 117.3, 216.7, 297], [296.3, 117.3, 300.2, 297],
];
const DOOR: Rect[] = [[216.7, 117.3, 225, 294.4], [288, 117.3, 296.3, 294.4], [225, 117.3, 288, 125.6], [225, 283.9, 288, 294.4]];
const GLASS: Rect[] = [[59.8, 64.4, 207.5, 108.1], [212.8, 64.4, 300.2, 108.1], [305.5, 64.4, 349.2, 108.1], [59.8, 113.3, 207.5, 291.7], [305.5, 113.3, 349.2, 291.7]];
const FILM: Rect[] = [[59.8, 229.4, 207.5, 291.7], [305.5, 229.4, 349.2, 291.7]];
const DOOR_GLASS: Rect = [225, 125.6, 288, 283.9];
const DOOR_FILM: Rect = [225, 229.4, 288, 283.9];
const STRIPE = 1.8;

const SIGN_MARK: Placement = { s: 0.0324, x: 138.52, y: 15.92 };
const SIGN_WORD: Placement = { s: 0.1009, x: 170.48, y: 21.08 };
const DECAL_MARK: Placement = { s: 0.0272, x: 89.75, y: 153.75 };
const DECAL_WORD: Placement = { s: 0.0708, x: 112.4, y: 159 };
const DOOR_MARK: Placement = { s: 0.02827, x: 247.42, y: 154.62 };
const MARK = [LOGO_PIECE_TOP, LOGO_PIECE_BOTTOM];
const WORD = [...CURRI_LETTERS, ...ARCHITECT_LETTERS];
/** How far the sign letters stand off the wall, in scene units (1 = 100 drawing millimetres). */
const RAISED = 0.035;

/** Frosted film motif: [x, y, dx, dy] lines, repeated every 13.43 mm and staggered by half on each 11.7 mm row. */
const MOTIF = [
  [0, 8.22, 0.03, 3.52], [6.69, 3.55, 6.75, 3.9], [3.05, 2.17, 0.07, 7.78], [0, 3.91, 0.03, 3.57], [3.11, 9.96, 3.62, 2.09],
  [0, 0.37, 6.71, -3.85], [0, 7.51, 6.69, -3.96], [6.74, 0.08, 6.66, 3.85], [3.06, 2.14, 3.7, -2.12], [0, 3.93, 6.78, -3.89],
];
const TILE_W = 13.433;
const TILE_H = 23.4;

const ORANGE = 0xff6600;
const NIGHT = 0x0b0b0d;
const GLASS_Z = -0.2;
/** Scene units per real metre, taking the door leaf as 2.16 m. Furniture is written in metres. */
const M = 0.82;
const FOV = 30;
const REST_PITCH = 0.1;
const TARGET = new THREE.Vector3(0, 1.4, -0.1);

function svgPaths(ds: string[]) {
  const body = ds.map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join("");
  return new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`).paths;
}
const svgShapes = (ds: string[]) => svgPaths(ds).flatMap((path) => path.toShapes());

/** Moves artwork from its own SVG units to its place on the drawing (y flips, so these meshes render double-sided). */
function placed<T extends THREE.BufferGeometry>(geometry: T, at: Placement, z: number): T {
  geometry.scale(at.s * U, -at.s * U, 1);
  geometry.translate(X(at.x), Y(at.y), z);
  return geometry;
}

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function tiled(texture: THREE.Texture, perUnitX: number, perUnitY: number) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(perUnitX, perUnitY);
  return texture;
}

/** Repeatable noise, so the stone looks the same on every visit. */
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export type StudioFrontScene = {
  setActive: (active: boolean) => void;
  /** Walks through the door, or back out to the street. */
  setInside: (inside: boolean) => void;
  /** Journey only: how far the page is scrolled, from the street (0) to the armchair (1). */
  setProgress: (progress: number) => void;
  /** Journey only: the words on the walls, behind the furniture. */
  setWords: (desk: string[], wall: string[]) => void;
  dispose: () => void;
};
export type StudioFrontOptions = {
  /** The Contact page: a free-standing building on a clear background, with the camera following the scroll. */
  journey?: boolean;
  reducedMotion: boolean;
  /** How many pixels on the right are covered by the conversation, so the room stays centred beside it. */
  covered: () => number;
  onDoor?: () => void;
  /** The device took the graphics away, as phones do when switching apps. */
  onLost?: () => void;
};

/** Moves through keyframes without overshooting, so the camera never swings past a wall (monotone cubic). */
function glide(times: number[], values: number[]) {
  const slopes = times.slice(1).map((time, i) => (values[i + 1] - values[i]) / (time - times[i]));
  const tangents = times.map((_, i) => {
    const before = slopes[i - 1];
    const after = slopes[i];
    return before === undefined || after === undefined || before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return (time: number) => {
    let i = 0;
    while (i < times.length - 2 && time > times[i + 1]) i++;
    const width = times[i + 1] - times[i];
    const u = THREE.MathUtils.clamp((time - times[i]) / width, 0, 1);
    const v = 1 - u;
    return values[i] * v * v * (1 + 2 * u) + tangents[i] * width * u * v * v + values[i + 1] * u * u * (3 - 2 * u) - tangents[i + 1] * width * u * u * v;
  };
}

const smooth = (from: number, to: number, value: number) => THREE.MathUtils.smootherstep(value, from, to);

export function createStudioFront(host: HTMLElement, { journey = false, reducedMotion, covered, onDoor, onLost }: StudioFrontOptions): StudioFrontScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: journey, powerPreference: "low-power" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  /* Reading back compile reports makes the page wait for the graphics chip. */
  renderer.debug.checkShaderErrors = false;
  let ready = false;
  let disposed = false;

  const scene = new THREE.Scene();
  if (!journey) scene.background = new THREE.Color(NIGHT);
  const fog = new THREE.Fog(NIGHT, 8, 15);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.12;

  /* Everything that glows registers here, so the lights can come on together. */
  const glow: ((power: number) => void)[] = [];
  const glowingLight = <T extends THREE.Light>(light: T) => {
    const full = light.intensity;
    glow.push((power) => { light.intensity = full * power; });
    scene.add(light);
    return light;
  };
  const glowingMaterial = (color: number, off: number, options: THREE.MeshBasicMaterialParameters = {}) => {
    const material = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide, ...options });
    const full = material.color.clone();
    glow.push((power) => { material.color.copy(full).multiplyScalar(off + (1 - off) * power); });
    return material;
  };

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], shadow = false) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    scene.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const bar = ([l, t, r, b]: Rect, front: number, depth: number) => box((r - l) * U, (b - t) * U, depth, X((l + r) / 2), Y((t + b) / 2), front - depth / 2);
  const pane = ([l, t, r, b]: Rect, z: number) => new THREE.PlaneGeometry((r - l) * U, (b - t) * U).translate(X((l + r) / 2), Y((t + b) / 2), z);

  /* ── Dark stone wall with the shopfront opening ── */
  const [sideL, sideR, roof] = journey ? [X(32.3), X(381.3), Y(-8)] : [-8, 8, 6];
  const wall = new THREE.Shape([[sideL, 0], [sideR, 0], [sideR, roof], [sideL, roof]].map(([x, y]) => new THREE.Vector2(x, y)));
  const [ol, ot, or, ob] = OPENING;
  wall.holes.push(new THREE.Path([[ol, ob], [ol, ot], [or, ot], [or, ob]].map(([x, y]) => new THREE.Vector2(X(x), Y(y)))));
  const stone = tiled(canvasTexture(512, 288, (c) => {
    const rand = random(7);
    c.fillStyle = "#2c2c2f";
    c.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "0,0,0"},${rand() * 0.06})`;
      c.fillRect(rand() * 512, rand() * 288, 1 + rand() * 5, 1 + rand() * 2);
    }
    c.strokeStyle = "#141416";
    c.lineWidth = 3;
    c.strokeRect(0, 0, 512, 288);
  }), 1 / 1.05, 1 / 0.593);
  const cladding = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.62, metalness: 0.05 });
  add(new THREE.ExtrudeGeometry(wall, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.24), cladding, true);
  if (journey) add(mergeGeometries([
    box(0.02, roof, 5.6, sideL + 0.01, roof / 2, -3.04), box(0.02, roof, 5.6, sideR - 0.01, roof / 2, -3.04), box(sideR - sideL, 0.02, 5.6, 0, roof - 0.01, -3.04),
  ]), cladding);

  /* ── Frame, door and handle ── */
  const metal = new THREE.MeshStandardMaterial({ color: 0x34343a, roughness: 0.5, metalness: 0.35 });
  add(mergeGeometries(FRAME.map((r) => bar(r, GLASS_Z + 0.035, 0.07))), metal, true);
  /* The leaf carries its own glass, film, mark and handle, and swings inwards on its left edge. */
  const door = new THREE.Group();
  door.position.set(X(216.7), 0, GLASS_Z);
  scene.add(door);
  const hang = (mesh: THREE.Mesh, order = 0) => {
    mesh.renderOrder = order;
    door.attach(mesh);
  };
  hang(add(mergeGeometries(DOOR.map((r) => bar(r, GLASS_Z + 0.025, 0.05))), metal, true));
  const handleZ = GLASS_Z + 0.025;
  const disc = (x: number, y: number, r: number) => new THREE.CylinderGeometry(r * U, r * U, 0.012, 24).rotateX(Math.PI / 2).translate(X(x), Y(y), handleZ + 0.006);
  hang(add(mergeGeometries([
    disc(294.3, 206.9, 2.3),
    disc(294.1, 215.6, 2.3),
    new THREE.CylinderGeometry(0.0075, 0.0075, 0.045, 12).rotateX(Math.PI / 2).translate(X(293.6), Y(206.9), handleZ + 0.03),
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.085, 12).rotateZ(Math.PI / 2).translate(X(289.4), Y(206.9), handleZ + 0.05),
  ]), new THREE.MeshStandardMaterial({ color: 0xc9c9cc, roughness: 0.25, metalness: 0.9, envMapIntensity: 6 })));

  /* ── Glass, frosted film and the orange line ── */
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.04, envMapIntensity: 5, depthWrite: false });
  add(mergeGeometries(GLASS.map((r) => pane(r, GLASS_Z))), glass);
  hang(add(pane(DOOR_GLASS, GLASS_Z), glass));
  const film = tiled(canvasTexture(588, 1024, (c) => {
    c.fillStyle = "rgba(204,194,178,.6)";
    c.fillRect(0, 0, 588, 1024);
    c.scale(588 / TILE_W, 1024 / TILE_H);
    c.strokeStyle = "rgba(255,252,246,.96)";
    c.lineWidth = 0.34;
    c.lineCap = "round";
    for (let row = -1; row <= 2; row++) for (let col = -2; col <= 1; col++) for (const [x, y, dx, dy] of MOTIF) {
      const ox = (col + (row & 1) / 2) * TILE_W + x;
      const oy = (row * TILE_H) / 2 + y;
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(ox + dx, oy + dy);
      c.stroke();
    }
  }), 1, 1);
  const filmed = (rects: Rect[]) => mergeGeometries(rects.map((r) => {
    const geometry = pane(r, GLASS_Z + 0.004);
    const [l, t, right, b] = r;
    const u = (mm: number) => (mm - 59.8) / TILE_W;
    const v = (mm: number) => -(mm - 229.4) / TILE_H;
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([u(l), v(t), u(right), v(t), u(l), v(b), u(right), v(b)], 2));
    return geometry;
  }));
  const striped = (rects: Rect[]) => mergeGeometries(rects.map(([l, t, r]) => pane([l, t - STRIPE, r, t], GLASS_Z + 0.006)));
  const frosted = glowingMaterial(0xffffff, 0.12, { map: film, transparent: true, depthWrite: false });
  const orangeVinyl = glowingMaterial(ORANGE, 0.25);
  add(filmed(FILM), frosted).renderOrder = 1;
  add(striped(FILM), orangeVinyl).renderOrder = 2;
  hang(add(filmed([DOOR_FILM]), frosted), 1);
  hang(add(striped([DOOR_FILM]), orangeVinyl), 2);

  /* ── Vinyl logo on the window, outlined mark on the door ── */
  add(placed(new THREE.ShapeGeometry(svgShapes(MARK)), DECAL_MARK, GLASS_Z + 0.006), orangeVinyl).renderOrder = 2;
  add(placed(new THREE.ShapeGeometry(svgShapes(WORD), 6), DECAL_WORD, GLASS_Z + 0.006), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide })).renderOrder = 2;
  const outline = SVGLoader.getStrokeStyle(13, "#000", "miter", "butt", 4);
  const strokes = svgPaths(MARK).flatMap((path) => path.subPaths.map((sub) => SVGLoader.pointsToStroke(sub.getPoints(), outline)));
  hang(add(placed(mergeGeometries(strokes), DOOR_MARK, GLASS_Z + 0.006), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide })), 2);

  /* ── Illuminated sign: raised letters, lit faces, soft halo on the stone ── */
  const letters = (ds: string[], at: Placement, color: number, edge: number, depth: number) => add(
    placed(new THREE.ExtrudeGeometry(svgShapes(ds), { depth, bevelEnabled: false, curveSegments: 6 }), at, 0.012),
    [glowingMaterial(color, 0.16), glowingMaterial(edge, 0.12)],
  );
  letters(MARK, SIGN_MARK, ORANGE, 0x7a3000, RAISED);
  letters(CURRI_LETTERS, SIGN_WORD, 0xffffff, 0x55555a, RAISED);
  letters(ARCHITECT_LETTERS, SIGN_WORD, 0xffffff, 0x55555a, 0.01);
  const halo: Rect = [115, -4, 298, 64];
  const haloTexture = canvasTexture(1098, 408, (c) => {
    const paint = (ds: string[], at: Placement, color: string, blur: number) => {
      c.setTransform(6 * at.s, 0, 0, 6 * at.s, 6 * (at.x - halo[0]), 6 * (at.y - halo[1]));
      c.fillStyle = c.shadowColor = color;
      c.shadowBlur = blur;
      for (const d of ds) c.fill(new Path2D(d), "evenodd");
    };
    paint(MARK, SIGN_MARK, "#ff6600", 95);
    paint(MARK, SIGN_MARK, "#ff6600", 40);
    paint(WORD, SIGN_WORD, "#ffffff", 34);
  });
  add(pane(halo, 0.004), glowingMaterial(0x8c8c8c, 0, { map: haloTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const markWash = glowingLight(new THREE.PointLight(ORANGE, 0.55, 2.4));
  markWash.position.set(X(151.5), Y(31), 0.3);
  const wordWash = glowingLight(new THREE.PointLight(0xfff4e6, 0.5, 2.8));
  wordWash.position.set(X(223), Y(31), 0.38);

  /* ── The studio behind the glass, in metres: x from the middle of the front, z back from the wall face ── */
  type Part = THREE.BufferGeometry;
  const LEFT = -1.985;
  const RIGHT = 1.93;
  const BACK = -6.7;
  const CEILING = 2.95;
  const PANEL = 2.15;
  /** Textures are laid on by position, so grain, veins and terrazzo keep one scale on every piece. */
  const furnish = (parts: Part[], material: THREE.Material) => {
    const geometry = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
    const { position, normal, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      const fromSide = Math.abs(normal.getX(i)) > 0.6;
      const fromAbove = Math.abs(normal.getY(i)) > 0.6;
      uv.setXY(i, fromSide ? position.getZ(i) : position.getX(i), fromAbove ? position.getZ(i) : position.getY(i));
    }
    return add(geometry.scale(M, M, M), material, true);
  };
  /** A box given by its minimum and maximum corners. */
  const block = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, round = 0): Part => {
    const size = [x1 - x0, y1 - y0, z1 - z0] as const;
    const geometry = round ? new RoundedBoxGeometry(...size, 3, round) : new THREE.BoxGeometry(...size);
    return geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  const rod = (x: number, z: number, y0: number, y1: number, radius: number) => new THREE.CylinderGeometry(radius, radius, y1 - y0, 10).translate(x, (y0 + y1) / 2, z);
  /** Equal cabinet doors along z, with a fine shadow gap between them. */
  const doors = (x0: number, x1: number, y0: number, y1: number, from: number, to: number, count: number) =>
    Array.from({ length: count }, (_, i) => block(x0, y0, from + ((to - from) * i) / count + 0.004, x1, y1, from + ((to - from) * (i + 1)) / count - 0.004));

  /* The fog only hides where the street ends, so nothing indoors takes part in it. */
  const matte = (color: number) => new THREE.MeshLambertMaterial({ color, fog: false });
  const sheen = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, fog: false });
  const surface = (metres: number, size: number, paint: (c: CanvasRenderingContext2D, rand: () => number) => void) =>
    tiled(canvasTexture(size, size, (c) => paint(c, random(11))), 1 / metres, 1 / metres);
  const wood = new THREE.MeshLambertMaterial({ fog: false, map: surface(1.1, 512, (c, rand) => {
    c.fillStyle = "#6a5a52";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = rand() > 0.45 ? `rgba(40,31,27,${rand() * 0.09})` : `rgba(172,152,140,${rand() * 0.07})`;
      c.fillRect(rand() * 512, 0, 0.5 + rand() * 1.6, 512);
    }
  }) });
  const marble = new THREE.MeshStandardMaterial({ roughness: 0.38, fog: false, map: surface(1.5, 1024, (c, rand) => {
    c.fillStyle = "#524e4a";
    c.fillRect(0, 0, 1024, 1024);
    c.lineJoin = "round";
    for (let i = 0; i < 110; i++) {
      const path = new Path2D();
      let x = rand() * 1024;
      let y = rand() * 1024;
      let angle = rand() * Math.PI * 2;
      path.moveTo(x, y);
      for (let step = 3 + rand() * 13; step > 0; step--) {
        angle += (rand() - 0.5) * 0.55;
        x += Math.cos(angle) * 26;
        y += Math.sin(angle) * 26;
        path.lineTo(x, y);
      }
      c.strokeStyle = `rgba(232,232,236,${0.25 + rand() * 0.6})`;
      c.lineWidth = 0.7 + rand() * rand() * 3.4;
      /* drawn around the edges as well, so the stone tiles without a seam */
      for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
        c.setTransform(1, 0, 0, 1, ox, oy);
        c.stroke(path);
      }
    }
  }) });
  const terrazzo = new THREE.MeshLambertMaterial({ fog: false, map: surface(1.4, 1024, (c, rand) => {
    c.fillStyle = "#dedad1";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ["#3b3835", "#8c7a66", "#b5a794", "#6f6b66", "#f4f1ea"][Math.floor(rand() * 5)];
      c.beginPath();
      c.ellipse(rand() * 1024, rand() * 1024, 1 + rand() * 4, 1 + rand() * 2.6, rand() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }) });
  const black = sheen(0x17171a, 0.55);
  const white = matte(0xe9e6df);
  const paper = matte(0xd9d5cc);
  const card = matte(0xb79d7c);
  const chrome = sheen(0xb9bbc0, 0.3, 0.7);

  /* White shell, with the recess beside the panelled wall and the column at its right */
  furnish([
    block(LEFT - 0.02, -0.02, BACK, LEFT, CEILING, -0.293), block(RIGHT, -0.02, BACK, RIGHT + 0.02, CEILING, -0.293),
    block(LEFT, -0.02, BACK - 0.02, RIGHT, CEILING, BACK),
    block(LEFT, 0, BACK, -0.275, CEILING, -5.6), block(1.4, 0, BACK, RIGHT, CEILING, -6.2),
  ], white).castShadow = false;
  /* Lamps hang just below the ceiling and barely reach it, so it carries a little light of its own. */
  const plaster = matte(0xe9e6df);
  plaster.emissive.set(0xfff2e2);
  glow.push((power) => { plaster.emissiveIntensity = 0.3 * power; });
  furnish([block(LEFT, CEILING, BACK, RIGHT, CEILING + 0.02, -0.293)], plaster).castShadow = false;
  const [glassL, glassR, glassTop] = [X(ol) / M, X(or) / M, Y(ot) / M];
  furnish([
    block(LEFT, 0, -0.31, glassL, CEILING, -0.294), block(glassR, 0, -0.31, RIGHT, CEILING, -0.294), block(glassL, glassTop, -0.31, glassR, CEILING, -0.294),
  ], white).castShadow = false;
  furnish([block(LEFT, -0.02, BACK, RIGHT, 0, -0.293)], terrazzo).castShadow = false;

  /* Dark wood panelling: the cupboard wall on the left and the wall behind Curri */
  furnish([
    ...doors(LEFT, -1.93, 0, PANEL, -5.56, -0.3, 6),
    block(-1.93, 0, -5.6, -1.108, PANEL, -5.55), block(-1.1, 0, -5.6, -0.275, PANEL, -5.55),
  ], wood);
  furnish([
    block(LEFT, 0, -5.6, -1.94, PANEL - 0.004, -0.3), block(LEFT, 0, -5.6, -0.28, PANEL - 0.004, -5.56),
    block(LEFT, 2.38, -2.45, -1.975, 2.49, -2.05), block(LEFT, 2.38, -3.55, -1.975, 2.49, -3.15),
  ], black);

  /* Curri's desk across the back, joined by the long table that comes towards the street */
  furnish([
    block(-1.93, 0.71, -4.8, -0.065, 0.75, -4.05), block(-0.915, 0.71, -4.05, -0.065, 0.75, -1.55),
    block(-0.915, 0, -1.59, -0.065, 0.71, -1.55), block(-0.105, 0, -4.8, -0.065, 0.71, -4.05),
  ], marble);
  furnish([block(-1.93, 0.08, -4.12, -0.915, 0.64, -4.09), block(-0.85, 0.04, -3.0, -0.38, 0.66, -2.56)], wood);
  furnish([block(-1.93, 0, -4.7, -0.93, 0.71, -4.13)], black);

  /* Office chairs: tall black backs on chrome stars, written facing +z and then turned into place */
  const seats: [number, number, number][] = [[-1.02, -2.12, Math.PI / 2 - 0.2], [-1.02, -3.4, Math.PI / 2 + 0.12], [-1.05, -5.12, 0.1]];
  const seated = (build: () => Part[]) => seats.flatMap(([x, z, turn]) => build().map((part) => part.rotateY(turn).translate(x, 0, z)));
  furnish(seated(() => [
    block(-0.24, 0.45, -0.24, 0.24, 0.53, 0.25, 0.035),
    new RoundedBoxGeometry(0.44, 0.36, 0.05, 3, 0.022).rotateX(0.08).translate(0, 0.74, -0.27),
    new RoundedBoxGeometry(0.4, 0.4, 0.05, 3, 0.022).rotateX(-0.14).translate(0, 1.08, -0.29),
    block(-0.035, 0.46, -0.33, 0.035, 0.95, -0.29),
    ...Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.034, 10, 8).translate(0.29, 0.034, 0).rotateY((i / 5) * Math.PI * 2)),
  ]), black);
  furnish(seated(() => [
    rod(0, 0, 0.09, 0.46, 0.027),
    ...Array.from({ length: 5 }, (_, i) => new THREE.BoxGeometry(0.3, 0.028, 0.04).rotateZ(-0.1).translate(0.15, 0.095, 0).rotateY((i / 5) * Math.PI * 2)),
  ]), chrome);

  /* Curri's wide monitor, the monitor and laptop on the long table */
  const screen = (w: number, h: number): Part[] => [
    new RoundedBoxGeometry(w, h, 0.03, 2, 0.01).translate(0, 0.12 + h / 2, 0),
    block(-0.035, 0, -0.05, 0.035, 0.3, -0.025),
    block(-0.13, 0, -0.12, 0.13, 0.012, 0.08),
  ];
  furnish(screen(0.84, 0.38).map((part) => part.rotateY(Math.PI).translate(-1.1, 0.75, -4.36)), sheen(0x3a3a40, 0.45));
  furnish([
    ...screen(0.6, 0.36).map((part) => part.rotateY(-Math.PI / 2 + 0.3).translate(-0.3, 0.75, -2.15)),
    new THREE.BoxGeometry(0.15, 0.016, 0.44).rotateY(-0.12).translate(-0.62, 0.758, -2.2),
    block(-0.62, 0.75, -3.56, -0.36, 0.765, -3.2), new THREE.BoxGeometry(0.012, 0.24, 0.36).rotateZ(-0.3).translate(-0.325, 0.875, -3.38),
    block(-1.3, 0.75, -4.7, -0.86, 0.765, -4.56),
  ], black);
  furnish([block(-0.6, 0.75, -3.05, -0.38, 0.754, -2.75), rod(-1.72, -4.3, 0.75, 0.85, 0.04)], paper);

  /* The long low cupboard on the right: marble top and end, wooden doors */
  furnish([block(1.47, 0.9, -6.15, RIGHT, 0.94, -1.55), block(1.47, 0, -1.6, RIGHT, 0.9, -1.55)], marble);
  furnish(doors(1.49, 1.51, 0.07, 0.885, -6.15, -1.6, 7), wood);
  furnish([block(1.512, 0, -6.15, RIGHT, 0.9, -1.6)], black);

  /* Books, brochures, a sample box, the lantern and the coffee machine on it */
  const print = random(5);
  const shelfItems: Part[][] = [[], [], []];
  for (let z = -4.7; z < -2.3; z += 0.27) shelfItems[Math.floor(print() * 2.4)].push(new THREE.BoxGeometry(0.21, 0.012 + print() * 0.02, 0.2 + print() * 0.06).rotateY(print() * 0.3).translate(1.66 + print() * 0.06, 0.955, z));
  for (let i = 0; i < 4; i++) shelfItems[i % 3].push(block(1.58, 0.94 + i * 0.032, -5.25 + i * 0.01, 1.82, 0.97 + i * 0.032, -4.93));
  furnish(shelfItems[0], paper);
  furnish([...shelfItems[1], block(1.58, 0.94, -1.86, 1.84, 0.975, -1.66), new THREE.BoxGeometry(0.02, 0.24, 0.2).rotateZ(-0.35).translate(1.87, 1.06, -1.76)], card);
  furnish([
    ...shelfItems[2], block(1.58, 0.94, -5.85, 1.8, 1.2, -5.7, 0.02),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(1.7 + a * 0.07, -2.05 + b * 0.07, 0.94, 1.19, 0.006))),
    rod(1.7, -2.05, 1.1, 1.115, 0.1),
  ], black);
  add(rod(1.7, -2.05, 1.115, 1.33, 0.075).scale(M, M, M), glowingMaterial(0xffdfb4, 0.15, { transparent: true, opacity: 0.75, fog: false }));

  /* The wall-mounted TV, turned a little towards the street */
  const onWall = (part: Part) => part.rotateZ(0.05).rotateY(0.14).translate(1.76, 1.78, -3.35);
  furnish([onWall(new RoundedBoxGeometry(0.04, 0.84, 1.46, 2, 0.012)), block(1.78, 1.68, -3.45, RIGHT, 1.88, -3.25)], black);
  const television = canvasTexture(1024, 576, (c) => {
    c.fillStyle = "#101013";
    c.fillRect(0, 0, 1024, 576);
    const paint = (ds: string[], scale: number, x: number, y: number, color: string) => {
      c.setTransform(scale, 0, 0, scale, x, y);
      c.fillStyle = color;
      for (const d of ds) c.fill(new Path2D(d), "evenodd");
    };
    paint(MARK, 0.24, 170, 176, "#ff6600");
    paint(WORD, 0.46, 385, 228, "#ffffff");
  });
  add(onWall(new THREE.PlaneGeometry(1.42, 0.8).rotateY(-Math.PI / 2).translate(-0.022, 0, 0)).scale(M, M, M), glowingMaterial(0xd8d8d8, 0.05, { map: television, fog: false }));

  /* The ladder shelf by the window, floor to ceiling */
  const steps = Array.from({ length: 7 }, (_, i) => 0.33 + i * 0.37);
  furnish([1.61, 1.89].flatMap((x) => [-1.42, -0.72].map((z) => rod(x, z, 0, CEILING, 0.013))), black);
  furnish(steps.map((y) => block(1.6, y, -1.41, 1.9, y + 0.025, -0.73)), wood);
  furnish([rod(1.74, -1.2, steps[5] + 0.025, steps[5] + 0.23, 0.05), block(1.64, steps[2] + 0.025, -1.3, 1.85, steps[2] + 0.045, -0.95), block(1.64, steps[3] + 0.025, -1.2, 1.84, steps[3] + 0.037, -0.85)], paper);
  furnish([
    ...[0, 1, 2].map((i) => new THREE.BoxGeometry(0.22, 0.014, 0.5).rotateY(i * 0.06).translate(1.75, steps[0] + 0.034 + i * 0.016, -1.07)),
    ...[0, 1].map((i) => new THREE.BoxGeometry(0.2, 0.014, 0.26).rotateY(0.3 - i * 0.5).translate(1.75, steps[1] + 0.034 + i * 0.016, -1.05)),
  ], card);

  /* Dragon tree beside the panelled wall */
  const stems: [number, number, number][] = [[0.04, -5.12, 2.3], [0.16, -5.26, 1.9], [-0.06, -5.28, 1.55]];
  furnish(stems.map(([x, z, height]) => rod(x, z, 0.3, height, 0.016)), card);
  furnish([new THREE.CylinderGeometry(0.2, 0.16, 0.36, 24).translate(0.05, 0.18, -5.22)], black);
  furnish(stems.flatMap(([x, z, height]) => Array.from({ length: 30 }, (_, i) => {
    const lean = 0.2 + ((i * 7) % 15) * 0.13;
    return new THREE.ConeGeometry(0.02, 0.44, 4).translate(0, 0.22, 0).scale(1, 1, 0.3).rotateX(lean).rotateY(i * 2.4).translate(x, height, z);
  })), matte(0x4f6b3c));

  /* The wing armchair in the window corner, with its round table and floor lamp. Written facing +z. */
  const side = new THREE.Shape();
  side.moveTo(-0.34, 0.15);
  side.lineTo(0.3, 0.15);
  side.lineTo(0.33, 0.5);
  side.quadraticCurveTo(0.34, 0.6, 0.24, 0.6);
  side.quadraticCurveTo(0.02, 0.58, -0.02, 0.7);
  side.quadraticCurveTo(0.06, 0.84, 0.0, 0.97);
  side.quadraticCurveTo(-0.06, 1.05, -0.2, 1.03);
  side.lineTo(-0.4, 1.0);
  side.closePath();
  const wing = (x: number, splay: number) => toCreasedNormals(new THREE.ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 5, curveSegments: 12 }), 0.9)
    .translate(0, 0, -0.02).rotateY(-Math.PI / 2 + splay).translate(x, 0, 0);
  const armchair = (parts: Part[]) => parts.map((part) => part.rotateY(2.25).translate(-0.98, 0, -0.86));
  furnish(armchair([
    wing(-0.33, -0.1), wing(0.33, 0.1),
    new RoundedBoxGeometry(0.62, 0.8, 0.15, 5, 0.07).rotateX(-0.12).translate(0, 0.65, -0.29),
    new RoundedBoxGeometry(0.62, 0.2, 0.62, 3, 0.03).translate(0, 0.25, 0.0),
    new RoundedBoxGeometry(0.55, 0.17, 0.6, 5, 0.065).translate(0, 0.42, 0.05),
  ]), matte(0x978a82));
  furnish([
    ...armchair([-1, 1].flatMap((a) => [-0.26, 0.26].map((z) => rod(a * 0.27, z, 0, 0.15, 0.018)))),
    new THREE.CylinderGeometry(0.27, 0.27, 0.014, 40).translate(-1.56, 0.5, -1.42), new THREE.CylinderGeometry(0.27, 0.27, 0.045, 40, 1, true).translate(-1.56, 0.52, -1.42),
    ...[0, 1, 2].map((i) => rod(-1.56 + Math.cos(i * 2.1) * 0.2, -1.42 + Math.sin(i * 2.1) * 0.2, 0, 0.5, 0.009)),
    new THREE.CylinderGeometry(0.13, 0.13, 0.02, 28).translate(-1.76, 0.01, -0.42), rod(-1.76, -0.42, 0, 1.86, 0.011),
    new THREE.CylinderGeometry(0.045, 0.075, 0.18, 24).rotateZ(-0.5).translate(-1.68, 1.8, -0.46),
  ], black);
  furnish([block(-1.66, 0.51, -1.5, -1.48, 0.53, -1.36)], paper);
  add(new THREE.CircleGeometry(0.066, 24).rotateX(Math.PI / 2).rotateZ(-0.5).translate(-1.637, 1.722, -0.46).scale(M, M, M), glowingMaterial(0xffe2b8, 0.1, { fog: false }));

  /* Black light track along the ceiling, and a pendant on each of the two waiting cables */
  const spots = [-1.3, -2.7, -4.1, -5.5];
  const pendants = [-2.8, -4.4];
  furnish([
    block(0.605, 2.93, -6.3, 0.635, CEILING, -0.5), ...spots.map((z) => block(0.597, 2.895, z - 0.16, 0.643, 2.932, z + 0.16)),
    ...pendants.flatMap((z) => [rod(-0.5, z, 2.12, CEILING, 0.004), new THREE.CylinderGeometry(0.06, 0.06, 0.2, 24).translate(-0.5, 2.03, z)]),
  ], black).castShadow = false;
  add(mergeGeometries([
    ...spots.map((z) => new THREE.PlaneGeometry(0.036, 0.3).rotateX(Math.PI / 2).translate(0.62, 2.893, z)),
    ...pendants.map((z) => new THREE.CircleGeometry(0.052, 24).rotateX(Math.PI / 2).translate(-0.5, 1.928, z)),
  ].map((part) => part.toNonIndexed())).scale(M, M, M), glowingMaterial(0xfff0da, 0.1, { fog: false }));

  const ceilingLight = (x: number, z: number, intensity: number) => {
    const light = glowingLight(new THREE.PointLight(0xffe4c6, intensity, 0, 1.5));
    light.position.set(x, 2.4, z).multiplyScalar(M);
    return light;
  };
  ceilingLight(0.3, -1.2, 1.5);
  ceilingLight(0.3, -5.1, 1.9);
  /* The middle light grounds the furniture. Nothing in the room moves, so its shadow is drawn only once. */
  const main = ceilingLight(0.3, -3, 3);
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.bias = -0.003;
  main.shadow.normalBias = 0.02;
  main.shadow.radius = 5;
  main.shadow.autoUpdate = false;
  main.shadow.needsUpdate = true;

  /* Words standing behind the furniture. The page carries the same sentences as real text. */
  const fades: ((at: number) => void)[] = [];
  const words = (width: number, height: number, color: number, [from, to, leave, gone]: [number, number, number, number], place: (geometry: THREE.BufferGeometry) => THREE.BufferGeometry) => {
    const material = glowingMaterial(color, 0, { transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide });
    const mesh = add(place(new THREE.PlaneGeometry(width, height)).scale(M, M, M), material);
    mesh.visible = false;
    /* A blank picture until the words arrive, so the material is prepared together with all the others. */
    let written = false;
    material.map = canvasTexture(1, 1, () => {});
    fades.push((at) => {
      material.opacity = smooth(from, to, at) * (1 - smooth(leave, gone, at));
      mesh.visible = written && material.opacity > 0;
    });
    return (lines: string[]) => {
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif";
      const canvasHeight = Math.round((2048 * height) / width);
      const texture = canvasTexture(2048, canvasHeight, (c) => {
        const font = (size: number) => { c.font = `900 ${size}px ${family}`; };
        font(100);
        const widest = Math.max(...lines.map((line) => c.measureText(line).width));
        const size = Math.min((2020 / widest) * 100, canvasHeight / (lines.length * 0.98));
        font(size);
        c.fillStyle = "#fff";
        c.textBaseline = "alphabetic";
        lines.forEach((line, i) => c.fillText(line, 8, size * (0.84 + i * 0.96)));
      });
      renderer.initTexture(texture);
      material.map?.dispose();
      material.map = texture;
      written = true;
    };
  };
  const deskWords = journey ? words(3.2, 1.62, ORANGE, [0.26, 0.4, 0.58, 0.67], (plane) => plane.translate(-0.28, 1.86, -5.52)) : null;
  const wallWords = journey ? words(2.5, 0.72, 0xf2efe9, [0.48, 0.62, 0.84, 0.93], (plane) => plane.rotateY(Math.PI / 2).translate(-1.915, 1.62, -3.05)) : null;

  /* Light leaving through the glass: the frames throw their real shadows on the pavement. */
  const spill = glowingLight(new THREE.SpotLight(0xffd2a4, 24, 0, 1.15, 0.7, 1.7));
  spill.position.set(0.1, 2.2, -1.35);
  spill.target.position.set(0, -0.5, 1.7);
  spill.castShadow = true;
  spill.shadow.mapSize.set(1024, 1024);
  spill.shadow.camera.near = 0.3;
  spill.shadow.bias = -0.002;
  scene.add(spill.target);

  /* ── Pavement ── */
  const paving = tiled(canvasTexture(512, 512, (c) => {
    const rand = random(21);
    c.fillStyle = "#17161a";
    c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
      const tone = 74 + rand() * 26;
      c.fillStyle = `rgb(${tone},${tone * 0.96},${tone * 0.92})`;
      c.fillRect(col * 128 + (row % 2) * 64 + 2, row * 64 + 2, 124, 60);
    }
    /* repeat the wrapped stones so the texture tiles cleanly */
    c.drawImage(c.canvas, 0, 0, 64, 512, 512, 0, 64, 512);
  }), 16 / 1.3, 6 / 1.3);
  add(new THREE.PlaneGeometry(16, 6).rotateX(-Math.PI / 2).translate(0, -0.001, 3 - 0.24), new THREE.MeshStandardMaterial({ map: paving, roughness: 0.8 })).receiveShadow = true;

  scene.add(new THREE.HemisphereLight(0x8ea6d6, 0x2a2018, 0.7));
  const moon = new THREE.DirectionalLight(0xa9bfe8, 0.75);
  moon.position.set(-3, 5, 5);
  scene.add(moon);

  /* ── Camera: frames the shopfront at any shape, then orbits gently ── */
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  const { clamp } = THREE.MathUtils;
  let distance = 6;
  let yaw = reducedMotion ? -0.3 : -0.5;
  let pitch = REST_PITCH;
  let yawTarget = yaw;
  let pitchTarget = pitch;
  let power = reducedMotion ? 1 : 0;
  let idleAt = 0;
  let phase = -Math.PI / 2;
  /* Touch screens keep one sharpness: changing it in the middle of a swipe is visible. */
  const touch = window.matchMedia("(pointer: coarse)").matches;
  let sharpness = touch ? 1.5 : 2;
  let frameTime = 1 / 60;

  /* The walk: along the pavement, through the door, to a spot beside the long table. */
  const inRoom = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).multiplyScalar(M);
  const street = new THREE.Vector3();
  const standing = inRoom(0.78, 1.5, -0.95);
  const route = new THREE.CatmullRomCurve3([street, inRoom(0.62, 1.55, 1.9), inRoom(0.62, 1.52, -0.25), standing]);
  const through = inRoom(0.35, 1.3, -3.6);
  const aim = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let inside = false;
  let walk = 0;
  let turn = 0;
  let tilt = 0;
  let turnTarget = 0;
  let tiltTarget = 0;
  let shift = 0;

  /* The journey: [scroll, x, y, z, heading, slope, half the lens height], rebuilt whenever the shape of the page changes. */
  let progress = -1;
  let eased = 0;
  let led = 0;
  let nudge = 0;
  let nudgeTarget = 0;
  let channels: ((time: number) => number)[] = [];
  const plan = (w: number, h: number) => {
    const tall = w < h * 0.9;
    const lens = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    /* On the street the building stands in front of the page title, its roof crossing the lower part of the letters. */
    const perUnit = tall ? (w * 0.86) / 3.5 : Math.min((w * 0.5) / 3.5, (h * 0.68) / 3.05);
    const eye = roof - (tall ? 0.275 : 0.31) * (h / perUnit);
    const away = h / perUnit / 2 / lens;
    const roomLens = clamp(0.85 / camera.aspect, 0.47, 0.95);
    const orbit = (yaw: number, d: number, y: number) => [Math.sin(yaw) * d, y, Math.cos(yaw) * d, -yaw];
    const keys = [
      [0, ...orbit(-0.36, away, eye), 0, lens],
      [0.13, ...orbit(-0.16, away * 0.72, Math.max(eye, 1.4)), -0.01, lens],
      [0.27, 0.5, 1.28, 1.7, -0.06, -0.03, (lens + roomLens) / 2],
      [0.36, 0.5, 1.25, -0.4, -0.1, 0, roomLens],
      [0.46, 0.58, 1.24, -0.95, -0.24, 0.02, roomLens],
      [0.55, 0.62, 1.23, -1.35, -0.28, 0.02, roomLens],
      [0.68, 0.7, 1.2, -2.2, -1.4, 0.01, roomLens],
      [0.72, 0.7, 1.2, -2.2, -1.46, 0.01, roomLens],
      [0.86, 0.76, 1.17, -1.24, -1.88, -0.24, roomLens],
      [1, 0.68, 1.14, -1.16, -1.9, -0.26, roomLens],
    ];
    channels = [1, 2, 3, 4, 5, 6].map((column) => glide(keys.map((key) => key[0]), keys.map((key) => key[column])));
  };
  const fly = () => {
    for (const fade of fades) fade(eased);
    const [x, y, z, heading, slope, lens] = channels.map((channel) => channel(eased));
    const turned = heading + nudge * (eased < 0.2 ? 0.03 : 0.07);
    camera.position.set(x, y, z);
    ahead.set(Math.sin(turned) * Math.cos(slope), Math.sin(slope), -Math.cos(turned) * Math.cos(slope)).add(camera.position);
    camera.lookAt(ahead);
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(lens));
    camera.setViewOffset(host.clientWidth, host.clientHeight, shift * smooth(0.78, 0.97, eased), host.clientWidth < host.clientHeight * 0.9 ? host.clientHeight * 0.2 * smooth(0.8, 1, eased) : 0, host.clientWidth, host.clientHeight);
    /* The street always fades out at the same distance from the visitor. */
    fog.near = camera.position.length() + 1.6;
    fog.far = fog.near + 5.4;
    return 1.62 * (smooth(0.17, 0.27, eased) - smooth(0.42, 0.54, eased));
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, sharpness));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    shift = covered() / 2;
    distance = Math.max(1.68 / tan, 1.78 / (tan * camera.aspect));
    fog.near = distance + 1.6;
    fog.far = distance + 7;
    if (journey) plan(w, h);
    draw();
  };
  /* Both camera moves place the camera and answer how far the door stands open. */
  const visit = () => {
    street.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(TARGET);
    const step = smooth(0, 1, walk);
    route.getPoint(step, camera.position);
    const heading = -0.4 + turn;
    const slope = -0.13 + tilt;
    ahead.set(Math.sin(heading) * Math.cos(slope), Math.sin(slope), -Math.cos(heading) * Math.cos(slope)).multiplyScalar(3).add(standing);
    camera.lookAt(aim.copy(TARGET).lerp(through, smooth(0, 0.5, step)).lerp(ahead, smooth(0.5, 1, step)));
    /* Indoors the lens is wider, a little less so on wide screens. */
    const roomFov = 2 * THREE.MathUtils.radToDeg(Math.atan(THREE.MathUtils.clamp(0.85 / camera.aspect, 0.47, 0.72)));
    camera.fov = THREE.MathUtils.lerp(FOV, roomFov, smooth(0.25, 0.95, step));
    camera.setViewOffset(host.clientWidth, host.clientHeight, shift * smooth(0.55, 1, step), 0, host.clientWidth, host.clientHeight);
    return 1.62 * smooth(0.06, 0.36, step);
  };
  const draw = () => {
    if (!ready || (journey && !channels.length)) return;
    for (const set of glow) set(power);
    const swing = journey ? fly() : visit();
    if (Math.abs(swing - door.rotation.y) > 1e-4) {
      door.rotation.y = swing;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };

  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    if (!ready) {
      last = now;
      frame = requestAnimationFrame(tick);
      return;
    }
    /* A frame can be stamped earlier than the moment the scene started. Going back in time would turn the lights negative. */
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    if (!reducedMotion) {
      power = Math.min(1, power + dt / 1.6);
      walk = clamp(walk + (inside ? dt : -dt) / 3.6, 0, 1);
      /* Two steps of easing, so uneven scroll events from a phone never reach the camera as a jolt. */
      led += (Math.max(progress, 0) - led) * (1 - Math.exp(-dt * (touch ? 12 : 18)));
      eased += (led - eased) * (1 - Math.exp(-dt * (touch ? 12 : 18)));
      nudge += (nudgeTarget - nudge) * (1 - Math.exp(-dt * 3));
      if (!journey && !dragging && now > idleAt) {
        phase += dt * 0.32;
        if (inside) {
          turnTarget = Math.sin(phase) * 0.07;
          tiltTarget = 0;
        } else if (walk === 0) {
          yawTarget = Math.sin(phase) * 0.3;
          pitchTarget = REST_PITCH;
        }
      }
    }
    const ease = 1 - Math.exp(-dt * (dragging ? 12 : 2.2));
    yaw += (yawTarget - yaw) * ease;
    pitch += (pitchTarget - pitch) * ease;
    turn += (turnTarget - turn) * ease;
    tilt += (tiltTarget - tilt) * ease;
    /* A device that cannot keep up gets a slightly softer picture instead of a jerky one. Only lasting slowness counts, not a short hiccup. */
    frameTime += (Math.min(dt, 1 / 30) - frameTime) * 0.01;
    const softest = Math.max(0.8, window.devicePixelRatio / 2);
    const current = Math.min(sharpness, window.devicePixelRatio);
    if (!touch && frameTime > 1 / 52 && current > softest) {
      sharpness = Math.max(softest, current - 0.2);
      frameTime = 1 / 60;
      resize();
    } else draw();
    frame = requestAnimationFrame(tick);
  };

  /* Drag sideways to look around. Vertical swipes keep scrolling the page (touch-action: pan-y). */
  let dragging = false;
  let travelled = 0;
  let px = 0;
  let py = 0;
  const raycaster = new THREE.Raycaster();
  const doorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -GLASS_Z);
  const overDoor = (e: PointerEvent) => {
    if (inside || walk > 0) return false;
    const box = host.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const hit = raycaster.ray.intersectPlane(doorPlane, new THREE.Vector3());
    return !!hit && hit.x > X(212.8) && hit.x < X(300.2) && hit.y > 0 && hit.y < Y(113.3);
  };
  const down = (e: PointerEvent) => {
    dragging = true;
    travelled = 0;
    px = e.clientX;
    py = e.clientY;
    host.style.cursor = "";
    host.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!dragging) {
      host.style.cursor = overDoor(e) ? "pointer" : "";
      return;
    }
    const dx = e.clientX - px;
    const dy = e.pointerType === "mouse" ? e.clientY - py : 0;
    travelled += Math.abs(dx) + Math.abs(e.clientY - py);
    if (inside) {
      turnTarget = clamp(turnTarget - dx * 0.004, -0.8, 0.95);
      tiltTarget = clamp(tiltTarget + dy * 0.003, -0.25, 0.3);
    } else {
      yawTarget = clamp(yawTarget - dx * 0.005, -0.7, 0.7);
      pitchTarget = clamp(pitchTarget + dy * 0.003, -0.1, 0.42);
    }
    px = e.clientX;
    py = e.clientY;
  };
  const release = () => {
    if (!dragging) return;
    dragging = false;
    idleAt = performance.now() + 5000;
    phase = inside ? 0 : Math.asin(clamp(yawTarget / 0.3, -1, 1));
  };
  const up = (e: PointerEvent) => {
    const pressed = dragging && travelled < 8;
    release();
    if (pressed && overDoor(e)) onDoor?.();
  };
  /* On the journey the page scroll leads, and the mouse only turns the head a little. */
  const glance = (e: PointerEvent) => {
    if (e.pointerType === "mouse") nudgeTarget = (e.clientX / window.innerWidth) * 2 - 1;
  };
  if (journey) window.addEventListener("pointermove", glance, { passive: true });
  else {
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", release);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  /* The graphics chip prepares the materials in the background; the picture appears once they are done. */
  renderer.compileAsync(scene, camera).then(() => {
    if (disposed) return;
    ready = true;
    draw();
    host.appendChild(renderer.domElement);
  });

  const lost = () => onLost?.();
  renderer.domElement.addEventListener("webglcontextlost", lost);

  const setActive = (active: boolean) => {
    cancelAnimationFrame(frame);
    if (!active) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  return {
    setActive,
    setProgress(next) {
      /* Without motion the camera cuts between four still views instead of flying. */
      const target = reducedMotion ? (next < 0.2 ? 0 : next < 0.6 ? 0.55 : next < 0.78 ? 0.7 : 1) : clamp(next, 0, 1);
      if (target === progress) return;
      /* On arrival, and after a jump straight to the form, the camera is simply there. */
      const jump = progress < 0 || Math.abs(target - progress) > 0.3;
      progress = target;
      if (reducedMotion || jump) {
        eased = target;
        led = target;
        draw();
      }
    },
    setWords(desk, wall) {
      deskWords?.(desk);
      wallWords?.(wall);
      draw();
    },
    setInside(next) {
      inside = next;
      if (next) shift = covered() / 2;
      host.style.cursor = "";
      turnTarget = tiltTarget = 0;
      idleAt = performance.now() + 5000;
      phase = next ? 0 : Math.asin(clamp(yawTarget / 0.3, -1, 1));
      if (reducedMotion) {
        walk = next ? 1 : 0;
        draw();
      }
    },
    dispose() {
      disposed = true;
      setActive(false);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      observer.disconnect();
      window.removeEventListener("pointermove", glance);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", release);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat() as THREE.MeshBasicMaterial[]) {
          material.map?.dispose();
          material.dispose();
        }
      });
      spill.shadow.dispose();
      main.shadow.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
