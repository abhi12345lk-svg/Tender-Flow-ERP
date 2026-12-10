import React, { createContext, useContext, useState, useEffect } from 'react';
import { generateId } from '../utils/formatters';
import { api } from '../services/apiClient';
import { dataService } from '../services/dataService';
import { auditService } from '../services/audit/auditService';

const AppContext = createContext(null);

const INITIAL_FINANCIAL_YEARS = [];
const INITIAL_SUBDIVISIONS = [];
const INITIAL_WORK_ORDERS = [];
const INITIAL_AGREEMENTS = [];
const INITIAL_BILLING = [];
const INITIAL_FMD_SD = [];

// Helper to normalize MongoDB document to UI object (mapping _id -> id)
const normalizeDoc = (doc) => {
  if (!doc) return doc;
  return {
    ...doc,
    id: doc._id ? doc._id.toString() : doc.id,
    subdivisionId: doc.subdivision?._id ? doc.subdivision._id.toString() : (doc.subdivision || doc.subdivisionId),
    workOrderId: doc.workOrder?._id ? doc.workOrder._id.toString() : (doc.workOrder || doc.workOrderId),
    startDate: doc.startDate ? doc.startDate.split('T')[0] : doc.startDate,
    endDate: doc.endDate ? doc.endDate.split('T')[0] : doc.endDate,
    workOrderDate: doc.workOrderDate ? doc.workOrderDate.split('T')[0] : doc.workOrderDate,
    invoiceDate: doc.invoiceDate ? doc.invoiceDate.split('T')[0] : doc.invoiceDate,
    agreementDate: doc.agreementDate ? doc.agreementDate.split('T')[0] : doc.agreementDate,
    completionDate: doc.completionDate ? doc.completionDate.split('T')[0] : doc.completionDate,
    handoverDate: doc.handoverDate ? doc.handoverDate.split('T')[0] : doc.handoverDate,
    validityDate: doc.validityDate ? doc.validityDate.split('T')[0] : doc.validityDate,
  };
};

