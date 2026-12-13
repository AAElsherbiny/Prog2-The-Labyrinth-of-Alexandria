import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ErrorService } from './error.service';
import { ErrorDto } from './models';

/** Shown when the failed response is not one of our server's ErrorDto bodies. */
export const SERVER_UNREACHABLE = 'The server is not reachable. Is Spring running on port 8080?';

/**
 * Sends the message of every failed HTTP call to the ErrorService, then passes the error on.
 * Holds no game rules: the text comes from the server's ErrorDto.
 *
 * @param req  the outgoing request (not changed)
 * @param next the rest of the chain, which actually sends the request
 * @returns the response stream; errors are reported and then re-thrown
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errors = inject(ErrorService);
  return next(req).pipe(
    catchError((err: unknown) => {
      errors.show(messageOf(err));
      return throwError(() => err);
    }),
  );
};

/**
 * Picks the text to show for a failed call.
 * @param err whatever the HTTP stream failed with
 * @returns the server's message if the body is an ErrorDto, otherwise SERVER_UNREACHABLE
 */
function messageOf(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as Partial<ErrorDto> | null;
    if (body && typeof body.message === 'string') {
      return body.message;
    }
  }
  return SERVER_UNREACHABLE;
}