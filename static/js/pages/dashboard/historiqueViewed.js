function displayHistorique(series) {
    const historiqueContainer = document.getElementById('viewHistContent__carsouselContainer');
    const historiqueSlider = historiqueContainer.querySelector('.sliderContent');
    historiqueSlider.innerHTML = ""
    series.forEach((show, index) => {
        const card = createElement("div", historiqueSlider, { class: "card", attributes: {'title': 'Afficher info série'} })
        card.addEventListener('click', () => {
            buildModalMovie(show.show_id)
        })
        createElement("img", card, { attributes: { "src": show.image, alt:"Affiche de " + show.name } })
        createElement("p", card, { class: "cardFilm__titre", text: show.name })

        let className = null
        let text = null

        if (show.rate == 0) {
            className = 'neutre'
            textVal = '😐'
        } else if (show.rate == 1) {
            className = 'good'
            textVal = '🧡'
        } else if (show.rate == -1) {
            className = 'pasbien'
            textVal = '👎'
        }

        if (className && textVal) {
            const divAvis = createElement("div", card, { class: [className, "card__avisUser"]})
            createElement("p", divAvis, { text:textVal })
        }
    });
}

async function getHistorique() {
    try {
        const response = await fetch('/api/viewed');

        if (!response.ok) {
            if (response.status === 401) {
                console.error("Vous devez être connecté pour voir votre historique");
                showNotification('error', "Erreur 401");
                return;
            }
        }

        const data = await response.json();
        
        if (data.error) {
            console.error("Erreur : " + data.error);
            return;
        }

        displayHistorique(data.viewed)

    } catch (error) {
        console.error("Erreur:", error);
        showNotification('error', "Erreur technique");
    }
}