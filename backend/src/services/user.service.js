import bcrypt from 'bcryptjs';
import { UserModel } from '../models/user.model.js';
import { toPrivateUser } from './userView.js';
import { uploadPrivateFile } from './storage.service.js';
import { assertValidPassword } from './auth.service.js';
import { config } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { VERIFICATION_STATUS } from '../constants/listingStatus.js';
import { HttpError, assertFound, requireFields } from '../utils/httpError.js';
import { toPublicUser } from '../utils/user.js';

const findUser = async (id) => assertFound(await UserModel.findById(id), 'User not found');

// role -> [database column, request field] pairs, plus the proof upload
const VERIFICATION_FIELDS = {
  [ROLES.STUDENT]: {
    fields: [['student_id', 'studentId'], ['university', 'university']],
    proof: { column: 'student_proof', file: 'studentProof' },
  },
  [ROLES.OWNER]: {
    fields: [['nid', 'ownerNid'], ['contact', 'contact']],
    proof: { column: 'ownership_proof', file: 'ownershipProof' },
  },
};

export const UserService = {
  getProfile: async (id) => toPrivateUser(await findUser(id)),

  /** Contact details and ID documents are visible only to the user and admins. */
  async getVisibleUser(id, viewer) {
    const user = await findUser(id);
    const hasFullAccess = viewer.id === user.user_id || viewer.role === ROLES.ADMIN;
    return hasFullAccess ? toPrivateUser(user) : toPublicUser(user);
  },

  async updateProfile(userId, { name, email, phone }) {
    if (email) {
      const existing = await UserModel.findByEmail(email);
      if (existing && existing.user_id !== userId) throw new HttpError(400, 'Email already in use');
    }
    // Empty strings mean "leave unchanged"
    const user = await UserModel.update(userId, {
      name: name || null,
      email: email || null,
      phone: phone || null,
    });
    return toPrivateUser(assertFound(user, 'User not found'));
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    requireFields({ currentPassword, newPassword }, ['currentPassword', 'newPassword']);
    assertValidPassword(newPassword);

    const user = await findUser(userId);
    if (!(await bcrypt.compare(String(currentPassword), user.password))) {
      throw new HttpError(400, 'Current password is incorrect');
    }
    await UserModel.updatePassword(userId, await bcrypt.hash(newPassword, 10));
  },

  async submitVerification({ id, role }, body, files) {
    const spec = VERIFICATION_FIELDS[role];
    if (!spec) throw new HttpError(400, 'Verification not supported for this role');

    const user = await findUser(id);
    if (user.verification_status === VERIFICATION_STATUS.VERIFIED) {
      throw new HttpError(400, 'Your account is already verified');
    }
    requireFields(body, spec.fields.map(([, field]) => field));
    const file = files[spec.proof.file]?.[0];
    if (!file && !user[spec.proof.column]) requireFields({}, [spec.proof.file]);

    const updates = { verification_status: VERIFICATION_STATUS.PENDING };
    for (const [column, field] of spec.fields) updates[column] = body[field];

    if (file) updates[spec.proof.column] = await uploadPrivateFile(config.verificationBucket, role, file);

    return toPrivateUser(await UserModel.update(id, updates));
  },
};
