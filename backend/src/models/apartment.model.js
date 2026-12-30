import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';

export const ApartmentModel = {
  // Helper: Find or create location from lat/lng
  findOrCreateLocation: async (latitude, longitude, area_name = null, db = pool) => {
    // Reuse a location within 50 metres to avoid duplicates
    const { rows: existing } = await db.query(
      `SELECT location_id, area_name
       FROM location
       WHERE ST_DWithin(geog, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 50)
       LIMIT 1`,
      [longitude, latitude]
    );
    if (existing.length > 0) return existing[0];

    const { rows } = await db.query(
      `INSERT INTO location (area_name, latitude, longitude)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        // Map search results can exceed the column's 200 characters
        (area_name || `Location ${latitude.toFixed(4)},${longitude.toFixed(4)}`).slice(0, 200),
        latitude,
        longitude,
      ]
    );
    return rows[0];
  },

  create: async (data, db = pool) => {
    let locationId = data.location_id;

    if (!locationId && data.latitude && data.longitude) {
      const location = await ApartmentModel.findOrCreateLocation(
        Number(data.latitude),
        Number(data.longitude),
        data.area_name,
        db
      );
      locationId = location.location_id;
    }

    if (!locationId) {
      throw new HttpError(400, 'Either location_id or latitude/longitude must be provided');
    }

    const { rows } = await db.query(
      `INSERT INTO apartment (owner_id, location_id, title, description, price_total, price_per_person,
                              max_occupancy, apartment_type, women_only, available_from, creator_role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        data.owner_id,
        locationId,
        data.title || data.name,
        data.description,
        data.price_total || data.total_rent || null,
        data.price_per_person || null,
        data.max_occupancy || null,
        data.apartment_type || data.type || null,
        Boolean(data.women_only),
        data.available_from || null,
        data.creator_role || 'owner',
      ]
    );
    return rows[0];
  },

  findByOwner: async (ownerId) => {
    const { rows } = await pool.query(
      `SELECT a.*, l.area_name, l.latitude, l.longitude 
       FROM apartment a
       JOIN location l ON a.location_id = l.location_id
       WHERE a.owner_id = $1 
       ORDER BY a.created_at DESC`, 
      [ownerId]
    );
    return rows;
  },

  findById: async (id) => {
    const { rows } = await pool.query(
      `SELECT a.*, l.area_name, l.latitude, l.longitude 
       FROM apartment a
       JOIN location l ON a.location_id = l.location_id
       WHERE a.apartment_id = $1`, 
      [id]
    );
    return rows[0];
  },

  findByLocation: async (locationId) => {
    const { rows } = await pool.query(
      `SELECT a.*, l.area_name, l.latitude, l.longitude 
       FROM apartment a
       JOIN location l ON a.location_id = l.location_id
       WHERE a.location_id = $1
         AND a.verification_status <> 'unverified'
         AND EXISTS (SELECT 1 FROM listing li
                     WHERE li.apartment_id = a.apartment_id
                       AND li.availability_status <> 'deleted'
                       AND li.verification_status <> 'unverified')`, 
      [locationId]
    );
    return rows;
  },

  findPending: async () => {
    const { rows } = await pool.query(
      `SELECT a.*, l.area_name, l.latitude, l.longitude, u.name as owner_name, u.email as owner_email
       FROM apartment a
       JOIN location l ON a.location_id = l.location_id
       JOIN "user" u ON a.owner_id = u.user_id
       WHERE a.verification_status = 'pending'
       ORDER BY a.created_at DESC`
    );
    return rows;
  },

  updateVerificationStatus: async (id, status) => {
    const { rows } = await pool.query(
      `UPDATE apartment 
       SET verification_status = $2
       WHERE apartment_id = $1
       RETURNING *`,
      [id, status]
    );
    return rows[0];
  },
};
