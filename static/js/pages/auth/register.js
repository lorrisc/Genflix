const registerForm = document.getElementById("registerForm");
const step1 = document.getElementById("registerStep1");
const step2 = document.getElementById("registerStep2");
const goStep2 = document.getElementById("goStep2");
const backStep1 = document.getElementById("backStep1");

function showStep(stepName) {
    if (stepName === "step1") {
        step1.classList.remove("registerStep--hidden");
        step2.classList.add("registerStep--hidden");
    } else {
        step1.classList.add("registerStep--hidden");
        step2.classList.remove("registerStep--hidden");
    }
}

if (registerForm && step1 && step2 && goStep2 && backStep1) {
    goStep2.addEventListener("click", function () {
        showStep("step2");
    });

    backStep1.addEventListener("click", function () {
        showStep("step1");
    });
}
