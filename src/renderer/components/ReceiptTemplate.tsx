import React from 'react';

export interface ReceiptItemRow {
  name: string;
  quantity: number;
  unitPrice: string;
  total: string;
}

export interface ReceiptTemplateProps {
  saleId: number;
  receiptText?: string;
}

interface ParsedReceiptData {
  saleIdLabel: string;
  date: string;
  cashier: string;
  paymentMethod: string;
  items: ReceiptItemRow[];
  totalFormatted: string;
}

function parseReceiptText(saleId: number, receiptText?: string): ParsedReceiptData {
  const fallback: ParsedReceiptData = {
    saleIdLabel: `#${saleId}`,
    date: '',
    cashier: 'Admin',
    paymentMethod: '',
    items: [],
    totalFormatted: '0 د',
  };

  if (!receiptText) return fallback;

  const lines = receiptText.split('\n');
  let separatorCount = 0;
  const items: ReceiptItemRow[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^-{6,}$/.test(line)) {
      separatorCount += 1;
      continue;
    }

    if (line.startsWith('ژمارەی وەسڵ:')) {
      fallback.saleIdLabel = line.replace('ژمارەی وەسڵ:', '').trim() || `#${saleId}`;
    } else if (line.startsWith('بەروار:')) {
      fallback.date = line.replace('بەروار:', '').trim();
    } else if (line.startsWith('کاشێر:')) {
      fallback.cashier = line.replace('کاشێر:', '').trim();
    } else if (line.startsWith('شێوازی پارەدان:')) {
      fallback.paymentMethod = line.replace('شێوازی پارەدان:', '').trim();
    } else if (line.startsWith('کۆی گشتی:')) {
      const rawTotal = line
        .replace('کۆی گشتی:', '')
        .replace('دینار', '')
        .trim();
      fallback.totalFormatted = rawTotal ? `${rawTotal} د` : '0 د';
    } else if (separatorCount === 2) {
      // Item line format from SaleService: `${name.padEnd(20)} ${qty.padStart(4)} ${price.padStart(8)} ${total.padStart(8)}`
      const match = rawLine.match(/^(.+?)\s+(\d+)\s+([\d,.-]+)\s+([\d,.-]+)\s*$/);
      if (match) {
        items.push({
          name: match[1].trim(),
          quantity: Number(match[2]) || 1,
          unitPrice: `${match[3].trim()} د`,
          total: `${match[4].trim()} د`,
        });
      } else {
        items.push({
          name: line,
          quantity: 1,
          unitPrice: '',
          total: '',
        });
      }
    }
  }

  fallback.items = items;
  return fallback;
}

/** Deterministic vector barcode bars for receipt number (works offline & on 80mm/58mm thermal printers) */
function buildBarcodeBars(code: string): { x: number; w: number }[] {
  const padded = `POS${code.padStart(6, '0')}`;
  const bars: { x: number; w: number }[] = [];
  let x = 2;

  // Start guard
  bars.push({ x, w: 2 });
  x += 4;
  bars.push({ x, w: 1 });
  x += 3;

  for (let i = 0; i < padded.length; i += 1) {
    const charCode = padded.charCodeAt(i);
    for (let bit = 0; bit < 5; bit += 1) {
      const isWide = ((charCode >> bit) & 1) === 1;
      const barWidth = isWide ? 2.5 : 1.2;
      bars.push({ x, w: barWidth });
      x += barWidth + ((i + bit) % 2 === 0 ? 1.5 : 2.2);
    }
  }

  // Stop guard
  bars.push({ x, w: 1 });
  x += 3;
  bars.push({ x, w: 2 });

  return bars;
}

