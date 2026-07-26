import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ImageType, SeverityLevel } from '@/types/types';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface OverviewStats {
  total: number;
  byType: Record<string, number>;
  bySeverity: Record<string, number>;
  mostUsedType: ImageType | undefined;
  abnormalPct: number;
  avgSeverity: number;
  trend: 'up' | 'down' | 'stable';
}

export interface ConditionFreqItem {
  name: string;
  count: number;
}

export interface ImageTypePieItem {
  name: string;
  value: number;
}

export interface SeverityDistItem {
  severity: string;
  count: number;
  fill: string;
}

export interface Insight {
  icon: 'info' | 'trend' | 'alert';
  text: string;
}

export interface PDFReportData {
  userEmail: string;
  dateRange: string;
  imageTypeFilter: string;
  overviewStats: OverviewStats;
  conditionFreqData: ConditionFreqItem[];
  imageTypePieData: ImageTypePieItem[];
  severityDistData: SeverityDistItem[];
  insights: Insight[];
}

// ─── Constants ──────────────────────────────────────────────────────────────

const COLORS = {
  black: [17, 24, 39] as [number, number, number],
  muted: [107, 114, 128] as [number, number, number],
  border: [229, 231, 235] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  primary: [37, 99, 235] as [number, number, number],
  rowAlt: [248, 249, 251] as [number, number, number],
};

const SEVERITY_COLORS_RGB: Record<string, [number, number, number]> = {
  Normal:   [34,  197, 94],
  Mild:     [59,  130, 246],
  Moderate: [234, 179, 8],
  Severe:   [249, 115, 22],
  Critical: [239, 68,  68],
};

const PAGE_W = 210;        // A4 width mm
const MARGIN = 18;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDateRangeLabel(range: string): string {
  switch (range) {
    case '30':  return 'Last 30 days';
    case '90':  return 'Last 90 days';
    case '180': return 'Last 180 days';
    default:    return 'All time';
  }
}

function formatImageTypeLabel(type: string): string {
  const map: Record<string, string> = {
    all: 'All types',
    xray: 'X-ray',
    ct: 'CT Scan',
    mri: 'MRI Scan',
    ultrasound: 'Ultrasound',
  };
  return map[type] || type;
}

function severityLabel(sev: SeverityLevel): string {
  return sev.charAt(0).toUpperCase() + sev.slice(1);
}

// Draw a thin horizontal rule
function drawRule(doc: jsPDF, y: number, color = COLORS.border) {
  doc.setDrawColor(...color);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
}

// Draw a section heading
function drawSectionHeading(doc: jsPDF, text: string, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.black);
  doc.text(text.toUpperCase(), MARGIN, y);
  drawRule(doc, y + 2);
  return y + 8;
}

// Auto-paginate: check if we have room, add new page if not
function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const maxY = doc.internal.pageSize.getHeight() - 24;
  if (y + needed > maxY) {
    doc.addPage();
    return 24;
  }
  return y;
}

// Draw page numbers footer on every page
function addPageNumbers(doc: jsPDF) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      `Page ${i} of ${total}`,
      PAGE_W / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }
}

// ─── Main export function ───────────────────────────────────────────────────

