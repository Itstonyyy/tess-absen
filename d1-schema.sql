PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE IF NOT EXISTS "attendance_corrections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attendanceId" TEXT,
    "employeeId" TEXT,
    "adminId" TEXT,
    "tanggal" DATETIME NOT NULL,
    "jenisKoreksi" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "jamMasukBaru" DATETIME,
    "jamPulangBaru" DATETIME,
    "jamMasukLemburBaru" DATETIME,
    "jamPulangLemburBaru" DATETIME,
    "catatanAdmin" TEXT,
    "alasanPenolakan" TEXT,
    "approvedAt" DATETIME,
    "approvedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "attendance_corrections_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "attendance_corrections_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "attendance_corrections_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "attendances" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "attendances" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "gpsLocationId" TEXT,
    "tanggal" DATETIME NOT NULL,
    "jamMasuk" DATETIME,
    "jamPulang" DATETIME,
    "jamMasukLembur" DATETIME,
    "jamPulangLembur" DATETIME,
    "latMasuk" REAL,
    "longMasuk" REAL,
    "latPulang" REAL,
    "longPulang" REAL,
    "fotoMasukUrl" TEXT,
    "fotoPulangUrl" TEXT,
    "status" TEXT NOT NULL,
    "keterangan" TEXT,
    "dikoreksi" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "attendances_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "attendances_gpsLocationId_fkey" FOREIGN KEY ("gpsLocationId") REFERENCES "gps_locations" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "employees" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nip" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'karyawan',
    "jabatanKode" TEXT DEFAULT 'takmir',
    "telepon" TEXT,
    "jenisKelamin" TEXT,
    "tempatLahir" TEXT,
    "tanggalLahir" DATETIME,
    "agama" TEXT DEFAULT 'Islam',
    "alamat" TEXT,
    "avatarColor" TEXT,
    "fotoUrl" TEXT,
    "sisaCuti" INTEGER NOT NULL DEFAULT 12,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "employees_jabatanKode_fkey" FOREIGN KEY ("jabatanKode") REFERENCES "jabatans" ("kode") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "jabatans" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE TABLE IF NOT EXISTS "gps_locations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nama" TEXT NOT NULL,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "radius" INTEGER NOT NULL DEFAULT 100,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "holidays" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nama" TEXT NOT NULL,
    "tanggalMulai" DATETIME NOT NULL,
    "tanggalSelesai" DATETIME NOT NULL,
    "jenis" TEXT NOT NULL DEFAULT 'nasional',
    "keterangan" TEXT,
    "namaHari" TEXT DEFAULT '[]',
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "source" TEXT
);
CREATE TABLE IF NOT EXISTS "leave_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "approvedById" TEXT,
    "jenis" TEXT NOT NULL,
    "tanggalMulai" DATETIME NOT NULL,
    "tanggalSelesai" DATETIME NOT NULL,
    "durasiHari" INTEGER NOT NULL,
    "alasan" TEXT NOT NULL,
    "lampiranUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "catatanAdmin" TEXT,
    "approvedAt" DATETIME,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "izinKeperluan" TEXT,
    CONSTRAINT "leave_requests_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "leave_requests_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "quiz_submissions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quizId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "attendanceId" TEXT,
    "jawaban" TEXT NOT NULL,
    "isBenar" BOOLEAN NOT NULL,
    "tanggal" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_submissions_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "quiz_submissions_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "quiz_submissions_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "attendances" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "quizzes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pertanyaan" TEXT NOT NULL,
    "opsiA" TEXT NOT NULL,
    "opsiB" TEXT NOT NULL,
    "opsiC" TEXT NOT NULL,
    "opsiD" TEXT NOT NULL,
    "kunci" TEXT NOT NULL,
    "pembahasan" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'aktif',
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE TABLE IF NOT EXISTS "work_schedules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT,
    "namaJadwal" TEXT NOT NULL,
    "jamMasuk" TEXT NOT NULL,
    "jamPulang" TEXT NOT NULL,
    "toleransiTerlambat" INTEGER NOT NULL DEFAULT 15,
    "hariKerja" TEXT NOT NULL DEFAULT 'Senin - Jumat',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "work_schedules_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "admin_activity_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminId" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "notes" TEXT,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "admin_activity_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "employees" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "holiday_sync_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "year" INTEGER,
    "totalImported" INTEGER NOT NULL DEFAULT 0,
    "added" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT,
    "adminId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "holiday_sync_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "attendance_corrections_status_idx" ON "attendance_corrections"("status");
CREATE INDEX "attendance_corrections_jenisKoreksi_idx" ON "attendance_corrections"("jenisKoreksi");
CREATE INDEX "attendance_corrections_employeeId_status_idx" ON "attendance_corrections"("employeeId", "status");
CREATE INDEX "attendances_employeeId_tanggal_idx" ON "attendances"("employeeId", "tanggal");
CREATE INDEX "attendances_tanggal_status_idx" ON "attendances"("tanggal", "status");
CREATE UNIQUE INDEX "attendances_employeeId_tanggal_key" ON "attendances"("employeeId", "tanggal");
CREATE UNIQUE INDEX "employees_nip_key" ON "employees"("nip");
CREATE UNIQUE INDEX "employees_email_key" ON "employees"("email");
CREATE INDEX "employees_jabatanKode_idx" ON "employees"("jabatanKode");
CREATE UNIQUE INDEX "jabatans_kode_key" ON "jabatans"("kode");
CREATE UNIQUE INDEX "gps_locations_nama_key" ON "gps_locations"("nama");
CREATE UNIQUE INDEX "holidays_nama_key" ON "holidays"("nama");
CREATE INDEX "leave_requests_status_idx" ON "leave_requests"("status");
CREATE INDEX "leave_requests_employeeId_status_idx" ON "leave_requests"("employeeId", "status");
CREATE INDEX "quiz_submissions_employeeId_tanggal_idx" ON "quiz_submissions"("employeeId", "tanggal");
CREATE UNIQUE INDEX "quizzes_pertanyaan_key" ON "quizzes"("pertanyaan");
CREATE UNIQUE INDEX "work_schedules_namaJadwal_key" ON "work_schedules"("namaJadwal");
CREATE INDEX "holiday_sync_logs_action_createdAt_idx" ON "holiday_sync_logs"("action", "createdAt");
CREATE INDEX "holiday_sync_logs_year_idx" ON "holiday_sync_logs"("year");
