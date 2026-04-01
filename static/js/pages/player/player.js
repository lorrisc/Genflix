const page = document.getElementById("playerPage");
const video = document.getElementById("playerVideo");
const streamUrl = page.dataset.streamUrl;

if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = streamUrl;
    console.log(streamUrl);
    
} else if (window.Hls && Hls.isSupported()) {
    const hls = new Hls();
    hls.loadSource(streamUrl);
    hls.attachMedia(video);
} else {
    console.error("ca marche pas, change de navigateur");
}