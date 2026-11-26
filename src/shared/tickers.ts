import { TickerMatch } from "./types";

interface TickerEntry {
  ticker: string;
  companyName: string;
}

export const DEFAULT_INDEX_TICKER: TickerEntry = {
  ticker: "VOO",
  companyName: "Vanguard S&P 500 ETF",
};

const RETAILER_DOMAIN_MAP: Record<string, TickerEntry> = {
  "amazon.com": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.co.uk": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.ca": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.de": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.fr": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.it": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.es": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.in": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.co.jp": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.com.au": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.ae": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "amazon.sg": { ticker: "AMZN", companyName: "Amazon.com, Inc." },
  "apple.com": { ticker: "AAPL", companyName: "Apple Inc." },
  "walmart.com": { ticker: "WMT", companyName: "Walmart Inc." },
  "flipkart.com": { ticker: "WMT", companyName: "Walmart Inc. (Flipkart parent)" },
  "target.com": { ticker: "TGT", companyName: "Target Corporation" },
  "bestbuy.com": { ticker: "BBY", companyName: "Best Buy Co., Inc." },
  "costco.com": { ticker: "COST", companyName: "Costco Wholesale" },
  "homedepot.com": { ticker: "HD", companyName: "The Home Depot, Inc." },
  "lowes.com": { ticker: "LOW", companyName: "Lowe's Companies, Inc." },
  "ebay.com": { ticker: "EBAY", companyName: "eBay Inc." },
  "etsy.com": { ticker: "ETSY", companyName: "Etsy, Inc." },
  "nike.com": { ticker: "NKE", companyName: "NIKE, Inc." },
  "nike.in": { ticker: "NKE", companyName: "NIKE, Inc." },
  "adidas.com": { ticker: "ADDYY", companyName: "adidas AG" },
  "adidas.co.in": { ticker: "ADDYY", companyName: "adidas AG" },
  "lululemon.com": { ticker: "LULU", companyName: "lululemon athletica" },
  "microsoft.com": { ticker: "MSFT", companyName: "Microsoft Corporation" },
  "store.google.com": { ticker: "GOOGL", companyName: "Alphabet Inc." },
  "dell.com": { ticker: "DELL", companyName: "Dell Technologies Inc." },
  "hp.com": { ticker: "HPQ", companyName: "HP Inc." },
  "sony.com": { ticker: "SONY", companyName: "Sony Group Corporation" },
  "electronics.sony.com": { ticker: "SONY", companyName: "Sony Group Corporation" },
  "shopatsc.com": { ticker: "SONY", companyName: "Sony Group Corporation" },
  "ulta.com": { ticker: "ULTA", companyName: "Ulta Beauty, Inc." },
  "chewy.com": { ticker: "CHWY", companyName: "Chewy, Inc." },
  "wayfair.com": { ticker: "W", companyName: "Wayfair Inc." },
  "gamestop.com": { ticker: "GME", companyName: "GameStop Corp." },
  "nordstrom.com": { ticker: "JWN", companyName: "Nordstrom, Inc." },
  "macys.com": { ticker: "M", companyName: "Macy's, Inc." },
  "gap.com": { ticker: "GAP", companyName: "Gap, Inc." },
  "ralphlauren.com": { ticker: "RL", companyName: "Ralph Lauren Corp." },
  "cvs.com": { ticker: "CVS", companyName: "CVS Health Corp." },
  "walgreens.com": { ticker: "WBA", companyName: "Walgreens Boots Alliance" },
  "sephora.com": { ticker: "LVMUY", companyName: "LVMH Moët Hennessy" },
  "samsung.com": { ticker: "SSNLF", companyName: "Samsung Electronics" },
  "starbucks.com": { ticker: "SBUX", companyName: "Starbucks Corporation" },
  "shopify.com": { ticker: "SHOP", companyName: "Shopify Inc." },
  "nykaa.com": { ticker: "NYKAA.NS", companyName: "FSN E-Commerce (Nykaa)" },
  "croma.com": { ticker: "TRENT.NS", companyName: "Trent Limited (Tata)" },
  "tatacliq.com": { ticker: "TRENT.NS", companyName: "Trent Limited (Tata)" },
  "reliancedigital.in": { ticker: "RELIANCE.NS", companyName: "Reliance Industries" },
  "ajio.com": { ticker: "RELIANCE.NS", companyName: "Reliance Industries" },
  "jiomart.com": { ticker: "RELIANCE.NS", companyName: "Reliance Industries" },
  "myntra.com": { ticker: "WMT", companyName: "Walmart Inc. (Flipkart/Myntra)" },
};

