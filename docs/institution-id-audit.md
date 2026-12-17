# Institution ID audit

<!-- cspell:disable -->

Reviewed on 2026-12-17 against the [v2 policy](institution-ids.md). All 146 original institution records were reviewed; comment rows are excluded. The current catalog contains **145 institutions: 115 BIC entries and 30 prefixed internal entries**. This pass corrected **46 IDs**, plus the metadata changes below. All current IDs satisfy the format and regional uniqueness checks.

BIC evidence identifies the registered entity or associated parent, not transfer routing or network connectivity. Internal entries are explicitly project-assigned IDs; no matching BIC was established for the represented entry, or reuse would collide. A missing GLEIF match alone is not evidence that no BIC exists. Prior BIC corrections are recorded in the [first-batch report](institution-bic-corrections.md).

## Entity and region corrections

- Removed `YUEBANKCN001` / Yuehai Bank Digital: the record only said “regional digital banking services”; no identifiable legal entity, headquarters, or official source was established. No replacement ID was invented.
- Longbridge Securities now uses catalog region `SG` and `_LONGBRSGSG`, matching Long Bridge Securities Pte. Ltd. The old `CN` entry did not establish a mainland securities entity. The Hong Kong entity remains separate.
- NewUp Bank was mislabeled: its Chinese description identifies 四川新网银行. Corrected the name to **Sichuan XW Bank**, with `_XWBANKCNCD` (Chengdu), rather than confusing it with Liaoning NewUp Bank.
- Fubon Virtual Bank is now **Fubon Bank (Hong Kong)**, with the verified entity code `IBALHKHHXXX`. No separate virtual-bank entity was established.
- Wise uses ISO region `GB`, replacing `UK`.
- Standard Chartered, Citi, HSBC, and Maybank Singapore now identify their local incorporated entities; ANZ Singapore uses `ANZBSGSXXXX`, normalized from `ANZBSGSX`.
- aiBank / Baixin Bank and PAO Bank / Ping An OneConnect Bank are retained as catalog aliases. Assign the official BIC to one entry and a prefixed internal ID to the other; they do not represent different legal entities. FSMOne / FSM Global are also brand aliases with distinct internal IDs.

## Internal location abbreviations

| Code | Location                 |
| ---- | ------------------------ |
| BJ   | Beijing                  |
| CD   | Chengdu                  |
| NJ   | Nanjing                  |
| CC   | Changchun                |
| HK   | Hong Kong                |
| SG   | Singapore                |
| SM   | Smithfield, Rhode Island |
| LM   | Lake Mary, Florida       |
| SP   | St. Petersburg, Florida  |
| NY   | New York                 |
| SF   | San Francisco            |
| DR   | Draper, Utah             |
| LH   | Lehi, Utah               |
| MC   | McLean, Virginia         |
| HZ   | Hangzhou                 |
| SZ   | Shenzhen                 |

Two-letter abbreviations are project selections for the sourced headquarters locations, not ISO city codes or official BIC locations. Institution-specific abbreviations such as `SM`, `DR`, and `LH` are documented here because no universal two-letter city standard exists.

## CN (41)

