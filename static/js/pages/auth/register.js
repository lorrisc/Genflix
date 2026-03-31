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

async function get_user_available(form) {
    // Vérifier si le nom d'utilisateur est disponible
    try {
        const formData = new FormData(form);
        lastSubmittedData = Object.fromEntries(formData);

        const response = await fetch('/api/test-username', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(lastSubmittedData)
        });

        const result = await response.json();
        console.log(result);
        
        const errorHTML = step1.querySelector('.errorMsg');
        if (!result.ok) {
            errorHTML.innerHTML = result.error;
            return false
        } else {
            errorHTML.innerHTML = "";
            return true
        }
    } catch (error) {
        console.error('Erreur :', error);
        const errorHTML = step1.querySelector('.errorMsg');
        errorHTML.innerHTML = "Erreur technique, veuillez-ressayer";
    }
    return false
}

async function valider_step1(form) {
    const userAvailable = await get_user_available(form)
    
    if (userAvailable) {
        showStep("step2");
    } else {
        const errorHTML = step1.querySelector('.errorMsg');
        errorHTML.innerHTML = result.error;
    }
}

async function valider_step2(form) {
    // Véritable submit
    // Demander la création de compte à l'API
    try {
        const formData = new FormData(form);
        lastSubmittedData = Object.fromEntries(formData);

        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(lastSubmittedData)
        });

        const result = await response.json();
        
        if (result.ok == true) {
            window.location.href = "/";
        } else {
            const errorHTML = step2.querySelector('.errorMsg');
            errorHTML.innerHTML = result.error;
        }
    } catch (error) {
        console.error('Erreur :', error);
        const errorHTML = step2.querySelector('.errorMsg');
        errorHTML.innerHTML = "Erreur technique, veuillez-ressayer";
    }
}


if (registerForm && step1 && step2 && goStep2 && backStep1) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault(); // Bloque les rechargements de la page
        const isStep1Visible = !step1.classList.contains("registerStep--hidden");
        if (isStep1Visible) {
            valider_step1(registerForm)
        } else {
            valider_step2(registerForm)
        }
    });

    goStep2.addEventListener("click", function () {
        valider_step1(registerForm)
    });

    backStep1.addEventListener("click", function () {
        showStep("step1");
    });
}
