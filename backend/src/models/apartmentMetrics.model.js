import { pool } from '../config/db.js';

export const ApartmentMetricsModel = {
  /**
   * Creates or updates a metric for a given apartment.
   * This uses an ON CONFLICT clause to perform an "upsert".
   * @param {object} metricsData - The data to store, e.g., { apartment_id, fair_rent_score }.
   * @returns {Promise<object>} The created or updated metrics row.
   */
  createOrUpdate: async (metricsData) => {
    const { apartment_id, fair_rent_score, view_count, wishlist_count } = metricsData;
    const query = `
      INSERT INTO apartment_metrics (apartment_id, fair_rent_score, view_count, wishlist_count)
      VALUES ($1, $2, COALESCE($3::int, 0), COALESCE($4::int, 0))
      ON CONFLICT (apartment_id)
      DO UPDATE SET
        fair_rent_score = COALESCE($2, apartment_metrics.fair_rent_score),
        view_count = COALESCE($3::int, apartment_metrics.view_count),
        wishlist_count = COALESCE($4::int, apartment_metrics.wishlist_count),
        last_calculated = now()
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [apartment_id, fair_rent_score, view_count, wishlist_count]);
    return rows[0];
  },
  
  clearFairRent: (apartmentId) =>
    pool.query('UPDATE apartment_metrics SET fair_rent_score = NULL WHERE apartment_id = $1', [apartmentId]),

  findByApartment: async (apartmentId) => {
    const { rows } = await pool.query(
      `SELECT * FROM apartment_metrics WHERE apartment_id = $1`,
      [apartmentId]
    );
    return rows[0];
  },

  incrementViewCount: async (apartmentId) => {
    await pool.query(
      `INSERT INTO apartment_metrics (apartment_id, view_count)
       VALUES ($1, 1)
       ON CONFLICT (apartment_id)
       DO UPDATE SET view_count = COALESCE(apartment_metrics.view_count, 0) + 1, last_calculated = now()`,
      [apartmentId]
    );
  },

  // Counts wishlists for the apartment's own listing and for its room shares
  syncWishlistCount: async (apartmentId) => {
    await pool.query(
      `INSERT INTO apartment_metrics (apartment_id, wishlist_count)
       VALUES ($1, (
         SELECT COUNT(*) FROM wishlist w
         JOIN listing l ON w.listing_id = l.listing_id
         LEFT JOIN room r ON l.room_id = r.room_id
         WHERE COALESCE(l.apartment_id, r.apartment_id) = $1
       ))
       ON CONFLICT (apartment_id)
       DO UPDATE SET wishlist_count = EXCLUDED.wishlist_count, last_calculated = now()`,
      [apartmentId]
    );
  },
};
