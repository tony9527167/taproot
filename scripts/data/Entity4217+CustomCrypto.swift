import Foundation
import Iso3166
import TaprootCore

extension Entity4217 {
    static let customAlphabeticCodePrefix = "custom:"
    static let customAlphabeticCodeMaxLength = 10
    static let customNumericCodeStart = 10_000
    static let appSupportedMinorUnitUpperBound = TaprootLimitsV1.maxCurrencyScale
    static let defaultCustomMinorUnit = appSupportedMinorUnitUpperBound

    var isStoredCustomCryptocurrency: Bool {
        Self.isCustomCryptocurrencyCode(alphabeticCode)
    }

    var customCryptocurrencyVisibleCode: String {
        Self.normalizedCustomCryptocurrencyVisibleCode(alphabeticCode)
    }

    var resolvedCryptocurrencyDisplayCode: String {
        let customCode = customCryptocurrencyVisibleCode
        return customCode.isEmpty ? CurrencyCatalog.normalizedCurrencyCode(alphabeticCode) : customCode
    }

    func asStoredCustomCryptocurrency(
        numericCode4217 overridingNumericCode4217: String? = nil
    ) -> Entity4217? {
        let storageCode = Self.normalizedCustomCryptocurrencyStorageCode(alphabeticCode)
        guard !storageCode.isEmpty else {
            return nil
        }

        return Entity4217(
            alphabeticCode: storageCode,
            numericCode4217: Self.normalizedCustomNumericCode4217(overridingNumericCode4217 ?? numericCode4217),
            minorUnit: Self.normalizedCustomCryptocurrencyMinorUnit(minorUnit),
            currency: Self.normalizedCustomCryptocurrencyName(currency),
            entities: [],
            currencyInCN: "",
            currencyInNative: ""
        )
    }

    func asPresentationCustomCryptocurrency() -> Entity4217 {
        guard isStoredCustomCryptocurrency else {
            return self
        }

        return Entity4217(
            alphabeticCode: customCryptocurrencyVisibleCode,
            numericCode4217: Self.normalizedCustomNumericCode4217(numericCode4217),
            minorUnit: Self.normalizedCustomCryptocurrencyMinorUnit(minorUnit),
            currency: Self.normalizedCustomCryptocurrencyName(currency),
            entities: [],
            currencyInCN: "",
            currencyInNative: ""
        )
    }

    static func isCustomCryptocurrencyCode(_ rawCode: String) -> Bool {
        !normalizedCustomCryptocurrencyStorageCode(rawCode).isEmpty
            && CustomMetadataID.hasPrefix(rawCode)
    }

    static func normalizedCustomCryptocurrencyStorageCode(_ rawCode: String) -> String {
        let visibleCode = normalizedCustomCryptocurrencyVisibleCode(rawCode)
        guard !visibleCode.isEmpty else {
            return ""
        }

        return customAlphabeticCodePrefix + visibleCode
    }

    static func normalizedCustomCryptocurrencyVisibleCode(_ rawCode: String) -> String {
        let trimmed = rawCode.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            return ""
        }

        let rawVisibleCode: String
        if CustomMetadataID.hasPrefix(trimmed) {
            rawVisibleCode = String(trimmed.dropFirst(customAlphabeticCodePrefix.count))
        } else {
            rawVisibleCode = trimmed
        }

