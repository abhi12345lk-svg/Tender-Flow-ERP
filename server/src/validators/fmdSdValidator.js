import { z } from 'zod';

const optionalDateString = z
  .union([z.string(), z.null()])
  .optional()
  .refine((val) => !val || !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  });

const fmdSdBaseSchema = z.object({
  tenderNumber: z.string().min(1, 'Tender Number is required'),
  tenderTitle: z.string().min(1, 'Tender Title is required'),
  workOrder: z.string().nullable().optional(),
  workOrderNumber: z.string().optional().default(''),
  contractorName: z.string().optional().default(''),
  fmdStatus: z
    .enum([
      'Verified & Retained',
      'Under Scrutiny',
      'Pending Bank Confirmation',
      'Released',
      'Forfeited',
    ])
    .optional()
    .default('Verified & Retained'),
  sdAmount: z.coerce.number().min(0, 'SD Amount cannot be negative').optional().default(0),
  emdAmount: z.coerce.number().min(0, 'EMD Amount cannot be negative').optional().default(0),
  instrumentType: z.string().optional().default('Bank Guarantee (FDR / BG)'),
  bankName: z.string().optional().default(''),
  instrumentReference: z.string().optional().default(''),
  issueDate: optionalDateString,
  validityDate: optionalDateString,
  releaseOrderNumber: z.string().optional().default(''),
  releaseApprovalDate: optionalDateString,
  releaseApprovingAuthority: z.string().optional().default(''),
  dlpClearanceStatus: z.boolean().optional().default(false),
  finalBillPassed: z.boolean().optional().default(false),
  noDuesCertificate: z.boolean().optional().default(false),
  releaseRemarks: z.string().optional().default(''),
  language: z.enum(['en', 'hi']).optional().default('en'),
  uploadedDocuments: z
    .array(
      z.object({
        name: z.string(),
        size: z.string().optional(),
        type: z.string().optional(),
        uploadedAt: z.string().optional(),
        storageUrl: z.string().optional(),
      })
    )
    .optional()
    .default([]),
});

const validateIssueAndValidityDates = (data) => {
  if (data.issueDate && data.validityDate) {
    return new Date(data.validityDate) > new Date(data.issueDate);
  }
  return true;
};

export const fmdSdCreateSchema = fmdSdBaseSchema.refine(validateIssueAndValidityDates, {
  message: 'Expiry / validity date must be after issue date',
  path: ['validityDate'],
});

export const fmdSdUpdateSchema = fmdSdBaseSchema.partial().refine(validateIssueAndValidityDates, {
  message: 'Expiry / validity date must be after issue date',
  path: ['validityDate'],
});
