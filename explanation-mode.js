"use strict";

document.querySelectorAll('input[name="explanationMode"]').forEach(radio => {
    radio.addEventListener("change", () => {
        document.body.classList.toggle("collapsed-mode", radio.value === "hide");
    });
});
