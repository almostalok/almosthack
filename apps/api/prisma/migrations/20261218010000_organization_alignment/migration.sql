-- Prior installations may have the Prisma schema already. Preserve existing links and IDs.
BEGIN;
DO $$ BEGIN
 IF NOT EXISTS (SELECT FROM pg_type WHERE typname='OrganizationRole') THEN
 CREATE TYPE "OrganizationRole" AS ENUM ('OWNER','ADMIN','MEMBER');
 END IF;
 IF NOT EXISTS (SELECT FROM pg_type WHERE typname='OrganizationMemberStatus') THEN
 CREATE TYPE "OrganizationMemberStatus" AS ENUM ('ACTIVE','SUSPENDED');
 END IF;
 IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='organizations' AND column_name='website') AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='organizations' AND column_name='websiteUrl') THEN
 ALTER TABLE "organizations" RENAME COLUMN "website" TO "websiteUrl";
 END IF;
 IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='organization_members' AND column_name='role' AND udt_name='RoleName') THEN
 ALTER TABLE "organization_members" ALTER COLUMN "role" DROP DEFAULT;
 ALTER TABLE "organization_members" ALTER COLUMN "role" TYPE "OrganizationRole"
 USING (CASE WHEN "role"::text IN ('ORGANIZER','ADMIN') THEN 'ADMIN' ELSE 'MEMBER' END)::"OrganizationRole";
 ALTER TABLE "organization_members" ALTER COLUMN "role" SET DEFAULT 'MEMBER';
 END IF;
END $$;
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "description" TEXT, ADD COLUMN IF NOT EXISTS "websiteUrl" TEXT;
ALTER TABLE "organization_members"
 ADD COLUMN IF NOT EXISTS "id" TEXT,
 ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3),
 ADD COLUMN IF NOT EXISTS "status" "OrganizationMemberStatus" NOT NULL DEFAULT 'ACTIVE';
UPDATE "organization_members" SET "id"=gen_random_uuid()::text WHERE "id" IS NULL;
UPDATE "organization_members" SET "updatedAt"="joinedAt","createdAt"="joinedAt" WHERE "updatedAt" IS NULL;
ALTER TABLE "organization_members" ALTER COLUMN "updatedAt" SET NOT NULL, ALTER COLUMN "id" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "organization_members_organizationId_userId_key" ON "organization_members"("organizationId","userId");
CREATE INDEX IF NOT EXISTS "organization_members_userId_idx" ON "organization_members"("userId");
CREATE INDEX IF NOT EXISTS "organization_members_organizationId_idx" ON "organization_members"("organizationId");
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_constraint WHERE conrelid='organization_members'::regclass AND contype='p' AND array_length(conkey,1)=2) THEN
 ALTER TABLE "organization_members" DROP CONSTRAINT "organization_members_pkey", ADD PRIMARY KEY ("id");
 END IF;
END $$;
COMMIT;
