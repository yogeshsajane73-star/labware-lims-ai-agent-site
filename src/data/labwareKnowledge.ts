export type KnowledgeCategory =
  | 'All Topics'
  | 'Core Architecture'
  | 'LIMS Basic & Scripting'
  | 'Workflows & OOS'
  | 'Stability & ELN'
  | 'Integrations & LabStation'
  | 'Compliance & Reporting';

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: Exclude<KnowledgeCategory, 'All Topics'>;
  versionScope: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Principal Architect';
  readTime: string;
  summary: string;
  keyTables: string[];
  sections: {
    heading: string;
    body: string;
    bullets?: string[];
    codeTitle?: string;
    codeLanguage?: 'lims-basic' | 'sql' | 'json';
    code?: string;
  }[];
  pitfalls: string[];
  agentPrompt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  category: Exclude<KnowledgeCategory, 'All Topics'>;
  tags: string[];
  answer: string;
  technicalNote?: string;
  codeSnippet?: {
    title: string;
    code: string;
  };
  agentPrompt: string;
}

export interface LifecycleStage {
  code: 'U' | 'I' | 'P' | 'C' | 'A' | 'R';
  name: string;
  roleOwner: string;
  summary: string;
  nextStates: string[];
  tablesUpdated: string[];
  workflowHooks: string[];
  complianceRule: string;
  limsBasicSample: string;
}

export interface SchemaTableSpec {
  tableName: string;
  purpose: string;
  primaryKey: string;
  foreignKeys: string[];
  keyColumns: { column: string; type: string; description: string }[];
}

export const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  'All Topics',
  'Core Architecture',
  'LIMS Basic & Scripting',
  'Workflows & OOS',
  'Stability & ELN',
  'Integrations & LabStation',
  'Compliance & Reporting',
];

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    code: 'U',
    name: 'Unreceived',
    roleOwner: 'Scheduler / ERP Interface / Stability Pull Engine',
    summary:
      'Sample record is pre-logged from a Stability Protocol pull schedule, Environmental Monitoring calendar, or SAP QM Inspection Lot before physical arrival at the lab bench.',
    nextStates: ['I (Incomplete / Received)', 'X (Cancelled)'],
    tablesUpdated: ['SAMPLE (STATUS = U)', 'AUDIT_TRAIL'],
    workflowHooks: ['Pre-Login Template Prompt Rules', 'Stability Pull Schedule Trigger'],
    complianceRule:
      'Receipt timestamp (RECD_DATE) remains blank until physical chain-of-custody scan confirms arrival.',
    limsBasicSample: `SELECT SAMPLE WHERE STATUS = "U" AND LOCATION = "QC_STABILITY"\nGET SAMPLE.SAMPLE_NUMBER INTO sNum\n/* Sample awaits physical barcode receipt */`,
  },
  {
    code: 'I',
    name: 'Incomplete (Logged In)',
    roleOwner: 'Sample Coordinator / QC Reception',
    summary:
      'Sample is physically logged in or received, barcode labels are printed, and assigned Tests are instantiated from the Product Specification or Test List.',
    nextStates: ['P (In Progress)', 'C (Complete)', 'X (Cancelled)'],
    tablesUpdated: ['SAMPLE (STATUS = I, RECD_DATE)', 'TEST (STATUS = I)', 'RESULT (STATUS = N)'],
    workflowHooks: ['Sample Login Event', 'Auto-Assign Test List', 'Zebra ZPL Barcode Print Trigger'],
    complianceRule:
      'All sample metadata (PRODUCT, LOT, GRADE, SAMPLED_DATE) is captured with user attribution in AUDIT_TRAIL.',
    limsBasicSample: `OPEN SAMPLE sNum\nPUT "QC-LAB-02" INTO SAMPLE.LAB\nPUT "I" INTO SAMPLE.STATUS\n/* Tests instantiated from PRODUCT_SPEC */`,
  },
  {
    code: 'P',
    name: 'In Progress',
    roleOwner: 'QC Analyst / Instrument Operator',
    summary:
      'At least one Test has partial or entered results, or an ELN worksheet/instrument run has been initiated. Calculated components evaluate dynamically as inputs arrive.',
    nextStates: ['C (Complete)', 'R (Rejected)'],
    tablesUpdated: ['SAMPLE (STATUS = P)', 'TEST (STATUS = P)', 'RESULT (ENTRY, NUMERIC_ENTRY, IN_SPEC)'],
    workflowHooks: ['Result Entry Formatting Rule', 'Calculation Rule', 'Spec Limit Evaluation', 'LabStation Import'],
    complianceRule:
      'Modifying an already-saved result triggers mandatory Reason Code capture and preserves prior value in AUDIT_TRAIL.',
    limsBasicSample: `OPEN RESULT rNum\nPUT "99.42" INTO RESULT.ENTRY\n/* Trigger spec check against PRODUCT_SPEC */\nCALL CHECK_SPEC_LIMITS(rNum)`,
  },
  {
    code: 'C',
    name: 'Complete',
    roleOwner: 'Senior QC Analyst / Peer Reviewer',
    summary:
      'Every required Test and mandatory Result on the Sample has been entered and validated. The Sample is locked from casual edits and queued for QA/Supervisor review.',
    nextStates: ['A (Authorized)', 'R (Rejected)', 'P (Reactivated via Privileged Action)'],
    tablesUpdated: ['SAMPLE (STATUS = C, DATE_COMPLETED)', 'TEST (STATUS = C)', 'RESULT (STATUS = E)'],
    workflowHooks: ['OnTestComplete', 'OnSampleComplete', 'OOS Investigation Auto-Trigger'],
    complianceRule:
      'If any component is Out-of-Specification (IN_SPEC = F), Visual Workflow routes the sample into an OOS review gate before authorization.',
    limsBasicSample: `/* Check if all active tests are Complete */\nSELECT TEST WHERE SAMPLE_NUMBER = sNum AND STATUS <> "C" AND STATUS <> "X"\nIF FOUND = FALSE THEN\n  PUT "C" INTO SAMPLE.STATUS\nENDIF`,
  },
  {
    code: 'A',
    name: 'Authorized',
    roleOwner: 'QA Reviewer / Lab Supervisor',
    summary:
      'Final electronic signature applied. Sample results are immutable, Certificate of Analysis (COA) is unlocked, and Usage Decision can be transmitted to SAP QM or ERP.',
    nextStates: ['Immutable Terminal State (Requires QA Unauthorize Privilege to Reopen)'],
    tablesUpdated: ['SAMPLE (STATUS = A, AUTHORIZED_BY, DATE_AUTHORIZED)', 'LOT (DISPOSITION)', 'AUDIT_TRAIL'],
    workflowHooks: ['21 CFR Part 11 E-Sign Prompt', 'COA Crystal/Jaspersoft Generation', 'ERP Usage Decision Outbound'],
    complianceRule:
      '21 CFR Part 11 requires password re-entry + signature meaning ("Approved for Release"). Audit trail logs signer identity and UTC timestamp.',
    limsBasicSample: `/* Executed post-signature in Workflow Event */\nCALL GENERATE_COA_PDF(sNum)\nCALL SEND_SAP_USAGE_DECISION(sNum, "ACCEPT")`,
  },
  {
    code: 'R',
    name: 'Rejected',
    roleOwner: 'QA Reviewer / OOS Investigator',
    summary:
      'Sample failed specification or experienced invalid analytical execution (e.g., system suitability failure). Triggers retest, resample, or formal batch rejection workflow.',
    nextStates: ['Retest / Resample Child Sample Linked', 'Lot Rejected'],
    tablesUpdated: ['SAMPLE (STATUS = R)', 'TEST (STATUS = R)', 'INVESTIGATION / DEVIATION_LINK'],
    workflowHooks: ['OnReject Event', 'Retest Test Creation', 'QA Notification Email'],
    complianceRule:
      'Original failed values remain permanently visible in the database and audit trail; never overwritten or deleted.',
    limsBasicSample: `/* Spawn linked retest while preserving rejected record */\nPUT "R" INTO TEST.STATUS\nCALL CREATE_RETEST(sNum, tName, "OOS_CONFIRMATORY")`,
  },
];