export const ReceiptTemplate: React.FC<ReceiptTemplateProps> = ({ saleId, receiptText }) => {
  const parsed = parseReceiptText(saleId, receiptText);
  const barcodeCode = String(saleId).padStart(6, '0');
  const bars = buildBarcodeBars(String(saleId));
  const lastBar = bars[bars.length - 1];
  const svgWidth = lastBar ? lastBar.x + lastBar.w + 2 : 160;

  return (
    <div id="pos-receipt-printable" className="receipt-paper receipt-zigzag" dir="rtl">
      {/* Centered Receipt Header */}
      <div className="text-center pb-2.5">
        <div className="text-[11px] font-bold tracking-wider text-secondary uppercase">
          مارکێت POS • MARKET POS
        </div>
        <h2 className="text-lg font-black tracking-wide text-text mt-0.5">
          وەسڵی فرۆشتن • RECEIPT
        </h2>
      </div>

      {/* Clean Double-Line Divider */}
      <div className="receipt-double-divider my-2" />

      {/* Receipt Metadata */}
      <div className="text-[11px] space-y-1 py-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-secondary">ژمارەی وەسڵ:</span>
          <span className="font-mono font-black text-text" dir="ltr">
            {parsed.saleIdLabel}
          </span>
        </div>
        {parsed.date && (
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-secondary">بەروار:</span>
            <span className="font-mono font-semibold text-text" dir="ltr">
              {parsed.date}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-secondary">کاشێر:</span>
          <span className="font-semibold text-text">{parsed.cashier}</span>
        </div>
        {parsed.paymentMethod && (
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-secondary">شێوازی پارەدان:</span>
            <span className="font-bold text-text">{parsed.paymentMethod}</span>
          </div>
        )}
      </div>

      <div className="receipt-dashed-divider my-2" />

      {/* Two-Column Item Table */}
      {parsed.items.length > 0 ? (
        <table className="receipt-items-table w-full tabular-nums">
          <thead>
            <tr>
              <th className="text-right">کاڵا / Description</th>
              <th className="text-left">نرخ / Price</th>
            </tr>
          </thead>
          <tbody>
            {parsed.items.map((item, idx) => (
              <tr key={`${item.name}-${idx}`}>
                <td className="text-right align-top">
                  <div className="font-bold text-text leading-snug">{item.name}</div>
                  {item.unitPrice && (
                    <div className="text-[10px] text-secondary font-medium tabular-nums" dir="ltr">
                      {item.quantity} × {item.unitPrice}
                    </div>
                  )}
                </td>
                <td className="text-left align-top font-bold text-text whitespace-nowrap tabular-nums">
                  {item.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        receiptText && (
          <pre className="text-[11px] whitespace-pre-wrap leading-relaxed text-text font-sans">
            {receiptText}
          </pre>
        )
      )}

      <div className="receipt-dashed-divider my-2" />

      {/* Summary Block (Subtotal, Tax, Total) */}
      <div className="space-y-1.5 py-1 text-xs tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-secondary font-semibold">کۆی لاوەکی (Subtotal)</span>
          <span className="font-bold text-text">{parsed.totalFormatted}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-secondary font-semibold">باج (Tax)</span>
          <span className="font-bold text-text">0 د</span>
        </div>
        <div className="receipt-double-divider my-1.5" />
        <div className="flex items-center justify-between text-sm font-black text-text pt-0.5">
          <span>کۆی گشتی (Total)</span>
          <span className="tabular-nums">{parsed.totalFormatted}</span>
        </div>
      </div>

      {/* Centered Barcode + Receipt Number */}
      <div className="mt-4 pt-2 border-t border-border text-center">
        <svg
          className="mx-auto block"
          width="180"
          height="42"
          viewBox={`0 0 ${svgWidth} 40`}
          aria-label={`Receipt Barcode ${barcodeCode}`}
        >
          {bars.map((bar, index) => (
            <rect
              key={index}
              x={bar.x}
              y={2}
              width={bar.w}
              height={36}
              fill="#0F172A"
            />
          ))}
        </svg>
        <div className="font-mono text-[11px] font-bold tracking-widest text-text mt-1 tabular-nums" dir="ltr">
          *{barcodeCode}*
        </div>
        <p className="text-[11px] font-semibold text-secondary mt-2">
          سوپاس بۆ سەردانەکەتان • بەخێربێنەوە
        </p>
      </div>
    </div>
  );
};

export default ReceiptTemplate;
