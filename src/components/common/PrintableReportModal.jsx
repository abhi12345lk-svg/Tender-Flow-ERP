import React from 'react';
import { Printer, FileSpreadsheet, AlertCircle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { printElement } from '../../utils/printHelper';

/**
 * PrintableReportModal
 * Official A4 printable register report with offline Excel export.
 */
export default function PrintableReportModal({
  isOpen,
  onClose,
  title,
  subtitle,
  reportType,
  data = [],
  activeFY,
  onExportExcel,
  extraSummary,
}) {
  if (!isOpen) return null;

  const handlePrint = () => {
    printElement('printable-document', {
      title: title?.replace(/[\/\\]/g, '_') || 'TenderFlow_Report',
    });
  };

  const isEmpty = !data || data.length === 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title || 'Printable Ledger Report'}
      subtitle={subtitle || `Active Financial Year: FY ${activeFY || 'ALL'}`}
      size="xl"
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
          <div className="text-xs text-ink-muted flex items-center justify-center sm:justify-start gap-2 font-mono">
            <span>A4 Print Format</span>
            <span>&middot;</span>
            <span>{data.length} record(s)</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
              Close
            </Button>
            {onExportExcel && (
              <Button
                variant="outline"
                icon={FileSpreadsheet}
                className="w-full sm:w-auto"
                onClick={onExportExcel}
                disabled={isEmpty}
              >
                Export Excel (.xlsx)
              </Button>
            )}
            <Button
              variant="navy"
              icon={Printer}
              onClick={handlePrint}
              disabled={isEmpty}
              className="w-full sm:w-auto"
            >
              Print / Save PDF (A4)
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {isEmpty ? (
          <div className="text-center py-12 px-4 border border-dashed border-hairline-strong rounded-lg bg-surface-subtle/40">
            <AlertCircle className="h-8 w-8 text-[#804E0D] mx-auto mb-2.5" />
            <h3 className="text-sm font-semibold text-ink">No Records Available for Report</h3>
            <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
              Add records or adjust your active filters to generate a printable A4 register.
            </p>
          </div>
        ) : (
          <div
            id="printable-document"
            className="bg-white p-5 sm:p-8 border border-hairline-strong rounded-md font-sans text-slate-900 space-y-5 max-w-4xl mx-auto leading-relaxed"
          >
            {/* Report Document Header */}
            <div className="text-center border-b-2 border-slate-900 pb-4">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
                TENDERFLOW ERP &middot; WORKS &amp; CONTRACT MANAGEMENT
              </h2>
              <h3 className="text-sm sm:text-base font-bold uppercase mt-1 text-slate-900">
                OPERATIONS &amp; FINANCIAL LEDGER REPORT
              </h3>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">
                {title || 'PROJECT OPERATIONS & CONTRACT REGISTER REPORT'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 mt-1.5 font-mono">
                <span>Active FY: {activeFY || 'ALL'}</span>
                <span>&middot;</span>
                <span>
                  Generated:{' '}
                  {new Date().toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span>&middot;</span>
                <span>Records: {data.length}</span>
              </div>
            </div>

            {extraSummary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border p-3 rounded bg-slate-50">
                {extraSummary.map((item, idx) => (
                  <div key={idx} className="p-1">
                    <span className="text-slate-500 block text-[11px]">{item.label}</span>
                    <span className="font-bold text-slate-900 font-mono">{item.value}</span>
                  </div>
                ))}
              </div>
            )}

            {reportType === 'work-orders' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Work Order No.</th>
                      <th className="p-2 border-r border-slate-300">Tender No.</th>
                      <th className="p-2 border-r border-slate-300">Work Description</th>
                      <th className="p-2 border-r border-slate-300">Contractor</th>
                      <th className="p-2 border-r border-slate-300">TD</th>
                      <th className="p-2 border-r border-slate-300 text-right">Sanctioned (₹)</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((wo, idx) => (
                      <tr key={wo.id || idx}>
                        <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">
                          {wo.workOrderNumber}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-slate-700">{wo.tenderNumber}</td>
                        <td className="p-2 border-r border-slate-200 max-w-[200px] truncate" title={wo.title}>
                          {wo.title || 'Sanctioned Work'}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-slate-800">{wo.contractorName || 'Agency'}</td>
                        <td className="p-2 border-r border-slate-200 font-mono">{wo.td || '-'}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-semibold text-right text-slate-900">
                          {formatCurrency(wo.workOrderAmount)}
                        </td>
                        <td className="p-2 text-center text-[11px] font-semibold">{wo.status || 'Active'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-400">
                    <tr>
                      <td colSpan="6" className="p-2 border-r border-slate-300 text-right uppercase">
                        Total Sanctioned Value:
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-slate-900">
                        {formatCurrency(data.reduce((sum, wo) => sum + (Number(wo.workOrderAmount) || 0), 0))}
                      </td>
                      <td className="p-2" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {reportType === 'billing' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Invoice No.</th>
                      <th className="p-2 border-r border-slate-300">Work Order No.</th>
                      <th className="p-2 border-r border-slate-300">Contractor</th>
                      <th className="p-2 border-r border-slate-300 text-right">Gross (₹)</th>
                      <th className="p-2 border-r border-slate-300 text-right">Deductions (₹)</th>
                      <th className="p-2 border-r border-slate-300 text-right">Net Payable (₹)</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((bill, idx) => {
                      const gross = Number(bill.totalAmount ?? bill.amount ?? 0);
                      const ded = Number(bill.totalDeductions ?? 0);
                      const net =
                        bill.netPayable !== undefined && bill.netPayable !== null
                          ? Number(bill.netPayable)
                          : Math.max(0, gross - ded);
                      return (
                        <tr key={bill.id || idx}>
                          <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">
                            {bill.invoiceNumber}
                          </td>
                          <td className="p-2 border-r border-slate-200 font-mono text-slate-700">
                            {bill.workOrderNumber}
                          </td>
                          <td className="p-2 border-r border-slate-200 text-slate-800">
                            {bill.contractorName || 'Agency'}
                          </td>
                          <td className="p-2 border-r border-slate-200 font-mono text-right">{formatCurrency(gross)}</td>
                          <td className="p-2 border-r border-slate-200 font-mono text-right text-rose-700">
                            {formatCurrency(ded)}
                          </td>
                          <td className="p-2 border-r border-slate-200 font-mono font-bold text-right text-emerald-700">
                            {formatCurrency(net)}
                          </td>
                          <td className="p-2 text-center text-[11px] font-semibold">{bill.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-400">
                    <tr>
                      <td colSpan="4" className="p-2 border-r border-slate-300 text-right uppercase">
                        Aggregated Billing Totals:
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-slate-900">
                        {formatCurrency(data.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0))}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-rose-900">
                        {formatCurrency(data.reduce((sum, b) => sum + (Number(b.totalDeductions) || 0), 0))}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-emerald-900">
                        {formatCurrency(
                          data.reduce(
                            (sum, b) =>
                              sum +
                              (b.netPayable !== undefined && b.netPayable !== null
                                ? Number(b.netPayable)
                                : Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.totalDeductions) || 0))),
                            0
                          )
                        )}
                      </td>
                      <td className="p-2" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {reportType === 'subdivisions' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Code</th>
                      <th className="p-2 border-r border-slate-300">Subdivision / Unit</th>
                      <th className="p-2 border-r border-slate-300">Unit Lead</th>
                      <th className="p-2 border-r border-slate-300">Location</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((sub, idx) => (
                      <tr key={sub.id || idx}>
                        <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">{sub.code}</td>
                        <td className="p-2 border-r border-slate-200 font-semibold text-slate-800">{sub.name}</td>
                        <td className="p-2 border-r border-slate-200 text-slate-700">
                          {sub.inCharge || sub.inchargeName || '-'}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-slate-600">
                          {sub.location || sub.address || 'Division Area'}
                        </td>
                        <td className="p-2 text-center text-[11px] font-semibold">{sub.status || 'Active'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reportType === 'financial-year' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Financial Year (FY)</th>
                      <th className="p-2 border-r border-slate-300">Start Date</th>
                      <th className="p-2 border-r border-slate-300">End Date</th>
                      <th className="p-2 border-r border-slate-300">Status</th>
                      <th className="p-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((fy, idx) => (
                      <tr key={fy.id || idx}>
                        <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">
                          {fy.label || fy.year || fy.financialYear}
                        </td>
                        <td className="p-2 border-r border-slate-200">{formatDate(fy.startDate)}</td>
                        <td className="p-2 border-r border-slate-200">{formatDate(fy.endDate)}</td>
                        <td className="p-2 border-r border-slate-200 font-semibold">
                          {fy.status || (fy.isCurrent ? 'Active' : 'Closed')}
                        </td>
                        <td className="p-2 text-slate-600">{fy.description || fy.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reportType === 'agreements' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Agreement No.</th>
                      <th className="p-2 border-r border-slate-300">Execution Date</th>
                      <th className="p-2 border-r border-slate-300">Work Order No.</th>
                      <th className="p-2 border-r border-slate-300">Contractor</th>
                      <th className="p-2 border-r border-slate-300">Template</th>
                      <th className="p-2 border-r border-slate-300">E-Stamp Duty No.</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((agr, idx) => (
                      <tr key={agr.id || idx}>
                        <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">
                          {agr.agreementNumber}
                        </td>
                        <td className="p-2 border-r border-slate-200">{formatDate(agr.agreementDate)}</td>
                        <td className="p-2 border-r border-slate-200 font-mono text-slate-700">{agr.workOrderNumber}</td>
                        <td className="p-2 border-r border-slate-200 text-slate-800">{agr.contractorName}</td>
                        <td className="p-2 border-r border-slate-200 text-[11px] text-slate-600">
                          {agr.templateType || 'Standard F-2'}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-[11px]">
                          {agr.stampDutyNumber || 'EXEMPTED'}
                        </td>
                        <td className="p-2 text-center text-[11px] font-semibold">{agr.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reportType === 'fmd-sd' && (
              <div className="w-full">
                <table className="w-full text-left text-[10px] sm:text-xs border border-slate-300 [&_th]:break-words [&_td]:break-words [&_th]:p-1.5 [&_th]:sm:p-2 [&_td]:p-1.5 [&_td]:sm:p-2">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-2 border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Tender No.</th>
                      <th className="p-2 border-r border-slate-300">Related WO</th>
                      <th className="p-2 border-r border-slate-300">Contractor</th>
                      <th className="p-2 border-r border-slate-300">Instrument Type</th>
                      <th className="p-2 border-r border-slate-300 text-right">SD Amount (₹)</th>
                      <th className="p-2 border-r border-slate-300 text-right">EMD Amount (₹)</th>
                      <th className="p-2 border-r border-slate-300">Validity Upto</th>
                      <th className="p-2 text-center">Custody Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.map((fmd, idx) => (
                      <tr key={fmd.id || idx}>
                        <td className="p-2 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900">
                          {fmd.tenderNumber}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-slate-700">
                          {fmd.workOrderNumber || '-'}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-slate-800">{fmd.contractorName}</td>
                        <td className="p-2 border-r border-slate-200 text-[11px]">
                          {fmd.instrumentType || 'Bank Guarantee'}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-right font-semibold text-slate-900">
                          {formatCurrency(fmd.sdAmount)}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-right text-slate-700">
                          {formatCurrency(fmd.emdAmount)}
                        </td>
                        <td className="p-2 border-r border-slate-200 font-mono text-[11px]">
                          {formatDate(fmd.validityDate)}
                        </td>
                        <td className="p-2 text-center text-[11px] font-semibold">{fmd.fmdStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-400">
                    <tr>
                      <td colSpan="5" className="p-2 border-r border-slate-300 text-right uppercase">
                        Total Security Valuation:
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-slate-900">
                        {formatCurrency(data.reduce((sum, f) => sum + (Number(f.sdAmount) || 0), 0))}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-mono text-right text-slate-900">
                        {formatCurrency(data.reduce((sum, f) => sum + (Number(f.emdAmount) || 0), 0))}
                      </td>
                      <td colSpan="2" className="p-2" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <div className="pt-4 text-xs text-slate-600 border-t border-slate-200 space-y-1">
              <p>
                <strong>Operational Declaration:</strong> Certified that the entries shown above have been reconciled with project ledgers and authenticated records of TenderFlow ERP.
              </p>
            </div>

            <div className="pt-6 sm:pt-8 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 text-xs font-sans">
              <div className="text-left space-y-8 sm:space-y-10">
                <p className="text-slate-500 font-medium">Reconciled &amp; Checked by:</p>
                <div>
                  <div className="border-t border-slate-400 w-44 sm:w-48 mb-1" />
                  <p className="font-bold text-slate-900">Finance &amp; Accounts Manager</p>
                  <p className="text-slate-500 text-[11px]">Finance &amp; Commercial Operations</p>
                </div>
              </div>

              <div className="text-left sm:text-right space-y-8 sm:space-y-10 flex flex-col sm:items-end">
                <p className="text-slate-500 font-medium">Approved &amp; Authenticated by:</p>
                <div>
                  <div className="border-t border-slate-400 w-44 sm:w-48 mb-1 sm:ml-auto" />
                  <p className="font-bold text-slate-900">Operations Director / Project Head</p>
                  <p className="text-slate-500 text-[11px]">Contract &amp; Execution Management</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
