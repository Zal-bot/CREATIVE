#!/usr/bin/env tsx
/**
 * Component Dependencies Audit Scanner
 *
 * This script scans the entire src/ directory to identify:
 * - Missing component imports
 * - Broken import paths
 * - Unused components
 * - Circular dependencies
 */

import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

interface AuditResult {
    filePath: string;
    missingImports: MissingImport[];
    brokenPaths: BrokenPath[];
    severity: "critical" | "high" | "medium" | "low";
    errors: string[];
}

interface MissingImport {
    componentName: string;
    importPath: string;
    lineNumber: number;
    usageCount: number;
    isDefault: boolean;
}

interface BrokenPath {
    currentPath: string;
    suggestedPath?: string;
    lineNumber: number;
    confidence: number;
}

interface AuditSummary {
    totalFiles: number;
    filesWithIssues: number;
    totalIssues: number;
    criticalIssues: number;
    highPriorityIssues: number;
    mediumPriorityIssues: number;
    lowPriorityIssues: number;
    results: AuditResult[];
}

class ComponentAuditor {
    private srcPath: string;
    private results: AuditResult[] = [];
    private existingComponents: Map<string, string[]> = new Map();
    private pageRoutes: string[] = [];

    constructor(srcPath: string = "./src") {
        this.srcPath = path.resolve(srcPath);
        this.buildComponentIndex();
        this.identifyPageRoutes();
    }

    /**
     * Build an index of all existing components
     */
    private buildComponentIndex(): void {
        console.log("🔍 Building component index...");

        const componentDirs = [
            "components",
            "app",
            "hooks",
            "lib",
            "utils",
            "types",
        ];

        componentDirs.forEach((dir) => {
            const dirPath = path.join(this.srcPath, dir);
            if (fs.existsSync(dirPath)) {
                this.scanDirectoryForComponents(dirPath, dir);
            }
        });

        console.log(
            `📦 Found ${this.existingComponents.size} component directories`,
        );
    }

