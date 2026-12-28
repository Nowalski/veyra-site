// Run with node sky/smoke.mjs after rebuilding assets/sky.wasm.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const wasm = await WebAssembly.compile(await readFile(new URL('../assets/sky.wasm', import.meta.url)));
const primitives = ['v_beacon', 'v_flight', 'v_fold', 'v_light', 'v_stroke'];
assert.deepEqual(WebAssembly.Module.imports(wasm).map(i => i.module + '.' + i.name).sort(),
  primitives.map(name => 'env.' + name));

// Record the same calls twilight.js would paint. Only the bird has no alpha argument.
let calls;
const env = Object.fromEntries(primitives.map(name => [name, (...args) => {
  assert.equal(args.length, name === 'v_stroke' ? 6 : 5, name);
  assert(args.every(Number.isFinite), name + ' received a non-finite value');
  const alpha = args.at(-1);
  if (name !== 'v_flight') assert(alpha >= 0 && alpha <= 1, name + ' alpha out of range');
  if (name === 'v_light') assert(args[3] > 0, 'light radius must be positive');
  calls[name].push(args);
}]));
const { exports: sky } = await WebAssembly.instantiate(wasm, { env });
sky.__wasm_call_ctors?.();
assert.equal(sky.v_frame.length, 10, 'unexpected frame signature');

function frame(layout, { time = 0, pointer = [-1000, -1000], age = -1 } = {}) {
  calls = Object.fromEntries(primitives.map(name => [name, []]));
  sky.v_frame(time, ...layout, ...pointer, 120, 230, age);
  return calls;
}

// A cropped desktop panorama and the portrait illustration rendered at half size.
for (const [layout, x, y] of [
  [[1672, 850, -91, 941], 1480, 263],
  [[512, 844, 76, 768], 435, 557.5],
]) {
  const first = frame(layout);
  for (const name of primitives) assert(first[name].length, 'missing ' + name);
  const [bx, by] = first.v_beacon[0];
  assert(Math.hypot(bx - x, by - y) < 1, 'beam missed the lighthouse');
  assert(frame(layout, { time: 2 }).v_fold[0][0] > first.v_fold[0][0], 'paper plane did not move');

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

assert(Object.values(frame([0, 0, 0, 0])).every(list => list.length === 0));
console.log('Blood sky passed desktop, portrait, pointer and burst checks.');
