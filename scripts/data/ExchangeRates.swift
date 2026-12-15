import Foundation
import Iso3166
import TaprootCore

/// Foreign exchange rates.
/// All rates are based on 100 USD.
/// Updated on 2026-04-30.
/// Source:
/// https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-04-30/v1/currencies/usd.json
enum ExchangeRates {
    static let baseAmountUSD: Decimal = 100.0
    static let lastUpdated = "2026-04-30"
    static let customRatesStorageKey = "settings.customExchangeRates.v1"

    static let rates: [String: Decimal] = [
        // Top N globally traded currencies by volume and economic influence.
        "USD": 100,
        "EUR": Decimal(string: "85.700157")!,
        "JPY": Decimal(string: "16039.246301")!,
        "GBP": Decimal(string: "74.210509")!,
        "CNY": Decimal(string: "683.824867")!,
        "HKD": Decimal(string: "783.583792")!,
        "AUD": Decimal(string: "140.274103")!,
        "CAD": Decimal(string: "136.778908")!,
        "CHF": Decimal(string: "79.147952")!,
        "SGD": Decimal(string: "128.071944")!,
        "NZD": Decimal(string: "171.366035")!,
        // Others with strong economic influence or regional importance.
        "KRW": Decimal(string: "148524.957343")!,
        "THB": Decimal(string: "3278.017224")!,
        "PHP": Decimal(string: "6151.895987")!,
        "INR": Decimal(string: "9494.882758")!,
        "IDR": Decimal(string: "1737999.593181")!,
        "SAR": Decimal(string: "375.059369")!,
        "AED": Decimal(string: "367.249856")!,
        "KWD": Decimal(string: "30.799008")!,
        // Emerging market currencies with growing global relevance.
        "SEK": Decimal(string: "931.521803")!,
        "NOK": Decimal(string: "931.971301")!,
        "DKK": Decimal(string: "640.398883")!,
        "PLN": Decimal(string: "364.986858")!,
        "HUF": Decimal(string: "31356.742417")!,
        "CZK": Decimal(string: "2090.100689")!,
        "ILS": Decimal(string: "297.244997")!,
        "TRY": Decimal(string: "4518.368458")!,
        "ZAR": Decimal(string: "1683.241591")!,
        "BRL": Decimal(string: "501.96999")!,
        "MXN": Decimal(string: "1755.024557")!,
        "RUB": Decimal(string: "7474.714511")!,
        // Special-case currencies commonly used in specific regions.
        "MOP": Decimal(string: "807.502192")!,
        "TWD": Decimal(string: "3166.078678")!,
        "CNH": Decimal(string: "684.177866")!,
    ]

    /// Crypto quote currencies.
    /// BTC rate means "BTC units per 100 USD".
    static let cryptoRates: [String: Decimal] = [
        Entity4217.BTC.alphabeticCode: Decimal(string: "0.0013178351")!,
        Entity4217.USDT.alphabeticCode: Decimal(string: "100.046466")!,
        Entity4217.USDC.alphabeticCode: Decimal(string: "100.020064")!,
        Entity4217.ETH.alphabeticCode: Decimal(string: "0.044398286")!,
        Entity4217.XRP.alphabeticCode: Decimal(string: "72.822893")!,
        Entity4217.BNB.alphabeticCode: Decimal(string: "0.16190757")!,
        Entity4217.SOL.alphabeticCode: Decimal(string: "1.2040021")!,
        Entity4217.DOGE.alphabeticCode: Decimal(string: "938.079748")!,
        Entity4217.ADA.alphabeticCode: Decimal(string: "405.085711")!,
        Entity4217.TRX.alphabeticCode: Decimal(string: "308.766665")!,
        Entity4217.XMR.alphabeticCode: Decimal(string: "0.26491675")!,
        Entity4217.ETC.alphabeticCode: Decimal(string: "11.987141")!,
        Entity4217.RVN.alphabeticCode: Decimal(string: "17144.394629")!,
    ]

    static let builtInRates: [String: Decimal] = rates.merging(cryptoRates) { _, crypto in
        crypto
    }

    static func availableRateCodes(defaults: UserDefaults = .standard) -> [String] {
        let builtInCodes = Set(builtInRates.keys.map(normalizedCurrencyCode))
        let customCodes = Set(customRates(defaults: defaults).keys.map(normalizedCurrencyCode))
        return Array(builtInCodes.union(customCodes))
            .filter { !$0.isEmpty }
            .sorted()
    }

    /// Get the exchange rate for a specific currency code.
    /// Custom rates override built-ins.
    static func rate(
        for currencyCode: String,
        defaults: UserDefaults = .standard
    ) -> Decimal? {
        let normalized = normalizedCurrencyCode(currencyCode)
        guard !normalized.isEmpty else {
            return nil
        }

        if let custom = customRates(defaults: defaults)[normalized] {
            return custom
        }
        return builtInRates[normalized]
    }

