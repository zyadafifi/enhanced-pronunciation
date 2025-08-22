// DOM Elements
const sentenceElement = document.getElementById("sentence");
const micButton = document.getElementById("micButton");
const retryButton = document.getElementById("retryButton");
const nextButton = document.getElementById("nextButton");
const recognizedTextDiv = document.getElementById("recognizedText");
const pronunciationScoreDiv = document.getElementById("pronunciationScore");
const listenButton = document.getElementById("listenButton");
const listen2Button = document.getElementById("listen2Button");
const missingWordDiv = document.getElementById("missingWordDiv");
const dialogContainer = document.getElementById("resultsDialog");
const overallScoreDiv = document.getElementById("overallScore");
const continueButton = document.querySelector(".continue-to-next-lesson");
const bookmarkIcon = document.getElementById("bookmarkIcon");
const bookmarkIcon2 = document.getElementById("bookmark-icon2");
const translationDiv = document.getElementById("translationDiv");

// New elements for updated design
const currentSentenceElement = document.querySelector(".current-sentence");
const totalSentencesElement = document.querySelector(".total-sentences");
const progressBarFill = document.getElementById("progressBarFill");
const progressPercentageElement = document.querySelector(".progress-percentage");

// Score circle elements
const scoreCircle = document.getElementById("scoreCircle");
const scorePercentage = document.getElementById("scorePercentage");

// Video Elements
const lessonVideo = document.getElementById("lessonVideo");
const playVideoBtn = document.getElementById("playVideoBtn");
const replayVideoBtn = document.getElementById("replayVideoBtn");

// Enhanced Recording Elements
const recordingIndicator = document.getElementById("recordingIndicator");
const waveformContainer = document.getElementById("waveformContainer");
const waveformCanvas = document.getElementById("waveformCanvas");
const deleteRecButton = document.getElementById("deleteRecButton");
const stopRecButton = document.getElementById("stopRecButton");
const recordingTimer = document.getElementById("recordingTimer");

// Global variables
let isSpeaking = false;
let isPlaying = false;
let currentUtterance = null;
let currentAudio = null;
let lessons = []; // Stores loaded lessons
let currentLessonIndex = 0; // Tracks the current lesson
let currentSentenceIndex = 0; // Tracks the current sentence in the lesson
let totalPronunciationScore = 0; // Tracks total pronunciation score
let mediaRecorder;
let audioChunks = [];
let recordedAudioBlob; // Stores the recorded audio blob
let isRecording = false; // Flag to track recording state
let speechDetected = false; // Flag to track if speech was detected
let noSpeechTimeout;
const NO_SPEECH_TIMEOUT_MS = 3000; // 3 seconds timeout to detect speech
let recordingUI;
let waveformBars;
let waveformAnimation;
// Add this function to initialize the recording UI elements
function initializeRecordingUI() {
  recordingUI = document.querySelector('.recording-ui-container');
  waveformBars = document.querySelectorAll('.waveform-bar');
}

// Call this function when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  initializeRecordingUI();
});
// Sound effect variables
let soundEffects = {
  success: null,
  failure: null,
};

// Global detection
const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

// Enhanced AudioContext for sound effects and waveform
let audioContext;
let analyser;
let dataArray;
let canvasCtx;
let animationId;
let recordingStartTime;
let isRecordingCancelled = false;

// Constants for recording
const RECORDING_DURATION = 5000; // 5 seconds recording time
let recordingTimeout;

// AssemblyAI API Key
const ASSEMBLYAI_API_KEY = "bdb00961a07c4184889a80206c52b6f2"; // Replace with your AssemblyAI API key

// Add this after the global variables section
let sentenceScores = []; // Array to store individual sentence scores
let completedSentences = new Set(); // Track completed sentences

// Function to create and load sound effects
async function initializeSoundEffects() {
  try {
    soundEffects.success = new Audio(
      "https://raw.githubusercontent.com/zyadafifi/records_project/main/right%20answer%20SFX.wav"
    );
    soundEffects.failure = new Audio(
      "https://raw.githubusercontent.com/zyadafifi/records_project/main/wrong%20answer%20SFX.wav"
    );

    await Promise.all([
      soundEffects.success.load(),
      soundEffects.failure.load(),
    ]);

    console.log("Sound effects loaded successfully");
  } catch (error) {
    console.error("Error loading sound effects:", error);
  }
}

// Function to play sound effects
function playSoundEffect(type) {
  if (!soundEffects[type]) return;

  try {
    Object.values(soundEffects).forEach((audio) => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });

    const sound = soundEffects[type];
    sound.currentTime = 0;
    sound.play().catch((error) => {
      console.error(`Error playing ${type} sound:`, error);
    });
  } catch (error) {
    console.error("Error playing sound effect:", error);
  }
}

// Initialize sound effects when the page loads
window.addEventListener("DOMContentLoaded", initializeSoundEffects);

// Function to initialize AudioContext
function initializeAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

// Function to resume AudioContext
async function resumeAudioContext() {
  if (audioContext && audioContext.state === "suspended") {
    try {
      await audioContext.resume();
      console.log("AudioContext resumed.");
    } catch (error) {
      console.error("Failed to resume AudioContext:", error);
    }
  }
}

// Video Control Functions
function loadVideo(videoSrc) {
  if (videoSrc) {
    lessonVideo.src = videoSrc;
    lessonVideo.load();
  }
}

function playVideo() {
  if (lessonVideo.src) {
    lessonVideo.play().catch((error) => {
      console.error("Error playing video:", error);
    });
  }
}

function replayVideo() {
  if (lessonVideo.src) {
    lessonVideo.currentTime = 0;
    lessonVideo.play().catch((error) => {
      console.error("Error replaying video:", error);
    });
  }
}

// Video Event Listeners
playVideoBtn?.addEventListener("click", playVideo);
replayVideoBtn?.addEventListener("click", replayVideo);

