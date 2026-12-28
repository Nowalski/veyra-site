// Run with node sky/smoke.mjs after rebuilding assets/sky.wasm.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const wasm = await WebAssembly.compile(await readFile(new URL('../assets/sky.wasm', import.meta.url)));
const primitives = ['v_fold', 'v_light', 'v_stroke'];
assert.deepEqual(WebAssembly.Module.imports(wasm).map(i => i.module + '.' + i.name).sort(),
  primitives.map(name => 'env.' + name));

// Record the same calls twilight.js would paint.
let calls;
const env = Object.fromEntries(primitives.map(name => [name, (...args) => {
  assert.equal(args.length, name === 'v_stroke' ? 6 : 5, name);
  assert(args.every(Number.isFinite), name + ' received a non-finite value');
  const alpha = args.at(-1);
  assert(alpha >= 0 && alpha <= 1, name + ' alpha out of range');
  if (name === 'v_light') assert(args[3] > 0, 'light radius must be positive');
  calls[name].push(args);
}]));
const { exports: sky } = await WebAssembly.instantiate(wasm, { env });
sky.__wasm_call_ctors?.();
assert.equal(sky.v_frame.length, 11, 'unexpected frame signature');

function frame([width, height, left, size, top], { time = 0, pointer = [-1000, -1000], age = -1 } = {}) {
  calls = Object.fromEntries(primitives.map(name => [name, []]));
  sky.v_frame(time, width, height, left, size, ...pointer, 120, 230, age, top);
  return calls;
}

// Check the illustration's orbit independently by undoing the SVG rotation.
const tilt = 14 * Math.PI / 180;
for (const layout of [[1440, 900, 682, 720, 75], [390, 844, 20, 350, 404]]) {
  const [, , left, size, top] = layout;
  function onOrbit(x, y) {
    const dx = (x - left) / size - 0.5, dy = (y - top) / size - 0.505;
    const u = dx * Math.cos(tilt) - dy * Math.sin(tilt);
    const v = dx * Math.sin(tilt) + dy * Math.cos(tilt);
    assert(Math.abs(Math.hypot(u / 0.535, v / 0.240) - 1) < 1e-6, 'missed the orbit');
  }
  const first = frame(layout);
  for (const name of primitives) assert(first[name].length, 'missing ' + name);
  assert(first.v_light.some(([kind]) => kind === 2), 'missing golden lights');
  assert(first.v_stroke.some(([kind]) => kind === 1), 'missing meteor');
  const front = frame(layout, { time: 1.4 });
  const [x, y, , heading, opacity] = front.v_fold[0];
  onOrbit(x, y);
  assert(x > first.v_fold[0][0] && y > top + size / 2, 'plane missed the front arc');
  assert(Math.abs(heading + tilt) < 0.01, 'plane did not follow tangent');
  assert.equal(opacity, 1);
  const wake = front.v_stroke.filter(([kind]) => kind === 2);
  assert(wake.length > 1, 'missing dashed wake');
  for (const [, ax, ay, bx, by] of wake) {
    onOrbit(ax, ay);
    onOrbit(bx, by);
  }
  const behind = frame(layout, { time: 9 });
  assert.equal(behind.v_fold.length, 0, 'plane visible behind island');
  assert(!behind.v_stroke.some(([kind]) => kind === 2), 'wake visible behind island');

  const [, px, py] = first.v_light[0];
  const pointed = frame(layout, { pointer: [px, py] });
  assert(pointed.v_stroke.some(([kind, , , tx, ty]) => kind === 0 && tx === px && ty === py),
    'no connection to the pointer');
  const sparks = frame(layout, { age: 0 }).v_light.slice(first.v_light.length);
  assert(sparks.length > 0 && sparks.every(([, sx, sy]) => sx === 120 && sy === 230),
    'burst missed the click');
  const expanding = frame(layout, { age: 0.4 }).v_light.slice(first.v_light.length);
  assert(expanding.some(([, sx, sy]) => Math.hypot(sx - 120, sy - 230) > 10), 'burst did not spread');
  assert.deepEqual(frame(layout, { age: 1.6 }), first, 'expired burst changed the scene');
}

assert(Object.values(frame([0, 0, 0, 0, 0])).every(list => list.length === 0));
console.log('Blood sky passed desktop, portrait, orbit, pointer and burst checks.');
