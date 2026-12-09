import { useMemo } from "react";
import type { CodeSpec } from "../types";
import { MAX_LOGO, QUIET, qrMatrix, qrPath } from "../lib/qr";

/** A QR code drawn as one SVG path, fitted in the middle of a w by h box (px). */
export function CodeShape({ spec, text, w, h, logoUrl }: { spec: CodeSpec; text: string; w: number; h: number; logoUrl?: string }) {
  const ecc = spec.ecc ?? (logoUrl ? "H" : "M");
  const matrix = useMemo(() => qrMatrix(text, ecc), [text, ecc]);
  const side = Math.min(w, h), x = (w - side) / 2, y = (h - side) / 2;
  const fg = spec.fg ?? "#000000", bg = spec.bg ?? "#ffffff";
  if (!matrix) {
    return (
      <g>
        <rect x={x} y={y} width={side} height={side} fill={bg === "none" ? "#f4f6f4" : bg} stroke="#cbd5cc" strokeDasharray="4 3" />
        <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.max(9, side / 9)} fill="#6b7a72">{text ? "Too long" : "QR code"}</text>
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
