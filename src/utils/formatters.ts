import { jsPDF } from 'jspdf';
import { BusinessSettings, OrderRecord } from '../types';

export function formatUGX(amount: number | undefined | null): string {
  const safe = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  return `UGX ${Math.round(safe).toLocaleString('en-UG')}`;
}

export function formatDateTime(value: unknown): string {
  if (!value) return 'Just now';
  try {
    const date =
      typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function'
        ? (value as { toDate: () => Date }).toDate()
        : new Date(String(value));
    if (Number.isNaN(date.getTime())) return 'Just now';
    return date.toLocaleString('en-UG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export function toDateObj(value: unknown): Date {
  if (!value) return new Date(0);
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? new Date(0) : d;
}

export function toWhatsAppNumber(localPhone: string): string {
  const digits = localPhone.replace(/\D/g, '');
  if (digits.startsWith('256')) return `+${digits}`;
  if (digits.startsWith('0')) return `+256${digits.slice(1)}`;
  return `+256${digits}`;
}

export function toWhatsAppLink(localPhone: string, text?: string): string {
  const intl = toWhatsAppNumber(localPhone).replace('+', '');
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${intl}${query}`;
}

export function generateOrderRef(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(10000 + Math.random() * 89999);
  return `TOG-${year}-${num}`;
}

export function buildTrackingKey(orderRef: string, phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, '0');
  return `${orderRef.trim().toUpperCase()}_${last4}`;
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function sanitizeStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    const raw = err.message?.trim();
    if (!raw) return fallback;
    if (raw.startsWith('{') && raw.endsWith('}')) {
      try {
        const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
        if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
          const msg = parsed.error.trim();
          const lower = msg.toLowerCase();
          if (lower.includes('insufficient permissions') || lower.includes('permission-denied')) {
            const target = parsed.path ? ` on ${parsed.path}` : '';
            return `Permission denied${target}. Please verify you are signed in with an authorized account.`;
          }
          if (lower.includes('client is offline') || lower.includes('unavailable')) {
            return 'Unable to reach the server right now. Please check your internet connection and try again.';
          }
          return msg;
        }
      } catch {
        // Not valid JSON; fall through to raw message
      }
    }
    if (raw.toLowerCase().includes('client is offline')) {
      return 'Unable to reach the server right now. Please check your internet connection and try again.';
    }
    return raw;
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim();
  }
  return fallback;
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadOrderReceiptPDF(order: OrderRecord, settings: BusinessSettings): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 48;
  let y = 52;

  doc.setFillColor(8, 5, 20);
  doc.rect(0, 0, 595, 108, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(settings.companyName, left, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(196, 181, 253);
  doc.text(settings.motto, left, y + 18);
  doc.setTextColor(226, 232, 240);
  doc.text(`Tel: ${settings.phones.join(' / ')}`, left, y + 34);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('OFFICIAL RECEIPT', 420, y);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(order.orderRef, 420, y + 18);

  y = 140;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Customer Details', left, y);
  doc.text('Order Information', 320, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  y += 18;
  doc.text(`Name: ${order.customerName}`, left, y);
  doc.text(`Reference: ${order.orderRef}`, 320, y);
  y += 16;
  doc.text(`Phone: ${order.customerPhone}`, left, y);
  doc.text(`Date: ${formatDateTime(order.createdAt)}`, 320, y);
  y += 16;
  doc.text(`Location: ${order.location}`, left, y, { maxWidth: 240 });
  doc.text(`Order Status: ${order.status}`, 320, y);
  y += 16;
  doc.text(`Payment Status: ${order.paymentStatus}`, 320, y);

  y += 32;
  doc.setDrawColor(226, 232, 240);
  doc.line(left, y, 547, y);
  y += 20;

  doc.setFont('helvetica', 'bold');
  doc.text('Description', left, y);
  doc.text('Qty', 360, y);
  doc.text('Amount (UGX)', 450, y);
  y += 10;
  doc.line(left, y, 547, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  if (order.items && order.items.length > 0) {
    order.items.forEach((item) => {
      doc.text(item.name, left, y, { maxWidth: 290 });
      doc.text(String(item.quantity), 360, y);
      doc.text(item.lineTotal > 0 ? formatUGX(item.lineTotal) : 'Quote Pending', 450, y);
      y += 20;
    });
  } else {
    doc.text(order.serviceName || 'Technical Service Request', left, y, { maxWidth: 290 });
    doc.text('1', 360, y);
    doc.text(order.totalAmount > 0 ? formatUGX(order.totalAmount) : 'Quotation Pending', 450, y);
    y += 20;
    if (order.workDescription) {
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(order.workDescription, left, y, { maxWidth: 480 });
      y += 28;
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
    }
  }

  y += 12;
  doc.line(left, y, 547, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.text('Total Amount:', 340, y);
  doc.text(formatUGX(order.totalAmount), 450, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.text('Amount Paid:', 340, y);
  doc.text(formatUGX(order.paidAmount), 450, y);
  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.text('Balance Due:', 340, y);
  doc.text(formatUGX(order.balanceAmount), 450, y);

  y += 50;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Thank you for choosing ${settings.companyName}. "${settings.motto}"`, left, y);

  doc.save(`${order.orderRef}-Receipt.pdf`);
}

export function downloadBusinessReportPDF(
  title: string,
  settings: BusinessSettings,
  summaryRows: { label: string; value: string }[],
  tableHeaders: string[],
  tableRows: string[][]
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 40;
  let y = 44;

  doc.setFillColor(8, 5, 20);
  doc.rect(0, 0, 595, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`${settings.companyName} — ${title}`, left, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString('en-UG')} · Currency: ${settings.currency}`, left, y + 18);

  y = 110;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Executive Summary', left, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  summaryRows.forEach((row) => {
    doc.text(`${row.label}: ${row.value}`, left, y);
    y += 15;
  });

  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const colWidth = Math.floor(515 / Math.max(1, tableHeaders.length));
  tableHeaders.forEach((h, idx) => {
    doc.text(h.slice(0, 22), left + idx * colWidth, y);
  });
  y += 8;
  doc.setDrawColor(203, 213, 225);
  doc.line(left, y, 555, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  tableRows.slice(0, 35).forEach((row) => {
    if (y > 780) {
      doc.addPage();
      y = 48;
    }
    row.forEach((cell, idx) => {
      doc.text(String(cell ?? '').slice(0, 24), left + idx * colWidth, y);
    });
    y += 15;
  });

  doc.save(`TOGIC-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}
