import 'dotenv/config';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

const BCRYPT_SALT_ROUNDS = 12;

export function normalizeSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function buildFallbackSlug(orgName, email) {
  const base = normalizeSlug(orgName) || 'org';
  const hash = crypto
    .createHash('sha256')
    .update(email)
    .digest('hex')
    .slice(0, 6);
  return `${base.slice(0, 72)}-${hash}`;
}

/**
 * Seeds a PROPERTY_MANAGER linked to an Organization inside a transaction.
 * Supports multiple independent managers and prevents silent reassignment.
 */
export async function seedManagerAccount({
  name = process.env.SEED_MANAGER_NAME?.trim(),
  email = process.env.SEED_MANAGER_EMAIL?.trim().toLowerCase(),
  password = process.env.SEED_MANAGER_PASSWORD,
  phone = process.env.SEED_MANAGER_PHONE?.trim() || null,
  orgName = process.env.SEED_ORG_NAME?.trim(),
  orgSlug = process.env.SEED_ORG_SLUG?.trim(),
} = {}) {
  const cleanName = name?.trim();
  const cleanEmail = email?.trim().toLowerCase();
  const cleanPhone = phone?.trim() || null;

  if (!cleanName || !cleanEmail || !password) {
    throw new Error(
      'Missing required fields: SEED_MANAGER_NAME, SEED_MANAGER_EMAIL, SEED_MANAGER_PASSWORD'
    );
  }

  if (password.length < 8) {
    throw new Error('SEED_MANAGER_PASSWORD must be at least 8 characters long');
  }

  const resolvedOrgName = orgName?.trim() || `${cleanName} Organization`;
  const explicitSlug = orgSlug ? normalizeSlug(orgSlug) : '';
  if (orgSlug && !explicitSlug) {
    throw new Error('SEED_ORG_SLUG must contain alphanumeric characters');
  }
  const resolvedSlug =
    explicitSlug || buildFallbackSlug(resolvedOrgName, cleanEmail);

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  return prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { email: cleanEmail },
      select: {
        ...SAFE_USER_SELECT,
        organization: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (existingUser) {
      if (existingUser.role !== 'PROPERTY_MANAGER') {
        throw new Error(
          `User ${cleanEmail} already exists with non-manager role ${existingUser.role}`
        );
      }

      if (!existingUser.organizationId || !existingUser.organization) {
        throw new Error(
          `Existing manager ${cleanEmail} is not linked to an Organization`
        );
      }

      if (explicitSlug && existingUser.organization.slug !== explicitSlug) {
        throw new Error(
          `Manager ${cleanEmail} already belongs to organization "${existingUser.organization.slug}" and cannot be reassigned to "${explicitSlug}"`
        );
      }

      return {
        created: false,
        manager: existingUser,
        organization: existingUser.organization,
      };
    }

    let organization = await tx.organization.findUnique({
      where: { slug: resolvedSlug },
      select: { id: true, name: true, slug: true },
    });

    if (!organization) {
      organization = await tx.organization.create({
        data: {
          name: resolvedOrgName,
          slug: resolvedSlug,
        },
        select: { id: true, name: true, slug: true },
      });
    } else if (!explicitSlug) {
      throw new Error(
        `Fallback organization slug "${resolvedSlug}" unexpectedly collided; provide SEED_ORG_SLUG explicitly`
      );
    }

    const manager = await tx.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        phone: cleanPhone,
        role: 'PROPERTY_MANAGER',
        organizationId: organization.id,
      },
      select: SAFE_USER_SELECT,
    });

    return {
      created: true,
      manager,
      organization,
    };
  });
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  try {
    const res = await seedManagerAccount();
    if (res.created) {
      console.log(
        `[Seed Manager] Created PROPERTY_MANAGER ${res.manager.email} (${res.manager.id}) in organization "${res.organization.name}" (${res.organization.slug})`
      );
    } else {
      console.log(
        `[Seed Manager] Manager ${res.manager.email} already exists in organization "${res.organization.slug}". Skipping.`
      );
    }
  } catch (err) {
    console.error('[Seed Manager] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
