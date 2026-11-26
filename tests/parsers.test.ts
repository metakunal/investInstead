import { describe, expect, it } from "vitest";
import { parseProductFromDocument } from "../src/content/parsers";
import { parsePriceText } from "../src/content/parsers/priceUtils";

function makeDoc(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("parsePriceText", () => {
  it("parses US, UK, EU, and Indian formats", () => {
    expect(parsePriceText("$1,299.99")).toEqual({ price: 1299.99, currency: "USD" });
    expect(parsePriceText("£89.50")).toEqual({ price: 89.5, currency: "GBP" });
    expect(parsePriceText("€199,95")).toEqual({ price: 199.95, currency: "EUR" });
    expect(parsePriceText("₹24,990")).toEqual({ price: 24990, currency: "INR" });
    expect(parsePriceText("Free")).toBeNull();
  });
});

describe("site parsers", () => {
  it("parses Amazon product title, brand, price, and anchor element", () => {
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
    expect(parsed?.product.retailerDomain).toBe("amazon.com");
    expect(parsed?.anchorElement).not.toBeNull();
  });

  it("parses Apple product page", () => {
    const doc = makeDoc(`
      <html><body>
        <h1 class="rf-pdp-title">Buy MacBook Air</h1>
        <span class="rc-prices-fullprice">$1,099.00</span>
      </body></html>
    `);

    const parsed = parseProductFromDocument(doc, "https://www.apple.com/shop/buy-mac/macbook-air");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.title).toBe("Buy MacBook Air");
    expect(parsed?.product.brand).toBe("Apple");
    expect(parsed?.product.price).toBe(1099);
    expect(parsed?.anchorElement).not.toBeNull();
  });

  it("falls back to Schema.org JSON-LD on generic e-commerce sites", () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org/",
              "@type": "Product",
              "name": "Air Zoom Pegasus",
              "brand": { "@type": "Brand", "name": "Nike" },
              "offers": {
                "@type": "Offer",
                "priceCurrency": "USD",
                "price": "139.99"
              }
            }
          </script>
        </head>
        <body>
          <div class="product-price">$139.99</div>
        </body>
      </html>
    `);

    const parsed = parseProductFromDocument(doc, "https://www.runningwarehouse.com/pegasus");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.title).toBe("Air Zoom Pegasus");
    expect(parsed?.product.brand).toBe("nike");
    expect(parsed?.product.price).toBe(139.99);
    expect(parsed?.anchorElement?.className).toBe("product-price");
  });
});
