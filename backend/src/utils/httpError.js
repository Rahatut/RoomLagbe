/** An error whose message is safe to show to the client. */
export class HttpError extends Error {
  constructor(statusCode, message, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
  }
}

export const assertFound = (value, message = 'Not found') => {
  if (!value) throw new HttpError(404, message);
  return value;
};

export const requireFields = (source, fields) => {
  const missing = fields.filter((f) => source?.[f] === undefined || source[f] === null || source[f] === '');
  if (missing.length) {
    throw new HttpError(400, `Missing required fields: ${missing.join(', ')}`, { fields: missing });
  }
};
