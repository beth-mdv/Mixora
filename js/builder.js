(() => {
  const { countries, lots, blendFees, roasts, formats, sizes, brewingMethods, hasOption } =
    typeof module !== "undefined" && module.exports
      ? require("./coffee-catalog.js")
      : window.MixoraCoffeeCatalog;

  function calculatePrice(configuration) {
    if (!configuration) return null;
    const { firstLot, secondLot, blendType, ratio, roast, format, packageSize } = configuration;
    if (!hasOption(lots, firstLot) || !hasOption(blendFees, blendType)
      || !hasOption(sizes, packageSize)
      || (secondLot != null && !hasOption(lots, secondLot))
      || (roast != null && !hasOption(roasts, roast))
      || (format != null && !hasOption(formats, format))) {
      return null;
    }

    let unitBeansCost = lots[firstLot].price;
    if (blendType === "custom-blend") {
      if (secondLot == null || secondLot === firstLot
        || !Number.isInteger(ratio) || ratio < 1 || ratio > 99) {
        return null;
      }
      const weightedCost = unitBeansCost * ratio + lots[secondLot].price * (100 - ratio);
      // Round the weighted 250 g beans cost to the nearest kopeck, with ties rounding up.
      unitBeansCost = Math.floor((weightedCost + 50) / 100);
    }

    const packageMultiplier = sizes[packageSize].grams / 250;
    const beansCost = unitBeansCost * packageMultiplier;
    const blendFee = blendFees[blendType] * packageMultiplier;
    const roastFee = (roast == null ? 0 : roasts[roast].fee) * packageMultiplier;
    const formatFee = (format == null ? 0 : formats[format].fee) * packageMultiplier;
    return { beansCost, blendFee, roastFee, formatFee, packageMultiplier, total: beansCost + blendFee + roastFee + formatFee };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { calculatePrice };
    return;
  }

  const builder = document.querySelector(".builder-main");
  const steps = [...builder.querySelectorAll("[data-builder-step]")];
  const currency = new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "UAH",
    currencyDisplay: "narrowSymbol",
    trailingZeroDisplay: "stripIfInteger",
  });
  const radioFields = {
    "lot-step-1": "firstLot",
    "lot-step-2": "secondLot",
    "blend-type": "blendType",
    roast: "roast",
    format: "format",
    package: "packageSize",
  };
  const radioOptions = { firstLot: lots, secondLot: lots, blendType: blendFees, roast: roasts, format: formats, packageSize: sizes };
  const state = {
    step: 0,
    country: "ethiopia",
    firstLot: "ethiopia-a",
    blendType: "custom-blend",
    secondLot: "brazil",
    ratio: 60,
    roast: null,
    format: null,
    brewing: "espresso",
    packageSize: "250g",
    name: "",
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderLots(stepIndex) {
    const isSecond = stepIndex === 1;
    const inputName = isSecond ? "lot-step-2" : "lot-step-1";
    const group = steps[stepIndex].querySelector(".lot-group");
    const options = Object.entries(lots).filter(([id, lot]) => isSecond
      ? id !== state.firstLot
      : lot.country === state.country);

    if (!options.some(([id]) => id === state[radioFields[inputName]])) {
      state[radioFields[inputName]] = isSecond ? null : options[0]?.[0] ?? null;
    }

    const cards = options.map(([id, lot]) => {
      const card = element("label", isSecond ? "lot-card lot-card--step2" : "lot-card");
      const copy = element("span", "lot-copy");
      const meta = element("span", "lot-meta");
      const description = isSecond ? lot.notes : [lot.region, lot.process].filter(Boolean).join(" · ");
      meta.append(element("span", "bean-badge", "Arabica"), document.createTextNode(description));
      copy.append(element("strong", "", lot.name), meta);
      if (!isSecond) copy.append(element("span", "lot-note", lot.notes));

      const input = element("input", "radio-input");
      input.type = "radio";
      input.name = inputName;
      input.value = id;
      input.checked = id === state[radioFields[inputName]];
      const indicator = element("span", "radio-control");
      indicator.setAttribute("aria-hidden", "true");
      card.append(copy, input, indicator);
      return card;
    });

    group.replaceChildren(...cards);
  }

  function renderDropdown(dropdown) {
    const value = state[dropdown.dataset.dropdown];
    dropdown.querySelectorAll('[role="option"]').forEach((option) => {
      const selected = option.dataset.value === value;
      option.setAttribute("aria-selected", selected);
      if (selected) dropdown.querySelector(".dropdown-field span").textContent = option.textContent;
    });
  }

  function renderBlendForm(step, first, second) {
    const isCustom = state.blendType === "custom-blend";
    step.querySelectorAll("[data-custom-blend]").forEach((group) => {
      group.hidden = !isCustom;
      group.disabled = !isCustom;
    });
    if (!isCustom) return;

    const ratio = step.querySelector(".ratio-input");
    const percentages = [state.ratio, 100 - state.ratio];
    const secondName = second?.name ?? "Second lot";
    ratio.value = state.ratio;
    ratio.style.setProperty("--ratio", state.ratio + "%");
    ratio.setAttribute("aria-label", first.name + " blend percentage");
    ratio.setAttribute("aria-valuetext", first.name + " " + percentages[0] + "%, " + secondName + " " + percentages[1] + "%");
    step.querySelector(".ratio-heading strong").textContent = percentages.join("% / ") + "%";
    const [firstLabel, secondLabel] = step.querySelectorAll(".ratio-endpoints span");
    firstLabel.textContent = first.name;
    secondLabel.textContent = secondName;
  }

  function renderPreview(step, first, second, roast) {
    const choice = second ? [first, second] : [first];
    const [origin, processing, roastValue] = step.querySelectorAll(".preview-attribute strong");
    origin.textContent = [...new Set(choice.map((lot) => countries[lot.country]))].join(" + ");
    processing.textContent = [...new Set(choice.map((lot) => lot.process))].join(" + ");
    roastValue.textContent = roast?.name ?? "Not selected";
    roastValue.classList.toggle("preview-unselected", !roast);

    const composition = step.querySelector(".preview-section--composition-populated");
    if (composition) {
      const isCustom = state.blendType === "custom-blend";
      const share = isCustom ? state.ratio : 100;
      const bars = composition.querySelector(".composition-bars");
      bars.style.setProperty("--first-share", share + "fr");
      bars.style.setProperty("--second-share", 100 - share + "fr");
      bars.classList.toggle("composition-bars--single", !isCustom);
      bars.lastElementChild.hidden = !isCustom;
      composition.querySelectorAll(".composition-lots div").forEach((row, index) => {
        row.hidden = index === 1 && !isCustom;
        if (row.hidden) return;
        row.querySelector("strong").textContent = choice[index]?.name ?? "Choose a second lot";
        row.querySelector("span").textContent = (index === 0 ? share : 100 - share) + "%";
      });
    }

    const taste = step.querySelector(".preview-section--taste-populated");
    if (taste) {
      taste.hidden = !roast;
      step.querySelector(".preview-section--taste").hidden = Boolean(roast);
      if (!roast) return;
      taste.querySelectorAll(".taste-row").forEach((row, index) => {
        const rating = roast.taste[index];
        const bar = row.querySelector(".taste-bar");
        bar.setAttribute("role", "img");
        bar.setAttribute("aria-label", rating + " out of 5");
        [...bar.children].forEach((segment, position) => {
          segment.classList.toggle("active", position < rating);
        });
      });
    }
  }

  function renderSummary(step) {
    const wholeBean = state.format === "whole-bean";
    const values = {
      "coffee-format": formats[state.format].name,
      "grind-size": wholeBean ? "Unground" : "—",
      "brewing-method": wholeBean ? brewingMethods[state.brewing] : "—",
      "package-size": sizes[state.packageSize].name + " · " + state.packageSize,
    };
    step.querySelector(".name-input").value = state.name;
    step.querySelectorAll("[data-summary]").forEach((value) => {
      value.textContent = values[value.dataset.summary];
    });
    updateCartButton();
  }

  function priceForStep(index, packageSize = state.packageSize) {
    return calculatePrice({
      ...state,
      blendType: index === 0 ? "single-origin" : state.blendType,
      roast: index >= 2 ? state.roast : null,
      format: index >= 3 ? state.format : null,
      packageSize: index >= 3 ? packageSize : "250g",
    });
  }

  function renderPrices() {
    steps.slice(0, 4).forEach((step, index) => {
      const price = priceForStep(index);
      const estimate = step.querySelector('[data-price="estimate"]');
      estimate.textContent = price ? currency.format(price.total / 100) : "—";
    });

    const price = priceForStep(4);
    steps[4].querySelectorAll("[data-price]").forEach((field) => {
      const key = field.dataset.price;
      if (!price) field.textContent = "—";
      else if (key === "packageMultiplier") field.textContent = state.packageSize + " (×" + price.packageMultiplier + ")";
      else field.textContent = currency.format(price[key] / 100);
    });

    if (state.step === 3) {
      steps[3].querySelectorAll(".package-card").forEach((card) => {
        const size = card.querySelector('[name="package"]').value;
        const quote = priceForStep(3, size);
        card.querySelector("[data-package-price]").textContent = quote ? " · " + currency.format(quote.total / 100) : "";
      });
    }
  }

  function render() {
    const step = steps[state.step];
    const first = lots[state.firstLot];
    const second = state.step > 0 && state.blendType === "custom-blend" ? lots[state.secondLot] : null;
    step.querySelectorAll("[data-dropdown]").forEach(renderDropdown);
    if (state.step === 1) renderBlendForm(step, first, second);
    if (state.step === 3) {
      const brewing = step.querySelector(".brewing-section");
      brewing.hidden = state.format !== "whole-bean";
      brewing.disabled = brewing.hidden;
    }
    renderPreview(step, first, second, state.step >= 2 ? roasts[state.roast] : null);
    if (state.step === 4) renderSummary(step);
    renderPrices();
  }

  function closeDropdown(dropdown, restoreFocus = false) {
    if (!dropdown) return;
    const trigger = dropdown.querySelector(".dropdown-field");
    trigger.setAttribute("aria-expanded", "false");
    dropdown.querySelector(".dropdown-options").hidden = true;
    if (restoreFocus) trigger.focus();
  }

  function openDropdown(dropdown, direction = 1) {
    const trigger = dropdown.querySelector(".dropdown-field");
    trigger.setAttribute("aria-expanded", "true");
    const list = dropdown.querySelector(".dropdown-options");
    list.hidden = false;
    const fallback = direction === 1 ? list.firstElementChild : list.lastElementChild;
    (list.querySelector('[aria-selected="true"]') ?? fallback).focus();
  }

  function syncRadios(step) {
    step.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.checked = input.value === state[radioFields[input.name]];
    });
  }

  function activateStep(index, focusHeading = true) {
    const previous = steps[state.step];
    closeDropdown(previous.querySelector("[data-dropdown]"));
    state.step = index;
    steps.forEach((step, stepIndex) => {
      step.hidden = stepIndex !== index;
      step.inert = step.hidden;
    });
    syncRadios(steps[index]);
    render();
    if (focusHeading) {
      steps[index].querySelector("h1").focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function issueForStep(index) {
    if (index === 0 && (!priceForStep(index) || lots[state.firstLot].country !== state.country)) {
      return ["Choose a coffee lot.", '[name="lot-step-1"]'];
    }
    if (index === 1 && !priceForStep(index)) {
      return ["Choose a different second lot and a blend ratio from 1% to 99%.", '[name="lot-step-2"]'];
    }
    if (index === 2 && !hasOption(roasts, state.roast)) {
      return ["Choose a roast level to continue.", '[name="roast"]'];
    }
    if (index === 3) {
      if (!hasOption(formats, state.format) || !priceForStep(index)) {
        return ["Choose a coffee format and package size.", '[name="format"]'];
      }
      if (state.format === "whole-bean" && !hasOption(brewingMethods, state.brewing)) {
        return ["Choose a brewing method.", ".brewing-section .dropdown-field"];
      }
    }
    return null;
  }

  function hasCartIssue() {
    return steps.slice(0, -1).some((_, index) => issueForStep(index));
  }

  builder.addEventListener("submit", (event) => {
    event.preventDefault();
    const step = steps[state.step];
    if (!step.contains(event.target) || state.step === steps.length - 1) return;
    const issue = issueForStep(state.step);
    if (issue) {
      step.querySelector(".step-error").textContent = issue[0];
      step.querySelector(issue[1])?.focus();
      return;
    }
    activateStep(state.step + 1);
  });

  builder.addEventListener("change", (event) => {
    const input = event.target;
    const step = steps[state.step];
    if (!step.contains(input) || input.type !== "radio" || !input.checked || input.matches(":disabled")) return;
    if (!hasOption(radioFields, input.name)) return;
    const field = radioFields[input.name];
    if (!hasOption(radioOptions[field], input.value)
      || (field === "firstLot" && lots[input.value].country !== state.country)
      || (field === "secondLot" && input.value === state.firstLot)) {
      syncRadios(step);
      return;
    }
    state[field] = input.value;
    if (field === "firstLot") renderLots(1);
    step.querySelector(".step-error").textContent = "";
    render();
  });

  builder.addEventListener("input", (event) => {
    const input = event.target;
    if (!steps[state.step].contains(input)) return;
    if (input.matches(".name-input")) state.name = input.value;
    if (input.matches(".ratio-input:enabled")) {
      state.ratio = input.valueAsNumber;
      render();
    }
  });

  document.addEventListener("click", (event) => {
    const step = steps[state.step];
    const dropdown = step.querySelector("[data-dropdown]");
    if (dropdown && !dropdown.contains(event.target)) closeDropdown(dropdown);
    if (!step.contains(event.target)) return;
    if (event.target.closest("[data-builder-back]")) {
      activateStep(state.step - 1);
      return;
    }
    const trigger = event.target.closest(".dropdown-field");
    if (trigger) {
      if (trigger.getAttribute("aria-expanded") === "true") closeDropdown(dropdown, true);
      else openDropdown(dropdown);
      return;
    }
    const option = event.target.closest(".dropdown-option");
    if (option) {
      const field = dropdown.dataset.dropdown;
      const previousValue = state[field];
      state[field] = option.dataset.value;
      if (field === "country" && state.country !== previousValue) {
        renderLots(0);
        renderLots(1);
      }
      render();
      closeDropdown(dropdown, true);
    }
  });

  builder.addEventListener("keydown", (event) => {
    const dropdown = event.target.closest("[data-dropdown]");
    if (!dropdown) return;
    const trigger = dropdown.querySelector(".dropdown-field");
    const isOpen = trigger.getAttribute("aria-expanded") === "true";
    const { key } = event;
    if (isOpen && (key === "Escape" || key === "Tab")) {
      if (key === "Escape") event.preventDefault();
      closeDropdown(dropdown, true);
      return;
    }
    const last = { Home: 0, End: -1 };
    const direction = { ArrowDown: 1, ArrowUp: -1 };
    if (!Object.hasOwn(last, key) && !Object.hasOwn(direction, key)) return;
    event.preventDefault();
    if (!isOpen) openDropdown(dropdown, direction[key]);
    const options = [...dropdown.querySelectorAll(".dropdown-option")];
    const index = options.indexOf(event.target);
    if (Object.hasOwn(last, key)) options.at(last[key]).focus();
    else if (isOpen) options[Math.max(0, Math.min(options.length - 1, index + direction[key]))].focus();
  });

  builder.addEventListener("focusout", (event) => {
    const dropdown = event.target.closest("[data-dropdown]");
    if (dropdown && event.relatedTarget && !dropdown.contains(event.relatedTarget)) closeDropdown(dropdown);
  });

  const cartSuccessDialog = document.querySelector("#cart-success-dialog");
  const addToCart = builder.querySelector("[data-builder-add-to-cart]");
  const checkoutStatus = builder.querySelector("#checkout-status");
  const cartAvailable = Boolean(addToCart && checkoutStatus && typeof cartSuccessDialog?.showModal === "function"
    && typeof window.MixoraCart?.addItem === "function");
  const cartClickQuietMs = 500;
  let cartAttempt = null;
  let cartQuietUntil = 0;
  let backdropPressed = false;

  function updateCartButton() {
    if (addToCart) addToCart.disabled = !cartAvailable || Boolean(cartAttempt?.saving) || hasCartIssue();
    if (!cartAvailable && checkoutStatus) {
      checkoutStatus.textContent = "Add to cart is unavailable on this page. Reload the page and try again.";
    }
  }

  async function submitCart(event) {
    if (!cartAvailable || cartAttempt || cartSuccessDialog.open || state.step !== 4) return;
    const now = performance.now();
    if (now < cartQuietUntil) {
      cartQuietUntil = now + cartClickQuietMs;
      return;
    }
    checkoutStatus.textContent = "";
    const price = priceForStep(4);
    if (!price || hasCartIssue()) {
      checkoutStatus.textContent = "Review your mix and complete all selections before adding it to the cart.";
      return;
    }

    const isCustom = state.blendType === "custom-blend";
    const selectedLots = [{ id: state.firstLot, name: lots[state.firstLot].name, percentage: isCustom ? state.ratio : 100 }];
    if (isCustom) {
      selectedLots.push({ id: state.secondLot, name: lots[state.secondLot].name, percentage: 100 - state.ratio });
    }

    cartAttempt = {
      saving: true,
      point: event.detail > 0 ? { x: event.clientX, y: event.clientY } : null,
    };
    updateCartButton();
    try {
      await window.MixoraCart.addItem({
        name: state.name,
        blendType: state.blendType,
        lots: selectedLots,
        roast: roasts[state.roast].name,
        format: formats[state.format].name,
        brewingMethod: state.format === "whole-bean" ? brewingMethods[state.brewing] : null,
        packageGrams: sizes[state.packageSize].grams,
        unitPrice: price.total,
        quantity: 1,
      });
      cartAttempt.saving = false;
    } catch (error) {
      cartAttempt = null;
      checkoutStatus.textContent = `Could not add your mix to the cart. ${error.message}`;
      return;
    } finally {
      updateCartButton();
    }
    cartQuietUntil = performance.now() + cartClickQuietMs;
    cartSuccessDialog.showModal();
  }

  function isCartBackdrop(event) {
    if (event.target !== cartSuccessDialog) return false;
    const bounds = cartSuccessDialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX >= bounds.right
      || event.clientY < bounds.top || event.clientY >= bounds.bottom;
  }

  if (cartAvailable) {
    addToCart.addEventListener("click", submitCart);

    cartSuccessDialog.addEventListener("pointerdown", (event) => {
      backdropPressed = isCartBackdrop(event);
    });

    cartSuccessDialog.addEventListener("click", (event) => {
      const now = performance.now();
      const point = cartAttempt?.point;
      // The remaining clicks from Add can land on the newly opened modal or backdrop.
      if (point && event.detail > 0 && now < cartQuietUntil
        && Math.hypot(event.clientX - point.x, event.clientY - point.y) <= 12) {
        event.preventDefault();
        cartQuietUntil = now + cartClickQuietMs;
      } else if (backdropPressed && isCartBackdrop(event)) {
        cartSuccessDialog.close();
      }
      backdropPressed = false;
    }, true);

    cartSuccessDialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const actions = [...cartSuccessDialog.querySelectorAll("a[href], button:enabled")];
      const index = actions.indexOf(document.activeElement);
      if (event.shiftKey ? index <= 0 : index === actions.length - 1) {
        event.preventDefault();
        (event.shiftKey ? actions.at(-1) : actions[0])?.focus();
      }
    });

    cartSuccessDialog.addEventListener("close", () => {
      backdropPressed = false;
      if (cartAttempt) {
        cartAttempt = null;
        cartQuietUntil = performance.now() + cartClickQuietMs;
      }
      if (!addToCart.disabled && !steps[4].hidden) addToCart.focus({ preventScroll: true });
    });
  }

  renderLots(0);
  renderLots(1);
  const requestedStep = Number(window.location.hash.match(/^#step-0([1-5])$/)?.[1] ?? 1) - 1;
  const firstIncomplete = steps.findIndex((_, index) => index < requestedStep && issueForStep(index));
  activateStep(firstIncomplete === -1 ? requestedStep : firstIncomplete, false);
})();