export const CORE_SCHEMA_TABLES: SchemaTableSpec[] = [
  {
    tableName: 'SAMPLE',
    purpose: 'Central analytical specimen record tracking receipt, location, product, lot, workflow state, and authorization.',
    primaryKey: 'SAMPLE_NUMBER',
    foreignKeys: ['LOT -> LOT.LOT_NUMBER', 'PRODUCT -> PRODUCT.NAME', 'PROJECT -> PROJECT.NAME', 'TEMPLATE -> SAMPLE_TEMPLATE.NAME'],
    keyColumns: [
      { column: 'SAMPLE_NUMBER', type: 'INTEGER', description: 'Unique sequential sample identifier (PK).' },
      { column: 'ID_NUMERIC / TEXT_ID', type: 'VARCHAR', description: 'Formatted human-readable sample ID (e.g., QC-2026-00412).' },
      { column: 'STATUS', type: 'CHAR(1)', description: 'Lifecycle flag: U, I, P, C, A, R, X.' },
      { column: 'PRODUCT / GRADE / STAGE', type: 'VARCHAR', description: 'Links sample to active specification matrix.' },
      { column: 'LOT', type: 'INTEGER', description: 'Parent manufacturing or raw material lot reference.' },
    ],
  },
  {
    tableName: 'TEST',
    purpose: 'Instance of an Analysis assigned to a Sample; tracks analyst assignment, instrument used, and test status.',
    primaryKey: 'TEST_NUMBER',
    foreignKeys: ['SAMPLE_NUMBER -> SAMPLE.SAMPLE_NUMBER', 'ANALYSIS -> ANALYSIS.NAME', 'INSTRUMENT -> INSTRUMENT.NAME'],
    keyColumns: [
      { column: 'TEST_NUMBER', type: 'INTEGER', description: 'Unique test instance identifier (PK).' },
      { column: 'SAMPLE_NUMBER', type: 'INTEGER', description: 'Parent Sample FK.' },
      { column: 'ANALYSIS', type: 'VARCHAR', description: 'Master Analysis method name.' },
      { column: 'REPLICATE_COUNT', type: 'INTEGER', description: 'Number of replicate determinations expected.' },
      { column: 'STATUS', type: 'CHAR(1)', description: 'Test status (I, P, C, A, R, X).' },
    ],
  },
  {
    tableName: 'RESULT',
    purpose: 'Individual reportable or intermediate component measurement belonging to a Test instance.',
    primaryKey: 'RESULT_NUMBER',
    foreignKeys: ['TEST_NUMBER -> TEST.TEST_NUMBER', 'SAMPLE_NUMBER -> SAMPLE.SAMPLE_NUMBER'],
    keyColumns: [
      { column: 'RESULT_NUMBER', type: 'INTEGER', description: 'Unique result row identifier (PK).' },
      { column: 'NAME', type: 'VARCHAR', description: 'Component name from the Analysis.' },
      { column: 'ENTRY', type: 'VARCHAR', description: 'Raw or formatted text representation including qualifiers (<, >).' },
      { column: 'NUMERIC_ENTRY', type: 'FLOAT', description: 'Numeric parsed value for spec comparisons & trending.' },
      { column: 'IN_SPEC', type: 'CHAR(1)', description: 'T/F compliance flag evaluated against PRODUCT_SPEC.' },
    ],
  },
  {
    tableName: 'ANALYSIS & COMPONENT',
    purpose: 'Master data blueprint defining test methods, result components, units, rounding, and calculation formulas.',
    primaryKey: 'NAME + VERSION',
    foreignKeys: ['COMPONENT.ANALYSIS -> ANALYSIS.NAME'],
    keyColumns: [
      { column: 'ANALYSIS.NAME', type: 'VARCHAR', description: 'Method identifier (e.g., HPLC_ASSAY_USP).' },
      { column: 'ANALYSIS.VERSION', type: 'INTEGER', description: 'Controlled version number for GMP change control.' },
      { column: 'COMPONENT.RESULT_TYPE', type: 'CHAR(1)', description: 'N (Numeric), T (Text), L (List), K (Calculated), B (Boolean).' },
      { column: 'COMPONENT.CALCULATION', type: 'VARCHAR', description: 'LIMS Basic routine or inline formula expression.' },
      { column: 'COMPONENT.PLACES', type: 'INTEGER', description: 'Decimal places or significant figures configuration.' },
    ],
  },
  {
    tableName: 'PRODUCT_SPEC',
    purpose: 'Specification limits per Product, Grade, Stage, Analysis, and Component including tiered Alert/Action bounds.',
    primaryKey: 'SPEC_RULE_ID',
    foreignKeys: ['PRODUCT -> PRODUCT.NAME', 'ANALYSIS -> ANALYSIS.NAME'],
    keyColumns: [
      { column: 'PRODUCT / VERSION', type: 'VARCHAR / INT', description: 'Controlled product specification version.' },
      { column: 'MIN_VALUE / MAX_VALUE', type: 'VARCHAR', description: 'Release specification lower and upper acceptance limits.' },
      { column: 'ALERT_MIN / ACTION_MIN', type: 'VARCHAR', description: 'Internal warning thresholds stricter than release limits.' },
      { column: 'SPEC_TYPE', type: 'VARCHAR', description: 'Release, Stability, Shelf-Life, or In-Process tier.' },
    ],
  },
  {
    tableName: 'AUDIT_TRAIL',
    purpose: 'Immutable 21 CFR Part 11 compliance ledger recording every insert, update, status transition, and e-signature.',
    primaryKey: 'AUDIT_SEQUENCE',
    foreignKeys: ['KEY_VALUE -> Target Table PK', 'USER_NAME -> USERS.NAME'],
    keyColumns: [
      { column: 'TABLE_NAME / FIELD_NAME', type: 'VARCHAR', description: 'Exact database table and column modified.' },
      { column: 'OLD_VALUE / NEW_VALUE', type: 'VARCHAR', description: 'Before and after snapshot of the data change.' },
      { column: 'REASON', type: 'VARCHAR', description: 'Structured Reason Code + analyst justification.' },
      { column: 'CHANGED_ON', type: 'DATETIME', description: 'Server-synchronized tamper-evident timestamp.' },
    ],
  },
];