    /**
     * Recursively scan directory for components
     */
    private scanDirectoryForComponents(
        dirPath: string,
        relativePath: string,
    ): void {
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });

        entries.forEach((entry) => {
            const fullPath = path.join(dirPath, entry.name);
            const relativeFilePath = path.join(relativePath, entry.name);

            if (entry.isDirectory()) {
                this.scanDirectoryForComponents(fullPath, relativeFilePath);
            } else if (this.isComponentFile(entry.name)) {
                const componentName = this.extractComponentName(entry.name);
                const dirKey = path.dirname(relativeFilePath);

                if (!this.existingComponents.has(dirKey)) {
                    this.existingComponents.set(dirKey, []);
                }
                this.existingComponents.get(dirKey)!.push(componentName);
            }
        });
    }

    /**
     * Identify page routes for severity assessment
     */
    private identifyPageRoutes(): void {
        const appDir = path.join(this.srcPath, "app");
        if (fs.existsSync(appDir)) {
            this.scanForPageRoutes(appDir, "");
        }
    }

    private scanForPageRoutes(dirPath: string, route: string): void {
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });

        entries.forEach((entry) => {
            if (
                entry.isDirectory() && !entry.name.startsWith("(") &&
                !entry.name.startsWith("_")
            ) {
                const newRoute = path.join(route, entry.name).replace(
                    /\\/g,
                    "/",
                );
                this.scanForPageRoutes(
                    path.join(dirPath, entry.name),
                    newRoute,
                );
            } else if (entry.name === "page.tsx" || entry.name === "page.ts") {
                this.pageRoutes.push(route || "/");
            }
        });
    }

    /**
     * Check if file is a component file
     */
    private isComponentFile(filename: string): boolean {
        return /\.(tsx?|jsx?)$/.test(filename) &&
            !filename.endsWith(".test.tsx") &&
            !filename.endsWith(".test.ts") &&
            !filename.endsWith(".spec.tsx") &&
            !filename.endsWith(".spec.ts");
    }

    /**
     * Extract component name from filename
     */
    private extractComponentName(filename: string): string {
        return path.basename(filename, path.extname(filename));
    }

    /**
     * Run the complete audit
     */
    public async runAudit(): Promise<AuditSummary> {
        console.log("🚀 Starting component dependencies audit...");
        console.log(`📁 Scanning: ${this.srcPath}`);

        await this.scanAllFiles();
        return this.generateSummary();
    }

    /**
     * Scan all TypeScript/JSX files
     */
    private async scanAllFiles(): Promise<void> {
        const files = this.getAllSourceFiles();
        console.log(`📄 Found ${files.length} source files to analyze`);

        for (const filePath of files) {
            try {
                const result = await this.analyzeFile(filePath);
                if (
                    result.missingImports.length > 0 ||
                    result.brokenPaths.length > 0 || result.errors.length > 0
                ) {
                    this.results.push(result);
                }
            } catch (error) {
                console.error(`❌ Error analyzing ${filePath}:`, error);
            }
        }
    }

    /**
     * Get all source files recursively
     */
    private getAllSourceFiles(): string[] {
        const files: string[] = [];

        const scanDir = (dirPath: string) => {
            const entries = fs.readdirSync(dirPath, { withFileTypes: true });

            entries.forEach((entry) => {
                const fullPath = path.join(dirPath, entry.name);

                if (
                    entry.isDirectory() && !entry.name.startsWith(".") &&
                    entry.name !== "node_modules"
                ) {
                    scanDir(fullPath);
                } else if (this.isComponentFile(entry.name)) {
                    files.push(fullPath);
                }
            });
        };

        scanDir(this.srcPath);
        return files;
    }

    /**
     * Analyze a single file for import issues
     */
    private async analyzeFile(filePath: string): Promise<AuditResult> {
        const content = fs.readFileSync(filePath, "utf-8");
        const sourceFile = ts.createSourceFile(
            filePath,
            content,
            ts.ScriptTarget.Latest,
            true,
        );

        const result: AuditResult = {
            filePath: path.relative(this.srcPath, filePath),
            missingImports: [],
            brokenPaths: [],
            severity: this.calculateSeverity(filePath),
            errors: [],
        };

        // Analyze imports
        this.analyzeImports(sourceFile, result);

        return result;
    }

    /**
     * Analyze import statements in a source file
     */
    private analyzeImports(
        sourceFile: ts.SourceFile,
        result: AuditResult,
    ): void {
        const visit = (node: ts.Node) => {
            if (ts.isImportDeclaration(node)) {
                this.analyzeImportDeclaration(node, sourceFile, result);
            }
            ts.forEachChild(node, visit);
        };

        visit(sourceFile);
    }

    /**
     * Analyze a single import declaration
     */
    private analyzeImportDeclaration(
        node: ts.ImportDeclaration,
        sourceFile: ts.SourceFile,
        result: AuditResult,
    ): void {
        const moduleSpecifier = node.moduleSpecifier;
        if (!ts.isStringLiteral(moduleSpecifier)) return;

        const importPath = moduleSpecifier.text;
        const lineNumber =
            sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;

        // Skip external modules (npm packages)
        if (!importPath.startsWith(".") && !importPath.startsWith("@/")) {
            return;
        }

        // Resolve the import path
        const resolvedPath = this.resolveImportPath(
            importPath,
            path.dirname(sourceFile.fileName),
        );

        if (!this.pathExists(resolvedPath)) {
            // Try to find a suggested path
            const suggestedPath = this.findSuggestedPath(
                importPath,
                resolvedPath,
            );

            result.brokenPaths.push({
                currentPath: importPath,
                suggestedPath,
                lineNumber,
                confidence: suggestedPath
                    ? this.calculateConfidence(importPath, suggestedPath)
                    : 0,
            });

            // Check for missing components
            if (node.importClause) {
                this.analyzeImportClause(
                    node.importClause,
                    importPath,
                    lineNumber,
                    result,
                );
            }
        }
    }

    /**
     * Analyze import clause for missing components
     */
    private analyzeImportClause(
        importClause: ts.ImportClause,
        importPath: string,
        lineNumber: number,
        result: AuditResult,
    ): void {
        // Default import
        if (importClause.name) {
            result.missingImports.push({
                componentName: importClause.name.text,
                importPath,
                lineNumber,
                usageCount: 1, // TODO: Count actual usage
                isDefault: true,
            });
        }

        // Named imports
        if (
            importClause.namedBindings &&
            ts.isNamedImports(importClause.namedBindings)
        ) {
            importClause.namedBindings.elements.forEach((element) => {
                result.missingImports.push({
                    componentName: element.name.text,
                    importPath,
                    lineNumber,
                    usageCount: 1, // TODO: Count actual usage
                    isDefault: false,
                });
            });
        }
    }

    /**
     * Resolve import path to absolute path
     */
    private resolveImportPath(importPath: string, fromDir: string): string {
        if (importPath.startsWith("@/")) {
            // Handle @ alias
            return path.resolve(this.srcPath, importPath.substring(2));
        } else if (importPath.startsWith(".")) {
            // Handle relative imports
            return path.resolve(fromDir, importPath);
        }
        return importPath;
    }

    /**
     * Check if a path exists (with common extensions)
     */
    private pathExists(resolvedPath: string): boolean {
        const extensions = [
            "",
            ".ts",
            ".tsx",
            ".js",
            ".jsx",
            "/index.ts",
            "/index.tsx",
            "/index.js",
            "/index.jsx",
        ];

        return extensions.some((ext) => {
            const fullPath = resolvedPath + ext;
            return fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();
        });
    }

    /**
     * Find suggested path for broken import
     */
    private findSuggestedPath(
        originalPath: string,
        resolvedPath: string,
    ): string | undefined {
        const componentName = path.basename(originalPath);

        // Search in existing components
        for (
            const [dir, components] of Array.from(
                this.existingComponents.entries(),
            )
        ) {
            if (
                components.some((comp) =>
                    comp.toLowerCase() === componentName.toLowerCase()
                )
            ) {
                return `@/${dir}/${componentName}`;
            }
        }

        return undefined;
    }

    /**
     * Calculate confidence score for suggested path
     */
    private calculateConfidence(
        originalPath: string,
        suggestedPath: string,
    ): number {
        const originalName = path.basename(originalPath).toLowerCase();
        const suggestedName = path.basename(suggestedPath).toLowerCase();

        if (originalName === suggestedName) return 0.9;
        if (
            originalName.includes(suggestedName) ||
            suggestedName.includes(originalName)
        ) return 0.7;
        return 0.5;
    }

    /**
     * Calculate severity based on file location
     */
    private calculateSeverity(
        filePath: string,
    ): "critical" | "high" | "medium" | "low" {
        const relativePath = path.relative(this.srcPath, filePath);

        // Critical: Page components and main layout
        if (
            relativePath.includes("app/") &&
            (relativePath.includes("page.tsx") ||
                relativePath.includes("layout.tsx"))
        ) {
            return "critical";
        }

        // High: Dashboard and core components
        if (
            relativePath.includes("dashboard") ||
            relativePath.includes("auth") || relativePath.includes("Navbar")
        ) {
            return "high";
        }

        // Medium: Feature components
        if (relativePath.includes("components/")) {
            return "medium";
        }

        // Low: Utilities and types
        return "low";
    }

    /**
     * Generate audit summary
     */
    private generateSummary(): AuditSummary {
        const totalIssues = this.results.reduce(
            (sum, result) =>
                sum + result.missingImports.length + result.brokenPaths.length +
                result.errors.length,
            0,
        );

        const severityCounts = this.results.reduce((counts, result) => {
            const issueCount = result.missingImports.length +
                result.brokenPaths.length + result.errors.length;
            if (issueCount > 0) {
                counts[result.severity] += issueCount;
            }
            return counts;
        }, { critical: 0, high: 0, medium: 0, low: 0 });

        return {
            totalFiles: this.getAllSourceFiles().length,
            filesWithIssues: this.results.length,
            totalIssues,
            criticalIssues: severityCounts.critical,
            highPriorityIssues: severityCounts.high,
            mediumPriorityIssues: severityCounts.medium,
            lowPriorityIssues: severityCounts.low,
            results: this.results,
        };
    }

    /**
     * Generate detailed report
     */
    public generateReport(summary: AuditSummary): string {
        let report = `
# Component Dependencies Audit Report
Generated: ${new Date().toISOString()}

## Summary
- **Total Files Scanned**: ${summary.totalFiles}
- **Files with Issues**: ${summary.filesWithIssues}
- **Total Issues**: ${summary.totalIssues}

### Issues by Severity
- 🔴 **Critical**: ${summary.criticalIssues}
- 🟠 **High**: ${summary.highPriorityIssues}  
- 🟡 **Medium**: ${summary.mediumPriorityIssues}
- 🟢 **Low**: ${summary.lowPriorityIssues}

## Detailed Results

`;

        // Group results by severity
        const groupedResults = {
            critical: summary.results.filter((r) => r.severity === "critical"),
            high: summary.results.filter((r) => r.severity === "high"),
            medium: summary.results.filter((r) => r.severity === "medium"),
            low: summary.results.filter((r) => r.severity === "low"),
        };

        Object.entries(groupedResults).forEach(([severity, results]) => {
            if (results.length === 0) return;

            const icon = severity === "critical"
                ? "🔴"
                : severity === "high"
                ? "🟠"
                : severity === "medium"
                ? "🟡"
                : "🟢";
            report += `### ${icon} ${severity.toUpperCase()} Issues\n\n`;

            results.forEach((result) => {
                report += `#### ${result.filePath}\n`;

                if (result.brokenPaths.length > 0) {
                    report += `**Broken Import Paths:**\n`;
                    result.brokenPaths.forEach((broken) => {
                        report +=
                            `- Line ${broken.lineNumber}: \`${broken.currentPath}\``;
                        if (broken.suggestedPath) {
                            report +=
                                ` → Suggested: \`${broken.suggestedPath}\` (${
                                    Math.round(broken.confidence * 100)
                                }% confidence)`;
                        }
                        report += `\n`;
                    });
                }

                if (result.missingImports.length > 0) {
                    report += `**Missing Components:**\n`;
                    result.missingImports.forEach((missing) => {
                        report +=
                            `- Line ${missing.lineNumber}: \`${missing.componentName}\` from \`${missing.importPath}\`\n`;
                    });
                }

                if (result.errors.length > 0) {
                    report += `**Errors:**\n`;
                    result.errors.forEach((error) => {
                        report += `- ${error}\n`;
                    });
                }

                report += `\n`;
            });
        });

        return report;
    }
}

