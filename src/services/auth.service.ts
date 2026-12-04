import { getDb } from "@/lib/db";
import { verifyPassword, generateToken } from "@/lib/auth";
import { LoginInput } from "@/validations/auth.validation";

// Login attempt tracking (in-memory, will be replaced with Redis/DB in production)
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds

/**
 * Authenticate user and return session data
 */
export async function login(input: LoginInput) {
  const { identifier, rememberMe, expectedRole } = input;
  const sanitizedIdentifier = identifier.trim();

  // Check login attempts
  const attempts = loginAttempts.get(sanitizedIdentifier);
  if (attempts && attempts.count >= MAX_LOGIN_ATTEMPTS) {
    if (Date.now() - attempts.lastAttempt < LOCKOUT_DURATION) {
      throw new Error(
        "Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.",
      );
    }
    // Reset attempts after lockout period
    loginAttempts.set(sanitizedIdentifier, { count: 0, lastAttempt: 0 });
  }

  // Find user by email or NIP
  const db = getDb();
  const employee = await db.employees.findFirst({
    where: {
      OR: [{ email: sanitizedIdentifier }, { nip: sanitizedIdentifier }],
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      nip: true,
      passwordHash: true,
      isActive: true,
      jabatan: {
        select: {
          kode: true,
          nama: true,
        },
      },
    },
  });

  // Check if account is active (must be before role check)
  if (!employee) {
    // Record failed attempt
    recordFailedAttempt(sanitizedIdentifier);
    throw new Error("Email/NIP atau password tidak valid");
  }

  if (!employee.isActive) {
    throw new Error("Akun tidak aktif. Mohon hubungi admin.");
  }

  // Check if role matches expected role (if provided)
  if (expectedRole && employee.role !== expectedRole) {
    recordFailedAttempt(sanitizedIdentifier);
    throw new Error(
      "Role tidak sesuai. Silakan coba login dengan peran yang benar.",
    );
  }

  // Verify password
  const isValidPassword = await verifyPassword(
    input.password,
    employee.passwordHash,
  );
  if (!isValidPassword) {
    recordFailedAttempt(sanitizedIdentifier);
    throw new Error("Email/NIP atau password tidak valid");
  }

  // Reset failed attempts on successful login
  loginAttempts.delete(sanitizedIdentifier);

  // Generate token
  const token = generateToken({
    id: employee.id,
    email: employee.email,
    role: employee.role as "admin" | "karyawan",
  });

  return {
    user: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      nip: employee.nip,
      jabatan: employee.jabatan?.kode ?? null,
    },
    token,
  };
}

/**
 * Get user by ID (for session verification)
 */
export async function getUserById(id: string) {
  const db = getDb();
  const employee = await db.employees.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      nip: true,
      isActive: true,
      jabatan: {
        select: {
          kode: true,
          nama: true,
        },
      },
    },
  });

  if (!employee) {
    return null;
  }

  return {
    ...employee,
    jabatan: employee.jabatan?.nama ?? null,
  };
}

/**
 * Change password for authenticated user
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const db = getDb();
  const employee = await db.employees.findUnique({
    where: { id: userId },
  });

  if (!employee) {
    throw new Error("Pengguna tidak ditemukan");
  }

  // Verify current password
  const isValidPassword = await verifyPassword(
    currentPassword,
    employee.passwordHash,
  );
  if (!isValidPassword) {
    throw new Error("Password lama tidak valid");
  }

  // Hash new password
  const { hashPassword } = await import("@/lib/auth");
  const newPasswordHash = await hashPassword(newPassword);

  // Update password
  await db.employees.update({
    where: { id: userId },
    data: { passwordHash: newPasswordHash },
  });

  return true;
}

/**
 * Get current user profile
 */
export async function getCurrentUserProfile(userId: string) {
  const db = getDb();
  const employee = await db.employees.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      nip: true,
      jabatan: { select: { kode: true, nama: true } },
      telepon: true,
      jenisKelamin: true,
      tempatLahir: true,
      tanggalLahir: true,
      agama: true,
      alamat: true,
      avatarColor: true,
      fotoUrl: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!employee) {
    return null;
  }

  return {
    ...employee,
    jabatan: employee.jabatan?.nama ?? null,
  };
}

/**
 * Update current user profile
 */
export async function updateCurrentUserProfile(userId: string, input: {
  name?: string;
  email?: string;
  telepon?: string | null;
  tempatLahir?: string | null;
  tanggalLahir?: string | null;
  alamat?: string | null;
  fotoUrl?: string | null;
}) {
  const updateData: Record<string, unknown> = {};
  if (input.name !== undefined) updateData.name = input.name;
  if (input.email !== undefined) updateData.email = input.email;
  if (input.telepon !== undefined) updateData.telepon = input.telepon || null;
  if (input.tempatLahir !== undefined) updateData.tempatLahir = input.tempatLahir || null;
  if (input.tanggalLahir !== undefined) {
    updateData.tanggalLahir = input.tanggalLahir ? new Date(input.tanggalLahir) : null;
  }
  if (input.alamat !== undefined) updateData.alamat = input.alamat || null;
  if (input.fotoUrl !== undefined) updateData.fotoUrl = input.fotoUrl || null;

  const db = getDb();
  const employee = await db.employees.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      nip: true,
      jabatan: { select: { kode: true, nama: true } },
      telepon: true,
      jenisKelamin: true,
      tempatLahir: true,
      tanggalLahir: true,
      agama: true,
      alamat: true,
      avatarColor: true,
      fotoUrl: true,
      isActive: true,
    },
  });

  return {
    ...employee,
    jabatan: employee.jabatan?.nama ?? null,
  };
}

/**
 * Record a failed login attempt
 */
function recordFailedAttempt(identifier: string) {
  const existingAttempts = loginAttempts.get(identifier);
  const newCount = (existingAttempts?.count || 0) + 1;
  loginAttempts.set(identifier, {
    count: newCount,
    lastAttempt: Date.now(),
  });
}

/**
 * Clear login attempts (for testing/admin use)
 */
export function clearLoginAttempts(identifier: string) {
  loginAttempts.delete(identifier);
}

/**
 * Get current user (alias for getUserById for consistency)
 */
export async function getCurrentUser(id: string) {
  return await getUserById(id);
}
