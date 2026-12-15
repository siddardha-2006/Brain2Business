import bcrypt from "bcrypt";
import { Admin } from "../models/Admin.js";
import { Team } from "../models/Team.js";
import { Room } from "../models/Room.js";
import { RoomAdmin } from "../models/RoomAdmin.js";
import { Question } from "../models/Question.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { EventSettings } from "../models/EventSettings.js";

function buildSeedQuestions() {
  const easy = [
    {
      title: "Supply Chain Analogies",
      questionText:
        "Complete both analogies:\n1a) Production : Packing : Transportation : ________\n1b) Raw materials : Manufacturing : Distribution : ________",
      answerType: "fill_blank",
      answerConfig: {
        options: ["Delivery", "Revenue", "Retailing", "Investment"],
        blanks: [
          {
            label: "1a",
            prompt: "Production : Packing : Transportation : ________",
            acceptedAnswers: ["Delivery", "A", "A. Delivery"]
          },
          {
            label: "1b",
            prompt: "Raw materials : Manufacturing : Distribution : ________",
            acceptedAnswers: ["Retailing", "C", "C. Retailing"]
          }
        ]
      }
    },
    {
      title: "Market Sequence Blanks",
      questionText:
        "Complete both sequences:\n2a) ________ : Branding : Advertising : Sales\n2b) Market Research : Idea generation : ________ : Launch",
      answerType: "fill_blank",
      answerConfig: {
        options: ["Planning", "Packing", "Production", "Purchase"],
        blanks: [
          {
            label: "2a",
            prompt: "________ : Branding : Advertising : Sales",
            acceptedAnswers: ["Production", "C", "C. Production"]
          },
          {
            label: "2b",
            prompt: "Market Research : Idea generation : ________ : Launch",
            acceptedAnswers: ["Production", "C", "C. Production"]
          }
        ]
      }
    },
    {
      title: "Brand Unscramble I",
      questionText: "Unscramble the three global brand names:",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "A", prompt: "YFISOTP", acceptedAnswers: ["Spotify"] },
          { label: "B", prompt: "UDYANHI", acceptedAnswers: ["Hyundai"] },
          { label: "C", prompt: "TRALMAW", acceptedAnswers: ["Walmart"] }
        ]
      }
    },
    {
      title: "Brand Unscramble II",
      questionText: "Unscramble the three consumer brand names:",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "A", prompt: "TINKLIB", acceptedAnswers: ["Blinkit"] },
          { label: "B", prompt: "SLENTE", acceptedAnswers: ["Nestle", "Nestlé"] },
          { label: "C", prompt: "KCRUBSTAS", acceptedAnswers: ["Starbucks"] }
        ]
      }
    },
    {
      title: "TechNova Loan Interest",
      questionText:
        "A startup named TechNova borrowed Rs. 50,000 from a bank at 8% simple interest per annum to purchase computers. The company plans to repay the loan after 2 years.\n\nHow much total interest must TechNova pay after 2 years?",
      answerType: "mcq",
      answerConfig: {
        options: ["A) Rs. 6,000", "B) Rs. 8,000", "C) Rs. 10,000", "D) Rs. 12,000"],
        correctOption: "B) Rs. 8,000"
      }
    },
    {
      title: "Trade Route Impact",
      questionText:
        "Three major international shipping companies announce that they are avoiding a major trade route due to geopolitical tensions. Shipping costs increase sharply, and delivery times become longer.\n\nWhich sector is likely to experience the broadest indirect impact?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Global Manufacturing",
          "B) Local Education",
          "C) Digital Entertainment",
          "D) Domestic Healthcare Services"
        ],
        correctOption: "A) Global Manufacturing"
      }
    },
    {
      title: "Business Strategy Shift",
      questionText:
        "A startup launches a platform that allows customers to rent expensive equipment instead of purchasing it. Within six months, traditional equipment sellers report declining sales.\n\nWhich business concept best explains this situation?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Economies of Scale",
          "B) Disruptive Innovation",
          "C) Vertical Integration",
          "D) Price Skimming"
        ],
        correctOption: "B) Disruptive Innovation"
      }
    },
    {
      title: "Logo Decode I",
      questionText: "Guess the company name from its emblem logo:",
      imageUrl: "/assets/logos/logo-q8.png",
      imageAlt: "Blue mosaic U-shaped corporate emblem",
      answerType: "text",
      answerConfig: {
        expected: "Unilever",
        acceptedAnswers: ["Unilever"],
        caseSensitive: false
      }
    },
    {
      title: "Logo Decode II",
      questionText: "Guess the company name from its emblem logo:",
      imageUrl: "/assets/logos/logo-q9.png",
      imageAlt: "Metallic 3D diamond lozenge automotive emblem",
      answerType: "text",
      answerConfig: {
        expected: "Renault",
        acceptedAnswers: ["Renault"],
        caseSensitive: false
      }
    }
  ];

  const medium = [
    {
      title: "Accommodation Marketplace",
      questionText: "I allow people to book homes and rooms. Who am I?",
      answerType: "mcq",
      answerConfig: {
        options: ["A) Booking.com", "B) Airbnb", "C) OYO", "D) MakeMyTrip"],
        correctOption: "B) Airbnb"
      }
    },
    {
      title: "Direct Brand Model",
      questionText:
        "A clothing manufacturer launches its own website and sells products directly to customers without depending on Amazon or retail shops. What is this model?",
      answerType: "mcq",
      answerConfig: {
        options: ["A) B2B", "B) D2C", "C) C2C", "D) B2G"],
        correctOption: "B) D2C"
      }
    },
    {
      title: "Growth vs Margins",
      questionText:
        "An e-commerce company offers free delivery and heavy discounts to attract customers. Its sales increase, but its losses also grow. What is the biggest business concern?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Brand Awareness",
          "B) Customer Retention",
          "C) Profitability and Unit Economics",
          "D) Market Segmentation"
        ],
        correctOption: "C) Profitability and Unit Economics"
      }
    },
    {
      title: "Price Sensitivity",
      questionText:
        "A company increases the price of its product by 20%. As a result, customer demand falls by 40%. What does this indicate?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Inelastic Demand",
          "B) Elastic Demand",
          "C) Perfectly Inelastic Demand",
          "D) Constant Demand"
        ],
        correctOption: "B) Elastic Demand"
      }
    },
    {
      title: "Entry Growth Strategy",
      questionText:
        "A new food-delivery startup enters a city where Swiggy and Zomato already operate. It offers first-order discounts and referral rewards to attract existing customers. Which strategy is it using?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Market Development",
          "B) Market Penetration",
          "C) Product Diversification",
          "D) Product Development"
        ],
        correctOption: "B) Market Penetration"
      }
    },
    {
      title: "Compound Maturity",
      questionText:
        "A company named GreenLeaf invested ₹80,000 in a bank scheme offering 10% compound interest per annum. The investment remains in the bank for 2 years.\n\nWhat will be the total maturity amount after 2 years?",
      answerType: "mcq",
      answerConfig: {
        options: ["A) ₹96,000", "B) ₹96,500", "C) ₹96,800", "D) ₹98,000"],
        correctOption: "C) ₹96,800"
      }
    },
    {
      title: "Margin Compression",
      questionText:
        "A food processing company named FreshBite produces 2,000 food packages at ₹50 each. It sells each package for ₹80.\n\nIn the following month, the raw material cost per package increases by 20%, and the selling price increases by 10%. The production quantity remains unchanged.\n\nWhat is the percentage change in the company's total profit compared with the previous month?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Profit increases by 5.67%",
          "B) Profit decreases by 6.67%",
          "C) Profit increases by 7.98%",
          "D) Profit remains unchanged"
        ],
        correctOption: "B) Profit decreases by 6.67%"
      }
    },
    {
      title: "Bottled Profit Shift",
      questionText:
        "A startup sells water bottles for ₹100 each. Each bottle costs ₹60 to purchase and ₹10 for delivery. Initially, it sells 100 bottles per month, but sales drop by 60%. Assuming there are no other costs, what is the startup's new monthly profit?",
      answerType: "text",
      answerConfig: {
        expected: "1200",
        acceptedAnswers: [
          "1200",
          "1,200",
          "₹1200",
          "₹ 1200",
          "₹1,200",
          "1200 ₹",
          "1,200 ₹",
          "Rs. 1200",
          "Rs 1200",
          "1200 Rs"
        ],
        caseSensitive: false
      }
    },
    {
      title: "Jumbled Word Challenge",
      questionText: "Jumbled Word: PHYGAMOTRCNIEA\n\nWhat is the correct word?",
      answerType: "text",
      answerConfig: {
        expected: "CINEMATOGRAPHY",
        acceptedAnswers: ["CINEMATOGRAPHY"],
        caseSensitive: false
      }
    }
  ];

  const hard = [
    {
      title: "Financial Formula Match",
      questionText: "Match each financial term in Column A with its correct formula in Column B:",
      answerType: "fill_blank",
      answerConfig: {
        tables: [
          {
            caption: "Column A (Terms) vs Column B (Formulas)",
            headers: ["Column A — Term", "Column B — Formula"],
            rows: [
              ["1. Gross Profit", "A. Net Profit ÷ Revenue × 100"],
              ["2. EBITDA", "B. Revenue − Cost of Goods Sold"],
              ["3. Net Profit Margin", "C. EBIT + Depreciation + Amortization"],
              ["4. EBIT", "D. Profit Before Tax − Income Tax"],
              ["5. Net Profit", "E. Revenue − Operating Expenses"]
            ]
          }
        ],
        blanks: [
          { label: "1. Gross Profit", choices: ["A", "B", "C", "D", "E"], acceptedAnswers: ["B"] },
          { label: "2. EBITDA", choices: ["A", "B", "C", "D", "E"], acceptedAnswers: ["C"] },
          { label: "3. Net Profit Margin", choices: ["A", "B", "C", "D", "E"], acceptedAnswers: ["A"] },
          { label: "4. EBIT", choices: ["A", "B", "C", "D", "E"], acceptedAnswers: ["E"] },
          { label: "5. Net Profit", choices: ["A", "B", "C", "D", "E"], acceptedAnswers: ["D"] }
        ]
      }
    },
    {
      title: "Accounting Flow & Profit Shift",
      questionText:
        "a) Unscramble the words and place them in the correct accounting equation order:\nPTACIAL : BTILISAEIL : HREQRLTOHEUYEDAIS : TSESAS\n\nb) Solve the profit change scenario shown in the financial table below:",
      answerType: "fill_blank",
      answerConfig: {
        tables: [
          {
            caption: "Scrambled Flowchart Tokens",
            headers: ["Slot 1", "Slot 2", "Slot 3", "Slot 4"],
            rows: [["PTACIAL", "BTILISAEIL", "HREQRLTOHEUYEDAIS", "TSESAS"]]
          },
          {
            caption: "Part (b): Company Financial Comparison",
            headers: ["Metric", "Last Year", "This Year Change"],
            rows: [
              ["Revenue", "₹20 Lakh", "+25%"],
              ["Total Expenses", "₹15 Lakh", "+40%"]
            ]
          }
        ],
        blanks: [
          { label: "a1) Sequence Step 1", prompt: "First term", acceptedAnswers: ["CAPITAL"] },
          { label: "a2) Sequence Step 2", prompt: "Second term", acceptedAnswers: ["ASSETS"] },
          { label: "a3) Sequence Step 3", prompt: "Third term", acceptedAnswers: ["LIABILITIES"] },
          {
            label: "a4) Sequence Step 4",
            prompt: "Fourth term",
            acceptedAnswers: ["SHARE HOLDER EQUITY", "SHAREHOLDER EQUITY", "SHAREHOLDERS EQUITY"]
          },
          {
            label: "b) Profit Change",
            prompt: "What is the percentage change in the company's profit?",
            choices: [
              "A) Profit increased by 25%",
              "B) Profit decreased by 20%",
              "C) Profit decreased by 50%",
              "D) Profit increased by 40%"
            ],
            acceptedAnswers: ["B) Profit decreased by 20%", "B"]
          }
        ]
      }
    },
    {
      title: "Unit Economics Diagnosis",
      questionText:
        "An e-commerce startup reports the metrics below while operating expenses remain unchanged. What is the biggest problem with this growth?",
      answerType: "mcq",
      answerConfig: {
        tables: [
          {
            caption: "Startup Performance Snapshot",
            headers: ["Metric", "Before", "After"],
            rows: [
              ["Revenue", "₹50 Lakh", "₹1 Crore"],
              ["Order Volume", "1x", "2x (Doubled)"],
              ["Average Profit / Order", "+₹40", "-₹15 (Loss)"],
              ["Operating Expenses", "Unchanged", "Unchanged"]
            ]
          }
        ],
        options: [
          "A) The company has lost its market share.",
          "B) Revenue growth is hiding deteriorating unit economics.",
          "C) Customer acquisition has completely stopped.",
          "D) The company is experiencing economies of scale."
        ],
        correctOption: "B) Revenue growth is hiding deteriorating unit economics."
      }
    },
    {
      title: "Spot the Real Startup",
      questionText:
        "Audit the three startups' reported metrics in the table below. Which company presents consistent, genuine numbers?",
      answerType: "mcq",
      answerConfig: {
        tables: [
          {
            caption: "Startup Audit Comparison",
            headers: ["Company", "Industry", "Reported Figures & Claims"],
            rows: [
              [
                "Company A – AgriSense",
                "AgriTech",
                "500 sensors @ ₹2,000 + ₹50,000 subscription = ₹10,50,000 monthly revenue; ₹7,50,000 opex; ₹3,00,000 profit."
              ],
              [
                "Company B – MediConnect",
                "HealthTech",
                "2,000 registered doctors (500 active) @ ₹400/month fee; claims ₹4,00,000 monthly subscription revenue; ₹100 CAC per active doctor."
              ],
              [
                "Company C – GameSphere",
                "Gaming",
                "5,000 paying subscribers @ ₹100/month (₹5,00,000 MRR); claims 2% monthly churn with 500 monthly cancellations."
              ]
            ]
          }
        ],
        options: [
          "A) Company A – AgriSense",
          "B) Company B – MediConnect",
          "C) Company C – GameSphere"
        ],
        correctOption: "A) Company A – AgriSense"
      }
    },
    {
      title: "Manufacturing Profit Comparison",
      questionText:
        "Compare Companies A, B, and C after all production, cost, and price adjustments shown in the table. Which company earns the highest total profit after the changes?",
      answerType: "mcq",
      answerConfig: {
        tables: [
          {
            caption: "Production & Pricing Adjustments",
            headers: ["Company", "Base Units", "Base Cost", "Base Price", "Changes (Units / Cost / Price)"],
            rows: [
              ["Company A", "5,000", "₹100", "₹150", "+20% / +10% / Unchanged"],
              ["Company B", "4,000", "₹120", "₹180", "+25% / -10% / +5%"],
              ["Company C", "6,000", "₹90", "₹130", "-10% / +5% / +10%"]
            ]
          }
        ],
        options: [
          "A) Company A",
          "B) Company B",
          "C) Company C",
          "D) All three earn equal profit"
        ],
        correctOption: "B) Company B"
      }
    },
    {
      title: "Corporate Full Forms",
      questionText: "Write the full forms of the following Indian enterprises & institutions:",
      answerType: "fill_blank",
      answerConfig: {
        tables: [
          {
            caption: "Acronym Reference",
            headers: ["Code", "Abbreviation"],
            rows: [
              ["A", "MRF"],
              ["B", "WIPRO"],
              ["C", "NSDL"]
            ]
          }
        ],
        blanks: [
          {
            label: "A) MRF",
            prompt: "Full form",
            acceptedAnswers: ["Madras Rubber Factory"]
          },
          {
            label: "B) WIPRO",
            prompt: "Full form",
            acceptedAnswers: [
              "Western India Vegetable Products Limited",
              "Western India Palm Refined Oils Limited"
            ]
          },
          {
            label: "C) NSDL",
            prompt: "Full form",
            acceptedAnswers: ["National Securities Depository Limited"]
          }
        ]
      }
    },
    {
      title: "Cash Runway Survival",
      questionText:
        "A startup has six months of cash runway. Its customer base is growing, but its operating losses are increasing, and investors are not currently offering funding.\n\nWhich decision is most appropriate?",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Increase spending on marketing.",
          "B) Expand into new markets immediately.",
          "C) Reduce cash burn and focus on sustainable revenue.",
          "D) Offer larger discounts to all customers."
        ],
        correctOption: "C) Reduce cash burn and focus on sustainable revenue."
      }
    },
    {
      title: "Founders, CEOs & Companies",
      questionText:
        "Match Column A (Founders), Column B (Current CEOs), and Column C (Companies) accurately using the reference table:",
      answerType: "mcq",
      answerConfig: {
        tables: [
          {
            caption: "Corporate Leadership Triads",
            headers: ["Column A — Founders", "Column B — Current CEOs", "Column C — Companies"],
            rows: [
              ["1. Gordon Baldwin, Zev Siegl & Jerry Bowker", "i. Srini Pallia", "P. Intel"],
              ["2. Mohamed Hasham Premji", "ii. Brian Niccol", "Q. Infosys"],
              ["3. Gordon Moore & Robert Noyce", "iii. Lip-Bu Tan", "R. Starbucks"],
              ["4. Charles Ranlett Flint", "iv. Salil Parekh", "S. Wipro"],
              ["5. N. R. Narayana Murthy (et al.)", "v. Arvind Krishna", "T. IBM"],
              ["6. William Boeing", "vi. Kelly Ortberg", "U. Boeing"],
              ["—", "vii. Sundar Pichai", "V. Alphabet"],
              ["—", "viii. Satya Nadella", "W. Microsoft"]
            ]
          }
        ],
        options: [
          "a) 1-ii-R, 2-i-S, 3-iii-P, 4-v-T, 5-iv-Q, 6-vi-U",
          "b) 1-ii-W, 2-iv-P, 3-iii-R, 4-v-V, 5-i-S, 6-vi-R",
          "c) 1-ii-W, 2-i-V, 3-v-Q, 4-iii-U, 5-iv-R, 6-vi-S",
          "d) 1-vi-U, 2-i-T, 3-iii-P, 4-v-W, 5-iv-S, 6-ii-R"
        ],
        correctOption: "a) 1-ii-R, 2-i-S, 3-iii-P, 4-v-T, 5-iv-Q, 6-vi-U"
      }
    },
    {
      title: "Automobile Balance Sheet",
      questionText:
        "Examine the automobile company's financial statement below and answer all three parts:",
      answerType: "fill_blank",
      answerConfig: {
        tables: [
          {
            caption: "Automobile Company Balance Sheet",
            headers: ["Particulars", "Amount (₹)"],
            rows: [
              ["Machinery", "5,00,000"],
              ["Land", "3,00,000"],
              ["Inventory", "2,00,000"],
              ["Cash", "1,00,000"],
              ["Total Assets", "11,00,000"],
              ["Shareholder's Equity", "?"],
              ["Bank Loan", "4,00,000"],
              ["Current Liabilities", "2,00,000"]
            ]
          }
        ],
        blanks: [
          {
            label: "a) Shareholder's Equity",
            prompt: "Calculate shareholder's equity (in ₹)",
            acceptedAnswers: ["500000", "5,00,000", "₹5,00,000", "₹ 5,00,000", "₹500000"]
          },
          {
            label: "b) Total Liabilities",
            prompt: "Find the total liabilities (in ₹)",
            acceptedAnswers: ["600000", "6,00,000", "₹6,00,000", "₹ 6,00,000", "₹600000"]
          },
          {
            label: "c) New Total Assets",
            prompt: "If the company repays ₹1,00,000 of its bank loan using cash, what is the new total assets (in ₹)?",
            acceptedAnswers: ["1000000", "10,00,000", "₹10,00,000", "₹ 10,00,000", "₹1000000"]
          }
        ]
      }
    }
  ];

  const bonus = [
    {
      title: "Corporate Leadership Match",
      questionText:
        "Match all 6 company logos (Infosys, TCS, HCLTech, Wipro, Netflix, Amazon) with their CEO photo and name to unlock Treasure Chest 1.",
      answerType: "game",
      answerConfig: {
        gameId: "ceo_logo_match",
        instructions:
          "Flip 2 cards at a time to pair each company logo with its CEO. Mismatched cards flip back automatically. No negative points!",
        pairsCount: 6
      },
      points: 10000,
      wrongPenalty: 0
    },
    {
      title: "Capital Efficiency Audit",
      questionText:
        "Review the company's reported financial metrics in the table below. Which statement is incorrect?",
      answerType: "mcq",
      answerConfig: {
        tables: [
          {
            caption: "Reported Financial Performance",
            headers: ["Financial Metric", "Reported Growth / Trend"],
            rows: [
              ["Revenue Growth", "25%"],
              ["Net Profit Growth", "40%"],
              ["Debt Growth", "50%"],
              ["ROCE (Return on Capital Employed)", "18% → 14%"],
              ["Operating Cash Flow", "₹200 crore → ₹120 crore"]
            ]
          }
        ],
        options: [
          "A) Net profit is growing faster than revenue.",
          "B) The company's debt has increased.",
          "C) The company's capital efficiency has improved.",
          "D) Operating cash flow has declined."
        ],
        correctOption: "C) The company's capital efficiency has improved."
      },
      points: 10000,
      wrongPenalty: 0
    },
    {
      title: "Multi-Year CAGR & Margin Analysis",
      questionText:
        "Examine the 3-year financial performance table below and answer both questions:",
      answerType: "fill_blank",
      answerConfig: {
        tables: [
          {
            caption: "Sample Company Financial Data (All figures hypothetical, in ₹ crore)",
            headers: ["Financial Metric", "FY23", "FY24", "FY25"],
            rows: [
              ["Sales", "1,000", "1,200", "1,500"],
              ["Operating Profit", "180", "240", "300"],
              ["Net Profit", "100", "144", "180"],
              ["Borrowings", "400", "350", "300"],
              ["Cash Flow from Operations", "120", "100", "220"],
              ["ROE", "15%", "18%", "20%"],
              ["ROCE", "16%", "19%", "22%"],
              ["P/E Ratio", "25", "28", "30"]
            ]
          }
        ],
        blanks: [
          {
            label: "1) Approximate 2-Year Sales CAGR",
            prompt: "Sales increased from ₹1,000 crore to ₹1,500 crore over two years (FY23–FY25). What is the approximate CAGR?",
            choices: ["A) 15.5%", "B) 18.2%", "C) 22.5%", "D) 25%"],
            acceptedAnswers: ["C) 22.5%", "22.5%", "C"]
          },
          {
            label: "2) Operating Profit (+25%) vs Sales (+40%)",
            prompt: "A company's operating profit grows by 25%, but sales grow by 40%. What does this indicate?",
            choices: [
              "A) Operating margin improved",
              "B) Operating margin declined",
              "C) Net profit doubled",
              "D) Debt increased"
            ],
            acceptedAnswers: ["B) Operating margin declined", "Operating margin declined", "B"]
          }
        ]
      },
      points: 10000,
      wrongPenalty: 0
    }
  ];

  const mapStage = (items, stage) =>
    items.map((item, idx) => {
      const hasPerBlankChoices =
        Array.isArray(item.answerConfig?.blanks) &&
        item.answerConfig.blanks.some((b) => Array.isArray(b.choices) && b.choices.length > 0);
      const hasOptionSelection =
        item.answerType === "mcq" ||
        item.answerType === "multi_mcq" ||
        (Array.isArray(item.answerConfig?.options) && item.answerConfig.options.length > 0) ||
        hasPerBlankChoices;
      return {
        ...item,
        stage,
        order: idx + 1,
        imageUrl: item.imageUrl || "",
        imageAlt: item.imageAlt || "",
        answerType: item.answerType || "pending",
        answerConfig: item.answerConfig || {},
        points:
          item.points !== undefined
            ? item.points
            : stage === "easy"
              ? 500
              : stage === "medium"
                ? 1000
                : stage === "hard"
                  ? 1500
                  : stage === "bonus"
                    ? 10000
                    : null,
        wrongPenalty:
          item.wrongPenalty !== undefined
            ? item.wrongPenalty
            : stage === "bonus"
              ? 0
              : stage === "hard"
                ? 150
                : hasOptionSelection
                  ? stage === "medium"
                    ? 100
                    : 50
                  : 0,
        status: "published"
      };
    });

  return [
    ...mapStage(easy, "easy"),
    ...mapStage(medium, "medium"),
    ...mapStage(hard, "hard"),
    ...mapStage(bonus, "bonus")
  ];
}

