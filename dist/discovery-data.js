window.MAPSDiscoveryData={
  "categories": [
    [
      "Moving Average Analysis",
      "Price position and moving average crossovers",
      "trend",
      [
        [
          "Divergence (Overweight)",
          "High disparity from the moving average."
        ],
        [
          "Divergence (Underweight)",
          "Low disparity from the moving average."
        ],
        [
          "Golden Cross (5 MA)",
          "Bullish crossover involving MA5."
        ],
        [
          "Golden Cross (20 MA)",
          "Bullish crossover involving MA20."
        ],
        [
          "Dead Cross (5 MA)",
          "Bearish crossover involving MA5."
        ],
        [
          "Dead Cross (20 MA)",
          "Bearish crossover involving MA20."
        ],
        [
          "Breakout Golden Cross",
          "Breakout associated with a golden cross."
        ]
      ]
    ],
    [
      "Chase Limit High/Low",
      "Stocks near upper and lower price limits",
      "limit",
      [
        [
          "Near Limit High",
          "Price approaching the upper limit."
        ],
        [
          "Near Limit Low",
          "Price approaching the lower limit."
        ],
        [
          "Maintain Strength after Limit High",
          "Price strength after reaching the upper limit."
        ],
        [
          "Maintain Weakness after Limit Low",
          "Price weakness after reaching the lower limit."
        ],
        [
          "Go to after Consecutive Limit High",
          "Conditions after consecutive upper limits."
        ],
        [
          "Go to after Consecutive Limit Low",
          "Conditions after consecutive lower limits."
        ]
      ]
    ],
    [
      "Trend Analysis",
      "Bullish trends and consolidation phases",
      "sideways",
      [
        [
          "Consolidation After Daily Flying (Open)",
          "Consolidation after a rise relative to the open."
        ],
        [
          "Consolidation After Daily Flying (Last)",
          "Consolidation after a rise relative to the last price."
        ],
        [
          "Bullish Candle",
          "Stocks with a bullish candle."
        ],
        [
          "Sideway on Bullish (1 Hour)",
          "Bullish consolidation on a one-hour interval."
        ],
        [
          "Sideway (5 Days)",
          "Sideways movement over five days."
        ],
        [
          "Bullish Candle Trend (5 Days)",
          "Bullish candle trend over five days."
        ],
        [
          "Bullish Candle Trend (20 Days)",
          "Bullish candle trend over 20 days."
        ]
      ]
    ],
    [
      "Bid/Offer Volume",
      "Comparison of buy and sell order queues",
      "bid",
      [
        [
          "Best Bid Ratio (Up)",
          "Rising bid ratio."
        ],
        [
          "Best Offer Ratio (Up)",
          "Rising offer ratio."
        ],
        [
          "Best Bid Ratio (Down)",
          "Falling bid ratio."
        ],
        [
          "Best Offer Ratio (Down)",
          "Falling offer ratio."
        ],
        [
          "Bid/Offer Gap",
          "Gap between bid and offer."
        ]
      ]
    ],
    [
      "Volatility of Price",
      "Stock price momentum and changes",
      "price",
      [
        [
          "Gainer % (Today)",
          "Price percentage gain today."
        ],
        [
          "Loser % (Today)",
          "Price percentage decline today."
        ],
        [
          "Top Volatility Today (Up)",
          "Upward movement ranked by volatility."
        ],
        [
          "Top Volatility Today (Down)",
          "Downward movement ranked by volatility."
        ],
        [
          "Top Buy Strength",
          "Buying strength based on the existing indicator."
        ],
        [
          "Top Sell Strength",
          "Selling strength based on the existing indicator."
        ],
        [
          "Top Opening Range (Up)",
          "Upward movement based on the opening range."
        ],
        [
          "Yearly High Breakout",
          "Compare the current range with the previous trading-year range."
        ],
        [
          "Yearly Low Breakout",
          "Compare the current range with the previous trading-year range."
        ],
        [
          "Gainer by Date % (5 Days)",
          "Percentage gain over five days."
        ],
        [
          "Gainer by Date % (20 Days)",
          "Percentage gain over 20 days."
        ],
        [
          "Gainer by Date % (60 Days)",
          "Percentage gain over 60 days."
        ]
      ]
    ],
    [
      "Volatility of Volume",
      "Volume activity, value, and changes",
      "volume",
      [
        [
          "Top Volume (Best)",
          "Ranked by trading volume."
        ],
        [
          "Top Value (Best)",
          "Ranked by trading value."
        ],
        [
          "Volume Surge Increase",
          "Volume above the selected average by the minimum change."
        ],
        [
          "Volume Surge Decrease",
          "Volume below the selected average by the minimum change."
        ],
        [
          "Top Accumulative Volume (Today)",
          "Accumulated trading volume today."
        ],
        [
          "Top Accumulative Value (Today)",
          "Accumulated trading value today."
        ],
        [
          "Volume Increase vs Previous Day",
          "Volume above the preceding bar by the minimum change."
        ],
        [
          "Volume Decrease vs Previous Day",
          "Volume below the preceding bar by the minimum change."
        ]
      ]
    ],
    [
      "Time Period",
      "Price gaps at market open",
      "gap",
      [
        [
          "Gap Up",
          "Opening price gap up."
        ],
        [
          "Gap Down",
          "Opening price gap down."
        ]
      ]
    ],
    [
      "Foreigner/Dealer",
      "Net trades by foreign brokers",
      "foreign",
      [
        [
          "Net Buy Transaction of Foreign Broker",
          "Net buying by foreign brokers."
        ],
        [
          "Net Sell Transaction of Foreign Broker",
          "Net selling by foreign brokers."
        ],
        ["Net Buy by Selected Broker", "Rank net buyers by the selected broker's transaction value."],
        ["Net Sell by Selected Broker", "Rank net sellers by the selected broker's transaction value."]
      ]
    ],
    [
      "Custom",
      "Combine conditions to match your strategy",
      "filter",
      []
    ]
  ],
  "candles": [
    {"name":"Hammer","bars":[[22,40,1,5,38]]},
    {"name":"Inverted Hammer","bars":[[57,76,1,39,5]]},
    {"name":"Long-Legged Doji","bars":[[48,50,1,36,36]]},
    {"name":"Bullish Marubozu","bars":[[10,91,1,0,0]]},
    {"name":"Three White Soldiers","bars":[[52,83,1],[34,66,1],[16,48,1]]},
    {"name":"Three Black Crows","bars":[[16,48,0],[34,66,0],[52,83,0]]},
    {
      "name": "Doji",
      "bars": [
        [
          48,
          50,
          1
        ]
      ]
    },
    {
      "name": "Bullish Harami",
      "bars": [
        [
          15,
          78,
          0
        ],
        [
          38,
          63,
          1
        ]
      ]
    },
    {
      "name": "Bearish Harami",
      "bars": [
        [
          20,
          78,
          1
        ],
        [
          31,
          57,
          0
        ]
      ]
    },
    {
      "name": "Bullish Engulfing",
      "bars": [
        [
          36,
          64,
          0
        ],
        [
          15,
          82,
          1
        ]
      ]
    },
    {
      "name": "Bearish Engulfing",
      "bars": [
        [
          38,
          64,
          1
        ],
        [
          18,
          84,
          0
        ]
      ]
    },
    {
      "name": "Morning Star",
      "bars": [
        [
          14,
          69,
          0
        ],
        [
          68,
          75,
          1
        ],
        [
          21,
          72,
          1
        ]
      ]
    },
    {
      "name": "Evening Star",
      "bars": [
        [
          31,
          77,
          1
        ],
        [
          18,
          24,
          0
        ],
        [
          22,
          75,
          0
        ]
      ]
    },
    {
      "name": "Three Inside Up",
      "bars": [
        [
          19,
          77,
          0
        ],
        [
          51,
          65,
          1
        ],
        [
          25,
          72,
          1
        ]
      ]
    },
    {
      "name": "Three Inside Down",
      "bars": [
        [
          20,
          77,
          1
        ],
        [
          34,
          53,
          0
        ],
        [
          46,
          83,
          0
        ]
      ]
    },
    {
      "name": "Three Outside Up",
      "bars": [
        [
          36,
          67,
          0
        ],
        [
          13,
          79,
          1
        ],
        [
          24,
          72,
          1
        ]
      ]
    },
    {
      "name": "Hanging Man",
      "bars": [
        [
          13,
          32,
          1
        ]
      ]
    },
    {
      "name": "Shooting Star",
      "bars": [
        [
          62,
          78,
          0
        ]
      ]
    },
    {
      "name": "Bullish Belt Hold",
      "bars": [
        [
          16,
          83,
          1
        ]
      ]
    },
    {
      "name": "Long White Body",
      "bars": [
        [
          11,
          87,
          1
        ]
      ]
    },
    {
      "name": "Long Black Body",
      "bars": [
        [
          11,
          87,
          0
        ]
      ]
    }
  ],
  "graphics": [
    {"name":"Rounded Bottom","points":"5,18 24,45 42,62 60,69 81,69 104,56 137,15"},
    {"name":"Inverse Head and Shoulders","points":"5,12 25,39 42,24 62,70 85,28 104,44 137,10"},
    {"name":"Continuation of Fall","points":"5,12 30,23 54,29 78,46 105,58 137,70"},
    {"name":"Flat Range","points":"5,57 27,25 49,57 71,25 93,57 115,25 137,57"},
    {"name":"Pullback in Uptrend","points":"5,73 36,45 58,27 83,49 107,28 137,9"},
    {"name":"Rally in Downtrend","points":"5,9 35,34 55,50 79,31 107,50 137,73"},
    {
      "name": "Double Top",
      "points": "5,68 22,42 42,22 60,20 76,38 93,19 112,22 137,67"
    },
    {
      "name": "Double Bottom",
      "points": "5,15 29,59 48,70 67,51 82,64 103,69 133,19"
    },
    {
      "name": "Head and Shoulders",
      "points": "5,69 25,43 40,56 62,12 83,54 105,39 133,69"
    },
    {
      "name": "Ascending Triangle",
      "points": "5,72 25,25 42,55 61,24 78,45 98,23 120,24 137,12"
    },
    {
      "name": "Descending Triangle",
      "points": "5,10 28,40 45,68 64,41 82,66 103,32 118,65 137,70"
    },
    {
      "name": "Rectangle Rise",
      "points": "5,67 25,35 46,54 66,29 88,48 107,25 137,9"
    },
    {
      "name": "Rectangle Fall",
      "points": "5,11 27,47 47,26 66,51 86,32 108,58 137,71"
    },
    {
      "name": "V-Bottom",
      "points": "5,12 50,68 72,74 137,10"
    },
    {
      "name": "V-Top",
      "points": "5,71 67,12 137,70"
    },
    {
      "name": "Continuation of Rise",
      "points": "5,67 31,56 55,47 80,36 104,27 137,9"
    },
    {
      "name": "Square Flag Rise",
      "points": "5,68 30,30 55,18 76,38 92,21 106,43 137,17"
    },
    {
      "name": "Rise after Adjustment",
      "points": "5,22 35,38 62,67 82,63 102,40 137,8"
    }
  ]
};
