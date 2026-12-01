(() => {
  const player = document.querySelector(".player");
  const video = player?.querySelector("video");
  const fallback = player?.querySelector(".media-fallback");
  const messageEl = fallback?.querySelector(".media-fallback-message");
  const retryBtn = fallback?.querySelector(".retry-media");

  if (!player || !video || !fallback || !messageEl || !retryBtn) {
    return;
  }

  const DEFAULT_ERROR_MESSAGE =
    "Unable to load video. Please check the media source and try again.";
  let retryAttempt = 0;

  for (const source of video.querySelectorAll("source")) {
    const rawSrc = source.getAttribute("src");
    if (rawSrc && !source.dataset.originalSrc) {
      source.dataset.originalSrc = rawSrc;
    }
  }
  const directSrc = video.getAttribute("src");
  if (directSrc && !video.dataset.originalSrc) {
    video.dataset.originalSrc = directSrc;
  }

  function showFallback(message = DEFAULT_ERROR_MESSAGE) {
    player.classList.add("has-media-error");
    messageEl.textContent = message;
    fallback.hidden = false;
    retryBtn.disabled = false;
  }

  function hideFallback() {
    player.classList.remove("has-media-error");
    messageEl.textContent = DEFAULT_ERROR_MESSAGE;
    fallback.hidden = true;
    retryBtn.disabled = false;
  }

  function hasNoPlayableSource() {
    const sources = video.querySelectorAll("source");
    const hasDirectSrc = Boolean(video.getAttribute("src"));
    if (!hasDirectSrc && sources.length === 0) {
      return true;
    }
    return Boolean(video.error) || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
  }

  function evaluateMediaError() {
    queueMicrotask(() => {
      if (hasNoPlayableSource()) {
        showFallback();
      }
    });
  }

  function withRetryParam(rawUrl, attempt) {
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}retry=${attempt}`;
  }

  video.addEventListener("error", evaluateMediaError);
  for (const source of video.querySelectorAll("source")) {
    source.addEventListener("error", evaluateMediaError);
  }

  for (const readyEvent of ["loadedmetadata", "loadeddata", "canplay"]) {
    video.addEventListener(readyEvent, hideFallback);
  }

  retryBtn.addEventListener("click", () => {
    const sources = video.querySelectorAll("source");
    if (!video.getAttribute("src") && sources.length === 0) {
      showFallback();
      return;
    }

    retryAttempt += 1;
    for (const source of sources) {
      const baseSrc = source.dataset.originalSrc || source.getAttribute("src");
      if (baseSrc) {
        source.setAttribute("src", withRetryParam(baseSrc, retryAttempt));
      }
    }
    if (video.hasAttribute("src")) {
      const baseVideoSrc = video.dataset.originalSrc || video.getAttribute("src");
      if (baseVideoSrc) {
        video.setAttribute("src", withRetryParam(baseVideoSrc, retryAttempt));
      }
    }

    retryBtn.disabled = true;
    messageEl.textContent = "Retrying video...";
    video.load();
  });

  if (hasNoPlayableSource()) {
    showFallback();
  }
})();
