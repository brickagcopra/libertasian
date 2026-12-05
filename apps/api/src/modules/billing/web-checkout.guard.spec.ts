import { HttpException, HttpStatus } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import {
  WEB_CHECKOUT_UNAVAILABLE_CODE,
  WebCheckoutEnabledGuard,
  isWebCheckoutEnabled,
} from './web-checkout.guard';

function configWith(value: unknown): ConfigService {
  return { get: jest.fn().mockReturnValue(value) } as unknown as ConfigService;
}

describe('WebCheckoutEnabledGuard', () => {
  it('allows checkout only when WEB_CHECKOUT_ENABLED is boolean true', () => {
    expect(new WebCheckoutEnabledGuard(configWith(true)).canActivate()).toBe(true);
  });

  it.each([undefined, false, 'true', 'false', 1])(
    'refuses with 503 web_checkout_unavailable when the flag is %p',
    (value) => {
      const guard = new WebCheckoutEnabledGuard(configWith(value));
      let thrown: unknown;
      try {
        guard.canActivate();
      } catch (err) {
        thrown = err;
      }
      expect(thrown).toBeInstanceOf(HttpException);
      const ex = thrown as HttpException;
      expect(ex.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(ex.getResponse()).toMatchObject({ code: WEB_CHECKOUT_UNAVAILABLE_CODE });
    },
  );

  it('isWebCheckoutEnabled defaults to false', () => {
    expect(isWebCheckoutEnabled(configWith(undefined))).toBe(false);
  });
});
