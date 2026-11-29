(() => {
  const { lots, blendFees, roasts, formats, sizes, brewingMethods, hasOption } = window.MixoraCoffeeCatalog;
  const storageKey = "mixora.cart.v1";
  const storageError = "Allow site storage in your browser and try again.";
  const corruptError = "The saved cart could not be read. Restore or clear its saved data before trying again.";
  const isText = (value) => typeof value === "string";
  const roastNames = new Set(Object.values(roasts).map((roast) => roast.name));
  const formatNames = new Set(Object.values(formats).map((format) => format.name));
  const packageWeights = new Set(Object.values(sizes).map((size) => size.grams));
  const brewingNames = new Set(Object.values(brewingMethods));

  function isCartItem(item) {
    return item && isText(item.id) && item.id.length > 0 && isText(item.name)
      && hasOption(blendFees, item.blendType)
      && Array.isArray(item.lots) && item.lots.length === (item.blendType === "custom-blend" ? 2 : 1)
      && item.lots.every((lot) => lot && hasOption(lots, lot.id) && lot.name === lots[lot.id].name
        && Number.isInteger(lot.percentage) && lot.percentage > 0 && lot.percentage <= 100)
      && item.lots.reduce((sum, lot) => sum + lot.percentage, 0) === 100
      && new Set(item.lots.map((lot) => lot.id)).size === item.lots.length
      && roastNames.has(item.roast) && formatNames.has(item.format)
      && (item.format === formats["whole-bean"].name
        ? brewingNames.has(item.brewingMethod) : item.brewingMethod === null)
      && packageWeights.has(item.packageGrams)
      && Number.isSafeInteger(item.unitPrice) && item.unitPrice > 0
      && Number.isSafeInteger(item.quantity) && item.quantity > 0;
  }

  function cartTotal(items) {
    return items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  }

  function isCart(items) {
    return Array.isArray(items) && items.every(isCartItem)
      && new Set(items.map((item) => item.id)).size === items.length
      && Number.isSafeInteger(cartTotal(items));
  }

  function readCart() {
    let saved;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      throw new Error(storageError);
    }
    if (saved === null) return [];
    let items;
    try {
      items = JSON.parse(saved);
    } catch {
      throw new Error(corruptError);
    }
    if (!isCart(items)) throw new Error(corruptError);
    return items;
  }

  function updateCart(change) {
    const save = () => {
      const items = change(readCart());
      if (!isCart(items)) throw new Error("Check the cart item or choose a smaller quantity.");
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {
        throw new Error("The cart could not be saved. Check that site storage is allowed and has room.");
      }
      renderBadge(items);
      return items;
    };

    // Serialize updates across tabs when Web Locks is available.
    return navigator.locks ? navigator.locks.request(storageKey, save) : Promise.resolve().then(save);
  }

  function addItem(item) {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)),
      (part) => part.toString(16).padStart(8, "0")).join("");
    return updateCart((items) => [...items, { ...item, id }]);
  }

  function renderBadge(items) {
    const count = items.reduce((total, item) => total + item.quantity, 0);
    document.querySelectorAll("[data-cart-link]").forEach((link) => {
      const badge = link.querySelector("[data-cart-badge]");
      link.setAttribute("aria-label", count
        ? `Shopping cart, ${count} ${count === 1 ? "item" : "items"}`
        : "Shopping cart");
      if (!badge) return;
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.classList.toggle("hidden", count === 0);
      badge.classList.toggle("inline-flex", count > 0);
    });
  }

  window.MixoraCart = Object.freeze({ addItem });

  const page = document.querySelector("[data-cart-page]");
  const list = page?.querySelector("[data-cart-items]");
  const empty = page?.querySelector("[data-cart-empty]");
  const summary = page?.querySelector("[data-cart-summary]");
  const total = page?.querySelector("[data-cart-total]");
  const error = page?.querySelector("[data-cart-error]");
  const currency = new Intl.NumberFormat("uk-UA", {
    style: "currency", currency: "UAH", currencyDisplay: "narrowSymbol",
    trailingZeroDisplay: "stripIfInteger",
  });
  const money = (kopecks) => currency.format(kopecks / 100);

  function renderQuantity(row, item) {
    const quantity = row.querySelector("[data-cart-quantity]");
    quantity.value = item.quantity;
    quantity.defaultValue = item.quantity;
    row.querySelector("[data-cart-line-total]").textContent = money(item.unitPrice * item.quantity);
  }

  function createRow(item) {
    const row = page.querySelector("[data-cart-item-template]").content.firstElementChild.cloneNode(true);
    row.dataset.cartId = item.id;
    const name = item.name.trim() ? item.name : "Custom coffee mix";
    row.querySelector("h2").textContent = name;
    row.querySelector("[data-cart-unit-price]").textContent = money(item.unitPrice);
    const details = [
      ["Blend", item.blendType === "custom-blend" ? "Custom blend" : "Single origin"],
      ["Coffee lots", item.lots.map((lot) => `${lot.name} (${lot.percentage}%)`).join(" + ")],
      ["Roast", item.roast],
      ["Coffee format", item.format],
      ["Package size", `${item.packageGrams} g`],
    ];
    if (item.brewingMethod) details.splice(4, 0, ["Brewing method", item.brewingMethod]);
    row.querySelector("dl").append(...details.map(([term, description]) => {
      const entry = document.createElement("div");
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = term;
      value.textContent = description;
      entry.append(label, value);
      return entry;
    }));
    renderQuantity(row, item);
    row.querySelector("[data-cart-quantity]").setAttribute("aria-label", `Quantity for ${name}`);
    row.querySelector("[data-cart-remove]").setAttribute("aria-label", `Remove ${name}`);
    return row;
  }

  function renderCart(items) {
    if (!page) return;
    error.textContent = "";
    const focused = document.activeElement;
    const focusedId = focused.closest("[data-cart-id]")?.dataset.cartId;
    const field = focused.matches("[data-cart-quantity]") ? "[data-cart-quantity]" : "[data-cart-remove]";
    const existingRows = [...list.children];
    const sameItems = existingRows.length === items.length
      && items.every((item, index) => existingRows[index].dataset.cartId === item.id);
    const rows = sameItems ? existingRows : items.map(createRow);
    if (sameItems) items.forEach((item, index) => renderQuantity(rows[index], item));
    else list.replaceChildren(...rows);
    empty.hidden = items.length > 0;
    summary.hidden = items.length === 0;
    total.textContent = money(cartTotal(items));

    if (focusedId && !sameItems) {
      const row = rows.find((entry) => entry.dataset.cartId === focusedId);
      (row?.querySelector(field) ?? rows[0]?.querySelector("[data-cart-remove]") ?? empty.querySelector("a"))
        .focus({ preventScroll: true });
    }
  }

  function refresh() {
    try {
      const items = readCart();
      renderBadge(items);
      renderCart(items);
    } catch (reason) {
      renderBadge([]);
      if (!page) return;
      list.replaceChildren();
      empty.hidden = true;
      summary.hidden = true;
      error.textContent = reason.message;
    }
  }

  if (page) {
    const editItem = async (event, change) => {
      const row = event.target.closest("[data-cart-id]");
      if (!row) return;
      try {
        renderCart(await updateCart((items) => items.flatMap((item) => (
          item.id === row.dataset.cartId ? change(item) : [item]
        ))));
      } catch (reason) {
        if (event.target.matches("[data-cart-quantity]")) event.target.value = event.target.defaultValue;
        error.textContent = reason.message;
      }
    };
    list.addEventListener("change", (event) => {
      if (!event.target.matches("[data-cart-quantity]")) return;
      const quantity = event.target.valueAsNumber;
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        event.target.value = event.target.defaultValue;
        error.textContent = "Enter a whole quantity of at least 1.";
        return;
      }
      editItem(event, (item) => [{ ...item, quantity }]);
    });
    list.addEventListener("click", (event) => {
      if (event.target.closest("[data-cart-remove]")) editItem(event, () => []);
    });
  }

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) refresh();
  });
  window.addEventListener("pageshow", refresh);
  refresh();
})();
