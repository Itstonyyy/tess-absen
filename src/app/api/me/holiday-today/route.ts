import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/auth-middleware';
import { getDb } from '@/lib/db';

/**
 * GET /api/me/holiday-today
 * Return status "hari ini" untuk karyawan:
 * - Apakah hari ini merupakan hari libur (nasional/khusus/collective atau rutin)
 *   sesuai data Manajemen Hari Libur (admin)
 * - Pengajuan izin/sakit/cuti yang SUDAH DISETUJUI admin dan mencakup hari ini
 */
export async function GET(request: NextRequest) {
  const authResult = await authenticate(request, ['karyawan']);

  if (!authResult.isAuthenticated) {
    return NextResponse.json(
      { error: authResult.error || 'Tidak terautentikasi' },
      { status: 401 }
    );
  }

  try {
    const db = getDb();
    // Batas-batas waktu hari ini (local server time)
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    // Nama hari hari ini dalam bahasa Indonesia untuk cocokan hari libur rutin
    const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const todayName = DAY_NAMES_ID[now.getDay()];

    // 1. Hari libur spesifik (nasional/khusus/collective_leave) yang mencakup hari ini
    const specificHolidays = await db.holidays.findMany({
      where: {
        deletedAt: null,
        jenis: { not: 'rutin' },
        tanggalMulai: { lte: endOfToday },
        tanggalSelesai: { gte: startOfToday },
      },
    });

    // 2. Hari libur rutin (Sabtu/Minggu) - cocokkan nama hari
    const routineHolidays = await db.holidays.findMany({
      where: {
        deletedAt: null,
        jenis: 'rutin',
        tanggalMulai: { lte: endOfToday },
        tanggalSelesai: { gte: startOfToday },
      },
    });

    let isTodayHoliday = false;
    let holiday:
      | {
          id: string;
          nama: string;
          jenis: string;
          keterangan: string | null;
          namaHari: string;
        }
      | null = null;

    if (specificHolidays.length > 0) {
      isTodayHoliday = true;
      const h = specificHolidays[0];
      holiday = {
        id: h.id,
        nama: h.nama,
        jenis: h.jenis,
        keterangan: h.keterangan,
        namaHari: h.nama,
      };
    } else if (routineHolidays.length > 0) {
      const matching = routineHolidays.find((h) => {
        try {
          const hari: string[] = JSON.parse(h.namaHari || '[]');
          return hari.includes(todayName);
        } catch {
          return false;
        }
      });
      if (matching) {
        isTodayHoliday = true;
        holiday = {
          id: matching.id,
          nama: matching.keterangan || `Hari Libur ${todayName}`,
          jenis: 'rutin',
          keterangan: matching.keterangan,
          namaHari: todayName,
        };
      }
    }

    // 3. Pengajuan izin/sakit/cuti yang SUDAH DISETUJUI dan mencakup hari ini
    const approvedLeaves = await db.leave_requests.findMany({
      where: {
        deletedAt: null,
        employeeId: authResult.user!.id,
        status: 'approved',
        tanggalMulai: { lte: endOfToday },
        tanggalSelesai: { gte: startOfToday },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      data: {
        today: startOfToday.toISOString(),
        isTodayHoliday,
        holiday,
        approvedLeaves: approvedLeaves.map((l) => ({
          id: l.id,
          jenis: l.jenis,
          tanggalMulai: l.tanggalMulai,
          tanggalSelesai: l.tanggalSelesai,
        })),
      },
    });
  } catch (error) {
    console.error('Error checking today holiday status:', error);
    return NextResponse.json(
      { error: 'Gagal memeriksa status hari ini' },
      { status: 500 }
    );
  }
}
