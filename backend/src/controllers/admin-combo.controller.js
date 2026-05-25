import { adminComboService } from '../services/admin-combo.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminComboController = {
  async listCombos(req, res) {
    const data = await adminComboService.listCombos(req.query);
    return sendSuccess(res, data, 'Fetched combos successfully');
  },

  async getComboById(req, res) {
    const data = await adminComboService.getComboById(req.params.comboId);
    return sendSuccess(res, data, 'Fetched combo successfully');
  },

  async createCombo(req, res) {
    const data = await adminComboService.createCombo(req.body);
    return sendSuccess(res, data, 'Created combo successfully', 201);
  },

  async updateCombo(req, res) {
    const data = await adminComboService.updateCombo(req.params.comboId, req.body);
    return sendSuccess(res, data, 'Updated combo successfully');
  },

  async deleteCombo(req, res) {
    const data = await adminComboService.deleteCombo(req.params.comboId);
    return sendSuccess(res, data, 'Deleted combo successfully');
  },
};
