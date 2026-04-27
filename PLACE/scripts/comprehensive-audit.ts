#!/usr/bin/env tsx
/**
 * Comprehensive Application Audit
 * 
 * This script runs all audit checks and generates a final comprehensive report
 * on the health of the application's component dependencies and page functionality.
 */

import * as fs from 'fs';
import * as path from 'path';
import { ComponentAuditor, type AuditSummary } from './audit-components';
import { PageVerifier, type VerificationSummary } from './verify-pages';

interface ComprehensiveAuditResult {
  timestamp: string;
  componentAudit: AuditSummary;
  pageVerification: VerificationSummary;
  overallStatus: 'healthy' | 'warning' | 'critical';
  recommendations: string[];
  nextSteps: string[];
}

class ComprehensiveAuditor {
  private srcPath: string;

  constructor(srcPath: string = './src') {
    this.srcPath = path.resolve(srcPath);
  }

  /**
   * Run comprehensive audit
   */
  public async runComprehensiveAudit(): Promise<ComprehensiveAuditResult> {
    console.log('🚀 Starting comprehensive application audit...');
    console.log('=' .repeat(60));

    // Run component audit
    console.log('\n📦 PHASE 1: Component Dependencies Audit');
    console.log('-'.repeat(40));
    const componentAuditor = new ComponentAuditor(this.srcPath);
    const componentAudit = await componentAuditor.runAudit();

    // Run page verification
    console.log('\n📄 PHASE 2: Page Verification');
    console.log('-'.repeat(40));
    const pageVerifier = new PageVerifier(this.srcPath);
    const pageVerification = await pageVerifier.runVerification();

    // Analyze results and generate recommendations
    const result: ComprehensiveAuditResult = {
      timestamp: new Date().toISOString(),
      componentAudit,
      pageVerification,
      overallStatus: this.calculateOverallStatus(componentAudit, pageVerification),
      recommendations: this.generateRecommendations(componentAudit, pageVerification),
      nextSteps: this.generateNextSteps(componentAudit, pageVerification)
    };

    return result;
  }

  /**
   * Calculate overall application health status
   */
  private calculateOverallStatus(
    componentAudit: AuditSummary,
    pageVerification: VerificationSummary
  ): 'healthy' | 'warning' | 'critical' {
    // Critical if any critical component issues or failed pages
    if (componentAudit.criticalIssues > 0 || pageVerification.failedPages > 0) {
      return 'critical';
    }

    // Warning if high priority issues or warning pages
    if (componentAudit.highPriorityIssues > 0 || 
        componentAudit.mediumPriorityIssues > 0 || 
        pageVerification.warningPages > 0) {
      return 'warning';
    }

    return 'healthy';
  }

  /**
   * Generate recommendations based on audit results
   */
  private generateRecommendations(
    componentAudit: AuditSummary,
    pageVerification: VerificationSummary
  ): string[] {
    const recommendations: string[] = [];

    // Component-related recommendations
    if (componentAudit.criticalIssues > 0) {
      recommendations.push('🔴 URGENT: Fix critical component dependencies immediately to prevent application crashes');
    }

    if (componentAudit.highPriorityIssues > 0) {
      recommendations.push('🟠 HIGH: Resolve high-priority component issues to improve application stability');
    }

    if (componentAudit.mediumPriorityIssues > 0) {
      recommendations.push('🟡 MEDIUM: Address medium-priority component issues during next development cycle');
    }

    if (componentAudit.lowPriorityIssues > 0) {
      recommendations.push('🟢 LOW: Clean up low-priority component issues when convenient');
    }

    // Page-related recommendations
    if (pageVerification.failedPages > 0) {
      recommendations.push('🔴 URGENT: Fix failed pages to restore user access to critical functionality');
    }

    if (pageVerification.warningPages > 0) {
      recommendations.push('🟡 MEDIUM: Review and clean up page warnings to improve code quality');
    }

    // General recommendations
    if (componentAudit.totalIssues === 0 && pageVerification.failedPages === 0) {
      recommendations.push('✅ EXCELLENT: Application has clean component dependencies and all pages load successfully');
      recommendations.push('🚀 READY: Application is stable and ready for feature development');
    }

    // Development workflow recommendations
    recommendations.push('🔄 PROCESS: Run component audit regularly during development to catch issues early');
    recommendations.push('🧪 TESTING: Implement automated testing to prevent regression of fixed issues');

    return recommendations;
  }

