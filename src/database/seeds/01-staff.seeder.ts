import argon2 from 'argon2';
import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { STAFF_ROLES, STAFFS } from '@/database/data/staff.data';
import {
  daysFromNow,
  DEMO_STAFF_PASSWORD,
} from '@/database/utils/seed-helpers';

/**
 * Creates the admin portal team: staff roles beyond the superadmin "admin"
 * role and one staff account per person in STAFFS (one deactivated).
 * Re-runnable: reuses roles by name and skips staff whose email exists.
 */
export class StaffSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const staffRoleRepository = dataSource.getRepository(StaffRoleEntity);
    const staffRepository = dataSource.getRepository(StaffEntity);
    const staffRoleIdByName = new Map<string, string>();

    for (const roleSeed of STAFF_ROLES) {
      const role =
        (await staffRoleRepository.findOne({
          where: { name: roleSeed.name },
        })) ??
        (await staffRoleRepository.save(
          staffRoleRepository.create({ ...roleSeed, isSystemDefined: false }),
        ));

      staffRoleIdByName.set(roleSeed.name, role.staffRoleId);
    }

    const passwordHash = await argon2.hash(DEMO_STAFF_PASSWORD);

    for (const staffSeed of STAFFS) {
      const existingStaff = await staffRepository.findOne({
        where: { email: staffSeed.email },
      });

      if (existingStaff) {
        continue;
      }

      await staffRepository.save(
        staffRepository.create({
          staffRoleId: staffRoleIdByName.get(staffSeed.staffRole),
          firstName: staffSeed.firstName,
          lastName: staffSeed.lastName,
          email: staffSeed.email,
          profileUrl: staffSeed.profileUrl,
          passwordHash,
          deactivatedAt: staffSeed.deactivated ? daysFromNow(-20) : null,
        }),
      );
    }
  }
}
