// Each scene is a list of boxes: centre, half size, rotation (degrees, applied Y then X then Z), in metres.
const box = (c, h, r = [0, 0, 0]) => ({ c, h, r });
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** The stack at a moment of its twist: 0 is how it stands, 1 is wound as far as it goes. */
const stackAt = (t) =>
  range(15).map((i) =>
    box(
      [0, 0.13 + i * 0.262, 0],
      [1.02 - i * 0.012, 0.115, 1.02 - i * 0.012],
      [i * (5.2 + 4.6 * t) - 24 + 14 * t, 0, 0],
    ),
  );
const stack = stackAt(0);

const fins = range(23).map((i) => {
  const t = i / 22;
  const h = 1.45 + 0.62 * Math.sin(t * Math.PI * 1.05 + 0.25);
  return box([(t - 0.5) * 4.5, h, 0.5 * Math.sin(t * Math.PI)], [0.032, h, 0.62], [-62 + t * 128, 0, 0]);
});

const gates = range(11).flatMap((i) => {
  const s = 2.05 - i * 0.15; // half size of the opening's outside
  const w = 0.062,
    d = 0.085;
  const a = i * 7.5;
  const z = -i * 0.3 + 1.0;
  const rad = (a * Math.PI) / 180;
  const at = (x, y) => [x * Math.cos(rad) - y * Math.sin(rad), 2.2 + x * Math.sin(rad) + y * Math.cos(rad), z];
  return [
    box(at(0, s - w), [s, w, d], [0, 0, a]),
    box(at(0, -s + w), [s, w, d], [0, 0, a]),
    box(at(s - w, 0), [w, s - 2 * w, d], [0, 0, a]),
    box(at(-s + w, 0), [w, s - 2 * w, d], [0, 0, a]),
  ];
});

const field = range(13).flatMap((i) =>
  range(13).map((j) => {
    const x = (i - 6) * 0.36,
      z = (j - 6) * 0.36;
    const r = Math.hypot(x + 0.5, z + 0.3);
    const h =
      0.14 +
      1.05 * Math.exp(-r * r * 0.34) +
      0.17 * (1 + Math.sin(x * 2.1 + z * 1.3)) +
      0.1 * (1 + Math.cos(z * 2.9 - x));
    return box([x, h, z], [0.163, h, 0.163]);
  }),
);

const steps = range(9).flatMap((i) => {
  const h = 0.21 * (i + 1);
  const out = [box([-1.75 + i * 0.42, h, -0.55], [0.21, h, 1.15])];
  if (i > 1) out.push(box([-1.75 + i * 0.42, 0.21 * (9 - i) * 0.5, 1.02], [0.21, 0.21 * (9 - i) * 0.5, 0.36]));
  return out;
});

const slabs = [
  [-1.62, 1.18, 0.35, 0.2, 0.62, 16],
  [-0.98, 1.72, -0.12, 0.21, 0.7, 10],
  [-0.3, 2.22, -0.3, 0.22, 0.78, 3],
  [0.42, 1.92, -0.08, 0.21, 0.74, -5],
  [1.08, 1.46, 0.28, 0.2, 0.66, -13],
  [1.66, 0.98, 0.72, 0.18, 0.56, -22],
].map(([x, h, z, w, d, a]) => box([x, h, z], [w, h, d], [a, 0, 0]));

const cut = (() => {
  // A cube opened at one corner, smaller cubes set back inside the opening.
  const out = [];
  const n = 5,
    u = 0.62;
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++)
      for (let z = 0; z < n; z++) {
        const open = x + y + z >= 7 + ((x * 7 + y * 3 + z * 5) % 3 === 0 ? 1 : 0);
        const shell = x === 0 || y === 0 || z === 0 || x + y + z >= 5;
        if (open || !shell) continue;
        out.push(box([(x - 2) * u, y * u + u / 2, (z - 2) * u], [u * 0.482, u * 0.482, u * 0.482]));
      }
  return out;
})();

