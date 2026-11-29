(() => {
  const countries = { brazil: "Brazil", colombia: "Colombia", ethiopia: "Ethiopia" };
  // Demo prices and fees are in integer kopecks per 250 g.
  const lots = {
    brazil: { country: "brazil", name: "Brazil", process: "Natural", notes: "Chocolate, nutty", price: 33000 },
    colombia: { country: "colombia", name: "Colombia", process: "Washed", notes: "Caramel, citrus", price: 36000 },
    "ethiopia-a": { country: "ethiopia", name: "Ethiopia — Lot A", region: "Sidama", process: "Washed", notes: "Fruity, citrusy", price: 39000 },
    "ethiopia-b": { country: "ethiopia", name: "Ethiopia — Lot B", region: "Guji", process: "Natural", notes: "Berry notes", price: 42000 },
  };
  const blendFees = { "single-origin": 0, "custom-blend": 3000 };
  const roasts = {
    light: { name: "Light", taste: [4, 3, 1, 2], fee: 0 },
    medium: { name: "Medium", taste: [3, 4, 2, 3], fee: 2000 },
    dark: { name: "Dark", taste: [2, 2, 4, 4], fee: 3000 },
  };
  const formats = {
    "whole-bean": { name: "Whole Bean", fee: 0 },
    "ground-coffee": { name: "Ground Coffee", fee: 1000 },
  };
  const sizes = {
    "250g": { name: "Small size", grams: 250 },
    "500g": { name: "Medium size", grams: 500 },
    "1000g": { name: "Large size", grams: 1000 },
  };
  const brewingMethods = {
    espresso: "Espresso machine",
    "pour-over": "Pour-over",
    "french-press": "French press",
  };

  const hasOption = (options, id) => typeof id === "string" && Object.hasOwn(options, id);
  const catalog = Object.freeze({ countries, lots, blendFees, roasts, formats, sizes, brewingMethods, hasOption });
  if (typeof module !== "undefined" && module.exports) module.exports = catalog;
  else window.MixoraCoffeeCatalog = catalog;
})();
