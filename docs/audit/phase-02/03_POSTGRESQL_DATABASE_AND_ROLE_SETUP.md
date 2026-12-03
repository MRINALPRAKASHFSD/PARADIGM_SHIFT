# Phase 2H, PostgreSQL Database and Least-Privilege Role Setup

## 1. Local Engine & Isolation
- **Engine**: Existing local Homebrew `postgresql@16` (`psql (PostgreSQL) 16.15`, listening on `127.0.0.1:5432`).
- **Unrelated Databases**: `EngageHub`, `healverse`, `pariksha`, `pariksha_test`, `tbrls_dev`, and `tbrls_test` were left completely untouched.

## 2. Dedicated Databases Created
| Database | Owner | Purpose |
|---|---|---|
| `paradigm_shift_dev` | `paradigm_shift_migrator` | Local enterprise development database |
| `paradigm_shift_test` | `paradigm_shift_migrator` | Automated PostgreSQL & Supertest integration tests |
| `paradigm_shift_shadow` | `paradigm_shift_migrator` | Shadow database for `prisma migrate dev` |

## 3. Least-Privilege Role Separation
| Role | Privileges | Purpose |
|---|---|---|
| `paradigm_shift_migrator` | `LOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOREPLICATION`, `NOBYPASSRLS`; schema `public` `USAGE, CREATE` | Owns databases and executes Prisma SQL migrations only |
| `paradigm_shift_app` | `LOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOREPLICATION`, `NOBYPASSRLS`; `CONNECT` + `USAGE` on `public` + `SELECT, INSERT, UPDATE, DELETE` on tables + `USAGE, SELECT` on sequences | Runtime API role; cannot execute DDL or bypass future RLS policies |

`REVOKE CREATE ON SCHEMA public FROM PUBLIC` is applied on both `paradigm_shift_dev` and `paradigm_shift_test`.
Credentials are stored exclusively in gitignored local `.env` files (`0600` permissions) and never committed or logged.
