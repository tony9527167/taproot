import Foundation
import CryptoKit
import CommonCrypto

let args = CommandLine.arguments
// swift scripts/generate-ios-vault-fixture.swift src/storage/fixtures/ios-vault.json src/storage/fixtures/ios-vault.tdf
let input = try Data(contentsOf: URL(fileURLWithPath: args[1]))
let password = "test-password"
let salt = Data((0..<16).map(UInt8.init))
var keyBytes = [UInt8](repeating: 0, count: 32)
let passwordBytes = Array(password.utf8)
let status = salt.withUnsafeBytes { saltPtr in
    passwordBytes.withUnsafeBytes { passwordPtr in
        CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2), passwordPtr.baseAddress!.assumingMemoryBound(to: Int8.self), passwordBytes.count, saltPtr.baseAddress!.assumingMemoryBound(to: UInt8.self), salt.count, CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), 100_000, &keyBytes, 32)
    }
}
guard status == kCCSuccess else { fatalError("KDF failed") }
let sealed = try AES.GCM.seal(input, using: SymmetricKey(data: keyBytes))
var output = Data("TAPROOT1".utf8)
output.append(contentsOf: [1, 0, 1, 134, 160, 16])
output.append(salt)
output.append(sealed.combined!)
try output.write(to: URL(fileURLWithPath: args[2]))
