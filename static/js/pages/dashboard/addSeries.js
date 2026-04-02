async function getSeries(searchValue) {
    if (!searchValue || searchValue.trim() === "") {
        return [];
    }

    try {
        const response = await fetch(`/api/search?name_movie=${encodeURIComponent(searchValue)}`);

        if (!response.ok) {
            console.error("Erreur lors de la recherche (Statut:", response.status, ")")
            showNotification('error', "Erreur lors de la recherche.");
            return [];
        }

        const data = await response.json();

        if (data.error) {
            console.error("Erreur API backend:", data.error)
            showNotification('error', "Erreur lors de la recherche.");
            return [];
        }

        return data.shows || []

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Erreur réseau.");
        return []
    }
}
function sendNotation(btnJaimepas, btnneutre, btnjaime, element, container) {
    const submitRating = async (rate) => {
        try {
            const response = await fetch('/addviewed', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    show_id: element.id,
                    rate: rate
                })
            });

            if (!response.ok) {
                console.error("Erreur HTTP lors de l'enregistrement de la note :", response.status);
                showNotification('error', "Erreur lors de l'enregistrement de la note.");
                return;
            }

            const data = await response.json();

            if (data.error) {
                console.error("Erreur serveur :", data.error);
                showNotification('error', "Erreur technique.");
            } else if (data.ok) {
                getHistorique()
                console.log(`La note ${rate} pour "${element.name}" a bien été enregistrée !`);
                showNotification('success', `La note ${rate} pour "${element.name}" a bien été enregistrée !`);
                container.remove();
            }

        } catch (error) {
            console.error("Une erreur réseau est survenue :", error);
            showNotification('error', "Erreur technique.");
        }
    };

    // Attribution des événements click avec les notes correspondantes
    btnJaimepas.addEventListener('click', (e) => {
        submitRating(-1);
    });
    
    btnneutre.addEventListener('click', (e) => {
        submitRating(0);
    });
    
    btnjaime.addEventListener('click', (e) => {
        submitRating(1);
    });
}

function addSerieManager() {
    const btnAddSerie = document.getElementById('viewHistContent__addSerieContainer__btn');
    
    btnAddSerie.addEventListener('click', (e) => {
        const popupAddView = document.getElementById('popupAddView');
        const content = popupAddView.querySelector('.popup__content__content');
        const closeBtn = popupAddView.querySelector('.popup__content__close');
        closeBtn.addEventListener('click', (e) => {
            popupAddView.classList.remove('active')
            return
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                popupAddView.classList.remove('active');
                return
            }
        });
        popupAddView.addEventListener('click', (e) => {
            if (e.target === popupAddView) {
                popupAddView.classList.remove('active');
                return
            }
        });

        
        content.innerHTML = "";

        const inputSearch = createElement("input", content, { attributes: { "type": "text", "placeholder": "Rechercher une série...", "name": "serieName" }});
        const resultSearchContainer = createElement("div", content, { class: "popup__content__content__containerCard" });

        inputSearch.addEventListener('input', async (event) => {
            const searchValue = event.target.value.trim();
            resultSearchContainer.innerHTML = "";

            if (searchValue.length > 2) { 
                const loader = createElement("span", resultSearchContainer, { class: ["loader", 'abs-center']})
                const data = await getSeries(searchValue);
                loader.remove();

                if (data.length === 0) {
                    resultSearchContainer.innerHTML = "";
                    createElement("p", resultSearchContainer, { text: "Aucun résultat trouvé." });
                    return;
                }

                resultSearchContainer.innerHTML = "";
                data.forEach(element => {
                    const eltContainer = createElement("div", resultSearchContainer, { class: "searchPopup_movie"})
                    const card = createElement("div", eltContainer, { class: "card", attributes: {'title': 'Afficher info série'} })
                    createElement("img", card, {attributes:{"src":element.image}})
                    card.addEventListener('click', () => {
                        buildModalMovie(element.id)
                    })
                    const notation = createElement("div", eltContainer, { class: "searchPopup_movie__notation"})
                    const btnJaimepas = createElement("button", notation, { class: "searchPopup_movie__notation__btn__jaimepas", text: '👎'})
                    const btnneutre = createElement("button", notation, { class: "searchPopup_movie__notation__btn__neutre", text: '😐'})
                    const btnjaime = createElement("button", notation, { class: "searchPopup_movie__notation__btn__jaime", text: '🧡'})
                    sendNotation(btnJaimepas, btnneutre, btnjaime, element, eltContainer) // Event listener pour envoyer au back son avis sur la série
                    createElement("h3", eltContainer, { text: element.name})
                });
            }
        });

        popupAddView.classList.add('active');
        inputSearch.focus()
    });
}