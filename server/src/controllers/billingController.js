import { Billing } from '../models/Billing.js';
import { WorkOrder } from '../models/WorkOrder.js';
import { Subdivision } from '../models/Subdivision.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { calculateServerBillingBreakdown } from '../utils/billingCalculator.js';

const BILL_APPROVAL_ROLES = ['Admin', 'Executive Engineer', 'Divisional Accountant'];

export const getBillingList = async (req, res, next) => {
  try {
    const {
      search,
      status,
      billType,
      subdivision,
      financialYear,
      page = 1,
      limit = 20,
      sort = '-createdAt',
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { workOrderNumber: { $regex: search, $options: 'i' } },
        { contractorName: { $regex: search, $options: 'i' } },
        { tenderNumber: { $regex: search, $options: 'i' } },
      ];
    }

    if (status && status !== 'ALL') {
      query.status = status;
    }
    if (billType && billType !== 'ALL') {
      query.billType = billType;
    }
    if (subdivision && subdivision !== 'ALL') {
      query.subdivision = subdivision;
    }
    if (financialYear && financialYear !== 'ALL') {
      query.financialYear = financialYear;
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const total = await Billing.countDocuments(query);
    const data = await Billing.find(query)
      .populate('workOrder', 'workOrderNumber tenderNumber workOrderAmount')
      .populate('subdivision', 'name code')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit, 10));

    // Summary aggregates
    const summary = await Billing.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalGrossAmount: { $sum: '$totalAmount' },
          totalDeductions: { $sum: '$totalDeductions' },
          totalNetPayable: { $sum: '$netPayable' },
        },
      },
    ]);

    const aggregateMeta = summary[0] || {
      totalGrossAmount: 0,
      totalDeductions: 0,
      totalNetPayable: 0,
    };

    return successResponse(res, data, 'Billing records retrieved successfully', 200, {
      total,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)),
      summary: aggregateMeta,
    });
  } catch (err) {
    next(err);
  }
};

export const getBillingById = async (req, res, next) => {
  try {
    const bill = await Billing.findById(req.params.id)
      .populate('workOrder')
      .populate('subdivision');

    if (!bill) {
      return errorResponse(res, 'Billing record not found', 404, 'NotFound');
    }
    return successResponse(res, bill, 'Billing record retrieved successfully');
  } catch (err) {
    next(err);
  }
};

export const createBilling = async (req, res, next) => {
  try {
    if (req.body.status === 'Passed' && !BILL_APPROVAL_ROLES.includes(req.user?.role)) {
      return errorResponse(
        res,
        'Insufficient permissions to pass bills for payment.',
        403,
        'Forbidden'
      );
    }

    const existing = await Billing.findOne({ invoiceNumber: req.body.invoiceNumber });
    if (existing) {
      return errorResponse(
        res,
        `Invoice Number "${req.body.invoiceNumber}" already exists.`,
        409,
        'DuplicateInvoiceNumber'
      );
    }

    // Verify related work order exists
    const wo = await WorkOrder.findById(req.body.workOrder);
    if (!wo) {
      return errorResponse(res, 'Specified Work Order does not exist.', 400, 'InvalidWorkOrder');
    }

    const effectiveCompletion = req.body.completionDate ?? req.body.dateOfCompletion ?? null;
    const effectiveHandover = req.body.handoverDate ?? req.body.dateOfHandover ?? null;
    if (effectiveCompletion && effectiveHandover && new Date(effectiveHandover) < new Date(effectiveCompletion)) {
      return errorResponse(res, 'Handover date cannot be earlier than Completion date.', 400, 'ValidationError');
    }

    let resolvedSubId = req.body.subdivision !== undefined ? req.body.subdivision : wo.subdivision;
    let resolvedSubName = req.body.subdivisionName || wo.subdivisionName || '';
    if (resolvedSubId) {
      const subDoc = await Subdivision.findById(resolvedSubId);
      if (subDoc) resolvedSubName = subDoc.name;
    }

    // Authoritatively calculate GST, statutory deductions, and Net Payable server-side
    const computed = calculateServerBillingBreakdown(
      req.body.amount,
      req.body.gstRate,
      req.body.deductions || {}
    );

    const payload = {
      ...req.body,
      workOrderNumber: wo.workOrderNumber,
      tenderNumber: req.body.tenderNumber || wo.tenderNumber,
      contractorName: req.body.contractorName || wo.contractorName,
      subdivision: resolvedSubId,
      subdivisionName: resolvedSubName,
      financialYear: req.body.financialYear || wo.financialYear,
      completionDate: effectiveCompletion,
      dateOfCompletion: effectiveCompletion,
      handoverDate: effectiveHandover,
      dateOfHandover: effectiveHandover,
      ...computed,
    };

    const bill = await Billing.create(payload);
    return successResponse(res, bill, 'Billing voucher recorded successfully', 201);
  } catch (err) {
    next(err);
  }
};

