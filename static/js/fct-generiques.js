/**
 * Crée un élément HTML, lui applique diverses options (texte, classes, attributs, styles, etc.)
 * puis l'ajoute à un parent existant dans le DOM.
 *
 * @param {string} tag - Le nom de la balise HTML à créer (ex : 'div', 'span', 'button', etc.).
 * @param {HTMLElement} parent - L'élément DOM parent auquel ajouter le nouvel élément.
 * @param {Object} [options={}] - Un objet contenant les options de configuration de l'élément.
 * @param {string} [options.text] - Texte brut à insérer dans l'élément (incompatible avec `html`).
 * @param {string} [options.html] - Contenu HTML à insérer dans l'élément (écrase `text` si les deux sont fournis).
 * @param {string|string[]} [options.class] - Classe(s) CSS à ajouter à l'élément.
 * @param {string} [options.id] - Identifiant unique à attribuer à l'élément.
 * @param {Object} [options.attributes] - Attributs HTML personnalisés à ajouter à l'élément.
 * @param {Object} [options.styles] - Styles CSS à appliquer à l'élément (clés en camelCase ou syntaxe CSS standard).
 *
 * @returns {HTMLElement} L'élément HTML nouvellement créé et ajouté au DOM.
 */
function createElement(tag, parent, options = {}) {
    let element = document.createElement(tag);

    if (options.text)
        element.appendChild(document.createTextNode(options.text));

    if (options.html) element.innerHTML = options.html;

    if (options.class) {
        if (Array.isArray(options.class)) {
            element.classList.add(...options.class);
        } else {
            element.classList.add(options.class);
        }
    }

    if (options.id) element.id = options.id;

    if (options.attributes) {
        for (let attr in options.attributes) {
            if (options.attributes.hasOwnProperty(attr)) {
                element.setAttribute(attr, options.attributes[attr]);
            }
        }
    }

    if (options.styles) {
        for (let style in options.styles) {
            if (options.styles.hasOwnProperty(style)) {
                element.style[style] = options.styles[style];
            }
        }
    }

    if (parent) {
        parent.appendChild(element);
    }

    return element;
}


/**
 * Affiche une notification à l'écran
 * @param {string} type - 'success' pour vert, 'error' pour rouge
 * @param {string} message - Le texte à afficher
 */
function showNotification(type, message) {
    const container = document.getElementById('toast-container');
    console.log(container);
    
    const toast = createElement('div', container, {class: ["toast", type]});
    createElement('span', toast, {text : message});

    const closeBtn = createElement('button', toast, {class: 'toast-close', html: '&times;'});
    
    closeBtn.onclick = function() {
        toast.remove();
    };

    // Suppression au bout de 10 s
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 10000);
}

// showNotification('success', 'Les données ont été sauvegardées avec succès !');
// showNotification('error', 'Erreur : Impossible de se connecter au serveur.');