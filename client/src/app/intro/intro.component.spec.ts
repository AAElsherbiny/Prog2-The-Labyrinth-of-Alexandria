import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { IntroComponent } from './intro.component';

describe('IntroComponent (TH13 start screen)', () => {
  function make(autostart: boolean) {
    const fixture = TestBed.createComponent(IntroComponent);
    fixture.componentRef.setInput('autostart', autostart);
    fixture.detectChanges();
    return fixture;
  }

  it('plays nothing until "Start intro" is pressed', () => {
    const fixture = make(false);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('video')).toBeNull();
    const start = el.querySelector<HTMLButtonElement>('button.start')!;
    expect(start.textContent).toContain('Start intro');
    start.click();
    fixture.detectChanges();
    expect(el.querySelector('button.start')).toBeNull();
    expect(el.querySelector('video')).not.toBeNull();
  });

  it('plays at once when asked again (autostart)', () => {
    const el: HTMLElement = make(true).nativeElement;
    expect(el.querySelector('button.start')).toBeNull();
    expect(el.querySelector('video')).not.toBeNull();
  });

  it('Escape on the start screen skips the intro without playing it', () => {
    const fixture = make(false);
    let done = false;
    fixture.componentInstance.done.subscribe(() => (done = true));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(done).toBe(true);
  });
});
