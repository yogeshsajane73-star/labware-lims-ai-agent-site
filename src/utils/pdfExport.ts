import { jsPDF } from 'jspdf';
import type {
  FaqItem,
  KnowledgeArticle,
  LifecycleStage,
  SchemaTableSpec,
} from '../data/labwareKnowledge';

const PAGE_MARGIN = 18;
const LINE_HEIGHT = 5.6;

class PdfBuilder {
  private doc: jsPDF;
  private y: number;
  private pageWidth: number;
  private pageHeight: number;
  private contentWidth: number;

  constructor(title: string, subtitle: string) {
    this.doc = new jsPDF({ unit: 'mm', format: 'a4' });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - PAGE_MARGIN * 2;
    this.y = PAGE_MARGIN;
    this.drawHeaderBanner(title, subtitle);
  }

  private drawHeaderBanner(title: string, subtitle: string) {
    this.doc.setFillColor(15, 23, 42);
    this.doc.rect(0, 0, this.pageWidth, 26, 'F');

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(9);
    this.doc.setTextColor(56, 189, 248);
    this.doc.text('AIwithYogesh  |  LabWare LIMS Knowledge Hub', PAGE_MARGIN, 10);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8);
    this.doc.setTextColor(203, 213, 225);
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    this.doc.text(`Exported ${dateStr}`, this.pageWidth - PAGE_MARGIN, 10, {
      align: 'right',
    });

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(12);
    this.doc.setTextColor(255, 255, 255);
    const wrappedSub = this.doc.splitTextToSize(subtitle, this.contentWidth);
    this.doc.text(wrappedSub[0] || '', PAGE_MARGIN, 19);

