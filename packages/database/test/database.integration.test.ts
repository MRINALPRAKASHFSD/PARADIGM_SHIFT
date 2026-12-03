import path from "node:path";
import dotenv from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  Prisma,
  checkDatabaseReadiness,
  createDatabaseHandle,
  type DatabaseHandle,
} from "../src/index";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const testAppUrl = process.env.TEST_APP_DATABASE_URL;
const describeIfDb = testAppUrl ? describe : describe.skip;

describeIfDb("@paradigm-shift/database PostgreSQL integration (runtime role)", () => {
  let db: DatabaseHandle;
  const testKey = `phase2.test.${Date.now()}`;

  beforeAll(async () => {
    db = createDatabaseHandle(testAppUrl!, 5);
  });

  afterAll(async () => {
    if (db) {
      await db.client.systemMetadata.deleteMany({
        where: { key: { startsWith: "phase2.test." } },
      });
      await db.disconnect();
    }
  });

  it("verifies database readiness via SELECT 1", async () => {
    const result = await checkDatabaseReadiness(db.client);
    expect(result.status).toBe("up");
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("performs CRUD and enforces unique key constraints", async () => {
    const created = await db.client.systemMetadata.create({
      data: {
        key: testKey,
        value: "initial",
        description: "Phase 2 integration test record",
      },
    });
    expect(created.key).toBe(testKey);

    const found = await db.client.systemMetadata.findUnique({
      where: { key: testKey },
    });
    expect(found?.value).toBe("initial");

    await expect(
      db.client.systemMetadata.create({
        data: { key: testKey, value: "duplicate" },
      }),
    ).rejects.toThrowError(Prisma.PrismaClientKnownRequestError);

    const updated = await db.client.systemMetadata.update({
      where: { key: testKey },
      data: { value: "updated" },
    });
    expect(updated.value).toBe("updated");

    await db.client.systemMetadata.delete({
      where: { key: testKey },
    });
  });

  it("rolls back failed interactive transactions atomically", async () => {
    const rollbackKey = `${testKey}.rollback`;
    await expect(
      db.client.$transaction(async (tx) => {
        await tx.systemMetadata.create({
          data: { key: rollbackKey, value: "should_rollback" },
        });
        throw new Error("Simulated transaction failure");
      }),
    ).rejects.toThrow("Simulated transaction failure");

    const found = await db.client.systemMetadata.findUnique({
      where: { key: rollbackKey },
    });
    expect(found).toBeNull();
  });

  it("denies DDL privileges to least-privilege runtime role", async () => {
    await expect(
      db.client.$executeRawUnsafe("CREATE TABLE public.unauthorized_ddl_test (id int)"),
    ).rejects.toThrow();
  });
});
