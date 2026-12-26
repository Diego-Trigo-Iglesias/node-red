// Valida nodered.json y ejecuta sus nodos function sin necesidad de Node-RED: node --test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const flow = JSON.parse(readFileSync(new URL('./nodered.json', import.meta.url), 'utf8'));
const byId = new Map(flow.map((node) => [node.id, node]));
const SENSORS = ['oxygen', 'temperature', 'ph', 'conductivity', 'turbidity', 'salinity'];

/** Contexto global como el que queda tras arrancar: se ejecutan los inject con "once". */
function start() {
  const store = new Map([['secreto', 'no debe salir']]);
  const global = { get: (key) => store.get(key), set: (key, value) => store.set(key, value) };
  const run = (id, msg) => new Function('msg', 'global', byId.get(id).func)(msg, global);

  for (const node of flow.filter((n) => n.type === 'inject' && n.once)) {
    for (const target of node.wires.flat()) run(target, {});
  }
  return (url, query = {}) => {
    const [target] = flow.find((n) => n.type === 'http in' && n.url === url).wires.flat();
    const { payload, statusCode = 200 } = run(target, { req: { query } });
    return { payload, statusCode };
  };
}

test('los id son únicos y los cables apuntan a nodos que existen', () => {
  assert.equal(byId.size, flow.length);
  for (const node of flow) for (const target of (node.wires ?? []).flat()) assert.ok(byId.has(target), target);
});

test('/available-devices devuelve los seis sensores', () => {
  const get = start();
  assert.deepEqual(get('/available-devices').payload.map((d) => d.name), SENSORS);
});

test('/device-detail solo da acceso a los sensores', () => {
  const get = start();
  assert.equal(get('/device-detail', { name: 'Oxygen' }).payload.name, 'oxygen');
  assert.equal(get('/device-detail').statusCode, 400);
  for (const name of ['pools', 'secreto', ['oxygen', 'ph']]) {
    assert.equal(get('/device-detail', { name }).statusCode, 404, String(name));
  }
});

test('/pool-detail funciona sin llamar antes a /available-pools', () => {
  const get = start();
  const { statusCode, payload } = get('/pool-detail', { poolId: 'pool-uuid-1' });
  assert.equal(statusCode, 200);
  assert.deepEqual(payload.devices.map((d) => d.name), ['oxygen', 'temperature']);
  assert.deepEqual(get('/available-pools').payload.map((p) => p.id), ['pool-uuid-1', 'pool-uuid-2']);
});

test('/pool-devices devuelve solo los sensores de la piscina', () => {
  const get = start();
  assert.deepEqual(get('/pool-devices', { poolId: 'pool-uuid-2' }).payload.map((d) => d.name), ['ph']);
  assert.equal(get('/pool-devices').statusCode, 400);
  assert.equal(get('/pool-devices', { poolId: 'otra' }).statusCode, 404);
});