// Toggle bookmark buttons state
function toggleBookmarkButtons(disabled) {
  if (bookmarkIcon) {
    bookmarkIcon.disabled = disabled;
    bookmarkIcon.style.opacity = disabled ? "0.5" : "1";
    bookmarkIcon.title = disabled
      ? "Cannot play audio while recording"
      : "Play recorded audio";
  }

  if (bookmarkIcon2) {
    bookmarkIcon2.disabled = disabled;
    bookmarkIcon2.style.opacity = disabled ? "0.5" : "1";
    bookmarkIcon2.title = disabled
      ? "Cannot play audio while recording"
      : "Play recorded audio";
  }
}

// Toggle listen buttons state
function toggleListenButtons(disabled) {
  if (listenButton) {
    listenButton.disabled = disabled;
    listenButton.style.opacity = disabled ? "0.5" : "1";
    listenButton.title = disabled
      ? "Cannot listen while recording"
      : "Listen to example";
  }

  if (listen2Button) {
    listen2Button.disabled = disabled;
    listen2Button.style.opacity = disabled ? "0.5" : "1";
    listen2Button.title = disabled
      ? "Cannot listen while recording"
      : "Listen to example";
  }
}

// Function to animate score circle
function animateScoreCircle(percentage) {
  if (!scoreCircle || !scorePercentage) return;

  const circle = scoreCircle;
  const scoreText = scorePercentage;

  // Reset animation
  circle.classList.remove("animate");
  scoreText.textContent = "0%";

  // Set the conic gradient based on percentage
  const degrees = (percentage / 100) * 360;
  const primaryColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--primary-color")
    .trim();
  const primaryDark = getComputedStyle(document.documentElement)
    .getPropertyValue("--primary-dark")
    .trim();
  const borderLight = getComputedStyle(document.documentElement)
    .getPropertyValue("--border-light")
    .trim();

  circle.style.background = `conic-gradient(${primaryColor} 0deg, ${primaryDark} ${degrees}deg, ${borderLight} ${degrees}deg)`;

  // Animate the score text
  setTimeout(() => {
    circle.classList.add("animate");
    let currentScore = 0;
    const increment = percentage / 30; // 30 steps for smooth animation

    const scoreAnimation = setInterval(() => {
      currentScore += increment;
      if (currentScore >= percentage) {
        currentScore = percentage;
        clearInterval(scoreAnimation);
      }
      scoreText.textContent = `${Math.round(currentScore)}%`;
    }, 20);
  }, 100);
}

// Function to open the dialog
function openDialog() {
  if (dialogContainer) {
    dialogContainer.style.display = "block";
    requestAnimationFrame(() => {
      dialogContainer.classList.add("active");
    });
  }
}

// Function to close the dialog
function closeDialog() {
  if (dialogContainer) {
    dialogContainer.classList.remove("active");
    setTimeout(() => {
      dialogContainer.style.display = "none";
    }, 300);
  }
}

// Event listeners for closing the dialog
document.querySelector(".close-btn")?.addEventListener("click", closeDialog);
document
  .querySelector(".dialog-backdrop")
  ?.addEventListener("click", closeDialog);

// Enhanced Canvas Context Extensions (Must be defined before waveform functions)
if (
  typeof CanvasRenderingContext2D !== "undefined" &&
  CanvasRenderingContext2D.prototype.roundRect === undefined
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x,
    y,
    width,
    height,
    radius
  ) {
    if (width < 2 * radius) radius = width / 2;
    if (height < 2 * radius) radius = height / 2;

    this.beginPath();
    this.moveTo(x + radius, y);
    this.arcTo(x + width, y, x + width, y + height, radius);
    this.arcTo(x + width, y + height, x, y + height, radius);
    this.arcTo(x, y + height, x, y, radius);
    this.arcTo(x, y, x + width, y, radius);
    this.closePath();

    return this;
  };
}

