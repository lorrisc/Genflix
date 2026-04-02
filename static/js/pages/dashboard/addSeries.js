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
                    svgLike = `
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M305 151.1L320 171.8L335 151.1C360 116.5 400.2 96 442.9 96C516.4 96 576 155.6 576 229.1L576 231.7C576 343.9 436.1 474.2 363.1 529.9C350.7 539.3 335.5 544 320 544C304.5 544 289.2 539.4 276.9 529.9C203.9 474.2 64 343.9 64 231.7L64 229.1C64 155.6 123.6 96 197.1 96C239.8 96 280 116.5 305 151.1z"/></svg>
                    `
                    dislikeSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M448 96C474.5 96 496 117.5 496 144C496 150.3 494.7 156.2 492.6 161.7C513 167.2 528 185.8 528 208C528 217.1 525.4 225.6 521 232.9C543.2 237.1 560 256.6 560 280C560 299.7 548.1 316.6 531.1 324C548.1 331.4 560 348.3 560 368C560 394.5 538.5 416 512 416L352 416L380.2 486.4C382.7 492.7 384 499.5 384 506.3L384 510.5C384 537.8 361.9 559.9 334.6 559.9C315.9 559.9 298.8 549.3 290.4 532.6L234.1 420.3C227.4 407 224 392.3 224 377.4L224 190.8C224 171.4 232.9 153 248 140.8L260.2 131.1C288.6 108.4 323.8 96 360.1 96L448 96zM144 160C161.7 160 176 174.3 176 192L176 448C176 465.7 161.7 480 144 480L96 480C78.3 480 64 465.7 64 448L64 192C64 174.3 78.3 160 96 160L144 160z"/></svg>
            `
                    neutreSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M320 576C461.4 576 576 461.4 576 320C576 178.6 461.4 64 320 64C178.6 64 64 178.6 64 320C64 461.4 178.6 576 320 576zM240 240C257.7 240 272 254.3 272 272C272 289.7 257.7 304 240 304C222.3 304 208 289.7 208 272C208 254.3 222.3 240 240 240zM368 272C368 254.3 382.3 240 400 240C417.7 240 432 254.3 432 272C432 289.7 417.7 304 400 304C382.3 304 368 289.7 368 272zM240 384L400 384C413.3 384 424 394.7 424 408C424 421.3 413.3 432 400 432L240 432C226.7 432 216 421.3 216 408C216 394.7 226.7 384 240 384z"/></svg>
            `
                    const notation = createElement("div", eltContainer, { class: "searchPopup_movie__notation"})
                    const btnJaimepas = createElement("button", notation, { class: "searchPopup_movie__notation__btn__jaimepas", html: dislikeSvg})
                    const btnneutre = createElement("button", notation, { class: "searchPopup_movie__notation__btn__neutre", html: neutreSvg})
                    const btnjaime = createElement("button", notation, { class: "searchPopup_movie__notation__btn__jaime", html: svgLike})
                    sendNotation(btnJaimepas, btnneutre, btnjaime, element, eltContainer) // Event listener pour envoyer au back son avis sur la série
                    createElement("h3", eltContainer, { text: element.name})
                });
            }
        });

        popupAddView.classList.add('active');
        inputSearch.focus()
    });
}