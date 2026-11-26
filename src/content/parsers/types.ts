import { DetectedProduct } from "../../shared/types";

export interface ParsedProductResult {
  product: DetectedProduct;
  anchorElement: Element | null;
}
