/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/theforce.json`.
 */
export type Theforce = {
  "address": "FoRCewzQQQDAAd2pN1XGBF36GQXpsMjXeNZF3YeAdvUL",
  "metadata": {
    "name": "theforce",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "adminExtendPoolLookup",
      "docs": [
        "Platform administrator only: appends addresses to a project's lookup table."
      ],
      "discriminator": [
        237,
        46,
        121,
        192,
        251,
        207,
        195,
        180
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "poolLookup",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112
                ]
              },
              {
                "kind": "account",
                "path": "pool_lookup.mint",
                "account": "poolLookup"
              }
            ]
          }
        },
        {
          "name": "lookupAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "pool_lookup.mint",
                "account": "poolLookup"
              }
            ]
          }
        },
        {
          "name": "lookupTable",
          "writable": true
        },
        {
          "name": "addressLookupTableProgram",
          "address": "AddressLookupTab1e1111111111111111111111111"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "addresses",
          "type": {
            "vec": "pubkey"
          }
        }
      ]
    },
    {
      "name": "airdropSnapshotQuota",
      "discriminator": [
        40,
        118,
        2,
        22,
        222,
        135,
        47,
        49
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true,
          "relations": [
            "pool"
          ]
        },
        {
          "name": "pool",
          "docs": [
            "`mut` is load-bearing: the airdrop counter is what caps the total and sizes the launch reserve."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "to"
        },
        {
          "name": "toReferral",
          "docs": [
            "Same rule as a transfer: an address with no checksum must already be a known user."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "toQuota",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "toLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "burnUnclaimedSnapshotPool",
      "docs": [
        "Platform administrator or LP authority, 30 days after launch: burns every token still in the",
        "vault and marks the pool burned; claiming fails afterwards. Once per pool."
      ],
      "discriminator": [
        36,
        230,
        138,
        173,
        203,
        47,
        137,
        202
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "poolState",
          "docs": [
            "Holds the launch time."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.mint",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "mint",
          "writable": true
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        }
      ],
      "args": []
    },
    {
      "name": "buyPresale",
      "discriminator": [
        113,
        18,
        193,
        68,
        35,
        36,
        215,
        8
      ],
      "accounts": [
        {
          "name": "buyer",
          "writable": true,
          "signer": true
        },
        {
          "name": "sale",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "sale.mint",
                "account": "presale"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              },
              {
                "kind": "account",
                "path": "buyer"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "lots",
          "type": "u64"
        }
      ]
    },
    {
      "name": "claimAchievement",
      "docs": [
        "The wallet mints its NFT for an achievement whose rule it meets now; the accounts the rule",
        "reads follow as remaining accounts (see `honor::achievement`)."
      ],
      "discriminator": [
        107,
        181,
        102,
        247,
        207,
        212,
        251,
        24
      ],
      "accounts": [
        {
          "name": "wallet",
          "writable": true,
          "signer": true
        },
        {
          "name": "achievement",
          "writable": true
        },
        {
          "name": "collection",
          "writable": true
        },
        {
          "name": "asset",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  99,
                  104,
                  105,
                  101,
                  118,
                  101,
                  109,
                  101,
                  110,
                  116,
                  95,
                  97,
                  115,
                  115,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "achievement"
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "honorAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "coreProgram",
          "address": "CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "evidence",
          "type": {
            "defined": {
              "name": "achievementEvidence"
            }
          }
        }
      ]
    },
    {
      "name": "claimPresaleLpFees",
      "discriminator": [
        186,
        135,
        50,
        61,
        30,
        115,
        118,
        53
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority; checked in the handler."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "sale",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "sale.mint",
                "account": "presale"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              }
            ]
          }
        },
        {
          "name": "pool",
          "writable": true
        },
        {
          "name": "position",
          "writable": true
        },
        {
          "name": "positionNftAccount"
        },
        {
          "name": "mint"
        },
        {
          "name": "wsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "dammVaultA",
          "writable": true
        },
        {
          "name": "dammVaultB",
          "writable": true
        },
        {
          "name": "adminToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "admin"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "adminWsol",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "admin"
              },
              {
                "kind": "account",
                "path": "wsolProgram"
              },
              {
                "kind": "account",
                "path": "wsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "poolAuthority"
        },
        {
          "name": "eventAuthority"
        },
        {
          "name": "dammProgram",
          "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "wsolProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "claimPresaleTokens",
      "discriminator": [
        124,
        128,
        138,
        10,
        164,
        71,
        115,
        222
      ],
      "accounts": [
        {
          "name": "buyer",
          "writable": true,
          "signer": true
        },
        {
          "name": "sale",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "sale.mint",
                "account": "presale"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              },
              {
                "kind": "account",
                "path": "buyer"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "buyerToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "buyer"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "claimReferralFee",
      "docs": [
        "Administrator or LP authority: moves WSOL from the fee vault to the signer's WSOL account."
      ],
      "discriminator": [
        152,
        108,
        147,
        123,
        190,
        36,
        134,
        62
      ],
      "accounts": [
        {
          "name": "payer",
          "docs": [
            "The platform administrator or the configured LP authority, checked in the handler."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "platformReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "platformFeeVault",
          "writable": true
        },
        {
          "name": "payerWsolAta",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "payer"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "tokenWsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenWsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "lamports",
          "type": "u64"
        }
      ]
    },
    {
      "name": "claimReferralFeeReceivers",
      "docs": [
        "Administrator or LP authority: sweeps the listed fee receivers (remaining accounts, 1..=100) to the signer."
      ],
      "discriminator": [
        108,
        93,
        88,
        219,
        217,
        51,
        43,
        226
      ],
      "accounts": [
        {
          "name": "payer",
          "docs": [
            "The platform administrator or the configured LP authority, checked in the handler."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "indices",
          "type": "bytes"
        }
      ]
    },
    {
      "name": "claimSnapshotLpFees",
      "discriminator": [
        86,
        87,
        209,
        192,
        74,
        19,
        178,
        136
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority; checked in the handler."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "dammPool",
          "writable": true
        },
        {
          "name": "position",
          "writable": true
        },
        {
          "name": "positionNftAccount"
        },
        {
          "name": "mint"
        },
        {
          "name": "wsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "dammVaultA",
          "writable": true
        },
        {
          "name": "dammVaultB",
          "writable": true
        },
        {
          "name": "adminToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "admin"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "adminWsol",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "admin"
              },
              {
                "kind": "account",
                "path": "wsolProgram"
              },
              {
                "kind": "account",
                "path": "wsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "poolAuthority"
        },
        {
          "name": "eventAuthority"
        },
        {
          "name": "dammProgram",
          "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "wsolProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "claimSnapshotTokens",
      "discriminator": [
        109,
        155,
        146,
        7,
        145,
        159,
        15,
        241
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "pool",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "quota",
          "docs": [
            "`mut` is load-bearing: without it Anchor generates no write-back and the redeemed latch",
            "below would silently never persist, letting the same wallet drain the vault."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "userToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "user"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "transferLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "closeUnclaimedSnapshotAccounts",
      "docs": [
        "Platform administrator or LP authority, 30 days after launch: closes one wallet's quota,",
        "receipt and transfer log whatever they still hold, returning the rent to the signer."
      ],
      "discriminator": [
        138,
        25,
        11,
        255,
        124,
        64,
        82,
        156
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority; receives the rent."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "docs": [
            "After launch nothing can create or credit a quota again, so a closed account stays gone."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "poolState",
          "docs": [
            "Holds the launch time."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.mint",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "owner"
        },
        {
          "name": "quota",
          "docs": [
            "Closed whatever is left in it, locked or not: the claim period is over."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "transferLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "createAchievement",
      "docs": [
        "Platform administrator only: a new achievement (next id) and its frozen Core collection."
      ],
      "discriminator": [
        41,
        79,
        246,
        230,
        218,
        83,
        35,
        240
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "settings",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  115,
                  101,
                  116,
                  116,
                  105,
                  110,
                  103,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "achievement",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  99,
                  104,
                  105,
                  101,
                  118,
                  101,
                  109,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "settings.achievement_count",
                "account": "honorSettings"
              }
            ]
          }
        },
        {
          "name": "collection",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  99,
                  104,
                  105,
                  101,
                  118,
                  101,
                  109,
                  101,
                  110,
                  116,
                  95,
                  99,
                  111,
                  108,
                  108,
                  101,
                  99,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "achievement"
              }
            ]
          }
        },
        {
          "name": "honorAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "coreProgram",
          "address": "CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "achievementParams"
            }
          }
        }
      ]
    },
    {
      "name": "createPoolLookup",
      "docs": [
        "Permissionless, once per mint: the project's lookup table, required by every launch."
      ],
      "discriminator": [
        188,
        231,
        67,
        158,
        29,
        141,
        88,
        237
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "mint"
        },
        {
          "name": "poolLookup",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "lookupAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "lookupTable",
          "writable": true
        },
        {
          "name": "addressLookupTableProgram",
          "address": "AddressLookupTab1e1111111111111111111111111"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "recentSlot",
          "type": "u64"
        }
      ]
    },
    {
      "name": "createPresale",
      "discriminator": [
        176,
        144,
        197,
        158,
        61,
        119,
        75,
        135
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "sale",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              }
            ]
          }
        },
        {
          "name": "mint",
          "writable": true,
          "signer": true
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "registry",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  95,
                  114,
                  101,
                  103,
                  105,
                  115,
                  116,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "creator"
              }
            ]
          }
        },
        {
          "name": "entry",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  95,
                  101,
                  110,
                  116,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "creator"
              },
              {
                "kind": "account",
                "path": "registry.count",
                "account": "launchRegistry"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "presaleParams"
            }
          }
        }
      ]
    },
    {
      "name": "createRole",
      "docs": [
        "Platform administrator only: a new role (next id) and its frozen Core collection."
      ],
      "discriminator": [
        170,
        147,
        127,
        223,
        222,
        112,
        205,
        163
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "settings",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  115,
                  101,
                  116,
                  116,
                  105,
                  110,
                  103,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "role",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  111,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "settings.role_count",
                "account": "honorSettings"
              }
            ]
          }
        },
        {
          "name": "collection",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  111,
                  108,
                  101,
                  95,
                  99,
                  111,
                  108,
                  108,
                  101,
                  99,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "role"
              }
            ]
          }
        },
        {
          "name": "honorAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "coreProgram",
          "address": "CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "name",
          "type": "string"
        },
        {
          "name": "uri",
          "type": "string"
        }
      ]
    },
    {
      "name": "createSnapshotPool",
      "discriminator": [
        39,
        160,
        42,
        189,
        93,
        211,
        97,
        163
      ],
      "accounts": [
        {
          "name": "creator",
          "docs": [
            "Anyone may create a pool; the creator then runs it."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "arg",
                "path": "params.id"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "treasury",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  101,
                  97,
                  115,
                  117,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "registry",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  95,
                  114,
                  101,
                  103,
                  105,
                  115,
                  116,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "creator"
              }
            ]
          }
        },
        {
          "name": "entry",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  95,
                  101,
                  110,
                  116,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "creator"
              },
              {
                "kind": "account",
                "path": "registry.count",
                "account": "launchRegistry"
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "params",
          "type": {
            "defined": {
              "name": "snapshotPoolParams"
            }
          }
        }
      ]
    },
    {
      "name": "defiAddLp",
      "discriminator": [
        62,
        7,
        136,
        229,
        138,
        34,
        158,
        255
      ],
      "accounts": [
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "lp",
          "accounts": [
            {
              "name": "payer",
              "writable": true,
              "signer": true
            },
            {
              "name": "custody",
              "accounts": [
                {
                  "name": "custodyMarket"
                },
                {
                  "name": "custodyAsset",
                  "writable": true
                },
                {
                  "name": "lpPosition",
                  "writable": true
                }
              ]
            },
            {
              "name": "dammPool",
              "writable": true
            },
            {
              "name": "positionNftAccount"
            },
            {
              "name": "mintA"
            },
            {
              "name": "mintB"
            },
            {
              "name": "vaultA",
              "writable": true
            },
            {
              "name": "vaultB",
              "writable": true
            },
            {
              "name": "userA",
              "writable": true
            },
            {
              "name": "userB",
              "writable": true
            },
            {
              "name": "poolAuthority"
            },
            {
              "name": "tokenAProgram"
            },
            {
              "name": "tokenBProgram"
            },
            {
              "name": "eventAuthority"
            },
            {
              "name": "dammProgram",
              "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
            }
          ]
        },
        {
          "name": "bufferA",
          "writable": true
        },
        {
          "name": "bufferB",
          "writable": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "liquidity",
          "type": "u128"
        },
        {
          "name": "maxA",
          "type": "u64"
        },
        {
          "name": "maxB",
          "type": "u64"
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiClaimLpFees",
      "discriminator": [
        187,
        53,
        72,
        224,
        170,
        196,
        98,
        248
      ],
      "accounts": [
        {
          "name": "poolState"
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "lp",
          "accounts": [
            {
              "name": "payer",
              "writable": true,
              "signer": true
            },
            {
              "name": "custody",
              "accounts": [
                {
                  "name": "custodyMarket"
                },
                {
                  "name": "custodyAsset",
                  "writable": true
                },
                {
                  "name": "lpPosition",
                  "writable": true
                }
              ]
            },
            {
              "name": "dammPool",
              "writable": true
            },
            {
              "name": "positionNftAccount"
            },
            {
              "name": "mintA"
            },
            {
              "name": "mintB"
            },
            {
              "name": "vaultA",
              "writable": true
            },
            {
              "name": "vaultB",
              "writable": true
            },
            {
              "name": "userA",
              "writable": true
            },
            {
              "name": "userB",
              "writable": true
            },
            {
              "name": "poolAuthority"
            },
            {
              "name": "tokenAProgram"
            },
            {
              "name": "tokenBProgram"
            },
            {
              "name": "eventAuthority"
            },
            {
              "name": "dammProgram",
              "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
            }
          ]
        },
        {
          "name": "burnMint",
          "writable": true
        },
        {
          "name": "userReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "lp.payer",
                "account": "defiLpAccounts"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "defiClaimReward",
      "discriminator": [
        179,
        7,
        255,
        211,
        127,
        87,
        244,
        170
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "custody",
          "accounts": [
            {
              "name": "custodyMarket"
            },
            {
              "name": "custodyAsset"
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "payerTokenAta",
          "writable": true
        },
        {
          "name": "tokenProgram"
        }
      ],
      "args": [
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiCompound",
      "discriminator": [
        26,
        140,
        49,
        198,
        6,
        71,
        108,
        175
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "custodyMarket"
        },
        {
          "name": "custodyAsset",
          "docs": [
            "existing data is bound to this user and market before accounting and re-read after the CPI."
          ],
          "writable": true
        },
        {
          "name": "principalVault",
          "writable": true
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "payerTokenAta",
          "writable": true
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "poolUsers",
          "writable": true
        },
        {
          "name": "platformReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "userReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiCrankPool",
      "discriminator": [
        61,
        55,
        130,
        153,
        3,
        165,
        51,
        223
      ],
      "accounts": [
        {
          "name": "poolState",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "defiCreateLp",
      "discriminator": [
        120,
        83,
        240,
        185,
        171,
        4,
        120,
        167
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "poolState"
        },
        {
          "name": "userStakeState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  115,
                  116,
                  97,
                  107,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "custodyMarket"
        },
        {
          "name": "custodyAsset",
          "writable": true
        },
        {
          "name": "dammPool",
          "writable": true
        },
        {
          "name": "lpPosition",
          "writable": true
        },
        {
          "name": "positionNftMint",
          "writable": true,
          "signer": true
        },
        {
          "name": "positionNftAccount",
          "writable": true
        },
        {
          "name": "poolAuthority"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "eventAuthority"
        },
        {
          "name": "dammProgram",
          "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
        }
      ],
      "args": []
    },
    {
      "name": "defiCreateUser",
      "discriminator": [
        85,
        155,
        235,
        26,
        35,
        42,
        24,
        146
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "poolState"
        },
        {
          "name": "userStakeState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  115,
                  116,
                  97,
                  107,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "defiLaunch",
      "discriminator": [
        31,
        15,
        24,
        64,
        61,
        231,
        122,
        141
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "tokenSourceAuthority",
          "signer": true
        },
        {
          "name": "tokenSourceVault",
          "writable": true
        },
        {
          "name": "poolState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "custodyConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "custodyAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  115,
                  115,
                  101,
                  116,
                  95,
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "custodyMarket",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "dammPool"
        },
        {
          "name": "custodyProgram",
          "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "poolRecords",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolNodes",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  1,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsMeta",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  2,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsReward",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  3,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolTreeIndex",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  4,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolLookup",
          "docs": [
            "The project's lookup table must exist before launch; its address is stored in `pool_state`."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112
                ]
              },
              {
                "kind": "account",
                "path": "tokenMint"
              }
            ]
          }
        },
        {
          "name": "lookupTable"
        }
      ],
      "args": [
        {
          "name": "tokenSupply",
          "type": "u64"
        }
      ]
    },
    {
      "name": "defiPreparePoolCapacity",
      "discriminator": [
        127,
        36,
        59,
        5,
        115,
        168,
        29,
        166
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "poolState"
        },
        {
          "name": "poolUsers",
          "writable": true
        },
        {
          "name": "poolNodes",
          "writable": true
        },
        {
          "name": "poolTreeIndex",
          "writable": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "targetNodeCapacity",
          "type": "u32"
        },
        {
          "name": "pageIndex",
          "type": "u32"
        }
      ]
    },
    {
      "name": "defiRefreshBoost",
      "docs": [
        "Platform administrator only: re-rates a holder's LP boost at the threshold in effect now. Holders are",
        "otherwise re-rated only by their own operations."
      ],
      "discriminator": [
        31,
        182,
        104,
        43,
        209,
        37,
        42,
        111
      ],
      "accounts": [
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "admin",
          "docs": [
            "Only the platform administrator may re-rate someone else's boost: a holder's boost otherwise stays as",
            "rated at their own last operation."
          ],
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiRemoveLp",
      "discriminator": [
        42,
        135,
        48,
        3,
        223,
        203,
        32,
        70
      ],
      "accounts": [
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "lp",
          "accounts": [
            {
              "name": "payer",
              "writable": true,
              "signer": true
            },
            {
              "name": "custody",
              "accounts": [
                {
                  "name": "custodyMarket"
                },
                {
                  "name": "custodyAsset",
                  "writable": true
                },
                {
                  "name": "lpPosition",
                  "writable": true
                }
              ]
            },
            {
              "name": "dammPool",
              "writable": true
            },
            {
              "name": "positionNftAccount"
            },
            {
              "name": "mintA"
            },
            {
              "name": "mintB"
            },
            {
              "name": "vaultA",
              "writable": true
            },
            {
              "name": "vaultB",
              "writable": true
            },
            {
              "name": "userA",
              "writable": true
            },
            {
              "name": "userB",
              "writable": true
            },
            {
              "name": "poolAuthority"
            },
            {
              "name": "tokenAProgram"
            },
            {
              "name": "tokenBProgram"
            },
            {
              "name": "eventAuthority"
            },
            {
              "name": "dammProgram",
              "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
            }
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "liquidity",
          "type": "u128"
        },
        {
          "name": "minA",
          "type": "u64"
        },
        {
          "name": "minB",
          "type": "u64"
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiSetLookupTable",
      "discriminator": [
        52,
        87,
        168,
        230,
        14,
        245,
        139,
        232
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "userStakeState",
          "writable": true
        },
        {
          "name": "addressLookupTable"
        }
      ],
      "args": []
    },
    {
      "name": "defiSetStakeLock",
      "docs": [
        "The owner locks their whole principal, including later stakes and compounds, until",
        "`unlock_at`. Rewards stay claimable and staking stays open; only withdrawal is refused.",
        "A running lock cannot be changed. Custody's escape path is deliberately not affected."
      ],
      "discriminator": [
        198,
        209,
        255,
        238,
        198,
        96,
        142,
        215
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "userStakeState",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "unlockAt",
          "type": "i64"
        }
      ]
    },
    {
      "name": "defiStake",
      "discriminator": [
        237,
        136,
        170,
        201,
        178,
        153,
        192,
        55
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "custodyMarket"
        },
        {
          "name": "custodyAsset",
          "docs": [
            "existing data is bound to this user and market before accounting and re-read after the CPI."
          ],
          "writable": true
        },
        {
          "name": "principalVault",
          "writable": true
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "payerTokenAta",
          "writable": true
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "poolUsers",
          "writable": true
        },
        {
          "name": "platformReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "userReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiSyncEscapedUser",
      "discriminator": [
        146,
        209,
        123,
        140,
        227,
        1,
        153,
        28
      ],
      "accounts": [
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "custody",
          "accounts": [
            {
              "name": "custodyMarket"
            },
            {
              "name": "custodyAsset"
            }
          ]
        }
      ],
      "args": [
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiUnstake",
      "discriminator": [
        253,
        102,
        243,
        56,
        151,
        103,
        31,
        141
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "accounting",
          "accounts": [
            {
              "name": "poolState",
              "writable": true
            },
            {
              "name": "userStakeState",
              "writable": true
            },
            {
              "name": "poolRankGroupsMeta",
              "writable": true
            },
            {
              "name": "poolRankGroupsReward",
              "writable": true
            }
          ]
        },
        {
          "name": "authority",
          "accounts": [
            {
              "name": "custodyConfig",
              "writable": true
            },
            {
              "name": "custodyAuthority"
            },
            {
              "name": "custodyProgram",
              "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
            }
          ]
        },
        {
          "name": "custodyMarket"
        },
        {
          "name": "custodyAsset",
          "docs": [
            "existing data is bound to this user and market before accounting and re-read after the CPI."
          ],
          "writable": true
        },
        {
          "name": "principalVault",
          "writable": true
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "payerTokenAta",
          "writable": true
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "poolUsers",
          "writable": true
        },
        {
          "name": "platformReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "userReferralState",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiZapIn",
      "discriminator": [
        241,
        198,
        6,
        116,
        1,
        80,
        183,
        43
      ],
      "accounts": [
        {
          "name": "add",
          "accounts": [
            {
              "name": "accounting",
              "accounts": [
                {
                  "name": "poolState",
                  "writable": true
                },
                {
                  "name": "userStakeState",
                  "writable": true
                },
                {
                  "name": "poolRankGroupsMeta",
                  "writable": true
                },
                {
                  "name": "poolRankGroupsReward",
                  "writable": true
                }
              ]
            },
            {
              "name": "authority",
              "accounts": [
                {
                  "name": "custodyConfig",
                  "writable": true
                },
                {
                  "name": "custodyAuthority"
                },
                {
                  "name": "custodyProgram",
                  "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
                }
              ]
            },
            {
              "name": "lp",
              "accounts": [
                {
                  "name": "payer",
                  "writable": true,
                  "signer": true
                },
                {
                  "name": "custody",
                  "accounts": [
                    {
                      "name": "custodyMarket"
                    },
                    {
                      "name": "custodyAsset",
                      "writable": true
                    },
                    {
                      "name": "lpPosition",
                      "writable": true
                    }
                  ]
                },
                {
                  "name": "dammPool",
                  "writable": true
                },
                {
                  "name": "positionNftAccount"
                },
                {
                  "name": "mintA"
                },
                {
                  "name": "mintB"
                },
                {
                  "name": "vaultA",
                  "writable": true
                },
                {
                  "name": "vaultB",
                  "writable": true
                },
                {
                  "name": "userA",
                  "writable": true
                },
                {
                  "name": "userB",
                  "writable": true
                },
                {
                  "name": "poolAuthority"
                },
                {
                  "name": "tokenAProgram"
                },
                {
                  "name": "tokenBProgram"
                },
                {
                  "name": "eventAuthority"
                },
                {
                  "name": "dammProgram",
                  "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
                }
              ]
            },
            {
              "name": "bufferA",
              "writable": true
            },
            {
              "name": "bufferB",
              "writable": true
            },
            {
              "name": "systemProgram",
              "address": "11111111111111111111111111111111"
            }
          ]
        },
        {
          "name": "input",
          "accounts": [
            {
              "name": "mint"
            },
            {
              "name": "account",
              "writable": true
            },
            {
              "name": "tokenProgram"
            }
          ]
        }
      ],
      "args": [
        {
          "name": "amountIn",
          "type": "u64"
        },
        {
          "name": "minLiquidityOut",
          "type": "u128"
        },
        {
          "name": "route",
          "type": {
            "defined": {
              "name": "zapRoute"
            }
          }
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "defiZapOut",
      "discriminator": [
        217,
        171,
        169,
        152,
        153,
        83,
        255,
        198
      ],
      "accounts": [
        {
          "name": "remove",
          "accounts": [
            {
              "name": "accounting",
              "accounts": [
                {
                  "name": "poolState",
                  "writable": true
                },
                {
                  "name": "userStakeState",
                  "writable": true
                },
                {
                  "name": "poolRankGroupsMeta",
                  "writable": true
                },
                {
                  "name": "poolRankGroupsReward",
                  "writable": true
                }
              ]
            },
            {
              "name": "authority",
              "accounts": [
                {
                  "name": "custodyConfig",
                  "writable": true
                },
                {
                  "name": "custodyAuthority"
                },
                {
                  "name": "custodyProgram",
                  "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
                }
              ]
            },
            {
              "name": "lp",
              "accounts": [
                {
                  "name": "payer",
                  "writable": true,
                  "signer": true
                },
                {
                  "name": "custody",
                  "accounts": [
                    {
                      "name": "custodyMarket"
                    },
                    {
                      "name": "custodyAsset",
                      "writable": true
                    },
                    {
                      "name": "lpPosition",
                      "writable": true
                    }
                  ]
                },
                {
                  "name": "dammPool",
                  "writable": true
                },
                {
                  "name": "positionNftAccount"
                },
                {
                  "name": "mintA"
                },
                {
                  "name": "mintB"
                },
                {
                  "name": "vaultA",
                  "writable": true
                },
                {
                  "name": "vaultB",
                  "writable": true
                },
                {
                  "name": "userA",
                  "writable": true
                },
                {
                  "name": "userB",
                  "writable": true
                },
                {
                  "name": "poolAuthority"
                },
                {
                  "name": "tokenAProgram"
                },
                {
                  "name": "tokenBProgram"
                },
                {
                  "name": "eventAuthority"
                },
                {
                  "name": "dammProgram",
                  "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
                }
              ]
            },
            {
              "name": "systemProgram",
              "address": "11111111111111111111111111111111"
            }
          ]
        },
        {
          "name": "output",
          "accounts": [
            {
              "name": "mint"
            },
            {
              "name": "account",
              "writable": true
            },
            {
              "name": "tokenProgram"
            }
          ]
        }
      ],
      "args": [
        {
          "name": "liquidity",
          "type": "u128"
        },
        {
          "name": "minAmountOut",
          "type": "u64"
        },
        {
          "name": "route",
          "type": {
            "defined": {
              "name": "zapRoute"
            }
          }
        },
        {
          "name": "pages",
          "type": {
            "defined": {
              "name": "pageSelection"
            }
          }
        }
      ]
    },
    {
      "name": "expandReferralAccountCapacity",
      "docs": [
        "One-time: raises the referral record page capacity to 2,500,000 while page 0 is still open."
      ],
      "discriminator": [
        205,
        32,
        228,
        144,
        137,
        18,
        83,
        161
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "platformReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "extendLegacyAccount",
      "discriminator": [
        56,
        92,
        207,
        236,
        144,
        180,
        128,
        95
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "account",
          "writable": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "grantRole",
      "docs": [
        "NFT authority or administrator: the wallet's NFT for the role, with these attributes and `status = active`."
      ],
      "discriminator": [
        218,
        234,
        128,
        15,
        82,
        33,
        236,
        253
      ],
      "accounts": [
        {
          "name": "issuer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "settings",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  115,
                  101,
                  116,
                  116,
                  105,
                  110,
                  103,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "role",
          "writable": true
        },
        {
          "name": "collection",
          "writable": true
        },
        {
          "name": "wallet"
        },
        {
          "name": "asset",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  111,
                  108,
                  101,
                  95,
                  97,
                  115,
                  115,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "role"
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "honorAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "coreProgram",
          "address": "CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "attributes",
          "type": {
            "vec": {
              "defined": {
                "name": "honorAttribute"
              }
            }
          }
        }
      ]
    },
    {
      "name": "initialize",
      "discriminator": [
        175,
        175,
        109,
        31,
        13,
        152,
        155,
        237
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "defiPlatformConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "platformFeeVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  102,
                  101,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "tokenWsolMint"
              }
            ]
          }
        },
        {
          "name": "referralRecordAccount0",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "rootReferral",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  114,
                  111,
                  111,
                  116
                ]
              }
            ]
          }
        },
        {
          "name": "rootReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "rootReferral"
              }
            ]
          }
        },
        {
          "name": "rootReferralIndexState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  105,
                  110,
                  100,
                  101,
                  120
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "platformReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "tokenWsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "referralAccountCapacity",
          "type": "u32"
        }
      ]
    },
    {
      "name": "launchPresale",
      "discriminator": [
        32,
        92,
        36,
        190,
        30,
        106,
        246,
        18
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "source",
          "accounts": [
            {
              "name": "sale",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      112,
                      114,
                      101,
                      115,
                      97,
                      108,
                      101
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "sale.mint",
                    "account": "presale"
                  }
                ]
              }
            },
            {
              "name": "vault",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      112,
                      114,
                      101,
                      115,
                      97,
                      108,
                      101,
                      95,
                      118,
                      97,
                      117,
                      108,
                      116
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "sale"
                  }
                ]
              }
            },
            {
              "name": "tokenVault",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "account",
                    "path": "vault"
                  },
                  {
                    "kind": "const",
                    "value": [
                      6,
                      221,
                      246,
                      225,
                      238,
                      117,
                      143,
                      222,
                      24,
                      66,
                      93,
                      188,
                      228,
                      108,
                      205,
                      218,
                      182,
                      26,
                      252,
                      77,
                      131,
                      185,
                      13,
                      39,
                      254,
                      189,
                      249,
                      40,
                      216,
                      161,
                      139,
                      252
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "sale.mint",
                    "account": "presale"
                  }
                ],
                "program": {
                  "kind": "const",
                  "value": [
                    140,
                    151,
                    37,
                    143,
                    78,
                    36,
                    137,
                    241,
                    187,
                    61,
                    16,
                    41,
                    20,
                    142,
                    13,
                    131,
                    11,
                    90,
                    19,
                    153,
                    218,
                    255,
                    16,
                    132,
                    4,
                    142,
                    123,
                    216,
                    219,
                    233,
                    248,
                    89
                  ]
                }
              }
            },
            {
              "name": "launchpadConfig",
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      108,
                      97,
                      117,
                      110,
                      99,
                      104,
                      112,
                      97,
                      100,
                      95,
                      99,
                      111,
                      110,
                      102,
                      105,
                      103
                    ]
                  }
                ]
              }
            }
          ]
        },
        {
          "name": "mint"
        },
        {
          "name": "wsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "wsolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "source.vault",
                "account": "presaleLaunchSource"
              },
              {
                "kind": "account",
                "path": "wsolProgram"
              },
              {
                "kind": "account",
                "path": "wsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "damm",
          "accounts": [
            {
              "name": "dammPool",
              "writable": true
            },
            {
              "name": "position",
              "writable": true
            },
            {
              "name": "positionNftMint",
              "writable": true,
              "signer": true
            },
            {
              "name": "positionNftAccount",
              "writable": true
            },
            {
              "name": "poolAuthority"
            },
            {
              "name": "dammVaultA",
              "writable": true
            },
            {
              "name": "dammVaultB",
              "writable": true
            },
            {
              "name": "eventAuthority"
            },
            {
              "name": "dammProgram",
              "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
            }
          ]
        },
        {
          "name": "poolState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "poolRecords",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolNodes",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  1,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsMeta",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  2,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsReward",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  3,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolTreeIndex",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  4,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "custodyConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "custodyAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  115,
                  115,
                  101,
                  116,
                  95,
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "custodyMarket",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "custodyProgram",
          "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "poolLookup",
          "docs": [
            "The project's lookup table must exist before launch; its address is stored in `pool_state`."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "lookupTable"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "wsolProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "dammRentBudgetLamports",
          "type": "u64"
        }
      ]
    },
    {
      "name": "launchSnapshot",
      "discriminator": [
        29,
        212,
        240,
        195,
        207,
        216,
        172,
        38
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The launcher, which funds the new accounts and gets the unused rent budget back."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "source",
          "accounts": [
            {
              "name": "pool",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      115,
                      110,
                      97,
                      112,
                      115,
                      104,
                      111,
                      116,
                      95,
                      112,
                      111,
                      111,
                      108
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "pool.id",
                    "account": "snapshotPool"
                  }
                ]
              }
            },
            {
              "name": "vault",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      115,
                      110,
                      97,
                      112,
                      115,
                      104,
                      111,
                      116,
                      95,
                      118,
                      97,
                      117,
                      108,
                      116
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "pool"
                  }
                ]
              }
            },
            {
              "name": "treasury",
              "docs": [
                "Read only: its balance at launch fixes the size of each buyback round."
              ],
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      115,
                      110,
                      97,
                      112,
                      115,
                      104,
                      111,
                      116,
                      95,
                      116,
                      114,
                      101,
                      97,
                      115,
                      117,
                      114,
                      121
                    ]
                  },
                  {
                    "kind": "account",
                    "path": "pool"
                  }
                ]
              }
            },
            {
              "name": "platformAuthority",
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      112,
                      108,
                      97,
                      116,
                      102,
                      111,
                      114,
                      109,
                      95,
                      97,
                      117,
                      116,
                      104,
                      111,
                      114,
                      105,
                      116,
                      121
                    ]
                  }
                ]
              }
            },
            {
              "name": "launchpadConfig",
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      108,
                      97,
                      117,
                      110,
                      99,
                      104,
                      112,
                      97,
                      100,
                      95,
                      99,
                      111,
                      110,
                      102,
                      105,
                      103
                    ]
                  }
                ]
              }
            }
          ]
        },
        {
          "name": "mint",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  109,
                  105,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "source.pool",
                "account": "snapshotLaunchSource"
              }
            ]
          }
        },
        {
          "name": "tokenVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "source.vault",
                "account": "snapshotLaunchSource"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "wsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "wsolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "source.vault",
                "account": "snapshotLaunchSource"
              },
              {
                "kind": "account",
                "path": "wsolProgram"
              },
              {
                "kind": "account",
                "path": "wsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "damm",
          "accounts": [
            {
              "name": "dammPool",
              "writable": true
            },
            {
              "name": "position",
              "writable": true
            },
            {
              "name": "positionNftMint",
              "writable": true,
              "signer": true
            },
            {
              "name": "positionNftAccount",
              "writable": true
            },
            {
              "name": "poolAuthority"
            },
            {
              "name": "dammVaultA",
              "writable": true
            },
            {
              "name": "dammVaultB",
              "writable": true
            },
            {
              "name": "eventAuthority"
            },
            {
              "name": "dammProgram",
              "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
            }
          ]
        },
        {
          "name": "poolState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "poolRecords",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolNodes",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  1,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsMeta",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  2,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolRankGroupsReward",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  3,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "poolTreeIndex",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  111,
                  111,
                  108,
                  95,
                  100,
                  97,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              },
              {
                "kind": "const",
                "value": [
                  4,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0,
                  0
                ]
              },
              {
                "kind": "const",
                "value": [
                  0,
                  0,
                  0,
                  0
                ]
              }
            ]
          }
        },
        {
          "name": "custodyConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "custodyAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  115,
                  115,
                  101,
                  116,
                  95,
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "custodyMarket",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  117,
                  115,
                  116,
                  111,
                  100,
                  121,
                  95,
                  109,
                  97,
                  114,
                  107,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "poolState"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                191,
                84,
                119,
                133,
                10,
                197,
                26,
                219,
                76,
                131,
                123,
                43,
                255,
                56,
                204,
                37,
                196,
                211,
                30,
                8,
                229,
                15,
                238,
                111,
                170,
                149,
                151,
                163,
                229,
                141,
                158,
                83
              ]
            }
          }
        },
        {
          "name": "custodyProgram",
          "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
        },
        {
          "name": "custodyReserve",
          "writable": true
        },
        {
          "name": "reserveVault",
          "writable": true
        },
        {
          "name": "poolLookup",
          "docs": [
            "The project's lookup table must exist before launch; its address is stored in `pool_state`."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108,
                  95,
                  108,
                  111,
                  111,
                  107,
                  117,
                  112
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "lookupTable"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "wsolProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "dammRentBudgetLamports",
          "type": "u64"
        }
      ]
    },
    {
      "name": "openSnapshotPayments",
      "docs": [
        "Opens payments for the pool's own window (copied from the platform settings when it was",
        "created); selling out closes them early."
      ],
      "discriminator": [
        145,
        225,
        197,
        158,
        66,
        98,
        149,
        124
      ],
      "accounts": [
        {
          "name": "creator",
          "signer": true,
          "relations": [
            "pool"
          ]
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "paySnapshot",
      "discriminator": [
        169,
        218,
        199,
        175,
        240,
        93,
        149,
        150
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "treasury",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  101,
                  97,
                  115,
                  117,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "docs": [
            "Refused in the handler rather than by an `init` collision, so a second payment fails with",
            "SnapshotAlreadyPaid instead of a bare System Program error."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "quota",
          "docs": [
            "May already hold transferred or airdropped quota, so it is credited, never assigned."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "transferLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "tokenAmount",
          "type": "u64"
        },
        {
          "name": "proof",
          "type": {
            "vec": {
              "array": [
                "u8",
                32
              ]
            }
          }
        }
      ]
    },
    {
      "name": "reclaimSnapshotAccounts",
      "docs": [
        "Platform administrator or LP authority, after launch: closes one wallet's empty quota together",
        "with its receipt and transfer log, returning the rent to the signer."
      ],
      "discriminator": [
        27,
        50,
        165,
        48,
        241,
        96,
        169,
        82
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority, checked in the handler; receives",
            "the rent of every account closed here."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "docs": [
            "After launch nothing can create or credit a quota again: payments, transfers and airdrops",
            "are all closed, so a reclaimed account stays gone."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "owner"
        },
        {
          "name": "quota",
          "docs": [
            "Empty means redeemed or transferred away; either way the holder has nothing left to claim."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "transferLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "referral",
      "discriminator": [
        17,
        184,
        93,
        32,
        69,
        64,
        127,
        178
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "platformFeeVault",
          "docs": [
            "Receiver of the activation fee: the WSOL `fee_vault` for `referral` and fee receiver 0, otherwise the",
            "system-owned `[REFERRAL_FEE_RECEIVER_SEEDS, index]` PDA chosen by `referral_v2`."
          ],
          "writable": true
        },
        {
          "name": "currentReferralRecord",
          "writable": true
        },
        {
          "name": "payerReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        },
        {
          "name": "payerReferralIndexState",
          "docs": [
            "First index PDA candidate; the handler creates whichever of this account and the remaining",
            "accounts matches `referral_total_length` when the transaction lands."
          ],
          "writable": true
        },
        {
          "name": "referralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "referral"
              }
            ]
          }
        },
        {
          "name": "referral"
        },
        {
          "name": "tokenWsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "referralIndex",
          "type": "u32"
        }
      ]
    },
    {
      "name": "referralRecordAccountInit",
      "discriminator": [
        86,
        181,
        238,
        45,
        32,
        148,
        131,
        71
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "referralRecordAccount",
          "writable": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "index",
          "type": "u64"
        }
      ]
    },
    {
      "name": "referralV2",
      "docs": [
        "`referral` with a chosen fee receiver (0 = the WSOL fee vault, 1..=100 = receiver PDAs) and a fee",
        "anywhere in [98%, 100%] of `referral_fee`, so no single address reveals the activation count."
      ],
      "discriminator": [
        115,
        99,
        160,
        59,
        183,
        177,
        26,
        11
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "platformFeeVault",
          "docs": [
            "Receiver of the activation fee: the WSOL `fee_vault` for `referral` and fee receiver 0, otherwise the",
            "system-owned `[REFERRAL_FEE_RECEIVER_SEEDS, index]` PDA chosen by `referral_v2`."
          ],
          "writable": true
        },
        {
          "name": "currentReferralRecord",
          "writable": true
        },
        {
          "name": "payerReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "payer"
              }
            ]
          }
        },
        {
          "name": "payerReferralIndexState",
          "docs": [
            "First index PDA candidate; the handler creates whichever of this account and the remaining",
            "accounts matches `referral_total_length` when the transaction lands."
          ],
          "writable": true
        },
        {
          "name": "referralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "referral"
              }
            ]
          }
        },
        {
          "name": "referral"
        },
        {
          "name": "tokenWsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "referralIndex",
          "type": "u32"
        },
        {
          "name": "feeReceiverIndex",
          "type": "u8"
        },
        {
          "name": "feeLamports",
          "type": "u64"
        }
      ]
    },
    {
      "name": "refundPresale",
      "discriminator": [
        70,
        192,
        242,
        198,
        106,
        202,
        142,
        48
      ],
      "accounts": [
        {
          "name": "buyer",
          "writable": true,
          "signer": true
        },
        {
          "name": "sale",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "sale.mint",
                "account": "presale"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              }
            ]
          }
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  101,
                  115,
                  97,
                  108,
                  101,
                  95,
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "sale"
              },
              {
                "kind": "account",
                "path": "buyer"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "lots",
          "type": "u64"
        }
      ]
    },
    {
      "name": "resizeSnapshotPool",
      "docs": [
        "Platform administrator or LP authority: grows a pool created before the burn fields existed to",
        "`new_size` (at least the current layout), zero-filling the new bytes; the signer pays the rent."
      ],
      "discriminator": [
        224,
        201,
        203,
        120,
        108,
        81,
        145,
        27
      ],
      "accounts": [
        {
          "name": "admin",
          "docs": [
            "The platform administrator or the configured LP authority; pays the extra rent."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "docs": [
            "short account no longer deserializes can still be grown."
          ],
          "writable": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "newSize",
          "type": "u32"
        }
      ]
    },
    {
      "name": "routerSwap",
      "docs": [
        "Any wallet: a fixed input through one to three pools (Meteora DAMM v2 / DLMM, Orca Whirlpool, Raydium",
        "CLMM / CPMM) with one minimum on the output. The fee is taken from the input when it is SOL, USDC or USDT,",
        "otherwise from the output when that is one of them, otherwise not at all."
      ],
      "discriminator": [
        98,
        80,
        88,
        210,
        149,
        106,
        65,
        167
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "inputAccount",
          "writable": true
        },
        {
          "name": "outputAccount",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "token2022Program",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "memoProgram",
          "address": "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "feeAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  119,
                  97,
                  112,
                  95,
                  102,
                  101,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "feeMint"
        },
        {
          "name": "feeVault",
          "docs": [
            "account (the fee authority itself, say) otherwise."
          ],
          "writable": true
        }
      ],
      "args": [
        {
          "name": "amountIn",
          "type": "u64"
        },
        {
          "name": "minAmountOut",
          "type": "u64"
        },
        {
          "name": "hops",
          "type": {
            "vec": {
              "defined": {
                "name": "swapHop"
              }
            }
          }
        }
      ]
    },
    {
      "name": "setAddressLookupTable",
      "discriminator": [
        244,
        189,
        103,
        172,
        170,
        239,
        31,
        42
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "defiPlatformConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  102,
                  105,
                  95,
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "addressLookupTable"
        }
      ],
      "args": []
    },
    {
      "name": "setLaunchGuard",
      "docs": [
        "Platform administrator only: the address that may claim platform LP fees besides the",
        "administrator; the default pubkey removes it.",
        "Platform administrator only: how launched DAMM pools open. Trading starts `activation_delay`",
        "seconds after launch at `cliff_fee_bps`, decaying exponentially to the pool's trade fee over",
        "`fee_decay_seconds`. Until first set, 3 s / 80% / 3 s apply."
      ],
      "discriminator": [
        83,
        197,
        105,
        3,
        202,
        230,
        110,
        92
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "activationDelay",
          "type": "u32"
        },
        {
          "name": "cliffFeeBps",
          "type": "u16"
        },
        {
          "name": "feeDecaySeconds",
          "type": "u32"
        }
      ]
    },
    {
      "name": "setLpAuthority",
      "discriminator": [
        138,
        164,
        60,
        114,
        31,
        38,
        83,
        43
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "lpAuthority",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "setNftAuthority",
      "docs": [
        "Platform administrator only: the wallet that may grant, edit and revoke role NFTs besides the",
        "administrator; the default pubkey removes it."
      ],
      "discriminator": [
        147,
        117,
        177,
        43,
        38,
        69,
        62,
        206
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "settings",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  115,
                  101,
                  116,
                  116,
                  105,
                  110,
                  103,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "nftAuthority",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "setPlatformToken",
      "docs": [
        "Platform administrator only: the platform token, which must be a mint this program launched."
      ],
      "discriminator": [
        22,
        39,
        209,
        106,
        24,
        63,
        254,
        254
      ],
      "accounts": [
        {
          "name": "settings",
          "accounts": [
            {
              "name": "admin",
              "writable": true,
              "signer": true
            },
            {
              "name": "platformAuthority",
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      112,
                      108,
                      97,
                      116,
                      102,
                      111,
                      114,
                      109,
                      95,
                      97,
                      117,
                      116,
                      104,
                      111,
                      114,
                      105,
                      116,
                      121
                    ]
                  }
                ]
              }
            },
            {
              "name": "config",
              "writable": true,
              "pda": {
                "seeds": [
                  {
                    "kind": "const",
                    "value": [
                      108,
                      97,
                      117,
                      110,
                      99,
                      104,
                      112,
                      97,
                      100,
                      95,
                      99,
                      111,
                      110,
                      102,
                      105,
                      103
                    ]
                  }
                ]
              }
            },
            {
              "name": "systemProgram",
              "address": "11111111111111111111111111111111"
            }
          ]
        },
        {
          "name": "launch",
          "docs": [
            "The SnapshotPool or Presale that launched the token: proof it came from this program and",
            "has a DAMM pool at `custom_pool(mint)`."
          ]
        }
      ],
      "args": []
    },
    {
      "name": "setRoleHolder",
      "docs": [
        "NFT authority or administrator: replaces the holder's attributes; `active = false` revokes, `true` reinstates."
      ],
      "discriminator": [
        75,
        98,
        173,
        235,
        241,
        189,
        59,
        33
      ],
      "accounts": [
        {
          "name": "issuer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "settings",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  115,
                  101,
                  116,
                  116,
                  105,
                  110,
                  103,
                  115
                ]
              }
            ]
          }
        },
        {
          "name": "role",
          "writable": true
        },
        {
          "name": "collection",
          "writable": true
        },
        {
          "name": "wallet"
        },
        {
          "name": "asset",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  111,
                  108,
                  101,
                  95,
                  97,
                  115,
                  115,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "role"
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "honorAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  110,
                  111,
                  114,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "coreProgram",
          "address": "CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "attributes",
          "type": {
            "vec": {
              "defined": {
                "name": "honorAttribute"
              }
            }
          }
        },
        {
          "name": "active",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setSnapshotLaunchRestricted",
      "docs": [
        "Platform administrator only: whether launching a closed snapshot pool is limited to the",
        "administrator and the pool's creator (false lets anyone launch)."
      ],
      "discriminator": [
        228,
        95,
        16,
        233,
        182,
        204,
        187,
        1
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "restricted",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setSnapshotPaymentWindow",
      "docs": [
        "Platform administrator only: the payment window new snapshot pools will take."
      ],
      "discriminator": [
        68,
        253,
        107,
        120,
        31,
        8,
        21,
        26
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "seconds",
          "type": "i64"
        }
      ]
    },
    {
      "name": "setSnapshotQuotaLock",
      "discriminator": [
        127,
        220,
        94,
        170,
        7,
        149,
        43,
        134
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "pool",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "owner"
        },
        {
          "name": "quota",
          "docs": [
            "`mut` is load-bearing: without it the flag would be set in memory and never written."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "locked",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setSnapshotRoot",
      "discriminator": [
        214,
        113,
        246,
        124,
        137,
        215,
        117,
        84
      ],
      "accounts": [
        {
          "name": "creator",
          "signer": true,
          "relations": [
            "pool"
          ]
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "root",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "entryCount",
          "type": "u32"
        },
        {
          "name": "snapshotUri",
          "type": "string"
        }
      ]
    },
    {
      "name": "setSwapFee",
      "docs": [
        "Platform administrator only: the router swap fee in basis points, at most 100 (1%). Until first set, 0.5%."
      ],
      "discriminator": [
        144,
        1,
        134,
        163,
        144,
        80,
        0,
        82
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "bps",
          "type": "u16"
        }
      ]
    },
    {
      "name": "snapshotBuyback",
      "docs": [
        "Permissionless: spends one round of the treasury on the token and burns what it buys."
      ],
      "discriminator": [
        208,
        117,
        123,
        173,
        247,
        235,
        225,
        112
      ],
      "accounts": [
        {
          "name": "caller",
          "docs": [
            "Any wallet; pays the treasury's two token accounts on the first round only."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "treasury",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  101,
                  97,
                  115,
                  117,
                  114,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "mint",
          "writable": true
        },
        {
          "name": "wsolMint",
          "address": "So11111111111111111111111111111111111111112"
        },
        {
          "name": "treasuryToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "treasury"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "treasuryWsol",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "treasury"
              },
              {
                "kind": "account",
                "path": "wsolProgram"
              },
              {
                "kind": "account",
                "path": "wsolMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "dammPool",
          "writable": true
        },
        {
          "name": "dammVaultA",
          "writable": true
        },
        {
          "name": "dammVaultB",
          "writable": true
        },
        {
          "name": "poolAuthority"
        },
        {
          "name": "eventAuthority"
        },
        {
          "name": "dammProgram",
          "address": "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
        },
        {
          "name": "tokenProgram",
          "address": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
        },
        {
          "name": "wsolProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "transferSnapshotQuota",
      "discriminator": [
        166,
        186,
        119,
        226,
        249,
        44,
        215,
        41
      ],
      "accounts": [
        {
          "name": "from",
          "writable": true,
          "signer": true
        },
        {
          "name": "to",
          "docs": [
            "Ordinary wallets only. Quota owned by a token account or a program address could never",
            "sign for itself again, so it would be gone for good."
          ]
        },
        {
          "name": "toReferral",
          "docs": [
            "Solana addresses carry no checksum and a transfer cannot be undone, so the recipient must",
            "already be an activated user: existence of this account is the check."
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "pool",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.id",
                "account": "snapshotPool"
              }
            ]
          }
        },
        {
          "name": "fromQuota",
          "docs": [
            "`mut` is load-bearing: without it the debit below is computed and then thrown away, while",
            "the credit persists, which would mint quota out of nothing."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "from"
              }
            ]
          }
        },
        {
          "name": "toQuota",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  113,
                  117,
                  111,
                  116,
                  97
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "fromLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "from"
              }
            ]
          }
        },
        {
          "name": "toLog",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  110,
                  97,
                  112,
                  115,
                  104,
                  111,
                  116,
                  95,
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114,
                  95,
                  108,
                  111,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "to"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "updateAchievement",
      "docs": [
        "Platform administrator only: the rule's numbers, claim window and switch."
      ],
      "discriminator": [
        176,
        229,
        20,
        216,
        154,
        107,
        14,
        190
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "achievement",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "changes",
          "type": {
            "defined": {
              "name": "achievementUpdate"
            }
          }
        }
      ]
    },
    {
      "name": "updatePlatformAuthority",
      "discriminator": [
        63,
        22,
        205,
        40,
        143,
        11,
        18,
        26
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newAuthority",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "updateReferralFee",
      "discriminator": [
        146,
        35,
        206,
        159,
        170,
        86,
        111,
        154
      ],
      "accounts": [
        {
          "name": "payer",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "platformReferralState",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  114,
                  101,
                  102,
                  101,
                  114,
                  114,
                  97,
                  108,
                  95,
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "referralFee",
          "type": "u64"
        }
      ]
    },
    {
      "name": "updateRole",
      "docs": [
        "Platform administrator only: whether new grants of the role are open."
      ],
      "discriminator": [
        36,
        223,
        162,
        98,
        168,
        209,
        75,
        151
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "role",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "enabled",
          "type": "bool"
        }
      ]
    },
    {
      "name": "withdrawSwapFee",
      "docs": [
        "Platform administrator or LP authority: takes any amount of one token from the router fee vaults."
      ],
      "discriminator": [
        199,
        99,
        225,
        142,
        125,
        42,
        203,
        164
      ],
      "accounts": [
        {
          "name": "signer",
          "writable": true,
          "signer": true
        },
        {
          "name": "platformAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  116,
                  102,
                  111,
                  114,
                  109,
                  95,
                  97,
                  117,
                  116,
                  104,
                  111,
                  114,
                  105,
                  116,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "launchpadConfig",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  97,
                  117,
                  110,
                  99,
                  104,
                  112,
                  97,
                  100,
                  95,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "feeAuthority",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  119,
                  97,
                  112,
                  95,
                  102,
                  101,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "feeVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "feeAuthority"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "destination",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "signer"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "achievement",
      "discriminator": [
        30,
        253,
        162,
        142,
        30,
        160,
        66,
        62
      ]
    },
    {
      "name": "custodyAsset",
      "discriminator": [
        198,
        239,
        142,
        50,
        23,
        150,
        58,
        182
      ]
    },
    {
      "name": "custodyConfig",
      "discriminator": [
        241,
        165,
        157,
        31,
        210,
        36,
        248,
        113
      ]
    },
    {
      "name": "custodyMarket",
      "discriminator": [
        178,
        38,
        201,
        33,
        220,
        7,
        108,
        231
      ]
    },
    {
      "name": "defiPlatformConfigState",
      "discriminator": [
        38,
        221,
        24,
        29,
        242,
        175,
        195,
        197
      ]
    },
    {
      "name": "defiPoolNodesState",
      "discriminator": [
        68,
        55,
        154,
        181,
        90,
        90,
        39,
        14
      ]
    },
    {
      "name": "defiPoolRankGroupsMetaState",
      "discriminator": [
        235,
        99,
        199,
        98,
        98,
        5,
        243,
        57
      ]
    },
    {
      "name": "defiPoolRankGroupsRewardState",
      "discriminator": [
        132,
        148,
        171,
        62,
        9,
        183,
        122,
        147
      ]
    },
    {
      "name": "defiPoolRecordsState",
      "discriminator": [
        175,
        123,
        220,
        90,
        166,
        228,
        12,
        158
      ]
    },
    {
      "name": "defiPoolState",
      "discriminator": [
        32,
        192,
        240,
        231,
        78,
        6,
        196,
        231
      ]
    },
    {
      "name": "defiPoolTreeIndexState",
      "discriminator": [
        134,
        94,
        100,
        61,
        157,
        225,
        78,
        241
      ]
    },
    {
      "name": "defiUserState",
      "discriminator": [
        148,
        191,
        33,
        94,
        18,
        1,
        154,
        161
      ]
    },
    {
      "name": "honorSettings",
      "discriminator": [
        209,
        61,
        227,
        141,
        185,
        76,
        63,
        118
      ]
    },
    {
      "name": "launchEntry",
      "discriminator": [
        9,
        48,
        6,
        30,
        228,
        114,
        91,
        0
      ]
    },
    {
      "name": "launchRegistry",
      "discriminator": [
        182,
        95,
        184,
        238,
        72,
        217,
        232,
        27
      ]
    },
    {
      "name": "launchpadConfig",
      "discriminator": [
        205,
        61,
        113,
        174,
        159,
        51,
        248,
        24
      ]
    },
    {
      "name": "platformAuthorityState",
      "discriminator": [
        119,
        21,
        233,
        154,
        135,
        88,
        94,
        135
      ]
    },
    {
      "name": "platformReferralRecord",
      "discriminator": [
        4,
        29,
        195,
        114,
        32,
        47,
        164,
        250
      ]
    },
    {
      "name": "platformReferralState",
      "discriminator": [
        74,
        169,
        17,
        76,
        41,
        204,
        194,
        83
      ]
    },
    {
      "name": "pool",
      "discriminator": [
        241,
        154,
        109,
        4,
        17,
        177,
        109,
        188
      ]
    },
    {
      "name": "poolLookup",
      "discriminator": [
        23,
        247,
        37,
        76,
        239,
        27,
        151,
        158
      ]
    },
    {
      "name": "position",
      "discriminator": [
        170,
        188,
        143,
        228,
        122,
        64,
        247,
        208
      ]
    },
    {
      "name": "presale",
      "discriminator": [
        38,
        215,
        222,
        14,
        115,
        220,
        52,
        168
      ]
    },
    {
      "name": "presaleReceipt",
      "discriminator": [
        198,
        75,
        216,
        240,
        152,
        39,
        85,
        46
      ]
    },
    {
      "name": "role",
      "discriminator": [
        46,
        219,
        197,
        24,
        233,
        249,
        253,
        154
      ]
    },
    {
      "name": "snapshotPool",
      "discriminator": [
        124,
        41,
        53,
        192,
        38,
        131,
        111,
        136
      ]
    },
    {
      "name": "snapshotQuota",
      "discriminator": [
        22,
        136,
        139,
        118,
        49,
        138,
        126,
        24
      ]
    },
    {
      "name": "snapshotReceipt",
      "discriminator": [
        194,
        211,
        179,
        105,
        144,
        188,
        67,
        203
      ]
    },
    {
      "name": "userReferralIndexState",
      "discriminator": [
        61,
        61,
        42,
        69,
        95,
        224,
        57,
        43
      ]
    },
    {
      "name": "userReferralState",
      "discriminator": [
        210,
        50,
        214,
        65,
        173,
        226,
        236,
        66
      ]
    }
  ],
  "events": [
    {
      "name": "achievementClaimedEvent",
      "discriminator": [
        44,
        68,
        136,
        176,
        30,
        81,
        59,
        183
      ]
    },
    {
      "name": "launchRegisteredEvent",
      "discriminator": [
        176,
        189,
        41,
        71,
        123,
        118,
        7,
        159
      ]
    },
    {
      "name": "platformAuthorityUpdatedEvent",
      "discriminator": [
        227,
        230,
        34,
        21,
        25,
        169,
        52,
        49
      ]
    },
    {
      "name": "referralAccountCapacityExpandedEvent",
      "discriminator": [
        104,
        212,
        174,
        120,
        45,
        170,
        68,
        4
      ]
    },
    {
      "name": "roleGrantedEvent",
      "discriminator": [
        221,
        21,
        92,
        108,
        136,
        12,
        105,
        112
      ]
    },
    {
      "name": "roleHolderUpdatedEvent",
      "discriminator": [
        224,
        237,
        235,
        51,
        251,
        82,
        185,
        54
      ]
    },
    {
      "name": "routerSwapEvent",
      "discriminator": [
        91,
        31,
        73,
        33,
        178,
        2,
        31,
        79
      ]
    },
    {
      "name": "snapshotAccountsReclaimedEvent",
      "discriminator": [
        193,
        230,
        167,
        217,
        186,
        71,
        35,
        185
      ]
    },
    {
      "name": "snapshotBuybackEvent",
      "discriminator": [
        124,
        180,
        195,
        33,
        130,
        126,
        165,
        20
      ]
    },
    {
      "name": "snapshotClaimedEvent",
      "discriminator": [
        177,
        107,
        165,
        186,
        27,
        196,
        147,
        244
      ]
    },
    {
      "name": "snapshotLaunchedEvent",
      "discriminator": [
        63,
        68,
        4,
        193,
        95,
        2,
        155,
        220
      ]
    },
    {
      "name": "snapshotLpFeesClaimedEvent",
      "discriminator": [
        50,
        235,
        215,
        48,
        28,
        193,
        66,
        214
      ]
    },
    {
      "name": "snapshotPaidEvent",
      "discriminator": [
        8,
        5,
        254,
        27,
        201,
        141,
        181,
        209
      ]
    },
    {
      "name": "snapshotPoolBurnedEvent",
      "discriminator": [
        225,
        190,
        110,
        195,
        3,
        14,
        195,
        53
      ]
    },
    {
      "name": "snapshotPoolResizedEvent",
      "discriminator": [
        120,
        58,
        170,
        79,
        191,
        38,
        149,
        173
      ]
    },
    {
      "name": "snapshotQuotaAirdroppedEvent",
      "discriminator": [
        222,
        99,
        181,
        224,
        239,
        216,
        178,
        205
      ]
    },
    {
      "name": "snapshotQuotaLockedEvent",
      "discriminator": [
        254,
        92,
        82,
        194,
        180,
        205,
        217,
        185
      ]
    },
    {
      "name": "snapshotQuotaTransferredEvent",
      "discriminator": [
        58,
        66,
        151,
        44,
        173,
        146,
        116,
        131
      ]
    },
    {
      "name": "snapshotUnclaimedAccountsClosedEvent",
      "discriminator": [
        169,
        135,
        56,
        47,
        216,
        204,
        197,
        7
      ]
    },
    {
      "name": "stakeLockedEvent",
      "discriminator": [
        213,
        26,
        200,
        92,
        66,
        157,
        238,
        39
      ]
    },
    {
      "name": "swapFeeWithdrawnEvent",
      "discriminator": [
        168,
        219,
        15,
        111,
        254,
        106,
        146,
        166
      ]
    },
    {
      "name": "userReferEvent",
      "discriminator": [
        87,
        241,
        39,
        170,
        151,
        189,
        26,
        111
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidReferralAccountCapacity",
      "msg": "Referral account capacity must be at least two"
    },
    {
      "code": 6001,
      "name": "invalidReferralIndex",
      "msg": "Invalid referral index"
    },
    {
      "code": 6002,
      "name": "invalidReferralUser",
      "msg": "Referral account does not match the referral address"
    },
    {
      "code": 6003,
      "name": "arithmeticOverflow",
      "msg": "Arithmetic overflow or invalid numeric conversion"
    },
    {
      "code": 6004,
      "name": "invalidDefiConfig",
      "msg": "The DeFi configuration is invalid"
    },
    {
      "code": 6005,
      "name": "unsupportedMint",
      "msg": "The token mint configuration is not supported"
    },
    {
      "code": 6006,
      "name": "invalidLaunchSupply",
      "msg": "The pool reward supply must equal floor(99% of the mint supply)"
    },
    {
      "code": 6007,
      "name": "zeroAmount",
      "msg": "The amount must be greater than zero"
    },
    {
      "code": 6008,
      "name": "stakeBelowMinimum",
      "msg": "Coin principal must meet the pool minimum"
    },
    {
      "code": 6009,
      "name": "poolNeedsCrank",
      "msg": "The pool is too far behind; crank it before updating rewards or liquidity"
    },
    {
      "code": 6010,
      "name": "invalidReferralPage",
      "msg": "The referral record page is invalid"
    },
    {
      "code": 6011,
      "name": "invalidPoolData",
      "msg": "The user or pool data is inconsistent"
    },
    {
      "code": 6012,
      "name": "poolCapacityReached",
      "msg": "The DeFi pool has reached its capacity"
    },
    {
      "code": 6013,
      "name": "poolCapacityPreparationRequired",
      "msg": "Prepare more pool capacity before creating this referral path"
    },
    {
      "code": 6014,
      "name": "invalidPlatformAuthority",
      "msg": "The platform authority is invalid"
    },
    {
      "code": 6015,
      "name": "custodyOutOfSync",
      "msg": "Custody state differs from DeFi accounting; sync escaped positions before reentry"
    },
    {
      "code": 6016,
      "name": "invalidZapRoute",
      "msg": "Invalid Zap route, pool or token account"
    },
    {
      "code": 6017,
      "name": "zapSlippage",
      "msg": "Zap did not meet the minimum output"
    },
    {
      "code": 6018,
      "name": "zapIncompleteSwap",
      "msg": "Zap requires a complete exact-input swap"
    },
    {
      "code": 6019,
      "name": "unsupportedZapPool",
      "msg": "This pool configuration is not supported by Zap"
    },
    {
      "code": 6020,
      "name": "invalidPresaleParameters",
      "msg": "Invalid or non-divisible presale parameters"
    },
    {
      "code": 6021,
      "name": "invalidPresaleState",
      "msg": "Presale is not in the required state"
    },
    {
      "code": 6022,
      "name": "invalidPresaleAccount",
      "msg": "Invalid presale account or asset binding"
    },
    {
      "code": 6023,
      "name": "invalidPresaleLots",
      "msg": "Insufficient or excessive purchase/refund"
    },
    {
      "code": 6024,
      "name": "presaleRentBudgetExceeded",
      "msg": "DAMM rent budget was exceeded"
    },
    {
      "code": 6025,
      "name": "missingPoolPage",
      "msg": "Supply the missing node and tree-index page pair"
    },
    {
      "code": 6026,
      "name": "missingReferralPage",
      "msg": "Supply the missing referral record page"
    },
    {
      "code": 6027,
      "name": "invalidAddressLookupTable",
      "msg": "Expected a valid, non-deactivated address lookup table"
    },
    {
      "code": 6028,
      "name": "invalidSnapshotParameters",
      "msg": "Invalid snapshot pool parameters"
    },
    {
      "code": 6029,
      "name": "invalidSnapshotState",
      "msg": "Snapshot pool is not in the required state"
    },
    {
      "code": 6030,
      "name": "invalidSnapshotProof",
      "msg": "Snapshot allocation proof is invalid for this pool and wallet"
    },
    {
      "code": 6031,
      "name": "invalidSnapshotAccount",
      "msg": "Invalid snapshot account or asset binding"
    },
    {
      "code": 6032,
      "name": "snapshotAllocationExceeded",
      "msg": "Snapshot payments would exceed the fixed sale allocation"
    },
    {
      "code": 6033,
      "name": "invalidReferralChain",
      "msg": "Referral upline accounts do not match the on-chain chain"
    },
    {
      "code": 6034,
      "name": "snapshotAlreadyPaid",
      "msg": "This wallet has already paid for its snapshot allocation"
    },
    {
      "code": 6035,
      "name": "snapshotAlreadyRedeemed",
      "msg": "This snapshot allocation has already been redeemed"
    },
    {
      "code": 6036,
      "name": "snapshotQuotaInsufficient",
      "msg": "Not enough spendable snapshot quota"
    },
    {
      "code": 6037,
      "name": "snapshotTransferClosed",
      "msg": "The pool has launched, so quota can no longer be transferred"
    },
    {
      "code": 6038,
      "name": "snapshotSelfTransfer",
      "msg": "Quota cannot be transferred to the sender's own wallet"
    },
    {
      "code": 6039,
      "name": "snapshotQuotaLocked",
      "msg": "This quota is locked by the administrator"
    },
    {
      "code": 6040,
      "name": "snapshotAirdropExceeded",
      "msg": "Airdrops would exceed the fixed airdrop allocation"
    },
    {
      "code": 6041,
      "name": "snapshotTreasuryInsufficient",
      "msg": "The treasury does not hold that much above its rent reserve"
    },
    {
      "code": 6042,
      "name": "referralCapacityNotExpandable",
      "msg": "Referral page capacity can be expanded only once, while every record is still on page 0"
    },
    {
      "code": 6043,
      "name": "invalidReferralFeeReceiver",
      "msg": "Invalid activation fee receiver"
    },
    {
      "code": 6044,
      "name": "invalidReferralFeeAmount",
      "msg": "The activation fee is outside the accepted range"
    },
    {
      "code": 6045,
      "name": "snapshotBuybackTooSoon",
      "msg": "The next buyback round is not due yet"
    },
    {
      "code": 6046,
      "name": "snapshotBuybackExhausted",
      "msg": "Every buyback round has been spent"
    },
    {
      "code": 6047,
      "name": "snapshotAirdropDisabled",
      "msg": "This snapshot pool was created without airdrops"
    },
    {
      "code": 6048,
      "name": "stakeLocked",
      "msg": "Staked principal is locked until the unlock time"
    },
    {
      "code": 6049,
      "name": "stakeLockActive",
      "msg": "A stake lock is already running and cannot be changed until it ends"
    },
    {
      "code": 6050,
      "name": "invalidStakeLock",
      "msg": "The unlock time must be in the future"
    },
    {
      "code": 6051,
      "name": "poolLookupInvalid",
      "msg": "The project's address lookup table is missing or invalid; create it before launch"
    },
    {
      "code": 6052,
      "name": "snapshotQuotaNotEmpty",
      "msg": "Only a quota with nothing left to redeem can be reclaimed"
    },
    {
      "code": 6053,
      "name": "invalidLaunchGuard",
      "msg": "Launch anti-sniping settings are out of range"
    },
    {
      "code": 6054,
      "name": "invalidSwapFee",
      "msg": "The swap fee is above the 1% cap"
    },
    {
      "code": 6055,
      "name": "invalidSwapRoute",
      "msg": "The swap route is invalid"
    },
    {
      "code": 6056,
      "name": "swapSlippageExceeded",
      "msg": "The swap returned less than the minimum output"
    },
    {
      "code": 6057,
      "name": "invalidHonorMetadata",
      "msg": "Honour names must be 1-32 printable ASCII characters and URIs 1-200 bytes"
    },
    {
      "code": 6058,
      "name": "invalidHonorAttributes",
      "msg": "Honour attributes break the key, value or total size limits, or repeat a key"
    },
    {
      "code": 6059,
      "name": "invalidHonorAccount",
      "msg": "An account does not match the honour or the wallet"
    },
    {
      "code": 6060,
      "name": "invalidAchievementParams",
      "msg": "Invalid achievement rule"
    },
    {
      "code": 6061,
      "name": "achievementClosed",
      "msg": "The achievement is disabled, outside its claim window or sold out"
    },
    {
      "code": 6062,
      "name": "achievementAlreadyClaimed",
      "msg": "This wallet already holds the achievement"
    },
    {
      "code": 6063,
      "name": "achievementNotEligible",
      "msg": "The wallet does not meet the achievement rule"
    },
    {
      "code": 6064,
      "name": "invalidAchievementEvidence",
      "msg": "A listed referral is not a qualifying direct referral, or the list is not ascending"
    },
    {
      "code": 6065,
      "name": "notNftAuthority",
      "msg": "Only the NFT authority or the platform administrator may do this"
    },
    {
      "code": 6066,
      "name": "roleDisabled",
      "msg": "The role is disabled for new grants"
    },
    {
      "code": 6067,
      "name": "roleAlreadyGranted",
      "msg": "This wallet already holds the role"
    },
    {
      "code": 6068,
      "name": "roleNotGranted",
      "msg": "This wallet does not hold the role"
    },
    {
      "code": 6069,
      "name": "snapshotClaimPeriodOpen",
      "msg": "The snapshot claim period has not ended: wait 30 days after launch"
    },
    {
      "code": 6070,
      "name": "snapshotPoolBurned",
      "msg": "The unclaimed snapshot tokens were burned"
    },
    {
      "code": 6071,
      "name": "snapshotPoolNeedsResize",
      "msg": "The snapshot pool account must be resized first"
    },
    {
      "code": 6072,
      "name": "invalidSnapshotPoolSize",
      "msg": "Invalid snapshot pool size"
    }
  ],
  "types": [
    {
      "name": "achievement",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u32"
          },
          {
            "name": "kind",
            "type": {
              "defined": {
                "name": "achievementKind"
              }
            }
          },
          {
            "name": "target",
            "docs": [
              "The pool for stake, social and rank kinds, the mint for TokenHolder; default otherwise."
            ],
            "type": "pubkey"
          },
          {
            "name": "threshold",
            "type": "u64"
          },
          {
            "name": "startTime",
            "docs": [
              "Claims open at this time; 0 = immediately."
            ],
            "type": "i64"
          },
          {
            "name": "endTime",
            "docs": [
              "Claims close at this time; 0 = never."
            ],
            "type": "i64"
          },
          {
            "name": "maxSupply",
            "docs": [
              "0 = unlimited."
            ],
            "type": "u32"
          },
          {
            "name": "minted",
            "docs": [
              "Claims so far; also the number of the latest NFT."
            ],
            "type": "u32"
          },
          {
            "name": "enabled",
            "type": "bool"
          },
          {
            "name": "merkleRoot",
            "docs": [
              "AllowList only; all zeroes otherwise."
            ],
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "collection",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without a migration."
            ],
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          }
        ]
      }
    },
    {
      "name": "achievementClaimedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "achievement",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "asset",
            "type": "pubkey"
          },
          {
            "name": "number",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "achievementEvidence",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "referrals",
            "docs": [
              "StakedReferrals: activation indices of qualifying direct referrals, strictly ascending."
            ],
            "type": {
              "vec": "u32"
            }
          },
          {
            "name": "referralPages",
            "docs": [
              "StakedReferrals: numbers of the referral record pages passed, strictly ascending."
            ],
            "type": {
              "vec": "u32"
            }
          },
          {
            "name": "proof",
            "docs": [
              "AllowList: Merkle siblings."
            ],
            "type": {
              "vec": {
                "array": [
                  "u8",
                  32
                ]
              }
            }
          },
          {
            "name": "teamRanges",
            "docs": [
              "TeamActivations: the record ranges to scan, encoded as in `team::parse_ranges`."
            ],
            "type": "bytes"
          }
        ]
      }
    },
    {
      "name": "achievementKind",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "stakePrincipal"
          },
          {
            "name": "lpBoost"
          },
          {
            "name": "teamStake"
          },
          {
            "name": "socialPower"
          },
          {
            "name": "directReferrals"
          },
          {
            "name": "stakedReferrals"
          },
          {
            "name": "stakeRank"
          },
          {
            "name": "earlyMember"
          },
          {
            "name": "memberDays"
          },
          {
            "name": "tokenHolder"
          },
          {
            "name": "allowList"
          },
          {
            "name": "teamActivations"
          }
        ]
      }
    },
    {
      "name": "achievementParams",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "kind",
            "type": {
              "defined": {
                "name": "achievementKind"
              }
            }
          },
          {
            "name": "target",
            "type": "pubkey"
          },
          {
            "name": "threshold",
            "type": "u64"
          },
          {
            "name": "startTime",
            "type": "i64"
          },
          {
            "name": "endTime",
            "type": "i64"
          },
          {
            "name": "maxSupply",
            "type": "u32"
          },
          {
            "name": "merkleRoot",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "name",
            "docs": [
              "English; each NFT is named \"{name} #0001\" and so on."
            ],
            "type": "string"
          },
          {
            "name": "uri",
            "docs": [
              "Off-chain JSON shared by the collection and every NFT."
            ],
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "achievementUpdate",
      "docs": [
        "What may change after creation: the rule's numbers and the claim window, never the kind,",
        "target or metadata."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "threshold",
            "type": "u64"
          },
          {
            "name": "startTime",
            "type": "i64"
          },
          {
            "name": "endTime",
            "type": "i64"
          },
          {
            "name": "maxSupply",
            "type": "u32"
          },
          {
            "name": "merkleRoot",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "enabled",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "baseFeeInfo",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "data",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "baseFeeStruct",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "baseFeeInfo",
            "type": {
              "defined": {
                "name": "baseFeeInfo"
              }
            }
          },
          {
            "name": "padding1",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "custodyAsset",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "position",
            "type": "pubkey"
          },
          {
            "name": "nftMint",
            "type": "pubkey"
          },
          {
            "name": "escapeNonce",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "principal",
            "type": "u64"
          },
          {
            "name": "liquidity",
            "type": "u128"
          }
        ]
      }
    },
    {
      "name": "custodyConfig",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "mainProgram",
            "type": "pubkey"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          },
          {
            "name": "mainAuthority",
            "docs": [
              "`[MAIN_AUTHORITY]` PDA of `main_program`, the only signer allowed on authorized instructions."
            ],
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "custodyMarket",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "mainPool",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "dammPool",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "defiPlatformConfigState",
      "docs": [
        "Accounts created before the config list was removed are 44 bytes; the trailing empty vector",
        "length is ignored on read and never written."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "addressLookupTable",
            "docs": [
              "Shared by all DeFi pools; the default pubkey means not configured."
            ],
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "defiPoolDataHeader",
      "docs": [
        "Program-owned page identity; replaces per-instruction PDA derivation on the hot path."
      ],
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "kind",
            "type": "u64"
          },
          {
            "name": "page",
            "type": "u32"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "padding",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolNodesState",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "header",
            "type": {
              "defined": {
                "name": "defiPoolDataHeader"
              }
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolRankGroupsMetaState",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "header",
            "type": {
              "defined": {
                "name": "defiPoolDataHeader"
              }
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolRankGroupsRewardState",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "header",
            "type": {
              "defined": {
                "name": "defiPoolDataHeader"
              }
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolRecordsState",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "header",
            "type": {
              "defined": {
                "name": "defiPoolDataHeader"
              }
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "bump",
            "type": "u64"
          },
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "tokenMint",
            "type": "pubkey"
          },
          {
            "name": "launchSupply",
            "type": "u64"
          },
          {
            "name": "decimals",
            "type": "u64"
          },
          {
            "name": "launchTime",
            "type": "i64"
          },
          {
            "name": "enable",
            "type": "bool"
          },
          {
            "name": "initialSupply",
            "type": "u64"
          },
          {
            "name": "monthStartSupplyQ32",
            "type": "u128"
          },
          {
            "name": "monthRewardQ32",
            "type": "u128"
          },
          {
            "name": "nextMonthTime",
            "type": "i64"
          },
          {
            "name": "minPrincipal",
            "docs": [
              "Reward threshold, re-derived from the planned release of the reserve at every emission month."
            ],
            "type": "u64"
          },
          {
            "name": "totalLiquidity",
            "type": "u128"
          },
          {
            "name": "accRewardPerPowerRank",
            "type": "u128"
          },
          {
            "name": "accRewardPerPowerTree",
            "type": "u128"
          },
          {
            "name": "lastUpdateTime",
            "type": "i64"
          },
          {
            "name": "treeNodeCount",
            "type": "u32"
          },
          {
            "name": "stakeCount",
            "type": "u32"
          },
          {
            "name": "totalRankPower",
            "type": "u64"
          },
          {
            "name": "totalTreePower",
            "type": "u64"
          },
          {
            "name": "remainingRewards",
            "type": "u64"
          },
          {
            "name": "rewardRemainderRank",
            "type": "u64"
          },
          {
            "name": "rewardRemainderTree",
            "type": "u64"
          },
          {
            "name": "rewardRemainderSplit",
            "type": "u64"
          },
          {
            "name": "rankGroupRoot",
            "type": "u32"
          },
          {
            "name": "rankGroupFreeHead",
            "type": "u32"
          },
          {
            "name": "rankGroupSlots",
            "type": "u32"
          },
          {
            "name": "custodyAuthorityBump",
            "docs": [
              "Bump of this program's custody signer PDA, stored at launch so CPIs never re-derive it."
            ],
            "type": "u8"
          },
          {
            "name": "boostSliding",
            "docs": [
              "1 once the pool rates LP boosts with the sliding 30-day threshold. Pools launched before it (0)",
              "switch on their first update, keeping the threshold then in use (see `start_sliding_boost`).",
              "Takes the first of the three bytes that were reserved here: same size and offsets."
            ],
            "type": "u8"
          },
          {
            "name": "reserved",
            "type": {
              "array": [
                "u8",
                2
              ]
            }
          },
          {
            "name": "totalPrincipal",
            "type": "u64"
          },
          {
            "name": "referenceLiquidity",
            "type": "u128"
          },
          {
            "name": "referenceTokens",
            "type": "u64"
          },
          {
            "name": "nodePageCapacity",
            "type": "u32"
          },
          {
            "name": "lpReward",
            "type": {
              "defined": {
                "name": "lpRewardPool"
              }
            }
          },
          {
            "name": "vault",
            "docs": [
              "Reward vault ATA created at launch; hot paths compare this address instead of deriving the ATA."
            ],
            "type": "pubkey"
          },
          {
            "name": "boostCoverageBps",
            "docs": [
              "LP needed for the full 2x boost, as a fraction of the principal in the LP's token side (bps).",
              "The threshold in use is `boost_reference_tokens(now)`, a sliding 30-day value; `reference_tokens`",
              "holds the part carried from the last closed month. `reference_liquidity` stays at launch."
            ],
            "type": "u32"
          },
          {
            "name": "boostSampleTokens",
            "docs": [
              "Token side of `reference_liquidity` at the price seen by the latest LP operation."
            ],
            "type": "u64"
          },
          {
            "name": "boostSampleTime",
            "type": "i64"
          },
          {
            "name": "boostMonthTokenSeconds",
            "docs": [
              "Time-weighted sum of `boost_sample_tokens` over the current emission month."
            ],
            "type": "u128"
          },
          {
            "name": "boostMonthSeconds",
            "type": "u64"
          },
          {
            "name": "lookupTable",
            "docs": [
              "The project's address lookup table (`PoolLookup`), checked and stored at launch; clients compile with it."
            ],
            "type": "pubkey"
          },
          {
            "name": "reservedTail",
            "docs": [
              "Room for later fields without a migration; zero until used. `[u64; 32]` keeps `Default` derivable."
            ],
            "type": {
              "array": [
                "u64",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "defiPoolTreeIndexState",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "header",
            "type": {
              "defined": {
                "name": "defiPoolDataHeader"
              }
            }
          }
        ]
      }
    },
    {
      "name": "defiUserState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "address",
            "type": "pubkey"
          },
          {
            "name": "stindex",
            "type": "u32"
          },
          {
            "name": "liquidity",
            "type": "u128"
          },
          {
            "name": "custodyEscapeNonce",
            "type": "u64"
          },
          {
            "name": "custodyPosition",
            "type": "pubkey"
          },
          {
            "name": "rankGroupSlot",
            "type": "u32"
          },
          {
            "name": "rankRewardDebtLe",
            "type": {
              "array": [
                "u8",
                16
              ]
            }
          },
          {
            "name": "principal",
            "type": "u64"
          },
          {
            "name": "boostBps",
            "type": "u32"
          },
          {
            "name": "rankPending",
            "type": "u64"
          },
          {
            "name": "rankRemainderQ32",
            "type": "u32"
          },
          {
            "name": "lpReward",
            "type": {
              "defined": {
                "name": "lpRewardUser"
              }
            }
          },
          {
            "name": "pool",
            "docs": [
              "Stored at creation from the PDA seeds; replaces per-instruction PDA derivation."
            ],
            "type": "pubkey"
          },
          {
            "name": "lookupTable",
            "docs": [
              "User-owned ALT for this user's claim transactions; a client hint the program never reads.",
              "Accounts created before this field were 232 bytes; `extend_legacy_account` migrates them."
            ],
            "type": "pubkey"
          },
          {
            "name": "unlockAt",
            "docs": [
              "Unix time before which principal cannot be withdrawn; 0 (or any past time) means unlocked.",
              "Set only by the owner, and only while no lock is running. Accounts created before this",
              "field were 264 bytes; `extend_legacy_account` migrates them."
            ],
            "type": "i64"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without another migration; zero until used."
            ],
            "type": {
              "array": [
                "u8",
                128
              ]
            }
          }
        ]
      }
    },
    {
      "name": "dynamicFeeStruct",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "initialized",
            "type": "u8"
          },
          {
            "name": "padding",
            "type": {
              "array": [
                "u8",
                7
              ]
            }
          },
          {
            "name": "maxVolatilityAccumulator",
            "type": "u32"
          },
          {
            "name": "variableFeeControl",
            "type": "u32"
          },
          {
            "name": "binStep",
            "type": "u16"
          },
          {
            "name": "filterPeriod",
            "type": "u16"
          },
          {
            "name": "decayPeriod",
            "type": "u16"
          },
          {
            "name": "reductionFactor",
            "type": "u16"
          },
          {
            "name": "lastUpdateTimestamp",
            "type": "u64"
          },
          {
            "name": "binStepU128",
            "type": "u128"
          },
          {
            "name": "sqrtPriceReference",
            "type": "u128"
          },
          {
            "name": "volatilityAccumulator",
            "type": "u128"
          },
          {
            "name": "volatilityReference",
            "type": "u128"
          }
        ]
      }
    },
    {
      "name": "honorAttribute",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "key",
            "type": "string"
          },
          {
            "name": "value",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "honorSettings",
      "docs": [
        "Counters that name every config address (`[seeds, id]` for id < count), so clients list",
        "achievements and roles without `getProgramAccounts`."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "achievementCount",
            "type": "u32"
          },
          {
            "name": "roleCount",
            "type": "u32"
          },
          {
            "name": "nftAuthority",
            "docs": [
              "Besides the platform administrator, the one wallet that may grant, edit and revoke role",
              "NFTs. Default pubkey means nobody else."
            ],
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without a migration."
            ],
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          }
        ]
      }
    },
    {
      "name": "innerVesting",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "cliffPoint",
            "type": "u64"
          },
          {
            "name": "periodFrequency",
            "type": "u64"
          },
          {
            "name": "cliffUnlockLiquidity",
            "type": "u128"
          },
          {
            "name": "liquidityPerPeriod",
            "type": "u128"
          },
          {
            "name": "totalReleasedLiquidity",
            "type": "u128"
          },
          {
            "name": "numberOfPeriod",
            "type": "u16"
          },
          {
            "name": "padding",
            "type": {
              "array": [
                "u8",
                14
              ]
            }
          }
        ]
      }
    },
    {
      "name": "launchEntry",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "docs": [
              "The SnapshotPool or Presale account."
            ],
            "type": "pubkey"
          },
          {
            "name": "kind",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "launchRegisteredEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "index",
            "type": "u32"
          },
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "kind",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "launchRegistry",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "count",
            "docs": [
              "Number of launches recorded; entry `count` is the next one."
            ],
            "type": "u32"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "launchpadConfig",
      "docs": [
        "Platform-wide launch settings. A snapshot pool copies the window when it is created, so a later",
        "change only affects pools created after it."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "snapshotPaymentWindow",
            "docs": [
              "Seconds a snapshot pool stays open for payment after `open_snapshot_payments`; 0 means the default."
            ],
            "type": "i64"
          },
          {
            "name": "platformMint",
            "docs": [
              "The platform token: a mint this program launched, bought back with platform LP fees by the",
              "frontend. Default pubkey until set."
            ],
            "type": "pubkey"
          },
          {
            "name": "lpAuthority",
            "docs": [
              "Besides the platform administrator, the one address that may claim platform LP fees.",
              "Default pubkey means nobody else."
            ],
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "snapshotLaunchRestricted",
            "docs": [
              "When set, only the platform administrator or the pool's creator may launch a closed",
              "snapshot pool; otherwise anyone may. Taken from the old reserved bytes, so false until set."
            ],
            "type": "bool"
          },
          {
            "name": "launchGuardSet",
            "docs": [
              "False until the administrator writes the three anti-sniping settings below; until then the",
              "DEFAULT_LAUNCH_* values apply. Taken from the old reserved bytes."
            ],
            "type": "bool"
          },
          {
            "name": "launchActivationDelay",
            "docs": [
              "Seconds a launched DAMM pool stays closed to trading, so nothing lands in the launch's block."
            ],
            "type": "u32"
          },
          {
            "name": "launchCliffFeeBps",
            "docs": [
              "Opening fee in basis points, decaying exponentially to the pool's trade fee. 0 = no decay."
            ],
            "type": "u16"
          },
          {
            "name": "launchFeeDecaySeconds",
            "docs": [
              "Seconds from opening until the fee reaches the trade fee. 0 = no decay."
            ],
            "type": "u32"
          },
          {
            "name": "swapFeeSet",
            "docs": [
              "False until the administrator sets the router swap fee; DEFAULT_SWAP_FEE_BPS applies until then."
            ],
            "type": "bool"
          },
          {
            "name": "swapFeeBps",
            "docs": [
              "Router swap fee in basis points, at most MAX_SWAP_FEE_BPS."
            ],
            "type": "u16"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later settings without resizing the account; zero until used."
            ],
            "type": {
              "array": [
                "u8",
                113
              ]
            }
          }
        ]
      }
    },
    {
      "name": "lpRewardPool",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "accumulatorLe",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "remainder",
            "type": "u128"
          }
        ]
      }
    },
    {
      "name": "lpRewardUser",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "checkpointLe",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "remainder",
            "type": "u128"
          },
          {
            "name": "pending",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "pageSelection",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "nodePages",
            "type": {
              "vec": "u32"
            }
          },
          {
            "name": "referralPages",
            "type": {
              "vec": "u32"
            }
          }
        ]
      }
    },
    {
      "name": "platformAuthorityState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "platformAuthorityUpdatedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "previousAuthority",
            "type": "pubkey"
          },
          {
            "name": "newAuthority",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "platformReferralRecord",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "referralIndex",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "platformReferralState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "currentReferralAccount",
            "type": "pubkey"
          },
          {
            "name": "feeVault",
            "type": "pubkey"
          },
          {
            "name": "referralFee",
            "type": "u64"
          },
          {
            "name": "referralAccountCapacity",
            "type": "u32"
          },
          {
            "name": "referralTotalLength",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "pool",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "poolFees",
            "type": {
              "defined": {
                "name": "poolFeesStruct"
              }
            }
          },
          {
            "name": "tokenAMint",
            "type": "pubkey"
          },
          {
            "name": "tokenBMint",
            "type": "pubkey"
          },
          {
            "name": "tokenAVault",
            "type": "pubkey"
          },
          {
            "name": "tokenBVault",
            "type": "pubkey"
          },
          {
            "name": "whitelistedVault",
            "type": "pubkey"
          },
          {
            "name": "padding0",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "liquidity",
            "type": "u128"
          },
          {
            "name": "padding1",
            "type": "u128"
          },
          {
            "name": "protocolAFee",
            "type": "u64"
          },
          {
            "name": "protocolBFee",
            "type": "u64"
          },
          {
            "name": "deadLiquidityFeeCheckpoint",
            "type": "u64"
          },
          {
            "name": "padding2",
            "type": {
              "array": [
                "u8",
                8
              ]
            }
          },
          {
            "name": "sqrtMinPrice",
            "type": "u128"
          },
          {
            "name": "sqrtMaxPrice",
            "type": "u128"
          },
          {
            "name": "sqrtPrice",
            "type": "u128"
          },
          {
            "name": "activationPoint",
            "type": "u64"
          },
          {
            "name": "activationType",
            "type": "u8"
          },
          {
            "name": "poolStatus",
            "type": "u8"
          },
          {
            "name": "tokenAFlag",
            "type": "u8"
          },
          {
            "name": "tokenBFlag",
            "type": "u8"
          },
          {
            "name": "collectFeeMode",
            "type": "u8"
          },
          {
            "name": "poolType",
            "type": "u8"
          },
          {
            "name": "feeVersion",
            "type": "u8"
          },
          {
            "name": "padding3",
            "type": "u8"
          },
          {
            "name": "feeAPerLiquidity",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "feeBPerLiquidity",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "permanentLockLiquidity",
            "type": "u128"
          },
          {
            "name": "metrics",
            "type": {
              "defined": {
                "name": "poolMetrics"
              }
            }
          },
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "tokenAAmount",
            "type": "u64"
          },
          {
            "name": "tokenBAmount",
            "type": "u64"
          },
          {
            "name": "layoutVersion",
            "type": "u8"
          },
          {
            "name": "padding4",
            "type": {
              "array": [
                "u8",
                7
              ]
            }
          },
          {
            "name": "padding5",
            "type": {
              "array": [
                "u64",
                3
              ]
            }
          },
          {
            "name": "rewardInfos",
            "type": {
              "array": [
                {
                  "defined": {
                    "name": "rewardInfo"
                  }
                },
                2
              ]
            }
          }
        ]
      }
    },
    {
      "name": "poolFeesStruct",
      "docs": [
        "Information regarding fee charges",
        "trading_fee = amount * trade_fee_numerator / denominator",
        "protocol_fee = trading_fee * protocol_fee_percentage / 100",
        "referral_fee = protocol_fee * referral_percentage / 100"
      ],
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "baseFee",
            "type": {
              "defined": {
                "name": "baseFeeStruct"
              }
            }
          },
          {
            "name": "protocolFeePercent",
            "type": "u8"
          },
          {
            "name": "padding0",
            "type": "u8"
          },
          {
            "name": "referralFeePercent",
            "type": "u8"
          },
          {
            "name": "padding1",
            "type": {
              "array": [
                "u8",
                3
              ]
            }
          },
          {
            "name": "compoundingFeeBps",
            "type": "u16"
          },
          {
            "name": "dynamicFee",
            "type": {
              "defined": {
                "name": "dynamicFeeStruct"
              }
            }
          },
          {
            "name": "initSqrtPrice",
            "type": "u128"
          }
        ]
      }
    },
    {
      "name": "poolLookup",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "lookupTable",
            "type": "pubkey"
          },
          {
            "name": "version",
            "type": "u8"
          },
          {
            "name": "count",
            "docs": [
              "Addresses written into the table, canonical ones first."
            ],
            "type": "u16"
          },
          {
            "name": "authorityBump",
            "type": "u8"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "reserved",
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          }
        ]
      }
    },
    {
      "name": "poolMetrics",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "totalLpAFee",
            "type": "u128"
          },
          {
            "name": "totalLpBFee",
            "type": "u128"
          },
          {
            "name": "totalProtocolAFee",
            "type": "u64"
          },
          {
            "name": "totalProtocolBFee",
            "type": "u64"
          },
          {
            "name": "padding0",
            "type": {
              "array": [
                "u64",
                2
              ]
            }
          },
          {
            "name": "totalPosition",
            "type": "u64"
          },
          {
            "name": "padding",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "position",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "nftMint",
            "type": "pubkey"
          },
          {
            "name": "feeAPerTokenCheckpoint",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "feeBPerTokenCheckpoint",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "feeAPending",
            "type": "u64"
          },
          {
            "name": "feeBPending",
            "type": "u64"
          },
          {
            "name": "unlockedLiquidity",
            "type": "u128"
          },
          {
            "name": "vestedLiquidity",
            "type": "u128"
          },
          {
            "name": "permanentLockedLiquidity",
            "type": "u128"
          },
          {
            "name": "metrics",
            "type": {
              "defined": {
                "name": "positionMetrics"
              }
            }
          },
          {
            "name": "rewardInfos",
            "type": {
              "array": [
                {
                  "defined": {
                    "name": "userRewardInfo"
                  }
                },
                2
              ]
            }
          },
          {
            "name": "innerVesting",
            "type": {
              "defined": {
                "name": "innerVesting"
              }
            }
          },
          {
            "name": "delegatePermission",
            "type": "u32"
          },
          {
            "name": "padding",
            "type": {
              "array": [
                "u8",
                12
              ]
            }
          }
        ]
      }
    },
    {
      "name": "positionMetrics",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "totalClaimedAFee",
            "type": "u64"
          },
          {
            "name": "totalClaimedBFee",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "presale",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "totalSupply",
            "type": "u64"
          },
          {
            "name": "priceLamports",
            "type": "u64"
          },
          {
            "name": "totalLots",
            "type": "u64"
          },
          {
            "name": "soldLots",
            "type": "u64"
          },
          {
            "name": "sqrtPrice",
            "type": "u128"
          },
          {
            "name": "liquidity",
            "type": "u128"
          },
          {
            "name": "position",
            "type": "pubkey"
          },
          {
            "name": "nftMint",
            "type": "pubkey"
          },
          {
            "name": "launched",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "vaultBump",
            "type": "u8"
          },
          {
            "name": "tradeFeeBps",
            "type": "u16"
          }
        ]
      }
    },
    {
      "name": "presaleParams",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "totalSupply",
            "type": "u64"
          },
          {
            "name": "priceLamports",
            "type": "u64"
          },
          {
            "name": "totalLots",
            "type": "u64"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "symbol",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "tradeFeeBps",
            "docs": [
              "DAMM base fee in basis points; applies to both trade directions. 500 = 5%."
            ],
            "type": "u16"
          }
        ]
      }
    },
    {
      "name": "presaleReceipt",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "lots",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "referralAccountCapacityExpandedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "previousCapacity",
            "type": "u32"
          },
          {
            "name": "capacity",
            "type": "u32"
          },
          {
            "name": "referralTotalLength",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "rewardInfo",
      "docs": [
        "Stores the state relevant for tracking liquidity mining rewards"
      ],
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "initialized",
            "type": "u8"
          },
          {
            "name": "rewardTokenFlag",
            "type": "u8"
          },
          {
            "name": "padding0",
            "type": {
              "array": [
                "u8",
                6
              ]
            }
          },
          {
            "name": "deadLiquidityRewardCheckpoint",
            "type": "u64"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "funder",
            "type": "pubkey"
          },
          {
            "name": "rewardDuration",
            "type": "u64"
          },
          {
            "name": "rewardDurationEnd",
            "type": "u64"
          },
          {
            "name": "rewardRate",
            "type": "u128"
          },
          {
            "name": "rewardPerTokenStored",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "lastUpdateTime",
            "type": "u64"
          },
          {
            "name": "cumulativeSecondsWithEmptyLiquidityReward",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "role",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u32"
          },
          {
            "name": "issued",
            "docs": [
              "Grants so far; also the number of the latest NFT."
            ],
            "type": "u32"
          },
          {
            "name": "enabled",
            "docs": [
              "Only blocks new grants; holders can still be updated or revoked."
            ],
            "type": "bool"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "collection",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without a migration."
            ],
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          }
        ]
      }
    },
    {
      "name": "roleGrantedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "role",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "asset",
            "type": "pubkey"
          },
          {
            "name": "number",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "roleHolderUpdatedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "role",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "asset",
            "type": "pubkey"
          },
          {
            "name": "active",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "routerSwapEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "inputMint",
            "type": "pubkey"
          },
          {
            "name": "outputMint",
            "type": "pubkey"
          },
          {
            "name": "amountIn",
            "docs": [
              "Including the fee when it was taken from the input."
            ],
            "type": "u64"
          },
          {
            "name": "amountOut",
            "docs": [
              "What reached the user's output account, after the fee when it was taken from the output."
            ],
            "type": "u64"
          },
          {
            "name": "fee",
            "docs": [
              "Charged in `fee_mint`; zero when neither side is a fee token."
            ],
            "type": "u64"
          },
          {
            "name": "feeMint",
            "type": "pubkey"
          },
          {
            "name": "hops",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "snapshotAccountsReclaimedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "admin",
            "docs": [
              "The administrator or LP authority that signed and received the rent."
            ],
            "type": "pubkey"
          },
          {
            "name": "lamports",
            "docs": [
              "Rent returned to the signer from the quota, receipt and transfer log together."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotBuybackEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "caller",
            "type": "pubkey"
          },
          {
            "name": "round",
            "docs": [
              "1-based; the last round is SNAPSHOT_BUYBACK_ROUNDS."
            ],
            "type": "u8"
          },
          {
            "name": "lamports",
            "type": "u64"
          },
          {
            "name": "burnedTokens",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotClaimedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "tokenAmount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotLaunchedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "dammPool",
            "type": "pubkey"
          },
          {
            "name": "position",
            "type": "pubkey"
          },
          {
            "name": "paidTokenAmount",
            "type": "u64"
          },
          {
            "name": "paidLamports",
            "type": "u64"
          },
          {
            "name": "burned",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotLpFeesClaimedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "tokenAmount",
            "docs": [
              "Project tokens collected into the claimer's account. Same position as the former",
              "`burned_tokens`, so older events decode unchanged."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotPaidEvent",
      "docs": [
        "Receipts outlive redemption, so account state is authoritative; these events are for indexers."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "tokenAmount",
            "type": "u64"
          },
          {
            "name": "lamports",
            "type": "u64"
          },
          {
            "name": "paidTokenAmount",
            "type": "u64"
          },
          {
            "name": "paidLamports",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotPool",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "pubkey"
          },
          {
            "name": "creator",
            "docs": [
              "Sets the list, opens payments and grants airdrops."
            ],
            "type": "pubkey"
          },
          {
            "name": "mint",
            "docs": [
              "Derived at creation, created at launch; never needs a signature."
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "symbol",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "quoteTokenAmount",
            "type": "u64"
          },
          {
            "name": "quoteLamports",
            "type": "u64"
          },
          {
            "name": "tradeFeeBps",
            "type": "u16"
          },
          {
            "name": "merkleRoot",
            "docs": [
              "All zeroes means no list has been submitted yet."
            ],
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "entryCount",
            "type": "u32"
          },
          {
            "name": "snapshotUri",
            "type": "string"
          },
          {
            "name": "paymentDeadline",
            "docs": [
              "Zero means payments were never opened."
            ],
            "type": "i64"
          },
          {
            "name": "paidTokenAmount",
            "docs": [
              "Historical total; claiming never reduces it."
            ],
            "type": "u64"
          },
          {
            "name": "paidLamports",
            "docs": [
              "Real subscription proceeds only; outside donations are excluded."
            ],
            "type": "u64"
          },
          {
            "name": "lpLamports",
            "docs": [
              "The share of the proceeds held by the vault for liquidity; the rest went to the treasury."
            ],
            "type": "u64"
          },
          {
            "name": "airdroppedTokenAmount",
            "docs": [
              "Historical total granted by the administrator; claiming never reduces it."
            ],
            "type": "u64"
          },
          {
            "name": "sqrtPrice",
            "type": "u128"
          },
          {
            "name": "liquidity",
            "type": "u128"
          },
          {
            "name": "position",
            "type": "pubkey"
          },
          {
            "name": "nftMint",
            "type": "pubkey"
          },
          {
            "name": "launched",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "vaultBump",
            "type": "u8"
          },
          {
            "name": "treasuryBump",
            "type": "u8"
          },
          {
            "name": "buybackUnit",
            "docs": [
              "Lamports per buyback round, fixed at launch as 1/SNAPSHOT_BUYBACK_ROUNDS of the treasury."
            ],
            "type": "u64"
          },
          {
            "name": "buybackRounds",
            "type": "u8"
          },
          {
            "name": "lastBuybackAt",
            "type": "i64"
          },
          {
            "name": "airdropEnabled",
            "docs": [
              "Fixed at creation. Off: no airdrops, every lamport paid becomes liquidity, and the liquidity",
              "side shrinks with the sale so the opening price stays the subscription price."
            ],
            "type": "bool"
          },
          {
            "name": "paymentWindow",
            "docs": [
              "Seconds payments stay open, copied from the platform settings at creation so a later change",
              "never moves an existing pool's deadline."
            ],
            "type": "i64"
          },
          {
            "name": "launchWhenFull",
            "docs": [
              "Fixed at creation. On: selling the whole allocation closes payments at once, so the pool can",
              "launch before the deadline. Off (the default): it always waits for the deadline."
            ],
            "type": "bool"
          },
          {
            "name": "burnedAmount",
            "docs": [
              "Tokens burned by `burn_unclaimed_snapshot_pool`; zero until then."
            ],
            "type": "u64"
          },
          {
            "name": "burnedAt",
            "docs": [
              "When the unclaimed tokens were burned; zero means never. Tells a burned vault apart from one",
              "that every holder emptied by claiming."
            ],
            "type": "i64"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without another resize."
            ],
            "type": {
              "array": [
                "u8",
                128
              ]
            }
          }
        ]
      }
    },
    {
      "name": "snapshotPoolBurnedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "docs": [
              "Unclaimed tokens burned from the vault."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotPoolParams",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "docs": [
              "Caller-generated pool identity; only ever used as a seed, never as a signer."
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "symbol",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "quoteTokenAmount",
            "docs": [
              "Atomic token units priced at `quote_lamports`."
            ],
            "type": "u64"
          },
          {
            "name": "quoteLamports",
            "type": "u64"
          },
          {
            "name": "tradeFeeBps",
            "type": "u16"
          },
          {
            "name": "airdropEnabled",
            "docs": [
              "Off: no airdrops, all proceeds become liquidity and no buyback treasury is kept."
            ],
            "type": "bool"
          },
          {
            "name": "launchWhenFull",
            "docs": [
              "On: a sold-out pool may launch before the deadline. Off: it waits for the deadline."
            ],
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "snapshotPoolResizedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "admin",
            "docs": [
              "The administrator or LP authority that signed and paid the extra rent."
            ],
            "type": "pubkey"
          },
          {
            "name": "oldSize",
            "type": "u32"
          },
          {
            "name": "newSize",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "snapshotQuota",
      "docs": [
        "The spendable balance, fed by payment, airdrop and incoming transfers."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "docs": [
              "Redundant with the seeds; lets one memcmp enumerate a pool's holders."
            ],
            "type": "pubkey"
          },
          {
            "name": "owner",
            "docs": [
              "Redundant with the seeds; lets an enumerated account name its holder."
            ],
            "type": "pubkey"
          },
          {
            "name": "available",
            "docs": [
              "What this wallet can still transfer away or redeem."
            ],
            "type": "u64"
          },
          {
            "name": "redeemed",
            "docs": [
              "Zero until redemption, afterwards the redeemed amount."
            ],
            "type": "u64"
          },
          {
            "name": "locked",
            "docs": [
              "Set by the administrator: blocks transfers out and redemption, never transfers in."
            ],
            "type": "bool"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without a migration."
            ],
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "snapshotQuotaAirdroppedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "to",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "toAvailable",
            "type": "u64"
          },
          {
            "name": "airdroppedTokenAmount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotQuotaLockedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "locked",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "snapshotQuotaTransferredEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "from",
            "type": "pubkey"
          },
          {
            "name": "to",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "fromAvailable",
            "type": "u64"
          },
          {
            "name": "toAvailable",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "snapshotReceipt",
      "docs": [
        "The subscription record, written once by `pay`. `purchased` is history: the spendable balance",
        "lives in `SnapshotQuota`."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "purchased",
            "type": "u64"
          },
          {
            "name": "reserved",
            "docs": [
              "Room for later fields without a migration."
            ],
            "type": {
              "array": [
                "u8",
                64
              ]
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "snapshotUnclaimedAccountsClosedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "admin",
            "docs": [
              "The administrator or LP authority that signed and received the rent."
            ],
            "type": "pubkey"
          },
          {
            "name": "available",
            "docs": [
              "The quota's unclaimed balance when it was closed; the only record left of it."
            ],
            "type": "u64"
          },
          {
            "name": "redeemed",
            "type": "u64"
          },
          {
            "name": "lamports",
            "docs": [
              "Rent returned to the signer from the quota, receipt and transfer log together."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "stakeLockedEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "unlockAt",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "swapFeeWithdrawnEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "signer",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "swapHop",
      "docs": [
        "One hop and the pool accounts it reads from `remaining_accounts`, in this order:",
        "- DammV2: pool, pool_authority, vault_a, vault_b, mint_a, mint_b, event_authority, program",
        "- Dlmm: lb_pair, bitmap_extension (or the program id for none), reserve_x, reserve_y, mint_x, mint_y, oracle,",
        "event_authority, memo, program, then `bin_arrays` bin arrays",
        "- Whirlpool: whirlpool, mint_a, mint_b, vault_a, vault_b, tick_array_0..2, oracle, program",
        "- RaydiumClmm: pool, amm_config, mint_0, mint_1, vault_0, vault_1, observation, bitmap_extension (or the program",
        "id for none), program, then `tick_arrays` tick arrays",
        "- RaydiumCpmm: pool, authority, amm_config, mint_0, mint_1, vault_0, vault_1, observation, program"
      ],
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "dammV2"
          },
          {
            "name": "dlmm",
            "fields": [
              {
                "name": "binArrays",
                "type": "u8"
              }
            ]
          },
          {
            "name": "whirlpool"
          },
          {
            "name": "raydiumClmm",
            "fields": [
              {
                "name": "tickArrays",
                "type": "u8"
              }
            ]
          },
          {
            "name": "raydiumCpmm"
          }
        ]
      }
    },
    {
      "name": "userReferEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "referral",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "userReferralIndexState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "userReferralState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "type": "i64"
          },
          {
            "name": "selfIndex",
            "type": "u32"
          },
          {
            "name": "referral",
            "type": "pubkey"
          },
          {
            "name": "referralIndex",
            "type": "u32"
          },
          {
            "name": "refereeCount",
            "type": "u32"
          },
          {
            "name": "reserved",
            "docs": [
              "Accounts created before this field were 96 bytes; `extend_legacy_account` migrates them."
            ],
            "type": {
              "array": [
                "u8",
                256
              ]
            }
          }
        ]
      }
    },
    {
      "name": "userRewardInfo",
      "serialization": "bytemuck",
      "repr": {
        "kind": "c"
      },
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "rewardPerTokenCheckpoint",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "rewardPendings",
            "type": "u64"
          },
          {
            "name": "totalClaimedRewards",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "zapRoute",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "direct"
          },
          {
            "name": "dammV2"
          },
          {
            "name": "dlmm",
            "fields": [
              {
                "name": "binArrays",
                "type": "u8"
              }
            ]
          },
          {
            "name": "whirlpool"
          },
          {
            "name": "raydiumClmm",
            "fields": [
              {
                "name": "tickArrays",
                "type": "u8"
              }
            ]
          },
          {
            "name": "raydiumCpmm"
          }
        ]
      }
    }
  ]
};
