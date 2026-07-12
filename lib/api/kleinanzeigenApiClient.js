/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import fetch from 'node-fetch';
import { getSettings } from '../services/storage/settingsStorage.js';
import logger from '../services/logger.js';

/**
 * Client for interacting with the eBay Kleinanzeigen API service.
 */

async function getBaseUrl() {
  const settings = await getSettings();
  return settings.kleinanzeigenApiUrl || 'http://localhost:8000';
}

export async function getInserate(params) {
  const baseUrl = await getBaseUrl();
  const url = new URL('/inserate', baseUrl);

  if (params) {
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key]);
      }
    });
  }

  try {
    const response = await fetch(url.toString());
    if (!response.ok) {
      logger.error(`Error fetching inserate from API: ${response.statusText}`);
      return { success: false, results: [], data: [] };
    }
    return await response.json();
  } catch (error) {
    logger.error('Failed to connect to Kleinanzeigen API', error);
    return { success: false, results: [], data: [] };
  }
}

export async function getInserateByUrl(searchUrl, maxPages = 1) {
  const baseUrl = await getBaseUrl();
  const apiUrl = new URL('/inserate-by-url', baseUrl);

  try {
    const response = await fetch(apiUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: searchUrl, max_pages: maxPages }),
    });

    if (!response.ok) {
      logger.error(`Error fetching inserate by URL from API: ${response.statusText}`);
      return { success: false, results: [] };
    }
    return await response.json();
  } catch (error) {
    logger.error('Failed to connect to Kleinanzeigen API', error);
    return { success: false, results: [] };
  }
}

export async function getInseratDetails(id) {
  const baseUrl = await getBaseUrl();
  const url = new URL(`/inserat/${id}`, baseUrl);

  try {
    const response = await fetch(url.toString());
    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      logger.error(`Error fetching inserat details from API: ${response.statusText}`);
      return null;
    }
    return await response.json();
  } catch (error) {
    logger.error('Failed to connect to Kleinanzeigen API for details', error);
    return null;
  }
}

export async function convertUrl(searchUrl) {
  const baseUrl = await getBaseUrl();
  const apiUrl = new URL('/convert-url', baseUrl);

  try {
    const response = await fetch(apiUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: searchUrl }),
    });

    if (!response.ok) {
      logger.error(`Error converting URL via API: ${response.statusText}`);
      return null;
    }
    return await response.json();
  } catch (error) {
    logger.error('Failed to connect to Kleinanzeigen API for URL conversion', error);
    return null;
  }
}