    static func usdPerUnit(
        for currencyCode: String,
        defaults: UserDefaults = .standard
    ) -> Decimal? {
        guard let storedRate = rate(for: currencyCode, defaults: defaults),
              storedRate > 0
        else {
            return nil
        }

        return baseAmountUSD / storedRate
    }

    static func customRates(defaults: UserDefaults = .standard) -> [String: Decimal] {
        decodeCustomRates(from: defaults.string(forKey: customRatesStorageKey) ?? "")
    }

    static func saveCustomRates(_ customRates: [String: Decimal], defaults: UserDefaults = .standard) {
        defaults.set(
            encodeCustomRates(customRates),
            forKey: customRatesStorageKey
        )
    }

    static func decodeCustomRates(from rawJSON: String) -> [String: Decimal] {
        guard !rawJSON.isEmpty, let data = rawJSON.data(using: .utf8) else {
            return [:]
        }

        guard let decoded = try? JSONDecoder().decode([String: String].self, from: data) else {
            return [:]
        }

        var normalized: [String: Decimal] = [:]
        for (rawCode, rawRate) in decoded {
            let code = normalizedCurrencyCode(rawCode)
            guard !code.isEmpty,
                  let rate = Decimal(string: rawRate),
                  rate > 0
            else {
                continue
            }
            normalized[code] = rate
        }

        return normalized
    }

    static func encodeCustomRates(_ customRates: [String: Decimal]) -> String {
        let encodedMap: [String: String] = customRates.reduce(into: [:]) { partialResult, entry in
            let code = normalizedCurrencyCode(entry.key)
            guard !code.isEmpty, entry.value > 0 else {
                return
            }
            partialResult[code] = NSDecimalNumber(decimal: entry.value).stringValue
        }

        guard let data = try? JSONEncoder().encode(encodedMap),
              let json = String(data: data, encoding: .utf8)
        else {
            return "{}"
        }

        return json
    }

    /// Convert an amount from one currency into another using rates.
    /// Rates are quoted as "units per 100 USD".
    static func convert(
        amount: Decimal,
        from sourceCode: String,
        to targetCode: String,
        defaults: UserDefaults = .standard
    ) -> Decimal? {
        let normalizedSource = normalizedCurrencyCode(sourceCode)
        let normalizedTarget = normalizedCurrencyCode(targetCode)
        guard !normalizedSource.isEmpty, !normalizedTarget.isEmpty else {
            return nil
        }

        if normalizedSource == normalizedTarget {
            return TaprootLimitsV1.clampedAmount(amount, currencyCode: normalizedTarget)
        }

        guard let sourceRate = rate(for: normalizedSource, defaults: defaults),
              let targetRate = rate(for: normalizedTarget, defaults: defaults),
              sourceRate > 0
        else {
            return nil
        }

        let converted = amount * targetRate / sourceRate
        return TaprootLimitsV1.clampedAmount(converted, currencyCode: normalizedTarget)
    }

    /// Converts a crypto amount into fiat for UI display in asset screens.
    ///
    /// The conversion follows the app's displayed rate convention:
    /// - `sourceRate`: crypto units per USD 100
    /// - `targetRate`: fiat units per USD 100
    ///
    /// Formula:
    /// `amountInFiat = amount * targetRate / sourceRate`
    ///
    /// Because both rates are expressed per USD 100, the base amount cancels out.
    static func convertCryptoToFiatDisplayAmount(
        amount: Decimal,
        from sourceCryptoCode: String,
        to targetFiatCode: String,
        defaults: UserDefaults = .standard
    ) -> Decimal? {
        let normalizedSource = normalizedCurrencyCode(sourceCryptoCode)
        let normalizedTarget = normalizedCurrencyCode(targetFiatCode)
        guard !normalizedSource.isEmpty, !normalizedTarget.isEmpty else {
            return nil
        }

        guard CurrencyCatalog.isCryptocurrencyCode(normalizedSource),
              !CurrencyCatalog.isCryptocurrencyCode(normalizedTarget)
        else {
            return nil
        }

        if normalizedSource == normalizedTarget {
            return TaprootLimitsV1.clampedAmount(amount, currencyCode: normalizedTarget)
        }

        guard let sourceRate = rate(for: normalizedSource, defaults: defaults),
              let targetRate = rate(for: normalizedTarget, defaults: defaults),
              sourceRate > 0
        else {
            return nil
        }

        let converted = amount * targetRate / sourceRate
        return TaprootLimitsV1.clampedAmount(converted, currencyCode: normalizedTarget)
    }

    private static func normalizedCurrencyCode(_ rawCode: String) -> String {
        rawCode
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .uppercased()
    }
}
