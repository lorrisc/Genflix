async function getm3u8(idMovie) {
    try {
        const response = await fetch(`/api/getm3u8/${encodeURIComponent(idMovie)}`);

        if (!response.ok) {
            console.error("Erreur lors de la récupération du flux")
            showNotification('error', "Erreur lors de la récupération du flux");
            return [];
        }

        const data = await response.json();
        console.log(data.link);
        

        if (data.error) {
            console.error("Erreur API backend:", data.error)
            showNotification('error', "Erreur lors de la récupération du flux");
            return [];
        }
        return data

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Erreur lors de la récupération du flux");
        return []
    }
}
async function getMovieInfo(idMovie) {
    try {
        const response = await fetch(`/api/shows/${encodeURIComponent(idMovie)}`);

        if (!response.ok) {
            console.error("Erreur lors de la recherche (Statut:", response.status, ")")
            showNotification('error', "Erreur");
            return [];
        }

        const data = await response.json();

        if (data.error) {
            console.error("Erreur API backend:", data.error)
            showNotification('error', "Erreur");
            return [];
        }
        return data.show || []

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Erreur");
        return []
    }
}

async function getMovieNetwork(idMovie) {
        try {
        const response = await fetch(`/api/network/${encodeURIComponent(idMovie)}`);

        if (!response.ok) {
            console.error("Erreur lors de la recherche (Statut:", response.status, ")")
            showNotification('error', "Erreur");
            return [];
        }

        const data = await response.json();

        if (data.error) {
            console.error("Erreur API backend:", data.error)
            showNotification('error', "Erreur");
            return [];
        }

        return data.network_info || []

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Erreur");
        return []
    }
}

async function getRealisateurSerie(idMovie) {
    // récupérer les séries du même réalisateur
        try {
        const response = await fetch(`/api/get_5_dir_shows?show_id=${encodeURIComponent(idMovie)}`);

        if (!response.ok) {
            console.error("Erreur lors de la recherche (Statut:", response.status, ")")
            showNotification('error', "Erreur");
            return [];
        }

        const data = await response.json();

        if (data.error) {
            console.error("Erreur API backend:", data.error)
            showNotification('error', "Erreur");
            return [];
        }

        return data

    } catch (error) {
        console.error("Une erreur réseau est survenue:", error);
        showNotification('error', "Erreur");
        return []
    }
}

function getRateLabel(rate) {
    if (rate === 1) return "Aimee";
    if (rate === -1) return "Pas aimee";
    return "Neutre";
}

async function setWatchlistState(showId, shouldAdd) {
    const url = shouldAdd ? `/api/addwatchlist/${showId}` : `/api/deletewatchlist/${showId}`;
    const method = shouldAdd ? "POST" : "DELETE";

    const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" }
    });
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Erreur watchlist");
    }
    return data;
}

async function saveViewedRate(showId, rate) {
    const response = await fetch("/addviewed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ show_id: showId, rate: Number(rate) })
    });
    const data = await response.json();

    if (!response.ok || data.error) {
        throw new Error((data && data.error) || "Erreur mise a jour note");
    }
    return data;
}

