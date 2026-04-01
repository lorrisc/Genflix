function displayTop10(series) {
    const top10Container = document.getElementById('top10Content');
    const top10Slider = top10Container.querySelector('.sliderContent');
    top10Slider.innerHTML = ""
    series.forEach((show, index) => {
        const card = createElement("div", top10Slider, { class: "card", attributes: {'title': 'Afficher info série'} })
        card.addEventListener('click', () => {
            buildModalMovie(show.id)
        })
        createElement("span", card, { class: "cardFilm__rank", text: index + 1 })
        createElement("img", card, { attributes: { "src": show.image, alt:"Affiche de " + show.name } })
        createElement("p", card, { class: "cardFilm__titre", text: show.name })
    });
}

async function getTop10() {
    try {
        const response = await fetch('/api/top10');

        if (!response.ok) {
            if (response.status === 401) {
                console.error("Vous devez être connecté pour voir le Top 10");
                showNotification('error', "Erreur 401");
                return;
            }
        }

        const data = await response.json();
        
        if (data.error) {
            console.error("Erreur : " + data.error);
            return;
        }

        displayTop10(data.shows)

    } catch (error) {
        console.error("Erreur:", error);
    }
}