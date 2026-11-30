// grab references to buttons and video

const playPauseBtn = document.querySelector('.playpause');
const stopBtn = document.querySelector('.stop');
const rwdBtn = document.querySelector('.rwd');
const fwdBtn = document.querySelector('.fwd');
const timeLabel = document.querySelector('.time');
const controls = document.querySelector('.controls');
const audioFallback = document.querySelector('.audio-fallback');
const retryBtn = document.querySelector('.audio-fallback .retry');

const player = document.querySelector('audio');

// Remove the native controls from all players

player.removeAttribute('controls');

function showFallback() {
  if (audioFallback) {
    audioFallback.hidden = false;
  }
  if (controls) {
    controls.style.display = 'none';
  }
}

function hideFallback() {
  if (audioFallback) {
    audioFallback.hidden = true;
  }
  if (controls) {
    controls.style.display = 'block';
  }
}

// Capability check: verify if browser supports audio and at least one source codec
const canPlayAudio = typeof player.canPlayType === 'function' &&
  (Boolean(player.canPlayType('audio/mp3')) || Boolean(player.canPlayType('audio/ogg')));

if (!canPlayAudio) {
  showFallback();
} else {
  // Listen for media loading errors
  player.addEventListener('error', showFallback);
  const sources = player.querySelectorAll('source');
  sources.forEach((source) => {
    source.addEventListener('error', () => {
      setTimeout(() => {
        if (player.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || player.error) {
          showFallback();
        }
      }, 50);
    });
  });
  player.addEventListener('canplay', hideFallback);
  player.addEventListener('loadeddata', hideFallback);
}

if (retryBtn) {
  retryBtn.onclick = function() {
    hideFallback();
    player.load();
  };
}

// Define constructor for player controls object

playPauseBtn.onclick = function() {
  if(player.paused) {
    const playPromise = player.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          playPauseBtn.textContent = 'Pause';
        })
        .catch(() => {
          showFallback();
        });
    } else {
      playPauseBtn.textContent = 'Pause';
    }
  } else {
    player.pause();
    playPauseBtn.textContent = 'Play';
  }
};

stopBtn.onclick = function() {
  player.pause();
  player.currentTime = 0;
  playPauseBtn.textContent = 'Play';
};

rwdBtn.onclick = function() {
  player.currentTime -= 3;
};

fwdBtn.onclick = function() {
  player.currentTime += 3;
  if(player.currentTime >= player.duration || player.paused) {
    player.pause();
    player.currentTime = 0;
    playPauseBtn.textContent = 'Play';
  }
};

player.ontimeupdate = function() {
  let minutes = Math.floor(player.currentTime / 60);
  let seconds = Math.floor(player.currentTime - minutes * 60);
  let minuteValue;
  let secondValue;

  if (minutes<10) {
    minuteValue = "0" + minutes;
  } else {
    minuteValue = minutes;
  }

  if (seconds<10) {
    secondValue = "0" + seconds;
  } else {
    secondValue = seconds;
  }

  let mediaTime = minuteValue + ":" + secondValue;
  timeLabel.textContent = mediaTime;
};

// Control transcript display

const transcript = document.querySelector('.transcript');
const transcriptBtn = document.querySelector('.transcript-container button');

transcriptBtn.onclick = function() {
  if(transcriptBtn.textContent === 'Show transcript') {
    transcript.style.height = '150px';
    transcriptBtn.textContent = 'Hide transcript';
  } else {
    transcript.style.height = '0';
    transcriptBtn.textContent = 'Show transcript';
  }
};
