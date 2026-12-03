import test from 'node:test';
import assert from 'node:assert/strict';
import { securityPolicy, ACTORS, ORG_A } from '../helpers/fixtures.js';

test('7. Unauthorized role assignment rejection (HR cannot promote to admin or change companyName)', () => {
  const hrAttempt = securityPolicy.sanitizeEmployeeUpdate('hr', {
    name: 'Hannah Updated',
    role: 'admin',
    companyName: 'Beta Industries',
    salary: 500000,
    department: 'Human Resources',
  });
  assert.equal(hrAttempt.name, 'Hannah Updated');
  assert.equal(hrAttempt.department, 'Human Resources');
  assert.equal('role' in hrAttempt, false);
  assert.equal('companyName' in hrAttempt, false);
  assert.equal('salary' in hrAttempt, false);

  const empAttempt = securityPolicy.sanitizeEmployeeUpdate('employee', {
    name: 'Hacked',
    role: 'admin',
  });
  assert.deepEqual(empAttempt, {});
});

test('8. Employee self-access, cross-org rejection, and sensitive-field projection', () => {
  // Self access allowed
  assert.equal(securityPolicy.canAccessEmployeeRecord(ACTORS.orgAEmp1, ACTORS.orgAEmp1), true);
  // Peer access denied
  assert.equal(securityPolicy.canAccessEmployeeRecord(ACTORS.orgAEmp1, ACTORS.orgAEmp2), false);
  // Same-org HR/Admin allowed
  assert.equal(securityPolicy.canAccessEmployeeRecord(ACTORS.orgAHr, ACTORS.orgAEmp1), true);
  assert.equal(securityPolicy.canAccessEmployeeRecord(ACTORS.orgAAdmin, ACTORS.orgAEmp1), true);
  // Cross-org Admin denied
  assert.equal(securityPolicy.canAccessEmployeeRecord(ACTORS.orgAAdmin, ACTORS.orgBEmp), false);

  // Sensitive-field projection strips salary, bankDetails, address, phone, emergencyContact
  const projected = securityPolicy.projectEmployeeDirectory(ACTORS.orgAEmp1);
  assert.equal(projected.name, 'Evan Emp');
  assert.equal('salary' in projected, false);
  assert.equal('bankDetails' in projected, false);
  assert.equal('address' in projected, false);
  assert.equal('phone' in projected, false);
  assert.equal('emergencyContact' in projected, false);
});

test('9. Payslip ownership enforcement and query-filter override rejection', () => {
  // Employee passing another employee's ID cannot override filter
  const empFilter = securityPolicy.buildPayslipQueryFilter(ACTORS.orgAEmp1, ACTORS.orgAEmp2._id);
  assert.deepEqual(empFilter, {
    companyName: ORG_A,
    employee: ACTORS.orgAEmp1._id,
  });

  // Admin querying invalid ObjectId is rejected
  const invalidFilter = securityPolicy.buildPayslipQueryFilter(ACTORS.orgAAdmin, 'bad-id');
  assert.deepEqual(invalidFilter, { invalidEmployeeId: true });

  // Admin querying valid employee ID remains scoped to Admin's companyName
  const adminFilter = securityPolicy.buildPayslipQueryFilter(ACTORS.orgAAdmin, ACTORS.orgAEmp1._id);
  assert.deepEqual(adminFilter, {
    companyName: ORG_A,
    employee: ACTORS.orgAEmp1._id,
  });
});

test('10. Socket.IO room authorization & chat payload validation', () => {
  assert.equal(securityPolicy.canAccessSocketRoom(ACTORS.orgAEmp1, ORG_A), true);
  assert.equal(securityPolicy.canAccessSocketRoom(ACTORS.orgAEmp1, 'Beta Industries'), false);
  assert.equal(securityPolicy.canAccessSocketRoom(ACTORS.unassignedUser, ''), false);

  assert.equal(securityPolicy.validateChatMessagePayload({ content: '   ' }), null);
  assert.equal(securityPolicy.validateChatMessagePayload({ content: 'x'.repeat(2001) }), null);
  assert.deepEqual(
    securityPolicy.validateChatMessagePayload({ content: '  Hello team  ', senderId: 'forged' }),
    { content: 'Hello team' }
  );
});

test('11. Explicit CORS allowlist rejects wildcard vercel.app and evil-localhost', () => {
  const prodEnv = {
    NODE_ENV: 'production',
    CORS_ORIGIN: 'https://app.paradigmshift.example,https://admin.paradigmshift.example',
  };
  assert.equal(securityPolicy.isOriginAllowed('https://app.paradigmshift.example', prodEnv), true);
  assert.equal(securityPolicy.isOriginAllowed('https://evil-attacker.vercel.app', prodEnv), false);
  assert.equal(securityPolicy.isOriginAllowed('https://evil-localhost.com', prodEnv), false);

  const devEnv = { NODE_ENV: 'development', CORS_ORIGIN: '' };
  assert.equal(securityPolicy.isOriginAllowed('http://localhost:5173', devEnv), true);
  assert.equal(securityPolicy.isOriginAllowed('http://evil-localhost.com', devEnv), false);
});

test('12. Restricted feature & maintenanceMode enforcement', () => {
  const settingsDisabled = {
    maintenanceMode: false,
    features: { enablePayroll: false, enableLeaves: true },
  };
  assert.equal(securityPolicy.isFeatureEnabled(settingsDisabled, 'enablePayroll'), false);
  assert.equal(securityPolicy.isFeatureEnabled(settingsDisabled, 'enableLeaves'), true);

  const settingsMaint = {
    maintenanceMode: true,
    features: { enableLeaves: true },
  };
  assert.equal(securityPolicy.isFeatureEnabled(settingsMaint, 'enableLeaves'), false);
});
