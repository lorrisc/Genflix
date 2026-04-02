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
        const response = await fetch(`/api/addhatelist/${showID}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (response.ok) {
            console.log("Succès:", data.message);
            btn.classList.add('desactive')
            showNotification('success', "Succès: cette série a été ajouter à votre hate list !");
        } else {
            console.error("Erreur backend:", data.error || data.message);
            showNotification('error', data.error || data.message);
        }
        
    } catch (error) {
        console.error("Erreur réseau:", error);
        showNotification('error', "Erreur réseau:" + error);
    }
}

async function getHatelistIds() {
    try {
        const response = await fetch('/api/getshowshatlist', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            return new Set();
        }

        const data = await response.json();
        const list = Array.isArray(data.hatelist) ? data.hatelist : [];
        return new Set(list.map(id => Number(id)));
    } catch (error) {
        console.error("Erreur lors du chargement de la hatelist:", error);
        return new Set();
    }
}

async function addToHatelist(showID) {
    const response = await fetch(`/api/addhatelist/${showID}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    });
    return response.json();
}

async function removeFromHatelist(showID) {
    const response = await fetch(`/api/deletehatelist/${showID}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        }
    });
    return response.json();
}

async function toggleHatelist(showID, btn, currentHatelistIds) {
    const isAlreadyInHatelist = currentHatelistIds.has(Number(showID));
    btn.disabled = true;

    try {
        if (isAlreadyInHatelist) {
            const data = await removeFromHatelist(showID);
            if (data.error) {
                showNotification('error', data.error);
                return;
            }
            currentHatelistIds.delete(Number(showID));
            btn.classList.remove('desactive');
            showNotification('success', "Retire de votre hatelist");
            return;
        }

        const data = await addToHatelist(showID);
        if (data.error) {
            showNotification('error', data.error);
            return;
        }
        currentHatelistIds.add(Number(showID));
        btn.classList.add('desactive');
        showNotification('success', "Ajoute a votre hatelist");
    } catch (error) {
        showNotification('error', "Erreur reseau");
        console.error("Erreur reseau hatelist:", error);
    } finally {
        btn.disabled = false;
    }
}

function displayRecommendations(data, hatelistIds) {
    const recommandationContainer = document.getElementById('recommandationContent')
    const carouselContainer = document.getElementById('recommandationContent__carsouselContainer');
    const carousel = carouselContainer.querySelector('.carousel'); 
    carousel.innerHTML = "";

    // Raison de ses choix en dessous
    document.getElementById('recommandationContent__humeur')?.remove();
    const autreContainer = createElement("div", recommandationContainer, {id: "recommandationContent__humeur"})
    autreContainer.innerHTML = ""
    createElement("p", autreContainer, { text : data.explanations})
    let popupAbortController = null;
    const btnUpdateHumeur = createElement("button", autreContainer, {id: 'recommandationContent__humeur__btnUpdHumeur', text:"Quelle est votre humeur aujourd'hui ?", class: ["btn", "secondary-btn"]})
    btnUpdateHumeur.addEventListener('click', (e) => {
        const popup = document.getElementById('popupHumeur')
        const content = popup.querySelector('.popup__content__content');
        const closeBtn = popup.querySelector('.popup__content__close');

        // Annule tous les anciens listeners liés au popup
        if (popupAbortController) popupAbortController.abort();
        popupAbortController = new AbortController();
        const signal = popupAbortController.signal;
        
        const closeModal = () => popup.classList.remove('active');

        closeBtn.addEventListener('click', closeModal, { signal });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        }, { signal });

        popup.addEventListener('click', (e) => {
            if (e.target === popup) closeModal();
        }, { signal });

        const form = popup.querySelector('form')
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            lastSubmittedData = Object.fromEntries(formData);

            // Annule immédiatement pour éviter tout double submit
            popupAbortController.abort();

            closeModal();

            try {
                getRecommandations(lastSubmittedData)
                popup.classList.remove('active')
                autreContainer.remove() 
                // Reset html recommandation, affichage loader.
                carouselContainer.innerHTML = `
                <article class="carousel">
                <span class="loader abs-center"></span>
                </article>
                `
                autreContainer.innerHTML = ""

                return
            } catch (error) {
                console.error('Erreur :', error);
                showNotification('error', "Erreur 401: Utilisateur non connecté.");
            }
        }, { signal })
        popup.classList.add('active')
    });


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
            const containerMotCles = createElement("div", card, { class: "cardFilm__motscle"})
            const motsCles = Array.isArray(show.explanation_mots_cle) ? show.explanation_mots_cle : [];
            motsCles.forEach(element => {
                createElement("div", containerMotCles, { class: 'bulle', text: element})
            });
            const containerBtns = createElement("div", cardContainer, { class: "recommandationContent__carsouselContainer__containerBtns"})
            saveSvg = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M160 96C124.7 96 96 124.7 96 160L96 480C96 515.3 124.7 544 160 544L480 544C515.3 544 544 515.3 544 480L544 237.3C544 220.3 537.3 204 525.3 192L448 114.7C436 102.7 419.7 96 402.7 96L160 96zM192 192C192 174.3 206.3 160 224 160L384 160C401.7 160 416 174.3 416 192L416 256C416 273.7 401.7 288 384 288L224 288C206.3 288 192 273.7 192 256L192 192zM320 352C355.3 352 384 380.7 384 416C384 451.3 355.3 480 320 480C284.7 480 256 451.3 256 416C256 380.7 284.7 352 320 352z"/></svg>
            `
            dislikeSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M448 96C474.5 96 496 117.5 496 144C496 150.3 494.7 156.2 492.6 161.7C513 167.2 528 185.8 528 208C528 217.1 525.4 225.6 521 232.9C543.2 237.1 560 256.6 560 280C560 299.7 548.1 316.6 531.1 324C548.1 331.4 560 348.3 560 368C560 394.5 538.5 416 512 416L352 416L380.2 486.4C382.7 492.7 384 499.5 384 506.3L384 510.5C384 537.8 361.9 559.9 334.6 559.9C315.9 559.9 298.8 549.3 290.4 532.6L234.1 420.3C227.4 407 224 392.3 224 377.4L224 190.8C224 171.4 232.9 153 248 140.8L260.2 131.1C288.6 108.4 323.8 96 360.1 96L448 96zM144 160C161.7 160 176 174.3 176 192L176 448C176 465.7 161.7 480 144 480L96 480C78.3 480 64 465.7 64 448L64 192C64 174.3 78.3 160 96 160L144 160z"/></svg>
            `
            const btnWatchList = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnWatchList", html: saveSvg, attributes: { 'title': 'Enregistrer dans ma watchlist'}})
            const btnNeMinteressePas = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnNeMinteressePas", html: dislikeSvg, attributes: { 'title': 'Cette série ne m\'interesse pas'}})
            if (hatelistIds.has(Number(show.id))) {
                btnNeMinteressePas.classList.add('desactive');
            }
            btnWatchList.addEventListener('click', (e) => {
                e.stopPropagation();
                if (btnWatchList.classList.contains("desactive")) {
                    removeMovieInWatchList(show.id, btnWatchList)
                } else {
                    addMovieInWatchList(show.id, btnWatchList)
                }
            });
            btnNeMinteressePas.addEventListener('click', async (e) => {
                e.stopPropagation();
                await toggleHatelist(show.id, btnNeMinteressePas, hatelistIds);
            });
        });
    };

    createGroup(carousel, false);
    createGroup(carousel, true); // Pour l'animation CSS infini
}

async function getRecommandations(humeurForm) {
    console.log(humeurForm);
    
    try {
        const response = await fetch('/api/recommandation', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(humeurForm)
        });

        if (!response.ok) {
            if (response.status === 401) {
                console.error("Erreur 401: Utilisateur non connecté.");
                showNotification('error', "Erreur 401: Utilisateur non connecté.");
                return null;
            } else if (response.status === 500) {
                showNotification('error', response.message);
            } else {
                showNotification('error', "Erreur interne");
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

        const hatelistIds = await getHatelistIds();
        displayRecommendations(data, hatelistIds)

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Une erreur réseau est survenue");
        return null;
    }
}

