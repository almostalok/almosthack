CREATE TABLE "certificates" (
 "id" TEXT PRIMARY KEY,
 "entryId" TEXT NOT NULL REFERENCES "result_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "verificationId" TEXT NOT NULL UNIQUE,
 "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "revokedAt" TIMESTAMP(3),
 "reason" TEXT,
 "participantName" TEXT NOT NULL,
 "teamName" TEXT NOT NULL,
 "hackathonName" TEXT NOT NULL,
 "title" TEXT NOT NULL,
 "type" TEXT NOT NULL,
 UNIQUE ("entryId","userId")
);
CREATE INDEX "certificates_userId_idx" ON "certificates"("userId");
