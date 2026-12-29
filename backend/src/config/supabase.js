import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';
import { HttpError } from '../utils/httpError.js';

let client;

// Created on first use, so the API still starts when storage is not configured.
export const getSupabase = () => {
  if (!client) {
    if (!config.supabaseUrl || !config.supabaseKey) {
      throw new HttpError(503, 'File storage is not configured on the server');
    }
    client = createClient(config.supabaseUrl, config.supabaseKey);
  }
  return client;
};
