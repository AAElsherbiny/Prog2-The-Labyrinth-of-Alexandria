import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ThemePickerComponent } from './theme-picker.component';

describe('ThemePickerComponent', () => {
  beforeEach(() => localStorage.clear());

  it('lists every theme and switches to the one clicked', () => {
    const fixture = TestBed.createComponent(ThemePickerComponent);
    fixture.detectChanges();
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['The Forgotten Catacombs', 'The Lost Library', 'The Sunken Alexandria', 'The Lighthouse of Pharos']);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    buttons[1].click();
    fixture.detectChanges();
    expect(TestBed.inject(ViewSettingsService).theme().id).toBe('library');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
  });
});
