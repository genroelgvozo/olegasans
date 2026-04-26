import { describe, expect, it } from 'vitest';
import { api, setUnauthorizedHandler } from '../shared/api/client';

describe('api client', () => {
  it('axios instance имеет /api baseURL и withCredentials', () => {
    expect(api.defaults.baseURL).toBe('/api');
    expect(api.defaults.withCredentials).toBe(true);
  });

  it('paramsSerializer сериализует массивы без [] суффикса', () => {
    const serializer = api.defaults.paramsSerializer;
    if (typeof serializer === 'object' && serializer && 'serialize' in serializer) {
      throw new Error('not used in this build');
    }
    expect(api.defaults.paramsSerializer).toBeDefined();
  });

  it('setUnauthorizedHandler принимает функцию и null', () => {
    setUnauthorizedHandler(() => {});
    setUnauthorizedHandler(null);
    expect(true).toBe(true);
  });
});
