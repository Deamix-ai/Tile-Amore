export type TileProduct = {
  id: string;
  handle: string;
  title: string;
  brand: string;
  vendor?: string;
  productType?: string;
  style: string[];
  colour: string[];
  room: string[];
  size: string;
  finish: string;
  rRating?: string;
  rectified?: boolean;
  slip?: string;
  slipResistance?: string;
  material?: string;
  thicknessMm?: number;
  boxCoverageM2?: number;
  tilesPerBox?: number;
  pricePerM2GBP: number;
  pricePerBoxGBP: number;
  samplePriceGBP?: number;
  ukca_compliant?: boolean;
  roomSuitability?: string[];
  styleTag?: string[];
  colourVariants?: string[];
  images: {
    id?: string;
    url: string;
    alt: string;
    width: number;
    height: number;
  }[];
  seo: {
    title: string;
    description: string;
  };
  stockStatus: 'in_stock' | 'backorder' | 'discontinued';
  availableForSale: boolean;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  status?: string;
  variants: Array<{
    id: string;
    title: string;
    sku?: string;
    price: {
      amount: string;
      currencyCode: string;
    };
    compareAtPrice?: {
      amount: string;
      currencyCode: string;
    };
    availableForSale: boolean;
    quantityAvailable?: number;
    weight?: number;
    weightUnit?: string;
    barcode?: string;
    inventoryPolicy?: string;
    inventoryManagement?: string;
    image?: {
      id: string;
      url: string;
      altText?: string;
    };
  }>;
  metafields?: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  breadcrumb: string[];
};

// Type alias for consistency
export type Product = TileProduct;

export type SearchFacets = {
  style?: string[];
  colour?: string[];
  room?: string[];
  size?: string[];
  brand?: string[];
  material?: string[];
  finish?: string[];
  rRating?: string[];
  slipResistance?: string[];
  rectified?: boolean;
  ukca_compliant?: boolean;
};

export type SearchResult = {
  products: TileProduct[];
  facets: {
    [key: string]: Array<{ value: string; count: number }>;
  };
  totalCount: number;
  page: number;
  pageSize: number;
};

export type CheckoutLine = {
  variantId: string;
  quantity: number;
};

export type CartItem = {
  product: TileProduct;
  variantId: string;
  quantity: number;
  pricePerUnit: number;
};

export type DeliveryEstimate = {
  postcode: string;
  estimatedDays: number;
  shippingCost: number;
  availability: 'in_stock' | 'backorder' | 'unavailable';
};

export type Review = {
  id: string;
  productHandle?: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  date: string;
  verified: boolean;
};

export type ConsentSettings = {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
};

export type RoomCalculation = {
  length: number;
  width: number;
  wastage: number;
  area: number;
  boxes: number;
  totalCost: number;
};