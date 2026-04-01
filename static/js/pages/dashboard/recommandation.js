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
            const card = createElement("div", cardContainer, { class: "card" });
            createElement("span", card, { class: "cardFilm__rank", text: (index + 1) })
            createElement("img", card, { attributes: { "src": show.image, "alt": "Affiche de " + show.name } });
            createElement("p", card, { class: "cardFilm__titre", text: show.name });
            const containerBtns = createElement("div", cardContainer, { class: "recommandationContent__carsouselContainer__containerBtns"})
            const btnWatchList = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnWatchList", text: '💾', attributes: { 'title': 'Enregistrer dans ma watchlist'}})
            const btnNeMinteressePas = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnNeMinteressePas", text: '👎', attributes: { 'title': 'Cette série ne m\'interesse pas'}})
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
                return null;
            }
            console.error("Erreur lors de la récupération (Statut:", response.status, ")");
            return null;
        }

        const data = await response.json();
        
        if (data.error) {
            console.error("Erreur API backend:", data.error);
            return null;
        }

        displayRecommendations(data)

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        return null;
    }
}

