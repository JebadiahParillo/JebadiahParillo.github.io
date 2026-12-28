// Unit conversions, checked against published values. Run: node --test tests/converters/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, convertUnit, formatNumber } from '../../converters/units.js';

const near = (got, want) => assert.ok(Math.abs(got - want) <= Math.abs(want) * 1e-6 + 1e-12, `got ${got}, want ${want}`);

test('known conversions', () => {
  for (const [cat, v, from, to, want] of [
    ['length', 1, 'in', 'mm', 25.4],
    ['length', 1, 'mi', 'km', 1.609344],
    ['area', 1, 'acre', 'm2', 4046.8564224],
    ['volume', 1, 'gal', 'l', 3.785411784],
    ['mass', 1, 'lb', 'kg', 0.45359237],
    ['temperature', 212, 'f', 'c', 100],
    ['temperature', -40, 'c', 'f', -40],
    ['temperature', 0, 'c', 'k', 273.15],
    ['speed', 60, 'mph', 'kmh', 96.56064],
    ['time', 1, 'day', 's', 86400],
    ['pressure', 1, 'bar', 'psi', 14.503773773],
    ['energy', 1, 'kwh', 'j', 3.6e6],
    ['power', 1, 'hp', 'w', 745.69987158],
    ['force', 1, 'lbf', 'n', 4.4482216153],
    ['torque', 1, 'nm', 'lbft', 0.73756214928],
    ['angle', 180, 'deg', 'rad', Math.PI],
    ['rotation', 60, 'rpm', 'hz', 1],
    ['data', 1, 'gib', 'mb', 1073.741824],
    ['data', 1, 'byte', 'bit', 8],
    ['flow', 1, 'gpm', 'lpm', 3.785411784],
    ['fuel', 30, 'mpg', 'l100', 7.8404861],
    ['fuel', 7.8404861, 'l100', 'mpg', 30],
  ]) near(convertUnit(v, from, to, cat), want);
});

test('every unit converts to every other unit in its category and back', () => {
  for (const c of CATEGORIES) {
    assert.equal(new Set(c.units.map(u => u.id)).size, c.units.length, `${c.id} has a duplicate unit`);
    for (const a of c.units) for (const b of c.units) near(convertUnit(convertUnit(12.5, a.id, b.id, c.id), b.id, a.id, c.id), 12.5);
  }
});

test('numbers print without floating point noise', () => {
  assert.equal(formatNumber(0.1 + 0.2), '0.3');
  assert.equal(formatNumber(25.4), '25.4');
  assert.equal(formatNumber(1e21), '1e+21');
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(convertUnit(1, 'tib', 'byte', 'data')), '1099511627776');
  assert.equal(formatNumber(convertUnit(491.67, 'r', 'c', 'temperature')), '0');
  assert.equal(formatNumber(1e-12), '1e-12');
  assert.equal(formatNumber(Infinity), '–');
  assert.equal(formatNumber(NaN), '–');
});