    this.y = 35;

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(17);
    this.doc.setTextColor(15, 23, 42);
    const wrappedTitle = this.doc.splitTextToSize(title, this.contentWidth);
    for (const line of wrappedTitle) {
      this.ensureSpace(8);
      this.doc.text(line, PAGE_MARGIN, this.y);
      this.y += 7.5;
    }
    this.y += 2;
    this.addDivider();
  }

  private ensureSpace(neededMm: number) {
    if (this.y + neededMm > this.pageHeight - PAGE_MARGIN - 8) {
      this.doc.addPage();
      this.y = PAGE_MARGIN;
    }
  }

  addDivider() {
    this.ensureSpace(6);
    this.doc.setDrawColor(226, 232, 240);
    this.doc.setLineWidth(0.3);
    this.doc.line(PAGE_MARGIN, this.y, this.pageWidth - PAGE_MARGIN, this.y);
    this.y += 5;
  }

  addMetaLine(text: string) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(71, 85, 105);
    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    for (const line of lines) {
      this.ensureSpace(LINE_HEIGHT);
      this.doc.text(line, PAGE_MARGIN, this.y);
      this.y += 5;
    }
    this.y += 2;
  }

  addHeading(text: string, level: 1 | 2 = 1) {
    this.y += level === 1 ? 3 : 2;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(level === 1 ? 13 : 11);
    this.doc.setTextColor(level === 1 ? 2 : 15, level === 1 ? 132 : 23, level === 1 ? 199 : 42);
    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    this.ensureSpace(lines.length * 6 + 4);
    for (const line of lines) {
      this.doc.text(line, PAGE_MARGIN, this.y);
      this.y += 6;
    }
    this.y += 1;
  }

  addParagraph(text: string) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(10);
    this.doc.setTextColor(30, 41, 59);
    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    for (const line of lines) {
      this.ensureSpace(LINE_HEIGHT);
      this.doc.text(line, PAGE_MARGIN, this.y);
      this.y += LINE_HEIGHT;
    }
    this.y += 2;
  }

  addBullet(text: string) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.8);
    this.doc.setTextColor(30, 41, 59);
    const bulletIndent = 5;
    const lines = this.doc.splitTextToSize(text, this.contentWidth - bulletIndent);
    for (let i = 0; i < lines.length; i++) {
      this.ensureSpace(LINE_HEIGHT);
      if (i === 0) {
        this.doc.setTextColor(2, 132, 199);
        this.doc.text('•', PAGE_MARGIN + 1, this.y);
        this.doc.setTextColor(30, 41, 59);
      }
      this.doc.text(lines[i], PAGE_MARGIN + bulletIndent, this.y);
      this.y += LINE_HEIGHT;
    }
    this.y += 1;
  }

  addCodeBlock(title: string, code: string) {
    const cleanCodeLines = code.split('\n');
    const wrappedLines: string[] = [];
    this.doc.setFont('courier', 'normal');
    this.doc.setFontSize(8.5);

    for (const rawLine of cleanCodeLines) {
      const chunks = this.doc.splitTextToSize(rawLine || ' ', this.contentWidth - 8);
      wrappedLines.push(...chunks);
    }

    const lineStep = 4.4;
    const blockHeight = wrappedLines.length * lineStep + 11;

    if (blockHeight < this.pageHeight - PAGE_MARGIN * 2) {
      this.ensureSpace(blockHeight + 4);
    } else {
      this.ensureSpace(22);
    }

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(51, 65, 85);
    this.doc.text(title, PAGE_MARGIN, this.y);
    this.y += 4;

    this.doc.setFont('courier', 'normal');
    this.doc.setFontSize(8.3);

    for (const line of wrappedLines) {
      if (this.y + lineStep > this.pageHeight - PAGE_MARGIN - 8) {
        this.doc.addPage();
        this.y = PAGE_MARGIN;
      }
      this.doc.setFillColor(241, 245, 249);
      this.doc.rect(PAGE_MARGIN, this.y - 3.4, this.contentWidth, lineStep, 'F');
      this.doc.setTextColor(15, 23, 42);
      this.doc.text(line, PAGE_MARGIN + 3, this.y);
      this.y += lineStep;
    }
    this.y += 4;
  }

  addMarkdownContent(content: string) {
    const segments = content.split(/(```[\s\S]*?```)/g);
    for (const segment of segments) {
      if (segment.startsWith('```') && segment.endsWith('```')) {
        const raw = segment.slice(3, -3);
        const firstNewline = raw.indexOf('\n');
        const lang = firstNewline !== -1 ? raw.slice(0, firstNewline).trim() : '';
        const code = firstNewline !== -1 ? raw.slice(firstNewline + 1).trimEnd() : raw.trim();
        this.addCodeBlock(lang ? `${lang.toUpperCase()} Snippet` : 'Code Snippet', code);
        continue;
      }

      const lines = segment.split('\n');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        const cleanInline = (s: string) =>
          s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');

        if (line.startsWith('### ')) {
          this.addHeading(cleanInline(line.slice(4)), 2);
        } else if (line.startsWith('## ') || line.startsWith('# ')) {
          this.addHeading(cleanInline(line.replace(/^#{1,3}\s+/, '')), 1);
        } else if (/^[-*]\s+/.test(line)) {
          this.addBullet(cleanInline(line.replace(/^[-*]\s+/, '')));
        } else {
          this.addParagraph(cleanInline(line));
        }
      }
    }
  }

  save(filename: string) {
    const totalPages = this.doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      this.doc.setPage(i);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(100, 116, 139);
      this.doc.text(
        'Generated from AIwithYogesh — LabWare LIMS Knowledge Base & AI Agent',
        PAGE_MARGIN,
        this.pageHeight - 8
      );
      this.doc.text(
        `Page ${i} of ${totalPages}`,
        this.pageWidth - PAGE_MARGIN,
        this.pageHeight - 8,
        { align: 'right' }
      );
    }
    this.doc.save(filename);
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

export function downloadArticlePdf(article: KnowledgeArticle) {
  const pdf = new PdfBuilder(article.title, `${article.category} · ${article.versionScope}`);
  pdf.addMetaLine(
    `Difficulty: ${article.difficulty}  ·  Read Time: ${article.readTime}  ·  Tables: ${article.keyTables.join(', ')}`
  );
  pdf.addParagraph(article.summary);

  for (const section of article.sections) {
    pdf.addHeading(section.heading, 1);
    pdf.addParagraph(section.body);
    if (section.bullets) {
      for (const b of section.bullets) {
        pdf.addBullet(b);
      }
    }
    if (section.code) {
      pdf.addCodeBlock(section.codeTitle || 'Reference Snippet', section.code);
    }
  }

  if (article.pitfalls.length > 0) {
    pdf.addHeading('Common Implementation Pitfalls', 2);
    for (const p of article.pitfalls) {
      pdf.addBullet(p);
    }
  }

  pdf.save(`aiwithyogesh-${slugify(article.title)}.pdf`);
}

export function downloadAllArticlesPdf(articles: KnowledgeArticle[]) {
  const pdf = new PdfBuilder(
    'LabWare LIMS Complete Knowledge Base Guide',
    `${articles.length} Technical Reference Modules`
  );

  articles.forEach((article, idx) => {
    if (idx > 0) pdf.addDivider();
    pdf.addHeading(`${idx + 1}. ${article.title}`, 1);
    pdf.addMetaLine(
      `${article.category}  ·  ${article.versionScope}  ·  Tables: ${article.keyTables.join(', ')}`
    );
    pdf.addParagraph(article.summary);

    for (const section of article.sections) {
      pdf.addHeading(section.heading, 2);
      pdf.addParagraph(section.body);
      if (section.bullets) {
        for (const b of section.bullets) {
          pdf.addBullet(b);
        }
      }
      if (section.code) {
        pdf.addCodeBlock(section.codeTitle || 'Code Reference', section.code);
      }
    }
  });

  pdf.save('aiwithyogesh-labware-lims-knowledge-base.pdf');
}

export function downloadAgentAnswerPdf(
  question: string | undefined,
  answer: string,
  focusArea: string
) {
  const pdf = new PdfBuilder(
    question || 'LabWare LIMS Technical Answer',
    `AI Agent Technical Response · ${focusArea}`
  );

  if (question) {
    pdf.addHeading('Question Asked', 2);
    pdf.addParagraph(question);
  }

  pdf.addHeading('AIwithYogesh Agent Response', 1);
  pdf.addMarkdownContent(answer);
  pdf.save(`aiwithyogesh-answer-${slugify(question || 'labware-lims')}.pdf`);
}

export function downloadAgentSessionPdf(
  messages: { role: 'user' | 'model'; text: string; focusArea?: string }[]
) {
  const pdf = new PdfBuilder(
    'LabWare LIMS AI Agent Consultation Transcript',
    'Complete Q&A Session Export'
  );

  messages.forEach((msg) => {
    if (msg.role === 'user') {
      pdf.addDivider();
      pdf.addHeading(`User Question (${msg.focusArea || 'All-Round LabWare LIMS'})`, 2);
      pdf.addParagraph(msg.text);
    } else {
      pdf.addHeading('AIwithYogesh Agent Answer', 1);
      pdf.addMarkdownContent(msg.text);
    }
  });

  pdf.save('aiwithyogesh-lims-agent-session.pdf');
}

export function downloadFaqItemPdf(faq: FaqItem) {
  const pdf = new PdfBuilder(faq.question, `Interactive FAQ · ${faq.category}`);
  pdf.addMetaLine(`Tags: ${faq.tags.join(', ')}`);
  pdf.addHeading('Answer', 1);
  pdf.addParagraph(faq.answer);

  if (faq.technicalNote) {
    pdf.addHeading('Technical Note', 2);
    pdf.addParagraph(faq.technicalNote);
  }

  if (faq.codeSnippet) {
    pdf.addCodeBlock(faq.codeSnippet.title, faq.codeSnippet.code);
  }

  pdf.save(`aiwithyogesh-faq-${slugify(faq.question)}.pdf`);
}

export function downloadFaqListPdf(faqs: FaqItem[], filterLabel: string) {
  const pdf = new PdfBuilder(
    'LabWare LIMS Frequently Asked Questions',
    `Filtered Export: ${filterLabel} (${faqs.length} Entries)`
  );

  faqs.forEach((faq, idx) => {
    if (idx > 0) pdf.addDivider();
    pdf.addHeading(`${idx + 1}. ${faq.question}`, 1);
    pdf.addMetaLine(`${faq.category}  ·  ${faq.tags.join(' / ')}`);
    pdf.addParagraph(faq.answer);
    if (faq.technicalNote) {
      pdf.addParagraph(`Technical Note: ${faq.technicalNote}`);
    }
    if (faq.codeSnippet) {
      pdf.addCodeBlock(faq.codeSnippet.title, faq.codeSnippet.code);
    }
  });

  pdf.save('aiwithyogesh-labware-lims-faq.pdf');
}

export function downloadLifecyclePdf(stages: LifecycleStage[]) {
  const pdf = new PdfBuilder(
    'LabWare LIMS Sample Lifecycle Reference',
    'Status Codes (U, I, P, C, A, R) & Workflow Transitions'
  );

  stages.forEach((stage, idx) => {
    if (idx > 0) pdf.addDivider();
    pdf.addHeading(`Status ${stage.code}: ${stage.name}`, 1);
    pdf.addMetaLine(`Owner: ${stage.roleOwner}  ·  Next: ${stage.nextStates.join(', ')}`);
    pdf.addParagraph(stage.summary);
    pdf.addBullet(`Tables Updated: ${stage.tablesUpdated.join(', ')}`);
    pdf.addBullet(`Workflow Hooks: ${stage.workflowHooks.join(', ')}`);
    pdf.addBullet(`21 CFR Part 11 Gate: ${stage.complianceRule}`);
    pdf.addCodeBlock(`LIMS Basic Hook — Status ${stage.code}`, stage.limsBasicSample);
  });

  pdf.save('aiwithyogesh-sample-lifecycle.pdf');
}

export function downloadSchemaPdf(tables: SchemaTableSpec[]) {
  const pdf = new PdfBuilder(
    'LabWare LIMS Core Database Schema Reference',
    'Primary & Foreign Key Relationships'
  );

  tables.forEach((table, idx) => {
    if (idx > 0) pdf.addDivider();
    pdf.addHeading(`${table.tableName} (PK: ${table.primaryKey})`, 1);
    pdf.addParagraph(table.purpose);
    pdf.addMetaLine(`Foreign Keys: ${table.foreignKeys.join('  |  ')}`);
    for (const col of table.keyColumns) {
      pdf.addBullet(`${col.column} (${col.type}): ${col.description}`);
    }
  });

  pdf.save('aiwithyogesh-core-database-schema.pdf');
}
