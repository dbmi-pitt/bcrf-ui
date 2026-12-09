'use server';

import { updatePuckData as updatePuckDataInDb } from '@/lib/database/puckdata';
import { PERMISSION } from '@/lib/permission/constants';
import { hasCurrentUserPermission } from '@/lib/permission/services';
import { puckDataSchema } from '@/lib/puck/schema';
import { sourceIdSchema } from '@/lib/validation';
import log from 'xac-loglevel';

/**
 * Update the puck data for a given source.
 *
 * @param {string} sourceId - the source identifier.
 * @param {Object} data - the data to update.
 *
 * @returns {Promise<{ success: boolean, error?: string }>} - the result of the update operation.
 */
export const updatePuckData = async (sourceId, data) => {
  const parsedSourceId = sourceIdSchema.safeParse(sourceId);
  if (!parsedSourceId.success) {
    return { success: false, error: 'Invalid source' };
  }
  const source = parsedSourceId.data;

  const authorized = await hasCurrentUserPermission(
    source,
    PERMISSION.ABOUT_WRITE,
  );
  if (!authorized) {
    log.error(`User does not have permission to save puckdata for ${source}`);
    return { success: false, error: 'User does not have permission to edit' };
  }

  const parsedData = puckDataSchema.safeParse(data);
  if (!parsedData.success) {
    log.warn(`Invalid puckdata submitted for ${source}`);
    return { success: false, error: 'The page content is invalid' };
  }

  try {
    const result = await updatePuckDataInDb(source, parsedData.data);
    if (result < 1) {
      throw new Error(`No rows updated for puckdata with sourceId ${source}`);
    }
    return { success: true };
  } catch (error) {
    log.error(`Error updating puckdata for ${source}:`, error);
    return { success: false, error: 'Error while updating configuration' };
  }
};
