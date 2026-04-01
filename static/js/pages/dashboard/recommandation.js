async function addMovieInWatchList(showID, btn) {
    try {
        const response = await fetch(`/api/addwatchlist/${showID}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (response.ok) {
            console.log("Succès:", data.message);
            btn.classList.add('desactive')
            showNotification('success', data.message);
        } else {
            showNotification('error', data.error || data.message);
            console.error("Erreur backend:", data.error || data.message);
        }
        
    } catch (error) {
        showNotification('error', "Erreur réseau:" + error);
        console.error("Erreur réseau:", error);
    }
}
async function removeMovieInWatchList(showID, btn) {
    try {
        const response = await fetch(`/api/deletewatchlist/${showID}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (response.ok) {
            console.log("Succès:", data.message);
            btn.classList.remove('desactive')
            showNotification('success', data.message);
        } else {
            console.error("Erreur backend");
            showNotification('error', "Erreur backend");
        }
        
    } catch (error) {
        showNotification('error', "Erreur réseau:" + error);
        console.error("Erreur réseau:", error);
    }
}

async function rejectMovie(showID, btn) {
    try {
        const response = await fetch(`/api/recommandation-refuse/${showID}`, { // TODO : Confirmer l'URL de la route une fois codé dans le backend
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (response.ok) {
            console.log("Succès:", data.message);
            btn.classList.add('desactive')
            showNotification('success', "Succès:" + data.message);
        } else {
            console.error("Erreur backend:", data.error || data.message);
            showNotification('error', data.error || data.message);
        }
        
    } catch (error) {
        console.error("Erreur réseau:", error);
        showNotification('error', "Erreur réseau:" + error);
    }
}

function displayRecommendations(data) {
    const carouselContainer = document.getElementById('recommandationContent__carsouselContainer');
    const carousel = carouselContainer.querySelector('.carousel'); 
    carousel.innerHTML = "";

    const series = data.series || [];
    if (series.length === 0) {
        carousel.innerHTML = "<p>Aucune recommandation disponible pour le moment.</p>";
        return;
    }

    const createGroup = (parentContainer, isHidden) => {
        let attrs= null
        if (isHidden) {
            attrs = { "aria-hidden": "true" };
        }
        const group = createElement("div", parentContainer, { class: "group", attributes:attrs })

        series.forEach((show, index) => {
            const cardContainer = createElement("div", group, { class: "cardContainer" });
            cardContainer.addEventListener('click', () => {
                buildModalMovie(show.id)
            })
            const card = createElement("div", cardContainer, { class: "card", attributes: {'title': 'Afficher info série'} });
            createElement("span", card, { class: "cardFilm__rank", text: (index + 1) })
            createElement("img", card, { attributes: { "src": show.image, "alt": "Affiche de " + show.name } });
            createElement("p", card, { class: "cardFilm__titre", text: show.name });
            const containerBtns = createElement("div", cardContainer, { class: "recommandationContent__carsouselContainer__containerBtns"})
            const btnWatchList = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnWatchList", text: '💾', attributes: { 'title': 'Enregistrer dans ma watchlist'}})
            const btnNeMinteressePas = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnNeMinteressePas", text: '👎', attributes: { 'title': 'Cette série ne m\'interesse pas'}})
            btnWatchList.addEventListener('click', (e) => {
                if (btnWatchList.classList.contains("desactive")) {
                    removeMovieInWatchList(show.id, btnWatchList)
                } else {
                    addMovieInWatchList(show.id, btnWatchList)
                }
            });
            btnNeMinteressePas.addEventListener('click', (e) => {
                rejectMovie(show.id, btnNeMinteressePas)
            });
        });
    };

    createGroup(carousel, false);
    createGroup(carousel, true); // Pour l'animation CSS infini
}

async function getRecommandations() {
    try {
        const response = await fetch('/api/recommandation', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                console.error("Erreur 401: Utilisateur non connecté.");
                showNotification('error', "Erreur 401: Utilisateur non connecté.");
                return null;
            }
            console.error("Erreur lors de la récupération (Statut:", response.status, ")");
            return null;
        }

        const data = await response.json();
        
        if (data.error) {
            console.error("Erreur API backend:", data.error);
            showNotification('error', "Erreur API backend");
            return null;
        }

        displayRecommendations(data)

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Une erreur réseau est survenue");
        return null;
    }
}

