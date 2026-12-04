import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/auth-middleware';
import { getDb } from '@/lib/db';

/**
 * GET /api/quizzes/random
 * Get a random active quiz
 * Accessible to both admin and karyawan
 */
export async function GET(request: NextRequest) {
  const authResult = await authenticate(request, ['admin', 'karyawan']);

  if (!authResult.isAuthenticated) {
    return NextResponse.json(
      { error: authResult.error || 'Tidak terautentikasi' },
      { status: 401 }
    );
  }

  try {
    const db = getDb();
    const quiz = await db.quizzes.findFirst({
      where: {
        status: 'aktif',
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'asc',
      },
      select: {
        id: true,
        pertanyaan: true,
        opsiA: true,
        opsiB: true,
        opsiC: true,
        opsiD: true,
        // Don't include kunci (answer key)
      },
    });

    if (!quiz) {
      return NextResponse.json({
        data: null,
        message: 'Tidak ada kuis aktif yang tersedia',
      });
    }

    return NextResponse.json({
      data: quiz,
    });
  } catch (error) {
    console.error('Error fetching random quiz:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil kuis acak' },
      { status: 500 }
    );
  }
}
