import { BaseRepository } from './baseRepository.js';
import { db } from '../db/dexieDb.js';

/**
 * Repository for Module 1: Financial Year
 */
export class FinancialYearRepository extends BaseRepository {
  constructor() {
    super(db.financialYears, 'fy');
  }

  /**
   * Get the currently active Financial Year
   */
  async getActive() {
    const all = await this.getAll();
    return all.find((fy) => fy.isCurrent) || all[0] || null;
  }

  /**
   * Mark a specific FY as the active operating year and enforce single Active rule
   */
  async setActive(id) {
    const all = await this.getAll();
    for (const fy of all) {
      const fyId = fy.id || fy._id;
      const isTarget = fyId === id;
      if (isTarget) {
        await this.update(fyId, { isCurrent: true, status: 'Active' });
      } else if (fy.isCurrent || fy.status === 'Active') {
        await this.update(fyId, {
          isCurrent: false,
          status: fy.status === 'Active' ? 'Closed' : fy.status,
        });
      }
    }
    return await this.getById(id);
  }

  /**
   * Find by label (e.g. "2024-2025")
   */
  async getByLabel(label) {
    if (!label) return null;
    return await this.table.where('label').equals(label).first();
  }
}

export const financialYearRepo = new FinancialYearRepository();
