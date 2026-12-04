// Six runway looks, shown in this order. Each look has one model and exactly two pieces.
// All six models come from one transparent sheet and all twelve pieces from another.
// Every box is [x, y, width, height] in pixels on its sheet. `shop` is the category on our
// own rail that holds the closest pieces, so every look leads somewhere you can buy.

export type Box = [x: number, y: number, w: number, h: number];
export type Sheet = { src: string; width: number; height: number };
export type Piece = { name: string; price: string; box: Box; shop: string };
export type Look = { name: string; alt: string; box: Box; pieces: [Piece, Piece] };

export const SHEETS: { models: Sheet; pieces: Sheet } = {
  models: { src: "/runway/models.webp", width: 3556, height: 1882 },
  pieces: { src: "/runway/pieces.webp", width: 2896, height: 2172 },
};

export const LOOKS: Look[] = [
  {
    name: "Shearling & Satin",
    alt: "Look 01: cream shearling jacket and blush satin trousers",
    box: [20, 71, 529, 1742],
    pieces: [
      { name: "Cream Shearling Jacket", price: "₹15,490", box: [125, 51, 529, 640], shop: "jackets" },
      { name: "Blush Satin Trousers", price: "₹8,990", box: [918, 44, 362, 657], shop: "jeans" },
    ],
  },
  {
    name: "Sage Linen Suit",
    alt: "Look 02: sage linen suit with a tan leather belt",
    box: [637, 71, 519, 1742],
    pieces: [
      { name: "Sage Linen Blazer", price: "₹11,990", box: [1558, 54, 506, 646], shop: "coats" },
      { name: "Tan Leather Belt", price: "₹2,990", box: [2297, 266, 463, 196], shop: "accessories" },
    ],
  },
  {
    name: "Satin Trench",
    alt: "Look 03: champagne satin trench dress with a cognac top handle bag",
    box: [1244, 71, 523, 1742],
    pieces: [
      { name: "Satin Trench Dress", price: "₹18,990", box: [204, 729, 376, 687], shop: "dresses" },
      { name: "Cognac Top Handle Bag", price: "₹10,490", box: [875, 838, 455, 457], shop: "accessories" },
    ],
  },
  {
    name: "Silk & Pleats",
    alt: "Look 04: ivory silk shirt and taupe pleated trousers",
    box: [1855, 71, 499, 1742],
    pieces: [
      { name: "Ivory Silk Shirt", price: "₹6,990", box: [1557, 768, 511, 592], shop: "shirts" },
      { name: "Taupe Pleated Trousers", price: "₹5,990", box: [2377, 746, 314, 666], shop: "jeans" },
    ],
  },
  {
    name: "Powder Overcoat",
    alt: "Look 05: powder blue overcoat and ivory wide trousers",
    box: [2442, 71, 509, 1742],
    pieces: [
      { name: "Powder Blue Overcoat", price: "₹16,490", box: [176, 1446, 438, 687], shop: "coats" },
      { name: "Ivory Wide Trousers", price: "₹5,490", box: [920, 1444, 372, 683], shop: "jeans" },
    ],
  },
  {
    name: "Cable & Chino",
    alt: "Look 06: cream cable knit sweater and stone chinos",
    box: [3039, 71, 497, 1742],
    pieces: [
      { name: "Cable Knit Sweater", price: "₹6,490", box: [1552, 1471, 527, 620], shop: "knitwear" },
      { name: "Stone Chinos", price: "₹3,990", box: [2386, 1458, 294, 672], shop: "jeans" },
    ],
  },
];
