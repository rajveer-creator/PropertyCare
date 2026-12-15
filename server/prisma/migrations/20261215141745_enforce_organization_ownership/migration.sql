/*
  Warnings:

  - Made the column `organizationId` on table `complaints` required. This step will fail if there are existing NULL values in that column.
  - Made the column `organizationId` on table `properties` required. This step will fail if there are existing NULL values in that column.
  - Made the column `organizationId` on table `tasks` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "complaints" ALTER COLUMN "organizationId" SET NOT NULL;

-- AlterTable
ALTER TABLE "properties" ALTER COLUMN "organizationId" SET NOT NULL;

-- AlterTable
ALTER TABLE "tasks" ALTER COLUMN "organizationId" SET NOT NULL;

-- Enforce organizationId for PROPERTY_MANAGER and WORKER while allowing TENANT users to remain NULL
ALTER TABLE "users"
ADD CONSTRAINT "users_org_required_for_staff_chk"
CHECK ("role" = 'TENANT' OR "organizationId" IS NOT NULL);