        return String(
            CustomMetadataID
                .normalizedTokenBody(rawVisibleCode)
                .prefix(customAlphabeticCodeMaxLength)
        )
    }

    static func normalizedCustomCryptocurrencyName(_ rawName: String) -> String {
        MetadataEditorInputRules.finalizedDisplayName(rawName)
    }

    static func normalizedCustomCryptocurrencyMinorUnit(_ rawMinorUnit: Int) -> Int {
        min(max(rawMinorUnit, 0), appSupportedMinorUnitUpperBound)
    }

    static func normalizedCustomNumericCode4217(_ rawNumericCode4217: String) -> String {
        let digitsOnly = rawNumericCode4217
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .filter(\.isNumber)

        return digitsOnly.isEmpty ? String(customNumericCodeStart) : digitsOnly
    }

    // Top 10 + XMR, ETC, and RVN, geared for digital nomads and cross-border workers.
    static let BTC = Entity4217(
        alphabeticCode: "BTC",
        numericCode4217: "1000",
        minorUnit: 8,
        currency: "Bitcoin",
        entities: [],

        currencyInCN: "比特币",
        currencyInNative: "Bitcoin"
    )

    static let USDT = Entity4217(
        alphabeticCode: "USDT",
        numericCode4217: "1001",
        minorUnit: 6,
        currency: "Tether",
        entities: [],

        currencyInCN: "泰达币",
        currencyInNative: "Tether"
    )

    static let USDC = Entity4217(
        alphabeticCode: "USDC",
        numericCode4217: "1002",
        minorUnit: 6,
        currency: "USD Coin",
        entities: [],

        currencyInCN: "",
        currencyInNative: "USD Coin"
    )

    static let ETH = Entity4217(
        alphabeticCode: "ETH",
        numericCode4217: "1003",
        minorUnit: 18,
        currency: "Ethereum",
        entities: [],

        currencyInCN: "以太坊",
        currencyInNative: "Ethereum"
    )

    static let XRP = Entity4217(
        alphabeticCode: "XRP",
        numericCode4217: "1004",
        minorUnit: 6,
        currency: "XRP",
        entities: [],

        currencyInCN: "瑞波币",
        currencyInNative: "XRP"
    )

    static let BNB = Entity4217(
        alphabeticCode: "BNB",
        numericCode4217: "1005",
        minorUnit: 18,
        currency: "BNB",
        entities: [],

        currencyInCN: "币安币",
        currencyInNative: "BNB"
    )

    static let SOL = Entity4217(
        alphabeticCode: "SOL",
        numericCode4217: "1006",
        minorUnit: 9,
        currency: "Solana",
        entities: [],

        currencyInCN: "索拉纳",
        currencyInNative: "Solana"
    )

    static let DOGE = Entity4217(
        alphabeticCode: "DOGE",
        numericCode4217: "1007",
        minorUnit: 8,
        currency: "Dogecoin",
        entities: [],

        currencyInCN: "狗狗币",
        currencyInNative: "Dogecoin"
    )

    static let ADA = Entity4217(
        alphabeticCode: "ADA",
        numericCode4217: "1008",
        minorUnit: 6,
        currency: "Cardano",
        entities: [],

        currencyInCN: "艾达币",
        currencyInNative: "Cardano"
    )

    static let TRX = Entity4217(
        alphabeticCode: "TRX",
        numericCode4217: "1009",
        minorUnit: 6,
        currency: "TRON",
        entities: [],

        currencyInCN: "波场",
        currencyInNative: "TRON"
    )

    static let XMR = Entity4217(
        alphabeticCode: "XMR",
        numericCode4217: "1010",
        minorUnit: 12,
        currency: "Monero",
        entities: [],

        currencyInCN: "门罗币",
        currencyInNative: "Monero"
    )

    static let ETC = Entity4217(
        alphabeticCode: "ETC",
        numericCode4217: "1011",
        minorUnit: 18,
        currency: "Ethereum Classic",
        entities: [],

        currencyInCN: "以太经典",
        currencyInNative: "Ethereum Classic"
    )

    static let RVN = Entity4217(
        alphabeticCode: "RVN",
        numericCode4217: "1012",
        minorUnit: 8,
        currency: "Ravencoin",
        entities: [],

        currencyInCN: "渡鸦币",
        currencyInNative: "Ravencoin"
    )

    static let builtInCryptocurrencies: [Entity4217] = [
        BTC,
        USDT,
        USDC,
        ETH,
        XRP,
        BNB,
        SOL,
        DOGE,
        ADA,
        TRX,
        XMR,
        ETC,
        RVN,
    ]
}
