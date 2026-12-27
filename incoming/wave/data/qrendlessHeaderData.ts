export interface HeaderNavItem {
  href: string;
  label: string;
  icon: string;
  title: string;
}

export interface HeaderCategorySection {
  key: 'qr' | 'barcode' | 'calculator' | 'image' | 'generator' | 'pdf';
  label: string;
  fullLabel: string;
  items: HeaderNavItem[];
}

export const HEADER_CATEGORIES: HeaderCategorySection[] = [
  {
    "key": "qr",
    "label": "QR",
    "fullLabel": "QR Tools",
    "items": [
      {
        "href": "/qr-generator/",
        "label": "QR Generator",
        "icon": "QrCode",
        "title": "Free QR Code Generator"
      },
      {
        "href": "/qr-customize/",
        "label": "Customize",
        "icon": "Palette",
        "title": "Free QR Code Customizer"
      },
      {
        "href": "/bulk-qr/",
        "label": "Bulk QR",
        "icon": "Layers",
        "title": "Free Bulk QR Code Generator"
      },
      {
        "href": "/qr-scanner/",
        "label": "Scanner",
        "icon": "ScanLine",
        "title": "Free QR Code Scanner"
      },
      {
        "href": "/qr-enhancer/",
        "label": "Enhancer",
        "icon": "Sparkles",
        "title": "Free QR Code Enhancer"
      },
      {
        "href": "/qr-decoder/",
        "label": "Decoder",
        "icon": "Code2",
        "title": "Free QR Code Decoder"
      },
      {
        "href": "/qr-expiry-checker/",
        "label": "Expiry Checker",
        "icon": "ShieldCheck",
        "title": "Free QR Code Expiry Checker"
      }
    ]
  },
  {
    "key": "barcode",
    "label": "Barcode",
    "fullLabel": "Barcode Tools",
    "items": [
      {
        "href": "/barcode/",
        "label": "Barcode Tools Home",
        "icon": "LayoutGrid",
        "title": "Free Barcode Tools — 16 Browser-Based Tools"
      },
      {
        "href": "/barcode-generator/",
        "label": "Barcode Generator",
        "icon": "Barcode",
        "title": "Free Barcode Generator"
      },
      {
        "href": "/barcode-scanner/",
        "label": "Barcode Scanner",
        "icon": "ScanLine",
        "title": "Free Barcode Scanner"
      },
      {
        "href": "/barcode-billing-scanner/",
        "label": "Billing Scanner",
        "icon": "ShoppingCart",
        "title": "Free Barcode Billing Scanner — POS Cart, UPI QR & Receipts"
      },
      {
        "href": "/barcode-embed/",
        "label": "Barcode Embed",
        "icon": "Code2",
        "title": "Free Barcode Embed Widget"
      },
      {
        "href": "/barcode-lookup/",
        "label": "Barcode Lookup",
        "icon": "Search",
        "title": "Free Barcode Lookup"
      },
      {
        "href": "/bulk-barcode/",
        "label": "Bulk Barcode",
        "icon": "Layers",
        "title": "Free Bulk Barcode Generator"
      },
      {
        "href": "/barcode-labels/",
        "label": "Barcode Labels",
        "icon": "FileDown",
        "title": "Free Barcode Label Generator"
      },
      {
        "href": "/check-digit-calculator/",
        "label": "Check Digit",
        "icon": "Calculator",
        "title": "Free Check Digit Calculator"
      },
      {
        "href": "/gs1-prefix-lookup/",
        "label": "GS1 Lookup",
        "icon": "Globe",
        "title": "Free GS1 Prefix Lookup"
      },
      {
        "href": "/barcode-validator/",
        "label": "Validator",
        "icon": "ShieldCheck",
        "title": "Free Barcode Validator"
      },
      {
        "href": "/sscc-generator/",
        "label": "SSCC-18",
        "icon": "Package",
        "title": "Free SSCC-18 Generator"
      },
      {
        "href": "/gs1-digital-link/",
        "label": "GS1 Digital Link",
        "icon": "Link2",
        "title": "Free GS1 Digital Link"
      },
      {
        "href": "/zpl-generator/",
        "label": "ZPL Generator",
        "icon": "Code2",
        "title": "Free ZPL Generator"
      },
      {
        "href": "/barcode-verifier/",
        "label": "Verifier",
        "icon": "Gauge",
        "title": "Free Barcode Verifier"
      },
      {
        "href": "/barcode-enhancer/",
        "label": "Barcode Enhancer",
        "icon": "Sparkles",
        "title": "Free Barcode Enhancer"
      }
    ]
  },
  {
    "key": "calculator",
    "label": "Calculator",
    "fullLabel": "Calculators",
    "items": [
      {
        "href": "/calculators/",
        "label": "Calculator Tools Home",
        "icon": "LayoutGrid",
        "title": "Free Calculators — 160+ Browser-Based Calculators"
      },
      {
        "href": "/basic-calculator/",
        "label": "Basic",
        "icon": "Calculator",
        "title": "Free Basic Calculator"
      },
      {
        "href": "/scientific-calculator/",
        "label": "Scientific",
        "icon": "FunctionSquare",
        "title": "Free Scientific Calculator"
      },
      {
        "href": "/percentage-calculator/",
        "label": "Percentage",
        "icon": "Percent",
        "title": "Free Percentage Calculator"
      },
      {
        "href": "/bmi-calculator/",
        "label": "BMI",
        "icon": "Scale",
        "title": "Free BMI Calculator"
      },
      {
        "href": "/mortgage-calculator/",
        "label": "Mortgage",
        "icon": "Landmark",
        "title": "Free Mortgage Calculator"
      },
      {
        "href": "/loan-calculator/",
        "label": "Loan",
        "icon": "DollarSign",
        "title": "Free Loan Calculator"
      },
      {
        "href": "/auto-loan-calculator/",
        "label": "Auto Loan",
        "icon": "Car",
        "title": "Free Auto Loan Calculator"
      },
      {
        "href": "/compound-interest-calculator/",
        "label": "Compound Interest",
        "icon": "TrendingUp",
        "title": "Free Compound Interest Calculator"
      },
      {
        "href": "/roi-calculator/",
        "label": "ROI",
        "icon": "TrendingUp",
        "title": "Free ROI Calculator"
      },
      {
        "href": "/income-calculator/",
        "label": "Income Tax",
        "icon": "Receipt",
        "title": "Free Income Tax Calculator"
      },
      {
        "href": "/salary-calculator/",
        "label": "Salary",
        "icon": "Wallet",
        "title": "Free Salary Calculator"
      },
      {
        "href": "/tip-calculator/",
        "label": "Tip",
        "icon": "Receipt",
        "title": "Free Tip Calculator"
      },
      {
        "href": "/discount-calculator/",
        "label": "Discount",
        "icon": "BadgePercent",
        "title": "Free Discount Calculator"
      },
      {
        "href": "/sales-tax-calculator/",
        "label": "Sales Tax",
        "icon": "BadgePercent",
        "title": "Free Sales Tax Calculator"
      },
      {
        "href": "/markup-calculator/",
        "label": "Markup",
        "icon": "Tag",
        "title": "Free Markup Calculator"
      },
      {
        "href": "/retirement-calculator/",
        "label": "Retirement",
        "icon": "PiggyBank",
        "title": "Free Retirement Calculator"
      },
      {
        "href": "/age-calculator/",
        "label": "Age",
        "icon": "CalendarDays",
        "title": "Free Age Calculator"
      },
      {
        "href": "/date-calculator/",
        "label": "Date",
        "icon": "CalendarDays",
        "title": "Free Date Calculator"
      },
      {
        "href": "/time-card-calculator/",
        "label": "Time Card",
        "icon": "Clock",
        "title": "Free Time Card Calculator"
      },
      {
        "href": "/gpa-calculator/",
        "label": "GPA",
        "icon": "GraduationCap",
        "title": "Free GPA Calculator"
      },
      {
        "href": "/fraction-calculator/",
        "label": "Fraction",
        "icon": "Divide",
        "title": "Free Fraction Calculator"
      },
      {
        "href": "/quadratic-equation-calculator/",
        "label": "Quadratic",
        "icon": "FunctionSquare",
        "title": "Free Quadratic Equation Calculator"
      },
      {
        "href": "/statistics-calculator/",
        "label": "Statistics",
        "icon": "BarChart3",
        "title": "Free Statistics Calculator"
      },
      {
        "href": "/fuel-cost-calculator/",
        "label": "Fuel Cost",
        "icon": "Fuel",
        "title": "Free Fuel Cost Calculator"
      },
      {
        "href": "/square-footage-calculator/",
        "label": "Square Footage",
        "icon": "Ruler",
        "title": "Free Square Footage Calculator"
      },
      {
        "href": "/concrete-calculator/",
        "label": "Concrete",
        "icon": "Hammer",
        "title": "Free Concrete Calculator"
      },
      {
        "href": "/unit-converter/",
        "label": "Unit Converter",
        "icon": "Ruler",
        "title": "Free Unit Converter"
      },
      {
        "href": "/401k-calculator/",
        "label": "401K",
        "icon": "Briefcase",
        "title": "Free 401K Calculator"
      },
      {
        "href": "/amortization-calculator/",
        "label": "Amortization",
        "icon": "Table2",
        "title": "Free Amortization Calculator"
      },
      {
        "href": "/annuity-calculator/",
        "label": "Annuity",
        "icon": "Repeat",
        "title": "Free Annuity Calculator"
      },
      {
        "href": "/annuity-payout-calculator/",
        "label": "Annuity Payout",
        "icon": "CalendarDays",
        "title": "Free Annuity Payout Calculator"
      },
      {
        "href": "/apr-calculator/",
        "label": "APR",
        "icon": "BadgePercent",
        "title": "Free APR Calculator"
      },
      {
        "href": "/area-calculator/",
        "label": "Area",
        "icon": "Crop",
        "title": "Free Area Calculator"
      },
      {
        "href": "/auto-lease-calculator/",
        "label": "Auto Lease",
        "icon": "Car",
        "title": "Free Auto Lease Calculator"
      },
      {
        "href": "/average-return-calculator/",
        "label": "Average Return",
        "icon": "BarChart3",
        "title": "Free Average Return Calculator"
      },
      {
        "href": "/bandwidth-calculator/",
        "label": "Bandwidth",
        "icon": "Wifi",
        "title": "Free Bandwidth Calculator"
      },
      {
        "href": "/big-number-calculator/",
        "label": "Big Number",
        "icon": "Hash",
        "title": "Free Big Number Calculator"
      },
      {
        "href": "/binary-calculator/",
        "label": "Binary",
        "icon": "Binary",
        "title": "Free Binary Calculator"
      },
      {
        "href": "/boat-loan-calculator/",
        "label": "Boat Loan",
        "icon": "Car",
        "title": "Free Boat Loan Calculator"
      },
      {
        "href": "/bond-calculator/",
        "label": "Bond",
        "icon": "ScrollText",
        "title": "Free Bond Calculator"
      },
      {
        "href": "/btu-calculator/",
        "label": "BTU",
        "icon": "Thermometer",
        "title": "Free BTU Calculator"
      },
      {
        "href": "/budget-calculator/",
        "label": "Budget",
        "icon": "Wallet",
        "title": "Free Budget Calculator"
      },
      {
        "href": "/business-loan-calculator/",
        "label": "Business Loan",
        "icon": "Building",
        "title": "Free Business Loan Calculator"
      },
      {
        "href": "/canadian-mortgage-calculator/",
        "label": "Canadian Mortgage",
        "icon": "Building2",
        "title": "Free Canadian Mortgage Calculator"
      },
      {
        "href": "/cash-back-or-low-interest-calculator/",
        "label": "Cash Back or Low Interest",
        "icon": "BadgePercent",
        "title": "Free Cash Back or Low Interest Calculator"
      },
      {
        "href": "/cd-calculator/",
        "label": "CD",
        "icon": "Archive",
        "title": "Free CD Calculator"
      },
      {
        "href": "/circle-calculator/",
        "label": "Circle",
        "icon": "Circle",
        "title": "Free Circle Calculator"
      },
      {
        "href": "/college-cost-calculator/",
        "label": "College Cost",
        "icon": "BookOpen",
        "title": "Free College Cost Calculator"
      },
      {
        "href": "/commission-calculator/",
        "label": "Commission",
        "icon": "ShoppingBag",
        "title": "Free Commission Calculator"
      },
      {
        "href": "/confidence-interval-calculator/",
        "label": "Confidence Interval",
        "icon": "SlidersHorizontal",
        "title": "Free Confidence Interval Calculator"
      },
      {
        "href": "/credit-card-calculator/",
        "label": "Credit Card",
        "icon": "CreditCard",
        "title": "Free Credit Card Calculator"
      },
      {
        "href": "/credit-card-payoff-calculator/",
        "label": "Credit Cards Payoff",
        "icon": "CalendarRange",
        "title": "Free Credit Cards Payoff Calculator"
      },
      {
        "href": "/currency-calculator/",
        "label": "Currency",
        "icon": "ArrowRightLeft",
        "title": "Free Currency Calculator"
      },
      {
        "href": "/day-counter/",
        "label": "Day Counter",
        "icon": "CalendarDays",
        "title": "Free Day Counter"
      },
      {
        "href": "/day-of-the-week-calculator/",
        "label": "Day of the Week",
        "icon": "CalendarDays",
        "title": "Free Day of the Week Calculator"
      },
      {
        "href": "/debt-consolidation-calculator/",
        "label": "Debt Consolidation",
        "icon": "Merge",
        "title": "Free Debt Consolidation Calculator"
      },
      {
        "href": "/debt-payoff-calculator/",
        "label": "Debt Payoff",
        "icon": "TrendingDown",
        "title": "Free Debt Payoff Calculator"
      },
      {
        "href": "/debt-ratio-calculator/",
        "label": "Debt-to-Income Ratio",
        "icon": "Scale",
        "title": "Free Debt-to-Income Ratio Calculator"
      },
      {
        "href": "/density-calculator/",
        "label": "Density",
        "icon": "Beaker",
        "title": "Free Density Calculator"
      },
      {
        "href": "/depreciation-calculator/",
        "label": "Depreciation",
        "icon": "Factory",
        "title": "Free Depreciation Calculator"
      },
      {
        "href": "/dew-point-calculator/",
        "label": "Dew Point",
        "icon": "Droplets",
        "title": "Free Dew Point Calculator"
      },
      {
        "href": "/dice-roller/",
        "label": "Dice Roller",
        "icon": "Gamepad2",
        "title": "Free Dice Roller"
      },
      {
        "href": "/distance-calculator/",
        "label": "Distance",
        "icon": "MapPin",
        "title": "Free Distance Calculator"
      },
      {
        "href": "/down-payment-calculator/",
        "label": "Down Payment",
        "icon": "PiggyBank",
        "title": "Free Down Payment Calculator"
      },
      {
        "href": "/electricity-calculator/",
        "label": "Electricity",
        "icon": "Lightbulb",
        "title": "Free Electricity Calculator"
      },
      {
        "href": "/engine-horsepower-calculator/",
        "label": "Engine Horsepower",
        "icon": "Wrench",
        "title": "Free Engine Horsepower Calculator"
      },
      {
        "href": "/estate-tax-calculator/",
        "label": "Estate Tax",
        "icon": "FileText",
        "title": "Free Estate Tax Calculator"
      },
      {
        "href": "/exponent-calculator/",
        "label": "Exponent",
        "icon": "FunctionSquare",
        "title": "Free Exponent Calculator"
      },
      {
        "href": "/factor-calculator/",
        "label": "Factor",
        "icon": "Grid3X3",
        "title": "Free Factor Calculator"
      },
      {
        "href": "/fha-loan-calculator/",
        "label": "FHA Loan",
        "icon": "Landmark",
        "title": "Free FHA Loan Calculator"
      },
      {
        "href": "/finance-calculator/",
        "label": "Finance",
        "icon": "Calculator",
        "title": "Free Finance Calculator"
      },
      {
        "href": "/future-value-calculator/",
        "label": "Future Value",
        "icon": "ArrowUp",
        "title": "Free Future Value Calculator"
      },
      {
        "href": "/gas-mileage-calculator/",
        "label": "Gas Mileage",
        "icon": "Fuel",
        "title": "Free Gas Mileage Calculator"
      },
      {
        "href": "/gdp-calculator/",
        "label": "GDP",
        "icon": "Activity",
        "title": "Free GDP Calculator"
      },
      {
        "href": "/golf-handicap-calculator/",
        "label": "Golf Handicap",
        "icon": "CircleDot",
        "title": "Free Golf Handicap Calculator"
      },
      {
        "href": "/grade-calculator/",
        "label": "Grade",
        "icon": "Award",
        "title": "Free Grade Calculator"
      },
      {
        "href": "/gravel-calculator/",
        "label": "Gravel",
        "icon": "Truck",
        "title": "Free Gravel Calculator"
      },
      {
        "href": "/gcf-calculator/",
        "label": "Greatest Common Factor",
        "icon": "GitCompare",
        "title": "Free Greatest Common Factor Calculator"
      },
      {
        "href": "/half-life-calculator/",
        "label": "Half-Life",
        "icon": "Atom",
        "title": "Free Half-Life Calculator"
      },
      {
        "href": "/heat-index-calculator/",
        "label": "Heat Index",
        "icon": "Sun",
        "title": "Free Heat Index Calculator"
      },
      {
        "href": "/height-calculator/",
        "label": "Height",
        "icon": "Maximize2",
        "title": "Free Height Calculator"
      },
      {
        "href": "/heloc-calculator/",
        "label": "HELOC",
        "icon": "Wallet",
        "title": "Free HELOC Calculator"
      },
      {
        "href": "/hex-calculator/",
        "label": "Hex",
        "icon": "Code2",
        "title": "Free Hex Calculator"
      },
      {
        "href": "/home-equity-loan-calculator/",
        "label": "Home Equity Loan",
        "icon": "Home",
        "title": "Free Home Equity Loan Calculator"
      },
      {
        "href": "/horsepower-calculator/",
        "label": "Horsepower",
        "icon": "Settings",
        "title": "Free Horsepower Calculator"
      },
      {
        "href": "/hours-calculator/",
        "label": "Hours",
        "icon": "Hourglass",
        "title": "Free Hours Calculator"
      },
      {
        "href": "/house-affordability-calculator/",
        "label": "House Affordability",
        "icon": "Home",
        "title": "Free House Affordability Calculator"
      },
      {
        "href": "/inflation-calculator/",
        "label": "Inflation",
        "icon": "Activity",
        "title": "Free Inflation Calculator"
      },
      {
        "href": "/interest-calculator/",
        "label": "Interest",
        "icon": "Coins",
        "title": "Free Interest Calculator"
      },
      {
        "href": "/interest-rate-calculator/",
        "label": "Interest Rate",
        "icon": "Percent",
        "title": "Free Interest Rate Calculator"
      },
      {
        "href": "/investment-calculator/",
        "label": "Investment",
        "icon": "TrendingUp",
        "title": "Free Investment Calculator"
      },
      {
        "href": "/ip-subnet-calculator/",
        "label": "IP Subnet",
        "icon": "Network",
        "title": "Free IP Subnet Calculator"
      },
      {
        "href": "/ira-calculator/",
        "label": "IRA",
        "icon": "Landmark",
        "title": "Free IRA Calculator"
      },
      {
        "href": "/irr-calculator/",
        "label": "IRR",
        "icon": "LineChart",
        "title": "Free IRR Calculator"
      },
      {
        "href": "/lease-calculator/",
        "label": "Lease",
        "icon": "ClipboardList",
        "title": "Free Lease Calculator"
      },
      {
        "href": "/lcm-calculator/",
        "label": "Least Common Multiple",
        "icon": "Combine",
        "title": "Free Least Common Multiple Calculator"
      },
      {
        "href": "/log-calculator/",
        "label": "Log",
        "icon": "Sigma",
        "title": "Free Log Calculator"
      },
      {
        "href": "/long-division-calculator/",
        "label": "Long Division",
        "icon": "Divide",
        "title": "Free Long Division Calculator"
      },
      {
        "href": "/margin-calculator/",
        "label": "Margin",
        "icon": "Scale",
        "title": "Free Margin Calculator"
      },
      {
        "href": "/mass-calculator/",
        "label": "Mass",
        "icon": "Weight",
        "title": "Free Mass Calculator"
      },
      {
        "href": "/matrix-calculator/",
        "label": "Matrix",
        "icon": "Sliders",
        "title": "Free Matrix Calculator"
      },
      {
        "href": "/mean-median-mode-calculator/",
        "label": "Mean, Median, Mode, Range",
        "icon": "BarChart3",
        "title": "Free Mean, Median, Mode, Range Calculator"
      },
      {
        "href": "/mileage-calculator/",
        "label": "Mileage",
        "icon": "Route",
        "title": "Free Mileage Calculator"
      },
      {
        "href": "/molarity-calculator/",
        "label": "Molarity",
        "icon": "FlaskConical",
        "title": "Free Molarity Calculator"
      },
      {
        "href": "/molecular-weight-calculator/",
        "label": "Molecular Weight",
        "icon": "Pipette",
        "title": "Free Molecular Weight Calculator"
      },
      {
        "href": "/mortgage-payoff-calculator/",
        "label": "Mortgage Payoff",
        "icon": "TrendingDown",
        "title": "Free Mortgage Payoff Calculator"
      },
      {
        "href": "/mortgage-calculator-uk/",
        "label": "Mortgage UK",
        "icon": "House",
        "title": "Free UK Mortgage Calculator"
      },
      {
        "href": "/mulch-calculator/",
        "label": "Mulch",
        "icon": "Leaf",
        "title": "Free Mulch Calculator"
      },
      {
        "href": "/mutual-fund-calculator/",
        "label": "Mutual Fund",
        "icon": "Boxes",
        "title": "Free Mutual Fund Calculator"
      },
      {
        "href": "/number-sequence-calculator/",
        "label": "Number Sequence",
        "icon": "ListOrdered",
        "title": "Free Number Sequence Calculator"
      },
      {
        "href": "/ohms-law-calculator/",
        "label": "Ohm's Law",
        "icon": "Gauge",
        "title": "Free Ohm's Law Calculator"
      },
      {
        "href": "/payback-period-calculator/",
        "label": "Payback Period",
        "icon": "Hourglass",
        "title": "Free Payback Period Calculator"
      },
      {
        "href": "/payment-calculator/",
        "label": "Payment",
        "icon": "Receipt",
        "title": "Free Payment Calculator"
      },
      {
        "href": "/pension-calculator/",
        "label": "Pension",
        "icon": "Award",
        "title": "Free Pension Calculator"
      },
      {
        "href": "/percent-error-calculator/",
        "label": "Percent Error",
        "icon": "PercentCircle",
        "title": "Free Percent Error Calculator"
      },
      {
        "href": "/permutation-combination-calculator/",
        "label": "Permutation and Combination",
        "icon": "Columns2",
        "title": "Free Permutation and Combination Calculator"
      },
      {
        "href": "/p-value-calculator/",
        "label": "P-Value",
        "icon": "PercentCircle",
        "title": "Free P-Value Calculator"
      },
      {
        "href": "/personal-loan-calculator/",
        "label": "Personal Loan",
        "icon": "Banknote",
        "title": "Free Personal Loan Calculator"
      },
      {
        "href": "/present-value-calculator/",
        "label": "Present Value",
        "icon": "Coins",
        "title": "Free Present Value Calculator"
      },
      {
        "href": "/probability-calculator/",
        "label": "Probability",
        "icon": "Sparkles",
        "title": "Free Probability Calculator"
      },
      {
        "href": "/pythagorean-theorem-calculator/",
        "label": "Pythagorean Theorem",
        "icon": "Square",
        "title": "Free Pythagorean Theorem Calculator"
      },
      {
        "href": "/random-number-generator/",
        "label": "Random Number Generator",
        "icon": "Shuffle",
        "title": "Free Random Number Generator"
      },
      {
        "href": "/ratio-calculator/",
        "label": "Ratio",
        "icon": "SplitSquareHorizontal",
        "title": "Free Ratio Calculator"
      },
      {
        "href": "/real-estate-calculator/",
        "label": "Real Estate",
        "icon": "House",
        "title": "Free Real Estate Calculator"
      },
      {
        "href": "/refinance-calculator/",
        "label": "Refinance",
        "icon": "RefreshCw",
        "title": "Free Refinance Calculator"
      },
      {
        "href": "/rent-calculator/",
        "label": "Rent",
        "icon": "Building2",
        "title": "Free Rent Calculator"
      },
      {
        "href": "/rent-vs-buy-calculator/",
        "label": "Rent vs. Buy",
        "icon": "ArrowLeftRight",
        "title": "Free Rent vs. Buy Calculator"
      },
      {
        "href": "/rental-property-calculator/",
        "label": "Rental Property",
        "icon": "Warehouse",
        "title": "Free Rental Property Calculator"
      },
      {
        "href": "/repayment-calculator/",
        "label": "Repayment",
        "icon": "RefreshCcw",
        "title": "Free Repayment Calculator"
      },
      {
        "href": "/resistor-calculator/",
        "label": "Resistor Color Code",
        "icon": "Sliders",
        "title": "Free Resistor Color Code Calculator"
      },
      {
        "href": "/right-triangle-calculator/",
        "label": "Right Triangle",
        "icon": "Ruler",
        "title": "Free Right Triangle Calculator"
      },
      {
        "href": "/rmd-calculator/",
        "label": "RMD",
        "icon": "Table2",
        "title": "Free RMD Calculator"
      },
      {
        "href": "/roman-numeral-converter/",
        "label": "Roman Numeral Converter",
        "icon": "Languages",
        "title": "Free Roman Numeral Converter"
      },
      {
        "href": "/roofing-calculator/",
        "label": "Roofing",
        "icon": "HardHat",
        "title": "Free Roofing Calculator"
      },
      {
        "href": "/root-calculator/",
        "label": "Root",
        "icon": "Spline",
        "title": "Free Root Calculator"
      },
      {
        "href": "/roth-ira-calculator/",
        "label": "Roth IRA",
        "icon": "ShieldCheck",
        "title": "Free Roth IRA Calculator"
      },
      {
        "href": "/rounding-calculator/",
        "label": "Rounding",
        "icon": "CircleDot",
        "title": "Free Rounding Calculator"
      },
      {
        "href": "/sample-size-calculator/",
        "label": "Sample Size",
        "icon": "Scan",
        "title": "Free Sample Size Calculator"
      },
      {
        "href": "/savings-calculator/",
        "label": "Savings",
        "icon": "PiggyBank",
        "title": "Free Savings Calculator"
      },
      {
        "href": "/scientific-notation-calculator/",
        "label": "Scientific Notation",
        "icon": "Type",
        "title": "Free Scientific Notation Calculator"
      },
      {
        "href": "/shoe-size-conversion/",
        "label": "Shoe Size Conversion",
        "icon": "ShoppingBag",
        "title": "Free Shoe Size Conversion"
      },
      {
        "href": "/simple-interest-calculator/",
        "label": "Simple Interest",
        "icon": "DollarSign",
        "title": "Free Simple Interest Calculator"
      },
      {
        "href": "/sleep-calculator/",
        "label": "Sleep",
        "icon": "Moon",
        "title": "Free Sleep Calculator"
      },
      {
        "href": "/slope-calculator/",
        "label": "Slope",
        "icon": "TrendingUp",
        "title": "Free Slope Calculator"
      },
      {
        "href": "/social-security-calculator/",
        "label": "Social Security",
        "icon": "Users",
        "title": "Free Social Security Calculator"
      },
      {
        "href": "/speed-calculator/",
        "label": "Speed",
        "icon": "Zap",
        "title": "Free Speed Calculator"
      },
      {
        "href": "/stair-calculator/",
        "label": "Stair",
        "icon": "MoveVertical",
        "title": "Free Stair Calculator"
      },
      {
        "href": "/student-loan-calculator/",
        "label": "Student Loan",
        "icon": "GraduationCap",
        "title": "Free Student Loan Calculator"
      },
      {
        "href": "/surface-area-calculator/",
        "label": "Surface Area",
        "icon": "Layers",
        "title": "Free Surface Area Calculator"
      },
      {
        "href": "/tile-calculator/",
        "label": "Tile",
        "icon": "LayoutGrid",
        "title": "Free Tile Calculator"
      },
      {
        "href": "/time-calculator/",
        "label": "Time",
        "icon": "Clock",
        "title": "Free Time Calculator"
      },
      {
        "href": "/time-duration-calculator/",
        "label": "Time Duration",
        "icon": "CalendarRange",
        "title": "Free Time Duration Calculator"
      },
      {
        "href": "/time-zone-calculator/",
        "label": "Time Zone",
        "icon": "Globe",
        "title": "Free Time Zone Calculator"
      },
      {
        "href": "/tire-size-calculator/",
        "label": "Tire Size",
        "icon": "Circle",
        "title": "Free Tire Size Calculator"
      },
      {
        "href": "/triangle-calculator/",
        "label": "Triangle",
        "icon": "Shapes",
        "title": "Free Triangle Calculator"
      },
      {
        "href": "/va-mortgage-calculator/",
        "label": "VA Mortgage",
        "icon": "Shield",
        "title": "Free VA Mortgage Calculator"
      },
      {
        "href": "/vat-calculator/",
        "label": "VAT",
        "icon": "Stamp",
        "title": "Free VAT Calculator"
      },
      {
        "href": "/voltage-drop-calculator/",
        "label": "Voltage Drop",
        "icon": "Zap",
        "title": "Free Voltage Drop Calculator"
      },
      {
        "href": "/volume-calculator/",
        "label": "Volume",
        "icon": "Package",
        "title": "Free Volume Calculator"
      },
      {
        "href": "/weight-calculator/",
        "label": "Weight",
        "icon": "Scale",
        "title": "Free Weight Calculator"
      },
      {
        "href": "/wind-chill-calculator/",
        "label": "Wind Chill",
        "icon": "Cloud",
        "title": "Free Wind Chill Calculator"
      },
      {
        "href": "/z-score-calculator/",
        "label": "Z-score",
        "icon": "Gauge",
        "title": "Free Z-score Calculator"
      }
    ]
  },
  {
    "key": "image",
    "label": "Image",
    "fullLabel": "Image Tools",
    "items": [
      {
        "href": "/image-tools/",
        "label": "Image Tools Home",
        "icon": "LayoutGrid",
        "title": "Free Image Tools — 21 Browser-Based Tools"
      },
      {
        "href": "/image-resizer/",
        "label": "Resizer",
        "icon": "Maximize",
        "title": "Free Image Resizer"
      },
      {
        "href": "/image-compressor/",
        "label": "Compressor",
        "icon": "Gauge",
        "title": "Free Image Compressor — hit an exact KB target"
      },
      {
        "href": "/image-converter/",
        "label": "Converter",
        "icon": "ArrowRightLeft",
        "title": "Free Image Converter — all formats in and out"
      },
      {
        "href": "/image-cropper/",
        "label": "Cropper",
        "icon": "Crop",
        "title": "Free Image Cropper"
      },
      {
        "href": "/image-rotator/",
        "label": "Rotator",
        "icon": "RotateCw",
        "title": "Free Image Rotator"
      },
      {
        "href": "/image-flipper/",
        "label": "Flipper",
        "icon": "FlipHorizontal",
        "title": "Free Image Flipper"
      },
      {
        "href": "/bulk-image-resizer/",
        "label": "Bulk Resizer",
        "icon": "Images",
        "title": "Free Bulk Image Resizer"
      },
      {
        "href": "/image-to-pixel/",
        "label": "Pixel Art",
        "icon": "Grid3x3",
        "title": "Free Image to Pixel Art"
      },
      {
        "href": "/image-to-bw/",
        "label": "B&W",
        "icon": "Contrast",
        "title": "Free B&W Converter"
      },
      {
        "href": "/image-to-blur/",
        "label": "Blur",
        "icon": "Aperture",
        "title": "Free Image Blur"
      },
      {
        "href": "/image-upscaler/",
        "label": "Upscaler",
        "icon": "Maximize",
        "title": "Free Image Upscaler"
      },
      {
        "href": "/book-cover-designer/",
        "label": "Book Cover",
        "icon": "BookOpen",
        "title": "Free Book Cover & Label Designer"
      },
      {
        "href": "/label-cover-designer/",
        "label": "Label Designer",
        "icon": "Palette",
        "title": "Free Label & Cover Designer"
      },
      {
        "href": "/image-to-oil-painting/",
        "label": "Oil Painting",
        "icon": "Brush",
        "title": "Free Oil Painting"
      },
      {
        "href": "/image-watermark/",
        "label": "Watermark",
        "icon": "Type",
        "title": "Free Image Watermark"
      },
      {
        "href": "/image-border/",
        "label": "Border",
        "icon": "Square",
        "title": "Free Image Border"
      },
      {
        "href": "/image-color-picker/",
        "label": "Color Picker",
        "icon": "Pipette",
        "title": "Free Color Picker"
      },
      {
        "href": "/image-combiner/",
        "label": "Combiner",
        "icon": "Layers",
        "title": "Free Image Combiner"
      },
      {
        "href": "/image-collage/",
        "label": "Collage",
        "icon": "LayoutGrid",
        "title": "Free Image Collage"
      },
      {
        "href": "/image-splitter/",
        "label": "Splitter",
        "icon": "Grid3x3",
        "title": "Free Image Splitter"
      },
      {
        "href": "/image-exif-remover/",
        "label": "EXIF Remover",
        "icon": "ShieldCheck",
        "title": "Free EXIF Remover"
      },
      {
        "href": "/image-exif-viewer/",
        "label": "EXIF Viewer",
        "icon": "Camera",
        "title": "Free EXIF Viewer"
      }
    ]
  },
  {
    "key": "generator",
    "label": "Generator",
    "fullLabel": "Generators",
    "items": [
      {
        "href": "/generators/",
        "label": "Generator Tools Home",
        "icon": "LayoutGrid",
        "title": "Free Generators — 16 Browser-Based Tools"
      },
      {
        "href": "/password-generator/",
        "label": "Password",
        "icon": "KeyRound",
        "title": "Free Password Generator"
      },
      {
        "href": "/passphrase-generator/",
        "label": "Passphrase",
        "icon": "ShieldCheck",
        "title": "Free Passphrase Generator"
      },
      {
        "href": "/uuid-generator/",
        "label": "UUID",
        "icon": "Fingerprint",
        "title": "Free UUID Generator"
      },
      {
        "href": "/hash-generator/",
        "label": "Hash",
        "icon": "Hash",
        "title": "Free Hash Generator"
      },
      {
        "href": "/color-palette-generator/",
        "label": "Color Palette",
        "icon": "Palette",
        "title": "Free Color Palette Generator"
      },
      {
        "href": "/css-gradient-generator/",
        "label": "CSS Gradient",
        "icon": "Blend",
        "title": "Free CSS Gradient Generator"
      },
      {
        "href": "/box-shadow-generator/",
        "label": "Box Shadow",
        "icon": "Square",
        "title": "Free Box Shadow Generator"
      },
      {
        "href": "/lorem-ipsum-generator/",
        "label": "Lorem Ipsum",
        "icon": "AlignLeft",
        "title": "Free Lorem Ipsum Generator"
      },
      {
        "href": "/base64-encoder-decoder/",
        "label": "Base64",
        "icon": "Binary",
        "title": "Free Base64 Encoder/Decoder"
      },
      {
        "href": "/url-encoder-decoder/",
        "label": "URL Encoder",
        "icon": "LinkIcon",
        "title": "Free URL Encoder/Decoder"
      },
      {
        "href": "/slug-generator/",
        "label": "Slug",
        "icon": "Link2",
        "title": "Free Slug Generator"
      },
      {
        "href": "/text-case-converter/",
        "label": "Text Case",
        "icon": "Type",
        "title": "Free Text Case Converter"
      },
      {
        "href": "/dummy-data-generator/",
        "label": "Dummy Data",
        "icon": "Database",
        "title": "Free Dummy Data Generator"
      },
      {
        "href": "/robots-txt-generator/",
        "label": "Robots.txt",
        "icon": "Bot",
        "title": "Free Robots.txt Generator"
      },
      {
        "href": "/meta-tag-generator/",
        "label": "Meta Tags",
        "icon": "Tag",
        "title": "Free Meta Tag Generator"
      }
    ]
  },
  {
    "key": "pdf",
    "label": "PDF",
    "fullLabel": "PDF Tools",
    "items": [
      {
        "href": "/pdf/",
        "label": "PDF Tools Home",
        "icon": "FileText",
        "title": "Free PDF Tools — 49 Browser-Based Tools"
      },
      {
        "href": "/document-scanner/",
        "label": "Document Scanner",
        "icon": "ScanLine",
        "title": "Free Document Scanner Online — Camera to PDF"
      },
      {
        "href": "/image-to-pdf/",
        "label": "Image→PDF",
        "icon": "Images",
        "title": "Free Image to PDF Converter Online"
      },
      {
        "href": "/pdf-viewer/",
        "label": "Viewer",
        "icon": "BookOpen",
        "title": "Free PDF Viewer Online — Read with Search"
      },
      {
        "href": "/pdf-reader/",
        "label": "Reader",
        "icon": "BookOpen",
        "title": "Free PDF Reader Online — Book Mode Reading"
      },
      {
        "href": "/pdf-edit/",
        "label": "Editor",
        "icon": "Pencil",
        "title": "Free PDF Editor Online — Edit Text, Shapes, Images"
      },
      {
        "href": "/pdf-flipper/",
        "label": "Flipper",
        "icon": "FlipHorizontal",
        "title": "Free PDF Flipper Online — Mirror Pages"
      },
      {
        "href": "/pdf-merger/",
        "label": "Merger",
        "icon": "Merge",
        "title": "Free PDF Merger Online"
      },
      {
        "href": "/pdf-splitter/",
        "label": "Splitter",
        "icon": "Scissors",
        "title": "Free PDF Splitter Online"
      },
      {
        "href": "/pdf-compressor/",
        "label": "Compressor",
        "icon": "Minimize2",
        "title": "Free PDF Compressor Online"
      },
      {
        "href": "/pdf-rotator/",
        "label": "Rotator",
        "icon": "RotateCw",
        "title": "Free PDF Rotator Online"
      },
      {
        "href": "/pdf-crop/",
        "label": "Crop",
        "icon": "Crop",
        "title": "Free PDF Crop Online"
      },
      {
        "href": "/pdf-watermark/",
        "label": "Watermark",
        "icon": "Droplets",
        "title": "Free PDF Watermark Online"
      },
      {
        "href": "/pdf-page-numbers/",
        "label": "Page Numbers",
        "icon": "Hash",
        "title": "Free PDF Page Numbers Online"
      },
      {
        "href": "/pdf-page-remover/",
        "label": "Page Remover",
        "icon": "Trash2",
        "title": "Free PDF Page Remover Online"
      },
      {
        "href": "/pdf-page-reorder/",
        "label": "Page Reorder",
        "icon": "ArrowUpDown",
        "title": "Free PDF Page Reorder Online"
      },
      {
        "href": "/pdf-protect/",
        "label": "Protect",
        "icon": "Lock",
        "title": "Free PDF Password Protect Online"
      },
      {
        "href": "/pdf-unlock/",
        "label": "Unlock",
        "icon": "Unlock",
        "title": "Free PDF Unlock Online"
      },
      {
        "href": "/pdf-to-jpg/",
        "label": "PDF→JPG",
        "icon": "FileImage",
        "title": "Free PDF to JPG Converter"
      },
      {
        "href": "/jpg-to-pdf/",
        "label": "JPG→PDF",
        "icon": "FileText",
        "title": "Free JPG to PDF Converter"
      },
      {
        "href": "/pdf-to-word/",
        "label": "PDF→Word",
        "icon": "FileType",
        "title": "Free PDF to Word (.docx) Converter"
      },
      {
        "href": "/pdf-to-text/",
        "label": "PDF→Text",
        "icon": "AlignLeft",
        "title": "Free PDF to Text Converter"
      },
      {
        "href": "/pdf-to-html/",
        "label": "PDF→HTML",
        "icon": "Code2",
        "title": "Free PDF to HTML Converter"
      },
      {
        "href": "/html-to-pdf/",
        "label": "HTML→PDF",
        "icon": "FileCode",
        "title": "Free HTML to PDF Converter"
      },
      {
        "href": "/pdf-to-markdown/",
        "label": "PDF→Markdown",
        "icon": "Braces",
        "title": "Free PDF to Markdown Converter"
      },
      {
        "href": "/pdf-metadata/",
        "label": "Metadata",
        "icon": "Info",
        "title": "Free PDF Metadata Editor"
      },
      {
        "href": "/pdf-organizer/",
        "label": "Organizer",
        "icon": "LayoutGrid",
        "title": "Free PDF Organizer Online"
      },
      {
        "href": "/pdf-redact/",
        "label": "Redact",
        "icon": "EyeOff",
        "title": "Free PDF Redaction Online"
      },
      {
        "href": "/pdf-sanitize/",
        "label": "Sanitize",
        "icon": "Eraser",
        "title": "Free PDF Sanitizer Online"
      },
      {
        "href": "/pdf-compare/",
        "label": "Compare",
        "icon": "GitCompareArrows",
        "title": "Free PDF Compare Online"
      },
      {
        "href": "/pdf-extract-pages/",
        "label": "Extract Pages",
        "icon": "FileInput",
        "title": "Free PDF Extract Pages Online"
      },
      {
        "href": "/pdf-add-text/",
        "label": "Add Text",
        "icon": "Type",
        "title": "Free Add Text to PDF Online"
      },
      {
        "href": "/pdf-add-image/",
        "label": "Add Image",
        "icon": "ImagePlus",
        "title": "Free Add Image to PDF Online — Put Logo or Photo in PDF"
      },
      {
        "href": "/pdf-booklet/",
        "label": "Booklet",
        "icon": "Columns2",
        "title": "Free PDF Booklet Maker Online — Saddle-Stitch and N-Up"
      },
      {
        "href": "/pdf-form-filler/",
        "label": "Form Filler",
        "icon": "ClipboardList",
        "title": "Free PDF Form Filler Online"
      },
      {
        "href": "/pdf-form-maker/",
        "label": "Form Maker",
        "icon": "Square",
        "title": "Free PDF Form Maker Online — Create Fillable Forms"
      },
      {
        "href": "/pdf-grayscale/",
        "label": "Grayscale",
        "icon": "Contrast",
        "title": "Free PDF Grayscale Converter Online"
      },
      {
        "href": "/pdf-header-footer/",
        "label": "Header-Footer",
        "icon": "AlignCenter",
        "title": "Free PDF Header and Footer Online — with Bates Numbering"
      },
      {
        "href": "/pdf-bates-numbering/",
        "label": "Bates Numbering",
        "icon": "Hash",
        "title": "Free PDF Bates Numbering Online"
      },
      {
        "href": "/pdf-background/",
        "label": "Background",
        "icon": "Palette",
        "title": "Free PDF Background Color Tool Online"
      },
      {
        "href": "/pdf-image-extract/",
        "label": "Image Extract",
        "icon": "Images",
        "title": "Free PDF Image Extractor Online"
      },
      {
        "href": "/pdf-annotate/",
        "label": "Annotate",
        "icon": "Brush",
        "title": "Free PDF Annotate Online — Highlight, Draw, Notes"
      },
      {
        "href": "/pdf-sign/",
        "label": "Sign",
        "icon": "PenTool",
        "title": "Free PDF Sign Online — Type, Draw or Upload a Signature"
      },
      {
        "href": "/pdf-ocr/",
        "label": "OCR",
        "icon": "ScanLine",
        "title": "Free PDF OCR Online — Make Scans Searchable"
      },
      {
        "href": "/text-to-pdf/",
        "label": "Text→PDF",
        "icon": "FileType",
        "title": "Free Text to PDF Converter Online"
      },
      {
        "href": "/blank-pdf/",
        "label": "Blank PDF",
        "icon": "FileStack",
        "title": "Free Blank PDF Maker Online"
      },
      {
        "href": "/pdf-word-count/",
        "label": "Word Count",
        "icon": "ListOrdered",
        "title": "Free PDF Word Counter Online — Words per Page"
      },
      {
        "href": "/pdf-links/",
        "label": "Links",
        "icon": "Link2",
        "title": "Free PDF Link Editor Online — Add or Remove Links"
      },
      {
        "href": "/pdf-attachments/",
        "label": "Attachments",
        "icon": "FileArchive",
        "title": "Free PDF Attachments Manager Online"
      },
      {
        "href": "/pdf-bookmarks/",
        "label": "Bookmarks",
        "icon": "Bookmark",
        "title": "Free PDF Bookmarks Editor Online"
      }
    ]
  }
];
