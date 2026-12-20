CREATE TABLE "event_judges" (
 "hackathonId" TEXT NOT NULL REFERENCES "hackathons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 PRIMARY KEY ("hackathonId","userId")
);
INSERT INTO "event_judges" SELECT DISTINCT "hackathonId","judgeUserId" FROM "judge_assignments" WHERE "status" <> 'REVOKED';