async function buildModalMovie(idMovie, idMovieOnClose) {
    // Le parametre idMovieOnClose permet de rouvrir une modal pour l'id cible, exemple je clique sur un movie du réalisateur, je ferme la modal, je veux revenir sur la série initiale
    // Affiche la popup d'un film pour afficher ces informations

    const controller = new AbortController();
    const { signal } = controller;

    const closeModal = () => {
        controller.abort(); // Détruit tous les listener
        
        popupViewMovie.classList.remove('active');
        
        if (idMovieOnClose) {
            buildModalMovie(idMovieOnClose);
        }
    };

    const popupViewMovie = document.getElementById('popupViewMovie');
    const content = popupViewMovie.querySelector('.popup__content__content');
    const closeBtn = popupViewMovie.querySelector('.popup__content__close');

    closeBtn.addEventListener('click', closeModal, { signal });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    }, { signal });

    popupViewMovie.addEventListener('click', (e) => {
        if (e.target === popupViewMovie) closeModal();
    }, { signal });

    content.innerHTML = `<span class="loader abs-center"></span>`;
    popupViewMovie.classList.add('active');

    const basicInfo = await getMovieInfo(idMovie);
    const networkInfo = await getMovieNetwork(idMovie);
    content.innerHTML = ""

    const infoSerieContainer = createElement("div", content, {id: 'popupViewMovie__infoSerie'})
    console.log(basicInfo);
    
    const infoSerieContainer__img = createElement("div", infoSerieContainer, {id: 'popupViewMovie__infoSerie__imgContainer'})
    createElement("img", infoSerieContainer__img, { attributes:{src:basicInfo.image}})

    const infoSerieContainer__texte = createElement("div", infoSerieContainer, {id: 'popupViewMovie__infoSerie__textContainer'})
    const texteTopLine = createElement("div", infoSerieContainer__texte, { id: 'popupViewMovie__infoSerie__textContainer__topLine'})
    createElement("h3", texteTopLine, { text: basicInfo.name})
    const texteTopLineRight = createElement("div", texteTopLine)
    const texteTopLineRightNote = createElement("div", texteTopLineRight, {id: 'popupViewMovie__infoSerie__textContainer__topLine__rateC'})
    texteTopLineRightNote.innerHTML = `
        <svg width="800px" height="800px" viewBox="0 -0.5 33 33" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
            <!-- Uploaded to: SVG Repo, www.svgrepo.com, Generator: SVG Repo Mixer Tools -->
            <title>star</title>
            <desc>Created with Sketch.</desc>
            <defs>

        </defs>
            <g id="Vivid.JS" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
                <g id="Vivid-Icons" transform="translate(-903.000000, -411.000000)" fill="#EBBE4D">
                    <g id="Icons" transform="translate(37.000000, 169.000000)">
                        <g id="star" transform="translate(858.000000, 234.000000)">
                            <g transform="translate(7.000000, 8.000000)" id="Shape">
                                <polygon points="27.865 31.83 17.615 26.209 7.462 32.009 9.553 20.362 0.99 12.335 12.532 10.758 17.394 0 22.436 10.672 34 12.047 25.574 20.22">

        </polygon>
                            </g>
                        </g>
                    </g>
                </g>
            </g>
        </svg>
    `
    createElement('p', texteTopLineRightNote, { text:basicInfo.rating})

    const offLink = createElement('a', texteTopLineRight, { attributes: { href: networkInfo.official_site, 'target': '_blank' }})
    offLink.innerHTML = `
        <svg width="800px" height="800px" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7.05025 1.53553C8.03344 0.552348 9.36692 0 10.7574 0C13.6528 0 16 2.34721 16 5.24264C16 6.63308 15.4477 7.96656 14.4645 8.94975L12.4142 11L11 9.58579L13.0503 7.53553C13.6584 6.92742 14 6.10264 14 5.24264C14 3.45178 12.5482 2 10.7574 2C9.89736 2 9.07258 2.34163 8.46447 2.94975L6.41421 5L5 3.58579L7.05025 1.53553Z" fill="#EAEAEA"/>
        <path d="M7.53553 13.0503L9.58579 11L11 12.4142L8.94975 14.4645C7.96656 15.4477 6.63308 16 5.24264 16C2.34721 16 0 13.6528 0 10.7574C0 9.36693 0.552347 8.03344 1.53553 7.05025L3.58579 5L5 6.41421L2.94975 8.46447C2.34163 9.07258 2 9.89736 2 10.7574C2 12.5482 3.45178 14 5.24264 14C6.10264 14 6.92742 13.6584 7.53553 13.0503Z" fill="#EAEAEA"/>
        <path d="M5.70711 11.7071L11.7071 5.70711L10.2929 4.29289L4.29289 10.2929L5.70711 11.7071Z" fill="#EAEAEA"/>
        </svg>
    `

    const lineTwo = createElement("div", infoSerieContainer__texte, { id: 'popupViewMovie__infoSerie__textContainer__lineTwo'})
    basicInfo.genres.forEach(genre => {
        createElement('div', lineTwo, { class:'bulle', text: genre})
    });
    
    const lineThree = createElement("div", infoSerieContainer__texte, { id: 'popupViewMovie__infoSerie__textContainer__lineThree'})
    lineThree.innerHTML = basicInfo.summary
    
    const lineFour = createElement("div", infoSerieContainer__texte, { id: 'popupViewMovie__infoSerie__textContainer__lineFour'})
    if (networkInfo.streaming) {
        createElement('p', lineFour, { text: 'Disponibilité Streaming : ' + networkInfo.streaming})
    }
    if (networkInfo.tv_network) {
        createElement('p', lineFour, { text: 'Disponibilité TV : ' + networkInfo.tv_network})
    }
    const realisateurTxt = createElement("p", lineFour)
    // TODO : rendre plus beau l'affichage des disponible tv_network et streaming avec logo et url si possible des plateformes

    const actionContainer = createElement("div", infoSerieContainer__texte, { id: "popupViewMovie__actions", class: "internContainer" });
    const statusContainer = createElement("div", actionContainer, { class: "popupViewMovie__statusList" });
    const watchlistActionContainer = createElement("div", actionContainer, { class: "popupViewMovie__actionGroup" });
    const viewedActionContainer = createElement("div", actionContainer, { class: "popupViewMovie__actionGroup" });

    const watchlistBtn = createElement("button", watchlistActionContainer, {
        class: ["btn", "secondary-btn", "popupViewMovie__watchlistBtn"]
    });

    createElement("p", viewedActionContainer, {
        text: "Modifier ma note",
        class: "popupViewMovie__actionTitle"
    });
    const rateSelect = createElement("select", viewedActionContainer, {
        class: "popupViewMovie__rateSelect",
        attributes: { id: "popupViewMovie__rateSelect" }
    });
    createElement("option", rateSelect, { text: "👍 Aimee", attributes: { value: "1" } });
    createElement("option", rateSelect, { text: "😐 Neutre", attributes: { value: "0" } });
    createElement("option", rateSelect, { text: "👎 Pas aimee", attributes: { value: "-1" } });

    const saveRateBtn = createElement("button", viewedActionContainer, {
        class: ["btn", "main-btn", "popupViewMovie__saveRateBtn"],
        text: "Enregistrer la note"
    });

    let isInWatchlist = Boolean(basicInfo.is_in_watchlist);
    let isViewed = Boolean(basicInfo.is_viewed);
    let currentRate = typeof basicInfo.user_rate === "number" ? basicInfo.user_rate : 0;
    rateSelect.value = String(currentRate);

    function renderPopupState() {
        statusContainer.innerHTML = "";

        if (isInWatchlist) {
            createElement("span", statusContainer, {
                class: "popupViewMovie__badge",
                text: "💾 Deja en watchlist"
            });
        }
        if (isViewed) {
            createElement("span", statusContainer, {
                class: "popupViewMovie__badge",
                text: "👁 Deja vu"
            });
            createElement("span", statusContainer, {
                class: "popupViewMovie__badge",
                text: "Note: " + getRateLabel(currentRate)
            });
        }
        if (!isInWatchlist && !isViewed) {
            createElement("span", statusContainer, {
                class: "popupViewMovie__badge",
                text: "Aucun statut enregistre"
            });
        }

        watchlistBtn.textContent = isInWatchlist
            ? "Retirer de ma watchlist"
            : "Ajouter a ma watchlist";
    }

    renderPopupState();

    watchlistBtn.addEventListener("click", async function () {
        try {
            await setWatchlistState(idMovie, !isInWatchlist);
            isInWatchlist = !isInWatchlist;
            renderPopupState();
            showNotification("success", isInWatchlist ? "Ajoute a la watchlist" : "Retire de la watchlist");
        } catch (error) {
            showNotification("error", error.message || "Erreur watchlist");
        }
    }, { signal });

    saveRateBtn.addEventListener("click", async function () {
        try {
            currentRate = Number(rateSelect.value);
            await saveViewedRate(idMovie, currentRate);
            isViewed = true;
            renderPopupState();
            showNotification("success", "Note enregistree");
        } catch (error) {
            showNotification("error", error.message || "Erreur lors de la mise a jour");
        }
    }, { signal });

    // Player CONTAINER
    const playerContainer = createElement("div", content, { id: "popupViewMovie__player", class:"internContainer"})
    createElement("h4", playerContainer, { text: "Voir la série"})
    const video = createElement("video", playerContainer, { 
        id: "popupViewMovie__player__video", text: "Votre navigateur ne prend pas en charge la lecture video HTML5.",
        attributes: { controls: null, poster:  basicInfo.image}
    });

    const link = await getm3u8(idMovie)

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = link.link;
    } else if (window.Hls && Hls.isSupported()) {
        const hls = new Hls();
        hls.loadSource(link.link);
        hls.attachMedia(video);
    } else {
        console.error("ca marche pas, change de navigateur");
        showNotification('error', 'Erreur : veuillez-changer de navigateur.');
    }

    // Film du meme realisateur container
    const dataRealisateur = await getRealisateurSerie(idMovie)
    realisateurTxt.innerHTML = "Réalisateur : " + dataRealisateur.director_name
    if (dataRealisateur.shows.length > 0) {
        const popupViewMovie__realisateur = document.querySelectorAll('.popupViewMovie__realisateur')
        popupViewMovie__realisateur.forEach(el => {
            el.remove()
        });
        const realisateurContainer = createElement("div", content, { id: "popupViewMovie__realisateur", class:["internContainer", "popupViewMovie__realisateur"]})
        createElement("h4", realisateurContainer, { text: "Série du même réalisateur"})
        const realisateurContainer_content = createElement("div", realisateurContainer)
        console.log(dataRealisateur);
        dataRealisateur.shows.forEach(element => {
            const cardReal = createElement("div", realisateurContainer_content, {class: "card", attributes:{"title":"Afficher info série"}})
            createElement("img", cardReal, {attributes: {src: element.image}})
            createElement("p", cardReal, {text: element.name})
            cardReal.addEventListener('click', (e) => {
                controller.abort();
                buildModalMovie(element.id, idMovie)
            }, { signal });
        });
    }
}


