import { describe, expect, it } from 'vitest';
import { estimateCalories } from './domain';
import { formatWeight, formatWeightForDisplay, parseWeightKg, weightInUnit } from './weight';

describe('body weight units', () => {
  it('uses the specified pound conversion without rounding the saved kilograms', () => {
    expect(parseWeightKg('150', 'lb')).toBeCloseTo(68.0388555, 10);
    expect(weightInUnit(68.0388555, 'lb')).toBeCloseTo(150, 10);
    expect(parseWeightKg('70.123456', 'kg')).toBe(70.123456);
    expect(formatWeight(70.123456, 'kg')).toBe('70.123456');
    expect(formatWeight(70.123456, 'lb')).toBe('154.60');
  });

  it('applies the same physical limits in both units', () => {
    for (const unit of ['kg', 'lb'] as const) {
      const min = weightInUnit(20, unit);
      const max = weightInUnit(300, unit);
      expect(parseWeightKg(String(min), unit)).toBeCloseTo(20, 12);
      expect(parseWeightKg(String(max), unit)).toBeCloseTo(300, 12);
      expect(parseWeightKg(String(min - 0.0001), unit)).toBeNull();
      expect(parseWeightKg(String(max + 0.0001), unit)).toBeNull();
      expect(parseWeightKg(formatWeight(20, unit), unit)).not.toBeNull();
      expect(parseWeightKg(formatWeight(300, unit), unit)).not.toBeNull();
      expect(parseWeightKg(formatWeightForDisplay(20, unit), unit)).not.toBeNull();
      expect(parseWeightKg(formatWeightForDisplay(300, unit), unit)).not.toBeNull();
    }
  });

  it('formats kilograms and pounds with at most one decimal place', () => {
    expect(formatWeightForDisplay(45.359237, 'kg')).toBe('45.4');
    expect(formatWeightForDisplay(45.359237, 'lb')).toBe('100');
    expect(formatWeightForDisplay(70, 'kg')).toBe('70');
    expect(formatWeightForDisplay(70.123456, 'lb')).toBe('154.6');
    expect(formatWeightForDisplay(20, 'lb')).toBe('44.1');
    expect(formatWeightForDisplay(300, 'lb')).toBe('661.3');
  });

  it('rejects missing and invalid input and estimates equal calories for equal weights', () => {
    for (const input of ['', ' ', 'abc', 'Infinity', 'NaN', '-150']) {
      expect(parseWeightKg(input, 'lb')).toBeNull();
    }
    const kg = parseWeightKg('70.25', 'kg');
    const lb = parseWeightKg(String(weightInUnit(70.25, 'lb')), 'lb');
    expect(lb).toBeCloseTo(kg!, 12);
    expect(estimateCalories('jogging', lb, 1800, null)).toBe(estimateCalories('jogging', kg, 1800, null));
  });
});