const fold = range(9).map((i) => {
  const s = i % 2 ? 1 : -1;
  return box(
    [(i - 4) * 0.5, 1.75 - Math.abs(i - 4) * 0.09, 0],
    [0.37, 1.75 - Math.abs(i - 4) * 0.09, 0.028],
    [s * 47, 0, 0],
  );
});

const arcade = range(6).flatMap((k) => {
  const z = 1.6 - k * 0.95;
  return [
    box([-1.25, 1.55, z], [0.24, 1.55, 0.2]),
    box([1.25, 1.55, z], [0.24, 1.55, 0.2]),
    box([0, 3.34, z], [1.49, 0.24, 0.2]),
  ];
});

const V = (eye, at, fov) => ({ eye, at, fov });
const L = (at, more = {}) => ({ at, ...more });
/** Sculptures that move as the page is scrolled: their boxes at each moment from 0 to 1. */
export const MOVES = { stack: stackAt };
export const SCENES = {
  stack: {
    boxes: stack,
    cam: V([4.6, 3.1, 8.6], [0, 1.98, 0], 28),
    rough: 0.42,
    lamps: [L([-4.6, 5.4, 2.4]), L([5.2, 3.6, -0.6], { power: 34 })],
  },
  fins: {
    boxes: fins,
    cam: V([-2.6, 2.1, 9.6], [0, 1.95, 0], 30.5),
    rough: 0.34,
    lamps: [L([-4.4, 3.6, 4.6], { power: 26 }), L([5.4, 2.6, 3.0], { power: 42, half: [0.5, 1.6] })],
  },
  gates: {
    boxes: gates,
    cam: V([-3.4, 2.7, 8.8], [0.1, 2.1, 0], 31),
    rough: 0.34,
    lamps: [
      L([-4.6, 5.0, 2.2], { power: 26 }),
      L([2.6, 1.6, -4.6], { aim: [0, 2.1, 0], power: 60, half: [0.8, 0.8], sun: [2.6, 2.2, 2.0] }),
    ],
  },
  field: {
    boxes: field,
    cam: V([6.2, 5.2, 7.6], [0, 0.78, 0], 32),
    rough: 0.4,
    lamps: [L([-4.8, 4.4, 2.0], { aim: [0, 0.8, 0] }), L([5.0, 3.0, -1.4], { aim: [0, 0.8, 0], power: 34 })],
  },
  steps: {
    boxes: steps,
    cam: V([-5.2, 3.7, 7.6], [0, 1.6, 0.1], 31),
    rough: 0.5,
    lamps: [L([-5.0, 5.6, -0.6], { power: 32 }), L([4.0, 2.8, 5.0], { power: 24, half: [0.4, 1.2] })],
  },
  slabs: {
    boxes: slabs,
    cam: V([-2.2, 1.7, 9.8], [0.05, 2.05, 0], 30.5),
    rough: 0.5,
    lamps: [L([-6.0, 4.2, -0.4], { power: 40 }), L([4.6, 2.2, 4.4], { power: 26, half: [0.35, 1.4] })],
  },
  cut: {
    boxes: cut,
    cam: V([5.6, 4.6, 7.4], [0.05, 1.5, 0.05], 29),
    rough: 0.5,
    lamps: [L([-3.4, 5.4, 4.4]), L([5.4, 3.4, -0.8], { power: 34 })],
  },
  fold: {
    boxes: fold,
    cam: V([-3.0, 2.0, 9.0], [0, 1.75, 0], 30),
    rough: 0.3,
    lamps: [L([-6.0, 3.6, 0.6], { power: 36 }), L([5.6, 2.6, 2.0], { power: 36, half: [0.4, 1.5] })],
  },
  arcade: {
    boxes: arcade,
    cam: V([-4.0, 1.7, 8.6], [0.1, 1.85, -0.6], 31),
    rough: 0.5,
    lamps: [
      L([-5.4, 4.6, 1.0], { power: 32 }),
      L([0.6, 1.5, -6.6], { aim: [0, 1.6, 2], power: 90, half: [1.0, 1.2], sun: [3.0, 2.6, 2.4] }),
    ],
  },
};