export function AppProvider({ children }) {
  const [financialYears, setFinancialYears] = useState(INITIAL_FINANCIAL_YEARS);
  const [activeFY, setActiveFY] = useState('');
  const [subdivisions, setSubdivisions] = useState(INITIAL_SUBDIVISIONS);
  const [workOrders, setWorkOrders] = useState(INITIAL_WORK_ORDERS);
  const [agreements, setAgreements] = useState(INITIAL_AGREEMENTS);
  const [billingList, setBillingList] = useState(INITIAL_BILLING);
  const [fmdList, setFmdList] = useState(INITIAL_FMD_SD);

  // Connection & loading state
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = ({ type = 'info', title, message, duration = 4000 }) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, title, message }]);
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 1. Primary Local Storage: Load all datasets from device storage
  const loadLocalDatabase = async () => {
    try {
      setIsLoading(true);
      await dataService.initLocalStorage();

      const localData = await dataService.loadAllFromLocal();
      const loadedFys = localData.financialYears || [];
      setFinancialYears(loadedFys);
      const current = loadedFys.find((f) => f.isCurrent) || loadedFys[0];
      setActiveFY(current ? current.label : '');
      setSubdivisions(localData.subdivisions || []);
      setWorkOrders(localData.workOrders || []);
      setAgreements(localData.agreements || []);
      setBillingList(localData.billingList || []);
      setFmdList(localData.fmdList || []);
      return localData;
    } catch (err) {
      console.warn('[AppContext] Failed to load local IndexedDB data:', err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Re-read local IndexedDB and update React state
  const refreshLocalData = async () => {
    return await loadLocalDatabase();
  };

  // 2. Health check to determine backend connectivity WITHOUT blind automatic overwriting.
  // Full synchronization is explicit and user-controlled via CloudSyncModal.
  const checkBackendConnectivity = async () => {
    try {
      const health = await api.health.check();
      const isHealthy = health?.status === 'healthy';
      setIsBackendConnected(isHealthy);
      return isHealthy;
    } catch (err) {
      setIsBackendConnected(false);
      console.warn('[AppContext] Running in offline standalone mode:', err.message);
      return false;
    }
  };

  useEffect(() => {
    const init = async () => {
      await loadLocalDatabase();
      await checkBackendConnectivity();
    };
    init();
  }, []);

  // Switch Active FY (persists locally in device storage and keeps single Active status)
  const handleSetActiveFY = async (fyLabel) => {
    const target = financialYears.find((f) => f.label === fyLabel);
    setActiveFY(fyLabel);
    setFinancialYears((prev) =>
      prev.map((fy) => {
        if (fy.label === fyLabel) {
          return { ...fy, isCurrent: true, status: 'Active' };
        }
        return {
          ...fy,
          isCurrent: false,
          status: fy.status === 'Active' ? 'Closed' : fy.status,
        };
      })
    );

    const targetId = target?.id || target?._id;
    if (targetId) {
      try {
        await dataService.local.financialYears.setActive(targetId);
        await auditService.logUpdate('financialYears', targetId, target, {
          ...target,
          isCurrent: true,
          status: 'Active',
        });
      } catch (err) {
        console.warn('Local active FY update error:', err.message);
      }
    }

    addToast({
      type: 'success',
      title: 'Active Financial Year Changed',
      message: `Global context switched to FY ${fyLabel}`,
    });
  };

  // 1. Financial Year CRUD (Single Active enforcement & Work Order dependency guard)
  const addFinancialYear = async (fyData) => {
    const makeActive = fyData.status === 'Active' || financialYears.length === 0;
    const newFy = {
      id: generateId('fy'),
      ...fyData,
      status: makeActive ? 'Active' : fyData.status || 'Upcoming',
      isCurrent: makeActive,
    };

    try {
      if (makeActive) {
        const existingFys = await dataService.local.financialYears.getAll();
        for (const existing of existingFys) {
          const eid = existing.id || existing._id;
          if (existing.isCurrent || existing.status === 'Active') {
            await dataService.local.financialYears.update(eid, {
              isCurrent: false,
              status: existing.status === 'Active' ? 'Closed' : existing.status,
            });
          }
        }
      }
      await dataService.local.financialYears.create(newFy);
      await auditService.logCreate('financialYears', newFy.id, newFy);
    } catch (err) {
      console.warn('Device storage write error:', err.message);
      await auditService.logFailure('financialYears', newFy.id, 'CREATE', err);
    }

    setFinancialYears((prev) => {
      const normalizedPrev = makeActive
        ? prev.map((fy) => ({
            ...fy,
            isCurrent: false,
            status: fy.status === 'Active' ? 'Closed' : fy.status,
          }))
        : prev;
      return [newFy, ...normalizedPrev];
    });
    if (makeActive || !activeFY) {
      setActiveFY(newFy.label);
    }
    addToast({
      type: 'success',
      title: 'Financial Year Created',
      message: `FY ${newFy.label} saved on this device.`,
    });
    return newFy;
  };

  const updateFinancialYear = async (id, fyData) => {
    const oldItem = financialYears.find((item) => item.id === id || item._id === id);
    const makeActive = fyData.status === 'Active';
    const nextIsCurrent = makeActive ? true : fyData.status && fyData.status !== 'Active' ? false : Boolean(oldItem?.isCurrent);
    const mergedFy = {
      ...oldItem,
      ...fyData,
      isCurrent: nextIsCurrent,
    };

    try {
      if (makeActive) {
        const existingFys = await dataService.local.financialYears.getAll();
        for (const existing of existingFys) {
          const eid = existing.id || existing._id;
          if (eid !== id && (existing.isCurrent || existing.status === 'Active')) {
            await dataService.local.financialYears.update(eid, {
              isCurrent: false,
              status: existing.status === 'Active' ? 'Closed' : existing.status,
            });
          }
        }
      }
      await dataService.local.financialYears.update(oldItem?.id || id, mergedFy);
      await auditService.logUpdate('financialYears', id, oldItem, mergedFy);

      // Cascade renamed FY label cleanly to linked Work Orders and Bills
      if (oldItem?.label && fyData.label && oldItem.label !== fyData.label) {
        const affectedWos = workOrders.filter((w) => w.financialYear === oldItem.label);
        for (const wo of affectedWos) {
          await dataService.local.workOrders.update(wo.id || wo._id, { financialYear: fyData.label });
        }
        const affectedBills = billingList.filter((b) => b.financialYear === oldItem.label);
        for (const bill of affectedBills) {
          await dataService.local.billing.update(bill.id || bill._id, { financialYear: fyData.label });
        }
        setWorkOrders((prev) =>
          prev.map((w) => (w.financialYear === oldItem.label ? { ...w, financialYear: fyData.label } : w))
        );
        setBillingList((prev) =>
          prev.map((b) => (b.financialYear === oldItem.label ? { ...b, financialYear: fyData.label } : b))
        );
      }
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('financialYears', id, 'UPDATE', err);
    }

    setFinancialYears((prev) =>
      prev.map((item) => {
        if (item.id === id || item._id === id) return mergedFy;
        if (makeActive) {
          return {
            ...item,
            isCurrent: false,
            status: item.status === 'Active' ? 'Closed' : item.status,
          };
        }
        return item;
      })
    );

    if (makeActive || (oldItem?.label === activeFY && fyData.label)) {
      setActiveFY(mergedFy.label);
    }

    addToast({ type: 'success', title: 'Financial Year Updated', message: 'Financial year details saved.' });
  };

  const deleteFinancialYear = async (id) => {
    const target = financialYears.find((f) => f.id === id || f._id === id);
    if (!target) return false;

    if (target.isCurrent || target.status === 'Active' || target.label === activeFY) {
      addToast({
        type: 'error',
        title: 'Cannot Delete Active FY',
        message: 'Please activate another financial year before deleting this one.',
      });
      return false;
    }

    const linkedWoCount = workOrders.filter((w) => w.financialYear === target.label).length;
    if (linkedWoCount > 0) {
      addToast({
        type: 'error',
        title: 'Cannot Delete Financial Year',
        message: `Action blocked: ${linkedWoCount} Work Order(s) are linked to FY ${target.label}.`,
      });
      return false;
    }

    try {
      await dataService.local.financialYears.delete(target.id || id);
      await auditService.logDelete('financialYears', target.id || id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('financialYears', id, 'DELETE', err);
    }

    setFinancialYears((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'Financial Year Deleted', message: `FY ${target.label} removed.` });
    return true;
  };

  // 2. Subdivision CRUD (Dependency checks & Work Order/Billing name sync)
  const addSubdivision = async (subData) => {
    const newSub = { id: generateId('sub'), ...subData };

    try {
      await dataService.local.subdivisions.create(newSub);
      await auditService.logCreate('subdivisions', newSub.id, newSub);
    } catch (err) {
      console.warn('IndexedDB write error:', err.message);
      await auditService.logFailure('subdivisions', newSub.id, 'CREATE', err);
    }

    setSubdivisions((prev) => [...prev, newSub]);
    addToast({ type: 'success', title: 'Business Unit Added', message: `${newSub.name} saved on this device.` });
    return newSub;
  };

  const updateSubdivision = async (id, subData) => {
    const oldItem = subdivisions.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.subdivisions.update(oldItem?.id || id, subData);
      await auditService.logUpdate('subdivisions', id, oldItem, subData);

      if (subData.name && oldItem?.name !== subData.name) {
        const subId = oldItem?.id || id;
        const subRemoteId = oldItem?._id;
        const affectedWos = workOrders.filter(
          (w) => w.subdivisionId === subId || (subRemoteId && (w.subdivisionId === subRemoteId || w.subdivision?._id === subRemoteId))
        );
        for (const wo of affectedWos) {
          await dataService.local.workOrders.update(wo.id || wo._id, { subdivisionName: subData.name });
        }
        const affectedBills = billingList.filter(
          (b) => b.subdivisionId === subId || (subRemoteId && (b.subdivisionId === subRemoteId || b.subdivision?._id === subRemoteId))
        );
        for (const bill of affectedBills) {
          await dataService.local.billing.update(bill.id || bill._id, { subdivisionName: subData.name });
        }
        setWorkOrders((prev) =>
          prev.map((w) =>
            w.subdivisionId === subId || (subRemoteId && (w.subdivisionId === subRemoteId || w.subdivision?._id === subRemoteId))
              ? { ...w, subdivisionName: subData.name }
              : w
          )
        );
        setBillingList((prev) =>
          prev.map((b) =>
            b.subdivisionId === subId || (subRemoteId && (b.subdivisionId === subRemoteId || b.subdivision?._id === subRemoteId))
              ? { ...b, subdivisionName: subData.name }
              : b
          )
        );
      }
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('subdivisions', id, 'UPDATE', err);
    }

    setSubdivisions((prev) => prev.map((item) => (item.id === id || item._id === id ? { ...item, ...subData } : item)));
    addToast({ type: 'success', title: 'Business Unit Updated', message: 'Unit details saved.' });
  };

  const deleteSubdivision = async (id) => {
    const target = subdivisions.find((item) => item.id === id || item._id === id);
    if (!target) return false;

    const targetIds = new Set([target.id, target._id].filter(Boolean));
    const linkedWoCount = workOrders.filter(
      (w) => targetIds.has(w.subdivisionId) || targetIds.has(w.subdivision?._id || w.subdivision)
    ).length;
    const linkedBillCount = billingList.filter(
      (b) => targetIds.has(b.subdivisionId) || targetIds.has(b.subdivision?._id || b.subdivision)
    ).length;

    if (linkedWoCount > 0 || linkedBillCount > 0) {
      addToast({
        type: 'error',
        title: 'Cannot Delete Business Unit',
        message: `Action blocked: ${linkedWoCount} Work Order(s) and ${linkedBillCount} Bill(s) depend on this unit.`,
      });
      return false;
    }

    try {
      await dataService.local.subdivisions.delete(target.id || id);
      await auditService.logDelete('subdivisions', target.id || id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('subdivisions', id, 'DELETE', err);
    }

    setSubdivisions((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'Business Unit Removed', message: 'Business unit removed from workspace.' });
    return true;
  };

  // 3. Work Order CRUD (Baseline preservation & parent-child reference guards)
  const addWorkOrder = async (woData) => {
    const newWo = {
      id: generateId('wo'),
      ...woData,
      originalSanctionedAmount:
        woData.originalSanctionedAmount !== undefined && woData.originalSanctionedAmount !== null
          ? Number(woData.originalSanctionedAmount)
          : Number(woData.workOrderAmount) || 0,
      originalStipulatedCompletionDate:
        woData.originalStipulatedCompletionDate || woData.stipulatedDateOfCompletion || '',
      amendments: Array.isArray(woData.amendments) ? woData.amendments : [],
    };

    try {
      await dataService.local.workOrders.create(newWo);
      await auditService.logCreate('workOrders', newWo.id, newWo);
    } catch (err) {
      console.warn('IndexedDB write error:', err.message);
      await auditService.logFailure('workOrders', newWo.id, 'CREATE', err);
    }

    setWorkOrders((prev) => [newWo, ...prev]);
    addToast({
      type: 'success',
      title: 'Work Order Created',
      message: `Work Order ${newWo.workOrderNumber} saved on this device.`,
    });
    return newWo;
  };

  const updateWorkOrder = async (id, woData) => {
    const oldItem = workOrders.find((item) => item.id === id || item._id === id);
    const preservedPayload = {
      ...woData,
      originalSanctionedAmount:
        oldItem?.originalSanctionedAmount !== undefined && oldItem?.originalSanctionedAmount !== null
          ? oldItem.originalSanctionedAmount
          : Number(oldItem?.workOrderAmount ?? woData.workOrderAmount) || 0,
      originalStipulatedCompletionDate:
        oldItem?.originalStipulatedCompletionDate || oldItem?.stipulatedDateOfCompletion || woData.stipulatedDateOfCompletion || '',
    };

    try {
      await dataService.local.workOrders.update(oldItem?.id || id, preservedPayload);
      await auditService.logUpdate('workOrders', id, oldItem, preservedPayload);

      // Propagate core reference changes to dependent child modules
      const woIds = new Set([oldItem?.id, oldItem?._id, id].filter(Boolean));
      const nextWoNum = preservedPayload.workOrderNumber ?? oldItem?.workOrderNumber;
      const nextTenderNum = preservedPayload.tenderNumber ?? oldItem?.tenderNumber;
      const nextContractor = preservedPayload.contractorName ?? oldItem?.contractorName;

      const refChanged =
        oldItem &&
        (nextWoNum !== oldItem.workOrderNumber ||
          nextTenderNum !== oldItem.tenderNumber ||
          nextContractor !== oldItem.contractorName);

      if (refChanged) {
        const childPatch = {
          workOrderNumber: nextWoNum,
          tenderNumber: nextTenderNum,
          contractorName: nextContractor,
        };
        const matchedAgrs = agreements.filter((a) => woIds.has(a.workOrderId) || a.workOrderNumber === oldItem.workOrderNumber);
        for (const a of matchedAgrs) {
          await dataService.local.agreements.update(a.id || a._id, childPatch);
        }
        const matchedBills = billingList.filter((b) => woIds.has(b.workOrderId) || b.workOrderNumber === oldItem.workOrderNumber);
        for (const b of matchedBills) {
          await dataService.local.billing.update(b.id || b._id, childPatch);
        }
        const matchedFmd = fmdList.filter((f) => woIds.has(f.workOrderId) || f.workOrderNumber === oldItem.workOrderNumber);
        for (const f of matchedFmd) {
          await dataService.local.fmdSd.update(f.id || f._id, childPatch);
        }

        setAgreements((prev) =>
          prev.map((a) =>
            woIds.has(a.workOrderId) || a.workOrderNumber === oldItem.workOrderNumber ? { ...a, ...childPatch } : a
          )
        );
        setBillingList((prev) =>
          prev.map((b) =>
            woIds.has(b.workOrderId) || b.workOrderNumber === oldItem.workOrderNumber ? { ...b, ...childPatch } : b
          )
        );
        setFmdList((prev) =>
          prev.map((f) =>
            woIds.has(f.workOrderId) || f.workOrderNumber === oldItem.workOrderNumber ? { ...f, ...childPatch } : f
          )
        );
      }
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('workOrders', id, 'UPDATE', err);
    }

    setWorkOrders((prev) =>
      prev.map((item) => (item.id === id || item._id === id ? { ...item, ...preservedPayload } : item))
    );
    addToast({ type: 'success', title: 'Work Order Updated', message: 'Changes saved on this device.' });
  };

  const deleteWorkOrder = async (id) => {
    const target = workOrders.find((item) => item.id === id || item._id === id);
    if (!target) return false;

    const targetIds = new Set([target.id, target._id, id].filter(Boolean));
    const linkedAgrs = agreements.filter(
      (a) => targetIds.has(a.workOrderId) || (target.workOrderNumber && a.workOrderNumber === target.workOrderNumber)
    ).length;
    const linkedBills = billingList.filter(
      (b) => targetIds.has(b.workOrderId) || (target.workOrderNumber && b.workOrderNumber === target.workOrderNumber)
    ).length;
    const linkedFmd = fmdList.filter(
      (f) => targetIds.has(f.workOrderId) || (target.workOrderNumber && f.workOrderNumber === target.workOrderNumber)
    ).length;

    if (linkedAgrs > 0 || linkedBills > 0 || linkedFmd > 0) {
      addToast({
        type: 'error',
        title: 'Cannot Delete Work Order',
        message: `Action blocked: ${linkedAgrs} Agreement(s), ${linkedBills} Bill(s), and ${linkedFmd} FMD/SD record(s) are linked to ${target.workOrderNumber}.`,
      });
      return false;
    }

    try {
      await dataService.local.workOrders.delete(target.id || id);
      await auditService.logDelete('workOrders', target.id || id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('workOrders', id, 'DELETE', err);
    }

    setWorkOrders((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'Work Order Deleted', message: 'Work Order removed from workspace.' });
    return true;
  };

  // 4. Agreement CRUD
  const addAgreement = async (agrData) => {
    const newAgr = { id: generateId('agr'), ...agrData };

    try {
      await dataService.local.agreements.create(newAgr);
      await auditService.logCreate('agreements', newAgr.id, newAgr);
    } catch (err) {
      console.warn('IndexedDB write error:', err.message);
      await auditService.logFailure('agreements', newAgr.id, 'CREATE', err);
    }

    setAgreements((prev) => [newAgr, ...prev]);
    addToast({
      type: 'success',
      title: 'Agreement Registered',
      message: `Agreement ${newAgr.agreementNumber} saved on this device.`,
    });
    return newAgr;
  };

  const updateAgreement = async (id, agrData) => {
    const oldItem = agreements.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.agreements.update(id, agrData);
      await auditService.logUpdate('agreements', id, oldItem, agrData);
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('agreements', id, 'UPDATE', err);
    }

    setAgreements((prev) => prev.map((item) => (item.id === id || item._id === id ? { ...item, ...agrData } : item)));
    addToast({ type: 'success', title: 'Agreement Updated', message: 'Agreement details updated.' });
  };

  const deleteAgreement = async (id) => {
    const target = agreements.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.agreements.delete(id);
      await auditService.logDelete('agreements', id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('agreements', id, 'DELETE', err);
    }

    setAgreements((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'Agreement Removed', message: 'Agreement entry removed from workspace.' });
    return true;
  };

  // 5. Billing CRUD
  const addBilling = async (billData) => {
    const newBill = { id: generateId('bill'), ...billData };

    try {
      await dataService.local.billing.create(newBill);
      await auditService.logCreate('billing', newBill.id, newBill);
    } catch (err) {
      console.warn('IndexedDB write error:', err.message);
      await auditService.logFailure('billing', newBill.id, 'CREATE', err);
    }

    setBillingList((prev) => [newBill, ...prev]);
    addToast({
      type: 'success',
      title: 'Bill Record Saved',
      message: `Invoice ${newBill.invoiceNumber || newBill.billNumber} saved on this device.`,
    });
    return newBill;
  };

  const updateBilling = async (id, billData) => {
    const oldItem = billingList.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.billing.update(id, billData);
      await auditService.logUpdate('billing', id, oldItem, billData);
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('billing', id, 'UPDATE', err);
    }

    setBillingList((prev) => prev.map((item) => (item.id === id || item._id === id ? { ...item, ...billData } : item)));
    addToast({ type: 'success', title: 'Bill Updated', message: 'Invoice details updated.' });
  };

  const deleteBilling = async (id) => {
    const target = billingList.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.billing.delete(id);
      await auditService.logDelete('billing', id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('billing', id, 'DELETE', err);
    }

    setBillingList((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'Bill Deleted', message: 'Invoice removed from workspace.' });
    return true;
  };

  // 6. FMD / SD Actions
  const addFmdItem = async (fmdData) => {
    const newItem = {
      id: generateId('fmd'),
      ...fmdData,
      uploadedDocuments: fmdData.uploadedDocuments || [],
    };

    try {
      await dataService.local.fmdSd.create(newItem);
      await auditService.logCreate('fmdSd', newItem.id, newItem);
    } catch (err) {
      console.warn('IndexedDB write error:', err.message);
      await auditService.logFailure('fmdSd', newItem.id, 'CREATE', err);
    }

    setFmdList((prev) => [newItem, ...prev]);
    addToast({
      type: 'success',
      title: 'FMD / SD Registered',
      message: `Security record for ${newItem.tenderNumber} saved on this device.`,
    });
    return newItem;
  };

  const updateFmdItem = async (id, fmdData) => {
    const oldItem = fmdList.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.fmdSd.update(id, fmdData);
      await auditService.logUpdate('fmdSd', id, oldItem, fmdData);
    } catch (err) {
      console.warn('IndexedDB update error:', err.message);
      await auditService.logFailure('fmdSd', id, 'UPDATE', err);
    }

    setFmdList((prev) => prev.map((item) => (item.id === id || item._id === id ? { ...item, ...fmdData } : item)));
    addToast({ type: 'success', title: 'FMD / SD Updated', message: 'Security record updated.' });
  };

  const deleteFmdItem = async (id) => {
    const target = fmdList.find((item) => item.id === id || item._id === id);
    try {
      await dataService.local.fmdSd.delete(id);
      await auditService.logDelete('fmdSd', id, target);
    } catch (err) {
      console.warn('IndexedDB delete error:', err.message);
      await auditService.logFailure('fmdSd', id, 'DELETE', err);
    }

    setFmdList((prev) => prev.filter((item) => item.id !== id && item._id !== id));
    addToast({ type: 'warning', title: 'FMD Record Deleted', message: 'Security record removed from workspace.' });
    return true;
  };

  const addFmdDocument = async (fmdId, docFile) => {
    if (!docFile) return false;

    const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB matches backend Multer limit
    const ALLOWED_TYPES = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    const ALLOWED_EXT_RE = /\.(pdf|doc|docx|jpg|jpeg|png|webp)$/i;

    if (docFile.size > MAX_FILE_SIZE) {
      addToast({
        type: 'error',
        title: 'File Too Large',
        message: `"${docFile.name}" exceeds the 15 MB maximum file size.`,
      });
      return false;
    }

    const mimeValid = docFile.type ? ALLOWED_TYPES.has(docFile.type.toLowerCase()) : false;
    const extValid = ALLOWED_EXT_RE.test(docFile.name || '');
    if (!mimeValid && !extValid) {
      addToast({
        type: 'error',
        title: 'Unsupported File Type',
        message: 'Only PDF, Word (.doc, .docx), JPG, PNG, and WEBP documents are supported.',
      });
      return false;
    }

    // Read file as base64 data URL for offline persistence in device storage
    const readDataUrl = (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });

    const dataUrl = await readDataUrl(docFile);
    if (!dataUrl) {
      addToast({
        type: 'error',
        title: 'Attachment Read Error',
        message: `Could not read "${docFile.name}".`,
      });
      return false;
    }

    const newDoc = {
      id: generateId('doc'),
      name: docFile.name,
      size: `${(docFile.size / 1024).toFixed(1)} KB`,
      type: docFile.type || 'application/pdf',
      dataUrl,
      uploadedAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    // Update in React State
    setFmdList((prev) =>
      prev.map((item) =>
        item.id === fmdId || item._id === fmdId
          ? { ...item, uploadedDocuments: [...(item.uploadedDocuments || []), newDoc] }
          : item
      )
    );

    // Update in local Dexie IndexedDB
    try {
      const fmdRecord = await dataService.local.fmdSd.getById(fmdId);
      if (fmdRecord) {
        const docs = [...(fmdRecord.uploadedDocuments || []), newDoc];
        await dataService.local.fmdSd.update(fmdId, { uploadedDocuments: docs });
      }
    } catch (err) {
      console.warn('IndexedDB document update error:', err.message);
    }

    addToast({
      type: 'success',
      title: 'Document Attached',
      message: `"${docFile.name}" saved for offline viewing.`,
    });
  };

  const removeFmdDocument = async (fmdId, docId) => {
    setFmdList((prev) =>
      prev.map((item) =>
        item.id === fmdId || item._id === fmdId
          ? { ...item, uploadedDocuments: (item.uploadedDocuments || []).filter((d) => d.id !== docId && d._id !== docId) }
          : item
      )
    );

    try {
      const fmdRecord = await dataService.local.fmdSd.getById(fmdId);
      if (fmdRecord) {
        const docs = (fmdRecord.uploadedDocuments || []).filter((d) => d.id !== docId && d._id !== docId);
        await dataService.local.fmdSd.update(fmdId, { uploadedDocuments: docs });
      }
    } catch (err) {
      console.warn('IndexedDB document remove error:', err.message);
    }

    addToast({ type: 'warning', title: 'Document Removed', message: 'Attachment removed from record.' });
  };

  return (
    <AppContext.Provider
      value={{
        financialYears,
        activeFY,
        setActiveFY: handleSetActiveFY,
        addFinancialYear,
        updateFinancialYear,
        deleteFinancialYear,

        subdivisions,
        addSubdivision,
        updateSubdivision,
        deleteSubdivision,

        workOrders,
        addWorkOrder,
        updateWorkOrder,
        deleteWorkOrder,

        agreements,
        addAgreement,
        updateAgreement,
        deleteAgreement,

        billingList,
        addBilling,
        updateBilling,
        deleteBilling,

        fmdList,
        addFmdItem,
        updateFmdItem,
        deleteFmdItem,
        addFmdDocument,
        removeFmdDocument,

        toasts,
        addToast,
        removeToast,

        isBackendConnected,
        isLoading,
        refreshData: checkBackendConnectivity,
        refreshLocalData,
        isSyncModalOpen,
        setIsSyncModalOpen,
        openSyncModal: () => setIsSyncModalOpen(true),
        closeSyncModal: () => setIsSyncModalOpen(false),
        syncService: dataService.sync,
        dataService,
        repositories: dataService.local,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
