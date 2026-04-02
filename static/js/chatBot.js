document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
    
        const toggleBtn = document.getElementById('chat-toggle-btn');
        const chatWindow = document.getElementById('chat-window');

        toggleBtn.addEventListener('click', () => {
            
            chatWindow.classList.toggle('hidden');

            if (chatWindow.classList.contains('hidden')) {
                toggleBtn.innerHTML = '💬';
            } else {
                toggleBtn.innerHTML = '✖️';
            }
        });
    }, 1000);
});