const watchlistContent = document.getElementById("watchlistContent");
const watchlistStatus = document.getElementById("watchlistStatus");

function setStatus(message) {
    if (!watchlistStatus) return;
    watchlistStatus.textContent = message || "";
}

function clearWatchlist() {
    if (!watchlistContent) return;
    watchlistContent.innerHTML = "";
}

function removeCardFromDom(showId) {
    const card = document.querySelector(`.watchlistCard[data-show-id="${showId}"]`);
    if (card) {
        card.remove();
    }
    if (watchlistContent && watchlistContent.children.length === 0) {
        setStatus("Votre watchlist est vide.");
        showNotification('error', "Votre watchlist est vide.");
    }
}

async function removeFromWatchlist(showId) {
    try {
        const response = await fetch(`/api/deletewatchlist/${showId}`, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            }
        });
        const data = await response.json();

        if (!response.ok) {
            setStatus(data.error || "Erreur lors de la suppression.");
            showNotification('error', "Erreur lors de la suppression.");
            return;
        } else {
            showNotification('success', "Série supprimé de votre watchlist.");
        }

        removeCardFromDom(showId);
    } catch (error) {
        setStatus("Erreur reseau, veuillez reessayer.");
        showNotification('error', "Erreur réseau, veuillez ressayer.");    
    }
}

function createWatchlistCard(show) {
    const card = createElement("article", watchlistContent, {
        class: "watchlistCard",
        attributes: { "data-show-id": show.id }
    });

    const img = createElement("img", card, {
        class: "watchlistCard__poster",
        attributes: {
            src: show.image || "",
            alt: "Affiche de " + (show.name || "serie"),
            'title': 'Afficher info série'
        }
    });
    img.addEventListener('click', () => {
        buildModalMovie(show.id)
    })

    const content = createElement("div", card, { class: "watchlistCard__content" });
    createElement("h3", content, {
        class: "watchlistCard__title",
        text: show.name || "Serie sans titre"
    });

    const noteText = show.rate ? `Note TVMaze: ${show.rate}` : "Note TVMaze indisponible";
    createElement("p", content, {
        class: "watchlistCard__meta",
        text: noteText
    });

    const removeBtn = createElement("button", content, {
        class: ["btn", "main-btn", "watchlistCard__remove"],
        text: "Retirer"
    });

    removeBtn.addEventListener("click", function () {
        removeFromWatchlist(show.id);
    });
}

function renderWatchlist(shows) {
    clearWatchlist();
    if (!Array.isArray(shows) || shows.length === 0) {
        setStatus("Votre watchlist est vide.");
        return;
    }

    setStatus("");
    shows.forEach(function (show) {
        createWatchlistCard(show);
    });
}

async function loadWatchlist() {
    setStatus("Chargement...");
    clearWatchlist();

    try {
        const response = await fetch("/api/getshowswatchlist", { method: "GET" });
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                setStatus("Vous devez etre connecte.");
                showNotification('error', "Vous devez etre connecte.");
                return;
            }
            setStatus(data.error || "Erreur lors du chargement.");
            return;
        }

        renderWatchlist(data.watchlist || []);
    } catch (error) {
        setStatus("Erreur reseau, veuillez reessayer.");
        showNotification('error', "veuillez reessayer.");
    }
}

loadWatchlist();
