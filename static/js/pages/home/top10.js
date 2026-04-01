function displayTop10(data) {
    const carouselContainer = document.querySelector('.carouselContainer');
    const carousel = carouselContainer.querySelector('.carousel'); 
    carousel.innerHTML = "";

    //Carousel récupéré sur : https://blog.logto.io/fr/animation-de-carrousel-defilement-infini-css -->

    const series = data || [];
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
            const card = createElement("div", group, { class: "card" });
            createElement("span", card, { class: "cardFilm__rank", text: (index + 1) })
            createElement("img", card, { attributes: { "src": show.image, "alt": "Affiche de " + show.name } });
            createElement("p", card, { class: "cardFilm__titre", text: show.name });
        });
    };

    createGroup(carousel, false);
    createGroup(carousel, true); // Pour l'animation CSS infini
}

async function getRecommandations() {
    try {
        const response = await fetch('/api/top10', {
            method: 'GET',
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

        displayTop10(data.shows)

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        return null;
    }
}

getRecommandations()
// Duplicata de code par simplicité avec recommandation.js pour le dashboard