# Institution BIC corrections

<!-- cspell:disable -->

First batch; superseded for current catalog status by the [complete audit](institution-id-audit.md).

Checked on 2026-12-17 against the [ID policy](institution-ids.md). Updated 42 catalog IDs using matched legal entities. GLEIF links below are live BIC-to-LEI records; other rows link to clearing-house, bank, government, BIC directories, or published account instructions. Eight-character codes are normalized with `XXX`. This is an entity-identity audit, not verification of transfer routing or Swift connectivity.

## CN (12)

| Institution                | Previous ID    | Verified BIC  | Registered entity and source                                                                                                                                                      |
| -------------------------- | -------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CITIC Securities           | `CITICSECCN01` | `CSCLCNBJXXX` | [中信证券股份有限公司](https://api.gleif.org/api/v1/lei-records/300300E1006744000068)                                                                                             |
| Huatai Securities          | `HUATAISECCN1` | `HUSECNBNXXX` | [华泰证券股份有限公司](https://api.gleif.org/api/v1/lei-records/3003009ABT0UCWO79Q77)                                                                                             |
| Guotai Junan Securities    | `GTJASECCN001` | `GTJACNSHXXX` | [国泰海通证券股份有限公司](https://api.gleif.org/api/v1/lei-records/300300E1005431000017) — Previous legal name; now Guotai Haitong Securities.                                   |
| CICC                       | `CICCSECCN001` | `CICPCNBBXXX` | [中国国际金融股份有限公司](https://api.gleif.org/api/v1/lei-records/529900OS3SVVTT56QN67)                                                                                         |
| Haitong Securities         | `HAITONGSECCN` | `HSEUCNS1XXX` | [海通证券股份有限公司](https://api.gleif.org/api/v1/lei-records/300300E1003931000068)                                                                                             |
| GF Securities              | `GFSECCN00001` | `SEOOCN21XXX` | [广发证券股份有限公司](https://api.gleif.org/api/v1/lei-records/3003007E0Y3ZJ5HNA936)                                                                                             |
| CSC Financial              | `CSCFSECCN001` | `CHSPCNS1XXX` | [中信建投证券股份有限公司](https://api.gleif.org/api/v1/lei-records/3003006CDEBNKXHOI130)                                                                                         |
| China Merchants Securities | `CMBSSECCN001` | `CHMCCNBSXXX` | [招商证券股份有限公司](https://api.gleif.org/api/v1/lei-records/30030060IEIMX476KH87)                                                                                             |
| MYbank                     | `MYBANKCN0001` | `ZHECCNBBXXX` | [浙江网商银行股份有限公司](https://api.gleif.org/api/v1/lei-records/300300C1302533000096)                                                                                         |
| ZGC Bank                   | `ZGCBANKCN001` | `BEZHCNB1XXX` | [北京中关村银行股份有限公司](https://api.gleif.org/api/v1/lei-records/300300C1380411000059)                                                                                       |
| Kincheng Bank              | `KINCHENGBKCN` | `KCBCCNBTXXX` | [Kincheng Bank of Tianjin Co., Ltd.](https://ksbc.kg/correspondents/)                                                                                                             |
| China Galaxy Securities    | `GALAXYSECCN1` | `CGSCCNB1XXX` | [China Galaxy Securities Company Limited](https://wise.com/us/swift-codes/CGSCCNB1XXX); corroborated by [head-office directory](https://www.skydo.com/swift-code-finder/cn/cgsc). |

## HK (15)

| Institution                      | Previous ID     | Verified BIC  | Registered entity and source                                                                                                                                                                   |
| -------------------------------- | --------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BOCI Securities                  | `BOCISECHK001`  | `BOCIHKHHXXX` | [BOCI SECURITIES LIMITED](https://api.gleif.org/api/v1/lei-records/549300VO4FJKJIJG2H24)                                                                                                       |
| CCB International Securities     | `CCBISECHK001`  | `CCNSHKHHXXX` | [建銀國際證券有限公司](https://api.gleif.org/api/v1/lei-records/254900A39DC9VARHLI74)                                                                                                          |
| CMB International                | `CMBISECHK001`  | `CMBIHKH1XXX` | [招銀國際證券有限公司](https://api.gleif.org/api/v1/lei-records/254900LN0XRWKIE1KU86)                                                                                                          |
| Haitong International            | `HTISSECHK001`  | `HISMHKH1XXX` | [海通國際證券有限公司](https://api.gleif.org/api/v1/lei-records/549300NE01PCWMXUF415)                                                                                                          |
| Guotai Junan International       | `GTJASECHK001`  | `GJIHHKH1XXX` | [國泰君安國際控股有限公司](https://api.gleif.org/api/v1/lei-records/2138006FECWIZUO67V37)                                                                                                      |
| Futu Securities                  | `FUTUSECHK001`  | `FUTUHKH2XXX` | [富途證券國際(香港)有限公司](https://api.gleif.org/api/v1/lei-records/213800VQ96GU9PLDDE48)                                                                                                    |
| Interactive Brokers Hong Kong    | `IBKRSECHK001`  | `IBKRHKHHXXX` | [盈透證券香港有限公司](https://api.gleif.org/api/v1/lei-records/5493006E0OXBY133DB14)                                                                                                          |
| Soochow Securities International | `SOOCSECHK001`  | `CIEAHKH1XXX` | [東吳證券國際經紀有限公司](https://api.gleif.org/api/v1/lei-records/254900PBVAJCRTMHCB61)                                                                                                      |
| ZA Bank                          | `ZABANKHK0001`  | `AABLHKHHXXX` | [眾安銀行有限公司](https://api.gleif.org/api/v1/lei-records/2549006ZQ1MUJIL0VD24)                                                                                                              |
| Mox Bank                         | `MOXBANKHK001`  | `MOXBHKHKXXX` | [MOX BANK LIMITED](https://api.gleif.org/api/v1/lei-records/549300RIJI1OTIGU0H19)                                                                                                              |
| WeLab Bank                       | `WELABBANKHK1`  | `WEDIHKHHXXX` | [匯立銀行有限公司](https://api.gleif.org/api/v1/lei-records/254900G8TFWE2UURDM43)                                                                                                              |
| livi Bank                        | `LIVIBANKHK01`  | `LIVIHKHHXXX` | [理慧銀行有限公司](https://api.gleif.org/api/v1/lei-records/254900EYI9IWKLR0UI93)                                                                                                              |
| Fusion Bank                      | `FUSIONBANKHK1` | `IFFUHKHHXXX` | [富融銀行有限公司](https://api.gleif.org/api/v1/lei-records/213800HZ9JK1SGIMJ396)                                                                                                              |
| Ant Bank (Hong Kong)             | `ANTBANKHK001`  | `ASEHHKHHXXX` | [螞蟻銀行（香港）有限公司](https://api.gleif.org/api/v1/lei-records/254900PQ3EOCC8B95F23)                                                                                                      |
| Airstar Bank                     | `AIRSTARBANKHK` | `AIRRHKHHXXX` | [Ele Bank Limited](https://www.hkicl.com.hk/files/page_file/173/12648/List%20of%20BICs%20of%20Members%20%28as%20of%2010%20Jul%202026%29.xlsx) — Airstar is the former name; clearing code 395. |

## US (3)

| Institution | Previous ID    | Verified BIC  | Registered entity and source                                                                     |
| ----------- | -------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| Ally Bank   | `ALLYBANKUS01` | `ALLYUS31XXX` | [Ally Bank](https://api.gleif.org/api/v1/lei-records/549300C04BJ0G297NC13)                       |
| SoFi Bank   | `SOFIBANKUS01` | `SNSOUS52XXX` | [SOFI BANK, NATIONAL ASSOCIATION](https://api.gleif.org/api/v1/lei-records/54930054ET8KM4O1D485) |
| Axos Bank   | `AXOSBANKUS01` | `BOFDUS66XXX` | [Axos Bank](https://api.gleif.org/api/v1/lei-records/2549009X2AG1P20YAJ63)                       |

## SG (12)

| Institution                            | Previous ID    | Verified BIC  | Registered entity and source                                                                                                                                                                                                                                                                    |
| -------------------------------------- | -------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DBS Vickers                            | `DBSVICKERS01` | `DBSESGSGXXX` | [DBS VICKERS SECURITIES (SINGAPORE) PTE LTD](https://api.gleif.org/api/v1/lei-records/549300O3J3YO6S614573)                                                                                                                                                                                     |
| OCBC Securities                        | `OCBCSECURSG1` | `OCSPSGSGXXX` | [OCBC SECURITIES PRIVATE LIMITED](https://api.gleif.org/api/v1/lei-records/549300ZU1ZJHRIQ9WM35)                                                                                                                                                                                                |
| UOB Kay Hian                           | `UOBKHSG0001`  | `KHPLSGSGXXX` | [UOB KAY HIAN PRIVATE LIMITED](https://api.gleif.org/api/v1/lei-records/213800I6BGT38Q6V2G26)                                                                                                                                                                                                   |
| Phillip Securities                     | `PHILLIPSG001` | `PHSESGS1XXX` | [PHILLIP SECURITIES PTE LTD](https://api.gleif.org/api/v1/lei-records/549300XGHOLJHVP8DS88)                                                                                                                                                                                                     |
| Interactive Brokers Singapore          | `IBKRSG000001` | `IBKRSGSGXXX` | [INTERACTIVE BROKERS SINGAPORE PTE. LTD.](https://api.gleif.org/api/v1/lei-records/5493005PDCY2CE5VCF84)                                                                                                                                                                                        |
| CGS International Securities Singapore | `CGSISG000001` | `GKGTSGS1XXX` | [CGS INTERNATIONAL SECURITIES SINGAPORE PTE. LTD.](https://api.gleif.org/api/v1/lei-records/213800SKEP4JH8FNEL05)                                                                                                                                                                               |
| MariBank                               | `MARIBANKSG01` | `SSPISGSGXXX` | [MARIBANK SINGAPORE PRIVATE LIMITED](https://api.gleif.org/api/v1/lei-records/549300VT9YUPDGZ3Y654)                                                                                                                                                                                             |
| ANEXT Bank                             | `ANEXTBANKSG1` | `ANTPSGSGXXX` | [ANEXT BANK PTE. LTD.](https://api.gleif.org/api/v1/lei-records/5493003E32FDOOJPT835)                                                                                                                                                                                                           |
| Trust Bank                             | `TRUSTBANKSG1` | `TRBUSGSGXXX` | [TRUST BANK SINGAPORE LIMITED](https://api.gleif.org/api/v1/lei-records/5493003N52BWAHUJ4G33)                                                                                                                                                                                                   |
| GXS Bank                               | `GXSBANKSG001` | `GXSPSGSGXXX` | [GXS Bank Pte. Ltd.](https://abs.org.sg/docs/library/swift-bic-code-v2-0---updated-8-jul-2024-%28published%29.pdf)                                                                                                                                                                              |
| Wise Singapore                         | `WISEACCTSG01` | `TRWISGSGXXX` | [Wise Asia-Pacific Pte Ltd](https://www.tafis.gov.bn/asset/document/BK/BANK%20KEYS%20LIST_v1.0_20241212.pdf)                                                                                                                                                                                    |
| Revolut Singapore                      | `REVOLUTSG001` | `REVOSGS2XXX` | [Revolut Technologies Singapore Pte. Ltd.](https://www.manuport-logistics.com/api/file/f/240783/x/6d9f5c3fea/mpl-sg_change-of-new-bank-account-july-2025.pdf) — Corroborated by Remitly: https://www.remitly.com/us/en/swift-codes/singapore/revosgs2xxx/revolut-technologies-singapore-pte-ltd |

## Follow-up

See the [complete catalog audit](institution-id-audit.md) for the subsequent prefix corrections, entity aliases, and current IDs. The tables above preserve the first batch of 42 BIC replacements.
