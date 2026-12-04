import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MazeBoardComponent } from './maze-board.component';
import { STATE } from '../testing/fixtures';

describe('MazeBoardComponent', () => {
  let fixture: ComponentFixture<MazeBoardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MazeBoardComponent] }).compileComponents();
    fixture = TestBed.createComponent(MazeBoardComponent);
    fixture.componentRef.setInput('state', STATE); // the required input, before the first draw
    await fixture.whenStable();                    // let Angular draw
  });

  it('creates with a fixture state', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});