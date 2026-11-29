(() => {
  const steps = [...document.querySelectorAll("[data-builder-step]")];
  if (!steps.length) {
    return;
  }

  function getStepNumber(step) {
    return Number(step.dataset.builderStep);
  }

  function activateStep(stepNumber) {
    const nextStep = steps.find(
      (step) => getStepNumber(step) === stepNumber,
    );
    if (!nextStep) {
      return;
    }

    steps.forEach((step) => {
      const isActive = step === nextStep;
      step.hidden = !isActive;
      step.setAttribute("aria-hidden", String(!isActive));
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  document.querySelectorAll("[data-builder-next]").forEach((button) => {
    button.addEventListener("click", () => {
      const currentStep = button.closest("[data-builder-step]");
      if (!currentStep) {
        return;
      }
      activateStep(getStepNumber(currentStep) + 1);
    });
  });

  document.querySelectorAll("[data-builder-back]").forEach((button) => {
    button.addEventListener("click", () => {
      const currentStep = button.closest("[data-builder-step]");
      if (!currentStep) {
        return;
      }
      activateStep(getStepNumber(currentStep) - 1);
    });
  });

  const hashStep = Number.parseInt(
    window.location.hash.match(/step-(\d+)/)?.[1] ?? "",
    10,
  );
  const initialStep =
    Number.isInteger(hashStep) && hashStep >= 1 && hashStep <= 5
      ? hashStep
      : 1;

  activateStep(initialStep);
})();