/**
 * Shared local development seeder.
 * Refuses to run when NODE_ENV === "production".
 */
export async function runDevSeed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run dev seed script in production.");
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "AdminB2B!2026";
  const teamPassword = process.env.SEED_TEAM_PASSWORD || "TeamB2B!2026";
  const roomAdminPassword = process.env.SEED_ROOM_ADMIN_PASSWORD || "RoomB2B!2026";

  const existingAdmin = await Admin.findOne({ username: "eventadmin" });
  if (!existingAdmin) {
    await Admin.create({
      username: "eventadmin",
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: "admin",
      isActive: true
    });
  }

  await EventSettings.findOneAndUpdate(
    {},
    {
      eventName: "Brain to Business",
      isActive: true,
      hasStarted: false,
      isCompleted: false,
      durationMinutes: 150,
      startedAt: null,
      endsAt: null,
      stageOrder: ["easy", "medium", "hard", "bonus"],
      scoringStatus: "pending_event_rules"
    },
    { upsert: true }
  );

  let defaultRoom = await Room.findOne({ code: "R1" });
  if (!defaultRoom) {
    defaultRoom = await Room.create({
      name: "Room 1",
      code: "R1",
      capacity: 12,
      isActive: true
    });
  }

  const existingRoomAdmin = await RoomAdmin.findOne({ username: "room1admin" });
  if (!existingRoomAdmin) {
    await RoomAdmin.create({
      username: "room1admin",
      displayName: "Room 1 Coordinator",
      passwordHash: await bcrypt.hash(roomAdminPassword, 10),
      roomId: defaultRoom._id,
      role: "room_admin",
      isActive: true
    });
  }

  const sampleTeams = [
    {
      name: "Neural Sparks",
      members: ["Aarav Mehta", "Diya Kapoor", "Rohan Iyer"],
      username: "neuralsparks",
      logoUrl: ""
    },
    {
      name: "Venture Grid",
      members: ["Sana Khan", "Vikram Rao"],
      username: "venturegrid",
      logoUrl: ""
    }
  ];

  for (const t of sampleTeams) {
    let team = await Team.findOne({ username: t.username });
    if (!team) {
      team = await Team.create({
        ...t,
        roomId: defaultRoom._id,
        passwordHash: await bcrypt.hash(teamPassword, 10),
        isActive: true
      });
      await TeamProgress.create({
        teamId: team._id,
        stageStatus: {
          easy: "available",
          medium: "locked",
          hard: "locked",
          bonus: "locked"
        },
        completedQuestionIds: [],
        totalScore: 0
      });
    } else if (!team.roomId) {
      team.roomId = defaultRoom._id;
      await team.save();
    }
  }

  const questionCount = await Question.countDocuments();
  if (questionCount === 0) {
    await Question.insertMany(buildSeedQuestions());
  }

  return { adminPassword, teamPassword, roomAdminPassword };
}
