/**
 * Server-Side Billing Calculation Engine
 * Mirrors src/services/billing/billingCalculationConfig.js so backend never
 * trusts pre-calculated totals sent by clients.
 */

export const roundToTwo = (val) => {
  const num = Number(val);
  if (Number.isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const safeNonNegative = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  const num = Number(val);
  return Number.isNaN(num) ? fallback : Math.max(0, num);
};

export const SERVER_BILLING_DEFAULTS = {
  gstRate: 18,
  sdRate: 5,
  itTdsRate: 2,
  labourCessRate: 1,
  gstTdsRate: 2,
};

const computeStatutoryItem = (rawValue, isExempt, baseAmount, defaultRate) => {
  if (isExempt) {
    return 0;
  }
  const hasExplicit = rawValue !== undefined && rawValue !== null && rawValue !== '';
  if (hasExplicit) {
    return roundToTwo(safeNonNegative(rawValue, 0));
  }
  return defaultRate > 0 ? roundToTwo((baseAmount * defaultRate) / 100) : 0;
};

export const calculateServerBillingBreakdown = (
  amountInput,
  gstRateInput,
  rawDeductions = {}
) => {
  const baseAmount = roundToTwo(safeNonNegative(amountInput, 0));
  const parsedRate = Number(gstRateInput);
  const isInvalidRate =
    gstRateInput === '' ||
    gstRateInput === null ||
    gstRateInput === undefined ||
    Number.isNaN(parsedRate);
  const gstRate = isInvalidRate ? SERVER_BILLING_DEFAULTS.gstRate : Math.max(0, parsedRate);

  const gstAmount = roundToTwo((baseAmount * gstRate) / 100);
  const cgst = roundToTwo(gstAmount / 2);
  const sgst = roundToTwo(gstAmount / 2);
  const totalAmount = roundToTwo(baseAmount + gstAmount);

  const sdAmountExempt = Boolean(rawDeductions.sdAmountExempt);
  const tdsAmountExempt = Boolean(rawDeductions.tdsAmountExempt);
  const labourCessExempt = Boolean(rawDeductions.labourCessExempt);
  const gstTdsAmountExempt = Boolean(rawDeductions.gstTdsAmountExempt);
  const applyGstTds = Boolean(rawDeductions.applyGstTds);

  const sdAmount = computeStatutoryItem(
    rawDeductions.sdAmount,
    sdAmountExempt,
    baseAmount,
    SERVER_BILLING_DEFAULTS.sdRate
  );
  const tdsAmount = computeStatutoryItem(
    rawDeductions.tdsAmount,
    tdsAmountExempt,
    baseAmount,
    SERVER_BILLING_DEFAULTS.itTdsRate
  );
  const labourCess = computeStatutoryItem(
    rawDeductions.labourCess,
    labourCessExempt,
    baseAmount,
    SERVER_BILLING_DEFAULTS.labourCessRate
  );

  let gstTdsAmount = 0;
  if (!gstTdsAmountExempt) {
    const hasExplicitGstTds =
      rawDeductions.gstTdsAmount !== undefined &&
      rawDeductions.gstTdsAmount !== null &&
      rawDeductions.gstTdsAmount !== '';
    if (hasExplicitGstTds) {
      gstTdsAmount = roundToTwo(safeNonNegative(rawDeductions.gstTdsAmount, 0));
    } else if (applyGstTds) {
      gstTdsAmount = roundToTwo((baseAmount * SERVER_BILLING_DEFAULTS.gstTdsRate) / 100);
    }
  }

  const royalty = roundToTwo(safeNonNegative(rawDeductions.royalty, 0));
  const penalty = roundToTwo(safeNonNegative(rawDeductions.penalty, 0));

  const totalDeductions = roundToTwo(
    sdAmount + tdsAmount + labourCess + gstTdsAmount + royalty + penalty
  );
  const netPayable = roundToTwo(Math.max(0, totalAmount - totalDeductions));

  return {
    amount: baseAmount,
    gstRate,
    gstAmount,
    cgst,
    sgst,
    totalAmount,
    deductions: {
      sdAmount,
      tdsAmount,
      labourCess,
      gstTdsAmount,
      royalty,
      penalty,
      sdAmountExempt,
      tdsAmountExempt,
      labourCessExempt,
      gstTdsAmountExempt,
      applyGstTds,
    },
    totalDeductions,
    netPayable,
  };
};
