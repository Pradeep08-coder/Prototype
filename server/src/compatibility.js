/**
 * Transparent rule-based compatibility scorer for the prototype.
 * This is a decision-support heuristic, not a certified cargo-safety assessment.
 */
export function evaluateCompatibility(listing, cargo) {
  const reasons = [];
  const volume = Number(cargo.volumeCbm || 0);
  const weight = Number(cargo.weightKg || 0);
  const remaining = Number(listing.available_cbm ?? listing.availableCbm ?? 0);
  const maxWeight = Number(listing.max_weight_kg ?? listing.maxWeightKg ?? 0);
  const accepted = (listing.allowed_cargo || listing.allowedCargo || ['General']).map(x => String(x).toLowerCase());
  const type = String(cargo.cargoType || 'General').toLowerCase();
  const tempAvailable = Boolean(listing.temperature_controlled ?? listing.temperatureControlled);
  const tempRequired = Boolean(cargo.requiresTemperatureControl);

  if (!(volume > 0) || !(weight >= 0)) reasons.push('Enter a valid positive volume and non-negative weight.');
  if (volume > remaining) reasons.push(`Insufficient volume: ${remaining.toFixed(2)} CBM remains.`);
  if (maxWeight > 0 && weight > maxWeight) reasons.push(`Cargo weight exceeds the listing limit of ${maxWeight.toLocaleString()} kg.`);
  if (!accepted.includes('all') && !accepted.includes(type) && !(type === 'general' && accepted.includes('general'))) {
    reasons.push(`Cargo type “${cargo.cargoType}” is not in this listing’s accepted cargo types.`);
  }
  if (tempRequired && !tempAvailable) reasons.push('Temperature-controlled transport is required but unavailable.');

  const compatible = reasons.length === 0;
  const volumeFit = remaining > 0 ? Math.min(100, (volume / remaining) * 100) : 0;
  const score = compatible ? Math.round(70 + Math.min(30, volumeFit * 0.3)) : 0;
  return { compatible, score, reasons, checks: { volumeFit: compatible, weightFit: maxWeight === 0 || weight <= maxWeight, cargoTypeFit: accepted.includes('all') || accepted.includes(type), temperatureFit: !tempRequired || tempAvailable } };
}
