import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorService } from '../error.service';
import { ErrorPopupComponent } from './error-popup.component';

describe('ErrorPopupComponent', () => {
  let fixture: ComponentFixture<ErrorPopupComponent>;
  let page: HTMLElement;
  let errors: ErrorService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ErrorPopupComponent] }).compileComponents();
    fixture = TestBed.createComponent(ErrorPopupComponent);
    page = fixture.nativeElement;
    errors = TestBed.inject(ErrorService);
    fixture.detectChanges();
  });

  it('shows nothing when there is no error', () => {
    expect(page.querySelector('.popup')).toBeNull();
  });

  it('shows the message in a popup', () => {
    errors.show('You cannot move into a wall');
    fixture.detectChanges();
    expect(page.querySelector('.popup')?.textContent).toContain('You cannot move into a wall');
  });

  it('closes when any key is pressed', () => {
    errors.show('boom');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }));
    fixture.detectChanges();
    expect(errors.message()).toBeNull();
    expect(page.querySelector('.popup')).toBeNull();
  });

  it('closes when the backdrop is clicked, but not when the box is clicked', () => {
    errors.show('boom');
    fixture.detectChanges();
    page.querySelector<HTMLElement>('.popup')!.click();
    expect(errors.message()).toBe('boom');
    page.querySelector<HTMLElement>('.backdrop')!.click();
    expect(errors.message()).toBeNull();
  });
});
