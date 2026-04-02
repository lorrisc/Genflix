document.addEventListener("DOMContentLoaded", () => {
    const slidersContainer = document.querySelectorAll('.sliderContainer');

    slidersContainer.forEach(sliderContainer => {
        const slider = sliderContainer.querySelector('.slider');
        const btnLeft = sliderContainer.querySelector('.slider-btn-left');
        const btnRight = sliderContainer.querySelector('.slider-btn-right');

        const scrollAmount = 220;

        // Met à jour la visibilité des boutons selon la position du scroll
        const updateButtons = () => {
            const atStart = slider.scrollLeft <= 0;
            const atEnd = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 1;

            btnLeft.style.opacity = atStart ? '0' : '1';
            btnLeft.style.pointerEvents = atStart ? 'none' : 'auto';

            btnRight.style.opacity = atEnd ? '0' : '1';
            btnRight.style.pointerEvents = atEnd ? 'none' : 'auto';
        };

        btnLeft.addEventListener('click', () => {
            slider.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        });

        btnRight.addEventListener('click', () => {
            slider.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        });

        slider.addEventListener('scroll', updateButtons);
        // État initial (bouton gauche caché au départ)
        updateButtons();

        sliderContainer.addEventListener('mouseenter', () => {
            updateButtons();
        });
    });
});