  /**
   * Generate next steps based on audit results
   */
  private generateNextSteps(
    componentAudit: AuditSummary,
    pageVerification: VerificationSummary
  ): string[] {
    const nextSteps: string[] = [];

    if (componentAudit.criticalIssues > 0 || pageVerification.failedPages > 0) {
      nextSteps.push('1. Address all critical issues immediately');
      nextSteps.push('2. Test affected pages thoroughly after fixes');
      nextSteps.push('3. Re-run comprehensive audit to verify fixes');
    } else if (componentAudit.totalIssues > 0 || pageVerification.warningPages > 0) {
      nextSteps.push('1. Review and prioritize remaining issues');
      nextSteps.push('2. Clean up console statements and hardcoded URLs');
      nextSteps.push('3. Implement proper error handling where missing');
      nextSteps.push('4. Consider moving to next development phase');
    } else {
      nextSteps.push('1. ✅ Component Dependencies Audit: COMPLETE');
      nextSteps.push('2. 🚀 Ready to proceed to Phase 2: Core Feature Completion');
      nextSteps.push('3. 📋 Consider implementing Job Management completion');
      nextSteps.push('4. 👤 Consider implementing User Profile system');
    }

    return nextSteps;
  }

  /**
   * Generate comprehensive report
   */
  public generateComprehensiveReport(result: ComprehensiveAuditResult): string {
    const statusIcon = result.overallStatus === 'healthy' ? '✅' : 
                      result.overallStatus === 'warning' ? '⚠️' : '🔴';

    let report = `
# 🔍 Comprehensive Application Audit Report

**Generated:** ${new Date(result.timestamp).toLocaleString()}  
**Overall Status:** ${statusIcon} ${result.overallStatus.toUpperCase()}

---

## 📊 Executive Summary

### Component Dependencies Health
- **Files Scanned:** ${result.componentAudit.totalFiles}
- **Issues Found:** ${result.componentAudit.totalIssues}
- **Critical Issues:** ${result.componentAudit.criticalIssues} 🔴
- **High Priority:** ${result.componentAudit.highPriorityIssues} 🟠
- **Medium Priority:** ${result.componentAudit.mediumPriorityIssues} 🟡
- **Low Priority:** ${result.componentAudit.lowPriorityIssues} 🟢

### Page Functionality Health
- **Total Pages:** ${result.pageVerification.totalPages}
- **Passed:** ${result.pageVerification.passedPages} ✅
- **Failed:** ${result.pageVerification.failedPages} ❌
- **Warnings:** ${result.pageVerification.warningPages} ⚠️

---

## 🎯 Key Findings

### ✅ Strengths
`;

    // Add strengths based on results
    if (result.componentAudit.criticalIssues === 0) {
      report += `- No critical component dependency issues found\n`;
    }
    if (result.pageVerification.failedPages === 0) {
      report += `- All application pages load successfully\n`;
    }
    if (result.componentAudit.totalIssues === 0) {
      report += `- Clean component architecture with no dependency issues\n`;
    }

    report += `
### ⚠️ Areas for Improvement
`;

    // Add areas for improvement
    if (result.pageVerification.warningPages > 0) {
      report += `- ${result.pageVerification.warningPages} pages contain development warnings (console statements, hardcoded URLs)\n`;
    }
    if (result.componentAudit.lowPriorityIssues > 0) {
      report += `- ${result.componentAudit.lowPriorityIssues} low-priority component issues for cleanup\n`;
    }

    report += `
---

## 🚀 Recommendations

`;

    result.recommendations.forEach(rec => {
      report += `${rec}\n\n`;
    });

    report += `
---

## 📋 Next Steps

`;

    result.nextSteps.forEach((step, index) => {
      report += `${step}\n`;
    });

    report += `
---

## 📈 Development Readiness Assessment

`;

    if (result.overallStatus === 'healthy') {
      report += `
### 🟢 READY FOR DEVELOPMENT

Your application has passed the comprehensive audit with flying colors! 

**What this means:**
- ✅ All component dependencies are properly resolved
- ✅ All pages load without critical errors  
- ✅ Application architecture is stable and maintainable
- ✅ Ready to proceed with feature development

**Recommended next phase:** Core Feature Completion (Job Management, User Profiles, Messaging)
`;
    } else if (result.overallStatus === 'warning') {
      report += `
### 🟡 READY WITH MINOR CLEANUP

Your application is functional but has some areas for improvement.

**What this means:**
- ✅ No critical blocking issues
- ⚠️ Some warnings that should be addressed
- 🔧 Minor cleanup recommended before major feature development
- 📈 Good foundation for continued development

**Recommended action:** Address warnings, then proceed with feature development
`;
    } else {
      report += `
### 🔴 REQUIRES IMMEDIATE ATTENTION

Critical issues found that need immediate resolution.

**What this means:**
- ❌ Critical component or page issues blocking functionality
- 🚨 User experience may be impacted
- 🔧 Must fix before proceeding with development
- ⏰ High priority for immediate resolution

**Recommended action:** Stop feature development and fix critical issues immediately
`;
    }

    report += `
---

## 🔄 Continuous Monitoring

To maintain application health:

1. **Run audits regularly:** \`npm run audit:components\` and \`npm run verify:pages\`
2. **Before major releases:** Always run comprehensive audit
3. **During development:** Monitor for new dependency issues
4. **Code reviews:** Check for proper import paths and component usage

---

*This report was generated automatically by the Component Dependencies Audit system.*
*For questions or issues, review the detailed component and page reports.*
`;

    return report;
  }
}

