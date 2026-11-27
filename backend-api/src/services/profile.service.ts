import fs from 'fs';
import path from 'path';
import { Prisma, TravelStyle, BudgetRange, TransportType } from '@prisma/client';
import prisma from '../prisma';

// ─── Allowed values ────────────────────────────────────────────────────────────

const ALLOWED_INTERESTS = new Set([
  'BEACH', 'MOUNTAIN', 'FOOD', 'CULTURE', 'RESORT',
  'ENTERTAINMENT', 'PHOTOGRAPHY', 'ADVENTURE',
]);
const ALLOWED_REGIONS = new Set(['NORTH', 'CENTRAL', 'SOUTH']);
const TRAVEL_STYLES = new Set<string>(Object.values(TravelStyle));
const BUDGET_RANGES = new Set<string>(Object.values(BudgetRange));
const TRANSPORT_TYPES = new Set<string>(Object.values(TransportType));

export const UPLOADS_ROOT = path.join(process.cwd(), 'uploads');
const AVATAR_DIR = path.join(UPLOADS_ROOT, 'avatars');
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

// ─── Helpers ───────────────────────────────────────────────────────────────────

function badRequest(message: string) {
  const err: any = new Error(message);
  err.status = 400;
  return err;
}

function sanitize(user: any) {
  if (!user) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash: _ph, ...safe } = user;
  return safe;
}

function optionalText(value: unknown, field: string, max: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') throw badRequest(`${field} không hợp lệ`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`${field} không được vượt quá ${max} ký tự`);
  return trimmed === '' ? null : trimmed;
}