// @api.route("/api/network/<int:show_id>", methods=["GET"])
// @api.route("/api/shows/<int:show_id>", methods=["GET"])

// {
//     "show": {
//         "genres": [
//             "Comedy",
//             "Family"
//         ],
//         "id": 26020,
//         "image": "https://static.tvmaze.com/uploads/images/medium_portrait/513/1283060.jpg",
//         "language": "English",
//         "name": "Young Sheldon",
//         "rating": 7.4,
//         "summary": "<p>For young Sheldon Cooper, it isn't easy growing up in East Texas. Being a once-in-a-generation mind capable of advanced mathematics and science isn't always helpful in a land where church and football are king. And while the vulnerable, gifted and somewhat na\u00efve Sheldon deals with the world, his very normal family must find a way to deal with him. His father, George, is struggling to find his way as a high school football coach and as father to a boy he doesn't understand. Sheldon's mother, Mary, fiercely protects and nurtures her son in a town where he just doesn't fit in. Sheldon's older brother, Georgie, does the best he can in high school, but it's tough to be cool when you're in the same classes with your odd younger brother. Sheldon's twin sister, Missy, sometimes resents all the attention Sheldon gets, but also remains the one person who can reliably tell Sheldon the truth. Finally, there's Sheldon's beloved Meemaw, his foul-mouthed, hard-drinking Texas grandmother who is very supportive of her grandson and his unique gifts. For 12 years on <i>The Big Bang Theory</i>, audiences have come to know the iconic, eccentric, and extraordinary Sheldon Cooper. This single-camera, half-hour comedy allows us the chance to meet him in childhood, as he embarks on his innocent, awkward, and hopeful journey toward the man he will become.</p>"
//     }
// }

// {
//   "network_info": {
//     "imdb_link": "https://www.imdb.com/title/tt6226232/",
//     "name": "Young Sheldon",
//     "official_site": "http://www.cbs.com/shows/young-sheldon/",
//     "streaming": null,
//     "tv_network": "CBS"
//   }
// }
