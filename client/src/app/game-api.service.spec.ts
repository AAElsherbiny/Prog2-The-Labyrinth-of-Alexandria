import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GameApiService } from './game-api.service';
import { HUD, MAZES, MOVE, STATE } from './testing/fixtures';
import { StartGameRequest } from './models';

describe('GameApiService', () => {
  let api: GameApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()], // fake HTTP, no real server
    });
    api = TestBed.inject(GameApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // fails if a method sent a request we did not expect

  it('mazes() sends GET /api/mazes and returns the list', () => {
    let result: unknown;
    api.mazes().subscribe(r => (result = r));

    const req = http.expectOne({ method: 'GET', url: '/api/mazes' });
    req.flush(MAZES);

    expect(result).toEqual(MAZES);
  });

  it('levels() sends GET /api/levels', () => {
    let result: unknown;
    api.levels().subscribe(r => (result = r));

    http.expectOne({ method: 'GET', url: '/api/levels' }).flush(['EASY', 'MEDIUM', 'HARD']);

    expect(result).toEqual(['EASY', 'MEDIUM', 'HARD']);
  });

  it('start() sends POST /api/games with the request as the body', () => {
    const request: StartGameRequest = { playerName: 'C', mazeId: 'entrance-hall', level: 'EASY', seed: 42 };
    let result: unknown;
    api.start(request).subscribe(r => (result = r));

    const req = http.expectOne({ method: 'POST', url: '/api/games' });
    expect(req.request.body).toEqual(request);
    req.flush(STATE, { status: 201, statusText: 'Created' });

    expect(result).toEqual(STATE);
  });

  it('get() sends GET /api/games/{id}', () => {
    api.get('test-game').subscribe();
    http.expectOne({ method: 'GET', url: '/api/games/test-game' }).flush(STATE);
  });

  it('move() sends POST /api/games/{id}/moves with {direction}', () => {
    let result: unknown;
    api.move('test-game', 'RIGHT').subscribe(r => (result = r));

    const req = http.expectOne({ method: 'POST', url: '/api/games/test-game/moves' });
    expect(req.request.body).toEqual({ direction: 'RIGHT' });
    req.flush(MOVE);

    expect(result).toEqual(MOVE);
  });

  it('hud() sends GET /api/games/{id}/hud', () => {
    let result: unknown;
    api.hud('test-game').subscribe(r => (result = r));

    http.expectOne({ method: 'GET', url: '/api/games/test-game/hud' }).flush(HUD);

    expect(result).toEqual(HUD);
  });

  it('restart() sends POST /api/games/{id}/restart', () => {
    api.restart('test-game').subscribe();
    http.expectOne({ method: 'POST', url: '/api/games/test-game/restart' }).flush(STATE);
  });

  it('delete() sends DELETE /api/games/{id}', () => {
    let done = false;
    api.delete('test-game').subscribe({ complete: () => (done = true) });

    http.expectOne({ method: 'DELETE', url: '/api/games/test-game' })
        .flush(null, { status: 204, statusText: 'No Content' });

    expect(done).toBe(true);
  });
});