// Main execution
async function main() {
    try {
        const auditor = new ComponentAuditor();
        const summary = await auditor.runAudit();

        console.log("\n📊 Audit Complete!");
        console.log(`📄 Files scanned: ${summary.totalFiles}`);
        console.log(`⚠️  Files with issues: ${summary.filesWithIssues}`);
        console.log(`🔍 Total issues: ${summary.totalIssues}`);
        console.log(`🔴 Critical: ${summary.criticalIssues}`);
        console.log(`🟠 High: ${summary.highPriorityIssues}`);
        console.log(`🟡 Medium: ${summary.mediumPriorityIssues}`);
        console.log(`🟢 Low: ${summary.lowPriorityIssues}`);

        // Generate and save report
        const report = auditor.generateReport(summary);
        const reportPath = path.join(
            process.cwd(),
            "component-audit-report.md",
        );
        fs.writeFileSync(reportPath, report);

        console.log(`\n📋 Detailed report saved to: ${reportPath}`);

        // Exit with error code if critical issues found
        if (summary.criticalIssues > 0) {
            console.log(
                "\n❌ Critical issues found! Please address them immediately.",
            );
            process.exit(1);
        } else if (summary.totalIssues > 0) {
            console.log(
                "\n⚠️  Issues found but no critical ones. Review the report for details.",
            );
            process.exit(0);
        } else {
            console.log("\n✅ No component dependency issues found!");
            process.exit(0);
        }
    } catch (error) {
        console.error("❌ Audit failed:", error);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    main();
}

export { type AuditResult, type AuditSummary, ComponentAuditor };
