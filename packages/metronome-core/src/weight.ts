export type WeightUnit = 'kg' | 'lb';

export const MIN_WEIGHT_KG = 20;
export const MAX_WEIGHT_KG = 300;
export const KG_PER_LB = 0.45359237;

export function weightInUnit(weightKg: number, unit: WeightUnit): number {
  return unit === 'lb' ? weightKg / KG_PER_LB : weightKg;
}

function roundedPounds(weightKg: number, scale: number): number {
  // Keep rounded values inside the physical input bounds at both endpoints.
  const minimum = Math.ceil(weightInUnit(MIN_WEIGHT_KG, 'lb') * scale);
  const maximum = Math.floor(weightInUnit(MAX_WEIGHT_KG, 'lb') * scale);
  const rounded = Math.round(weightInUnit(weightKg, 'lb') * scale);
  return Math.min(maximum, Math.max(minimum, rounded)) / scale;
}

export function formatWeight(weightKg: number, unit: WeightUnit): string {
  return unit === 'kg' ? String(weightKg) : roundedPounds(weightKg, 100).toFixed(2);
}

export function formatWeightForDisplay(weightKg: number, unit: WeightUnit): string {
  return String(unit === 'kg' ? Math.round(weightKg * 10) / 10 : roundedPounds(weightKg, 10));
}

export function parseWeightKg(input: string, unit: WeightUnit): number | null {
  if (input.trim() === '') return null;
  const weight = Number(input);
  if (!Number.isFinite(weight) || weight < weightInUnit(MIN_WEIGHT_KG, unit) || weight > weightInUnit(MAX_WEIGHT_KG, unit)) return null;
  if (unit === 'kg') return weight;
  // Clamp only after checking the pound bounds, to absorb floating-point error at the endpoints.
  return Math.min(MAX_WEIGHT_KG, Math.max(MIN_WEIGHT_KG, weight * KG_PER_LB));
}
