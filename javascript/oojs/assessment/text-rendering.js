const labelForm = document.querySelector('#label-form');
const labelInput = document.querySelector('#ball-label');
const renderedText = document.querySelector('#rendered-text');

labelForm.addEventListener('submit', (event) => {
  event.preventDefault();
  // Labels are plain text. Do not parse a user's label as HTML with innerHTML.
  renderedText.textContent = labelInput.value;
});
