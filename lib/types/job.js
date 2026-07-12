/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

/** @import { SpecFilter, SpatialFilter } from './filter.js' */

/**
 * @typedef {Object} Job
 * @property {string} id Unique identifier for the job.
 * @property {string} userId The owner of the job.
 * @property {boolean} enabled Whether the job is active.
 * @property {string} name Display name for the job.
 * @property {Array<any>} [blacklist] Blacklist entries.
 * @property {Array<any>} [whitelist] Whitelist entries.
 * @property {Array<any>} provider Provider configuration list.
 * @property {Array<any>} notificationAdapter Notification adapter configuration list.
 * @property {Array<string>} [shared_with_user] List of user IDs this job is shared with.
 * @property {SpatialFilter} [spatialFilter] Optional spatial filter.
 * @property {SpecFilter} [specFilter] Optional specification filter.
 * @property {number} [lastRunAt] Epoch milliseconds of the last trigger.
 * @property {number} [numberOfFoundListings] Total count of active listings found for this job.
 */

export {};