// Enhanced Function to setup waveform visualization
function setupWaveformVisualization(stream) {
  if (recordingUI) {
    recordingUI.style.display = 'block';
  }
  
  // Start waveform animation
  startWaveformAnimation();
  
  // Start timer
  startRecordingTimer();
}
function startWaveformAnimation() {
  let lastTime = 0;
  const animationSpeed = 100; // ms between updates
  
  function animateWaveform(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const elapsed = timestamp - lastTime;
    
    if (elapsed > animationSpeed) {
      lastTime = timestamp;
      
      // Animate each bar with random heights
      waveformBars.forEach(bar => {
        const randomHeight = Math.floor(Math.random() * 22) + 4;
        bar.style.height = `${randomHeight}px`;
      });
    }
    
    if (isRecording) {
      waveformAnimation = requestAnimationFrame(animateWaveform);
    }
  }
  
  waveformAnimation = requestAnimationFrame(animateWaveform);
}
function startRecordingTimer() {
  recordingStartTime = Date.now();
  
  function updateTimer() {
    if (!isRecording) return;
    
    const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    
    if (recordingTimer) {
      recordingTimer.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    
    setTimeout(updateTimer, 1000);
  }
  
  updateTimer();
}
// Enhanced Function to draw waveform - Exact WhatsApp Match
function drawEnhancedWaveform() {
  if (!isRecording || !analyser || !canvasCtx || !dataArray || !waveformCanvas)
    return;

  animationId = requestAnimationFrame(drawEnhancedWaveform);

  // Get frequency data
  analyser.getByteFrequencyData(dataArray);

  const canvas = waveformCanvas;
  const rect = canvas.getBoundingClientRect();

  // Clear canvas
  canvasCtx.clearRect(0, 0, rect.width, rect.height);

  // Exact WhatsApp waveform settings
  const barCount = 25; // Optimal number for WhatsApp look
  const barWidth = 3;
  const barSpacing = 2;
  const minBarHeight = 2;
  const totalBarAreaWidth = barCount * (barWidth + barSpacing) - barSpacing;
  const startX = (rect.width - totalBarAreaWidth) / 2;
  const maxBarHeight = rect.height * 0.8; // Slightly reduced for exact match

  // Create solid white fill for bars
  canvasCtx.fillStyle = "rgba(255, 255, 255, 0.95)";

  // Draw WhatsApp-style waveform bars
  for (let i = 0; i < barCount; i++) {
    const dataIndex = Math.floor((i * dataArray.length) / barCount);
    const value = dataArray[dataIndex];

    // Calculate bar height with WhatsApp-style variation
    let normalizedValue = value / 255;
    let barHeight = Math.max(minBarHeight, normalizedValue * maxBarHeight);

    // Add subtle variation for visual appeal when quiet
    if (value < 20) {
      barHeight = minBarHeight + Math.random() * 6;
    }

    // Add pulsing effect based on overall volume
    const avgVolume = dataArray.reduce((a, b) => a + b) / dataArray.length;
    const pulseMultiplier = 1 + (avgVolume / 255) * 0.2;
    barHeight *= pulseMultiplier;

    const x = startX + i * (barWidth + barSpacing);
    const y = (rect.height - barHeight) / 2;

    // Draw bars with rounded corners (WhatsApp style)
    canvasCtx.beginPath();
    canvasCtx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
    canvasCtx.fill();
  }

  // Update timer
  updateRecordingTimer();
}

// Enhanced Function to update recording timer
function updateRecordingTimer() {
  if (recordingStartTime && recordingTimer) {
    const recordingTime = Math.floor((Date.now() - recordingStartTime) / 1000);
    const minutes = Math.floor(recordingTime / 60);
    const seconds = recordingTime % 60;
    const timeText = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

    // Add pulsing effect near time limit
    if (recordingTime > RECORDING_DURATION / 1000 - 10) {
      recordingTimer.style.animation = "recordingPulse 1s infinite";
      recordingTimer.style.color = "rgba(255, 200, 200, 0.9)";
    } else {
      recordingTimer.style.animation = "none";
      recordingTimer.style.color = "rgba(255, 255, 255, 0.9)";
    }

    recordingTimer.textContent = timeText;
  }
}

// Enhanced Stop Recording Handler
function handleStopRecording() {
  console.log("Enhanced stop button clicked/touched.");

  // Add visual feedback
  if (stopRecButton) {
    stopRecButton.classList.add("pressed");
    stopRecButton.classList.add("loading");
    setTimeout(() => stopRecButton.classList.remove("pressed"), 150);
  }

  if (mediaRecorder && mediaRecorder.state === "recording") {
    console.log("Calling mediaRecorder.stop() via enhanced button.");

    // Disable buttons to prevent double-clicks
    if (stopRecButton) stopRecButton.disabled = true;
    if (deleteRecButton) deleteRecButton.disabled = true;

    // Add success state
    setTimeout(() => {
      if (stopRecButton) {
        stopRecButton.classList.remove("loading");
        stopRecButton.classList.add("success");
      }
    }, 300);

    try {
      mediaRecorder.stop();
    } catch (error) {
      console.error("Error stopping MediaRecorder:", error);

      // Add error state
      if (stopRecButton) {
        stopRecButton.classList.remove("loading", "success");
        stopRecButton.classList.add("error");
      }

      // Fallback handling
      if (mediaRecorder.stream) {
        mediaRecorder.stream.getTracks().forEach((track) => track.stop());
      }
      resetEnhancedUI();
    }
  }
}

// Enhanced Delete Recording Handler
function handleDeleteRecording() {
  console.log("Enhanced delete button clicked.");

  // Add visual feedback
  if (deleteRecButton) {
    deleteRecButton.classList.add("pressed");
    setTimeout(() => deleteRecButton.classList.remove("pressed"), 150);
  }

  isRecordingCancelled = true;

  if (mediaRecorder && mediaRecorder.state === "recording") {
    console.log("Stopping MediaRecorder immediately for cancellation.");
    mediaRecorder.onstop = null;
    mediaRecorder.stop();
  }

  stopEnhancedWaveformVisualization();

  if (mediaRecorder && mediaRecorder.stream) {
    console.log("Stopping media stream tracks for cancellation.");
    mediaRecorder.stream.getTracks().forEach((track) => track.stop());
  }

  console.log("Calling enhanced resetUI for cancellation.");
  resetEnhancedUI();
}

// Enhanced Function to stop waveform visualization
function stopEnhancedWaveformVisualization() {
  if (waveformAnimation) {
    cancelAnimationFrame(waveformAnimation);
    waveformAnimation = null;
  }
  
  if (recordingUI) {
    recordingUI.style.display = 'none';
  }
  
  // Reset waveform bars to initial state
  if (waveformBars) {
    waveformBars.forEach(bar => {
      bar.style.height = '8px';
    });
  }
}

// Enhanced UI Reset Function
function resetEnhancedUI() {
  
  // Reset recognized text with fade animation
  if (recognizedTextDiv) {
    recognizedTextDiv.style.opacity = "0";
    setTimeout(() => {
      recognizedTextDiv.textContent = "";
      recognizedTextDiv.style.opacity = "1";
    }, 150);
  }
  if (recordingUI) {
    recordingUI.style.display = 'none';
  }
  if (pronunciationScoreDiv) pronunciationScoreDiv.textContent = "0%";

  // Enhanced microphone button reset
  if (micButton) {
    micButton.style.display = "inline-flex";
    micButton.disabled = false;
    micButton.classList.remove("recording");

    // Add bounce-in animation
    micButton.style.transform = "scale(0.8)";
    setTimeout(() => {
      micButton.style.transform = "scale(1)";
    }, 100);
  }

  // Enhanced retry button
  if (retryButton) {
    retryButton.style.display = "none";
    retryButton.disabled = true;
    retryButton.classList.remove("loading", "success", "error");
  }

  if (missingWordDiv) missingWordDiv.textContent = "";

  closeDialog();

  // Enhanced recording indicator hide
  if (recordingIndicator) {
    recordingIndicator.style.opacity = "0";
    recordingIndicator.style.transform = "translateY(-10px)";
    setTimeout(() => {
      recordingIndicator.style.display = "none";
      recordingIndicator.style.opacity = "1";
      recordingIndicator.style.transform = "translateY(0)";
    }, 300);
  }

  stopEnhancedWaveformVisualization();

  // Reset all states
  isRecording = false;
  isRecordingCancelled = false;
  mediaRecorder = null;
  recordingStartTime = null;
  speechDetected = false;

  // Reset button states
  toggleListenButtons(false);
  toggleBookmarkButtons(false);

  // Clear timeouts
  clearTimeout(noSpeechTimeout);
  clearTimeout(recordingTimeout);

  // Reset sentence scores
  if (sentenceScores[currentSentenceIndex] !== undefined) {
    totalPronunciationScore -= sentenceScores[currentSentenceIndex];
    sentenceScores[currentSentenceIndex] = 0;
    updateProgress();
  }

  completedSentences.delete(currentSentenceIndex);
  updateProgress();

  console.log("Enhanced UI Reset completed.");
}

// Function to update sentence counter
function updateSentenceCounter() {
  if (lessons.length === 0 || currentLessonIndex === -1) return;

  const currentLesson = lessons[currentLessonIndex];
  if (currentSentenceElement) {
    currentSentenceElement.textContent = currentSentenceIndex + 1;
  }
  if (totalSentencesElement) {
    totalSentencesElement.textContent = currentLesson.sentences.length;
  }
}

// Function to update progress
function updateProgress() {
  if (lessons.length === 0 || currentLessonIndex === -1) return;

  const currentLesson = lessons[currentLessonIndex];
  const totalSentences = currentLesson.sentences.length;
  const progress = (completedSentences.size / totalSentences) * 100;

  if (progressBarFill) {
    progressBarFill.style.width = `${progress}%`;
  }

  if (progressPercentageElement) {
    progressPercentageElement.textContent = `${Math.round(progress)}%`;
  }
}

// Function to update sentence
function updateSentence() {
  if (lessons.length === 0) return;
  const currentLesson = lessons[currentLessonIndex];
  const currentSentence = currentLesson.sentences[currentSentenceIndex];

  if (sentenceElement) {
    const sentenceTextElement = sentenceElement.querySelector(".sentence-text");
    if (sentenceTextElement) {
      sentenceTextElement.textContent = currentSentence.english;
    }
  }

  updateSentenceCounter();

  if (translationDiv) {
    const translationTextElement =
      translationDiv.querySelector(".translation-text");
    if (translationTextElement) {
      translationTextElement.textContent = currentSentence.arabic;
    }
  }

  // Load video if available
  if (currentSentence.videoSrc) {
    loadVideo(currentSentence.videoSrc);
  }

  if (recognizedTextDiv) recognizedTextDiv.textContent = "";
  if (pronunciationScoreDiv) pronunciationScoreDiv.textContent = "0%";

  if (micButton) {
    micButton.style.display = "inline-flex";
    micButton.classList.remove("recording");
  }

  if (retryButton) {
    retryButton.style.display = "none";
    retryButton.disabled = true;
  }

  if (missingWordDiv) missingWordDiv.textContent = "";

  closeDialog();

  toggleListenButtons(false);
  toggleBookmarkButtons(false);

  updateProgress();
}

// Normalize text (remove punctuation and convert to lowercase)
function normalizeText(text) {
  return text.toLowerCase().replace(/[^\w\s]/g, "");
}

// Check if two words are exactly the same
function isExactMatch(word1, word2) {
  return word1 === word2;
}

// Calculate Levenshtein distance between two strings
function levenshteinDistance(str1, str2) {
  const m = str1.length;
  const n = str2.length;

  const dp = Array(m + 1)
    .fill()
    .map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

// Function to calculate similarity between two words
function calculateSimilarity(word1, word2) {
  word1 = word1.toLowerCase();
  word2 = word2.toLowerCase();

  if (word1 === word2) return 1;

  const lengthDiff = Math.abs(word1.length - word2.length);
  if (lengthDiff > Math.min(word1.length, word2.length)) {
    return 0.1;
  }

  const distance = levenshteinDistance(word1, word2);
  const maxDistance = Math.max(word1.length, word2.length);
  let similarity = 1 - distance / maxDistance;

  if (lengthDiff > 0) {
    similarity *= 1 - (lengthDiff / maxDistance) * 0.5;
  }

  if (Math.min(word1.length, word2.length) <= 3 && distance > 0) {
    similarity *= 0.7;
  }

  if ((word1.startsWith(word2) || word2.startsWith(word1)) && lengthDiff > 2) {
    similarity *= 0.8;
  }

  return similarity;
}

// Enhanced pronunciation score calculation
function calculatePronunciationScore(transcript, expectedSentence) {
  const transcriptWords = normalizeText(transcript)
    .split(/\s+/)
    .filter((word) => word.trim() !== "");
  const sentenceWords = normalizeText(expectedSentence.english)
    .split(/\s+/)
    .filter((word) => word.trim() !== "");

  let correctWords = 0;
  let missingWords = [];

  console.log("Recognized Words:", transcriptWords);
  console.log("Expected Words:", sentenceWords);

  let matchedTranscriptIndices = new Array(transcriptWords.length).fill(false);
  let matchedSentenceIndices = new Array(sentenceWords.length).fill(false);

  // Exact matches first
  for (let i = 0; i < sentenceWords.length; i++) {
    for (let j = 0; j < transcriptWords.length; j++) {
      if (
        !matchedTranscriptIndices[j] &&
        !matchedSentenceIndices[i] &&
        isExactMatch(transcriptWords[j], sentenceWords[i])
      ) {
        matchedTranscriptIndices[j] = true;
        matchedSentenceIndices[i] = true;
        correctWords++;
        break;
      }
    }
  }

  // Similarity matches
  let potentialMatches = [];

  for (let i = 0; i < sentenceWords.length; i++) {
    if (matchedSentenceIndices[i]) continue;

    for (let j = 0; j < transcriptWords.length; j++) {
      if (matchedTranscriptIndices[j]) continue;

      const similarity = calculateSimilarity(
        transcriptWords[j],
        sentenceWords[i]
      );
      if (similarity > 0) {
        potentialMatches.push({
          sentenceIndex: i,
          transcriptIndex: j,
          similarity: similarity,
          transcriptWord: transcriptWords[j],
          expectedWord: sentenceWords[i],
        });
      }
    }
  }

  potentialMatches.sort((a, b) => b.similarity - a.similarity);

  for (const match of potentialMatches) {
    if (
      !matchedSentenceIndices[match.sentenceIndex] &&
      !matchedTranscriptIndices[match.transcriptIndex]
    ) {
      if (match.similarity >= 0.85) {
        matchedSentenceIndices[match.sentenceIndex] = true;
        matchedTranscriptIndices[match.transcriptIndex] = true;
        correctWords += match.similarity;
      }
    }
  }

  // Build result display
  let spokenSentenceText = "";
  for (let j = 0; j < transcriptWords.length; j++) {
    if (!matchedTranscriptIndices[j]) {
      spokenSentenceText += `<span style="color: red;">${transcriptWords[j]}</span> `;
    } else {
      let found = false;
      for (let i = 0; i < sentenceWords.length; i++) {
        if (
          matchedSentenceIndices[i] &&
          calculateSimilarity(transcriptWords[j], sentenceWords[i]) >= 0.85
        ) {
          spokenSentenceText += `<span style="color: green;">${transcriptWords[j]}</span> `;
          found = true;
          break;
        }
      }
      if (!found) {
        spokenSentenceText += `<span style="color: red;">${transcriptWords[j]}</span> `;
      }
    }
  }

  if (recognizedTextDiv) {
    recognizedTextDiv.innerHTML = `
      <div style="margin-bottom: 10px;">
        <strong>Original:</strong><br>
        ${expectedSentence.english}
      </div>
      <div>
        <strong>You said:</strong><br>
        ${spokenSentenceText.trim()}
      </div>
    `;
  }

  if (missingWordDiv && missingWords.length > 0) {
    missingWordDiv.textContent = `Missing: ${missingWords.join(", ")}`;
  } else if (missingWordDiv) {
    missingWordDiv.textContent = "";
  }

  const pronunciationScore = (correctWords / sentenceWords.length) * 100;

  if (pronunciationScore > 50) {
    playSoundEffect("success");
  } else {
    playSoundEffect("failure");
  }

  if (pronunciationScore >= 50) {
    completedSentences.add(currentSentenceIndex);
  }

  sentenceScores[currentSentenceIndex] = pronunciationScore;
  totalPronunciationScore = sentenceScores.reduce(
    (sum, score) => sum + score,
    0
  );

  updateProgress();
  animateScoreCircle(Math.round(pronunciationScore));

  return Math.round(pronunciationScore);
}

// Function to speak sentence
function speakSentence() {
  if (isRecording) {
    alert(
      "Cannot listen to example while recording. Please finish recording first."
    );
    return;
  }
  if (isSpeaking) {
    speechSynthesis.cancel();
    isSpeaking = false;
    return;
  }
  if (!lessons || lessons.length === 0 || currentLessonIndex === -1) {
    alert("Please wait for lessons to load.");
    return;
  }
  const currentLesson = lessons[currentLessonIndex];
  if (
    !currentLesson ||
    !currentLesson.sentences ||
    !currentLesson.sentences[currentSentenceIndex]
  ) {
    alert("Current sentence not available.");
    return;
  }
  const sentence = currentLesson.sentences[currentSentenceIndex].english;
  isSpeaking = true;
  currentUtterance = new SpeechSynthesisUtterance(sentence);
  currentUtterance.lang = "en-US";
  currentUtterance.onend = () => {
    isSpeaking = false;
  };
  currentUtterance.onerror = () => {
    isSpeaking = false;
  };
  speechSynthesis.speak(currentUtterance);
}

// Function to play recorded audio
function playRecordedAudio() {
  if (!recordedAudioBlob) {
    alert("No recorded audio available.");
    return;
  }
  if (isRecording) {
    alert("Cannot play audio while recording. Please finish recording first.");
    return;
  }
  if (isPlaying) {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    isPlaying = false;
    return;
  }
  initializeAudioContext();
  const audioURL = URL.createObjectURL(recordedAudioBlob);
  currentAudio = new Audio(audioURL);
  currentAudio.addEventListener("error", () => {
    alert("Error playing audio. Please try again.");
    isPlaying = false;
  });
  isPlaying = true;
  currentAudio
    .play()
    .then(() => {
      console.log("Playback started successfully");
    })
    .catch(() => {
      isPlaying = false;
      alert("Could not play audio. Please try again.");
    });
  currentAudio.onended = () => {
    isPlaying = false;
  };
}

// Enhanced Button Event Listeners with Better Feedback
function setupEnhancedEventListeners() {
  // Enhanced microphone button
  micButton?.addEventListener("click", async () => {
    if (!isRecording) {
      // Add click animation
      micButton.style.transform = "scale(0.95)";
      setTimeout(() => {
        micButton.style.transform = "scale(1)";
      }, 100);

      await startEnhancedAudioRecording();
    }
  });

  // Enhanced delete button with haptic feedback simulation
  deleteRecButton?.addEventListener("click", (e) => {
    e.preventDefault();

    // Add enhanced visual feedback
    deleteRecButton.classList.add("pressed");

    // Simulate haptic feedback with animation
    deleteRecButton.style.animation = "shake 0.3s ease-in-out";

    setTimeout(() => {
      deleteRecButton.classList.remove("pressed");
      deleteRecButton.style.animation = "";
      handleDeleteRecording();
    }, 150);
  });

  // Enhanced stop button with success feedback
  stopRecButton?.addEventListener("click", (e) => {
    e.preventDefault();

    // Add enhanced visual feedback
    stopRecButton.classList.add("pressed");

    setTimeout(() => {
      stopRecButton.classList.remove("pressed");
      handleStopRecording();
    }, 150);
  });

  // Enhanced touch support
  if ("ontouchstart" in window) {
    deleteRecButton?.addEventListener("touchend", (e) => {
      e.preventDefault();
      handleDeleteRecording();
    });

    stopRecButton?.addEventListener("touchend", (e) => {
      e.preventDefault();
      handleStopRecording();
    });
  }
}

// Enhanced Shake Animation for Delete Button
const shakeKeyframes = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-2px); }
    75% { transform: translateX(2px); }
  }
