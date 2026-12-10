import { z } from 'zod';

const optionalDateString = z
  .union([z.string(), z.null()])
  .optional()
  .refine((val) => !val || !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  });

const deductionsSchema = z.object({
  sdAmount: z.coerce.number().min(0).optional(),
  tdsAmount: z.coerce.number().min(0).optional(),
  labourCess: z.coerce.number().min(0).optional(),
  gstTdsAmount: z.coerce.number().min(0).optional(),
  royalty: z.coerce.number().min(0).optional(),
  penalty: z.coerce.number().min(0).optional(),
  sdAmountExempt: z.boolean().optional(),
  tdsAmountExempt: z.boolean().optional(),
  labourCessExempt: z.boolean().optional(),
  gstTdsAmountExempt: z.boolean().optional(),
  applyGstTds: z.boolean().optional(),
});

const billingBaseSchema = z.object({
  workOrder: z.string().min(1, 'Related Work Order is required'),
  workOrderNumber: z.string().min(1, 'Work Order Number is required'),
  tenderNumber: z.string().optional().default(''),
  contractorName: z.string().optional().default(''),
  invoiceNumber: z.string().min(1, 'Invoice Number is required'),
  billType: z.enum(['RA Bill', 'Final Bill']).optional().default('RA Bill'),
  invoiceDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Valid Invoice Date is required',
  }),
  completionDate: optionalDateString,
  handoverDate: optionalDateString,
  dateOfCompletion: optionalDateString,
  dateOfHandover: optionalDateString,
  amount: z.coerce.number().min(0, 'Basic bill amount must be non-negative'),
  gstRate: z.coerce.number().min(0, 'GST rate cannot be negative').optional().default(18),
  gstAmount: z.coerce.number().min(0).optional(),
  totalAmount: z.coerce.number().min(0, 'Total amount must be non-negative').optional(),
  status: z.enum(['Draft', 'Submitted', 'Under Review', 'Passed']).optional().default('Submitted'),
  deductions: deductionsSchema.optional().default({}),
  totalDeductions: z.coerce.number().min(0).optional(),
  netPayable: z.coerce.number().min(0).optional(),
  subdivision: z.string().nullable().optional(),
  subdivisionName: z.string().optional().default(''),
  financialYear: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

const validateCompletionHandoverOrder = (data) => {
  const completion = data.completionDate || data.dateOfCompletion;
  const handover = data.handoverDate || data.dateOfHandover;
  if (completion && handover) {
    return new Date(handover) >= new Date(completion);
  }
  return true;
};

export const billingCreateSchema = billingBaseSchema.refine(validateCompletionHandoverOrder, {
  message: 'Handover date cannot be earlier than Completion date',
  path: ['handoverDate'],
});

export const billingUpdateSchema = billingBaseSchema.partial().refine(validateCompletionHandoverOrder, {
  message: 'Handover date cannot be earlier than Completion date',
  path: ['handoverDate'],
});
