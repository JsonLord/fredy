/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { buildHash, isOneOf } from '../utils.js';
import checkIfListingIsActive from '../services/listings/listingActiveTester.js';
import { extractNumber } from '../utils/extract-number.js';
/** @import { ParsedListing } from '../types/listing.js' */
/** @import { ProviderConfig } from '../types/providerConfig.js' */
import { getInserate, getInserateByUrl, getInseratDetails, convertUrl } from '../api/kleinanzeigenApiClient.js';
import logger from '../services/logger.js';

let appliedBlackList = [];
let appliedBlacklistedDistricts = [];

function toAbsoluteLink(link) {
  if (!link || typeof link !== 'string') return null;
  return link.startsWith('http') ? link : `https://www.kleinanzeigen.de${link}`;
}

async function getListings(url) {
  try {
    let response;
    if (url.startsWith('http')) {
      // Try to convert the URL to structured parameters first
      const converted = await convertUrl(url);
      if (converted && converted.inserate_params) {
        // Use the structured parameters if possible
        response = await getInserate({ ...converted.inserate_params, page_count: 1 });
      } else {
        // Fallback to full URL scrape if conversion fails
        response = await getInserateByUrl(url, 1);
      }
    } else {
      // It's likely a keyword/query
      response = await getInserate({ query: url, page_count: 1 });
    }

    if (response && response.success) {
      // The API returns either 'results' (POST) or 'data' (GET) depending on endpoint
      return response.results || response.data || [];
    }
    return [];
  } catch (error) {
    logger.error('Error in Kleinanzeigen provider getListings', error);
    return [];
  }
}

async function fetchDetails(listing) {
  try {
    const adid = listing.id_original || listing.link?.split('/').pop()?.split('-')?.[0];
    if (!adid) return listing;

    const detailResponse = await getInseratDetails(adid);
    if (detailResponse && detailResponse.success && detailResponse.data) {
      const data = detailResponse.data;
      return {
        ...listing,
        address: data.location ? `${data.location.zip} ${data.location.city}` : listing.address,
        description: data.description || listing.description,
        // Store all attributes for custom filtering
        attributes: data.details || {},
        seller: data.seller || {},
      };
    }
  } catch (error) {
    logger.warn(`Could not fetch Kleinanzeigen detail page for listing '${listing.id}'.`, error?.message || error);
  }
  return listing;
}

/**
 * @param {any} o
 * @returns {ParsedListing}
 */
function normalize(o) {
  // Map API fields (adid, url, title, price, etc.) to Fredy's ParsedListing
  const id_original = o.adid || o.id;
  const id = buildHash(id_original, o.price);

  return {
    id,
    id_original,
    title: o.title,
    link: toAbsoluteLink(o.url || o.link),
    price: extractNumber(o.price),
    address: o.address,
    description: o.description,
    image: o.image,
  };
}

/**
 * @param {ParsedListing} o
 * @returns {boolean}
 */
function applyBlacklist(o) {
  const titleNotBlacklisted = !isOneOf(o.title, appliedBlackList);
  const descNotBlacklisted = !isOneOf(o.description, appliedBlackList);
  const isBlacklistedDistrict =
    appliedBlacklistedDistricts.length === 0 ? false : isOneOf(o.description, appliedBlacklistedDistricts);
  return o.title != null && !isBlacklistedDistrict && titleNotBlacklisted && descNotBlacklisted;
}

/** @type {ProviderConfig} */
const config = {
  requiredFieldNames: ['id', 'link', 'title', 'price', 'address', 'image', 'description'],
  url: null,
  getListings,
  fetchDetails,
  normalize: normalize,
  filter: applyBlacklist,
  activeTester: checkIfListingIsActive,
};
export const metaInformation = {
  name: 'Kleinanzeigen',
  baseUrl: 'https://www.kleinanzeigen.de/',
  id: 'kleinanzeigen',
};
export const init = (sourceConfig, blacklist, blacklistedDistricts) => {
  config.enabled = sourceConfig.enabled;
  config.url = sourceConfig.url;
  appliedBlacklistedDistricts = blacklistedDistricts || [];
  appliedBlackList = blacklist || [];
};
export { config };
