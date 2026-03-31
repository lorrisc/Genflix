const step1Form = document.getElementById("registerStep1");
const step2Form = document.getElementById("registerStep2");
const backForm = document.getElementById("registerBackForm");

if (step1Form && step2Form) {
    step2Form.style.display = "none";

    step1Form.addEventListener("submit", function (event) {
        event.preventDefault();
        step1Form.style.display = "none";
        step2Form.style.display = "block";
    });
}

if (step1Form && step2Form && backForm) {
    backForm.addEventListener("submit", function (event) {
        event.preventDefault();
        step2Form.style.display = "none";
        step1Form.style.display = "block";
    });
}
