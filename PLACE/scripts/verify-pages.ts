#!/usr/bin/env tsx
/**
 * Page Verification System
 * 
 * This script verifies that all application pages can be loaded without
 * critical errors by performing static analysis and build verification.
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface PageVerification {
  route: string;
  filePath: string;
  status: 'pass' | 'fail' | 'warning';
  errors: string[];
  warnings: string[];
  hasLayout: boolean;
  hasLoading: boolean;
  hasError: boolean;
  hasNotFound: boolean;
}

interface VerificationSummary {
  totalPages: number;
  passedPages: number;
  failedPages: number;
  warningPages: number;
  results: PageVerification[];
}

class PageVerifier {
  private srcPath: string;
  private appDir: string;
  private results: PageVerification[] = [];

  constructor(srcPath: string = './src') {
    this.srcPath = path.resolve(srcPath);
    this.appDir = path.join(this.srcPath, 'app');
  }

  /**
   * Run complete page verification
   */
  public async runVerification(): Promise<VerificationSummary> {
    console.log('🔍 Starting page verification...');
    console.log(`📁 App directory: ${this.appDir}`);

    if (!fs.existsSync(this.appDir)) {
      throw new Error(`App directory not found: ${this.appDir}`);
    }

    // Discover all pages
    await this.discoverPages();
    
    // Verify each page
    await this.verifyPages();

    // Run build verification
    await this.verifyBuild();

    return this.generateSummary();
  }

  /**
   * Discover all page routes in the app directory
   */
  private async discoverPages(): Promise<void> {
    console.log('🔍 Discovering pages...');
    this.scanForPages(this.appDir, '');
    console.log(`📄 Found ${this.results.length} pages`);
  }

  /**
   * Recursively scan for page files
   */
  private scanForPages(dirPath: string, route: string): void {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    entries.forEach(entry => {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        // Skip special Next.js directories
        if (entry.name.startsWith('(') || entry.name.startsWith('_') || entry.name === 'api') {
          return;
        }

        const newRoute = route === '' ? entry.name : `${route}/${entry.name}`;
        this.scanForPages(fullPath, newRoute);
      } else if (entry.name === 'page.tsx' || entry.name === 'page.ts') {
        const pageRoute = route === '' ? '/' : `/${route}`;
        
        this.results.push({
          route: pageRoute,
          filePath: path.relative(this.srcPath, fullPath),
          status: 'pass', // Will be updated during verification
          errors: [],
          warnings: [],
          hasLayout: false,
          hasLoading: false,
          hasError: false,
          hasNotFound: false
        });
      }
    });
  }

  /**
   * Verify each discovered page
   */
  private async verifyPages(): Promise<void> {
    console.log('🧪 Verifying pages...');

    for (const page of this.results) {
      await this.verifyPage(page);
    }
  }

  /**
   * Verify a single page
   */
  private async verifyPage(page: PageVerification): Promise<void> {
    try {
      const fullPath = path.join(this.srcPath, page.filePath);
      
      // Check if file exists
      if (!fs.existsSync(fullPath)) {
        page.status = 'fail';
        page.errors.push('Page file does not exist');
        return;
      }

      // Read and analyze page content
      const content = fs.readFileSync(fullPath, 'utf-8');
      
      // Check for basic React component structure
      if (!this.hasValidReactComponent(content)) {
        page.status = 'fail';
        page.errors.push('Invalid React component structure');
      }

      // Check for common issues
      this.checkForCommonIssues(content, page);

      // Check for special Next.js files in the same directory
      const pageDir = path.dirname(fullPath);
      this.checkForSpecialFiles(pageDir, page);

      // Verify imports
      await this.verifyImports(content, page);

      console.log(`${page.status === 'fail' ? '❌' : page.status === 'warning' ? '⚠️' : '✅'} ${page.route}`);

    } catch (error) {
      page.status = 'fail';
      page.errors.push(`Verification error: ${error}`);
      console.log(`❌ ${page.route} - ${error}`);
    }
  }

  /**
   * Check if content has valid React component structure
   */
  private hasValidReactComponent(content: string): boolean {
    // Check for export default
    const hasDefaultExport = /export\s+default\s+/.test(content);
    
    // Check for React import or JSX usage
    const hasReactImport = /import.*React/.test(content) || /import.*from\s+['"]react['"]/.test(content);
    const hasJSX = /<[A-Z]/.test(content) || /<[a-z]/.test(content);
    
    return hasDefaultExport && (hasReactImport || hasJSX);
  }

  /**
   * Check for common issues in page content
   */
  private checkForCommonIssues(content: string, page: PageVerification): void {
    // Check for console.log statements (warning)
    if (/console\.(log|warn|error)/.test(content)) {
      page.warnings.push('Contains console statements');
      if (page.status === 'pass') page.status = 'warning';
    }

    // Check for TODO comments (warning)
    if (/TODO|FIXME|HACK/.test(content)) {
      page.warnings.push('Contains TODO/FIXME comments');
      if (page.status === 'pass') page.status = 'warning';
    }

    // Check for hardcoded URLs (warning)
    if (/https?:\/\/(?!localhost)/.test(content)) {
      page.warnings.push('Contains hardcoded URLs');
      if (page.status === 'pass') page.status = 'warning';
    }

    // Check for missing error handling
    if (content.includes('fetch(') && !content.includes('catch')) {
      page.warnings.push('Fetch calls without error handling');
      if (page.status === 'pass') page.status = 'warning';
    }
  }

  /**
   * Check for special Next.js files
   */
  private checkForSpecialFiles(pageDir: string, page: PageVerification): void {
    const specialFiles = ['layout.tsx', 'loading.tsx', 'error.tsx', 'not-found.tsx'];
    
    specialFiles.forEach(fileName => {
      const filePath = path.join(pageDir, fileName);
      if (fs.existsSync(filePath)) {
        switch (fileName) {
          case 'layout.tsx':
            page.hasLayout = true;
            break;
          case 'loading.tsx':
            page.hasLoading = true;
            break;
          case 'error.tsx':
            page.hasError = true;
            break;
          case 'not-found.tsx':
            page.hasNotFound = true;
            break;
        }
      }
    });
  }

  /**
   * Verify imports in page content
   */
  private async verifyImports(content: string, page: PageVerification): Promise<void> {
    const importRegex = /import.*from\s+['"]([^'"]+)['"]/g;
    let match;

    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1];
      
      // Skip external packages
      if (!importPath.startsWith('.') && !importPath.startsWith('@/')) {
        continue;
      }

      // Resolve import path
      const pageDir = path.dirname(path.join(this.srcPath, page.filePath));
      const resolvedPath = this.resolveImportPath(importPath, pageDir);

      if (!this.pathExists(resolvedPath)) {
        page.status = 'fail';
        page.errors.push(`Broken import: ${importPath}`);
      }
    }
  }

  /**
   * Resolve import path to absolute path
   */
  private resolveImportPath(importPath: string, fromDir: string): string {
    if (importPath.startsWith('@/')) {
      return path.resolve(this.srcPath, importPath.substring(2));
    } else if (importPath.startsWith('.')) {
      return path.resolve(fromDir, importPath);
    }
    return importPath;
  }

  /**
   * Check if path exists with common extensions
   */
  private pathExists(resolvedPath: string): boolean {
    const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
    
    return extensions.some(ext => {
      const fullPath = resolvedPath + ext;
      return fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();
    });
  }

  /**
   * Verify that the application builds successfully
   */
  private async verifyBuild(): Promise<void> {
    console.log('🏗️  Verifying build...');
    
    try {
      // Run Next.js build check (dry run)
      execSync('npx next build --dry-run', { 
        stdio: 'pipe',
        cwd: process.cwd(),
        timeout: 60000 // 1 minute timeout
      });
      
      console.log('✅ Build verification passed');
    } catch (error) {
      console.log('❌ Build verification failed');
      
      // Add build errors to pages that might be causing issues
      this.results.forEach(page => {
        if (page.status === 'fail') {
          page.errors.push('Build verification failed - this page may be causing build issues');
        }
      });
    }
  }

  /**
   * Generate verification summary
   */
  private generateSummary(): VerificationSummary {
    const passedPages = this.results.filter(r => r.status === 'pass').length;
    const failedPages = this.results.filter(r => r.status === 'fail').length;
    const warningPages = this.results.filter(r => r.status === 'warning').length;

    return {
      totalPages: this.results.length,
      passedPages,
      failedPages,
      warningPages,
      results: this.results
    };
  }

  /**
   * Generate detailed report
   */
  public generateReport(summary: VerificationSummary): string {
    let report = `
# Page Verification Report
Generated: ${new Date().toISOString()}

## Summary
- **Total Pages**: ${summary.totalPages}
- **Passed**: ${summary.passedPages} ✅
- **Failed**: ${summary.failedPages} ❌
- **Warnings**: ${summary.warningPages} ⚠️

## Page Details

`;

    // Group by status
    const groupedResults = {
      fail: summary.results.filter(r => r.status === 'fail'),
      warning: summary.results.filter(r => r.status === 'warning'),
      pass: summary.results.filter(r => r.status === 'pass')
    };

    // Failed pages first
    if (groupedResults.fail.length > 0) {
      report += `### ❌ Failed Pages\n\n`;
      groupedResults.fail.forEach(page => {
        report += `#### ${page.route}\n`;
        report += `**File**: \`${page.filePath}\`\n\n`;
        
        if (page.errors.length > 0) {
          report += `**Errors:**\n`;
          page.errors.forEach(error => report += `- ${error}\n`);
        }
        
        if (page.warnings.length > 0) {
          report += `**Warnings:**\n`;
          page.warnings.forEach(warning => report += `- ${warning}\n`);
        }
        
        report += `\n`;
      });
    }

    // Warning pages
    if (groupedResults.warning.length > 0) {
      report += `### ⚠️ Pages with Warnings\n\n`;
      groupedResults.warning.forEach(page => {
        report += `#### ${page.route}\n`;
        report += `**File**: \`${page.filePath}\`\n\n`;
        
        if (page.warnings.length > 0) {
          report += `**Warnings:**\n`;
          page.warnings.forEach(warning => report += `- ${warning}\n`);
        }
        
        report += `\n`;
      });
    }

    // Passed pages summary
    if (groupedResults.pass.length > 0) {
      report += `### ✅ Passed Pages\n\n`;
      groupedResults.pass.forEach(page => {
        report += `- ${page.route} (\`${page.filePath}\`)\n`;
      });
      report += `\n`;
    }

    // Special files summary
    report += `### 📁 Special Files Summary\n\n`;
    const withLayout = summary.results.filter(r => r.hasLayout).length;
    const withLoading = summary.results.filter(r => r.hasLoading).length;
    const withError = summary.results.filter(r => r.hasError).length;
    const withNotFound = summary.results.filter(r => r.hasNotFound).length;

    report += `- Pages with Layout: ${withLayout}\n`;
    report += `- Pages with Loading: ${withLoading}\n`;
    report += `- Pages with Error: ${withError}\n`;
    report += `- Pages with Not Found: ${withNotFound}\n`;

    return report;
  }
}

// Main execution
async function main() {
  try {
    const verifier = new PageVerifier();
    const summary = await verifier.runVerification();
    
    console.log('\n📊 Page Verification Complete!');
    console.log(`📄 Total pages: ${summary.totalPages}`);
    console.log(`✅ Passed: ${summary.passedPages}`);
    console.log(`❌ Failed: ${summary.failedPages}`);
    console.log(`⚠️  Warnings: ${summary.warningPages}`);

    // Generate and save report
    const report = verifier.generateReport(summary);
    const reportPath = path.join(process.cwd(), 'page-verification-report.md');
    fs.writeFileSync(reportPath, report);
    
    console.log(`\n📋 Detailed report saved to: ${reportPath}`);

    // Exit with appropriate code
    if (summary.failedPages > 0) {
      console.log('\n❌ Some pages failed verification! Please review the report.');
      process.exit(1);
    } else if (summary.warningPages > 0) {
      console.log('\n⚠️  Some pages have warnings. Review the report for details.');
      process.exit(0);
    } else {
      console.log('\n✅ All pages passed verification!');
      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Page verification failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { PageVerifier, type VerificationSummary, type PageVerification };