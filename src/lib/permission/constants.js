export const PERMISSION = Object.freeze({
  READ: 'READ',
  ABOUT_WRITE: 'ABOUT_WRITE',
  ASSETS_WRITE: 'ASSETS_WRITE',
  GLOBUS_READ: 'GLOBUS_READ',
  GLOBUS_WRITE: 'GLOBUS_WRITE',
  SOURCE_ADMIN: 'SOURCE_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
});

export const GLOBAL_SOURCE = 'bcrf-global';

export const GROUP_PERMISSION_OPTIONS = [
  { key: PERMISSION.ABOUT_WRITE, label: 'Edit About page' },
  { key: PERMISSION.ASSETS_WRITE, label: 'Manage assets' },
  { key: PERMISSION.GLOBUS_READ, label: 'Read Globus data' },
  { key: PERMISSION.GLOBUS_WRITE, label: 'Write Globus data' },
];
