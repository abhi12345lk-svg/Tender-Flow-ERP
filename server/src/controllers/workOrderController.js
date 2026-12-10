import { WorkOrder } from '../models/WorkOrder.js';
import { Billing } from '../models/Billing.js';
import { Agreement } from '../models/Agreement.js';
import { FmdSd } from '../models/FmdSd.js';
import { Subdivision } from '../models/Subdivision.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const getWorkOrders = async (req, res, next) => {
  try {
    const {
      search,
      status,
      financialYear,
      subdivision,
      page = 1,
      limit = 20,
      sort = '-createdAt',
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { workOrderNumber: { $regex: search, $options: 'i' } },
        { tenderNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { contractorName: { $regex: search, $options: 'i' } },
        { td: { $regex: search, $options: 'i' } },
        { estimateNumber: { $regex: search, $options: 'i' } },
      ];
    }

    if (status && status !== 'ALL') {
      query.status = status;
    }
    if (financialYear && financialYear !== 'ALL') {
      query.financialYear = financialYear;
    }
    if (subdivision && subdivision !== 'ALL') {
      query.subdivision = subdivision;
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const total = await WorkOrder.countDocuments(query);
    const data = await WorkOrder.find(query)
      .populate('subdivision', 'name code')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit, 10));

    return successResponse(res, data, 'Work orders retrieved successfully', 200, {
      total,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)),
    });
  } catch (err) {
    next(err);
  }
};

export const getWorkOrderById = async (req, res, next) => {
  try {
    const wo = await WorkOrder.findById(req.params.id).populate('subdivision', 'name code inCharge');
    if (!wo) {
      return errorResponse(res, 'Work Order record not found', 404, 'NotFound');
    }

    // Retrieve all related government records for complete detail view
    const [agreements, billingRecords, fmdRecords] = await Promise.all([
      Agreement.find({ workOrder: wo._id }).select('agreementNumber templateType agreementDate status stampDutyAmount'),
      Billing.find({ workOrder: wo._id }).select('invoiceNumber invoiceDate amount gstAmount totalAmount totalDeductions netPayable status'),
      FmdSd.find({ workOrder: wo._id }).select('tenderNumber fmdStatus sdAmount emdAmount instrumentType bankName validityDate'),
    ]);

    const totalBilled = billingRecords.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const totalNetDisbursed = billingRecords.reduce((acc, b) => acc + (b.netPayable || 0), 0);
    const summaryData = {
      totalWorkOrderAmount: wo.workOrderAmount,
      totalBilled,
      totalNetDisbursed,
      remainingAmount: Math.max(0, wo.workOrderAmount - totalBilled),
      billingProgressPercent: wo.workOrderAmount > 0 ? Math.min(100, Math.round((totalBilled / wo.workOrderAmount) * 100)) : 0,
      agreementsCount: agreements.length,
      billingRecordsCount: billingRecords.length,
      fmdRecordsCount: fmdRecords.length,
    };

    return successResponse(
      res,
      {
        ...wo.toObject(),
        agreements,
        billingRecords,
        fmdRecords,
        summary: summaryData,
        related: {
          agreements,
          billingRecords,
          fmdRecords,
          summary: summaryData,
        },
      },
      'Work Order retrieved successfully'
    );
  } catch (err) {
    next(err);
  }
};

export const createWorkOrder = async (req, res, next) => {
  try {
    const existing = await WorkOrder.findOne({ workOrderNumber: req.body.workOrderNumber });
    if (existing) {
      return errorResponse(
        res,
        `Work Order Number "${req.body.workOrderNumber}" already exists in the system.`,
        409,
        'DuplicateWorkOrderNumber'
      );
    }

    const payload = { ...req.body };
    if (payload.subdivision) {
      const subDoc = await Subdivision.findById(payload.subdivision);
      if (subDoc) {
        payload.subdivisionName = subDoc.name;
      }
    }

    // Preserve immutable baseline values on creation
    if (payload.originalSanctionedAmount === undefined || payload.originalSanctionedAmount === null) {
      payload.originalSanctionedAmount = Number(payload.workOrderAmount) || 0;
    }
    if (!payload.originalStipulatedCompletionDate && payload.stipulatedDateOfCompletion) {
      payload.originalStipulatedCompletionDate = payload.stipulatedDateOfCompletion;
    }

    const wo = await WorkOrder.create(payload);
    return successResponse(res, wo, 'Work Order created successfully', 201);
  } catch (err) {
    next(err);
  }
};

export const updateWorkOrder = async (req, res, next) => {
  try {
    const existingWo = await WorkOrder.findById(req.params.id);
    if (!existingWo) {
      return errorResponse(res, 'Work Order record not found', 404, 'NotFound');
    }

    if (req.body.workOrderNumber) {
      const duplicate = await WorkOrder.findOne({
        workOrderNumber: req.body.workOrderNumber,
        _id: { $ne: req.params.id },
      });
      if (duplicate) {
        return errorResponse(
          res,
          `Work Order Number "${req.body.workOrderNumber}" is already in use by another record.`,
          409,
          'DuplicateWorkOrderNumber'
        );
      }
    }

    const payload = { ...req.body };
    if (payload.subdivision) {
      const subDoc = await Subdivision.findById(payload.subdivision);
      if (subDoc) {
        payload.subdivisionName = subDoc.name;
      }
    }

    // Never silently overwrite preserved historical contractual baselines
    payload.originalSanctionedAmount =
      existingWo.originalSanctionedAmount !== null && existingWo.originalSanctionedAmount !== undefined
        ? existingWo.originalSanctionedAmount
        : existingWo.workOrderAmount;
    payload.originalStipulatedCompletionDate =
      existingWo.originalStipulatedCompletionDate || existingWo.stipulatedDateOfCompletion || null;

    const wo = await WorkOrder.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).populate('subdivision', 'name code');

    // Propagate parent reference updates cleanly to child modules
    const childSyncPatch = {
      workOrderNumber: wo.workOrderNumber,
      tenderNumber: wo.tenderNumber,
      contractorName: wo.contractorName,
    };
    await Promise.all([
      Agreement.updateMany({ workOrder: wo._id }, childSyncPatch),
      Billing.updateMany({ workOrder: wo._id }, { ...childSyncPatch, financialYear: wo.financialYear }),
      FmdSd.updateMany({ workOrder: wo._id }, childSyncPatch),
    ]);

    return successResponse(res, wo, 'Work Order updated successfully');
  } catch (err) {
    next(err);
  }
};

export const deleteWorkOrder = async (req, res, next) => {
  try {
    const wo = await WorkOrder.findById(req.params.id);
    if (!wo) {
      return errorResponse(res, 'Work Order record not found', 404, 'NotFound');
    }

    const [associatedBills, associatedAgr, associatedFmd] = await Promise.all([
      Billing.countDocuments({ workOrder: wo._id }),
      Agreement.countDocuments({ workOrder: wo._id }),
      FmdSd.countDocuments({ workOrder: wo._id }),
    ]);

    if (associatedBills > 0 || associatedAgr > 0 || associatedFmd > 0) {
      return errorResponse(
        res,
        `Cannot delete: ${associatedAgr} Agreement(s), ${associatedBills} Bill(s), and ${associatedFmd} FMD/SD record(s) depend on this Work Order.`,
        400,
        'HasAssociatedRecords'
      );
    }

    await WorkOrder.findByIdAndDelete(req.params.id);
    return successResponse(res, null, `Work Order ${wo.workOrderNumber} deleted successfully`);
  } catch (err) {
    next(err);
  }
};