export const KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  {
    id: 'core-master-data-hierarchy',
    title: 'Master Data Architecture: Product, Spec, Analysis & Component',
    category: 'Core Architecture',
    versionScope: 'LabWare v7 & v8',
    difficulty: 'Foundational',
    readTime: '6 min read',
    summary:
      'How LabWare separates reusable analytical methods (Analysis/Component) from material acceptance criteria (Product/Grade/Stage Specifications) to prevent master data duplication.',
    keyTables: ['PRODUCT', 'PRODUCT_SPEC', 'TEST_LIST', 'ANALYSIS', 'COMPONENT'],
    sections: [
      {
        heading: 'Separation of Method and Specification',
        body: 'A foundational design rule in LabWare LIMS is decoupling what you measure from what makes it pass. An Analysis (such as pH_USP791 or HPLC_ASSAY) defines the analytical procedure, instruments, and Components (pH_Value, Peak_Area, Assay_Pct). A Product Specification binds those generic Analyses to a specific material, Grade (e.g., Raw Material vs. Finished Drug Product), and Stage (Release vs. Stability), applying distinct Min/Max limits.',
        bullets: [
          'Analysis Versioning: Updating a method creates a new controlled version without retroactively altering historical completed Samples.',
          'Component Types: Numeric (N), Text (T), List (L), Calculated (K), Date (D), and Boolean (B) govern UI validation and spec comparison.',
          'Test Lists: Reusable bundles of Analyses (e.g., USP Purified Water Full Panel) assigned dynamically by Product or Sampling Point.',
        ],
      },
      {
        heading: 'Querying Active Spec Limits Safely',
        body: 'When writing custom reports or LIMS Basic validation checks, always filter by the active version stored on the Sample rather than assuming the latest Product version.',
        codeTitle: 'SQL — Inspect Sample Results with Specification Bounds',
        codeLanguage: 'sql',
        code: `SELECT
  s.ID_NUMERIC AS Sample_ID,
  t.ANALYSIS,
  r.NAME AS Component,
  r.ENTRY AS Reported_Value,
  r.IN_SPEC,
  ps.MIN_VALUE,
  ps.MAX_VALUE
FROM SAMPLE s
JOIN TEST t ON t.SAMPLE_NUMBER = s.SAMPLE_NUMBER
JOIN RESULT r ON r.TEST_NUMBER = t.TEST_NUMBER
LEFT JOIN PRODUCT_SPEC ps
  ON ps.PRODUCT = s.PRODUCT
  AND ps.VERSION = s.PRODUCT_VERSION
  AND ps.GRADE = s.PRODUCT_GRADE
  AND ps.ANALYSIS = t.ANALYSIS
  AND ps.COMPONENT = r.NAME
WHERE s.STATUS IN ('C', 'A')
  AND t.STATUS <> 'X';`,
      },
    ],
    pitfalls: [
      'Creating duplicate Analyses per product instead of parameterizing limits inside PRODUCT_SPEC.',
      'Forgetting to match PRODUCT_VERSION and GRADE when joining PRODUCT_SPEC in custom reports.',
    ],
    agentPrompt:
      'Explain how to structure Product, Grade, Stage, and Test Lists in LabWare LIMS when the same finished product has both Release and EU Import testing specs.',
  },
  {
    id: 'lims-basic-scripting-patterns',
    title: 'LIMS Basic Deep Dive: Subroutines, Record Manipulation & SQL',
    category: 'LIMS Basic & Scripting',
    versionScope: 'LabWare v6 / v7 / v8',
    difficulty: 'Intermediate',
    readTime: '8 min read',
    summary:
      'Idiomatic patterns for LabWare’s proprietary scripting engine across Calculations, Prompt Rules, Action Buttons, and Background Automation Scripts.',
    keyTables: ['SUBROUTINE', 'USER_PROGRAM', 'AUTOMATION_SCRIPT', 'CALCULATION', 'RESULT'],
    sections: [
      {
        heading: 'Understanding Execution Contexts',
        body: 'LIMS Basic executes in distinct contexts depending on where it is attached. Calculation rules operate synchronously in memory during Result Entry, whereas Automation Scripts run server-side or via Background Processors without UI dialogs.',
        bullets: [
          'Never call interactive UI commands (DIALOG, MsgBox) inside Background Server or Web Portal non-interactive scripts.',
          'Use OPEN / GET / PUT when working with LabWare business objects so Audit Trail and Status triggers fire automatically.',
          'Reserve raw SQL updates strictly for read-only lookups (SqlQuery); never bypass LabWare business logic with direct SQL INSERT/UPDATE on GMP tables.',
        ],
      },
      {
        heading: 'Example: Potency-Corrected Assay Calculation Subroutine',
        body: 'A typical GMP calculation subroutine reads moisture and standard purity components from the current test, guards against divide-by-zero or missing entries, and formats output to USP rounding standards.',
        codeTitle: 'LIMS Basic — Assay Calculation Subroutine',
        codeLanguage: 'lims-basic',
        code: `SUBROUTINE CALC_ANHYDROUS_ASSAY(nTestNum, sCompName)
  /* Retrieve raw assay and Karl Fischer moisture from current test */
  SELECT RESULT WHERE TEST_NUMBER = nTestNum AND NAME = "ASSAY_AS_IS"
  IF FOUND = FALSE THEN
    RETURN ""
  ENDIF
  GET RESULT.NUMERIC_ENTRY INTO dAssayAsIs

  SELECT RESULT WHERE TEST_NUMBER = nTestNum AND NAME = "WATER_KF"
  IF FOUND = FALSE THEN
    RETURN ""
  ENDIF
  GET RESULT.NUMERIC_ENTRY INTO dWaterPct

  /* Guard against invalid denominator */
  IF (100 - dWaterPct) <= 0 THEN
    RETURN "ERROR: INVALID_KF"
  ENDIF

  dAnhydrous = (dAssayAsIs * 100) / (100 - dWaterPct)
  sFormatted = FormatNumber(dAnhydrous, 2)
  RETURN sFormatted
END SUBROUTINE`,
      },
    ],
    pitfalls: [
      'Using direct SQL UPDATE statements on SAMPLE or RESULT, which completely bypasses 21 CFR Part 11 audit trail logging.',
      'Leaving unclosed record locks or heavy nested SELECT loops inside Result Entry formatting rules, causing UI lag.',
    ],
    agentPrompt:
      'Write a clean LIMS Basic subroutine for an Action Button that checks all tests on a sample and auto-calculates an average across replicate results.',
  },
  {
    id: 'visual-workflows-and-oos',
    title: 'Visual Workflows, OOS Routing & Retest Governance',
    category: 'Workflows & OOS',
    versionScope: 'LabWare v7.2+ & v8',
    difficulty: 'Principal Architect',
    readTime: '7 min read',
    summary:
      'Replacing brittle legacy status-event hooks with deterministic Visual Workflows that enforce GMP Phase I/Phase II OOS investigations and controlled retesting.',
    keyTables: ['WORKFLOW', 'WORKFLOW_EVENT', 'WORKFLOW_NODE', 'SAMPLE', 'TEST'],
    sections: [
      {
        heading: 'Visual Workflows vs. Classic Event Triggers',
        body: 'LabWare Visual Workflows model the complete state machine of a Sample, Lot, or Investigation visually using Nodes (states), Transitions (valid paths), and Events (LIMS Basic or system actions executed on transition).',
        bullets: [
          'Enforces Role-Based Guard Conditions: Only users in QA_REVIEWER privilege group can trigger Authorize transition.',
          'Deterministic OOS Gate: If RESULT.IN_SPEC = "F" at Test Completion, the workflow locks normal Authorization and routes the Sample to OOS_PHASE_1.',
          'Linked Retest Traceability: Creates child Retest entries linked via ORIGINAL_TEST_NUMBER so initial OOS data is never overwritten.',
        ],
      },
      {
        heading: 'Phase I Laboratory Investigation Checkpoints',
        body: 'When an Out-of-Specification result occurs, the Visual Workflow captures a structured checklist before permitting any confirmatory retest:',
        bullets: [
          'Verify instrument calibration status and system suitability acceptance criteria.',
          'Check sample preparation glassware, dilution calculations, and standard expiry.',
          'Require Supervisor electronic signature to invalidate an analytical error or authorize duplicate re-preparations.',
        ],
      },
    ],
    pitfalls: [
      'Allowing analysts to delete or re-enter a failing test without spawning a formal Retest or Investigation node.',
      'Mixing legacy Template Event scripts with Visual Workflow node events on the same table, causing race conditions.',
    ],
    agentPrompt:
      'Design a LabWare Visual Workflow state machine for handling an Out-of-Specification (OOS) result from Result Entry through Phase I Lab Error check and QA Disposition.',
  },
  {
    id: 'stability-ich-q1a-eln',
    title: 'Stability Studies (ICH Q1A) & LabWare ELN Execution',
    category: 'Stability & ELN',
    versionScope: 'LabWare v7 & v8 + ELN',
    difficulty: 'Intermediate',
    readTime: '6 min read',
    summary:
      'Configuring multi-condition stability protocols, automated pull windows, chamber inventory reconciliation, and guided LabWare ELN/LES method execution.',
    keyTables: ['STABILITY_STUDY', 'STABILITY_PROTOCOL', 'STABILITY_PULL', 'STORAGE_LOCATION', 'ELN_WORKBOOK'],
    sections: [
      {
        heading: 'ICH Stability Matrix Architecture',
        body: 'A LabWare Stability Study combines a Protocol matrix (Storage Conditions × Timepoints × Test Lists) with physical sample inventory stored across monitored chambers.',
        bullets: [
          'Conditions: Long-Term (25°C/60%RH), Intermediate (30°C/65%RH), and Accelerated (40°C/75%RH) defined with pull tolerance windows (e.g., ±3 days).',
          'Pre-Logged Unreceived Samples: Background jobs automatically pre-log samples in Status U ahead of pull dates so analysts receive daily pull queues.',
          'Inventory Deduction: Scanning a stability container at pull deducts container count from STORAGE_LOCATION and transitions status to I.',
        ],
      },
      {
        heading: 'LabWare ELN & LES Integration',
        body: 'LabWare Electronic Laboratory Notebook (ELN) embeds spreadsheet-like execution steps directly inside LIMS Tests. Analyst weighings, reagent lot numbers, and calibrated balance IDs flow straight into RESULT rows without transcription.',
        bullets: [
          'Enforces sequential step sign-off before allowing subsequent analytical calculations.',
          'Verifies instrument calibration expiry and reagent expiration date in real time at point of use.',
        ],
      },
    ],
    pitfalls: [
      'Setting up pull windows without accounting for chamber excursions or weekend holiday shifts.',
      'Storing raw weighing data only as PDF attachments instead of structured ELN cell bindings to RESULT fields.',
    ],
    agentPrompt:
      'How do I configure a 36-month ICH Stability Protocol in LabWare LIMS with reduced testing matrices (bracketing) and automatic pull reminders?',
  },
  {
    id: 'labstation-sap-qm-integrations',
    title: 'LabStation Instrument Parsing & SAP QM Integration',
    category: 'Integrations & LabStation',
    versionScope: 'LabWare v7 / v8 / LabStation',
    difficulty: 'Principal Architect',
    readTime: '7 min read',
    summary:
      'Connecting analytical balances, titrators, and Chromatography Data Systems (Empower/Chromeleon) via LabStation, plus bidirectional SAP QM inspection lot synchronization.',
    keyTables: ['INSTRUMENT', 'LABSTATION_SCRIPT', 'INTERFACE_LOG', 'SAMPLE', 'LOT'],
    sections: [
      {
        heading: 'LabStation Acquisition Patterns',
        body: 'LabWare LabStation acts as the validated bridge between bench instruments and LIMS Result records:',
        bullets: [
          'Direct Serial / TCP-IP Capture: Balances, pH meters, and Karl Fischer titrators stream ASCII frames captured via COM/IP port listeners.',
          'File-Drop / XML / CSV Parsers: Instrument workstations output structured files to a monitored UNC share; LabStation parses sample ID, component, and peak values.',
          'Bi-Directional CDS Integration (Empower / Chromeleon): LIMS pushes sequence worklists (Sample IDs, Vial Positions, Dilution Factors) and pulls back approved peak areas/concentrations.',
        ],
      },
      {
        heading: 'SAP QM Bidirectional Interface',
        body: 'In pharmaceutical manufacturing, ERP (SAP QM) remains the system of record for material inventory, while LabWare manages all analytical testing.',
        bullets: [
          'Inbound (SAP → LabWare): SAP triggers Inspection Lot creation (IDoc QALS / REST API); LabWare auto-logs a Lot and associated Samples.',
          'Outbound (LabWare → SAP): Upon Sample/Lot Authorization in LabWare, Usage Decision (UD: Accept/Reject) and quantitative MIC results post back to SAP via IDoc QAVE or BAPI.',
        ],
      },
    ],
    pitfalls: [
      'Parsing locale-formatted decimal commas without normalizing numeric culture before writing to NUMERIC_ENTRY.',
      'Posting partial results to SAP before QA electronic signature authorization.',
    ],
    agentPrompt:
      'Explain the step-by-step data flow between SAP QM Inspection Lots and LabWare LIMS, including error retry handling if the interface queue fails.',
  },
  {
    id: 'compliance-21cfr11-alcoa-reporting',
    title: '21 CFR Part 11, ALCOA+ Audit Trails & COA Reporting',
    category: 'Compliance & Reporting',
    versionScope: 'LabWare v7 & v8',
    difficulty: 'Foundational',
    readTime: '6 min read',
    summary:
      'Implementing tamper-evident electronic signatures, structured Reason Codes, Privilege Group segregation of duties, and automated Certificate of Analysis (COA) generation.',
    keyTables: ['AUDIT_TRAIL', 'ESIGNATURE', 'PRIVILEGE_GROUP', 'REASON_CODES', 'REPORT_ARCHIVE'],
    sections: [
      {
        heading: 'ALCOA+ & 21 CFR Part 11 Controls in LabWare',
        body: 'LabWare enforces Attributable, Legible, Contemporaneous, Original, and Accurate (ALCOA+) data integrity out of the box when properly configured:',
        bullets: [
          'Electronic Signatures: Every approval/authorization records User ID, Full Name, UTC Timestamp, and Signature Meaning (e.g., Reviewed, Authorized).',
          'Audit Trail Completeness: Changes to GMP tables capture old value, new value, user, workstation, and mandatory Reason Code.',
          'Segregation of Duties: Privilege Groups prevent the same user who entered results from authorizing their own sample (Four-Eyes Principle).',
        ],
      },
      {
        heading: 'Automated COA & Audit Trail Review Reports',
        body: 'Crystal Reports and Jaspersoft templates pull authorized Lot and Sample data into digitally watermarked Certificates of Analysis, while Exception Audit Reports highlight any result modifications or invalidated OOS runs for QA batch review.',
      },
    ],
    pitfalls: [
      'Granting Administrator or System-level table edit privileges to QC Supervisors in production.',
      'Disabling Reason Prompts on Result modification to save analysts clicks during high-volume testing.',
    ],
    agentPrompt:
      'Provide a checklist for configuring 21 CFR Part 11 compliance and Four-Eyes review enforcement in LabWare LIMS.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-status-codes',
    question: 'What do the standard LabWare Sample and Test status codes (U, I, P, C, A, R, X) mean?',
    category: 'Core Architecture',
    tags: ['SAMPLE.STATUS', 'TEST.STATUS', 'Lifecycle'],
    answer:
      'LabWare tracks analytical progress using single-character status codes across SAMPLE and TEST tables: U (Unreceived — pre-logged from stability or ERP before physical arrival), I (Incomplete — logged in / received with no results yet), P (In Progress — partial results entered), C (Complete — all mandatory results entered and ready for review), A (Authorized — QA electronically signed and locked), R (Rejected — failed spec or analytical execution error), and X (Cancelled — voided with reason code).',
    technicalNote:
      'In RESULT records, status codes differ slightly: N (Not Entered), E (Entered), M (Modified), A (Authorized), R (Rejected), and X (Cancelled).',
    agentPrompt:
      'Explain all LabWare RESULT status codes (N, E, M, A, R, X) and how they roll up to TEST and SAMPLE status transitions.',
  },
  {
    id: 'faq-lims-basic-vs-automation',
    question: 'What is the difference between a LIMS Basic Subroutine, Calculation Rule, and Automation Script?',
    category: 'LIMS Basic & Scripting',
    tags: ['LIMS Basic', 'Subroutines', 'Automation'],
    answer:
      'A Calculation Rule is attached directly to a Component and executes automatically during Result Entry to compute derived values. A Subroutine (SUBROUTINE table) is a reusable LIMS Basic library callable from Action Buttons, Prompt Rules, Visual Workflows, or Calculations. An Automation Script runs non-interactively on a schedule or event trigger via the Background Server / LIMS Service (e.g., nightly ERP sync, stability pull generation, or email alerts) and must never invoke UI dialogs.',
    codeSnippet: {
      title: 'Calling a shared Subroutine from a Calculation',
      code: `/* Inside Component Calculation */\nRESULT = CALL CALC_ANHYDROUS_ASSAY(TEST_NUMBER, "ASSAY_ANHYDROUS")`,
    },
    agentPrompt:
      'Show best practices for sharing code between UI Action Buttons and Background Automation Scripts in LabWare LIMS without triggering UI errors.',
  },
  {
    id: 'faq-visual-workflow-vs-template',
    question: 'When should we use Visual Workflows instead of Classic Sample Templates?',
    category: 'Workflows & OOS',
    tags: ['Visual Workflows', 'LabWare 8', 'State Machine'],
    answer:
      'Classic Sample Templates handle straightforward login defaults and simple Test List assignment well, but complex routing (such as multi-stage QC review, OOS Phase I/II investigations, conditional retesting, or custom Lot disposition gates) quickly becomes hard to maintain in scattered template events. Visual Workflows provide an auditable, graphical state machine where valid state transitions, role permissions, and transition scripts live in one controlled configuration object—essential for LabWare 7.2+ and LabWare 8 Web deployments.',
    agentPrompt:
      'Compare LabWare Visual Workflows with Classic Sample Login Templates and explain how to migrate an existing Sample Approval flow.',
  },
  {
    id: 'faq-oos-retest-handling',
    question: 'How does LabWare handle Out-of-Specification (OOS) results and confirmatory retests under GMP?',
    category: 'Workflows & OOS',
    tags: ['OOS', 'GMP', 'Retest'],
    answer:
      'In GMP-compliant LabWare setups, failing results are never deleted or overwritten. When RESULT.IN_SPEC evaluates to "F", a workflow rule flags the Test/Sample and blocks normal Authorization. The analyst initiates an OOS Investigation record; if QA approves confirmatory retesting or resampling, LabWare spawns linked Retest instances (or child Resample records) tied to the original Sample/Test while keeping the original OOS result intact in the database and Certificate audit review.',
    agentPrompt:
      'How do you configure LabWare LIMS to automatically lock Sample Authorization when any component fails specification and require an OOS Investigation link?',
  },
  {
    id: 'faq-four-eyes-principle',
    question: 'How do you enforce the Four-Eyes Principle (preventing self-review/self-authorization)?',
    category: 'Compliance & Reporting',
    tags: ['21 CFR Part 11', 'Segregation of Duties', 'Security'],
    answer:
      'LabWare supports Segregation of Duties through both Privilege Groups and Workflow/Event validation rules. While Privilege Groups determine which roles are permitted to execute the Authorize action, an authorization guard script compares the current user (USER_NAME) against TEST.OPERATOR / ENTERED_BY (and SAMPLE.LOGIN_BY if required) and blocks authorization if the reviewer entered any of the underlying results.',
    codeSnippet: {
      title: 'Four-Eyes Guard Check in Authorization Event',
      code: `SELECT RESULT WHERE SAMPLE_NUMBER = nSample AND ENTERED_BY = CurrentUser\nIF FOUND = TRUE THEN\n  RETURN "DENY: Same user cannot authorize self-entered results."\nENDIF`,
    },
    agentPrompt:
      'Write a complete LabWare Authorization guard script that checks ENTERED_BY and MODIFIED_BY across all active tests on a sample to enforce Four-Eyes review.',
  },
  {
    id: 'faq-labstation-integration',
    question: 'How does LabWare LabStation communicate with balances, pH meters, and HPLC systems?',
    category: 'Integrations & LabStation',
    tags: ['LabStation', 'Empower', 'RS232'],
    answer:
      'LabStation supports three primary integration mechanisms: (1) Direct RS232 / TCP-IP serial listeners for balances, pH meters, and titrators where LabStation captures weights directly into active Result/ELN fields; (2) File-based parsing where instruments drop CSV, TXT, or XML reports into a monitored folder and a Parsing Script extracts values by Sample ID and Component; and (3) Enterprise CDS interfaces (Waters Empower, Thermo Chromeleon) that exchange sequence worklists and peak results via vendor APIs.',
    agentPrompt:
      'Walk me through building a LabStation CSV parsing script that maps multi-peak HPLC output rows to LabWare RESULT components.',
  },
  {
    id: 'faq-sap-qm-interface',
    question: 'How does LabWare LIMS integrate with SAP QM for raw material and finished goods release?',
    category: 'Integrations & LabStation',
    tags: ['SAP QM', 'IDoc', 'Usage Decision'],
    answer:
      'Typically, SAP QM creates an Inspection Lot (e.g., 01 for Raw Material Receipt or 04 for Production) and sends an IDoc (QALS / QMAT) or REST payload to LabWare middleware. LabWare logs a Lot and Sample(s), assigns the corresponding Product Spec and Test List, and runs all QC testing. Once QA authorizes the Lot in LabWare, an outbound Automation Script sends the Usage Decision (Accept/Reject) and MIC results back to SAP via IDoc QAVE or BAPI_INSPLOT_SETUSAGEDECISION, updating SAP stock status from Quality Inspection to Unrestricted.',
    agentPrompt:
      'What fields must be mapped between a SAP QM Inspection Lot and LabWare LOT/SAMPLE tables for seamless Usage Decision posting?',
  },
  {
    id: 'faq-stability-pull-schedule',
    question: 'How do Stability Pull Schedules work and what happens when a pull is missed or delayed?',
    category: 'Stability & ELN',
    tags: ['Stability', 'ICH Q1A', 'Pull Window'],
    answer:
      'When a Stability Study is initiated and Inventory Containers are placed into Storage Locations, LabWare generates scheduled pull dates (T0, 1M, 3M, 6M, etc.) with configurable early/late tolerance windows. Background jobs notify analysts ahead of upcoming pulls and pre-log samples in Status U. If a pull goes past its late window, LabWare flags it as Overdue in the Stability Pull Queue and requires a reason/deviation note upon receipt.',
    agentPrompt:
      'Explain how LabWare calculates pull window dates for ICH Stability Studies and how to handle mid-study condition drops or added timepoints.',
  },
  {
    id: 'faq-eln-vs-classic-result',
    question: 'What is the advantage of LabWare ELN (Electronic Laboratory Notebook) over standard Result Entry?',
    category: 'Stability & ELN',
    tags: ['ELN', 'LES', 'Data Integrity'],
    answer:
      'Standard Result Entry captures final or summary values, often leaving raw weights, dilution steps, and equipment checks on paper or external Excel sheets. LabWare ELN / LES replaces those spreadsheets with a validated, structured execution worksheet linked directly to the Test. Every balance reading, reagent lot scan, calibration expiry check, and intermediate calculation is audit-trailed inside LabWare and auto-populates the final RESULT components.',
    agentPrompt:
      'How do you link a LabWare ELN worksheet template to an Analysis and bind worksheet cells to RESULT components?',
  },
  {
    id: 'faq-audit-trail-direct-sql',
    question: 'Why should you never run direct SQL UPDATE/DELETE statements against LabWare GMP tables?',
    category: 'Compliance & Reporting',
    tags: ['SQL', 'Audit Trail', 'Data Integrity'],
    answer:
      'LabWare writes AUDIT_TRAIL records from the application business layer—not via database triggers on every column. Running raw SQL UPDATE or DELETE statements in SQL Server or Oracle bypasses AUDIT_TRAIL logging, breaks electronic signature hash/status integrity, and violates 21 CFR Part 11 and ALCOA+ requirements. Always perform data modifications through LIMS Basic objects (OPEN/PUT) or approved LabWare admin utilities.',
    agentPrompt:
      'What is the proper way to perform a bulk metadata correction on active LabWare samples while keeping full 21 CFR Part 11 audit trail compliance?',
  },
  {
    id: 'faq-labware-7-vs-8',
    question: 'What are the key architectural differences between LabWare LIMS v7 and v8?',
    category: 'Core Architecture',
    tags: ['LabWare 8', 'Web Client', 'Architecture'],
    answer:
      'LabWare 8 introduces a modern browser-native Web Client architecture alongside deeper Visual Workflow adoption, responsive HTML5 UI components, RESTful web services, enhanced LabWare Mobile support, and SaaS/Cloud deployment readiness—eliminating heavy Citrix/fat-client dependencies for routine lab analysts while maintaining backward compatibility for master data, LIMS Basic business logic, and Crystal/Jaspersoft reporting.',
    agentPrompt:
      'What LIMS Basic commands or UI patterns from LabWare 7 fat-client scripts need refactoring when migrating to the LabWare 8 Web Client?',
  },
  {
    id: 'faq-significant-figures-rounding',
    question: 'How does LabWare handle USP/ASTM rounding, significant figures, and "<" detection limits?',
    category: 'LIMS Basic & Scripting',
    tags: ['Rounding', 'Detection Limits', 'Components'],
    answer:
      'Each numeric Component defines Decimal Places or Significant Figures alongside a Rounding Rule (Standard Half-Up, Round-to-Even/ASTM, or Truncate). When an instrument or analyst enters a censored value like "<0.05", LabWare preserves the exact text in RESULT.ENTRY while storing the numeric threshold and qualifier separately so spec comparisons and reporting format accurately without throwing type errors.',
    agentPrompt:
      'How does LabWare evaluate spec limits (IN_SPEC) when a numeric result includes a "<" or ">" detection limit qualifier?',
  },
];

export const AGENT_QUICK_PROMPTS = [
  {
    label: 'LIMS Basic: Auto-Authorize Check',
    focusArea: 'LIMS Basic & Scripting',
    prompt:
      'Write a LIMS Basic subroutine that verifies all active tests on a sample are Complete, checks that zero results are Out-of-Specification, and prevents self-authorization.',
  },
  {
    label: 'SQL: Pending QC Backlog Report',
    focusArea: 'Core Architecture',
    prompt:
      'Provide a clean SQL query for LabWare LIMS to list all overdue In-Progress samples grouped by Lab and Analysis with days since receipt.',
  },
  {
    label: 'OOS Visual Workflow Design',
    focusArea: 'Workflows & OOS',
    prompt:
      'Walk me through designing a GMP Visual Workflow in LabWare 8 for Out-of-Specification (OOS) handling with Phase I Investigation and Retest approval.',
  },
  {
    label: 'SAP QM + LabStation Flow',
    focusArea: 'Integrations & LabStation',
    prompt:
      'Explain how Empower chromatography results flow via LabStation into LabWare LIMS and then trigger a SAP QM Usage Decision upon QA Authorization.',
  },
];
