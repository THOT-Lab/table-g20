import test from 'node:test';
import assert from 'node:assert/strict';
import { attribuer, lire } from '../src/attribution.js';
import { SIEGES, JOUABLES } from '../src/data/sieges.js';
import { PAYS } from '../src/data/pays.js';
import { SOURCES } from '../src/data/sources.js';

test('37 places, 20 profils jouables, identifiants uniques', () => {
  assert.equal(SIEGES.length, 37); assert.equal(JOUABLES.length, 20);
  assert.equal(new Set(SIEGES.map((s) => s.id)).size, 37);
  assert.deepEqual([...JOUABLES].sort(), Object.keys(PAYS).sort());
});
test('chaque affirmation factuelle renvoie à une source connue', () => {
  for (const [id, p] of Object.entries(PAYS)) {
    for (const k of ['presentation', 'fondements', 'situation', 'dit', 'faits', 'analyse', 'aDire', 'attaque']) assert.ok(p[k]?.length, `${id}.${k}`);
    for (const [t, s] of [...p.situation, ...p.faits]) assert.ok(t && SOURCES[s], `${id} : ${s}`);
    for (const d of p.dit) assert.ok(d.vf && d.sujet && SOURCES[d.src], `${id} : ${d.src}`);
  }
  for (const [n, u] of Object.values(SOURCES)) assert.ok(n && u.startsWith('https://'));
});
test('un siège confirmé l’emporte, sinon le plus petit identifiant', () => {
  assert.equal(attribuer(new Map([['b', { s: 'fr', c: true }], ['a', { s: 'fr', c: false }]])).get('fr'), 'b');
  assert.equal(attribuer(new Map([['b', { s: 'fr', c: false }], ['a', { s: 'fr', c: false }]])).get('fr'), 'a');
});
test('le résultat ne dépend pas de l’ordre d’arrivée', () => {
  const e = [['c', { s: 'us', c: true }], ['a', { s: 'us', c: true }], ['b', { s: 'cn', c: false }], ['d', { s: null, c: false }]];
  for (const o of [e, [...e].reverse()]) { const r = attribuer(new Map(o)); assert.equal(r.get('us'), 'a'); assert.equal(r.get('cn'), 'b'); assert.equal(r.size, 2); }
});
test('les messages invalides sont ignorés', () => {
  for (const x of ['', '{', '[]', '{"s":"xx","n":1}', '{"s":"fr"}', '{"s":"nl","n":1}', 'x'.repeat(300)]) assert.equal(lire(x, JOUABLES), null);
  assert.deepEqual(lire('{"s":"fr","c":true,"n":4,"z":1}', JOUABLES), { s: 'fr', c: true, n: 4 });
});
