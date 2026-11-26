import { describe, expect, it } from "vitest";
import { parseProductFromDocument } from "../src/content/parsers";
import { parsePriceText } from "../src/content/parsers/priceUtils";

function makeDoc(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("parsePriceText", () => {
  it("parses US, UK, EU, and Indian formats including space-separated INR", () => {
    expect(parsePriceText("$1,299.99")).toEqual({ price: 1299.99, currency: "USD" });
    expect(parsePriceText("£89.50")).toEqual({ price: 89.5, currency: "GBP" });
    expect(parsePriceText("€199,95")).toEqual({ price: 199.95, currency: "EUR" });
    expect(parsePriceText("₹24,990")).toEqual({ price: 24990, currency: "INR" });
    expect(parsePriceText("MRP : ₹ 10 795.00")).toEqual({ price: 10795, currency: "INR" });
    expect(parsePriceText("Rs. 2,499")).toEqual({ price: 2499, currency: "INR" });
    expect(parsePriceText("Free")).toBeNull();
  });
});

describe("site parsers", () => {
  it("parses Amazon.com product title, brand, price, and anchor element", () => {
    const doc = makeDoc(`
      <html><body>
        <span id="productTitle">Sony WH-1000XM5 Headphones</span>
        <a id="bylineInfo">Visit the Sony Store</a>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price"><span class="a-offscreen">$348.00</span></span>
          <span class="priceToPay">$348.00</span>
        </div>
      </body></html>
    `);

    const parsed = parseProductFromDocument(doc, "https://www.amazon.com/dp/B09XS7JWHH");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.title).toBe("Sony WH-1000XM5 Headphones");
    expect(parsed?.product.brand).toBe("sony");
    expect(parsed?.product.price).toBe(348);
    expect(parsed?.product.currency).toBe("USD");
    expect(parsed?.product.retailerDomain).toBe("amazon.com");
    expect(parsed?.anchorElement).not.toBeNull();
  });

  it("parses Amazon.in with blank .a-offscreen and skips .aok-hidden blocks", () => {
    const doc = makeDoc(`
      <html><body>
        <span id="productTitle">Apple iPhone 16 (128 GB)</span>
        <a id="bylineInfo">Visit the Apple Store</a>
        <div class="aok-hidden">
          <div id="corePrice_feature_div">
            <span class="priceToPay">₹99,999</span>
          </div>
        </div>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price priceToPay">
            <span class="a-offscreen"> </span>
            <span aria-hidden="true">
              <span class="a-price-symbol">₹</span>
              <span class="a-price-whole">79,900<span class="a-price-decimal">.</span></span>
            </span>
          </span>
        </div>
      </body></html>
    `);

    const parsed = parseProductFromDocument(doc, "https://www.amazon.in/dp/B0CHX2F5QT");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.price).toBe(79900);
    expect(parsed?.product.currency).toBe("INR");
    expect(parsed?.product.brand).toBe("apple");
    expect(parsed?.product.retailerDomain).toBe("amazon.in");
    expect(parsed?.anchorElement?.closest(".aok-hidden")).toBeNull();
  });

  it("parses Nike.com US and Nike India (/in/) product pages", () => {
    const usDoc = makeDoc(`
      <html><body>
        <h1 data-testid="product_title">Nike Air Force 1 '07</h1>
        <span data-lu-target="price" data-testid="currentPrice-container">$115</span>
      </body></html>
    `);
    const usParsed = parseProductFromDocument(
      usDoc,
      "https://www.nike.com/t/air-force-1-07-mens-shoes-jBrhbr/CW2288-111",
    );
    expect(usParsed).not.toBeNull();
    expect(usParsed?.product.brand).toBe("Nike");
    expect(usParsed?.product.price).toBe(115);
    expect(usParsed?.product.currency).toBe("USD");

    const inDoc = makeDoc(`
      <html><body>
        <h1 id="pdp_product_title">Nike Air Force 1 '07</h1>
        <div data-testid="currentPrice-container">MRP : ₹ 10 795.00</div>
      </body></html>
    `);
    const inParsed = parseProductFromDocument(
      inDoc,
      "https://www.nike.com/in/t/air-force-1-07-shoes-WrLlWX/CW2288-111",
    );
    expect(inParsed).not.toBeNull();
    expect(inParsed?.product.price).toBe(10795);
    expect(inParsed?.product.currency).toBe("INR");
  });

  it("parses Apple.com and Apple India without picking monthly EMI", () => {
    const usDoc = makeDoc(`
      <html><body>
        <h1 class="rf-pdp-title">Buy MacBook Air</h1>
        <span class="rc-prices-fullprice">$1,099.00</span>
      </body></html>
    `);

    const parsed = parseProductFromDocument(usDoc, "https://www.apple.com/shop/buy-mac/macbook-air");
    expect(parsed?.product.price).toBe(1099);
    expect(parsed?.product.currency).toBe("USD");

    const inDoc = makeDoc(`
      <html><body>
        <h1 class="rf-pdp-title">Buy iPhone 16</h1>
        <span class="as-price-currentprice as-price-financing">From ₹15690.00 with EMI</span>
        <span class="as-pricepoint-mrp">MRP ₹89900.00</span>
      </body></html>
    `);
    const inParsed = parseProductFromDocument(inDoc, "https://www.apple.com/in/shop/buy-iphone/iphone-16");
    expect(inParsed?.product.price).toBe(89900);
    expect(inParsed?.product.currency).toBe("INR");
  });

  it("supports Schema.org ProductGroup with hasVariant in generic parser", () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            [{
              "@context": "https://schema.org",
              "@type": "ProductGroup",
              "name": "Nike Pegasus 41",
              "brand": { "@type": "Brand", "name": "Nike" },
              "hasVariant": [{
                "@type": "Product",
                "offers": {
                  "@type": "Offer",
                  "price": 140,
                  "priceCurrency": "USD"
                }
              }]
            }]
          </script>
        </head>
        <body>
          <div class="product-price">$140.00</div>
        </body>
      </html>
    `);

    const parsed = parseProductFromDocument(doc, "https://www.example-shoes.com/pegasus-41");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.title).toBe("Nike Pegasus 41");
    expect(parsed?.product.brand).toBe("nike");
    expect(parsed?.product.price).toBe(140);
  });
});
