// Vitest globals available via globals: true in vitest.config.ts
// No explicit imports from 'vitest' to avoid Node v24 / vitest 5.x compatibility issues

// Hoisted mock store for Prisma client – survives getDb() cache() calls between tests
const employees = {
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
};

// Mock factories return spy instances we keep references to so we can configure them per-test
const verifyPasswordMock = vi.fn();
const generateTokenMock = vi.fn();
const hashPasswordMock = vi.fn();

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({ employees })),
}));

vi.mock('@/lib/auth', () => ({
  verifyPassword: verifyPasswordMock,
  generateToken: generateTokenMock,
  hashPassword: hashPasswordMock,
}));

let login, getUserById, changePassword, clearLoginAttempts;

beforeAll(async () => {
  const mod = await import('./auth.service');
  login = mod.login;
  getUserById = mod.getUserById;
  changePassword = mod.changePassword;
  clearLoginAttempts = mod.clearLoginAttempts;
});

describe('Auth Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearLoginAttempts('test@example.com');
    clearLoginAttempts('12345');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('should authenticate user with valid credentials', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'admin',
        passwordHash: 'hashedPassword',
        isActive: true,
        nip: 'ADMIN-001',
        jabatan: { kode: 'ADM', nama: 'Administrator' },
      };

      employees.findFirst.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(true);
      generateTokenMock.mockReturnValue('mock-token');

      const result = await login({
        identifier: 'admin@example.com',
        password: 'password123',
        rememberMe: false,
      });

      expect(result.user.id).toBe('emp-1');
      expect(result.user.role).toBe('admin');
      expect(result.token).toBe('mock-token');
    });

    it('should reject login with invalid password', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'user@example.com',
        name: 'User',
        role: 'karyawan',
        passwordHash: 'hashedPassword',
        isActive: true,
        nip: 'YAM-001',
        jabatan: { kode: 'STF', nama: 'Staf Program' },
      };

      employees.findFirst.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(false);

      await expect(
        login({ identifier: 'user@example.com', password: 'wrongpassword', rememberMe: false })
      ).rejects.toThrow('Email/NIP atau password tidak valid');
    });

    it('should reject login for inactive user', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'inactive@example.com',
        name: 'Inactive User',
        role: 'karyawan',
        passwordHash: 'hashedPassword',
        isActive: false,
        nip: 'YAM-002',
        jabatan: { kode: 'STF', nama: 'Staf Program' },
      };

      employees.findFirst.mockResolvedValue(mockEmployee);

      await expect(
        login({ identifier: 'inactive@example.com', password: 'password123', rememberMe: false })
      ).rejects.toThrow('Akun tidak aktif. Mohon hubungi admin.');
    });

    it('should reject login when user not found', async () => {
      employees.findFirst.mockResolvedValue(null);

      await expect(
        login({ identifier: 'nonexistent@example.com', password: 'password123', rememberMe: false })
      ).rejects.toThrow('Email/NIP atau password tidak valid');
    });

    it('should lock account after 5 failed attempts', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'karyawan',
        passwordHash: 'hashedPassword',
        isActive: true,
        nip: 'YAM-003',
        jabatan: { kode: 'STF', nama: 'Staf Program' },
      };

      employees.findFirst.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(false);

      // Exhaust 5 failed attempts
      for (let i = 0; i < 5; i++) {
        try {
          await login({ identifier: 'test@example.com', password: 'wrongpassword', rememberMe: false });
        } catch {}
      }

      // Now correct password but account locked
      verifyPasswordMock.mockResolvedValue(true);

      await expect(
        login({ identifier: 'test@example.com', password: 'correctpassword', rememberMe: false })
      ).rejects.toThrow('Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.');
    });

    it('should allow NIP login for employees', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'user@example.com',
        name: 'User',
        role: 'karyawan',
        passwordHash: 'hashedPassword',
        isActive: true,
        nip: 'YAM-001',
        jabatan: { kode: 'STF', nama: 'Staf Program' },
      };

      employees.findFirst.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(true);
      generateTokenMock.mockReturnValue('mock-token');

      const result = await login({ identifier: 'YAM-001', password: 'password123', rememberMe: false });
      expect(result.user.id).toBe('emp-1');
    });
  });

  describe('getUserById', () => {
    it('should return user if found', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'user@example.com',
        name: 'User',
        role: 'karyawan',
        isActive: true,
      };

      employees.findUnique.mockResolvedValue(mockEmployee);

      const result = await getUserById('emp-1');
      expect(result.id).toBe('emp-1');
      expect(result.email).toBe('user@example.com');
      expect(result.role).toBe('karyawan');
      expect(result.isActive).toBe(true);
      expect(result.jabatan).toBeNull();
    });

    it('should return null if user not found', async () => {
      employees.findUnique.mockResolvedValue(null);

      const result = await getUserById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const mockEmployee = {
        id: 'emp-1',
        passwordHash: 'oldHash',
      };

      employees.findUnique.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(true);
      hashPasswordMock.mockResolvedValue('newHash');
      employees.update.mockResolvedValue({} as any);

      await changePassword('emp-1', 'oldpassword', 'newpassword');

      expect(employees.update).toHaveBeenCalledWith({
        where: { id: 'emp-1' },
        data: { passwordHash: 'newHash' },
      });
    });

    it('should reject if current password is wrong', async () => {
      const mockEmployee = {
        id: 'emp-1',
        passwordHash: 'oldHash',
      };

      employees.findUnique.mockResolvedValue(mockEmployee);
      verifyPasswordMock.mockResolvedValue(false);

      await expect(changePassword('emp-1', 'wrongpassword', 'newpassword')).rejects.toThrow(
        'Password lama tidak valid'
      );
    });
  });
});
