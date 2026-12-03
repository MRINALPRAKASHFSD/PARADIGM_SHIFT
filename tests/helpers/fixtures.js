import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export const validation = require('../../backend/utils/validation.js');
export const securityPolicy = require('../../backend/utils/securityPolicy.js');
export const startupConfig = require('../../backend/utils/startupConfig.js');

export const ORG_A = 'Acme Corp';
export const ORG_B = 'Beta Industries';

export const ACTORS = {
  orgAAdmin: {
    _id: '507f1f77bcf86cd799439011',
    name: 'Alice Admin',
    role: 'admin',
    status: 'Active',
    companyName: ORG_A,
  },
  orgAHr: {
    _id: '507f1f77bcf86cd799439012',
    name: 'Hannah HR',
    role: 'hr',
    status: 'Active',
    companyName: ORG_A,
  },
  orgAEmp1: {
    _id: '507f1f77bcf86cd799439013',
    name: 'Evan Emp',
    role: 'employee',
    status: 'Active',
    companyName: ORG_A,
    salary: 95000,
    bankDetails: { accountNumber: '1234567890', ifscCode: 'HDFC0001234' },
    address: '123 Private St',
    phone: '+91 90000 00001',
    emergencyContact: { name: 'Spouse', phone: '+91 90000 00002' },
  },
  orgAEmp2: {
    _id: '507f1f77bcf86cd799439014',
    name: 'Eleanor Peer',
    role: 'employee',
    status: 'Active',
    companyName: ORG_A,
    salary: 105000,
    bankDetails: { accountNumber: '9876543210', ifscCode: 'ICIC0004321' },
  },
  orgBEmp: {
    _id: '507f1f77bcf86cd799439015',
    name: 'Bob OrgB',
    role: 'employee',
    status: 'Active',
    companyName: ORG_B,
    salary: 120000,
  },
  inactiveEmp: {
    _id: '507f1f77bcf86cd799439016',
    name: 'Inactive User',
    role: 'employee',
    status: 'Inactive',
    companyName: ORG_A,
  },
  unassignedUser: {
    _id: '507f1f77bcf86cd799439017',
    name: 'No Org User',
    role: 'employee',
    status: 'Active',
    companyName: '',
  },
};
