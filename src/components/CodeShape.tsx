import { useMemo } from "react";
import type { CodeSpec } from "../types";
import { BARCODE_QUIET, code128Path, code128Widths, widthsTotal } from "../lib/code128";
import { MAX_LOGO, QUIET, qrMatrix, qrPath } from "../lib/qr";
import { DESIGN } from "../lib/designColors";
import { UI } from "../lib/uiColors";

/** A QR code drawn as one SVG path, fitted in the middle of a w by h box (px). */
export function CodeShape({ spec, text, w, h, logoUrl }: { spec: CodeSpec; text: string; w: number; h: number; logoUrl?: string }) {
  if (spec.symbology === "code128") return <BarcodeShape spec={spec} text={text} w={w} h={h} />;
  const ecc = spec.ecc ?? (logoUrl ? "H" : "M");
  const matrix = useMemo(() => qrMatrix(text, ecc), [text, ecc]);
  const side = Math.min(w, h), x = (w - side) / 2, y = (h - side) / 2;
  const fg = spec.fg ?? DESIGN.black, bg = spec.bg ?? DESIGN.white;
  if (!matrix) {
    return (
      <g>
        <rect x={x} y={y} width={side} height={side} fill={bg === "none" ? UI.panel : bg} stroke={DESIGN.stroke} strokeDasharray="4 3" />
        <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.max(9, side / 9)} fill={UI.ink3}>{text ? "Too long" : "QR code"}</text>
      </g>
    );
  }
  const total = matrix.size + QUIET * 2;
  const logoShare = logoUrl ? Math.min(spec.logoSize ?? 0.2, MAX_LOGO[ecc]) : 0;
  const hole = Math.ceil(matrix.size * logoShare);
  const unit = side / total;
  return (
    <g transform={`translate(${x} ${y})`}>
      {bg !== "none" && <rect width={side} height={side} fill={bg} />}
      <path transform={`translate(${QUIET * unit} ${QUIET * unit}) scale(${unit})`} d={qrPath(matrix, spec.shape ?? "square", hole)} fill={fg} />
      {logoUrl && hole > 0 && (
        <image href={logoUrl} x={(side - hole * unit) / 2} y={(side - hole * unit) / 2} width={hole * unit} height={hole * unit} preserveAspectRatio="xMidYMid meet" />
      )}
    </g>
  );
}

function BarcodeShape({ spec, text, w, h }: { spec: CodeSpec; text: string; w: number; h: number }) {
  const widths = useMemo(() => code128Widths(text), [text]);
  const fg = spec.fg ?? DESIGN.black, bg = spec.bg ?? DESIGN.white;
  if (!widths) {
    return (
      <g>
        <rect width={w} height={h} fill={bg === "none" ? UI.panel : bg} stroke={DESIGN.stroke} strokeDasharray="4 3" />
        <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.max(9, Math.min(h / 3, 14))} fill={UI.ink3}>{text ? "Can’t be a barcode" : "Barcode"}</text>
      </g>
    );
  }
  const total = widthsTotal(widths) + BARCODE_QUIET * 2;
  const unit = w / total;
  const label = spec.showText !== false;
  const textH = label ? Math.min(h * 0.28, Math.max(10, unit * 9)) : 0;
  const barH = Math.max(1, h - textH - (label ? 2 : 0));
  return (
    <g>
      {bg !== "none" && <rect width={w} height={h} fill={bg} />}
      <path transform={`translate(${BARCODE_QUIET * unit} 0) scale(${unit} 1)`} d={code128Path(widths, barH)} fill={fg} />
      {label && <text x={w / 2} y={barH + 1 + textH / 2} textAnchor="middle" dominantBaseline="middle" fontSize={textH * 0.85} fontFamily="monospace" fill={fg}>{text}</text>}
    </g>
  );
}
