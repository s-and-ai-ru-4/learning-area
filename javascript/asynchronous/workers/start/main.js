// main.js — minimal safe implementation for the workers start template
// Uses textContent (not innerHTML) to prevent XSS when rendering output.

const quota = document.querySelector("#quota");
const generate = document.querySelector("#generate");
const reload = document.querySelector("#reload");
const userInput = document.querySelector("#user-input");
const output = document.querySelector("#output");

// Generate-primes click: display the quota value safely via textContent
generate.addEventListener("click", () => {
  const value = quota.value;
  // Safe: textContent never parses HTML
  output.textContent = `Generating primes up to ${value}…`;
});

// Reload click: reload the page
reload.addEventListener("click", () => {
  document.location.reload();
});
