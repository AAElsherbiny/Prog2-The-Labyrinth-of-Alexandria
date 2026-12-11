import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FullscreenService } from './fullscreen.service';

describe('FullscreenService (S14)', () => {
  let current: Element | null;
  const change = () => document.dispatchEvent(new Event('fullscreenchange'));

  beforeEach(() => {
    current = null;
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current });
    document.exitFullscreen = vi.fn(async () => { current = null; change(); });
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled;
    delete (document as { fullscreenElement?: Element }).fullscreenElement;
  });

  function enterWith(service: FullscreenService): HTMLElement {
    const el = document.createElement('div');
    el.requestFullscreen = vi.fn(async () => { current = el; change(); });
    service.enter(el);
    return el;
  }

  it('enters and leaves full screen, following the browser', async () => {
    const service = TestBed.inject(FullscreenService);
    const el = enterWith(service);
    await Promise.resolve();
    expect(el.requestFullscreen).toHaveBeenCalled();
    expect(service.active()).toBe(true);
    service.toggle(el);
    await Promise.resolve();
    expect(service.active()).toBe(false);
  });

  it('reports leaving that the browser did on its own (Escape), not its own exit()', async () => {
    const service = TestBed.inject(FullscreenService);
    const left = vi.fn();
    service.left$.subscribe(left);

    enterWith(service);
    await Promise.resolve();
    service.exit();
    await Promise.resolve();
    expect(left).not.toHaveBeenCalled();

    enterWith(service);
    await Promise.resolve();
    current = null; // the player pressed Escape
    change();
    expect(left).toHaveBeenCalledOnce();
  });
});
