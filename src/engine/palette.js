// 科学可视化语义色板（浅灰实验室画布 + 高辨识度工程色）
export const SEMANTIC_COLORS = {
  slate:   { hex: 0x475569, css: '#475569', light: '#f1f5f9', border: '#cbd5e1', metalness: 0.16, roughness: 0.56 },
  neutral: { hex: 0x94a3b8, css: '#94a3b8', light: '#f8fafc', border: '#e2e8f0', metalness: 0.10, roughness: 0.68 },
  blue:    { hex: 0x2563eb, css: '#2563eb', light: '#eff6ff', border: '#bfdbfe', metalness: 0.18, roughness: 0.42 },
  teal:    { hex: 0x0d9488, css: '#0d9488', light: '#f0fdfa', border: '#99f6e4', metalness: 0.16, roughness: 0.44 },
  indigo:  { hex: 0x4f46e5, css: '#4f46e5', light: '#eef2ff', border: '#c7d2fe', metalness: 0.20, roughness: 0.38 },
  emerald: { hex: 0x059669, css: '#059669', light: '#ecfdf5', border: '#a7f3d0', metalness: 0.16, roughness: 0.42 },
  amber:   { hex: 0xd97706, css: '#d97706', light: '#fffbeb', border: '#fde68a', metalness: 0.14, roughness: 0.46 },
  red:     { hex: 0xdc2626, css: '#dc2626', light: '#fef2f2', border: '#fecaca', metalness: 0.14, roughness: 0.46 }
};

// memory_grid 内部槽位状态语义配色（含顶面丝印背景、边框、文字色，保证极高可读性）
export const GRID_CELL_STATES = {
  free:     { hex: 0xe2e8f0, topBg: '#f1f5f9', topBorder: '#cbd5e1', text: '#64748b', sub: '#94a3b8', opacity: 0.86, lift: 0.00 },
  used:     { hex: 0x2563eb, topBg: '#2563eb', topBorder: '#1d4ed8', text: '#ffffff', sub: '#dbeafe', opacity: 0.98, lift: 0.12 },
  usedB:    { hex: 0x0d9488, topBg: '#0d9488', topBorder: '#0f766e', text: '#ffffff', sub: '#ccfbf1', opacity: 0.98, lift: 0.12 },
  fragment: { hex: 0xf59e0b, topBg: '#fef3c7', topBorder: '#d97706', text: '#92400e', sub: '#b45309', opacity: 0.98, lift: 0.06 },
  wasted:   { hex: 0xef4444, topBg: '#fee2e2', topBorder: '#dc2626', text: '#991b1b', sub: '#dc2626', opacity: 0.98, lift: 0.08 },
  shared:   { hex: 0x059669, topBg: '#059669', topBorder: '#047857', text: '#ffffff', sub: '#d1fae5', opacity: 0.99, lift: 0.18 },
  hot:      { hex: 0x2563eb, topBg: '#2563eb', topBorder: '#1e40af', text: '#ffffff', sub: '#dbeafe', opacity: 0.98, lift: 0.14 },
  cold:     { hex: 0x4f46e5, topBg: '#eef2ff', topBorder: '#4f46e5', text: '#312e81', sub: '#4338ca', opacity: 0.98, lift: 0.10 },
  new:      { hex: 0x4f46e5, topBg: '#4f46e5', topBorder: '#3730a3', text: '#ffffff', sub: '#e0e7ff', opacity: 0.98, lift: 0.15 }
};

export function getSemanticColor(name) {
  return SEMANTIC_COLORS[name] || SEMANTIC_COLORS.slate;
}

export function getGridCellStyle(state) {
  return GRID_CELL_STATES[state] || GRID_CELL_STATES.free;
}
