import { signFileUrl } from './storage.service.js';
import { config } from '../config/env.js';
import { toSafeUser } from '../utils/user.js';

const PROOF_COLUMNS = ['student_proof', 'ownership_proof'];

/** The full user record, for that user or an admin only: identity proofs become temporary links. */
export const toPrivateUser = async (user) => {
  const view = toSafeUser(user);
  for (const column of PROOF_COLUMNS) {
    if (view[column]) view[column] = await signFileUrl(config.verificationBucket, view[column]);
  }
  return view;
};
