import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../prisma';
import type { User } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';
const JWT_EXPIRES = '7d';
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);

class AuthService {
  async register(email: string, password: string, fullName: string): Promise<Omit<User, 'passwordHash'>> {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      const err: any = new Error('Email already registered');
      err.status = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
      const user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: trimmedName,
        },
      });

      // remove passwordHash before returning
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash: _ph, ...safeUser } = user as any;
      return safeUser;
    } catch (err: any) {
      if (err?.code === 'P2002') {
        const conflictErr: any = new Error('Email already registered');
        conflictErr.status = 409;
        throw conflictErr;
      }
      throw err;
    }
  }

  async login(email: string, password: string): Promise<{ accessToken: string; user: Omit<User, 'passwordHash'> }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user =
      (await prisma.user.findUnique({ where: { email: normalizedEmail } })) ??
      (await prisma.user.findUnique({ where: { email: email.trim() } }));

    if (!user) {
      const err: any = new Error('Invalid credentials');
      err.status = 401;
      throw err;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const err: any = new Error('Invalid credentials');
      err.status = 401;
      throw err;
    }

    const payload = { userId: user.id, role: user.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });

    // sanitize user
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _ph, ...safeUser } = user as any;

    return { accessToken: token, user: safeUser };
  }

  // helper to fetch user by id (without passwordHash)
  async getUserById(id: string): Promise<Omit<User, 'passwordHash'> | null> {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return null;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _ph, ...safeUser } = user as any;
    return safeUser;
  }
}

export default new AuthService();
