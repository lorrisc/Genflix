const hatelistContent = document.getElementById("hatelistContent");
const hatelistStatus = document.getElementById("hatelistStatus");

function setHatelistStatus(message) {
    if (!hatelistStatus) return;
    hatelistStatus.textContent = message || "";
}

function clearHatelist() {
    if (!hatelistContent) return;
    hatelistContent.innerHTML = "";
}

function removeHatelistCard(showId) {
    const card = document.querySelector(`.hatelistCard[data-show-id="${showId}"]`);
    if (card) {
        card.remove();
    }
    if (hatelistContent && hatelistContent.children.length === 0) {
        setHatelistStatus("Votre hatelist est vide.");
        showNotification("error", "Votre hatelist est vide.");
    }
}

async function fetchShowById(showId) {
    try {
        const response = await fetch(`/api/shows/${showId}`, { method: "GET" });
        if (!response.ok) {
            return null;
        }
        const data = await response.json();
        return data.show || null;
    } catch (error) {
        return null;
    }
}

async function removeFromHatelist(showId) {
    try {
        const response = await fetch(`/api/deletehatelist/${showId}`, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            }
        });
        const data = await response.json();

        if (!response.ok || data.error) {
            setHatelistStatus(data.error || "Erreur lors de la suppression.");
            showNotification("error", data.error || "Erreur lors de la suppression.");
            return;
        }

        showNotification("success", "Serie retiree de votre hatelist.");
        removeHatelistCard(showId);
    } catch (error) {
        setHatelistStatus("Erreur reseau, veuillez reessayer.");
        showNotification("error", "Erreur reseau, veuillez reessayer.");
    }
}

function createHatelistCard(show) {
    const card = createElement("article", hatelistContent, {
        class: "hatelistCard",
        attributes: { "data-show-id": show.id }
    });

    const img = createElement("img", card, {
        class: "hatelistCard__poster",
        attributes: {
            src: show.image || "",
            alt: "Affiche de " + (show.name || "serie"),
            title: "Afficher info serie"
        }
    });
    img.addEventListener("click", function () {
        buildModalMovie(show.id);
    });

    const content = createElement("div", card, { class: "hatelistCard__content" });
    createElement("h3", content, {
        class: "hatelistCard__title",
        text: show.name || "Serie sans titre"
    });

    const noteText = show.rating ? `Note TVMaze: ${show.rating}` : "Note TVMaze indisponible";
    createElement("p", content, {
        class: "hatelistCard__meta",
        text: noteText
    });

    const removeBtn = createElement("button", content, {
        class: ["btn", "hatelistCard__remove"],
        text: "Retirer le dislike"
    });
    removeBtn.addEventListener("click", function () {
        removeFromHatelist(show.id);
    });
}

function renderHatelist(shows) {
    clearHatelist();
    if (!Array.isArray(shows) || shows.length === 0) {
        setHatelistStatus("Votre hatelist est vide.");
        return;
    }

    setHatelistStatus("");
    shows.forEach(function (show) {
        createHatelistCard(show);
    });
}

async function loadHatelist() {
    setHatelistStatus("Chargement...");
    clearHatelist();

    try {
        const response = await fetch("/api/getshowshatlist", { method: "GET" });
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                setHatelistStatus("Vous devez etre connecte.");
                showNotification("error", "Vous devez etre connecte.");
                return;
            }
            setHatelistStatus(data.error || "Erreur lors du chargement.");
            return;
        }

        const ids = Array.isArray(data.hatelist) ? data.hatelist : [];
        if (ids.length === 0) {
            renderHatelist([]);
            return;
        }

        const shows = await Promise.all(ids.map(function (showId) {
            return fetchShowById(showId);
        }));
        const validShows = shows.filter(function (show) {
            return show && show.id;
        });

        renderHatelist(validShows);
    } catch (error) {
        setHatelistStatus("Erreur reseau, veuillez reessayer.");
        showNotification("error", "Erreur reseau, veuillez reessayer.");
    }
}

loadHatelist();
