const chernoBtn = document.querySelectorAll(".cherno");
chernoBtn.forEach(btn => {
    btn.addEventListener("click", () => {
        window.location.href = "/player";
    });
});