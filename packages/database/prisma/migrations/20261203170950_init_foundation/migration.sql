-- CreateTable
CREATE TABLE "system_metadata" (
    "id" UUID NOT NULL,
    "key" VARCHAR(128) NOT NULL,
    "value" VARCHAR(512) NOT NULL,
    "description" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "system_metadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "migration_audit_events" (
    "id" UUID NOT NULL,
    "component" VARCHAR(128) NOT NULL,
    "status" VARCHAR(32) NOT NULL,
    "details" VARCHAR(1024),
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "migration_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "system_metadata_key_key" ON "system_metadata"("key");

-- CreateIndex
CREATE INDEX "migration_audit_events_component_recorded_at_idx" ON "migration_audit_events"("component", "recorded_at");
