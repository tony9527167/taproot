// Synced from taproot-core-swift/Sources/TaprootCore/Config/TaprootLimitsV1.swift.
// Global financial constraints protect fixed-point arithmetic against overflow,
// corruption, and unrealistic precision.
export const TaprootLimitsV1 = {
  // Currency precision covers fiat (0–3), stablecoins (up to 6), and FX (8–9).
  // At scale 9, Int64 supports a maximum value of 9,223,372,036.854775807.
  maxCurrencyScale: 9,
  minCurrencyScale: 0,

  // Portfolio-wide maximum in base currency units: 10 trillion.
  // bigint preserves exact financial arithmetic; this is not a scaled amount.
  maxTotalAssetsValue: 10_000_000_000_000n,

  // Bound parsing/normalization input and keep displayed money compact.
  maxMoneyProcessingCharacters: 32,
  maxMoneyDisplayCharacters: 24,

  // Supports BTC (8 decimals) and ETH (18). Higher scales reduce the maximum
  // representable quantity within Int64.
  maxQuantityScale: 18,
  minQuantityScale: 0,

  // Maximum signed 64-bit integer, represented exactly as bigint.
  maxInt64: 9_223_372_036_854_775_807n,

  // Password derivation: higher iteration counts trade performance for security.
  minPBKDF2Iterations: 1,
  maxPBKDF2Iterations: 1_000_000,
  defaultPBKDF2Iterations: 100_000,
} as const;
