"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("../src/generated/client");
const bcrypt = require("bcrypt");
const fs = require("fs");
const path = require("path");
const prisma = new client_1.PrismaClient();
async function main() {
    const salt = await bcrypt.genSalt();
    const password = await bcrypt.hash('password123', salt);
    const users = await Promise.all([
        prisma.user.upsert({
            where: { email: 'owner@claritydesk.local' },
            update: {},
            create: { email: 'owner@claritydesk.local', name: 'Avery Owner', password },
        }),
        prisma.user.upsert({
            where: { email: 'admin@claritydesk.local' },
            update: {},
            create: { email: 'admin@claritydesk.local', name: 'Jordan Admin', password },
        }),
        prisma.user.upsert({
            where: { email: 'analyst@claritydesk.local' },
            update: {},
            create: { email: 'analyst@claritydesk.local', name: 'Riley Analyst', password },
        }),
        prisma.user.upsert({
            where: { email: 'reviewer@claritydesk.local' },
            update: {},
            create: { email: 'reviewer@claritydesk.local', name: 'Casey Reviewer', password },
        }),
        prisma.user.upsert({
            where: { email: 'viewer@claritydesk.local' },
            update: {},
            create: { email: 'viewer@claritydesk.local', name: 'Taylor Viewer', password },
        }),
    ]);
    const [owner, admin, analyst, reviewer, viewer] = users;
    const org = await prisma.organization.upsert({
        where: { slug: 'acme-corp' },
        update: {},
        create: {
            name: 'ACME Corp',
            slug: 'acme-corp',
            members: {
                create: [
                    { userId: owner.id, role: 'OWNER' },
                    { userId: admin.id, role: 'ADMIN' },
                    { userId: analyst.id, role: 'ANALYST' },
                    { userId: reviewer.id, role: 'REVIEWER' },
                    { userId: viewer.id, role: 'VIEWER' },
                ],
            },
        },
    });
    const workspaces = [
        {
            name: 'Vendor Selection',
            slug: 'vendor-selection',
            description: 'Evaluate vendor proposals, pricing, and contractual risk for the Q3 platform renewal.',
        },
        {
            name: 'Product Launch',
            slug: 'product-launch',
            description: 'Coordinate launch readiness across legal, security, operations, and marketing.',
        },
        {
            name: 'Internal Audit',
            slug: 'internal-audit',
            description: 'Audit controls, evidence, and remediation tasks for SOC2 / ISO-aligned review.',
        },
        {
            name: 'Market Expansion Review',
            slug: 'market-expansion-review',
            description: 'Assess market entry assumptions, costs, compliance constraints, and partner dependencies.',
        },
    ];
    const createdWorkspaces = await Promise.all(workspaces.map((w) => prisma.workspace.upsert({
        where: { slug: w.slug },
        update: { name: w.name, description: w.description, organizationId: org.id },
        create: {
            name: w.name,
            slug: w.slug,
            description: w.description,
            organizationId: org.id,
            members: {
                create: [
                    { userId: owner.id, role: 'OWNER' },
                    { userId: admin.id, role: 'ADMIN' },
                    { userId: analyst.id, role: 'ANALYST' },
                    { userId: reviewer.id, role: 'REVIEWER' },
                    { userId: viewer.id, role: 'VIEWER' },
                ],
            },
        },
    })));
    const demoFilesDir = path.join(process.cwd(), '..', '..', 'demo-files');
    fs.mkdirSync(demoFilesDir, { recursive: true });
    const sampleFiles = [
        {
            name: 'vendor-proposal.txt',
            content: 'NimbusCRM Vendor Proposal (Excerpt)\n\nPricing:\n- Base subscription: $48,000 / year\n- Implementation services: $22,500 one-time\n\nSecurity:\n- Data encryption at rest: AES-256\n- SOC 2 Type II: In progress (target Q4)\n\nSLA:\n- Uptime commitment: 99.9%\n- Support response: P1 within 1 hour\n',
        },
        {
            name: 'pricing-sheet.csv',
            content: 'tier,monthly_cost,users_included,overage_per_user\nStandard,4200,50,60\nEnterprise,6900,100,55\nGovCloud,8200,100,70\n',
        },
        {
            name: 'risk-register.txt',
            content: 'Risk Register (Q3)\n\n1) Data residency ambiguity for EU customers.\n2) Contract termination clause lacks pro-rata refund.\n3) Integration timeline depends on vendor PS availability.\n',
        },
        {
            name: 'meeting-transcript.txt',
            content: 'Meeting Transcript (Ops/Legal)\n\nLegal: We need explicit SOC 2 Type II evidence before procurement sign-off.\nOps: Vendor says 99.9% uptime, but they can only commit to 99.5% for our region.\nSecurity: Clarify encryption key management and audit logging retention.\n',
        },
        {
            name: 'contract-summary.txt',
            content: 'Contract Summary\n\n- Term: 24 months\n- Renewal: Auto-renew unless notice 60 days prior\n- Uptime SLA: 99.5% (regional)\n- Liability cap: 12 months fees\n',
        },
    ];
    for (const f of sampleFiles) {
        const p = path.join(demoFilesDir, f.name);
        if (!fs.existsSync(p))
            fs.writeFileSync(p, f.content, 'utf-8');
    }
    for (const ws of createdWorkspaces) {
        const existingDocs = await prisma.document.count({ where: { workspaceId: ws.id } });
        if (existingDocs > 0)
            continue;
        const doc1 = await prisma.document.create({
            data: {
                workspaceId: ws.id,
                title: ws.slug === 'vendor-selection' ? 'NimbusCRM Proposal' : `${ws.name} Brief`,
                filename: 'seeded.txt',
                mimetype: 'text/plain',
                url: `demo-files/${ws.slug}-seed.txt`,
                status: 'READY',
            },
        });
        await prisma.documentVersion.create({
            data: {
                documentId: doc1.id,
                version: 1,
                content: `Workspace: ${ws.name}\n\nSeeded context for a realistic demo.\n\nThis document anchors the workspace narrative and references the sample files in demo-files/.`,
            },
        });
        await prisma.documentSummary.create({
            data: {
                documentId: doc1.id,
                content: 'Executive summary:\n- Workspace seeded for demo realism.\n- Includes evidence, tasks, and contradictions to showcase end-to-end flow.\n',
            },
        });
        await prisma.extractedFact.createMany({
            data: [
                { documentId: doc1.id, fact: 'SOC 2 Type II evidence requested prior to final approval', category: 'Risk' },
                { documentId: doc1.id, fact: 'Uptime SLA discrepancy between proposal and contract summary', category: 'Risk' },
                { documentId: doc1.id, fact: 'Implementation services one-time cost: $22,500', category: 'Metric' },
            ],
        });
        const run = await prisma.comparisonRun.create({
            data: { workspaceId: ws.id, title: `${ws.name}: Evidence Comparison` },
        });
        await prisma.comparisonItem.createMany({
            data: [
                {
                    comparisonRunId: run.id,
                    criteria: 'SLA / Uptime',
                    result: 'Proposal states 99.9% uptime; contract summary indicates 99.5% regional SLA. Needs reconciliation.',
                    documentIds: [doc1.id],
                },
                {
                    comparisonRunId: run.id,
                    criteria: 'Security posture',
                    result: 'SOC 2 Type II is “in progress”; approval gated on evidence and timeline.',
                    documentIds: [doc1.id],
                },
            ],
        });
        const contradiction = await prisma.contradiction.create({
            data: {
                comparisonRunId: run.id,
                topic: 'Uptime SLA mismatch',
                description: 'Proposal advertises 99.9% uptime but contract summary only commits to 99.5% regional SLA.',
                severity: 'HIGH',
                sourceAId: doc1.id,
                sourceBId: doc1.id,
            },
        });
        await prisma.task.create({
            data: {
                workspaceId: ws.id,
                contradictionId: contradiction.id,
                title: 'Confirm final SLA language and region coverage',
                description: 'Procurement cannot proceed until SLA commitment is consistent across proposal and contract.',
                assigneeId: analyst.id,
                status: 'TODO',
            },
        });
        await prisma.followUpDraft.create({
            data: {
                workspaceId: ws.id,
                topic: 'SLA clarification request',
                type: 'EMAIL',
                content: 'Subject: Clarification on SLA commitment\n\nHi team,\n\nDuring our review we noticed the proposal references 99.9% uptime, while the contract summary indicates a 99.5% regional SLA. Can you confirm the final committed uptime and the applicable regions?\n\nThanks,\nClarityDesk Review\n',
            },
        });
        await prisma.decisionMemo.create({
            data: {
                workspaceId: ws.id,
                title: `${ws.name}: Decision Memo (Seeded)`,
                content: '# Recommendation (Seeded)\n\n**Status:** Pending clarification\n\n## Key Findings\n- SLA language differs across artifacts.\n- SOC 2 Type II timeline is a gating factor.\n\n## Next actions\n- Confirm SLA commitment and regions.\n- Request SOC 2 evidence and target dates.\n',
            },
        });
        await prisma.activityLog.createMany({
            data: [
                { userId: owner.id, action: 'WORKSPACE_CREATED', details: { workspaceSlug: ws.slug, workspaceName: ws.name } },
                { userId: analyst.id, documentId: doc1.id, action: 'DOCUMENT_UPLOADED', details: { title: doc1.title } },
                { userId: analyst.id, documentId: doc1.id, action: 'SUMMARY_GENERATED', details: { documentId: doc1.id } },
                { userId: analyst.id, action: 'COMPARISON_RUN_CREATED', details: { comparisonRunId: run.id } },
                { userId: analyst.id, action: 'CONTRADICTION_DETECTED', details: { contradictionId: contradiction.id, severity: 'HIGH' } },
                { userId: analyst.id, action: 'TASK_CREATED', details: { workspaceId: ws.id } },
            ],
        });
    }
    console.log('Seed completed.', {
        organization: { id: org.id, slug: org.slug },
        users: users.map((u) => ({ email: u.email })),
        workspaces: createdWorkspaces.map((w) => ({ slug: w.slug })),
        demoFilesDir,
    });
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map