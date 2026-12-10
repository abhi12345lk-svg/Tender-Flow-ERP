import { z } from 'zod';

const parseIsoDayParts = (val) => {
  if (!val) return null;
  const isoMatch = String(val).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return { year: Number(isoMatch[1]), month: Number(isoMatch[2]), day: Number(isoMatch[3]) };
  }
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) return null;
  return {
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth() + 1,
    day: parsed.getUTCDate(),
  };
};

const financialYearBaseSchema = z.object({
  label: z
    .string()
    .regex(/^\d{4}-\d{4}$/, 'Format must be YYYY-YYYY (e.g. 2024-2025)')
    .refine(
      (val) => {
        const [startY, endY] = val.split('-').map(Number);
        return endY === startY + 1;
      },
      { message: 'Financial Year label must span consecutive years (e.g. 2024-2025)' }
    ),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid start date format',
  }),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid end date format',
  }),
  status: z.enum(['Active', 'Upcoming', 'Closed']).optional(),
  isCurrent: z.boolean().optional(),
  description: z.string().optional(),
});

export const financialYearCreateSchema = financialYearBaseSchema
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be strictly after Start date',
    path: ['endDate'],
  })
  .refine(
    (data) => {
      const s = parseIsoDayParts(data.startDate);
      const e = parseIsoDayParts(data.endDate);
      return Boolean(s && e && s.month === 4 && s.day === 1 && e.month === 3 && e.day === 31 && e.year === s.year + 1);
    },
    {
      message: 'Financial year period must run from 1 April to 31 March of the next year',
      path: ['endDate'],
    }
  );

export const financialYearUpdateSchema = financialYearBaseSchema
  .partial()
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) > new Date(data.startDate);
      }
      return true;
    },
    {
      message: 'End date must be strictly after Start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        const s = parseIsoDayParts(data.startDate);
        const e = parseIsoDayParts(data.endDate);
        return Boolean(s && e && s.month === 4 && s.day === 1 && e.month === 3 && e.day === 31 && e.year === s.year + 1);
      }
      return true;
    },
    {
      message: 'Financial year period must run from 1 April to 31 March of the next year',
      path: ['endDate'],
    }
  );
