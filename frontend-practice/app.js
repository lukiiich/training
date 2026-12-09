const button = document.querySelector(".workshop button");
const details = document.querySelector("#details");

button.addEventListener("click", () => {
  details.hidden = !details.hidden;
  const isOpen = !details.hidden;
  button.textContent = isOpen ? "Скрыть время" : "Показать время";
  button.setAttribute("aria-expanded", String(isOpen));
});

