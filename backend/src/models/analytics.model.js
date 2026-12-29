import { pool } from '../config/db.js';

// Both apartment listings and room shares, resolved to their apartment and location
const LISTING_JOINS = `
  FROM listing l
  LEFT JOIN room r ON l.room_id = r.room_id
  JOIN apartment a ON a.apartment_id = COALESCE(l.apartment_id, r.apartment_id)
  LEFT JOIN location loc ON a.location_id = loc.location_id
`;
const ACTIVE = `l.availability_status <> 'deleted'`;

const METRICS = new Set(['view_count', 'wishlist_count']);

export const AnalyticsModel = {
  async getListingStats() {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)                                                       AS total_listings,
        COUNT(*) FILTER (WHERE l.listing_type = 'apartment')           AS apartment_count,
        COUNT(*) FILTER (WHERE l.listing_type = 'room_share')          AS room_share_count,
        COUNT(*) FILTER (WHERE l.availability_status = 'available')    AS available_count,
        COUNT(*) FILTER (WHERE l.women_only)                           AS women_only_count,
        ROUND(AVG(l.price_per_person))                                 AS avg_rent,
        ROUND(MIN(l.price_per_person))                                 AS min_rent,
        ROUND(MAX(l.price_per_person))                                 AS max_rent
      FROM listing l
      WHERE ${ACTIVE}
    `);
    return rows[0];
  },

  async getAreaStats() {
    const { rows } = await pool.query(`
      SELECT COALESCE(loc.area_name, 'Unknown') AS area,
             COUNT(*)                           AS count,
             ROUND(AVG(l.price_per_person))     AS avg_price,
             ROUND(MIN(l.price_per_person))     AS min_price,
             ROUND(MAX(l.price_per_person))     AS max_price
      ${LISTING_JOINS}
      WHERE ${ACTIVE} AND l.price_per_person > 0
      GROUP BY 1
      ORDER BY avg_price DESC
    `);
    return rows;
  },

  async getTopByMetric(metric) {
    if (!METRICS.has(metric)) throw new Error(`Unknown metric: ${metric}`);
    const { rows } = await pool.query(`
      SELECT l.listing_id, a.title, loc.area_name AS area, l.price_per_person, am.${metric} AS total
      ${LISTING_JOINS}
      JOIN apartment_metrics am ON am.apartment_id = a.apartment_id
      WHERE ${ACTIVE} AND am.${metric} > 0
      ORDER BY am.${metric} DESC
      LIMIT 5
    `);
    return rows;
  },
};
