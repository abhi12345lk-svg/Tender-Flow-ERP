import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { FinancialYear } from '../src/models/FinancialYear.js';
import { WorkOrder } from '../src/models/WorkOrder.js';
import { Agreement } from '../src/models/Agreement.js';
import { Billing } from '../src/models/Billing.js';
import { Subdivision } from '../src/models/Subdivision.js';
import { FmdSd } from '../src/models/FmdSd.js';

describe('TenderFlow ERP Backend API Test Suite', () => {
  let app;
  let authToken = '';

  before(async () => {
    // Connect to test database or local test instance
    const testUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/tenderflow_erp_test';
    await mongoose.connect(testUri);
    app = createApp();

    // Clean test database collections
    await Promise.all([
      User.deleteMany({}),
      FinancialYear.deleteMany({}),
      WorkOrder.deleteMany({}),
      Agreement.deleteMany({}),
      Billing.deleteMany({}),
      Subdivision.deleteMany({}),
      FmdSd.deleteMany({}),
    ]);
  });

  after(async () => {
    // Cleanup and close connection
    await Promise.all([
      User.deleteMany({}),
      FinancialYear.deleteMany({}),
      WorkOrder.deleteMany({}),
      Agreement.deleteMany({}),
      Billing.deleteMany({}),
      Subdivision.deleteMany({}),
      FmdSd.deleteMany({}),
    ]);
    await mongoose.disconnect();
  });

  // 1. Health Endpoint Tests
  describe('GET /api/health', () => {
    it('should return operational health status and database metrics', async () => {
      const res = await request(app).get('/api/health');
      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.status, 'healthy');
      assert.strictEqual(res.body.service, 'TenderFlow ERP API');
      assert.ok(res.body.database);
      assert.strictEqual(res.body.database.status, 'healthy');
    });
  });

  // 2. Authentication & Admin Setup Tests
  describe('Authentication (/api/v1/auth)', () => {
    it('should set up the initial administrator safely', async () => {
      const res = await request(app)
        .post('/api/v1/auth/setup-initial-admin')
        .send({
          name: 'Super Admin',
          email: 'admin.test@tenderflow.gov.in',
          password: 'Password12345!',
          role: 'Admin',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.user.email, 'admin.test@tenderflow.gov.in');
      assert.ok(res.body.data.token);
      authToken = res.body.data.token;
    });

    it('should prevent second public admin registration once an admin exists', async () => {
      const res = await request(app)
        .post('/api/v1/auth/setup-initial-admin')
        .send({
          name: 'Hacker',
          email: 'hacker@test.com',
          password: 'Password12345!',
        });

      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.body.success, false);
      assert.strictEqual(res.body.error, 'AdminAlreadyConfigured');
    });

    it('should login administrator with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.test@tenderflow.gov.in',
          password: 'Password12345!',
        });

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.data.token);
      assert.ok(res.headers['set-cookie']); // HttpOnly cookie set
    });

    it('should reject login with invalid password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.test@tenderflow.gov.in',
          password: 'WrongPassword!',
        });

      assert.strictEqual(res.statusCode, 401);
      assert.strictEqual(res.body.success, false);
    });

    it('should retrieve current session profile with token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.data.user.email, 'admin.test@tenderflow.gov.in');
    });

    it('should reject unauthorized request without token', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      assert.strictEqual(res.statusCode, 401);
      assert.strictEqual(res.body.success, false);
    });
  });

  // 3. Authorization Security Verification Across Business Routes
  describe('Authorization Security Gating (/api/v1/*)', () => {
    it('should reject unauthenticated GET /api/v1/financial-years with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/financial-years');
      assert.strictEqual(res.statusCode, 401);
      assert.strictEqual(res.body.error, 'Unauthorized');
    });

    it('should reject unauthenticated POST /api/v1/work-orders with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/v1/work-orders').send({});
      assert.strictEqual(res.statusCode, 401);
    });

    it('should reject unauthenticated GET /api/v1/agreements with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/agreements');
      assert.strictEqual(res.statusCode, 401);
    });

    it('should reject unauthenticated GET /api/v1/billing with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/billing');
      assert.strictEqual(res.statusCode, 401);
    });

    it('should reject unauthenticated GET /api/v1/subdivisions with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/subdivisions');
      assert.strictEqual(res.statusCode, 401);
    });

    it('should reject unauthenticated GET /api/v1/fmd-sd with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/fmd-sd');
      assert.strictEqual(res.statusCode, 401);
    });
  });

  // 4. Financial Year CRUD & Validation Tests
  describe('Financial Year Module (/api/v1/financial-years)', () => {
    let createdFyId = '';

    it('should reject invalid date range where end date is before start date', async () => {
      const res = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          label: '2024-2025',
          startDate: '2024-04-01',
          endDate: '2024-03-31', // Before start date
        });

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('should create a valid financial year', async () => {
      const res = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          label: '2024-2025',
          startDate: '2024-04-01',
          endDate: '2025-03-31',
          status: 'Active',
          isCurrent: true,
          description: 'Operating year',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.label, '2024-2025');
      createdFyId = res.body.data._id;
    });

    it('should reject duplicate financial year label', async () => {
      const res = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          label: '2024-2025',
          startDate: '2025-04-01',
          endDate: '2026-03-31',
        });

      assert.strictEqual(res.statusCode, 409); // Duplicate Key Error
      assert.strictEqual(res.body.success, false);
    });

    it('should list financial years with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/financial-years?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(res.statusCode, 200);
      assert.ok(Array.isArray(res.body.data));
      assert.strictEqual(res.body.data.length, 1);
    });

    it('should update financial year details', async () => {
      const res = await request(app)
        .patch(`/api/v1/financial-years/${createdFyId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ description: 'Updated operating notes' });

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.data.description, 'Updated operating notes');
    });

    it('should handle invalid MongoDB ID gracefully', async () => {
      const res = await request(app)
        .get('/api/v1/financial-years/invalid-object-id-123')
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.error, 'InvalidId');
    });
  });

  // 5. Subdivision CRUD Tests
  describe('Subdivision Module (/api/v1/subdivisions)', () => {
    let createdSubId = '';

    it('should create a valid subdivision with code and name', async () => {
      const res = await request(app)
        .post('/api/v1/subdivisions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Subdivision I (Civil)',
          code: 'SD-01',
          inCharge: 'Er. Suresh',
          location: 'HQ Campus',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.name, 'Subdivision I (Civil)');
      createdSubId = res.body.data._id;
    });

    it('should list subdivisions including associated count metadata', async () => {
      const res = await request(app)
        .get('/api/v1/subdivisions')
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(res.statusCode, 200);
      assert.ok(Array.isArray(res.body.data));
      assert.strictEqual(res.body.data[0].workOrderCount, 0);
    });
  });

  // 6. Work Order CRUD & Preserved Labels Tests
  describe('Work Order Module (/api/v1/work-orders)', () => {
    let createdWoId = '';

    it('should reject work order missing mandatory fields Tender Number (M) or Work Order Number (M)', async () => {
      const res = await request(app)
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrderDate: '2024-05-15',
          workOrderAmount: 100000,
          financialYear: '2024-2025',
        });

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('should create work order preserving TD and mandatory (M) fields', async () => {
      const res = await request(app)
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-TEST-001',
          workOrderNumber: 'WO-TEST-001',
          workOrderDate: '2024-05-15',
          td: 'TD-SPECIAL-01',
          emdNumber: 'EMD-12345',
          estimateNumber: 'EST-99',
          workOrderAmount: 2500000,
          status: 'Issued',
          emdAmount: 50000,
          sdAmount: 125000,
          financialYear: '2024-2025',
          title: 'Construction of Canal Sluice Gate',
          contractorName: 'M/s National Builders',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.workOrderNumber, 'WO-TEST-001');
      assert.strictEqual(res.body.data.td, 'TD-SPECIAL-01');
      assert.strictEqual(res.body.data.workOrderAmount, 2500000);
      createdWoId = res.body.data._id;
    });

    it('should reject duplicate Work Order Number', async () => {
      const res = await request(app)
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-TEST-002',
          workOrderNumber: 'WO-TEST-001', // Duplicate
          workOrderDate: '2024-05-15',
          workOrderAmount: 500000,
          financialYear: '2024-2025',
        });

      assert.strictEqual(res.statusCode, 409);
    });

    it('should filter work orders by status and financial year', async () => {
      const res = await request(app)
        .get('/api/v1/work-orders?status=Issued&financialYear=2024-2025')
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.data.length, 1);
    });
  });

  // 7. Agreement CRUD & Document Generation Tests
  describe('Agreement Module (/api/v1/agreements)', () => {
    let createdAgrId = '';

    it('should create agreement bound to existing work order', async () => {
      const wo = await WorkOrder.findOne();
      const res = await request(app)
        .post('/api/v1/agreements')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          agreementNumber: 'AGR/TEST/001',
          templateType: 'Standard PWD Contract Form F-2 (Lump Sum)',
          agreementDate: '2024-05-20',
          stampDutyNumber: 'E-STAMP-01',
          stampDutyAmount: 5000,
          status: 'Active',
          content: 'Contract terms and specifications.',
          language: 'en',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.agreementNumber, 'AGR/TEST/001');
      createdAgrId = res.body.data._id;
    });

    it('should generate official Word (.doc) document for agreement', async () => {
      const res = await request(app)
        .get(`/api/v1/agreements/${createdAgrId}/docx`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.strictEqual(res.statusCode, 200);
      assert.match(res.headers['content-type'], /application\/msword/);
      assert.match(res.headers['content-disposition'], /attachment; filename=/);
      assert.match(res.text, /LEGAL ARTICLES OF CONTRACT AGREEMENT/);
    });
  });

  // 8. Billing Module Tests (Configurable GST and Statutory Deductions)
  describe('Billing Module (/api/v1/billing)', () => {
    it('should compute configurable GST and statutory deductions properly', async () => {
      const wo = await WorkOrder.findOne();
      const res = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          invoiceNumber: 'RA-01/TEST',
          invoiceDate: '2024-06-15',
          completionDate: '2024-06-10',
          handoverDate: '2024-06-12',
          amount: 100000, // Basic
          gstRate: 18, // 18% GST -> 18,000 -> Total 118,000
          totalAmount: 118000,
          deductions: {
            sdAmount: 5000, // 5%
            tdsAmount: 2000, // 2%
            labourCess: 1000, // 1%
            royalty: 500,
            penalty: 0,
          }, // Total deductions = 8,500 -> Net = 109,500
          status: 'Submitted',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.totalAmount, 118000);
      assert.strictEqual(res.body.data.totalDeductions, 8500);
      assert.strictEqual(res.body.data.netPayable, 109500);
    });
  });

  // 9. Work Order Related Records Verification
  describe('Work Order Related Records Detail Workflow', () => {
    it('should return work order with populated related agreements and billing records', async () => {
      const wo = await WorkOrder.findOne();
      const res = await request(app)
        .get(`/api/v1/work-orders/${wo._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.body.data.related);
      assert.ok(Array.isArray(res.body.data.related.agreements));
      assert.ok(Array.isArray(res.body.data.related.billingRecords));
      assert.ok(res.body.data.related.summary);
      assert.strictEqual(res.body.data.related.summary.agreementsCount, 1);
      assert.strictEqual(res.body.data.related.summary.billingRecordsCount, 1);
      assert.strictEqual(res.body.data.related.summary.totalBilled, 118000);
    });
  });

  // 10. FMD / SD Module Tests (Preserved FMD terminology, multipart upload, Word certificates)
  describe('FMD / SD Module (/api/v1/fmd-sd)', () => {
    let createdFmdId = '';
    let uploadedDocId = '';

    it('should register FMD / SD tender security record', async () => {
      const wo = await WorkOrder.findOne();
      const res = await request(app)
        .post('/api/v1/fmd-sd')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-FMD-999',
          tenderTitle: 'Construction of Sub-Station',
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          fmdStatus: 'Verified & Retained',
          sdAmount: 150000,
          emdAmount: 30000,
          instrumentType: 'Bank Guarantee (FDR / BG)',
          bankName: 'State Bank of India',
          instrumentReference: 'BG-SBI-001',
          validityDate: '2026-03-31',
          language: 'en',
        });

      assert.strictEqual(res.statusCode, 201);
      assert.strictEqual(res.body.data.tenderNumber, 'TN-FMD-999');
      assert.strictEqual(res.body.data.fmdStatus, 'Verified & Retained');
      createdFmdId = res.body.data._id;
    });

    it('should generate official bilingual Word (.doc) custody certificates in Hindi and English', async () => {
      // English certificate
      const resEn = await request(app)
        .get(`/api/v1/fmd-sd/${createdFmdId}/docx?lang=en`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(resEn.statusCode, 200);
      assert.match(resEn.headers['content-type'], /application\/msword/);
      assert.match(resEn.text, /SECURITY DEPOSIT/);

      // Hindi certificate with Unicode support
      const resHi = await request(app)
        .get(`/api/v1/fmd-sd/${createdFmdId}/docx?lang=hi`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(resHi.statusCode, 200);
      assert.match(resHi.headers['content-type'], /application\/msword/);
      assert.match(resHi.text, /सुरक्षा जमा/);
    });

    it('should upload real multipart file with MIME validation to server custody', async () => {
      const fakePdfContent = Buffer.from('%PDF-1.4 test security deposit receipt content');

      const res = await request(app)
        .post(`/api/v1/fmd-sd/${createdFmdId}/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', fakePdfContent, 'SBI_Bank_Guarantee_15Lakhs.pdf');

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.uploadedDocuments.length, 1);

      const uploadedDoc = res.body.data.uploadedDocuments[0];
      assert.strictEqual(uploadedDoc.name, 'SBI_Bank_Guarantee_15Lakhs.pdf');
      assert.ok(uploadedDoc.path);
      uploadedDocId = uploadedDoc._id;
    });

    it('should stream uploaded file download with proper headers', async () => {
      const res = await request(app)
        .get(`/api/v1/fmd-sd/${createdFmdId}/documents/${uploadedDocId}/download`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.strictEqual(res.statusCode, 200);
      assert.match(res.headers['content-disposition'], /attachment/);
    });

    it('should safely delete uploaded file from database and disk storage', async () => {
      const res = await request(app)
        .delete(`/api/v1/fmd-sd/${createdFmdId}/documents/${uploadedDocId}`)
        .set('Authorization', `Bearer ${authToken}`);

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.data.uploadedDocuments.length, 0);
    });
  });

  // 11. Multi-Role RBAC & Authorization Tests
  describe('Multi-Role RBAC Enforcement (4 Roles)', () => {
    let eeToken = '';
    let daToken = '';
    let aeToken = '';
    let aeBillId = '';

    before(async () => {
      await User.create([
        {
          name: 'Exec Engineer Test',
          email: 'ee.test@tenderflow.local',
          password: 'Password12345!',
          role: 'Executive Engineer',
        },
        {
          name: 'Div Accountant Test',
          email: 'da.test@tenderflow.local',
          password: 'Password12345!',
          role: 'Divisional Accountant',
        },
        {
          name: 'Asst Engineer Test',
          email: 'ae.test@tenderflow.local',
          password: 'Password12345!',
          role: 'Assistant Engineer',
        },
      ]);

      const [eeRes, daRes, aeRes] = await Promise.all([
        request(app).post('/api/v1/auth/login').send({ email: 'ee.test@tenderflow.local', password: 'Password12345!' }),
        request(app).post('/api/v1/auth/login').send({ email: 'da.test@tenderflow.local', password: 'Password12345!' }),
        request(app).post('/api/v1/auth/login').send({ email: 'ae.test@tenderflow.local', password: 'Password12345!' }),
      ]);

      eeToken = eeRes.body.data.token;
      daToken = daRes.body.data.token;
      aeToken = aeRes.body.data.token;
    });

    it('should reject unauthenticated requests and invalid ObjectIds properly', async () => {
      const unauth = await request(app).get('/api/v1/work-orders');
      assert.strictEqual(unauth.statusCode, 401);

      const invalidId = await request(app)
        .get('/api/v1/work-orders/not-a-valid-object-id')
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(invalidId.statusCode, 400);
    });

    it('should restrict Assistant Engineer from deleting WOs, mutating FY/Subdivisions, passing bills, and releasing FMD', async () => {
      const wo = await WorkOrder.findOne();

      const fyAttempt = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${aeToken}`)
        .send({ label: '2028-2029', startDate: '2028-04-01', endDate: '2029-03-31', status: 'Upcoming' });
      assert.strictEqual(fyAttempt.statusCode, 403);

      const woDeleteAttempt = await request(app)
        .delete(`/api/v1/work-orders/${wo._id}`)
        .set('Authorization', `Bearer ${aeToken}`);
      assert.strictEqual(woDeleteAttempt.statusCode, 403);

      const billPassAttempt = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${aeToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          invoiceNumber: 'AE-PASS-DENIED-01',
          invoiceDate: '2024-07-01',
          amount: 50000,
          gstRate: 18,
          status: 'Passed',
        });
      assert.strictEqual(billPassAttempt.statusCode, 403);

      // AE can create a Submitted bill
      const billCreate = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${aeToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          invoiceNumber: 'AE-SUB-01',
          invoiceDate: '2024-07-02',
          amount: 50000,
          gstRate: 18,
          status: 'Submitted',
        });
      assert.strictEqual(billCreate.statusCode, 201);
      aeBillId = billCreate.body.data._id;

      // AE cannot release FMD
      const fmdReleaseAttempt = await request(app)
        .post('/api/v1/fmd-sd')
        .set('Authorization', `Bearer ${aeToken}`)
        .send({
          tenderNumber: 'TN-AE-REL',
          tenderTitle: 'AE Attempt Release',
          fmdStatus: 'Released',
          releaseOrderNumber: 'RO-999',
          releaseApprovalDate: '2024-07-10',
          releaseApprovingAuthority: 'AE',
          dlpClearanceStatus: true,
        });
      assert.strictEqual(fmdReleaseAttempt.statusCode, 403);
    });

    it('should allow Divisional Accountant to pass bills and block FY/Subdivision Admin deletes for EE', async () => {
      const fy = await FinancialYear.findOne();
      const eeFyDelete = await request(app)
        .delete(`/api/v1/financial-years/${fy._id}`)
        .set('Authorization', `Bearer ${eeToken}`);
      assert.strictEqual(eeFyDelete.statusCode, 403);

      const daWoCreate = await request(app)
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${daToken}`)
        .send({
          tenderNumber: 'TN-DA-01',
          workOrderNumber: 'WO-DA-01',
          workOrderDate: '2024-07-05',
          workOrderAmount: 100000,
          financialYear: '2024-2025',
        });
      assert.strictEqual(daWoCreate.statusCode, 403);

      const daPassBill = await request(app)
        .patch(`/api/v1/billing/${aeBillId}`)
        .set('Authorization', `Bearer ${daToken}`)
        .send({ status: 'Passed' });
      assert.strictEqual(daPassBill.statusCode, 200);
      assert.strictEqual(daPassBill.body.data.status, 'Passed');

      // Cleanup AE test bill via DA
      const cleanup = await request(app)
        .delete(`/api/v1/billing/${aeBillId}`)
        .set('Authorization', `Bearer ${daToken}`);
      assert.strictEqual(cleanup.statusCode, 200);
    });
  });

  // 12. Billing Authoritative Server Recalculation, 0% GST, GST TDS & Exemptions
  describe('Billing Integrity & Financial Rules (/api/v1/billing)', () => {
    it('should ignore spoofed frontend totals and preserve 0% GST, Final Bill type, GST TDS, and exemptions', async () => {
      const wo = await WorkOrder.findOne();

      // Test tampered gross/net + applyGstTds: true + sdAmountExempt: true
      const res = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          billType: 'Final Bill',
          invoiceNumber: 'FB-TAMPER-01',
          invoiceDate: '2024-08-01',
          dateOfCompletion: '2024-07-25',
          dateOfHandover: '2024-07-30',
          amount: 300000,
          gstRate: 0, // 0% exempt GST
          totalAmount: 999999, // Tampered!
          totalDeductions: 1, // Tampered!
          netPayable: 999998, // Tampered!
          deductions: {
            sdAmountExempt: true, // Should become 0 despite 5% default
            applyGstTds: true, // Should compute 2% = 6000
            royalty: 1000,
            penalty: 500,
          },
          status: 'Submitted',
        });

      assert.strictEqual(res.statusCode, 201);
      const b = res.body.data;
      assert.strictEqual(b.billType, 'Final Bill');
      assert.strictEqual(b.gstRate, 0);
      assert.strictEqual(b.gstAmount, 0);
      assert.strictEqual(b.cgst, 0);
      assert.strictEqual(b.sgst, 0);
      assert.strictEqual(b.totalAmount, 300000);
      assert.strictEqual(b.deductions.sdAmount, 0);
      assert.strictEqual(b.deductions.tdsAmount, 6000); // 2% of 300000
      assert.strictEqual(b.deductions.labourCess, 3000); // 1% of 300000
      assert.strictEqual(b.deductions.gstTdsAmount, 6000); // 2% of 300000
      assert.strictEqual(b.deductions.royalty, 1000);
      assert.strictEqual(b.deductions.penalty, 500);
      assert.strictEqual(b.totalDeductions, 16500);
      assert.strictEqual(b.netPayable, 283500);

      // Clean up test bill
      await request(app).delete(`/api/v1/billing/${b._id}`).set('Authorization', `Bearer ${authToken}`);
    });

    it('should reject handoverDate earlier than completionDate and clamp negative netPayable to 0', async () => {
      const wo = await WorkOrder.findOne();
      const badDates = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          invoiceNumber: 'INV-BAD-DATE',
          invoiceDate: '2024-08-05',
          dateOfCompletion: '2024-08-10',
          dateOfHandover: '2024-08-01',
          amount: 10000,
          gstRate: 18,
          status: 'Draft',
        });
      assert.strictEqual(badDates.statusCode, 400);

      const clampRes = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          invoiceNumber: 'INV-CLAMP-01',
          invoiceDate: '2024-08-06',
          amount: 1000,
          gstRate: 0,
          deductions: { penalty: 5000 },
          status: 'Draft',
        });
      assert.strictEqual(clampRes.statusCode, 201);
      assert.strictEqual(clampRes.body.data.netPayable, 0);
      await request(app).delete(`/api/v1/billing/${clampRes.body.data._id}`).set('Authorization', `Bearer ${authToken}`);
    });
  });

  // 13. Financial Year Boundaries, Single Active Cycle & Delete Guards
  describe('Financial Year Boundaries & Protections', () => {
    it('should enforce consecutive YYYY-YYYY and 1 Apr to 31 Mar boundaries', async () => {
      const nonConsecutive = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ label: '2025-2027', startDate: '2025-04-01', endDate: '2027-03-31', status: 'Upcoming' });
      assert.strictEqual(nonConsecutive.statusCode, 400);

      const wrongBoundary = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ label: '2026-2027', startDate: '2026-01-01', endDate: '2026-12-31', status: 'Upcoming' });
      assert.strictEqual(wrongBoundary.statusCode, 400);
    });

    it('should block deleting active FY or FY linked to work orders, and allow single active switching', async () => {
      const fy2425 = await FinancialYear.findOne({ label: '2024-2025' });
      const activeDel = await request(app)
        .delete(`/api/v1/financial-years/${fy2425._id}`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(activeDel.statusCode, 400);
      assert.strictEqual(activeDel.body.error, 'ActiveFYCannotBeDeleted');

      // Create another FY 2027-2028, switch active, verify 2024-2025 became Closed, switch back & delete 2027-2028
      const created = await request(app)
        .post('/api/v1/financial-years')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ label: '2027-2028', startDate: '2027-04-01', endDate: '2028-03-31', status: 'Active' });
      assert.strictEqual(created.statusCode, 201);
      const fy2728Id = created.body.data._id;

      const oldReloaded = await FinancialYear.findById(fy2425._id);
      assert.strictEqual(oldReloaded.isCurrent, false);
      assert.strictEqual(oldReloaded.status, 'Closed');

      // Delete linked inactive FY 2024-2025 -> still blocked by linked WorkOrder!
      const linkedDel = await request(app)
        .delete(`/api/v1/financial-years/${fy2425._id}`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(linkedDel.statusCode, 400);
      assert.strictEqual(linkedDel.body.error, 'HasAssociatedRecords');

      // Restore 2024-2025 active and safely remove unused 2027-2028
      await request(app).patch(`/api/v1/financial-years/${fy2425._id}/set-active`).set('Authorization', `Bearer ${authToken}`);
      const cleanDel = await request(app)
        .delete(`/api/v1/financial-years/${fy2728Id}`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(cleanDel.statusCode, 200);
    });
  });

  // 14. Work Order Amendments, Baseline Preservation & Delete Guards + FMD Release Gate
  describe('Amendments, Delete Integrity & FMD Release Gate', () => {
    it('should preserve immutable Work Order baseline when amendments are recorded and block parent delete when FMD/Bills/Agreements exist', async () => {
      const wo = await WorkOrder.findOne();
      const origAmt = wo.originalSanctionedAmount ?? wo.workOrderAmount;

      const patchRes = await request(app)
        .patch(`/api/v1/work-orders/${wo._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          originalSanctionedAmount: origAmt + 500000, // Try mutating original baseline
          amendments: [
            {
              referenceNumber: 'AMD-001',
              amendmentDate: '2024-09-01',
              reason: 'Additional foundation work',
              proposedAmount: origAmt + 250000,
              variationAmount: 250000,
              status: 'Pending Departmental Approval',
            },
          ],
        });
      assert.strictEqual(patchRes.statusCode, 200);
      assert.strictEqual(patchRes.body.data.originalSanctionedAmount, origAmt);
      assert.strictEqual(patchRes.body.data.amendments.length, 1);
      assert.strictEqual(patchRes.body.data.amendments[0].referenceNumber, 'AMD-001');

      // Attempt to delete WO with dependent Agreement / Billing / FmdSd -> 400
      const delWo = await request(app)
        .delete(`/api/v1/work-orders/${wo._id}`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(delWo.statusCode, 400);
      assert.strictEqual(delWo.body.error, 'HasAssociatedRecords');
    });

    it('should enforce unique Subdivision code, block delete when linked Bills exist, and reject disallowed upload MIME', async () => {
      const existingSub = await Subdivision.findOne();
      const dupCodeRes = await request(app)
        .post('/api/v1/subdivisions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Different Unit Name',
          code: existingSub.code.toLowerCase(),
          status: 'Active',
        });
      assert.strictEqual(dupCodeRes.statusCode, 409);

      const wo = await WorkOrder.findOne();
      const billSubRes = await request(app)
        .post('/api/v1/billing')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          workOrder: wo._id.toString(),
          workOrderNumber: wo.workOrderNumber,
          subdivision: existingSub._id.toString(),
          invoiceNumber: 'INV-SUB-LINK-01',
          invoiceDate: '2024-09-10',
          amount: 10000,
          gstRate: 18,
          status: 'Draft',
        });
      assert.strictEqual(billSubRes.statusCode, 201);

      const blockedSubDel = await request(app)
        .delete(`/api/v1/subdivisions/${existingSub._id}`)
        .set('Authorization', `Bearer ${authToken}`);
      assert.strictEqual(blockedSubDel.statusCode, 400);

      await request(app)
        .delete(`/api/v1/billing/${billSubRes.body.data._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      // Disallowed EXE upload to FMD custody
      const fmd = await FmdSd.findOne();
      const badUpload = await request(app)
        .post(`/api/v1/fmd-sd/${fmd._id}/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('MZ-fake-executable'), {
          filename: 'malware.exe',
          contentType: 'application/x-msdownload',
        });
      assert.ok(badUpload.statusCode >= 400 && badUpload.statusCode < 500);
    });

    it('should block FMD/SD Released status without complete release gate fields and reject invalid issueDate >= validityDate', async () => {
      const blockedRel = await request(app)
        .post('/api/v1/fmd-sd')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-GATE-01',
          tenderTitle: 'Release Gate Check',
          fmdStatus: 'Released',
          releaseOrderNumber: 'RO-101',
          dlpClearanceStatus: false, // Missing date, authority, DLP true
        });
      assert.strictEqual(blockedRel.statusCode, 400);

      const badDateOrder = await request(app)
        .post('/api/v1/fmd-sd')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-DATE-01',
          tenderTitle: 'Date Order Check',
          fmdStatus: 'Verified & Retained',
          issueDate: '2026-06-01',
          validityDate: '2026-05-01',
        });
      assert.strictEqual(badDateOrder.statusCode, 400);

      const validRel = await request(app)
        .post('/api/v1/fmd-sd')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tenderNumber: 'TN-GATE-PASS',
          tenderTitle: 'Valid Released Deposit',
          fmdStatus: 'Released',
          issueDate: '2025-04-01',
          validityDate: '2026-04-01',
          releaseOrderNumber: 'RO-VALID-01',
          releaseApprovalDate: '2026-04-15',
          releaseApprovingAuthority: 'Operations Director',
          dlpClearanceStatus: true,
          finalBillPassed: true,
          noDuesCertificate: true,
        });
      assert.strictEqual(validRel.statusCode, 201);
      assert.strictEqual(validRel.body.data.releaseOrderNumber, 'RO-VALID-01');
      assert.strictEqual(validRel.body.data.dlpClearanceStatus, true);
      await request(app).delete(`/api/v1/fmd-sd/${validRel.body.data._id}`).set('Authorization', `Bearer ${authToken}`);
    });
  });
});
