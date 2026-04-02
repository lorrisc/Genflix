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
    const autreContainer = createElement("div", recommandationContainer, {id: "recommandationContent__humeur"})
    autreContainer.innerHTML = ""
    createElement("p", autreContainer, { text : data.explanations})
    const btnUpdateHumeur = createElement("button", autreContainer, {id: 'recommandationContent__humeur__btnUpdHumeur', text:"Quelle est votre humeur aujourd'hui ?", class: ["btn", "secondary-btn"]})
    btnUpdateHumeur.addEventListener('click', (e) => {
        const popup = document.getElementById('popupHumeur')
        const content = popup.querySelector('.popup__content__content');
        const closeBtn = popup.querySelector('.popup__content__close');
        
        closeBtn.addEventListener('click', (e) => {
            popup.classList.remove('active')
            return
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape')  {
                popup.classList.remove('active')
                return
            }
        });
        popup.addEventListener('click', (e) => {
            if (e.target === popup) closeModal();
        });

        const form = popup.querySelector('form')
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            lastSubmittedData = Object.fromEntries(formData);

            try {
                getRecommandations(lastSubmittedData)
                popup.classList.remove('active')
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
        })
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
            const btnWatchList = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnWatchList", text: '💾', attributes: { 'title': 'Enregistrer dans ma watchlist'}})
            const btnNeMinteressePas = createElement("button", containerBtns, { class: "recommandationContent__carsouselContainer__containerBtns__btnNeMinteressePas", text: '👎', attributes: { 'title': 'Cette série ne m\'interesse pas'}})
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

