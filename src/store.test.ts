import { beforeEach, describe, expect, it } from 'vitest';
import { newDesign } from './design';
import { edit, useForge } from './store';

describe('the print preview in the store', () => {
  beforeEach(() => useForge.setState({ printer: null, painted: true }));

  it('starts off', () => {
    expect(useForge.getInitialState().printer).toBeNull();
  });
  it('is ended by the paint preview, which keeps the on or off it is given', () => {
    useForge.getState().setPrinter('fdm04');
    useForge.getState().setPainted(false);
    expect(useForge.getState()).toMatchObject({ printer: null, painted: false });
  });
  it('is ended by picking a colour, which also turns the paint on', () => {
    useForge.setState({ printer: 'resin', painted: false });
    edit.paint('name', { c: '#ff0000' });
    expect(useForge.getState()).toMatchObject({ printer: null, painted: true });
  });
  it('stays on when another plate is loaded, and through undo', () => {
    useForge.getState().setPrinter('fdm02');
    useForge.getState().load(newDesign());
    useForge.getState().undo();
    expect(useForge.getState().printer).toBe('fdm02');
  });
});
