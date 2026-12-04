import { getDb } from "@/lib/db";

/**
 * Get admin profile by user ID
 */
export async function getAdminProfile(userId: string) {
  const db = getDb();
  const employee = await db.employees.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      telepon: true,
      jabatan: { select: { kode: true, nama: true } },
      avatarColor: true,
    },
  });

  if (!employee) {
    throw new Error("Admin tidak ditemukan");
  }

  return employee;
}

/**
 * Update admin profile
 */
export async function updateAdminProfile(userId: string, data: {
  name: string;
  email: string;
  telepon?: string;
}) {
  const db = getDb();
  const employee = await db.employees.update({
    where: { id: userId },
    data: {
      name: data.name,
      email: data.email,
      telepon: data.telepon || null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      telepon: true,
      jabatan: { select: { kode: true, nama: true } },
      avatarColor: true,
    },
  });

  return employee;
}