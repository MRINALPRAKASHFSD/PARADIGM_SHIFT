const {
  isPlainObject,
  isNonEmptyString,
  isValidObjectId,
  pickAllowedFields,
} = require('./validation');

const SAFE_EMPLOYEE_DIRECTORY_FIELDS = [
  '_id',
  'name',
  'employeeId',
  'department',
  'designation',
  'workLocation',
  'avatar',
  'status',
];

const PROFILE_ALLOWED_FIELDS = [
  'name',
  'phone',
  'avatar',
  'gender',
  'dateOfBirth',
  'address',
  'city',
  'state',
  'pincode',
  'country',
  'emergencyContact',
  'notifications',
  'profileComplete',
];

const ADMIN_EMPLOYEE_UPDATE_FIELDS = [
  'name',
  'phone',
  'department',
  'designation',
  'joiningDate',
  'salary',
  'status',
  'employmentType',
  'reportingManager',
  'workLocation',
];

const HR_EMPLOYEE_UPDATE_FIELDS = [
  'name',
  'phone',
  'department',
  'designation',
  'joiningDate',
  'status',
  'employmentType',
  'reportingManager',
  'workLocation',
];

function requireTrustedCompanyName(user) {
  if (!user || typeof user.companyName !== 'string') return null;
  const trimmed = user.companyName.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function projectEmployeeDirectory(doc) {
  if (!doc) return null;
  const src = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const safe = {};
  for (const field of SAFE_EMPLOYEE_DIRECTORY_FIELDS) {
    if (src[field] !== undefined) safe[field] = src[field];
  }
  return safe;
}

function canAccessEmployeeRecord(actor, targetUser) {
  if (!actor || !targetUser) return false;
  const actorOrg = requireTrustedCompanyName(actor);
  const targetOrg = requireTrustedCompanyName(targetUser);
  if (!actorOrg || !targetOrg || actorOrg !== targetOrg) return false;
  if (actor._id && targetUser._id && actor._id.toString() === targetUser._id.toString()) {
    return true;
  }
  return actor.role === 'admin' || actor.role === 'hr';
}

function sanitizeProfileUpdate(body) {
  const picked = pickAllowedFields(body, PROFILE_ALLOWED_FIELDS);
  if (picked.emergencyContact !== undefined && !isPlainObject(picked.emergencyContact)) {
    delete picked.emergencyContact;
  }
  if (picked.notifications !== undefined && !isPlainObject(picked.notifications)) {
    delete picked.notifications;
  }
  return picked;
}

function sanitizeEmployeeUpdate(actorRole, body) {
  if (actorRole === 'admin') {
    return pickAllowedFields(body, ADMIN_EMPLOYEE_UPDATE_FIELDS);
  }
  if (actorRole === 'hr') {
    return pickAllowedFields(body, HR_EMPLOYEE_UPDATE_FIELDS);
  }
  return {};
}

function buildPayslipQueryFilter(actor, queryEmployee) {
  const org = requireTrustedCompanyName(actor);
  if (!org) return null;
  const filter = { companyName: org };
  if (actor.role === 'employee') {
    filter.employee = actor._id;
    return filter;
  }
  if (actor.role !== 'admin' && actor.role !== 'hr') {
    return null;
  }
  if (queryEmployee !== undefined) {
    if (!isValidObjectId(queryEmployee)) return { invalidEmployeeId: true };
    filter.employee = queryEmployee;
  }
  return filter;
}

function isOriginAllowed(origin, env = process.env) {
  if (!origin) return true; // Non-browser clients (curl/server-to-server)
  if (typeof origin !== 'string') return false;

  const configured = (env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (configured.includes(origin)) return true;

  if (env.NODE_ENV !== 'production') {
    const devDefaults = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
    ];
    if (devDefaults.includes(origin)) return true;
  }
  return false;
}

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 && token.length <= 4096 ? token : null;
}

function canAccessSocketRoom(user, requestedRoom) {
  const org = requireTrustedCompanyName(user);
  if (!org) return false;
  if (typeof requestedRoom !== 'string') return false;
  return requestedRoom === org;
}

function validateChatMessagePayload(payload) {
  if (!isPlainObject(payload)) return null;
  if (!isNonEmptyString(payload.content, 2000)) return null;
  return { content: payload.content.trim() };
}

function sanitizeErrorResponse(err, isProd = process.env.NODE_ENV === 'production') {
  const status = err && typeof err.status === 'number' && err.status >= 400 && err.status < 600
    ? err.status
    : 500;
  if (status >= 500 && isProd) {
    return { status, body: { error: 'Internal server error.' } };
  }
  const message = status >= 500
    ? 'Internal server error.'
    : (err && typeof err.message === 'string' && err.message ? err.message : 'Request failed.');
  return { status, body: { error: message } };
}

function isFeatureEnabled(settings, featureKey) {
  if (!settings) return true;
  if (settings.maintenanceMode === true) return false;
  if (settings.features && settings.features[featureKey] === false) return false;
  return true;
}

module.exports = {
  SAFE_EMPLOYEE_DIRECTORY_FIELDS,
  PROFILE_ALLOWED_FIELDS,
  ADMIN_EMPLOYEE_UPDATE_FIELDS,
  HR_EMPLOYEE_UPDATE_FIELDS,
  requireTrustedCompanyName,
  projectEmployeeDirectory,
  canAccessEmployeeRecord,
  sanitizeProfileUpdate,
  sanitizeEmployeeUpdate,
  buildPayslipQueryFilter,
  isOriginAllowed,
  extractBearerToken,
  canAccessSocketRoom,
  validateChatMessagePayload,
  sanitizeErrorResponse,
  isFeatureEnabled,
};
