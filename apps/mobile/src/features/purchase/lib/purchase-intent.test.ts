import { apiClient, ApiClientError } from '@/lib/api-client';

import { checkPurchaseIntent } from './purchase-intent';

describe('checkPurchaseIntent', () => {
  let post: jest.SpyInstance;
  beforeEach(() => {
    post = jest.spyOn(apiClient, 'post');
  });
  afterEach(() => post.mockRestore());

  it('allows the purchase when the server does', async () => {
    post.mockResolvedValue({ appUserId: 'org', products: [] });
    await expect(checkPurchaseIntent()).resolves.toEqual({ kind: 'allowed' });
    expect(post).toHaveBeenCalledWith('/store/purchase-intent', {});
  });

  it.each(['web_pass_active', 'already_subscribed_elsewhere'])(
    'passes on the reason for %s',
    async (code) => {
      post.mockRejectedValue(new ApiClientError(409, 'Paid until January 23, 2027.', code));
      await expect(checkPurchaseIntent()).resolves.toEqual({
        kind: 'already_paid',
        reason: 'Paid until January 23, 2027.',
      });
    },
  );

  it.each([
    [403, 'not_billing_owner'],
    [409, 'multi_member_org'],
  ])('does not start enforcing %s %s', async (status, code) => {
    post.mockRejectedValue(new ApiClientError(status, 'refused', code));
    await expect(checkPurchaseIntent()).resolves.toEqual({ kind: 'allowed' });
  });

  it.each([
    ['a timeout', new ApiClientError(408, 'Request timed out.')],
    ['a server error', new ApiClientError(500, 'Internal server error')],
    ['no connection', new TypeError('Network request failed')],
  ])('is unknown, not allowed, after %s', async (_label, error) => {
    post.mockRejectedValue(error);
    await expect(checkPurchaseIntent()).resolves.toEqual({ kind: 'unknown' });
  });
});
