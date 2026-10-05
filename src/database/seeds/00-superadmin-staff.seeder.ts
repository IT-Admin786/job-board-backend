import argon2 from 'argon2';
import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { ADMIN_STAFF_ROLE_NAME } from '@/admin-auth/types';
import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffEntity } from '@/auth/staffs/entity';

const SUPERADMIN_EMAIL = (
  process.env.SEED_SUPERADMIN_EMAIL ?? 'superadmin@example.com'
).toLowerCase();
const SUPERADMIN_PASSWORD =
  process.env.SEED_SUPERADMIN_PASSWORD ?? 'SuperAdmin@12345';

/**
 * Creates the system-defined admin staff role and a single superadmin staff
 * account assigned to it. The role uses ADMIN_STAFF_ROLE_NAME so the account
 * passes AdminAuthService.login and AdminGuard.
 * Re-runnable: reuses the role and skips the staff if the email already exists.
 */
export class SuperadminStaffSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const staffRoleRepository = dataSource.getRepository(StaffRoleEntity);
    const staffRepository = dataSource.getRepository(StaffEntity);

    let staffRole = await staffRoleRepository.findOne({
      where: { name: ADMIN_STAFF_ROLE_NAME },
    });

    if (!staffRole) {
      staffRole = await staffRoleRepository.save(
        staffRoleRepository.create({
          name: ADMIN_STAFF_ROLE_NAME,
          description: 'Superadmin with full access to the admin portal',
          priority: 0,
          isSystemDefined: true,
        }),
      );
    }

    const existingStaff = await staffRepository.findOne({
      where: { email: SUPERADMIN_EMAIL },
    });

    if (existingStaff) {
      return;
    }

    await staffRepository.save(
      staffRepository.create({
        staffRoleId: staffRole.staffRoleId,
        firstName: 'Super',
        lastName: 'Admin',
        email: SUPERADMIN_EMAIL,
        passwordHash: await argon2.hash(SUPERADMIN_PASSWORD),
      }),
    );
  }
}
