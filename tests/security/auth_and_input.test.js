import test from 'node:test';
import assert from 'node:assert/strict';
import { validation, securityPolicy, ACTORS } from '../helpers/fixtures.js';

test('1. Malformed email rejection', () => {
  assert.equal(validation.validateEmail('not-an-email'), null);
  assert.equal(validation.validateEmail('a@b'), null);
  assert.equal(validation.validateEmail(''), null);
  assert.equal(validation.validateEmail(`${'a'.repeat(250)}@example.com`), null);
  assert.equal(validation.validateEmail('  Alice@Example.COM '), 'alice@example.com');
});

test('2. Non-string authentication input rejection (NoSQL operator injection)', () => {
  assert.equal(validation.validateEmail({ $ne: null }), null);
  assert.equal(validation.validateEmail(['admin@paradigmshift.com']), null);
  assert.equal(validation.validatePassword({ $gt: '' }), null);
  assert.equal(validation.validatePassword(['password123']), null);
  assert.equal(validation.validatePassword('short', 8, 128), null);
  assert.equal(validation.validatePassword('a'.repeat(129), 6, 128), null);
  assert.equal(validation.validatePassword('ValidPass123!', 8, 128), 'ValidPass123!');
});

test('3. Profile update field allowlists block role, salary, companyName, and leaveBalances', () => {
  const maliciousPayload = {
    name: 'Evan Updated',
    phone: '+91 99999 88888',
    role: 'admin',
    companyName: 'Beta Industries',
    employeeId: 'ADM001',
    salary: 999999,
    leaveBalances: { casual: 999, earned: 999, sick: 999, total: 2997 },
    status: 'Inactive',
    password: 'hacked',
    emergencyContact: ['invalid-array'],
  };

  const sanitized = securityPolicy.sanitizeProfileUpdate(maliciousPayload);
  assert.equal(sanitized.name, 'Evan Updated');
  assert.equal(sanitized.phone, '+91 99999 88888');
  assert.equal('role' in sanitized, false);
  assert.equal('companyName' in sanitized, false);
  assert.equal('employeeId' in sanitized, false);
  assert.equal('salary' in sanitized, false);
  assert.equal('leaveBalances' in sanitized, false);
  assert.equal('status' in sanitized, false);
  assert.equal('password' in sanitized, false);
  assert.equal('emergencyContact' in sanitized, false);
});

test('4. Invalid ObjectId and bounded regex search sanitization', () => {
  assert.equal(validation.isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(validation.isValidObjectId('not-an-id'), false);
  assert.equal(validation.isValidObjectId({ $ne: null }), false);

  const evilRegex = '.*+?^${}()|[]\\'.repeat(10);
  const bounded = validation.boundSearch(evilRegex, 64);
  assert.equal(bounded.includes('.*+?'), false);
  assert.ok(bounded.includes('\\.\\*\\+\\?'));
});

test('5. Missing organization context rejection & inactive user check', () => {
  assert.equal(securityPolicy.requireTrustedCompanyName(ACTORS.unassignedUser), null);
  assert.equal(securityPolicy.requireTrustedCompanyName({ companyName: '   ' }), null);
  assert.equal(securityPolicy.requireTrustedCompanyName(ACTORS.orgAEmp1), 'Acme Corp');
  assert.notEqual(ACTORS.inactiveEmp.status, 'Active');
});

test('6. Safe error response construction hides internal DB details in production', () => {
  const internalErr = new Error('E11000 duplicate key error collection: users index: email_1');
  const prodResp = securityPolicy.sanitizeErrorResponse(internalErr, true);
  assert.equal(prodResp.status, 500);
  assert.deepEqual(prodResp.body, { error: 'Internal server error.' });

  const clientErr = Object.assign(new Error('Invalid leave range.'), { status: 400 });
  const badReqResp = securityPolicy.sanitizeErrorResponse(clientErr, true);
  assert.equal(badReqResp.status, 400);
  assert.deepEqual(badReqResp.body, { error: 'Invalid leave range.' });
});
