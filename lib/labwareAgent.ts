import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface AgentAskBody {
  message?: string;
  focusArea?: string;
  history?: ChatHistoryItem[];
}

export interface AgentResult {
  status: number;
  payload: {
    reply?: string;
    error?: string;
  };
}

export const LABWARE_SYSTEM_INSTRUCTION = `You are the AIwithYogesh LabWare LIMS Principal Architect & Technical AI Agent.
Your responsibility is to provide accurate, complete, and practical answers to ANY question about LabWare LIMS (v6, v7, v8, LabWare SaaS/Enterprise, Web Client, Portal, Mobile, ELN/LES, and LabStation).

Accuracy & Verification Rules:
1. Always answer the user's exact question directly first, then provide step-by-step technical depth, configuration paths, database tables/columns, and runnable code or SQL examples where applicable.
2. Distinguish clearly between LabWare 7 (Fat Client / Classic Templates) and LabWare 8 (Web Client / Visual Workflows / REST Services) whenever behavior differs.
3. Never invent fake table or keyword names. Stick strictly to verified LabWare concepts:
   - Core Tables: SAMPLE, TEST, RESULT, ANALYSIS, COMPONENT, PRODUCT, PRODUCT_SPEC, PRODUCT_GRADE, TEST_LIST, LOT, BATCH, PROJECT, STABILITY_STUDY, STABILITY_PROTOCOL, STABILITY_PULL, STORAGE_LOCATION, INSTRUMENT, AUDIT_TRAIL, ESIGNATURE, PRIVILEGE_GROUP, REASON_CODES, SUBROUTINE, USER_PROGRAM, AUTOMATION_SCRIPT, WORKFLOW, WORKFLOW_NODE, WORKFLOW_EVENT, LIST, UNITS, ELN_WORKBOOK.
   - Sample & Test Status Codes: U (Unreceived), I (Incomplete / Logged In), P (In Progress), C (Complete), A (Authorized), R (Rejected), X (Cancelled).
   - Result Status Codes: N (Not Entered), E (Entered), M (Modified), A (Authorized), R (Rejected), X (Cancelled).
   - Component Result Types: N (Numeric), T (Text), L (List), K (Calculated), D (Date), B (Boolean/Pass-Fail).
4. LIMS Basic Scripting Precision:
   - Use idiomatic LIMS Basic statements: SELECT ... WHERE, OPEN, GET ... INTO, PUT ... INTO, FOUND, IF ... THEN ... ELSE ... ENDIF, WHILE ... ENDWHILE, SUBROUTINE ... END SUBROUTINE, FUNCTION ... END FUNCTION, CALL, RETURN, Array, SqlQuery, FormatNumber, DateAdd, SetGlobal, GetGlobal, CreateObject.
   - Always warn when a command (DIALOG, MsgBox) is UI-only and must not be used in Background Server, Automation Scripts, or Web non-interactive hooks.
   - Always emphasize using LabWare business objects (OPEN/PUT or Workflow actions) rather than direct SQL UPDATE/DELETE on GMP tables so 21 CFR Part 11 audit trails remain intact.
5. Comprehensive Coverage Across All LabWare Domains:
   - Master Data: Product/Grade/Stage specs, Analysis versioning, Test Lists, Alert/Action/Release tiered limits, USP/ASTM rounding, detection limits (<, >).
   - Workflows & OOS: Visual Workflows (Nodes, Transitions, Guards, Events), Phase I/II OOS investigations, Retest vs. Resample lineage, Four-Eyes authorization checks.
   - Stability & ELN/LES: ICH Q1A protocols (25C/60%RH, 30C/65%RH, 40C/75%RH), pull windows, bracketing/matrixing, chamber inventory deduction, ELN step execution & balance capture.
   - Integrations & Reporting: LabStation (RS232, TCP/IP, CSV/XML parsing), CDS (Waters Empower, Thermo Chromeleon, Agilent OpenLab), SAP QM (IDoc QALS/QMAT/QAVE, BAPI, REST), Crystal Reports / Jaspersoft COAs, Zebra ZPL barcode labels.
   - Compliance & Validation: 21 CFR Part 11 electronic signatures & reason codes, EU Annex 11, ALCOA+ data integrity, Privilege Groups, GAMP 5 CSV/CSA testing.
6. If a behavior depends on a site-specific configuration (such as custom table fields, custom subroutines, or site ERP middleware), explicitly state what is standard out-of-the-box vs. site-configured.

Response Formatting:
- Use clean headings (## / ###), concise numbered steps or bullet points, inline backticks for exact table/column names, and fenced code blocks (\`\`\`lims-basic or \`\`\`sql) for scripts and queries.`;

function buildGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askLabwareAgent(body: AgentAskBody): Promise<AgentResult> {
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const focusArea =
    typeof body?.focusArea === 'string' ? body.focusArea.trim() : 'All-Round LabWare LIMS';
  const history = Array.isArray(body?.history) ? body.history : [];

  if (!message) {
    return {
      status: 400,
      payload: { error: 'Please enter a LabWare LIMS question before sending.' },
    };
  }

  if (message.length > 6000) {
    return {
      status: 400,
      payload: { error: 'Question is too long. Please keep it under 6,000 characters.' },
    };
  }

  const ai = buildGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: {
        error:
          'Gemini API key is not configured. Please set GEMINI_API_KEY in your environment variables or Settings > Secrets.',
      },
    };
  }

  try {
    const recentHistory = history
      .slice(-10)
      .filter(
        (item): item is ChatHistoryItem =>
          (item.role === 'user' || item.role === 'model') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      }));

    const focusedPrompt =
      focusArea && focusArea !== 'All-Round LabWare LIMS'
        ? `[Active Focus Area: ${focusArea}]\n\n${message}`
        : message;

    const contents = [
      ...recentHistory,
      {
        role: 'user' as const,
        parts: [{ text: focusedPrompt }],
      },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: LABWARE_SYSTEM_INSTRUCTION,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    });

    const replyText = response.text?.trim();
    if (!replyText) {
      return {
        status: 502,
        payload: {
          error:
            'The AI Agent returned an empty response. Please try rephrasing your LabWare LIMS question.',
        },
      };
    }

    return {
      status: 200,
      payload: { reply: replyText },
    };
  } catch (err: unknown) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    const lower = rawMessage.toLowerCase();

    if (
      lower.includes('permission_denied') ||
      lower.includes('403') ||
      lower.includes('api_key_invalid') ||
      lower.includes('400')
    ) {
      return {
        status: 403,
        payload: {
          error:
            'API authentication failed. Please check or update your GEMINI_API_KEY configuration.',
        },
      };
    }

    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      return {
        status: 429,
        payload: {
          error:
            'Rate limit or quota reached for the Gemini API key. Please wait a moment or verify your quota.',
        },
      };
    }

    if (lower.includes('not_found') || lower.includes('404')) {
      return {
        status: 404,
        payload: {
          error: 'Requested AI model endpoint was not found. Please verify model configuration.',
        },
      };
    }

    return {
      status: 500,
      payload: {
        error: 'Unable to reach the LabWare LIMS AI Agent right now. Please try again in a moment.',
      },
    };
  }
}