export const updateBilling = async (req, res, next) => {
  try {
    if (req.body.status === 'Passed' && !BILL_APPROVAL_ROLES.includes(req.user?.role)) {
      return errorResponse(
        res,
        'Insufficient permissions to pass bills for payment.',
        403,
        'Forbidden'
      );
    }

    const current = await Billing.findById(req.params.id);
    if (!current) {
      return errorResponse(res, 'Billing record not found', 404, 'NotFound');
    }

    if (req.body.invoiceNumber) {
      const existing = await Billing.findOne({
        invoiceNumber: req.body.invoiceNumber,
        _id: { $ne: req.params.id },
      });
      if (existing) {
        return errorResponse(
          res,
          `Invoice Number "${req.body.invoiceNumber}" is already in use by another voucher.`,
          409,
          'DuplicateInvoiceNumber'
        );
      }
    }

    let payload = { ...req.body };

    if (payload.workOrder) {
      const wo = await WorkOrder.findById(payload.workOrder);
      if (!wo) {
        return errorResponse(res, 'Specified Work Order does not exist.', 400, 'InvalidWorkOrder');
      }
      payload.workOrderNumber = wo.workOrderNumber;
      payload.tenderNumber = payload.tenderNumber || wo.tenderNumber;
      payload.contractorName = payload.contractorName || wo.contractorName;
      if (!payload.financialYear) payload.financialYear = wo.financialYear;
    }

    if (payload.subdivision) {
      const subDoc = await Subdivision.findById(payload.subdivision);
      if (subDoc) payload.subdivisionName = subDoc.name;
    }

    const effectiveCompletion =
      payload.completionDate !== undefined
        ? payload.completionDate
        : payload.dateOfCompletion !== undefined
        ? payload.dateOfCompletion
        : current.completionDate;
    const effectiveHandover =
      payload.handoverDate !== undefined
        ? payload.handoverDate
        : payload.dateOfHandover !== undefined
        ? payload.dateOfHandover
        : current.handoverDate;

    if (effectiveCompletion && effectiveHandover && new Date(effectiveHandover) < new Date(effectiveCompletion)) {
      return errorResponse(res, 'Handover date cannot be earlier than Completion date.', 400, 'ValidationError');
    }

    payload.completionDate = effectiveCompletion;
    payload.dateOfCompletion = effectiveCompletion;
    payload.handoverDate = effectiveHandover;
    payload.dateOfHandover = effectiveHandover;

    // Always recalculate financial totals from trusted base + rate + deductions
    const mergedAmount = req.body.amount !== undefined ? req.body.amount : current.amount;
    const mergedGstRate = req.body.gstRate !== undefined ? req.body.gstRate : current.gstRate;
    const mergedDeductions = {
      ...(current.deductions?.toObject ? current.deductions.toObject() : current.deductions || {}),
      ...(req.body.deductions || {}),
    };

    const computed = calculateServerBillingBreakdown(mergedAmount, mergedGstRate, mergedDeductions);
    payload = {
      ...payload,
      ...computed,
    };

    const bill = await Billing.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    })
      .populate('workOrder', 'workOrderNumber tenderNumber')
      .populate('subdivision', 'name code');

    return successResponse(res, bill, 'Billing voucher updated successfully');
  } catch (err) {
    next(err);
  }
};

export const deleteBilling = async (req, res, next) => {
  try {
    const bill = await Billing.findByIdAndDelete(req.params.id);
    if (!bill) {
      return errorResponse(res, 'Billing record not found', 404, 'NotFound');
    }
    return successResponse(res, null, `Invoice ${bill.invoiceNumber} deleted successfully`);
  } catch (err) {
    next(err);
  }
};
