(() => {
  const heroRoot = document.querySelector(".hero-pack-swiper");
  const heroName = document.querySelector("[data-hero-product-name]");
  const heroDescription = document.querySelector("[data-hero-product-description]");
  const heroLink = document.querySelector("[data-hero-product-link]");
  const heroPrev = document.querySelector("[data-hero-prev]");
  const heroNext = document.querySelector("[data-hero-next]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let heroSwiper = null;
  let heroAnimationFrame = 0;
  let heroLoopFixFrame = 0;
  let heroResizeFrame = 0;
  let heroTransitionActive = false;
  let heroTransitionDuration = 0;
  let heroTranslateSample;
  let heroGeometry = null;
  const heroFrameRequests = new WeakMap();
  const heroFrameUpgradeAttempts = new WeakSet();
  const heroSlideVisuals = new WeakMap();
  const heroMobileFrameSize = 800;
  const heroDesktopLayout = window.matchMedia("(min-width: 1024px)");
  const heroFrameConcurrency = 3;
  let heroPendingFrames = new Set();
  let heroFramesInFlight = 0;
  let autoplayPreparedIndex = -1;
  let touchStartX = null;
  let touchPrefetchDirection = 0;

  function syncHeroProduct(slide) {
    if (!slide || !heroName || !heroDescription || !heroLink) {
      return;
    }
    heroName.textContent = slide.dataset.productName ?? "";
    heroDescription.textContent = slide.dataset.productDescription ?? "";
    heroLink.href = slide.dataset.productTarget ?? "#products";
  }

  function getAngleWeights(progress) {
    const position = 2 - progress;
    const lower = Math.floor(position);
    const upper = Math.min(4, lower + 1);
    const fraction = position - lower;
    const blend = fraction * fraction * (3 - 2 * fraction);
    const weights = [0, 0, 0, 0, 0];
    weights[lower] += 1 - blend;
    weights[upper] += blend;
    return weights;
  }

  function getHeroSlideVisuals(slide) {
    let visuals = heroSlideVisuals.get(slide);
    if (!visuals) {
      visuals = {
        frames: [...slide.querySelectorAll(".hero-pack-frame")],
        fallback: slide.querySelector(".hero-pack-fallback"),
        wrapper: slide.querySelector(".hero-pack-3d"),
        lastVisibleFrame: null,
      };
      heroSlideVisuals.set(slide, visuals);
    }
    return visuals;
  }

  function getHeroVisualStep(swiper, wrapper) {
    const carouselStep = Math.max(1, swiper.size);
    const packWidth = wrapper?.offsetWidth || carouselStep;
    const sideScale = 1 - 0.24;
    const maximumSideOffset = Math.max(
      0,
      (carouselStep - packWidth * sideScale) / 2,
    );
    const preferredSideOffset = Math.max(
      carouselStep * 0.33,
      packWidth * 0.5,
    );
    return Math.min(preferredSideOffset, maximumSideOffset);
  }

  function setHeroStyle(element, property, value) {
    const text = String(value);
    if (element.style[property] !== text) {
      element.style[property] = text;
    }
  }

  function updateHeroPackSlide(slide, progress = 0, travel = 0, requestedFrames = null) {
    const visuals = getHeroSlideVisuals(slide);
    const { frames, fallback, wrapper } = visuals;
    const boundedProgress = Math.max(-2, Math.min(2, Number(progress) || 0));
    const weights = getAngleWeights(boundedProgress);
    const distance = Math.abs(boundedProgress);
    let missingWeight = 0;
    let visibleFrame = null;
    let visibleWeight = 0;

    frames.forEach((frame, index) => {
      const weight = weights[index] ?? 0;
      if (frame.dataset.loaded === "true") {
        if (weight > visibleWeight) {
          visibleFrame = frame;
          visibleWeight = weight;
        }
      } else {
        weights[index] = 0;
        missingWeight += weight;
        if (
          requestedFrames && weight > 0 && distance < 2 &&
          !heroFrameRequests.has(frame) && !heroPendingFrames.has(frame)
        ) {
          requestedFrames.push(frame);
        }
      }
    });

    if (missingWeight > 0) {
      const heldFrame = visuals.lastVisibleFrame || visibleFrame;
      const heldIndex = frames.indexOf(heldFrame);
      if (heldIndex !== -1) {
        // Keep a decoded angle on screen until the requested blend is ready.
        weights[heldIndex] += missingWeight;
        if (weights[heldIndex] >= visibleWeight) {
          visibleFrame = heldFrame;
        }
        missingWeight = 0;
      }
    }
    if (visibleFrame && distance < 2) {
      visuals.lastVisibleFrame = visibleFrame;
    }
    frames.forEach((frame, index) => setHeroStyle(frame, "opacity", weights[index] ?? 0));
    if (fallback) {
      setHeroStyle(fallback, "opacity", missingWeight);
    }

    const farFadeProgress = Math.max(0, Math.min(1, distance - 1));
    const farFade = farFadeProgress * farFadeProgress * (3 - 2 * farFadeProgress);
    if (wrapper) {
      const horizontalOffset = boundedProgress * travel + boundedProgress * 6;
      setHeroStyle(wrapper, "opacity", 1 - Math.min(distance, 1) * 0.3 - farFade * 0.7);
      setHeroStyle(
        wrapper,
        "transform",
        `translate3d(${horizontalOffset}px, ${distance * 28}px, 0px) ` +
          `scale(${1 - distance * 0.24})`,
      );
    }
    setHeroStyle(slide, "zIndex", Math.round((1 - distance) * 10));
  }

  function getHeroGeometry(swiper) {
    // Swiper rebuilds this grid after sizing. The Hero slides have equal widths.
    const { slidesSizesGrid } = swiper;
    if (heroGeometry?.slidesSizesGrid !== slidesSizesGrid) {
      const spaceBetween = Number.parseFloat(swiper.params.spaceBetween) || 0;
      const step = Math.max(1, (slidesSizesGrid[0] || swiper.size) + spaceBetween);
      const { wrapper } = getHeroSlideVisuals(swiper.slides[0]);
      heroGeometry = { slidesSizesGrid, step, travel: step - getHeroVisualStep(swiper, wrapper) };
    }
    return heroGeometry;
  }

  function getHeroTranslate(swiper) {
    // Sample Swiper's eased CSS transition without flushing layout every frame.
    if (heroTranslateSample === undefined) {
      heroTranslateSample = null;
      const transition = swiper.wrapperEl.getAnimations?.().find(
        ({ transitionProperty }) => transitionProperty === "transform",
      );
      const effect = transition?.effect;
      const keyframes = effect?.getKeyframes();
      if (
        typeof DOMMatrixReadOnly === "function" &&
        keyframes?.length === 2 &&
        keyframes.every(({ transform }) => typeof transform === "string")
      ) {
        const [from, to] = keyframes.map(({ transform }) =>
          transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41,
        );
        heroTranslateSample = { effect, from, to };
      }
    }

    if (heroTranslateSample) {
      const { effect, from, to } = heroTranslateSample;
      const { progress } = effect.getComputedTiming();
      if (progress !== null) {
        const translate = from + (to - from) * progress;
        return swiper.rtlTranslate ? -translate : translate;
      }
    }
    return swiper.getTranslate();
  }

  function getHeroSlideProgress(swiper, slide, index, translate, step) {
    const slidePosition = swiper.slidesGrid[index];
    if (translate === null || slidePosition === undefined) {
      return Number(slide.progress) || 0;
    }
    const progress = -(translate + slidePosition) / step;
    return swiper.rtlTranslate ? -progress : progress;
  }

  function updateHeroSlides(swiper, useVisualPosition = false) {
    if (!swiper.slides.length) {
      return;
    }
    const { step, travel } = getHeroGeometry(swiper);
    const translate = useVisualPosition ? getHeroTranslate(swiper) : null;
    const requestedFrames = heroSwiper && (useVisualPosition || touchPrefetchDirection) ? [] : null;
    swiper.slides.forEach((slide, index) => {
      const progress = getHeroSlideProgress(swiper, slide, index, translate, step);
      updateHeroPackSlide(slide, progress, travel, requestedFrames);
    });
    if (requestedFrames?.length) {
      queueHeroFrames(requestedFrames);
    }
  }

  function updateHeroFrameState(frame, isLoaded) {
    frame.dataset.loaded = String(isLoaded);
    const slide = frame.closest(".swiper-slide");
    if (!slide) {
      return;
    }

    if (heroSwiper) {
      const index = heroSwiper.slides.indexOf(slide);
      const { step, travel } = getHeroGeometry(heroSwiper);
      const translate = heroTransitionActive ? getHeroTranslate(heroSwiper) : null;
      const progress = getHeroSlideProgress(heroSwiper, slide, index, translate, step);
      updateHeroPackSlide(slide, progress, travel);
    } else {
      updateHeroPackSlide(slide);
    }
  }

  function useMobileHeroFrames(view) {
    if (!view || heroDesktopLayout.matches) {
      return false;
    }
    // A square frame with object-fit: contain uses the shorter side of this
    // box. Measure before transforms so the frame can also serve as the center.
    const size = Math.min(view.offsetWidth, view.offsetHeight);
    return size > 0 && size * window.devicePixelRatio <= heroMobileFrameSize;
  }

  function loadHeroImage(image, candidates) {
    const sources = [...new Set(candidates.filter(Boolean))];
    return new Promise((resolve) => {
      let sourceIndex = 0;

      const trySource = () => {
        if (sourceIndex >= sources.length) {
          resolve(false);
          return;
        }

        const source = sources[sourceIndex];
        let handled = false;
        const cleanup = () => {
          handled = true;
          image.removeEventListener("load", handleLoad);
          image.removeEventListener("error", handleError);
        };
        const handleError = () => {
          if (handled) return;
          cleanup();
          sourceIndex += 1;
          trySource();
        };
        const handleLoad = () => {
          if (handled) return;
          cleanup();
          const decoded = typeof image.decode === "function"
            ? image.decode()
            : Promise.resolve();
          decoded.then(
            () => resolve(true),
            () => {
              sourceIndex += 1;
              trySource();
            },
          );
        };

        image.addEventListener("load", handleLoad);
        image.addEventListener("error", handleError);
        if (image.getAttribute("src") !== source) {
          image.setAttribute("src", source);
        }

        if (image.complete) {
          queueMicrotask(() => {
            if (!image.complete) return;
            if (image.naturalWidth > 0) {
              handleLoad();
            } else {
              handleError();
            }
          });
        }
      };

      trySource();
    });
  }

  async function upgradeHeroFrame(frame, sources) {
    // Keep the existing frame painted, and insert the decoded image itself
    // so promoting it to the visible frame does not start another request.
    const replacement = new Image();
    replacement.decoding = frame.decoding;
    if (await loadHeroImage(replacement, sources)) {
      for (const { name, value } of frame.attributes) {
        if (name !== "src") {
          replacement.setAttribute(name, value);
        }
      }
      const slide = frame.closest(".swiper-slide");
      if (slide) {
        const visuals = getHeroSlideVisuals(slide);
        const index = visuals.frames.indexOf(frame);
        if (index !== -1) {
          visuals.frames[index] = replacement;
        }
        if (visuals.lastVisibleFrame === frame) {
          visuals.lastVisibleFrame = replacement;
        }
      }
      heroFrameRequests.set(replacement, Promise.resolve(true));
      frame.replaceWith(replacement);
    }
    return true;
  }

  function loadHeroFrame(frame) {
    const existingRequest = heroFrameRequests.get(frame);
    if (existingRequest) {
      return existingRequest;
    }

    const { src, mobileSrc, fallbackSrc } = frame.dataset;
    const useMobile = mobileSrc && useMobileHeroFrames(frame.parentElement);
    let request;
    if (frame.dataset.loaded === "true") {
      if (useMobile || !mobileSrc || frame.getAttribute("src") !== mobileSrc) {
        return Promise.resolve(true);
      }
      heroFrameUpgradeAttempts.add(frame);
      request = upgradeHeroFrame(frame, [src, fallbackSrc]);
    } else {
      request = loadHeroImage(frame, [useMobile ? mobileSrc : null, src, fallbackSrc])
        .then((loaded) => {
          updateHeroFrameState(frame, loaded);
          if (loaded && useMobile) {
            scheduleHeroFrameUpgrades();
          }
          return loaded;
        });
    }

    heroFrameRequests.set(frame, request);
    return request;
  }

  function startHeroFrameLoads() {
    while (heroFramesInFlight < heroFrameConcurrency && heroPendingFrames.size) {
      const frame = heroPendingFrames.values().next().value;
      heroPendingFrames.delete(frame);
      heroFramesInFlight += 1;
      void loadHeroFrame(frame).then(() => {
        heroFramesInFlight -= 1;
        startHeroFrameLoads();
      });
    }
  }

  function queueHeroFrames(frames, prioritize = false) {
    const pending = frames.filter((frame) => frame && !heroFrameRequests.has(frame));
    if (!pending.length) {
      return;
    }
    if (prioritize) {
      heroPendingFrames = new Set([...pending, ...heroPendingFrames]);
    } else {
      pending.forEach((frame) => heroPendingFrames.add(frame));
    }
    startHeroFrameLoads();
  }

  function scheduleHeroFrameUpgrades() {
    if (heroResizeFrame) {
      return;
    }
    heroResizeFrame = window.requestAnimationFrame(() => {
      heroResizeFrame = 0;
      const view = heroRoot.querySelector(".swiper-slide-active .hero-pack-views");
      if (!view || useMobileHeroFrames(view)) {
        return;
      }
      const upgrades = [...heroRoot.querySelectorAll('.hero-pack-frame[data-mobile-src][data-loaded="true"]')]
        .filter((frame) =>
          frame.getAttribute("src") === frame.dataset.mobileSrc &&
          !heroFrameUpgradeAttempts.has(frame),
        );
      upgrades.forEach((frame) => heroFrameRequests.delete(frame));
      const visibleFrames = heroSwiper ? getHeroComposition(heroSwiper, heroSwiper.realIndex) : [];
      queueHeroFrames([...visibleFrames.filter((frame) => upgrades.includes(frame)), ...upgrades], true);
    });
  }

  function watchHeroPixelRatio() {
    const resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    resolution.addEventListener("change", () => {
      watchHeroPixelRatio();
      scheduleHeroFrameUpgrades();
    }, { once: true });
  }

  function getHeroProductSlides(swiper) {
    return [...swiper.slides].filter((slide) => slide.dataset.productName);
  }

  function getHeroSlideForRealIndex(swiper, realIndex) {
    const slides = getHeroProductSlides(swiper);
    if (!slides.length) {
      return null;
    }
    const normalizedIndex = (realIndex + slides.length) % slides.length;
    return slides.find(
      (slide) => Number(slide.dataset.swiperSlideIndex) === normalizedIndex,
    ) || null;
  }

  function getHeroSlideAngle(swiper, index, angle) {
    return getHeroSlideForRealIndex(swiper, index)?.querySelector(
      `.hero-pack-frame[data-angle="${angle}"]`,
    );
  }

  function getHeroComposition(swiper, center) {
    return [
      getHeroSlideAngle(swiper, center, "front"),
      getHeroSlideAngle(swiper, center - 1, "left-25"),
      getHeroSlideAngle(swiper, center + 1, "right-25"),
    ];
  }

  function prepareHeroMove(swiper, target, direction) {
    const frames = getHeroComposition(swiper, target);
    if (direction) {
      // At each end of a one-slide move, a side pack passes through its outer angle.
      const [outgoingAngle, incomingAngle] = direction > 0
        ? ["left-45", "right-45"]
        : ["right-45", "left-45"];
      frames.push(
        getHeroSlideAngle(swiper, swiper.realIndex - direction, outgoingAngle),
        getHeroSlideAngle(swiper, target + direction, incomingAngle),
      );
    }
    queueHeroFrames(frames, true);
  }

  function getAdjacentIndex(swiper, direction) {
    const total = getHeroProductSlides(swiper).length;
    return total ? (swiper.realIndex + direction + total) % total : -1;
  }

  // Swiper's CSS transition does not report slide progress on every frame.
  function animateHeroSlides(swiper) {
    heroTransitionActive = true;
    if (heroAnimationFrame) {
      return;
    }

    const updateFrame = () => {
      heroAnimationFrame = 0;
      if (!heroTransitionActive || swiper.destroyed) {
        return;
      }

      updateHeroSlides(swiper, true);
      heroAnimationFrame = window.requestAnimationFrame(updateFrame);
    };

    heroAnimationFrame = window.requestAnimationFrame(updateFrame);
  }

  function finishHeroSlideTransition(swiper) {
    heroTransitionActive = false;
    if (heroAnimationFrame) {
      window.cancelAnimationFrame(heroAnimationFrame);
      heroAnimationFrame = 0;
    }
    updateHeroSlides(swiper);
  }

  function scheduleHeroLoopFix(swiper) {
    if (heroLoopFixFrame) {
      window.cancelAnimationFrame(heroLoopFixFrame);
    }

    heroLoopFixFrame = window.requestAnimationFrame(() => {
      heroLoopFixFrame = 0;
      // Let Swiper manage loop corrections while the pointer is down.
      if (swiper.destroyed || swiper.animating || touchStartX !== null) {
        return;
      }

      const previousSlide = swiper.slides.find((slide) =>
        slide.classList.contains("swiper-slide-prev"),
      );
      const nextSlide = swiper.slides.find((slide) =>
        slide.classList.contains("swiper-slide-next"),
      );
      const hasVisiblePack = (slide) =>
        slide &&
        Number(slide.querySelector(".hero-pack-3d")?.style.opacity || 0) > 0;

      if (!hasVisiblePack(previousSlide) || !hasVisiblePack(nextSlide)) {
        swiper.loopFix();
      }
    });
  }

  if (heroRoot) {
    window.addEventListener("resize", scheduleHeroFrameUpgrades);
    watchHeroPixelRatio();
    heroRoot.querySelectorAll(".swiper-slide").forEach((slide) => {
      updateHeroPackSlide(slide);
    });
  }

  if (heroRoot && window.Swiper) {
    heroSwiper = new window.Swiper(heroRoot, {
      loop: true,
      loopAddBlankSlides: false,
      loopAdditionalSlides: 1,
      centeredSlides: true,
      watchSlidesProgress: true,
      initialSlide: 3,
      slidesPerView: 1,
      slidesPerGroup: 1,
      spaceBetween: 0,
      speed: reducedMotion ? 0 : 1100,
      autoplay: reducedMotion
        ? false
        : {
            delay: 3500,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          },
      keyboard: {
        enabled: true,
        onlyInViewport: true,
      },
      touchEventsTarget: "container",
      pagination: {
        el: heroRoot.querySelector(".hero-pack-pagination"),
        clickable: true,
      },
      navigation: {
        prevEl: heroPrev,
        nextEl: heroNext,
      },
      on: {
        touchStart(swiper, event) {
          touchStartX = event.touches?.[0]?.clientX ?? event.clientX ?? null;
          touchPrefetchDirection = 0;
        },
        touchMove(swiper, event) {
          if (touchStartX === null || touchPrefetchDirection !== 0) {
            return;
          }
          const currentX = event.touches?.[0]?.clientX ?? event.clientX;
          if (typeof currentX !== "number" || Math.abs(currentX - touchStartX) < 8) {
            return;
          }
          touchPrefetchDirection = currentX > touchStartX ? -1 : 1;
          prepareHeroMove(
            swiper,
            getAdjacentIndex(swiper, touchPrefetchDirection),
            touchPrefetchDirection,
          );
        },
        touchEnd() {
          touchStartX = null;
          touchPrefetchDirection = 0;
        },
        autoplayTimeLeft(swiper, timeLeft) {
          const preloadThreshold = Number(swiper.params.speed) + 500;
          if (heroSwiper && autoplayPreparedIndex === -1 && timeLeft <= preloadThreshold) {
            const nextIndex = getAdjacentIndex(swiper, 1);
            autoplayPreparedIndex = nextIndex;
            prepareHeroMove(swiper, nextIndex, 1);
          }
        },
        setTransition(swiper, duration) {
          heroTransitionDuration = duration;
          heroTranslateSample = undefined;
        },
        setTranslate(swiper) {
          heroTranslateSample = undefined;
          if (heroTransitionActive || heroTransitionDuration > 0) {
            animateHeroSlides(swiper);
          } else {
            updateHeroSlides(swiper);
          }
        },
        transitionStart(swiper) {
          animateHeroSlides(swiper);
        },
        transitionEnd(swiper) {
          heroTransitionDuration = 0;
          finishHeroSlideTransition(swiper);
          scheduleHeroLoopFix(swiper);
        },
        loopFix(swiper) {
          updateHeroSlides(swiper, heroTransitionActive);
        },
        realIndexChange(swiper) {
          const activeSlide =
            swiper.slides.find(
              (slide) =>
                Number(slide.dataset.swiperSlideIndex) === swiper.realIndex,
            ) || swiper.slides[swiper.activeIndex];
          syncHeroProduct(activeSlide);
          autoplayPreparedIndex = -1;
          if (heroSwiper) {
            queueHeroFrames(getHeroComposition(swiper, swiper.realIndex), true);
          }
          scheduleHeroLoopFix(swiper);
        },
      },
    });

    heroSwiper.slides.forEach((slide) => {
      slide.setAttribute(
        "aria-label",
        `${slide.dataset.productName} coffee blend`,
      );
    });
    updateHeroSlides(heroSwiper);
    const activeSlide = [...heroSwiper.slides].find((slide) =>
      slide.classList.contains("swiper-slide-active"),
    );
    syncHeroProduct(activeSlide);
    queueHeroFrames(getHeroComposition(heroSwiper, heroSwiper.realIndex));

    const prefetchDirection = (direction) => {
      prepareHeroMove(heroSwiper, getAdjacentIndex(heroSwiper, direction), direction);
    };
    [heroPrev, heroNext].forEach((button, index) => {
      if (!button) {
        return;
      }
      const direction = index === 0 ? -1 : 1;
      button.addEventListener("pointerdown", () => prefetchDirection(direction));
      button.addEventListener("click", () => prefetchDirection(direction));
    });

    heroRoot.addEventListener("click", (event) => {
      const bullet = event.target.closest(".hero-pack-pagination .swiper-pagination-bullet");
      const index = heroSwiper.pagination.bullets.indexOf(bullet);
      if (index === -1 || index === heroSwiper.realIndex) {
        return;
      }
      const next = getAdjacentIndex(heroSwiper, 1);
      const previous = getAdjacentIndex(heroSwiper, -1);
      const direction = index === next ? 1 : index === previous ? -1 : 0;
      prepareHeroMove(heroSwiper, index, direction);
    }, true);

    document.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
      }
      if (event.target instanceof HTMLElement &&
          event.target.matches("input, textarea, select, [contenteditable='true']")) {
        return;
      }
      const bounds = heroRoot.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
        return;
      }
      prefetchDirection(event.key === "ArrowLeft" ? -1 : 1);
    }, true);
  } else if (heroRoot) {
    syncHeroProduct(heroRoot.querySelector(".swiper-slide-active"));
    const initialFrame = heroRoot.querySelector(
      ".swiper-slide-active .hero-pack-frame[data-angle=\"front\"]",
    );
    if (initialFrame) {
      void loadHeroFrame(initialFrame);
    }
  }

  const menuButton = document.querySelector(
    'button[aria-controls="mobile-navigation-drawer"]',
  );
  const mobileDrawer = document.getElementById("mobile-navigation-drawer");
  const drawerBackdrop = document.querySelector("[data-drawer-backdrop]");
  const drawerCloseButton = mobileDrawer?.querySelector("[data-drawer-close]");
  const hasMobileNavigation =
    menuButton && mobileDrawer && drawerBackdrop && drawerCloseButton;
  const productGrid = document.querySelector(".product-grid");
  const searchInputs = [...document.querySelectorAll("[data-product-search]")];
  const searchResultLists = [
    ...document.querySelectorAll("[data-search-results]"),
  ];
  const searchStatusElements = [
    ...document.querySelectorAll("[data-search-status]"),
  ];
  const desktopSearchToggle = document.querySelector(
    "[data-desktop-search-toggle]",
  );
  const desktopSearchPanel = document.querySelector(
    "[data-desktop-search-panel]",
  );
  const desktopSearchClose =
    desktopSearchPanel?.querySelector("[data-search-close]");
  const hasDesktopSearch = desktopSearchToggle && desktopSearchPanel;

  if (hasMobileNavigation) {
    const drawerLinks = [...mobileDrawer.querySelectorAll("a[href]")];
    const backgroundElements = [...document.body.children].filter(
      (element) => element !== mobileDrawer && element !== drawerBackdrop,
    );
    let isMenuOpen = false;
    let previousBodyOverflow = "";
    let previousDocumentOverflow = "";
    let previousBackgroundInert = [];

    function setMenuOpen(isOpen, restoreFocus = true) {
      isMenuOpen = isOpen;
      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu",
      );
      mobileDrawer.classList.toggle("pointer-events-none", !isOpen);
      mobileDrawer.toggleAttribute("data-open", isOpen);
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
      mobileDrawer.inert = !isOpen;

      drawerBackdrop.classList.toggle("pointer-events-none", !isOpen);
      drawerBackdrop.toggleAttribute("data-open", isOpen);
      drawerBackdrop.inert = !isOpen;

      if (isOpen) {
        previousBodyOverflow = document.body.style.overflow;
        previousDocumentOverflow = document.documentElement.style.overflow;
        previousBackgroundInert = backgroundElements.map(
          (element) => element.inert,
        );
        backgroundElements.forEach((element) => {
          element.inert = true;
        });
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        drawerCloseButton.focus();
      } else {
        document.body.style.overflow = previousBodyOverflow;
        document.documentElement.style.overflow = previousDocumentOverflow;
        backgroundElements.forEach((element, index) => {
          element.inert = previousBackgroundInert[index];
        });
        if (restoreFocus) {
          menuButton.focus();
        }
      }
    }

    menuButton.addEventListener("click", () => {
      setMenuOpen(!isMenuOpen);
    });
    drawerCloseButton.addEventListener("click", () => setMenuOpen(false));
    drawerBackdrop.addEventListener("click", () => setMenuOpen(false));
    drawerLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    mobileDrawer.addEventListener("click", (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-search-result]")
      ) {
        setMenuOpen(false, Boolean(productGrid));
        if (productGrid) {
          window.setTimeout(() => menuButton.focus(), 0);
        }
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!isMenuOpen) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }

      if (event.key === "Tab") {
        const focusableElements = [
          ...mobileDrawer.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), a[href]',
          ),
        ].filter((element) => element.getClientRects().length > 0);
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (!firstElement || !lastElement) {
          return;
        }

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === lastElement
        ) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768 && isMenuOpen) {
        setMenuOpen(false, false);
        document.querySelector("#primary-navigation a")?.focus();
      }
    });
  }

  if (searchInputs.length === 0 || searchResultLists.length === 0) {
    return;
  }

  const coffeeBlends = [
    {
      name: "Morning Ritual",
      details: "Balance · Choco · Nutty",
      keywords: ["chocolate", "cocoa", "nutty", "morning"],
      target: "product-morning-ritual",
    },
    {
      name: "Citrus Bloom",
      details: "Bright · Floral · Citrus",
      keywords: ["citrus", "orange", "floral", "fruity"],
      target: "product-citrus-bloom",
    },
    {
      name: "After Dark",
      details: "Bold · Cocoa · Roasty",
      keywords: ["dark", "cocoa", "chocolate", "roasty"],
      target: "product-after-dark",
    },
    {
      name: "Daily Balance",
      details: "Sweet · Caramel · Smooth",
      keywords: ["daily", "caramel", "sweet", "smooth"],
      target: "product-daily-balance",
    },
  ];
  let isDesktopSearchOpen = false;

  function renderSearchResults(blends) {
    searchResultLists.forEach((list) => {
      if (blends.length === 0) {
        const emptyState = document.createElement("li");
        emptyState.className =
          "px-2 py-3 font-[Inter,sans-serif] text-sm text-[#27140D]/70";
        emptyState.textContent = "No coffee blends found";
        list.replaceChildren(emptyState);
        return;
      }

      const items = blends.map((blend) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const name = document.createElement("span");
        const details = document.createElement("span");

        link.className =
          "flex flex-col gap-1 border-b border-[#B9A99C] px-2 py-3 font-[Inter,sans-serif] transition-colors hover:bg-[#FC4696]/10 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FC4696]";
        link.href = `${productGrid ? "" : "index.html#"}${blend.target}`;
        link.dataset.searchResult = "true";
        name.className = "text-sm font-semibold";
        name.textContent = blend.name;
        details.className = "text-xs text-[#27140D]/70";
        details.textContent = blend.details;
        link.append(name, details);
        item.append(link);
        return item;
      });

      list.replaceChildren(...items);
    });

    const status =
      blends.length === 0
        ? "No coffee blends found"
        : `${blends.length} coffee ${
            blends.length === 1 ? "blend" : "blends"
          } found`;
    searchStatusElements.forEach((element) => {
      element.textContent = status;
    });
  }

  function updateSearchResults(query) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    const matchingBlends = coffeeBlends.filter((blend) => {
      const searchableText = [blend.name, blend.details, ...blend.keywords]
        .join(" ")
        .toLocaleLowerCase();
      return terms.every((term) => searchableText.includes(term));
    });

    renderSearchResults(matchingBlends);
  }

  function setDesktopSearchOpen(isOpen, restoreFocus = true) {
    if (!hasDesktopSearch) {
      return;
    }

    isDesktopSearchOpen = isOpen;
    desktopSearchToggle.setAttribute("aria-expanded", String(isOpen));
    desktopSearchPanel.classList.toggle("hidden", !isOpen);
    desktopSearchPanel.setAttribute("aria-hidden", String(!isOpen));
    desktopSearchPanel.inert = !isOpen;

    if (isOpen) {
      desktopSearchPanel.querySelector("[data-product-search]")?.focus();
    } else if (restoreFocus) {
      desktopSearchToggle.focus();
    }
  }

  searchInputs.forEach((input) => {
    input.addEventListener("input", () => {
      searchInputs.forEach((otherInput) => {
        if (otherInput !== input) {
          otherInput.value = input.value;
        }
      });
      updateSearchResults(input.value);
    });

    input.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
        return;
      }

      const resultsContainer = input.closest("form")?.parentElement;
      const results = [
        ...(resultsContainer?.querySelectorAll("[data-search-result]") ?? []),
      ];
      const target = event.key === "ArrowDown" ? results[0] : results.at(-1);
      if (target) {
        event.preventDefault();
        target.focus();
      }
    });
  });

  document.querySelectorAll("[data-search-form]").forEach((form) => {
    form.addEventListener("submit", (event) => event.preventDefault());

    const clearButton = form.querySelector("[data-search-clear]");
    clearButton?.addEventListener("click", () => {
      const input = form.querySelector("[data-product-search]");
      if (!input) {
        return;
      }
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });

    form.querySelector("[data-search-results]")?.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return;
        }

        const results = [
          ...event.currentTarget.querySelectorAll("[data-search-result]"),
        ];
        const currentIndex = results.indexOf(event.target);
        const nextIndex =
          event.key === "ArrowDown"
            ? Math.min(currentIndex + 1, results.length - 1)
            : Math.max(currentIndex - 1, 0);
        if (results[nextIndex]) {
          event.preventDefault();
          results[nextIndex].focus();
        }
      },
    );
  });

  if (hasDesktopSearch) {
    desktopSearchToggle.addEventListener("click", () => {
      setDesktopSearchOpen(!isDesktopSearchOpen);
    });
    desktopSearchClose?.addEventListener("click", () => {
      setDesktopSearchOpen(false);
    });
    desktopSearchPanel.addEventListener("click", (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-search-result]")
      ) {
        setDesktopSearchOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isDesktopSearchOpen) {
        event.preventDefault();
        setDesktopSearchOpen(false);
      }
    });

    document.addEventListener("click", (event) => {
      if (
        isDesktopSearchOpen &&
        !desktopSearchPanel.contains(event.target) &&
        !desktopSearchToggle.contains(event.target)
      ) {
        setDesktopSearchOpen(false, false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth < 768 && isDesktopSearchOpen) {
        setDesktopSearchOpen(false, false);
      }
    });
  }

  updateSearchResults("");
})();
