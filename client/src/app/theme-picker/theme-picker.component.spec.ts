import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ThemePickerComponent } from './theme-picker.component';

describe('ThemePickerComponent', () => {
  beforeEach(() => localStorage.clear());

  it('shows one card per theme and switches to the one chosen', () => {
    const fixture = TestBed.createComponent(ThemePickerComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const names = [...el.querySelectorAll('.card .name')].map((n) => n.textContent?.trim());
    expect(names).toEqual(['The Forgotten Catacombs', 'The Lost Library', 'The Sunken Alexandria', 'The Lighthouse of Pharos']);
    const radios = [...el.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios[0].checked).toBe(true);
    radios[1].click();
    fixture.detectChanges();
    expect(TestBed.inject(ViewSettingsService).theme().id).toBe('library');
    expect(el.querySelectorAll('.card')[1].classList).toContain('on');
  });
});
