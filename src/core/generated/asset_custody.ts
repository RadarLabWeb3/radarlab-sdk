/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/asset_custody.json`.
 */
export type AssetCustody = {
  "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav",
  "metadata": {
    "name": "assetCustody",
    "version": "0.1.0",
    "spec": "0.1.0"
  },
  "instructions": [
    {
      "name": "addLp",
      "discriminator": [
        47,
        179,
        196,
        101,
        38,
        83,
        191,
        90
      ],
      "accounts": [
        {
          "name": "authorized",
          "accounts": [
            {
              "name": "config",
              "writable": true
            },
            {
              "name": "mainAuthority",
              "signer": true
            },
            {
              "name": "lp",
              "accounts": [
                {
                  "name": "user",
                  "writable": true,
                  "signer": true,
                  "relations": [
                    "asset"
                  ]
                },
                {
                  "name": "market",
                  "relations": [
                    "asset"
                  ]
                },
                {
                  "name": "asset",
                  "writable": true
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
            }
          ]
        },
        {
          "name": "tokenAProgram"
        },
        {
          "name": "tokenBProgram"
        },
        {
          "name": "bufferA",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  112,
                  95,
                  98,
                  117,
                  102,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "authorized.lp.asset",
                "account": "modifyLp"
              },
              {
                "kind": "account",
                "path": "authorized.lp.mint_a",
                "account": "modifyLp"
              }
            ]
          }
        },
        {
          "name": "bufferB",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  112,
                  95,
                  98,
                  117,
                  102,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "authorized.lp.asset",
                "account": "modifyLp"
              },
              {
                "kind": "account",
                "path": "authorized.lp.mint_b",
                "account": "modifyLp"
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
        }
      ]
    },
    {
      "name": "claimLpFees",
      "discriminator": [
        72,
        86,
        212,
        142,
        60,
        38,
        74,
        75
      ],
      "accounts": [
        {
          "name": "authorized",
          "accounts": [
            {
              "name": "config",
              "writable": true
            },
            {
              "name": "mainAuthority",
              "signer": true
            },
            {
              "name": "lp",
              "accounts": [
                {
                  "name": "user",
                  "writable": true,
                  "signer": true,
                  "relations": [
                    "asset"
                  ]
                },
                {
                  "name": "market",
                  "relations": [
                    "asset"
                  ]
                },
                {
                  "name": "asset",
                  "writable": true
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
            }
          ]
        },
        {
          "name": "burnMint",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "crankReserve",
      "discriminator": [
        99,
        176,
        159,
        41,
        63,
        42,
        6,
        148
      ],
      "accounts": [
        {
          "name": "reserve",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "createLp",
      "discriminator": [
        77,
        179,
        96,
        15,
        94,
        26,
        44,
        221
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "config"
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "market"
        },
        {
          "name": "asset",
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
                  97,
                  115,
                  115,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "market"
              },
              {
                "kind": "account",
                "path": "user"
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
      "name": "depositPrincipal",
      "discriminator": [
        228,
        244,
        95,
        1,
        191,
        34,
        199,
        237
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "market"
        },
        {
          "name": "asset",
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
                  97,
                  115,
                  115,
                  101,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "market"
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
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  114,
                  105,
                  110,
                  99,
                  105,
                  112,
                  97,
                  108,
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
                "path": "asset"
              }
            ]
          }
        },
        {
          "name": "userToken",
          "writable": true
        },
        {
          "name": "tokenProgram"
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
      "name": "escapeLp",
      "discriminator": [
        48,
        152,
        107,
        173,
        160,
        249,
        87,
        91
      ],
      "accounts": [
        {
          "name": "config"
        },
        {
          "name": "lp",
          "accounts": [
            {
              "name": "user",
              "writable": true,
              "signer": true,
              "relations": [
                "asset"
              ]
            },
            {
              "name": "market",
              "relations": [
                "asset"
              ]
            },
            {
              "name": "asset",
              "writable": true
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
        }
      ],
      "args": [
        {
          "name": "minA",
          "type": "u64"
        },
        {
          "name": "minB",
          "type": "u64"
        }
      ]
    },
    {
      "name": "escapePrincipal",
      "discriminator": [
        10,
        116,
        116,
        118,
        23,
        5,
        236,
        31
      ],
      "accounts": [
        {
          "name": "config"
        },
        {
          "name": "principal",
          "accounts": [
            {
              "name": "user",
              "signer": true,
              "relations": [
                "asset"
              ]
            },
            {
              "name": "market",
              "relations": [
                "asset"
              ]
            },
            {
              "name": "asset",
              "writable": true
            },
            {
              "name": "mint"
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
                      105,
                      110,
                      99,
                      105,
                      112,
                      97,
                      108,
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
                    "path": "asset"
                  }
                ]
              }
            },
            {
              "name": "userToken",
              "writable": true
            },
            {
              "name": "tokenProgram"
            }
          ]
        }
      ],
      "args": []
    },
    {
      "name": "fundReserve",
      "discriminator": [
        17,
        82,
        71,
        222,
        117,
        210,
        58,
        12
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "config"
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "market"
        },
        {
          "name": "reserve",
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
                  114,
                  101,
                  115,
                  101,
                  114,
                  118,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  115,
                  101,
                  114,
                  118,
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
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "sourceAuthority",
          "signer": true
        },
        {
          "name": "source",
          "writable": true
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "initialSupply",
          "type": "u64"
        },
        {
          "name": "launchSupply",
          "type": "u64"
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
          "name": "config",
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
          "name": "custodyProgram",
          "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
        },
        {
          "name": "programData"
        },
        {
          "name": "mainProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "placeholder",
      "docs": [
        "Reserved slot: does nothing; first added to rehearse a multisig upgrade."
      ],
      "discriminator": [
        223,
        217,
        100,
        222,
        13,
        254,
        251,
        247
      ],
      "accounts": [
        {
          "name": "unused"
        }
      ],
      "args": []
    },
    {
      "name": "registerPool",
      "discriminator": [
        85,
        229,
        114,
        47,
        75,
        145,
        166,
        100
      ],
      "accounts": [
        {
          "name": "payer",
          "writable": true,
          "signer": true
        },
        {
          "name": "config"
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "mainPool"
        },
        {
          "name": "market",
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
                "path": "mainPool"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "dammPool"
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "removeLp",
      "discriminator": [
        146,
        238,
        206,
        129,
        77,
        52,
        19,
        13
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "lp",
          "accounts": [
            {
              "name": "user",
              "writable": true,
              "signer": true,
              "relations": [
                "asset"
              ]
            },
            {
              "name": "market",
              "relations": [
                "asset"
              ]
            },
            {
              "name": "asset",
              "writable": true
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
        }
      ]
    },
    {
      "name": "renew",
      "discriminator": [
        43,
        239,
        15,
        46,
        27,
        7,
        163,
        73
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true
        },
        {
          "name": "mainAuthority",
          "signer": true
        }
      ],
      "args": []
    },
    {
      "name": "setReservePaused",
      "discriminator": [
        162,
        160,
        90,
        48,
        244,
        36,
        210,
        252
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "custodyProgram",
          "address": "DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav"
        },
        {
          "name": "programData"
        },
        {
          "name": "reserve",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "paused",
          "type": "bool"
        }
      ]
    },
    {
      "name": "withdrawPrincipal",
      "discriminator": [
        6,
        59,
        175,
        16,
        210,
        146,
        119,
        63
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "principal",
          "accounts": [
            {
              "name": "user",
              "signer": true,
              "relations": [
                "asset"
              ]
            },
            {
              "name": "market",
              "relations": [
                "asset"
              ]
            },
            {
              "name": "asset",
              "writable": true
            },
            {
              "name": "mint"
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
                      105,
                      110,
                      99,
                      105,
                      112,
                      97,
                      108,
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
                    "path": "asset"
                  }
                ]
              }
            },
            {
              "name": "userToken",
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
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "withdrawReward",
      "discriminator": [
        191,
        187,
        176,
        137,
        9,
        25,
        187,
        244
      ],
      "accounts": [
        {
          "name": "config"
        },
        {
          "name": "mainAuthority",
          "signer": true
        },
        {
          "name": "market",
          "relations": [
            "reserve"
          ]
        },
        {
          "name": "reserve",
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
                  114,
                  101,
                  115,
                  101,
                  114,
                  118,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  115,
                  101,
                  114,
                  118,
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
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "recipient",
          "writable": true
        },
        {
          "name": "tokenProgram"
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
      "name": "custodyReserve",
      "discriminator": [
        80,
        238,
        189,
        30,
        143,
        197,
        204,
        160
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
    }
  ],
  "events": [
    {
      "name": "escaped",
      "discriminator": [
        240,
        228,
        7,
        62,
        216,
        121,
        108,
        82
      ]
    },
    {
      "name": "principalEscaped",
      "discriminator": [
        60,
        132,
        229,
        54,
        124,
        235,
        147,
        120
      ]
    },
    {
      "name": "reserveFunded",
      "discriminator": [
        15,
        45,
        175,
        239,
        65,
        137,
        203,
        230
      ]
    },
    {
      "name": "reservePauseChanged",
      "discriminator": [
        142,
        8,
        66,
        149,
        166,
        124,
        112,
        153
      ]
    },
    {
      "name": "reserveWithdrawn",
      "discriminator": [
        186,
        11,
        109,
        7,
        117,
        246,
        188,
        249
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidAsset",
      "msg": "Invalid asset identity or transfer"
    },
    {
      "code": 6001,
      "name": "arithmetic",
      "msg": "Arithmetic overflow"
    },
    {
      "code": 6002,
      "name": "zeroAmount",
      "msg": "Amount must be positive"
    },
    {
      "code": 6003,
      "name": "notExpired",
      "msg": "The global custody lease has not expired"
    },
    {
      "code": 6004,
      "name": "unsupportedPool",
      "msg": "Unsupported DAMM pool or mint pair"
    },
    {
      "code": 6005,
      "name": "invalidPosition",
      "msg": "Invalid LP position or NFT ownership"
    },
    {
      "code": 6006,
      "name": "unsupportedMint",
      "msg": "Unsupported token mint configuration"
    },
    {
      "code": 6007,
      "name": "reservePaused",
      "msg": "Reward withdrawals from this reserve are paused"
    },
    {
      "code": 6008,
      "name": "reserveCapExceeded",
      "msg": "The emission schedule has not released that much of the reserve"
    },
    {
      "code": 6009,
      "name": "reserveNeedsCrank",
      "msg": "The reserve schedule is more than 64 months behind; crank it first"
    },
    {
      "code": 6010,
      "name": "reserveInvalidSupply",
      "msg": "Reserve supply parameters do not match the mint"
    }
  ],
  "types": [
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
      "name": "custodyReserve",
      "docs": [
        "Mining reserve of one market. Funded once at launch; the main program can only draw what the",
        "emission schedule has released, and the custody upgrade authority can pause it."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "emission",
            "docs": [
              "Parameters fixed at funding plus the month cursor."
            ],
            "type": {
              "defined": {
                "name": "emission"
              }
            }
          },
          {
            "name": "deposited",
            "type": "u64"
          },
          {
            "name": "withdrawn",
            "type": "u64"
          },
          {
            "name": "paused",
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
      "name": "emission",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "initialSupply",
            "docs": [
              "Pre-burn supply the schedule is a fraction of."
            ],
            "type": "u64"
          },
          {
            "name": "launchSupply",
            "docs": [
              "Mining reserve; `initial_supply - launch_supply` is the circulation at launch."
            ],
            "type": "u64"
          },
          {
            "name": "launchTime",
            "type": "i64"
          },
          {
            "name": "nextMonthTime",
            "type": "i64"
          },
          {
            "name": "monthStartSupplyQ32",
            "docs": [
              "Planned gross release at the start of the current month, including launch circulation (Q32)."
            ],
            "type": "u128"
          },
          {
            "name": "monthRewardQ32",
            "type": "u128"
          }
        ]
      }
    },
    {
      "name": "escaped",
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
            "name": "liquidity",
            "type": "u128"
          },
          {
            "name": "nonce",
            "type": "u64"
          },
          {
            "name": "timestamp",
            "type": "i64"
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
      "name": "principalEscaped",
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
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "nonce",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "reserveFunded",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "initialSupply",
            "type": "u64"
          },
          {
            "name": "launchSupply",
            "type": "u64"
          },
          {
            "name": "launchTime",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "reservePauseChanged",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "paused",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "reserveWithdrawn",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "withdrawn",
            "type": "u64"
          },
          {
            "name": "available",
            "docs": [
              "What the schedule still allows after this withdrawal."
            ],
            "type": "u64"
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
    }
  ]
};
