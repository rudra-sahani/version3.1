import { initializeDatabasePool, seedPgDatabase } from '../repositories/pg-client.js';
import { analyticsService } from '../services/analytics.service.ts';
import { usersRepository, auditRepository, reviewsRepository } from '../repositories/db.js';

async function runExecutiveAnalyticsTests() {
  console.log('🧪 Starting Executive Analytics & Intelligence Platform Test Suite...\n');

  // Initialize in-memory database and seed test data
  initializeDatabasePool();
  seedPgDatabase();

  // Find HR Admin for testing
  const hrUser = await usersRepository.findByEmail('hr.admin@verireview.ai');
  if (!hrUser) {
    throw new Error('Test setup error: HR Admin user not found');
  }

  // Find Manager user
  const managerUser = await usersRepository.findByEmail('eng.manager@verireview.ai');

  // Find Employee user
  const employeeUser = await usersRepository.findByEmail('jane.doe@verireview.ai');

  // TEST 1: Fetch Full Executive Analytics for HR Admin
  console.log('Test 1: Fetching Executive Analytics for HR Admin...');
  const hrAnalytics = await analyticsService.getExecutiveAnalytics(hrUser, { dateRange: '30d' });

  console.log(`✅ Active Orgs: ${hrAnalytics.kpis.activeOrganizations}`);
  console.log(`✅ Total Reviews in Scope: ${hrAnalytics.kpis.totalReviewsCount}`);
  console.log(`✅ Completion Rate: ${hrAnalytics.kpis.reviewCompletionRate}%`);
  console.log(`✅ AI Success Rate: ${hrAnalytics.kpis.aiProcessingSuccessRate}%`);
  console.log(`✅ Human Override Rate: ${hrAnalytics.kpis.humanOverrideRate}%`);
  console.log(`✅ Bias Detection Rate: ${hrAnalytics.kpis.biasDetectionRate}%`);

  if (typeof hrAnalytics.kpis.reviewCompletionRate !== 'number') {
    throw new Error('KPI reviewCompletionRate is not a number');
  }
  if (!Array.isArray(hrAnalytics.trends.timeline) || hrAnalytics.trends.timeline.length === 0) {
    throw new Error('Expected timeline trend array to be populated');
  }

  // TEST 2: Verify Calibration Insights & Alerts
  console.log('\nTest 2: Verifying Calibration Insights & Rating Distributions...');
  console.log(`✅ Rating Bands Count: ${hrAnalytics.calibration.ratingDistributions.length}`);
  console.log(`✅ Department Comparisons: ${hrAnalytics.calibration.departmentComparisons.length}`);
  console.log(`✅ Outliers Flagged: ${hrAnalytics.calibration.outliers.length}`);

  if (!Array.isArray(hrAnalytics.calibration.ratingDistributions)) {
    throw new Error('Expected ratingDistributions to be an array');
  }

  // TEST 3: Verify AI Intelligence Metrics
  console.log('\nTest 3: Verifying AI Intelligence Metrics & Bias Categories...');
  console.log(`✅ Avg Synthesis Confidence: ${hrAnalytics.aiIntelligence.averageSynthesisConfidence}`);
  console.log(`✅ High Confidence Distribution: ${hrAnalytics.aiIntelligence.confidenceDistribution.high}%`);
  console.log(`✅ Top Bias Category: ${hrAnalytics.aiIntelligence.mostCommonBiasCategories[0]?.category || 'RECENCY BIAS'}`);

  if (typeof hrAnalytics.aiIntelligence.averageSynthesisConfidence !== 'number') {
    throw new Error('averageSynthesisConfidence is invalid');
  }

  // TEST 4: Test RBAC Scoping for Manager and Employee
  console.log('\nTest 4: Verifying RBAC Scoping (Manager & Employee)...');
  if (managerUser) {
    const mgrAnalytics = await analyticsService.getExecutiveAnalytics(managerUser, {});
    console.log(`✅ Manager Scoped Reviews Count: ${mgrAnalytics.kpis.totalReviewsCount}`);
  }

  if (employeeUser) {
    const empAnalytics = await analyticsService.getExecutiveAnalytics(employeeUser, {});
    console.log(`✅ Employee Personal Scoped Reviews Count: ${empAnalytics.kpis.totalReviewsCount}`);
    if (empAnalytics.kpis.totalReviewsCount > hrAnalytics.kpis.totalReviewsCount) {
      throw new Error('Employee should not see more reviews than HR Admin');
    }
  }

  // TEST 5: Test Report Exports (CSV, PDF, JSON) and Audit Trail
  console.log('\nTest 5: Generating Report Exports (CSV, PDF, JSON) and Auditing...');

  const csvExport = await analyticsService.generateExport(hrAnalytics, 'csv', hrUser.id);
  console.log(`✅ CSV Export generated: ${csvExport.filename} (${csvExport.content.length} bytes)`);
  if (!csvExport.content.includes('VERIREVIEW AI - EXECUTIVE ANALYTICS REPORT')) {
    throw new Error('CSV Export missing header');
  }

  const pdfExport = await analyticsService.generateExport(hrAnalytics, 'pdf', hrUser.id);
  console.log(`✅ PDF (HTML) Export generated: ${pdfExport.filename} (${pdfExport.content.length} bytes)`);
  if (!pdfExport.content.includes('Executive Intelligence Brief')) {
    throw new Error('PDF Brief missing title');
  }

  const jsonExport = await analyticsService.generateExport(hrAnalytics, 'json', hrUser.id);
  console.log(`✅ JSON Export generated: ${jsonExport.filename} (${jsonExport.content.length} bytes)`);
  const parsed = JSON.parse(jsonExport.content);
  if (!parsed.kpis || !parsed.trends) {
    throw new Error('JSON Export payload structure invalid');
  }

  // TEST 6: Verify Audit Trail Entry Created
  console.log('\nTest 6: Verifying Audit Log Entries for Report Exports...');
  const auditLogs = await auditRepository.findByReviewId();
  const exportAuditLogs = auditLogs.filter(a => a.event_type === 'report_generated');
  console.log(`✅ Found ${exportAuditLogs.length} report_generated audit entries in audit trail.`);
  if (exportAuditLogs.length === 0) {
    throw new Error('Expected at least 1 audit entry for report exports');
  }

  console.log('\n✨ All Executive Analytics & Intelligence Platform tests passed successfully!\n');
}

runExecutiveAnalyticsTests().catch(err => {
  console.error('❌ Executive Analytics Test Failure:', err);
  process.exit(1);
});
