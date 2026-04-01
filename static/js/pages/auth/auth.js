const form = document.querySelector('#authSection form');
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    lastSubmittedData = Object.fromEntries(formData);

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(lastSubmittedData)
        });

        const result = await response.json();
        console.log(result);
        if (result.ok == true) {
            window.location.href = "/";
        } else {
            const errorHTML = form.querySelector('.errorMsg');
            errorHTML.innerHTML = result.error;
        }
    } catch (error) {
        console.error('Erreur :', error);
        const errorHTML = form.querySelector('.errorMsg');
        errorHTML.innerHTML = "Erreur technique, veuillez-ressayer";
    }
});