const BRAND_KEYWORD_MAP: Array<[string, TickerEntry]> = [
  ["apple", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["iphone", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["ipad", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["macbook", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["airpods", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["sony", { ticker: "SONY", companyName: "Sony Group Corporation" }],
  ["playstation", { ticker: "SONY", companyName: "Sony Group Corporation" }],
  ["nike", { ticker: "NKE", companyName: "NIKE, Inc." }],
  ["jordan", { ticker: "NKE", companyName: "NIKE, Inc." }],
  ["adidas", { ticker: "ADDYY", companyName: "adidas AG" }],
  ["lululemon", { ticker: "LULU", companyName: "lululemon athletica" }],
  ["microsoft", { ticker: "MSFT", companyName: "Microsoft Corporation" }],
  ["xbox", { ticker: "MSFT", companyName: "Microsoft Corporation" }],
  ["surface", { ticker: "MSFT", companyName: "Microsoft Corporation" }],
  ["google", { ticker: "GOOGL", companyName: "Alphabet Inc." }],
  ["pixel", { ticker: "GOOGL", companyName: "Alphabet Inc." }],
  ["nest", { ticker: "GOOGL", companyName: "Alphabet Inc." }],
  ["amazon", { ticker: "AMZN", companyName: "Amazon.com, Inc." }],
  ["kindle", { ticker: "AMZN", companyName: "Amazon.com, Inc." }],
  ["echo", { ticker: "AMZN", companyName: "Amazon.com, Inc." }],
  ["ring", { ticker: "AMZN", companyName: "Amazon.com, Inc." }],
  ["samsung", { ticker: "SSNLF", companyName: "Samsung Electronics" }],
  ["galaxy", { ticker: "SSNLF", companyName: "Samsung Electronics" }],
  ["nvidia", { ticker: "NVDA", companyName: "NVIDIA Corporation" }],
  ["geforce", { ticker: "NVDA", companyName: "NVIDIA Corporation" }],
  ["amd", { ticker: "AMD", companyName: "Advanced Micro Devices" }],
  ["ryzen", { ticker: "AMD", companyName: "Advanced Micro Devices" }],
  ["intel", { ticker: "INTC", companyName: "Intel Corporation" }],
  ["logitech", { ticker: "LOGI", companyName: "Logitech International" }],
  ["dell", { ticker: "DELL", companyName: "Dell Technologies Inc." }],
  ["alienware", { ticker: "DELL", companyName: "Dell Technologies Inc." }],
  ["hp", { ticker: "HPQ", companyName: "HP Inc." }],
  ["hewlett packard", { ticker: "HPQ", companyName: "HP Inc." }],
  ["lenovo", { ticker: "LNVGY", companyName: "Lenovo Group Limited" }],
  ["nintendo", { ticker: "NTDOY", companyName: "Nintendo Co., Ltd." }],
  ["garmin", { ticker: "GRMN", companyName: "Garmin Ltd." }],
  ["sonos", { ticker: "SONO", companyName: "Sonos, Inc." }],
  ["roku", { ticker: "ROKU", companyName: "Roku, Inc." }],
  ["gopro", { ticker: "GPRO", companyName: "GoPro, Inc." }],
  ["corsair", { ticker: "CRSR", companyName: "Corsair Gaming, Inc." }],
  ["seagate", { ticker: "STX", companyName: "Seagate Technology" }],
  ["western digital", { ticker: "WDC", companyName: "Western Digital Corp." }],
  ["sandisk", { ticker: "WDC", companyName: "Western Digital Corp." }],
  ["meta", { ticker: "META", companyName: "Meta Platforms, Inc." }],
  ["oculus", { ticker: "META", companyName: "Meta Platforms, Inc." }],
  ["quest", { ticker: "META", companyName: "Meta Platforms, Inc." }],
  ["tesla", { ticker: "TSLA", companyName: "Tesla, Inc." }],
  ["disney", { ticker: "DIS", companyName: "The Walt Disney Company" }],
  ["marvel", { ticker: "DIS", companyName: "The Walt Disney Company" }],
  ["crocs", { ticker: "CROX", companyName: "Crocs, Inc." }],
  ["ugg", { ticker: "DECK", companyName: "Deckers Outdoor Corp." }],
  ["hoka", { ticker: "DECK", companyName: "Deckers Outdoor Corp." }],
  ["birkenstock", { ticker: "BIRK", companyName: "Birkenstock Holding" }],
  ["on running", { ticker: "ONON", companyName: "On Holding AG" }],
  ["under armour", { ticker: "UAA", companyName: "Under Armour, Inc." }],
  ["ralph lauren", { ticker: "RL", companyName: "Ralph Lauren Corp." }],
  ["levis", { ticker: "LEVI", companyName: "Levi Strauss & Co." }],
  ["levi's", { ticker: "LEVI", companyName: "Levi Strauss & Co." }],
  ["columbia", { ticker: "COLM", companyName: "Columbia Sportswear" }],
  ["yeti", { ticker: "YETI", companyName: "YETI Holdings, Inc." }],
  ["kitchenaid", { ticker: "WHR", companyName: "Whirlpool Corporation" }],
  ["whirlpool", { ticker: "WHR", companyName: "Whirlpool Corporation" }],
  ["ninjakitchen", { ticker: "SN", companyName: "SharkNinja, Inc." }],
  ["shark", { ticker: "SN", companyName: "SharkNinja, Inc." }],
  ["ninja", { ticker: "SN", companyName: "SharkNinja, Inc." }],
  ["peloton", { ticker: "PTON", companyName: "Peloton Interactive" }],
  ["hasbro", { ticker: "HAS", companyName: "Hasbro, Inc." }],
  ["mattel", { ticker: "MAT", companyName: "Mattel, Inc." }],
  ["barbie", { ticker: "MAT", companyName: "Mattel, Inc." }],
  ["coca-cola", { ticker: "KO", companyName: "The Coca-Cola Company" }],
  ["pepsi", { ticker: "PEP", companyName: "PepsiCo, Inc." }],
  ["starbucks", { ticker: "SBUX", companyName: "Starbucks Corporation" }],
  ["nespresso", { ticker: "NSRGY", companyName: "Nestlé S.A." }],
  ["loreal", { ticker: "LRLCY", companyName: "L'Oréal S.A." }],
  ["l'oreal", { ticker: "LRLCY", companyName: "L'Oréal S.A." }],
  ["estee lauder", { ticker: "EL", companyName: "The Estée Lauder Cos." }],
  ["clinique", { ticker: "EL", companyName: "The Estée Lauder Cos." }],
  ["procter", { ticker: "PG", companyName: "Procter & Gamble Co." }],
  ["gillette", { ticker: "PG", companyName: "Procter & Gamble Co." }],
  ["oral-b", { ticker: "PG", companyName: "Procter & Gamble Co." }],
  ["philips", { ticker: "PHG", companyName: "Koninklijke Philips" }],
  ["sonicare", { ticker: "PHG", companyName: "Koninklijke Philips" }],
  ["panasonic", { ticker: "PCRFY", companyName: "Panasonic Holdings" }],
  ["canon", { ticker: "CAJPY", companyName: "Canon Inc." }],
  ["nikon", { ticker: "NINOY", companyName: "Nikon Corporation" }],
  ["beats", { ticker: "AAPL", companyName: "Apple Inc." }],
  ["titan", { ticker: "TITAN.NS", companyName: "Titan Company Limited" }],
  ["fastrack", { ticker: "TITAN.NS", companyName: "Titan Company Limited" }],
  ["havells", { ticker: "HAVELLS.NS", companyName: "Havells India Limited" }],
  ["voltas", { ticker: "VOLTAS.NS", companyName: "Voltas Limited" }],
  ["bajaj", { ticker: "BAJAJFINSV.NS", companyName: "Bajaj Group" }],
  ["dabur", { ticker: "DABUR.NS", companyName: "Dabur India Limited" }],
  ["nykaa", { ticker: "NYKAA.NS", companyName: "FSN E-Commerce (Nykaa)" }],
];

/**
 * Strips common storefront boilerplate like "Visit the Apple Store" or "Brand: Sony".
 */
export function normalizeBrandString(rawBrand: string | null | undefined): string {
  if (!rawBrand) return "";
  return rawBrand
    .toLowerCase()
    .replace(/^visit\s+the\s+/i, "")
    .replace(/^brand:\s*/i, "")
    .replace(/\s+store$/i, "")
    .replace(/,?\s+(inc\.?|corp\.?|llc|ltd\.?|co\.?)$/i, "")
    .trim();
}

export function normalizeDomain(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "").trim();
}

function matchBrandText(text: string): TickerEntry | null {
  const cleaned = normalizeBrandString(text);
  if (!cleaned) return null;

  for (const [keyword, entry] of BRAND_KEYWORD_MAP) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i");
    if (regex.test(cleaned)) {
      return entry;
    }
  }
  return null;
}

function matchRetailerDomain(domain: string): TickerEntry | null {
  const normalized = normalizeDomain(domain);
  if (RETAILER_DOMAIN_MAP[normalized]) {
    return RETAILER_DOMAIN_MAP[normalized];
  }
  for (const [knownDomain, entry] of Object.entries(RETAILER_DOMAIN_MAP)) {
    if (normalized.endsWith(`.${knownDomain}`)) {
      return entry;
    }
  }
  return null;
}

/**
 * 3-tier smart fallback:
 * 1. Brand ticker (from explicit brand field or product title)
 * 2. Retailer ticker (from website domain)
 * 3. S&P 500 ETF fallback (default VOO, or custom fallback)
 */
export function resolveTicker(params: {
  brand: string | null;
  title: string;
  retailerDomain: string;
  fallbackTicker?: string;
}): TickerMatch {
  if (params.brand) {
    const brandHit = matchBrandText(params.brand);
    if (brandHit && brandHit.ticker !== "VOO") {
      return {
        ...brandHit,
        matchedVia: "brand",
      };
    }
  }

  if (params.title) {
    const titleHit = matchBrandText(params.title);
    if (titleHit && titleHit.ticker !== "VOO") {
      return {
        ...titleHit,
        matchedVia: "brand",
      };
    }
  }

  const retailerHit = matchRetailerDomain(params.retailerDomain);
  if (retailerHit) {
    return {
      ...retailerHit,
      matchedVia: "retailer",
    };
  }

  const fallback = (params.fallbackTicker || DEFAULT_INDEX_TICKER.ticker).toUpperCase();
  return {
    ticker: fallback,
    companyName:
      fallback === "VOO" ? DEFAULT_INDEX_TICKER.companyName : `${fallback} Benchmark`,
    matchedVia: "index",
  };
}
