function displayHistorique(series) {
    const historiqueContainer = document.getElementById('viewHistContent__carsouselContainer');
    const historiqueSlider = historiqueContainer.querySelector('.sliderContent');
    historiqueSlider.innerHTML = ""
    series.forEach((show, index) => {
        const card = createElement("div", historiqueSlider, { class: "card" })
        createElement("img", card, { attributes: { "src": show.image, alt:"Affiche de " + show.name } })
        createElement("p", card, { class: "cardFilm__titre", text: show.name })
    });
}

async function getHistorique() {
    try {
        const response = await fetch('/api/viewed');

        if (!response.ok) {
            if (response.status === 401) {
                console.error("Vous devez être connecté pour voir le Top 10");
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
    }
}