| Institution                 | Current ID    | Type     | Evidence                                                                                                                                                                                      |
| --------------------------- | ------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ICBC                        | `ICBKCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493002ERZU2K9PZDL40)                                                                                                                       |
| CCB                         | `PCBCCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493001KQW6DM7KEDR62)                                                                                                                       |
| ABC                         | `ABOCCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300E7TSGLCOVSY746)                                                                                                                       |
| BOC                         | `BKCHCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/54930053HGCFWVHYZX42)                                                                                                                       |
| Bank of Communications      | `COMMCNSHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300AX1UM10U30HK09)                                                                                                                       |
| PSBC                        | `PSBCCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1040311005298)                                                                                                                       |
| CMB                         | `CMBCCNBSXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300MKO5B60FFIHF58)                                                                                                                       |
| CMBC                        | `MSBCCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300HBUGSQD1VCXG94)                                                                                                                       |
| CITIC Bank                  | `CIBKCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1030211000384)                                                                                                                       |
| SPD Bank                    | `SPDBCNSHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1031031001330)                                                                                                                       |
| Industrial Bank             | `FJIBCNBAXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1030935001303)                                                                                                                       |
| Ping An Bank                | `SZDBCNBSXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300W9MKNIVWXFM679)                                                                                                                       |
| China Everbright Bank       | `EVERCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300U6PKQ4H1P34E17)                                                                                                                       |
| Hua Xia Bank                | `HXBKCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300AKNDEHIGVDZW37)                                                                                                                       |
| China Guangfa Bank          | `GDBKCN22XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300WZTQIHZUPFYM20)                                                                                                                       |
| Bank of Beijing             | `BJCNCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1080211000042)                                                                                                                       |
| Bank of Shanghai            | `BOSHCNSHXXX` | BIC      | [Source](https://elucidate.co/directory/bank-of-shanghai-boshcnsh)                                                                                                                            |
| Bank of Jiangsu             | `BOJSCNBNXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1086832000046)                                                                                                                       |
| Bank of Ningbo              | `BKNBCN22XXX` | BIC      | [Source](https://wise.com/gb/swift-codes/BKNBCN22XXX)                                                                                                                                         |
| Bank of Nanjing             | `NJCBCNBNXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1086932000062)                                                                                                                       |
| CITIC Securities            | `CSCLCNBJXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300E1006744000068)                                                                                                                       |
| Huatai Securities           | `HUSECNBNXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/3003009ABT0UCWO79Q77)                                                                                                                       |
| Guotai Junan Securities     | `GTJACNSHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300E1005431000017)                                                                                                                       |
| China Galaxy Securities     | `CGSCCNB1XXX` | BIC      | [Source](https://wise.com/us/swift-codes/CGSCCNB1XXX)                                                                                                                                         |
| CICC                        | `CICPCNBBXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/529900OS3SVVTT56QN67)                                                                                                                       |
| Haitong Securities          | `HSEUCNS1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300E1003931000068)                                                                                                                       |
| GF Securities               | `SEOOCN21XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/3003007E0Y3ZJ5HNA936)                                                                                                                       |
| CSC Financial               | `CHSPCNS1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/3003006CDEBNKXHOI130)                                                                                                                       |
| Shenwan Hongyuan Securities | `SWHYCNSHXXX` | BIC      | [Source](https://wise.com/us/swift-codes/SWHYCNSHXXX) — Matched mainland securities entity; corroborated by Qonto.                                                                            |
| China Merchants Securities  | `CHMCCNBSXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/30030060IEIMX476KH87)                                                                                                                       |
| WeBank                      | `WEKKCN22XXX` | BIC      | [Source](https://elucidate.co/directory/webank-co-ltd-wekkcn22)                                                                                                                               |
| MYbank                      | `ZHECCNBBXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1302533000096)                                                                                                                       |
| aiBank                      | `CIKCCNB1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1389011000077) — 中信百信银行股份有限公司; official BIC owner.                                                                       |
| Sichuan XW Bank             | `_XWBANKCNCD` | Internal | [Source](https://www.xwbank.com/) — The Chinese description identifies 四川新网银行; correct English name to Sichuan XW Bank, not Liaoning NewUp Bank. CD = Chengdu.                          |
| Baixin Bank                 | `_BAIXINCNBJ` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/300300C1389011000077) — Same entity as aiBank; retain this catalog alias with an internal ID to avoid regional BIC collision. BJ = Beijing. |
| Suning Bank                 | `_SUNINGCNNJ` | Internal | [Source](https://zh.wikipedia.org/wiki/江苏苏商银行) — Former Jiangsu Suning Bank, now Jiangsu Su Merchants Bank; NJ = Nanjing.                                                               |
| Yillion Bank                | `_YILLIOCNCC` | Internal | [Source](https://www.yillionbank.com/page/about.html) — 吉林亿联银行股份有限公司; CC = Changchun.                                                                                             |
| Kincheng Bank               | `KCBCCNBTXXX` | BIC      | [Source](https://ksbc.kg/correspondents/)                                                                                                                                                     |
| ZGC Bank                    | `BEZHCNB1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/300300C1380411000059)                                                                                                                       |
| Alipay                      | `_ALIPAYCNHZ` | Internal | [Source](https://www.alipay.cn/lianxi.html)                                                                                                                                                   |
| WeChat Pay                  | `_TENPAYCNSZ` | Internal | [Source](https://posts.tenpay.com/posts/18ed0968618e3db204d4931651708953.html)                                                                                                                |

## HK (35)

| Institution                      | Current ID    | Type     | Evidence                                                                                                                                                                                          |
| -------------------------------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HSBC                             | `HSBCHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/2HI3YI5320L3RW6NJ957)                                                                                                                           |
| BOCHK                            | `BKCHHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/KNPC1X7GHDZW8U2ZSF89)                                                                                                                           |
| Standard Chartered Hong Kong     | `SCBLHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/X5AV1MBDXGRPX5UGMX13)                                                                                                                           |
| Hang Seng Bank                   | `HASEHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493009Z5F07LWZYMK62)                                                                                                                           |
| BEA                              | `BEASHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/CO6GC26LCGGRTUESIP55)                                                                                                                           |
| ICBC Asia                        | `UBHKHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300RB8ZUQ2QO5HJ15)                                                                                                                           |
| CCB Asia                         | `CCBQHKAXXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300MPFMWO1KUUZ497)                                                                                                                           |
| DBS Hong Kong                    | `DHBKHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/JB11ZK3Z2RFU15QNWV97)                                                                                                                           |
| Nanyang Commercial Bank          | `NYCBHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/SC4P6WZO702RYEIU7J93)                                                                                                                           |
| China CITIC Bank International   | `KWHKHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/54930034UPFJV0NHXV95)                                                                                                                           |
| CMB Wing Lung Bank               | `WUBAHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300O8T6I5A7FBMN18)                                                                                                                           |
| JPMorgan Hong Kong               | `CHASHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/7H6GLXDRUGQFU57RNE97)                                                                                                                           |
| HSBC Broking                     | `HCBSHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300EQI2U1JDWE9P35) — HSBC Broking Services (Asia) Limited, matching the official contact page https://www.hsbc.com.hk/broking/help/contact/. |
| BOCI Securities                  | `BOCIHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300VO4FJKJIJG2H24)                                                                                                                           |
| CCB International Securities     | `CCNSHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900A39DC9VARHLI74)                                                                                                                           |
| CMB International                | `CMBIHKH1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900LN0XRWKIE1KU86)                                                                                                                           |
| Haitong International            | `HISMHKH1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300NE01PCWMXUF415)                                                                                                                           |
| Guotai Junan International       | `GJIHHKH1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/2138006FECWIZUO67V37)                                                                                                                           |
| Futu Securities                  | `FUTUHKH2XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/213800VQ96GU9PLDDE48)                                                                                                                           |
| Tiger Brokers Hong Kong          | `_TIGERHKHK`  | Internal | [Source](https://www.itiger.com/hk/en) — Tiger Brokers (HK) Global Limited; Hong Kong.                                                                                                            |
| Longbridge Securities Hong Kong  | `_LONGBRHKHK` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/254900MQN3R8HQYJ5U54) — 長橋證券（香港）有限公司; Hong Kong.                                                                                    |
| Interactive Brokers Hong Kong    | `IBKRHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493006E0OXBY133DB14)                                                                                                                           |
| Soochow Securities International | `CIEAHKH1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900PBVAJCRTMHCB61)                                                                                                                           |
| uSMART                           | `_USMARTHKHK` | Internal | [Source](https://www.usmartglobal.com/) — uSmart Securities Limited; Hong Kong.                                                                                                                   |
| Webull Securities                | `_WEBULLHKHK` | Internal | [Source](https://www.webull.hk/en/help/faq/602-What-is-Webull-Securities-Limited) — Webull Securities Limited; Hong Kong.                                                                         |
| ZA Bank                          | `AABLHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/2549006ZQ1MUJIL0VD24)                                                                                                                           |
| Mox Bank                         | `MOXBHKHKXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300RIJI1OTIGU0H19)                                                                                                                           |
| WeLab Bank                       | `WEDIHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900G8TFWE2UURDM43)                                                                                                                           |
| livi Bank                        | `LIVIHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900EYI9IWKLR0UI93)                                                                                                                           |
| Fusion Bank                      | `IFFUHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/213800HZ9JK1SGIMJ396)                                                                                                                           |
| Airstar Bank                     | `AIRRHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/984500F3E67C1D6D1486)                                                                                                                           |
| Ant Bank (Hong Kong)             | `ASEHHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900PQ3EOCC8B95F23)                                                                                                                           |
| PAO Bank                         | `PONCHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/254900TZXPORYPPSU808) — PAO Bank is a previous legal name of Ping An Digital Bank (International) Limited.                                      |
| Ping An OneConnect Bank          | `_PINGANHKHK` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/254900TZXPORYPPSU808) — Previous legal name of the PAO Bank entity; preserve this catalog alias without duplicating its regional BIC identity.  |
| Fubon Bank (Hong Kong)           | `IBALHKHHXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/RZP0S2BXNUO20ZHKCV45) — Correct entity name to Fubon Bank (Hong Kong); not a separately verified virtual bank.                                  |

## US (36)

| Institution             | Current ID    | Type     | Evidence                                                                                                                                                                                                                                                             |
| ----------------------- | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JPMorgan Chase          | `CHASUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/7H6GLXDRUGQFU57RNE97)                                                                                                                                                                                              |
| Bank of America         | `BOFAUS3NXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/B4TYDEB6GKMZO031MB27)                                                                                                                                                                                              |
| Wells Fargo             | `WFBIUS6SXXX` | BIC      | [Source](https://www.wellsfargo.com/assets/pdf/commercial/international/resources/swift-intermediary-bank-details.pdf)                                                                                                                                               |
| Citibank                | `CITIUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/E57ODZWZ7FF32TWEFA76)                                                                                                                                                                                              |
| U.S. Bank               | `USBKUS44XXX` | BIC      | [Source](https://www.usbank.com/dam/documents/pdf/commercial-banking/SSI-List-Detailed-Instructions.pdf)                                                                                                                                                             |
| PNC Bank                | `PNCCUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/AD6GFRVSDT01YPT1CS68)                                                                                                                                                                                              |
| Truist Bank             | `BRBTUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/JJKC32MCHWDI71265Z06)                                                                                                                                                                                              |
| Capital One             | `HIBKUS44XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/207ALC1P1YM0OVDV0K75)                                                                                                                                                                                              |
| TD Bank                 | `NRTHUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/03D0JEWFDFUS0SEEKG89)                                                                                                                                                                                              |
| KeyBank                 | `KEYBUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/HUX2X73FUCYHUVH1BK78)                                                                                                                                                                                              |
| Citizens Bank           | `CTZIUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/DRMSV1Q0EKMEXLAU1P80)                                                                                                                                                                                              |
| BNY Mellon              | `IRVTUS3NXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/HPFHU0OQ28E4N0NFVK49)                                                                                                                                                                                              |
| Fidelity Investments    | `_FIDELIUSSM` | Internal | [Source](https://www.fidelity.com/psw/WS_PSW_ILI/0%2C%2C%2C00.html) — Fidelity Brokerage Services LLC; SM = Smithfield, RI, matching FINRA and the entity disclosure.                                                                                                |
| Charles Schwab          | `CSCHUS6SXXX` | BIC      | [Source](https://bicswiftcode.com/en/swift/CSCHUS6S/) — Charles Schwab and Co., Inc.; corroborated by https://www.skydo.com/tools/swift-code-finder/charles-schwab-and-co-inc/cschus6sxxx.                                                                           |
| Vanguard                | `VGRDUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493002789CX3L0CJP65) — The Vanguard Group, Inc.                                                                                                                                                                   |
| E*TRADE                 | `DWRIUS3AXXX` | BIC      | [Source](https://www.remitly.com/gb/en/swift-codes/united-states/dwrius3axxx/morgan-stanley-smith-barney-llc) — Morgan Stanley Smith Barney LLC, the entity named by this catalog record; not its correspondent bank.                                                |
| Robinhood               | `_ROBINHUSLM` | Internal | [Source](https://files.brokercheck.finra.org/firm/firm_165998.pdf) — Robinhood Financial, LLC; LM = Lake Mary, FL, not parent-company Menlo Park.                                                                                                                    |
| Interactive Brokers US  | `IBKRUS33XXX` | BIC      | [Source](https://www.interactivebrokers.com/support/faq/content/interactive-brokers-settlement-instructions-common-294200481) — Interactive Brokers LLC; official settlement instructions.                                                                           |
| Merrill Edge            | `MLPFUS31XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/8NAV47T0Y26Q87Y0QP81) — Merrill Lynch, Pierce, Fenner & Smith Incorporated.                                                                                                                                        |
| Morgan Stanley          | `MSAMUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/6N8SC06AK49F0N7KIX52)                                                                                                                                                                                              |
| Webull                  | `_WEBULLUSSP` | Internal | [Source](https://www.webull.com/help/faq/4-Who-We-Are) — Webull Financial LLC; SP = St. Petersburg, FL, per current official headquarters information.                                                                                                               |
| Public.com              | `_PUBLICUSNY` | Internal | [Source](https://files.brokercheck.finra.org/firm/firm_127818.pdf) — Open to the Public Investing, Inc.; NY = New York.                                                                                                                                              |
| J.P. Morgan             | `_JPMORGUSNY` | Internal | [Source](https://www.jpmorgan.com/about-us) — Distinct brand entry; associated Chase BIC already belongs to the JPMorgan Chase catalog entry. NY = New York.                                                                                                         |
| Ally Bank               | `ALLYUS31XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300C04BJ0G297NC13)                                                                                                                                                                                              |
| SoFi Bank               | `SNSOUS52XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/54930054ET8KM4O1D485)                                                                                                                                                                                              |
| Chime                   | `_CHIMEUSSF`  | Internal | [Source](https://investors.chime.com/static-files/3839390c-6ed2-4eab-b27c-7bd415721432) — Chime Financial, Inc.; SF = San Francisco. Partner-bank BICs are not Chime identifiers.                                                                                    |
| Varo Bank               | `_VAROUSDR`   | Internal | [Source](https://api.gleif.org/api/v1/lei-records/984500EFA2E7F0E11219) — Varo Bank, National Association; DR = Draper, UT, not the San Francisco parent-company office.                                                                                             |
| Current                 | `_CURRENUSNY` | Internal | [Source](https://dotcom-stage.current.com/about-us/) — Current, operated by Finco Services, Inc.; NY = New York.                                                                                                                                                     |
| LendingClub Bank        | `_LENDCLUSLH` | Internal | [Source](https://assets.ctfassets.net/orqped9h4wgz/1gw23DgiWxKzrJoisFvI3G/e5d1474d81df685983dc80464dafb3b1/LendingClubFactSheet_April_2026_FINAL.pdf) — Bank entity headquarters: LH = Lehi, UT, not the parent company in San Francisco or Boston branch.           |
| Axos Bank               | `BOFDUS66XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/2549009X2AG1P20YAJ63)                                                                                                                                                                                              |
| Discover Bank           | `_DISCOVUSMC` | Internal | [Source](https://www.sec.gov/Archives/edgar/data/927628/000092762826000152/cof-20260930.htm) — Discover Bank merged into Capital One, N.A. in May 2025. Retain the brand with an internal ID; MC = McLean, VA, the surviving bank headquarters.                      |
| Capital One 360         | `_CAP360USMC` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/207ALC1P1YM0OVDV0K75) — Capital One, N.A. brand; its BIC already belongs to the Capital One entry. MC = McLean.                                                                                                    |
| Marcus by Goldman Sachs | `GSCMUS33XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/KD3XUN7C6T14HNAYLU02) — Goldman Sachs Bank USA, provider of Marcus deposits.                                                                                                                                       |
| PayPal                  | `PPALUS6BXXX` | BIC      | [Source](https://elucidate.co/directory/paypal-inc-ppalus6b)                                                                                                                                                                                                         |
| Google Pay              | `GOOGUS66XXX` | BIC      | [Source](https://www.skydo.com/tools/swift-code-finder/google-llc) — Associated parent Google LLC BIC, not a fabricated Google Payment Corp code. Parent relationship: https://payments.google.com/payments/apis-secure/get_legal_document?ldo=0&ldr=CA&ldt=buyertos |
| Apple Pay               | `APLEUS66XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/HWUPKR0MPOU8FGXBT394) — Apple Inc. BIC, representing the product through its owning entity.                                                                                                                        |

## SG (32)

| Institution                            | Current ID    | Type     | Evidence                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DBS                                    | `DBSSSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/ATUEL7OJR5057F2PV266)                                                                                                                                                                   |
| OCBC                                   | `OCBCSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493007O3QFXCPOGWK22)                                                                                                                                                                   |
| UOB                                    | `UOVBSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/IO66REGK3RCBAMA8HR66)                                                                                                                                                                   |
| Standard Chartered Singapore           | `SCBLSG22XXX` | BIC      | [Source](https://www.abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf) — Standard Chartered Bank (Singapore) Limited; use local entity rather than old branch code.                                   |
| Citibank Singapore                     | `CITISGSLXXX` | BIC      | [Source](https://www.abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf) — Citibank Singapore Limited; use local entity rather than Citibank N.A. branch.                                               |
| HSBC Singapore                         | `HSBCSGS2XXX` | BIC      | [Source](https://www.abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf) — HSBC Bank (Singapore) Limited; use local entity rather than Hongkong and Shanghai Banking Corporation branch.                |
| Maybank Singapore                      | `MBBESGS2XXX` | BIC      | [Source](https://www.abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf) — Maybank Singapore Limited; use local entity rather than Malayan Banking Berhad branch.                                       |
| Bank of China Singapore                | `BKCHSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/54930053HGCFWVHYZX42)                                                                                                                                                                   |
| ANZ Singapore                          | `ANZBSGSXXXX` | BIC      | [Source](https://www.abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf) — Australia & New Zealand Banking Group Ltd; normalized ANZBSGSX.                                                              |
| BNP Paribas Singapore                  | `BNPASGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/R0MUWSFPU8MPRO8K5P83)                                                                                                                                                                   |
| Longbridge Securities                  | `_LONGBRSGSG` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/9845002BD3882E4EF130) — LONG BRIDGE SECURITIES PTE. LTD.; no mainland securities entity established by the old record. Correct catalog region to SG.                                    |
| DBS Vickers                            | `DBSESGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300O3J3YO6S614573)                                                                                                                                                                   |
| OCBC Securities                        | `OCSPSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300ZU1ZJHRIQ9WM35)                                                                                                                                                                   |
| UOB Kay Hian                           | `KHPLSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/213800I6BGT38Q6V2G26)                                                                                                                                                                   |
| Phillip Securities                     | `PHSESGS1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300XGHOLJHVP8DS88)                                                                                                                                                                   |
| FSMOne                                 | `_FSMONESGSG` | Internal | [Source](https://www.ifastcorp.com/ifastcorp/business/regional-offices.tpl?lang=en) — iFAST Financial Pte Ltd; former FSMOne brand, now FSM Global. Retain distinct catalog brand identity.                                               |
| Saxo Markets Singapore                 | `SAXODKKKXXX` | BIC      | [Source](https://www.home.saxo/en-sg) — Verified parent Saxo Bank A/S; https://api.gleif.org/api/v1/lei-records/549300TL5406IC1XKD09. ID country DK intentionally differs from catalog region SG.                                         |
| Tiger Brokers Singapore                | `_TIGERSGSG`  | Internal | [Source](https://api.gleif.org/api/v1/lei-records/5493005NW0TGLG9Z5C22) — Tiger Brokers (Singapore) Pte. Ltd.; Singapore.                                                                                                                 |
| Moomoo Singapore                       | `_MOOMOOSGSG` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/984500FCDD8ED5AAD167) — Moomoo Financial Singapore Pte. Ltd.; Singapore.                                                                                                                |
| Interactive Brokers Singapore          | `IBKRSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493005PDCY2CE5VCF84)                                                                                                                                                                   |
| CGS International Securities Singapore | `GKGTSGS1XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/213800SKEP4JH8FNEL05)                                                                                                                                                                   |
| FSM Global                             | `_IFASTSGSG`  | Internal | [Source](https://fsm.global/sg/support/faq/category/32801) — iFAST Financial Pte Ltd; Singapore.                                                                                                                                          |
| GXS Bank                               | `GXSPSGSGXXX` | BIC      | [Source](https://abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf)                                                                                                                                    |
| Trust Bank                             | `TRBUSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493003N52BWAHUJ4G33)                                                                                                                                                                   |
| MariBank                               | `SSPISGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/549300VT9YUPDGZ3Y654)                                                                                                                                                                   |
| ANEXT Bank                             | `ANTPSGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/5493003E32FDOOJPT835)                                                                                                                                                                   |
| Wise Singapore                         | `TRWISGSGXXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/213800U4GNTXRFYZKG18)                                                                                                                                                                   |
| Revolut Singapore                      | `REVOSGS2XXX` | BIC      | [Source](https://www.manuport-logistics.com/api/file/f/240783/x/6d9f5c3fea/mpl-sg_change-of-new-bank-account-july-2025.pdf)                                                                                                               |
| YouTrip                                | `_YOUTECSGSG` | Internal | [Source](https://api.gleif.org/api/v1/lei-records/9845005B39FC81F47378) — You Technologies Group (Singapore) Pte. Ltd.; Singapore.                                                                                                        |
| Chocolate Finance                      | `_CHOCFISGSG` | Internal | [Source](https://www.chocolatefinance.com/faqs) — Chocfin Pte Ltd; Singapore.                                                                                                                                                             |
| Singlife Account                       | `_SINGLISGSG` | Internal | [Source](https://singlife.com/content/dam/public/sg/documents/make-a-claim/life-and-health-savings-and-investments-retirement/personal-claims/personal-accident-claim/PhysicianStatementforPA-Form.pdf) — Singapore Life Ltd.; Singapore. |
| Aspire Business Account                | `APPTSGS2XXX` | BIC      | [Source](https://api.gleif.org/api/v1/lei-records/98450004D80A5SCDEC79) — Aspire FT Pte. Ltd.; not its receiving-bank correspondent.                                                                                                      |

## GB (1)

| Institution | Current ID    | Type | Evidence                                                                |
| ----------- | ------------- | ---- | ----------------------------------------------------------------------- |
| Wise        | `TRWIGB2BXXX` | BIC  | [Source](https://api.gleif.org/api/v1/lei-records/213800U4GNTXRFYZKG18) |

## ID changes in this pass

| Region | Institution                     | Previous ID     | Current ID    |
| ------ | ------------------------------- | --------------- | ------------- |
| CN     | Shenwan Hongyuan Securities     | `SWHYSECCN001`  | `SWHYCNSHXXX` |
| CN     | Longbridge Securities           | `LONGBRIDGECN1` | `_LONGBRSGSG` |
| CN     | aiBank                          | `AIBANKCN0001`  | `CIKCCNB1XXX` |
| CN     | Baixin Bank                     | `BAIXINBANKC1`  | `_BAIXINCNBJ` |
| CN     | NewUp Bank                      | `NEWUPBANKCN1`  | `_XWBANKCNCD` |
| CN     | Suning Bank                     | `SUNINGBANKC1`  | `_SUNINGCNNJ` |
| CN     | Yillion Bank                    | `YILIONBANKCN`  | `_YILLIOCNCC` |
| HK     | HSBC Broking                    | `HSBCHKBROKR1`  | `HCBSHKHHXXX` |
| HK     | Tiger Brokers Hong Kong         | `TIGRSECHK001`  | `_TIGERHKHK`  |
| HK     | Longbridge Securities Hong Kong | `LONGBRIDGEHK1` | `_LONGBRHKHK` |
| HK     | uSMART                          | `USMARTHK001`   | `_USMARTHKHK` |
| HK     | Webull Securities               | `WEBULLHK001`   | `_WEBULLHKHK` |
| HK     | PAO Bank                        | `PAOBANKHK001`  | `PONCHKHHXXX` |
| HK     | Ping An OneConnect Bank         | `ONECONNECTHK1` | `_PINGANHKHK` |
| HK     | Fubon Virtual Bank              | `FUBONVBANKHK`  | `IBALHKHHXXX` |
| US     | Fidelity Investments            | `FIDELITYUS01`  | `_FIDELIUSSM` |
| US     | Charles Schwab                  | `SCHWABUS001`   | `CSCHUS6SXXX` |
| US     | Vanguard                        | `VANGUARDUS1`   | `VGRDUS33XXX` |
| US     | E*TRADE                         | `ETRADEUS001`   | `DWRIUS3AXXX` |
| US     | Robinhood                       | `ROBINHOODUS1`  | `_ROBINHUSLM` |
| US     | Interactive Brokers US          | `IBKRUS00001`   | `IBKRUS33XXX` |
| US     | Merrill Edge                    | `MERRILLEDGE1`  | `MLPFUS31XXX` |
| US     | Webull                          | `WEBULLUS0001`  | `_WEBULLUSSP` |
| US     | Public.com                      | `PUBLICUS0001`  | `_PUBLICUSNY` |
| US     | J.P. Morgan                     | `JPMOUSUS000`   | `_JPMORGUSNY` |
| US     | Chime                           | `CHIMEBANKUS1`  | `_CHIMEUSSF`  |
| US     | Varo Bank                       | `VAROBANKUS01`  | `_VAROUSDR`   |
| US     | Current                         | `CURRENTUS001`  | `_CURRENUSNY` |
| US     | LendingClub Bank                | `LCBANKUS0001`  | `_LENDCLUSLH` |
| US     | Discover Bank                   | `DISCOVERUS01`  | `_DISCOVUSMC` |
| US     | Capital One 360                 | `CAPONE360US1`  | `_CAP360USMC` |
| US     | Marcus by Goldman Sachs         | `MARCUSUS0001`  | `GSCMUS33XXX` |
| SG     | Standard Chartered Singapore    | `SCBLSGSGXXX`   | `SCBLSG22XXX` |
| SG     | Citibank Singapore              | `CITISGSGXXX`   | `CITISGSLXXX` |
| SG     | HSBC Singapore                  | `HSBCSGSGXXX`   | `HSBCSGS2XXX` |
| SG     | Maybank Singapore               | `MBBESGSGXXX`   | `MBBESGS2XXX` |
| SG     | ANZ Singapore                   | `ANZBSGSGXXX`   | `ANZBSGSXXXX` |
| SG     | FSMOne                          | `FSMONESG0001`  | `_FSMONESGSG` |
| SG     | FSM Global                      | `FSMGLBSG001`   | `_IFASTSGSG`  |
| SG     | Saxo Markets Singapore          | `SAXOSG000001`  | `SAXODKKKXXX` |
| SG     | Tiger Brokers Singapore         | `TIGERSG00001`  | `_TIGERSGSG`  |
| SG     | Moomoo Singapore                | `MOOMOOSG0001`  | `_MOOMOOSGSG` |
| SG     | YouTrip                         | `YOUTRIPSG001`  | `_YOUTECSGSG` |
| SG     | Chocolate Finance               | `CHOCFINSG001`  | `_CHOCFISGSG` |
| SG     | Singlife Account                | `SINGLIFESG01`  | `_SINGLISGSG` |
| SG     | Aspire Business Account         | `ASPIRESG0001`  | `APPTSGS2XXX` |
