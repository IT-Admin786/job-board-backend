import { ILike, type DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { RolePermissionEntity } from '@/auth/role-permissions/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { MasterEntity } from '@/common/masters/entity';
import { MASTERS, ROLES } from '@/database/data/access-control.data';

/**
 * Creates the contact roles (candidate, employer), the permission masters and
 * each role's permissions on those masters.
 * Re-runnable: roles are matched case-insensitively (like RolesRepository),
 * masters by name, permissions by role + master.
 */
export class AccessControlSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const masterRepository = dataSource.getRepository(MasterEntity);
    const roleRepository = dataSource.getRepository(RoleEntity);
    const rolePermissionRepository =
      dataSource.getRepository(RolePermissionEntity);
    const masterIdByName = new Map<string, string>();

    for (const masterSeed of MASTERS) {
      const master =
        (await masterRepository.findOne({
          where: { name: masterSeed.name },
        })) ??
        (await masterRepository.save(masterRepository.create(masterSeed)));

      masterIdByName.set(masterSeed.name, master.masterId);
    }

    for (const roleSeed of ROLES) {
      const role =
        (await roleRepository.findOne({
          where: { name: ILike(roleSeed.name) },
        })) ??
        (await roleRepository.save(
          roleRepository.create({
            name: roleSeed.name,
            description: roleSeed.description,
            priority: roleSeed.priority,
            isSystemDefined: true,
          }),
        ));

      for (const permission of roleSeed.permissions) {
        const masterId = masterIdByName.get(permission.master);

        if (!masterId) {
          continue;
        }

        const existingPermission = await rolePermissionRepository.findOne({
          where: { roleId: role.roleId, masterId },
        });

        if (existingPermission) {
          continue;
        }

        await rolePermissionRepository.save(
          rolePermissionRepository.create({
            roleId: role.roleId,
            masterId,
            canView: permission.canView ?? false,
            canAdd: permission.canAdd ?? false,
            canEdit: permission.canEdit ?? false,
            canDelete: permission.canDelete ?? false,
          }),
        );
      }
    }
  }
}