export function generateStatsReport(data: PDFReportData): void {
  const {
    userEmail,
    dateRange,
    imageTypeFilter,
    overviewStats,
    conditionFreqData,
    imageTypePieData,
    severityDistData,
    insights,
  } = data;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const generatedAt = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let y = MARGIN;

  // ── Cover / Header ────────────────────────────────────────────────────────

  // App brand block
  doc.setFillColor(...COLORS.primary);
  doc.roundedRect(MARGIN, y, 10, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.white);
  doc.text('M', MARGIN + 3.5, y + 7);

  doc.setTextColor(...COLORS.black);
  doc.setFontSize(14);
  doc.text('MedAnalyze', MARGIN + 14, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text('Medical Image Analysis Report', PAGE_W - MARGIN, y + 4, { align: 'right' });
  doc.text(`Generated: ${generatedAt}`, PAGE_W - MARGIN, y + 9, { align: 'right' });

  y += 16;
  drawRule(doc, y);
  y += 6;

  // Report meta
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(`Patient / User: ${userEmail}`, MARGIN, y);
  doc.text(`Period: ${formatDateRangeLabel(dateRange)}`, MARGIN + CONTENT_W * 0.4, y);
  doc.text(`Image Type: ${formatImageTypeLabel(imageTypeFilter)}`, MARGIN + CONTENT_W * 0.7, y);
  y += 10;

  // ── Section 1: Overview Statistics ───────────────────────────────────────

  y = drawSectionHeading(doc, '1. Overview Statistics', y);

  const stats = [
    { label: 'Total Analyses',    value: String(overviewStats.total) },
    { label: 'Abnormal Results',  value: `${overviewStats.abnormalPct}%` },
    { label: 'Most Used Type',    value: overviewStats.mostUsedType
        ? formatImageTypeLabel(overviewStats.mostUsedType) : '—' },
    { label: 'Unique Conditions', value: String(conditionFreqData.length) },
  ];

  const boxW = (CONTENT_W - 6) / 4;
  stats.forEach((s, i) => {
    const bx = MARGIN + i * (boxW + 2);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(bx, y, boxW, 18, 2, 2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.black);
    doc.text(s.value, bx + boxW / 2, y + 10, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(s.label, bx + boxW / 2, y + 15.5, { align: 'center' });
  });

  y += 24;

  // Trend note
  const trendText =
    overviewStats.trend === 'up'
      ? '↑ Severity trending upward'
      : overviewStats.trend === 'down'
      ? '↓ Severity trending downward (positive)'
      : '→ Severity levels stable';
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(trendText, MARGIN, y);
  y += 10;

  // ── Section 2: Severity Distribution ────────────────────────────────────

  y = ensureSpace(doc, y, 50);
  y = drawSectionHeading(doc, '2. Severity Distribution', y);

  const sevTotal = Object.values(overviewStats.bySeverity).reduce((s, c) => s + c, 0);
  const sevTableBody = severityDistData.map((s) => {
    const pct = sevTotal > 0 ? ((s.count / sevTotal) * 100).toFixed(1) + '%' : '0%';
    return [s.severity, String(s.count), pct];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Severity Level', 'Count', 'Percentage']],
    body: sevTableBody,
    styles: { fontSize: 8.5, cellPadding: 3, textColor: COLORS.black, lineColor: COLORS.border, lineWidth: 0.2 },
    headStyles: { fillColor: COLORS.rowAlt, textColor: COLORS.black, fontStyle: 'bold', lineColor: COLORS.border },
    alternateRowStyles: { fillColor: COLORS.white },
    columnStyles: {
      0: { cellWidth: 60 },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 30, halign: 'center' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 0) {
        const sev = hookData.cell.raw as string;
        const rgb = SEVERITY_COLORS_RGB[sev];
        if (rgb) hookData.cell.styles.textColor = rgb;
      }
    },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // ── Section 3: Condition Frequency ──────────────────────────────────────

  if (conditionFreqData.length > 0) {
    y = ensureSpace(doc, y, 50);
    y = drawSectionHeading(doc, '3. Condition Frequency', y);

    const condTotal = conditionFreqData.reduce((s, c) => s + c.count, 0);
    const condBody = conditionFreqData.map((c, i) => [
      String(i + 1),
      c.name,
      String(c.count),
      condTotal > 0 ? ((c.count / condTotal) * 100).toFixed(1) + '%' : '0%',
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      head: [['#', 'Condition', 'Count', 'Frequency']],
      body: condBody,
      styles: { fontSize: 8.5, cellPadding: 3, textColor: COLORS.black, lineColor: COLORS.border, lineWidth: 0.2 },
      headStyles: { fillColor: COLORS.rowAlt, textColor: COLORS.black, fontStyle: 'bold', lineColor: COLORS.border },
      alternateRowStyles: { fillColor: COLORS.white },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 22, halign: 'center' },
        3: { cellWidth: 28, halign: 'center' },
      },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ── Section 4: Image Type Breakdown ─────────────────────────────────────

  if (imageTypePieData.length > 0) {
    y = ensureSpace(doc, y, 50);
    y = drawSectionHeading(doc, '4. Image Type Breakdown', y);

    const imgTotal = imageTypePieData.reduce((s, c) => s + c.value, 0);
    const imgBody = imageTypePieData.map((d) => [
      d.name,
      String(d.value),
      imgTotal > 0 ? ((d.value / imgTotal) * 100).toFixed(1) + '%' : '0%',
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Image Type', 'Count', 'Percentage']],
      body: imgBody,
      styles: { fontSize: 8.5, cellPadding: 3, textColor: COLORS.black, lineColor: COLORS.border, lineWidth: 0.2 },
      headStyles: { fillColor: COLORS.rowAlt, textColor: COLORS.black, fontStyle: 'bold', lineColor: COLORS.border },
      alternateRowStyles: { fillColor: COLORS.white },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 30, halign: 'center' },
      },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ── Section 5: Health Pattern Insights ──────────────────────────────────

  if (insights.length > 0) {
    y = ensureSpace(doc, y, 40);
    y = drawSectionHeading(doc, '5. Health Pattern Insights', y);

    insights.forEach((insight) => {
      y = ensureSpace(doc, y, 12);
      const badge =
        insight.icon === 'alert' ? 'NOTICE' : insight.icon === 'trend' ? 'TREND' : 'INFO';
      const badgeColor: [number, number, number] =
        insight.icon === 'alert'
          ? [249, 115, 22]
          : insight.icon === 'trend'
          ? [59, 130, 246]
          : [107, 114, 128];

      // Badge
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...badgeColor);
      doc.text(badge, MARGIN, y);

      // Text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.black);
      const lines = doc.splitTextToSize(insight.text, CONTENT_W - 18) as string[];
      doc.text(lines, MARGIN + 14, y);
      y += lines.length * 5 + 3;
    });

    y += 4;
  }

  // ── Disclaimer ───────────────────────────────────────────────────────────

  y = ensureSpace(doc, y, 28);
  drawRule(doc, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.black);
  doc.text('DISCLAIMER FOR HEALTHCARE PROVIDERS', MARGIN, y);
  y += 5;

  const disclaimer =
    'This report is generated from AI-assisted medical image analysis and is intended for informational purposes only. ' +
    'It does not constitute a medical diagnosis or professional medical advice. All findings should be reviewed and ' +
    'interpreted by a qualified healthcare professional. Clinical decisions must not be made solely on the basis of ' +
    'this report. The accuracy of results may vary depending on image quality and clinical context.';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLORS.muted);
  const disclaimerLines = doc.splitTextToSize(disclaimer, CONTENT_W) as string[];
  doc.text(disclaimerLines, MARGIN, y);

  // ── Page numbers ──────────────────────────────────────────────────────────

  addPageNumbers(doc);

  // ── Save ─────────────────────────────────────────────────────────────────

  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`MedAnalyze-Statistics-Report-${dateStr}.pdf`);
}