`;

// Add shake animation to document
if (!document.querySelector("#shake-animation")) {
  const style = document.createElement("style");
  style.id = "shake-animation";
  style.textContent = shakeKeyframes;
  document.head.appendChild(style);
}

// Enhanced Performance Monitoring
const WaveformPerformance = {
  frameCount: 0,
  lastTime: performance.now(),
  lastFPS: 0,

  monitor() {
    this.frameCount++;
    const currentTime = performance.now();

    if (currentTime - this.lastTime >= 1000) {
      const fps = Math.round(
        (this.frameCount * 1000) / (currentTime - this.lastTime)
      );
      this.lastFPS = fps;
      console.log(`Waveform FPS: ${fps}`);

      // Adjust quality based on performance
      if (fps < 30 && analyser) {
        analyser.fftSize = 256; // Reduce quality for better performance
      } else if (fps > 50 && analyser) {
        analyser.fftSize = 512; // Increase quality when performance allows
      }

      this.frameCount = 0;
      this.lastTime = currentTime;
    }
  },
};

// Make WaveformPerformance globally available for development monitoring
window.WaveformPerformance = WaveformPerformance;

// Override the original draw function with performance monitoring
const originalDrawFunction = drawEnhancedWaveform;
drawEnhancedWaveform = function () {
  WaveformPerformance.monitor();
  return originalDrawFunction.apply(this, arguments);
};

// Basic Event listeners (keeping existing functionality)
listenButton?.addEventListener("click", () => {
  if (isSpeaking) {
    speechSynthesis.cancel();
    isSpeaking = false;
  } else {
    speakSentence();
  }
});

listen2Button?.addEventListener("click", () => {
  if (isSpeaking) {
    speechSynthesis.cancel();
    isSpeaking = false;
  } else {
    speakSentence();
  }
});

bookmarkIcon?.addEventListener("click", playRecordedAudio);
bookmarkIcon2?.addEventListener("click", playRecordedAudio);

// Enhanced Load Lessons Function
async function loadLessons() {
  try {
    const response = await fetch("data.json");
    if (!response.ok)
      throw new Error(`Failed to fetch lessons: ${response.statusText}`);
    const data = await response.json();
    if (!data || !data.lessons)
      throw new Error("Invalid JSON structure: 'lessons' array not found");

    lessons = data.lessons;
    const quizId =
      new URLSearchParams(window.location.search).get("quizId") || "131";
    currentLessonIndex = lessons.findIndex(
      (lesson) => lesson.quizId === quizId
    );
    if (currentLessonIndex === -1) currentLessonIndex = 0;

    updateSentence();
    updateSentenceCounter();
    updateProgress();
    
    console.log("Lessons loaded successfully");
  } catch (error) {
    console.error("Error loading lessons:", error);
  }
}

// Initialize lessons on page load
loadLessons();

// Enhanced Retry Button Event Listener
retryButton?.addEventListener("click", () => {
  clearTimeout(recordingTimeout);
  closeDialog();
  resetEnhancedUI();
  if (mediaRecorder && mediaRecorder.state === "recording")
    mediaRecorder.stop();
});

// Enhanced Next Button Event Listener
nextButton?.addEventListener("click", () => {
  const currentLesson = lessons[currentLessonIndex];
  if (currentSentenceIndex < currentLesson.sentences.length - 1) {
    currentSentenceIndex++;
    updateSentence();
    updateSentenceCounter();
    updateProgress();
    isRecording = false;
    toggleListenButtons(false);
    toggleBookmarkButtons(false);
    if (mediaRecorder && mediaRecorder.state === "recording")
      mediaRecorder.stop();
  } else {
    const congratulationModal = new bootstrap.Modal(
      document.getElementById("congratulationModal")
    );
    const completionPercentage =
      (completedSentences.size / currentLesson.sentences.length) * 100;
    if (overallScoreDiv)
      overallScoreDiv.textContent = `${Math.round(completionPercentage)}%`;
    congratulationModal.show();
  }
});

// Enhanced Continue Button Event Listener
continueButton?.addEventListener("click", () => {
  const congratulationModal = bootstrap.Modal.getInstance(
    document.getElementById("congratulationModal")
  );
  congratulationModal.hide();
  if (micButton) {
    micButton.style.display = "inline-flex";
    micButton.disabled = false;
    micButton.classList.remove("recording");
  }
  if (listenButton) listenButton.disabled = false;
  if (recordingIndicator) recordingIndicator.style.display = "none";
});

// Enhanced Start Audio Recording Function
async function startEnhancedAudioRecording() {
  try {
    initializeAudioContext();
    await resumeAudioContext();

    if (!audioContext) {
      alert("AudioContext could not be initialized. Cannot record.");
      return;
    }

    console.log("Starting enhanced audio recording...");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 44100,
      },
    });

    audioChunks = [];
    mediaRecorder = new MediaRecorder(stream, {
      mimeType: "audio/webm;codecs=opus",
      audioBitsPerSecond: 128000,
    });

    // Enhanced recording state setup
    isRecording = true;
    recordingStartTime = Date.now();
    toggleListenButtons(true);
    toggleBookmarkButtons(true);
    isRecordingCancelled = false;

    // Setup enhanced waveform visualization
    setupWaveformVisualization(stream);

    // Enhanced data collection
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0 && !isRecordingCancelled) {
        audioChunks.push(event.data);
      }
    };

    // Enhanced stop handler
    mediaRecorder.onstop = async () => {
      console.log("Enhanced mediaRecorder.onstop triggered.");

      if (isRecordingCancelled) {
        console.log("onstop: Recording was cancelled, skipping processing.");
        isRecordingCancelled = false;
        return;
      }

      stopEnhancedWaveformVisualization();

      if (audioChunks.length === 0) {
        console.warn("No audio chunks recorded.");
        resetEnhancedUI();
        if (recognizedTextDiv) {
          recognizedTextDiv.innerHTML =
            '<span style="color: #ff6b6b;">Recording too short or silent</span>';
        }
        if (retryButton) {
          retryButton.style.display = "inline-block";
          retryButton.disabled = false;
        }
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      // Create enhanced audio blob
      recordedAudioBlob = new Blob(audioChunks, { type: "audio/webm" });
      console.log(
        "Enhanced recorded audio blob created, size:",
        recordedAudioBlob?.size
      );
      audioChunks = [];

      // Enhanced UI updates after stopping
      if (micButton) {
        micButton.innerHTML = '<i class="fas fa-microphone"></i>';
        micButton.disabled = false;
        micButton.classList.remove("recording");
        micButton.style.animation =
          "pulse 2s infinite, glow 2s infinite alternate";
      }

      if (retryButton) {
        retryButton.style.display = "inline-block";
        retryButton.disabled = false;
      }

      if (recordingIndicator) {
        recordingIndicator.style.display = "none";
      }

      // Reset recording state
      isRecording = false;
      recordingStartTime = null;
      toggleListenButtons(false);
      toggleBookmarkButtons(false);

      console.log("Enhanced UI updated after recording stop.");
      stream.getTracks().forEach((track) => track.stop());

      // Enhanced transcription process
      if (recordedAudioBlob && recordedAudioBlob.size > 100) {
        console.log("Starting enhanced transcription...");

        // Enhanced loading state
        if (recognizedTextDiv) {
          recognizedTextDiv.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--primary-color);">
              <i class="fas fa-spinner fa-spin"></i>
              <span>Analyzing your pronunciation...</span>
            </div>
          `;
        }

        if (pronunciationScoreDiv) pronunciationScoreDiv.textContent = "...";

        if (micButton) {
          micButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
          micButton.style.color = "#fff";
          micButton.style.background = "var(--gradient-primary)";
          micButton.classList.add("loading");
        }

        const transcription = await uploadAudioToAssemblyAI(recordedAudioBlob);

        if (transcription !== null) {
          console.log("Enhanced transcription received:", transcription);

          const pronunciationScore = calculatePronunciationScore(
            transcription,
            lessons[currentLessonIndex].sentences[currentSentenceIndex]
          );

          if (pronunciationScoreDiv)
            pronunciationScoreDiv.textContent = `${pronunciationScore}%`;

          // Enhanced score animation
          animateScoreCircle(pronunciationScore);
          totalPronunciationScore += pronunciationScore;

          console.log("Enhanced score calculated and totals updated.");
          updateProgress();

          // Restore enhanced mic icon
          if (micButton) {
            micButton.innerHTML = '<i class="fas fa-microphone"></i>';
            micButton.style.color = "#fff";
            micButton.style.background = "";
            micButton.classList.remove("loading");
            micButton.style.animation =
              "pulse 2s infinite, glow 2s infinite alternate";
          }

          openDialog();
          console.log("Enhanced dialog opened.");
        } else {
          console.log("Enhanced transcription failed.");
          if (recognizedTextDiv) {
            recognizedTextDiv.innerHTML =
              '<span style="color: #ff6b6b;">Transcription failed - please try again</span>';
          }
          if (micButton) {
            micButton.innerHTML = '<i class="fas fa-microphone"></i>';
            micButton.classList.remove("loading");
            micButton.style.animation =
              "pulse 2s infinite, glow 2s infinite alternate";
          }
        }
      } else {
        console.warn("Enhanced: Recorded audio blob is too small.");
        if (recognizedTextDiv) {
          recognizedTextDiv.innerHTML =
            '<span style="color: #ff6b6b;">Recording too short or silent</span>';
        }
        if (retryButton) {
          retryButton.style.display = "inline-block";
          retryButton.disabled = false;
        }
      }
    };

    // Enhanced error handler
    mediaRecorder.onerror = (event) => {
      console.error("Enhanced MediaRecorder error:", event.error);
      alert(`Recording error: ${event.error.name} - ${event.error.message}`);
      resetEnhancedUI();
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };

    // Start enhanced recording
    mediaRecorder.start(100);

    // Enhanced microphone button state
    if (micButton) {
      micButton.innerHTML = '<i class="fas fa-microphone-slash"></i>';
      micButton.disabled = true;
      micButton.classList.add("recording");
    }

    // Enhanced recording indicator
    if (recordingIndicator) {
      recordingIndicator.style.display = "flex";
      recordingIndicator.style.opacity = "0";
      recordingIndicator.style.transform = "translateY(10px)";

      setTimeout(() => {
        recordingIndicator.style.opacity = "1";
        recordingIndicator.style.transform = "translateY(0)";
      }, 100);
    }

    console.log("Enhanced recording UI updated for start.");

    // Enhanced auto-stop timeout
    clearTimeout(recordingTimeout);
    recordingTimeout = setTimeout(() => {
      console.log("Enhanced recording duration timeout reached.");
      if (mediaRecorder && mediaRecorder.state === "recording") {
        console.log("Auto-stopping enhanced recorder due to timeout...");
        mediaRecorder.stop();
      }
    }, RECORDING_DURATION);

    console.log(`Enhanced recording timeout set for ${RECORDING_DURATION}ms`);
  } catch (error) {
    console.error("Error in enhanced startAudioRecording:", error);
    alert(
      `Could not start recording: ${error.message}. Please check microphone permissions.`
    );

    // Enhanced error cleanup
    isRecording = false;
    recordingStartTime = null;
    toggleListenButtons(false);
    toggleBookmarkButtons(false);
    stopEnhancedWaveformVisualization();
  }
}

