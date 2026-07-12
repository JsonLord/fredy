/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { config, init } from '../../lib/provider/kleinanzeigen.js';
import * as kleinanzeigenApiClient from '../../lib/api/kleinanzeigenApiClient.js';

vi.mock('../../lib/api/kleinanzeigenApiClient.js', () => ({
  getInserate: vi.fn(),
  getInserateByUrl: vi.fn(),
  getInseratDetails: vi.fn(),
  convertUrl: vi.fn(),
}));

// Mock settingsStorage to avoid DB calls in provider init/config
vi.mock('../../lib/services/storage/settingsStorage.js', () => ({
  getSettings: vi.fn().mockResolvedValue({ kleinanzeigenApiUrl: 'http://localhost:8000' }),
}));

describe('Kleinanzeigen API Provider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    init({ enabled: true, url: 'test-query' }, [], []);
  });

  it('should use getInserate for keyword search', async () => {
    const mockData = {
      success: true,
      data: [
        {
          adid: '12345',
          url: '/s-anzeige/test/12345',
          title: 'Test Item',
          price: '100',
          description: 'A test item description',
        },
      ],
    };
    vi.mocked(kleinanzeigenApiClient.getInserate).mockResolvedValue(mockData);

    const results = await config.getListings('test-query');

    expect(kleinanzeigenApiClient.getInserate).toHaveBeenCalledWith({ query: 'test-query', page_count: 1 });
    expect(results).toHaveLength(1);
    expect(results[0].adid).toBe('12345');
  });

  it('should use getInserateByUrl for URL search when conversion fails', async () => {
    const url = 'https://www.kleinanzeigen.de/s-autos/c216';
    const mockData = {
      success: true,
      results: [
        {
          adid: '67890',
          url: '/s-anzeige/car/67890',
          title: 'Test Car',
          price: '5000',
        },
      ],
    };
    vi.mocked(kleinanzeigenApiClient.convertUrl).mockResolvedValue(null);
    vi.mocked(kleinanzeigenApiClient.getInserateByUrl).mockResolvedValue(mockData);

    const results = await config.getListings(url);

    expect(kleinanzeigenApiClient.convertUrl).toHaveBeenCalledWith(url);
    expect(kleinanzeigenApiClient.getInserateByUrl).toHaveBeenCalledWith(url, 1);
    expect(results).toHaveLength(1);
  });

  it('should use getInserate with converted params for URL search', async () => {
    const url = 'https://www.kleinanzeigen.de/s-autos/c216';
    const mockConverted = {
      inserate_params: {
        query: 'volkswagen',
        location: 'Berlin',
      },
    };
    const mockData = {
      success: true,
      data: [
        {
          adid: '67890',
          url: '/s-anzeige/car/67890',
          title: 'Test Car',
          price: '5000',
        },
      ],
    };
    vi.mocked(kleinanzeigenApiClient.convertUrl).mockResolvedValue(mockConverted);
    vi.mocked(kleinanzeigenApiClient.getInserate).mockResolvedValue(mockData);

    const results = await config.getListings(url);

    expect(kleinanzeigenApiClient.convertUrl).toHaveBeenCalledWith(url);
    expect(kleinanzeigenApiClient.getInserate).toHaveBeenCalledWith({
      query: 'volkswagen',
      location: 'Berlin',
      page_count: 1,
    });
    expect(results).toHaveLength(1);
  });

  it('should normalize API results correctly', () => {
    const apiItem = {
      adid: '12345',
      url: '/s-anzeige/test/12345',
      title: 'Test Item',
      price: '100 €',
      description: 'Description here',
    };

    const normalized = config.normalize(apiItem);

    expect(normalized.id).toBeDefined();
    expect(normalized.id_original).toBe('12345');
    expect(normalized.title).toBe('Test Item');
    expect(normalized.link).toBe('https://www.kleinanzeigen.de/s-anzeige/test/12345');
    expect(normalized.price).toBe(100);
  });

  it('should enrich details via API', async () => {
    const listing = {
      id: 'some-hash',
      id_original: '12345',
      link: 'https://www.kleinanzeigen.de/s-anzeige/test/12345',
    };

    const mockDetail = {
      success: true,
      data: {
        location: { zip: '12345', city: 'Berlin' },
        description: 'Detailed description',
        details: { Color: 'Red' },
        seller: { name: 'John' },
      },
    };
    vi.mocked(kleinanzeigenApiClient.getInseratDetails).mockResolvedValue(mockDetail);

    const enriched = await config.fetchDetails(listing);

    expect(kleinanzeigenApiClient.getInseratDetails).toHaveBeenCalledWith('12345');
    expect(enriched.address).toBe('12345 Berlin');
    expect(enriched.description).toBe('Detailed description');
    expect(enriched.attributes.Color).toBe('Red');
    expect(enriched.seller.name).toBe('John');
  });
});
