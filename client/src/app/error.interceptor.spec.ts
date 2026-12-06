import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { errorInterceptor, SERVER_UNREACHABLE } from './error.interceptor';
import { ErrorService } from './error.service';
import { GameApiService } from './game-api.service';
import { ERROR_409, STATE } from './testing/fixtures';

describe('errorInterceptor', () => {
  let api: GameApiService;
  let http: HttpTestingController;
  let errors: ErrorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])), // the real chain, with our interceptor
        provideHttpClientTesting(),                               // but no real network
      ],
    });
    api = TestBed.inject(GameApiService);
    http = TestBed.inject(HttpTestingController);
    errors = TestBed.inject(ErrorService);
  });

  afterEach(() => http.verify()); // fails if a test left a request unanswered

  it('shows the server message on a 409 and still passes the error on', () => {
    let failed = false;
    api.move('test-game', 'UP').subscribe({ error: () => (failed = true) });

    http.expectOne('/api/games/test-game/moves')
        .flush(ERROR_409, { status: 409, statusText: 'Conflict' });

    expect(errors.message()).toBe(ERROR_409.message);
    expect(failed).toBe(true);
  });

  it('shows the fallback text when the server cannot be reached', () => {
    api.get('test-game').subscribe({ error: () => {} });

    http.expectOne('/api/games/test-game').error(new ProgressEvent('error')); // no response at all

    expect(errors.message()).toBe(SERVER_UNREACHABLE);
  });

  it('shows the fallback text when the body is not an ErrorDto', () => {
    api.get('test-game').subscribe({ error: () => {} });

    http.expectOne('/api/games/test-game')
        .flush('Error occurred while trying to proxy', { status: 504, statusText: 'Gateway Timeout' });

    expect(errors.message()).toBe(SERVER_UNREACHABLE);
  });

  it('leaves the message alone when the call succeeds', () => {
    api.get('test-game').subscribe();

    http.expectOne('/api/games/test-game').flush(STATE);

    expect(errors.message()).toBeNull();
  });
});