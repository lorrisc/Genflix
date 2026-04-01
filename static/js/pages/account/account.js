const accountForm = document.getElementById("accountForm");
const accountMsg = document.getElementById("accountMsg");
const accountAge = document.getElementById("account_age");
const accountCountry = document.getElementById("account_country");

function setMessage(text, isError) {
    if (!accountMsg) return;
    accountMsg.textContent = text || "";
    accountMsg.classList.remove("is-error", "is-success");
    if (!text) return;
    accountMsg.classList.add(isError ? "is-error" : "is-success");
}

async function loadAccountData() {
    try {
        const response = await fetch("/api/account/me", { method: "GET" });
        const result = await response.json();

        if (!response.ok || !result.ok) {
            return;
        }

        const user = result.user || {};
        if (accountAge) {
            accountAge.value = user.age ?? "";
        }
        if (accountCountry) {
            accountCountry.value = user.country ?? "";
        }
    } catch (error) {
        console.error("Erreur chargement compte:", error);
    }
}

if (accountForm) {
    loadAccountData();

    accountForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        setMessage("", false);

        const payload = {
            age: accountAge ? accountAge.value : "",
            country: accountCountry ? accountCountry.value : "",
        };

        try {
            const response = await fetch("/api/account/update", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            if (!response.ok || !result.ok) {
                setMessage(result.error || "Erreur lors de la mise a jour", true);
                return;
            }

            setMessage("Profil mis a jour avec succes.", false);
        } catch (error) {
            console.error("Erreur mise a jour compte:", error);
            setMessage("Erreur technique, veuillez reessayer.", true);
        }
    });
}