// Enhanced AssemblyAI Upload Function
async function uploadAudioToAssemblyAI(audioBlob) {
  try {
    const uploadResponse = await fetch("https://api.assemblyai.com/v2/upload", {
      method: "POST",
      headers: {
        authorization: ASSEMBLYAI_API_KEY,
        "content-type": "application/octet-stream",
      },
      body: audioBlob,
    });
    if (!uploadResponse.ok)
      throw new Error(`Failed to upload audio: ${uploadResponse.statusText}`);

    const uploadData = await uploadResponse.json();
    const transcriptionResponse = await fetch(
      "https://api.assemblyai.com/v2/transcript",
      {
        method: "POST",
        headers: {
          authorization: ASSEMBLYAI_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({ audio_url: uploadData.upload_url }),
      }
    );
    if (!transcriptionResponse.ok)
      throw new Error(
        `Failed to submit transcription request: ${transcriptionResponse.statusText}`
      );

    const transcriptionData = await transcriptionResponse.json();
    const transcriptId = transcriptionData.id;

    while (true) {
      const statusResponse = await fetch(
        `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
        {
          headers: { authorization: ASSEMBLYAI_API_KEY },
        }
      );
      if (!statusResponse.ok)
        throw new Error(
          `Failed to get transcription status: ${statusResponse.statusText}`
        );

      const statusData = await statusResponse.json();
      if (statusData.status === "completed") return statusData.text;
      else if (statusData.status === "error")
        throw new Error("Transcription failed");

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  } catch (error) {
    console.error("Error in AssemblyAI transcription:", error);
    alert("Failed to transcribe audio. Please try again.");
    return null;
  }
}

// Initialize enhanced event listeners when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  setupEnhancedEventListeners();
  console.log("Enhanced waveform system initialized.");
});

// Enhanced Function to show dialog with animation
function showDialog() {
  if (dialogContainer) {
    // Make sure the dialog is initially hidden
    dialogContainer.style.display = "block";
    dialogContainer.classList.remove("active");

    // Add the dialog content if it's missing
    if (!dialogContainer.querySelector(".dialog-content")) {
      console.log("Dialog content missing, check HTML structure");
      return;
    }

    // Start the animation after one frame
    requestAnimationFrame(() => {
      dialogContainer.classList.add("active");
    });

    // Run the circle animation if present
    setTimeout(() => {
      if (scoreCircle) {
        scoreCircle.classList.add("animate");
      }
    }, 300);

    console.log("Dialog opened successfully");
  }
}

// Ensure this function is called instead of openDialog
function openDialog() {
  showDialog();
}

// Add event listeners for buttons if not present
document.addEventListener("DOMContentLoaded", function () {
  // Close button
  const closeBtn = document.querySelector(".close-btn");
  if (closeBtn) {
    closeBtn.addEventListener("click", closeDialog);
  }

  // Dialog backdrop
  const dialogBackdrop = document.querySelector(".dialog-backdrop");
  if (dialogBackdrop) {
    dialogBackdrop.addEventListener("click", closeDialog);
  }

  // Retry button
  const retryBtn = document.getElementById("retryButton");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      closeDialog();
      resetEnhancedUI();
    });
  }

  // Next button
  const nextBtn = document.getElementById("nextButton");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      closeDialog();
      // Continue to next sentence logic handled in existing event listener
    });
  }
});

// Enhanced Dialog Content Update Function
function updateDialogContent(score, recognizedText, missingWords) {
  // Update the score inside the circle
  if (scorePercentage) {
    scorePercentage.textContent = `${score}%`;
  }

  // Update the score circle
  animateScoreCircle(score);

  // Update the recognized text
  if (recognizedTextDiv) {
    recognizedTextDiv.innerHTML = recognizedText;
  }

  // Update the missing words
  if (missingWordDiv) {
    missingWordDiv.textContent = missingWords;
  }

  // Update the Continue button color based on the score
  const nextButton = document.getElementById("nextButton");
  if (nextButton) {
    if (score < 50) {
      nextButton.style.background = "var(--gradient-danger)";
      nextButton.classList.add("error");
      nextButton.classList.remove("success");
    } else {
      nextButton.style.background = "var(--gradient-primary)";
      nextButton.classList.add("success");
      nextButton.classList.remove("error");
    }
  }
}

// Enhanced Error Handling
window.addEventListener('error', function(e) {
  console.error('Global error caught:', e.error);
  
  // Stop any ongoing recording
  if (isRecording && mediaRecorder && mediaRecorder.state === "recording") {
    try {
      mediaRecorder.stop();
    } catch (err) {
      console.error('Error stopping recorder during error cleanup:', err);
    }
  }
  
  // Reset UI
  resetEnhancedUI();
});

// Enhanced Unload Handler
window.addEventListener('beforeunload', function() {
  // Clean up audio resources
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
  }
  
  if (audioContext && audioContext.state !== 'closed') {
    audioContext.close();
  }
});

// Export functions for global access (useful for debugging)
if (typeof window !== 'undefined') {
  window.resetEnhancedUI = resetEnhancedUI;
  window.setupWaveformVisualization = setupWaveformVisualization;
  window.drawEnhancedWaveform = drawEnhancedWaveform;
  window.updateRecordingTimer = updateRecordingTimer;
}

console.log("Enhanced records.js with waveform system loaded successfully! ðŸš€");