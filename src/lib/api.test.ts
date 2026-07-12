import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiRequest } from './api';

describe('apiRequest', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('successful request returns data', async () => {
    const mockData = { result: 'ok' };
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      text: async () => JSON.stringify(mockData),
    } as Response);

    const result = await apiRequest('/api/test', { method: 'GET' });
    expect(result).toEqual(mockData);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries on network failure', async () => {
    vi.mocked(fetch)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ success: true }),
      } as Response);

    const result = await apiRequest('/api/test', { method: 'GET' }, { retries: 1, retryDelay: 10 });
    expect(result).toEqual({ success: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry on 4xx errors except 429', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: 'Bad Request' }),
    } as Response);

    await expect(apiRequest('/api/test', { method: 'GET' }, { retries: 1 })).rejects.toThrow(
      'Bad Request'
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries on 5xx errors', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => JSON.stringify({ error: 'Server Error' }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ success: true }),
      } as Response);

    const result = await apiRequest('/api/test', { method: 'GET' }, { retries: 1, retryDelay: 10 });
    expect(result).toEqual({ success: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