// Main execution
async function main() {
  try {
    const auditor = new ComprehensiveAuditor();
    const result = await auditor.runComprehensiveAudit();
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 COMPREHENSIVE AUDIT COMPLETE');
    console.log('='.repeat(60));
    
    const statusIcon = result.overallStatus === 'healthy' ? '✅' : 
                      result.overallStatus === 'warning' ? '⚠️' : '🔴';
    
    console.log(`\n${statusIcon} Overall Status: ${result.overallStatus.toUpperCase()}`);
    console.log(`📦 Component Issues: ${result.componentAudit.totalIssues}`);
    console.log(`📄 Page Issues: ${result.pageVerification.failedPages} failed, ${result.pageVerification.warningPages} warnings`);

    // Generate and save comprehensive report
    const report = auditor.generateComprehensiveReport(result);
    const reportPath = path.join(process.cwd(), 'comprehensive-audit-report.md');
    fs.writeFileSync(reportPath, report);
    
    console.log(`\n📋 Comprehensive report saved to: ${reportPath}`);

    // Show key recommendations
    console.log('\n🎯 Key Recommendations:');
    result.recommendations.slice(0, 3).forEach(rec => {
      console.log(`   ${rec}`);
    });

    console.log('\n📋 Next Steps:');
    result.nextSteps.slice(0, 3).forEach(step => {
      console.log(`   ${step}`);
    });

    // Exit with appropriate code
    if (result.overallStatus === 'critical') {
      console.log('\n🔴 CRITICAL ISSUES FOUND - Immediate action required!');
      process.exit(1);
    } else if (result.overallStatus === 'warning') {
      console.log('\n⚠️  Minor issues found - Review and address when convenient');
      process.exit(0);
    } else {
      console.log('\n✅ APPLICATION HEALTHY - Ready for development!');
      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Comprehensive audit failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { ComprehensiveAuditor, type ComprehensiveAuditResult };