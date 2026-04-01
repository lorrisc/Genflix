const accountForm = document.getElementById("accountForm");
const accountMsg = document.getElementById("accountMsg");
const accountAge = document.getElementById("account_age");
const accountCountry = document.getElementById("account_country");
const accountPhoto = document.getElementById("account_photo");
const accountPhotoPreview = document.getElementById("accountPhotoPreview");
const defaultPhotoUrl = accountPhotoPreview ? accountPhotoPreview.dataset.defaultPhoto : "";

function setMessage(text, isError) {
    if (!accountMsg) return;
    accountMsg.textContent = text || "";
    accountMsg.classList.remove("is-error", "is-success");
    if (!text) return;
    accountMsg.classList.add(isError ? "is-error" : "is-success");
}

function setPhotoPreview(url) {
    if (!accountPhotoPreview) return;
    accountPhotoPreview.src = url || defaultPhotoUrl;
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
        if (user.photo_url) {
            setPhotoPreview(user.photo_url);
        } else {
            setPhotoPreview(defaultPhotoUrl);
        }
    } catch (error) {
        console.error("Erreur chargement compte:", error);
    }
}

if (accountForm) {
    loadAccountData();

    if (accountPhoto) {
        accountPhoto.addEventListener("change", function () {
            const file = accountPhoto.files && accountPhoto.files[0];
            if (!file) {
                return;
            }
            const tempUrl = URL.createObjectURL(file);
            setPhotoPreview(tempUrl);
        });
    }

    accountForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        setMessage("", false);

        try {
            const file = accountPhoto && accountPhoto.files ? accountPhoto.files[0] : null;
            if (file) {
                const photoFormData = new FormData();
                photoFormData.append("photo", file);

                const uploadResponse = await fetch("/api/account/upload-photo", {
                    method: "POST",
                    body: photoFormData,
                });
                const uploadResult = await uploadResponse.json();
                if (!uploadResponse.ok || !uploadResult.ok) {
                    setMessage(uploadResult.error || "Erreur upload photo", true);
                    return;
                }
                if (uploadResult.photo_url) {
                    setPhotoPreview(uploadResult.photo_url);
                }
            }

            const payload = {
                age: accountAge ? accountAge.value : "",
                country: accountCountry ? accountCountry.value : "",
            };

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