/** Detect image type from magic bytes so the declared Content-Type cannot be spoofed. */
function detectImageExt(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

function isManagedAvatar(url: string | null | undefined) {
  return !!url && url.startsWith('/uploads/avatars/');
}

// ─── Service ───────────────────────────────────────────────────────────────────

class ProfileService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.status = 404;
      throw err;
    }
    return sanitize(user);
  }

  async updateProfile(userId: string, input: Record<string, unknown>) {
    const data: Prisma.UserUpdateInput = {};

    const fullName = optionalText(input.full_name, 'Họ và tên', 100);
    if (fullName !== undefined) {
      if (fullName === null) throw badRequest('Họ và tên không được để trống');
      data.fullName = fullName;
    }

    const phone = optionalText(input.phone, 'Số điện thoại', 20);
    if (phone !== undefined) {
      if (phone !== null && !/^\+?[0-9 .\-()]{8,20}$/.test(phone)) {
        throw badRequest('Số điện thoại không hợp lệ');
      }
      data.phone = phone;
    }

    const country = optionalText(input.country, 'Quốc gia', 80);
    if (country !== undefined) data.country = country;
    const province = optionalText(input.province, 'Tỉnh/thành phố', 80);
    if (province !== undefined) data.province = province;
    const bio = optionalText(input.bio, 'Giới thiệu bản thân', 500);
    if (bio !== undefined) data.bio = bio;

    // avatar_url may only be cleared here; new avatars go through uploadAvatar().
    if (input.avatar_url !== undefined) {
      if (input.avatar_url === null || input.avatar_url === '') {
        data.avatarUrl = null;
      } else if (typeof input.avatar_url === 'string' && /^https?:\/\/\S+$/.test(input.avatar_url.trim()) && input.avatar_url.length <= 500) {
        data.avatarUrl = input.avatar_url.trim();
      } else if (typeof input.avatar_url === 'string' && isManagedAvatar(input.avatar_url)) {
        // allow echoing back an already uploaded path
      } else {
        throw badRequest('Ảnh đại diện không hợp lệ');
      }
    }

    if (Object.keys(data).length === 0) throw badRequest('Không có thông tin nào để cập nhật');

    const user = await prisma.user.update({ where: { id: userId }, data });
    return sanitize(user);
  }

  async uploadAvatar(userId: string, body: unknown) {
    if (!Buffer.isBuffer(body) || body.length === 0) {
      const err: any = new Error('Ảnh phải ở định dạng PNG, JPG hoặc WEBP');
      err.status = 415;
      throw err;
    }
    if (body.length > AVATAR_MAX_BYTES) {
      const err: any = new Error('Ảnh không được vượt quá 2MB');
      err.status = 413;
      throw err;
    }
    const ext = detectImageExt(body);
    if (!ext) throw badRequest('Tệp không phải ảnh PNG, JPG hoặc WEBP hợp lệ');

    const current = await prisma.user.findUnique({ where: { id: userId }, select: { avatarUrl: true } });

    await fs.promises.mkdir(AVATAR_DIR, { recursive: true });
    const fileName = `${userId}-${Date.now()}.${ext}`;
    await fs.promises.writeFile(path.join(AVATAR_DIR, fileName), body);

    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: `/uploads/avatars/${fileName}` },
    });

    // Remove the previous managed avatar (only files that live in our avatar dir).
    if (isManagedAvatar(current?.avatarUrl)) {
      const old = path.join(AVATAR_DIR, path.basename(current!.avatarUrl!));
      fs.promises.unlink(old).catch(() => undefined);
    }
    return sanitize(user);
  }

  async updatePreferences(userId: string, input: Record<string, any>) {
    const data: Prisma.UserUpdateInput = {};

    if (input.travel_style !== undefined) {
      if (input.travel_style !== null && !TRAVEL_STYLES.has(input.travel_style)) {
        throw badRequest(`travel_style không hợp lệ. Cho phép: ${[...TRAVEL_STYLES].join(', ')}`);
      }
      data.travelStyle = input.travel_style ?? null;
    }
    if (input.preferred_budget !== undefined) {
      if (input.preferred_budget !== null && !BUDGET_RANGES.has(input.preferred_budget)) {
        throw badRequest(`preferred_budget không hợp lệ. Cho phép: ${[...BUDGET_RANGES].join(', ')}`);
      }
      data.preferredBudget = input.preferred_budget ?? null;
    }
    if (input.preferred_transport !== undefined) {
      if (input.preferred_transport !== null && !TRANSPORT_TYPES.has(input.preferred_transport)) {
        throw badRequest(`preferred_transport không hợp lệ. Cho phép: ${[...TRANSPORT_TYPES].join(', ')}`);
      }
      data.preferredTransport = input.preferred_transport ?? null;
    }

    if (input.interests !== undefined) {
      if (!Array.isArray(input.interests)) throw badRequest('interests phải là một mảng');
      const invalid = input.interests.find((v: unknown) => typeof v !== 'string' || !ALLOWED_INTERESTS.has(v));
      if (invalid !== undefined) throw badRequest(`Sở thích không hợp lệ: ${String(invalid)}`);
      data.interests = [...new Set<string>(input.interests)];
    }
    if (input.preferred_regions !== undefined) {
      if (!Array.isArray(input.preferred_regions)) throw badRequest('preferred_regions phải là một mảng');
      const invalid = input.preferred_regions.find((v: unknown) => typeof v !== 'string' || !ALLOWED_REGIONS.has(v));
      if (invalid !== undefined) throw badRequest(`Khu vực không hợp lệ: ${String(invalid)}`);
      data.preferredRegions = [...new Set<string>(input.preferred_regions)];
    }

    if (input.preferred_trip_duration !== undefined) {
      if (input.preferred_trip_duration === null) {
        data.preferredTripDuration = null;
      } else {
        const d = Number(input.preferred_trip_duration);
        if (!Number.isInteger(d) || d < 1 || d > 60) {
          throw badRequest('Thời lượng chuyến đi phải là số nguyên từ 1 đến 60');
        }
        data.preferredTripDuration = d;
      }
    }

    if (Object.keys(data).length === 0) throw badRequest('Không có sở thích nào để cập nhật');

    const user = await prisma.user.update({ where: { id: userId }, data });
    return sanitize(user);
  }
}

export default new ProfileService();
