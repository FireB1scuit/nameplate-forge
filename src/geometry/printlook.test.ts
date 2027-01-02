import { describe, expect, it } from 'vitest';
import { PRINTERS, printedHeights } from './printlook';

const step = 0.025;
const nu = 120;
const nv = 40;
/** A flat 1 mm plate with a raised ridge `wide` mm across, standing 0.5 mm proud, running up the map. */
function ridge(wide: number, at = 1.5): Float32Array {
  const h = new Float32Array(nu * nv).fill(1);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (Math.abs(i * step - at) <= wide / 2) h[j * nu + i] = 1.5;
  return h;
}
const peak = (h: Float32Array) => h.reduce((a, b) => Math.max(a, b), -Infinity);

describe('printed heights', () => {
  it('keeps a ridge wider than the nozzle', () => {
    expect(peak(printedHeights(ridge(0.8), nu, nv, step, PRINTERS.fdm04))).toBeCloseTo(1.5);
  });
  it('melts away a ridge far thinner than the nozzle', () => {
    expect(peak(printedHeights(ridge(0.1), nu, nv, step, PRINTERS.fdm04))).toBeCloseTo(1);
  });
  it('a finer nozzle keeps what a coarser one loses', () => {
    const h = ridge(0.2);
    expect(peak(printedHeights(h, nu, nv, step, PRINTERS.fdm04))).toBeCloseTo(1);
    expect(peak(printedHeights(h, nu, nv, step, PRINTERS.fdm02))).toBeCloseTo(1.5);
  });
  it('fills in a groove too narrow to print', () => {
    const h = new Float32Array(nu * nv).fill(1.5);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (Math.abs(i * step - 1.5) <= 0.05) h[j * nu + i] = 1;
    expect(printedHeights(h, nu, nv, step, PRINTERS.fdm04).reduce((a, b) => Math.min(a, b), Infinity)).toBeCloseTo(1.5);
  });
  it('resin keeps even fine detail', () => {
    expect(peak(printedHeights(ridge(0.1), nu, nv, step, PRINTERS.resin))).toBeCloseTo(1.5);
  });
  it('leaves the map the same size and the open plate where it was', () => {
    const out = printedHeights(ridge(0.8), nu, nv, step, PRINTERS.fdm04);
    expect(out.length).toBe(nu * nv);
    expect(out[5 * nu + 100]).toBeCloseTo(1);
    expect(out[5 * nu + 60]).toBeCloseTo(1.5);
  });
});
