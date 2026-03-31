const registerForm = document.getElementById("registerForm");
const step1 = document.getElementById("registerStep1");
const step2 = document.getElementById("registerStep2");

function showStep(stepName) {
    if (stepName === "step1") {
        step1.classList.remove("registerStep--hidden");
        step2.classList.add("registerStep--hidden");
    } else {
        step1.classList.add("registerStep--hidden");
        step2.classList.remove("registerStep--hidden");
    }
}

if (registerForm && step1 && step2) {
    registerForm.addEventListener("submit", function (event) {
        const submitter = event.submitter;
        if (!submitter) {
            return;
        }

        if (submitter.id === "goStep2") {
            event.preventDefault();
            showStep("step2");
            return;
        }

        if (submitter.id === "backStep1") {
            event.preventDefault();
            showStep("step1");
        }
    });
}
