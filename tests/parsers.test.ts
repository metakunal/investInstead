import { describe, expect, it } from "vitest";
import { parseProductFromDocument } from "../src/content/parsers";
import { parsePriceText } from "../src/content/parsers/priceUtils";

function makeDoc(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("parsePriceText", () => {
  it("parses US, UK, EU, and Indian formats including space-separated INR and discount prefixes", () => {
    expect(parsePriceText("$1,299.99")).toEqual({ price: 1299.99, currency: "USD" });
    expect(parsePriceText("-40% $119.95")).toEqual({ price: 119.95, currency: "USD" });
    expect(parsePriceText("33% off ₹1,999")).toEqual({ price: 1999, currency: "INR" });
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

  it("parses Shopify PDP sale price, vendor brand, and cart subtotal", () => {
    const pdpDoc = makeDoc(`
      <html>
        <head>
          <meta name="shopify-checkout-api-token" content="abc123" />
          <script type="application/json" data-product-json>
            {"title":"Wool Runner","vendor":"Allbirds","price":9800}
          </script>
        </head>
        <body>
          <h1 class="product__title">Wool Runner</h1>
          <div class="price price--on-sale">
            <s class="price-item price-item--compare">$140.00</s>
            <span class="price-item price-item--sale">$98.00</span>
          </div>
          <form action="/cart/add"><button type="submit">Add to cart</button></form>
        </body>
      </html>
    `);

    const pdpParsed = parseProductFromDocument(
      pdpDoc,
      "https://www.allbirds.com/products/mens-wool-runners",
    );
    expect(pdpParsed).not.toBeNull();
    expect(pdpParsed?.product.title).toBe("Wool Runner");
    expect(pdpParsed?.product.brand).toBe("allbirds");
    expect(pdpParsed?.product.price).toBe(98);
    expect(pdpParsed?.product.currency).toBe("USD");
    expect(pdpParsed?.anchorElement?.classList.contains("price-item--sale")).toBe(true);

    const cartDoc = makeDoc(`
      <html>
        <head><link rel="stylesheet" href="https://cdn.shopify.com/s/files/theme.css" /></head>
        <body>
          <div class="totals__subtotal-value">₹3,499.00</div>
        </body>
      </html>
    `);
    const cartParsed = parseProductFromDocument(
      cartDoc,
      "https://www.boat-lifestyle.com/cart",
    );
    expect(cartParsed?.product.price).toBe(3499);
    expect(cartParsed?.product.currency).toBe("INR");
  });

  it("parses WooCommerce product pages skipping crossed-out regular prices", () => {
    const doc = makeDoc(`
      <html>
        <body class="woocommerce single-product">
          <div class="product">
            <h1 class="product_title">Mechanical Keyboard</h1>
            <p class="price">
              <del><span class="woocommerce-Price-amount">₹3,999.00</span></del>
              <ins><span class="woocommerce-Price-amount">₹2,499.00</span></ins>
            </p>
            <form class="cart">
              <button type="submit" class="single_add_to_cart_button">Add to cart</button>
            </form>
          </div>
        </body>
      </html>
    `);

    const parsed = parseProductFromDocument(doc, "https://example-store.in/product/keyboard");
    expect(parsed).not.toBeNull();
    expect(parsed?.product.title).toBe("Mechanical Keyboard");
    expect(parsed?.product.price).toBe(2499);
    expect(parsed?.product.currency).toBe("INR");
  });

  it("uses universal Buy-Button + Price heuristic on obfuscated Indian & US storefronts", () => {
    const obfuscatedIndiaDoc = makeDoc(`
      <html><body>
        <main>
          <div class="x9a2">
            <h1 class="z1k9">Sony WH-CH720N Wireless Headphones</h1>
            <div class="p8m1">
              <s style="font-size: 14px">₹9,990</s>
              <span class="b3n4" style="font-size: 28px; font-weight: 700">₹7,490</span>
              <span style="font-size: 13px">Save ₹2,500</span>
              <span style="font-size: 13px">₹625/mo EMI</span>
            </div>
            <button type="button">Add to Cart</button>
          </div>
        </main>
      </body></html>
    `);

    const inParsed = parseProductFromDocument(
      obfuscatedIndiaDoc,
      "https://www.flipkart.com/sony-wh-ch720n/p/itm123",
    );
    expect(inParsed).not.toBeNull();
    expect(inParsed?.product.title).toBe("Sony WH-CH720N Wireless Headphones");
    expect(inParsed?.product.price).toBe(7490);
    expect(inParsed?.product.currency).toBe("INR");
    expect(inParsed?.anchorElement?.className).toBe("b3n4");

    const customUsDoc = makeDoc(`
      <html><body>
        <section class="pdp-box">
          <h1>Patagonia Better Sweater Jacket</h1>
          <del>$189.00</del>
          <span class="active-cost" style="font-size: 24px; font-weight: 600">$139.00</span>
          <span>4 payments of $34.75</span>
          <a role="button">Add to Bag</a>
        </section>
      </body></html>
    `);

    const usParsed = parseProductFromDocument(
      customUsDoc,
      "https://www.custom-outdoors.com/better-sweater",
    );
    expect(usParsed).not.toBeNull();
    expect(usParsed?.product.price).toBe(139);
    expect(usParsed?.product.currency).toBe("USD");
  });

  it("does not trigger heuristic on non-shopping articles without a Buy CTA", () => {
    const blogDoc = makeDoc(`
      <html><body>
        <article>
          <h1>Why Laptops Cost $999 in 2026</h1>
          <p>Most flagship ultrabooks start at <span>$999</span> this year.</p>
          <a role="button">Subscribe to Newsletter</a>
        </article>
      </body></html>
    `);

    const parsed = parseProductFromDocument(blogDoc, "https://techblog.example.com/laptops");
    expect(parsed).toBeNull();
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

  it("parses Flipkart React Native Web layout via JSON-LD + exact-price inline anchor", () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            [{
              "@type": "Product",
              "name": "Apple iPhone 15 (Black, 128 GB)",
              "brand": { "name": "APPLE", "@type": "Brand" },
              "offers": { "@type": "Offer", "price": 59900, "priceCurrency": "INR" }
            }]
          </script>
        </head>
        <body>
          <h1 class="v1zwn21n v1zwn27">Apple iPhone 15 (Black, 128 GB)</h1>
          <div class="v1zwn21n v1zwn20" id="fk-price">₹59,900</div>
          <div tabindex="0"><div>Buy now</div></div>
        </body>
      </html>
    `);

    const parsed = parseProductFromDocument(
      doc,
      "https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6ac6485515ae4",
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.product.price).toBe(59900);
    expect(parsed?.product.currency).toBe("INR");
    expect(parsed?.product.brand).toBe("apple");
    expect(parsed?.anchorElement?.id).toBe("fk-price");
  });
});
