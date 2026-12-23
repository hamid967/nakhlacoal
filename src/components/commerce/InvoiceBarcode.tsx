import { useMemo } from 'react';

/**
 * ISO/IEC 15417 Code 128 bar/space module width patterns (indices 0..106).
 * Entries 0..105 have 6 alternating bar/space widths summing to 11 modules.
 * Entry 106 (STOP) has 7 alternating bar/space widths summing to 13 modules.
 */
const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', // 0-9
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', // 10-19
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', // 20-29
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', // 30-39
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', // 40-49
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', // 50-59
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', // 60-69
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', // 70-79
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', // 80-89
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', // 90-99
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',                              // 100-106
];

const START_CODE_B = 104;
const STOP_CODE = 106;
const QUIET_ZONE_MODULES = 10;

interface BarcodeBar {
  x: number;
  w: number;
}

/**
 * Encodes an invoice number string into ISO/IEC 15417 Code 128B bars.
 * Non-printable ASCII characters are stripped cleanly so the barcode is always valid.
 */
function encodeCode128B(rawValue: string): {
  cleanValue: string;
  bars: BarcodeBar[];
  totalModules: number;
} {
  const sanitized = rawValue
    .trim()
    .replace(/[^\x20-\x7E]/g, '')
    .slice(0, 40);
  const cleanValue = sanitized || 'INV-0000';

  const codes: number[] = [START_CODE_B];
  let checksum = START_CODE_B;

  for (let i = 0; i < cleanValue.length; i++) {
    const code = cleanValue.charCodeAt(i) - 32;
    codes.push(code);
    checksum += code * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(STOP_CODE);

  const bars: BarcodeBar[] = [];
  let cursor = QUIET_ZONE_MODULES;

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    for (let i = 0; i < pattern.length; i++) {
      const width = Number(pattern[i]);
      if (i % 2 === 0) {
        bars.push({ x: cursor, w: width });
      }
      cursor += width;
    }
  }

  return {
    cleanValue,
    bars,
    totalModules: cursor + QUIET_ZONE_MODULES,
  };
}

interface InvoiceBarcodeProps {
  value: string;
  height?: number;
  showText?: boolean;
  label?: string;
  className?: string;
  barColor?: string;
}

/**
 * Crisp vector SVG Code 128B barcode for invoice numbers — scannable on screen and 300+ DPI print.
 */
export function InvoiceBarcode({
  value,
  height = 46,
  showText = true,
  label,
  className = '',
  barColor = '#0E1A15',
}: InvoiceBarcodeProps) {
  const { cleanValue, bars, totalModules } = useMemo(() => encodeCode128B(value), [value]);

  return (
    <div className={`inline-flex flex-col items-center ${className}`} dir="ltr">
      {label ? (
        <span className="mb-1 text-[10px] font-medium tracking-wide text-[#5C5446]" dir="auto">
          {label}
        </span>
      ) : null}
      <svg
        role="img"
        aria-label={`Barcode ${cleanValue}`}
        viewBox={`0 0 ${totalModules} ${height}`}
        preserveAspectRatio="none"
        className="w-full max-w-[240px]"
        style={{ height }}
      >
        <rect x={0} y={0} width={totalModules} height={height} fill="#FFFFFF" />
        {bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.w} height={height} fill={barColor} />
        ))}
      </svg>
      {showText ? (
        <span className="mt-1.5 font-mono text-[11px] font-semibold tracking-[0.22em] text-[#17241E] tabular-nums">
          {cleanValue}
        </span>
      ) : null}
    </div>
  );
}

export default InvoiceBarcode;
