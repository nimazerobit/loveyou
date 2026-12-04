const audio = document.querySelector("#music");
const toggle = document.querySelector("#music-toggle");
const volume = document.querySelector("#music-volume");
const errorMessage = document.querySelector("#music-error");

function syncVolume() {
  audio.volume = volume.valueAsNumber / 100;
  volume.setAttribute("aria-valuetext", `${volume.value} percent`);
}

function syncPlayback() {
  const playing = !audio.paused && !audio.ended;
  toggle.classList.toggle("is-playing", playing);
  toggle.setAttribute("aria-label", playing ? "Pause music" : "Play music");
}

function showError() {
  errorMessage.textContent = "Music could not be played.";
  errorMessage.hidden = false;
  syncPlayback();
}

syncVolume();
volume.addEventListener("input", syncVolume);
audio.addEventListener("playing", syncPlayback);
audio.addEventListener("pause", syncPlayback);
audio.addEventListener("ended", syncPlayback);
audio.addEventListener("error", showError);

toggle.addEventListener("click", async () => {
  errorMessage.hidden = true;
  if (!audio.paused) {
    audio.pause();
    return;
  }
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== "AbortError") showError();
  }
});
