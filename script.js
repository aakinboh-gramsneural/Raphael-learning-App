// Game state
let score = 0;
let level = 1;
let currentNumber = 0;
let correctTens = 0;
let correctOnes = 0;
let musicPlaying = false;
let userTensAnswer = null;
let userOnesAnswer = null;
let draggedDigit = null;

// Speech synthesis for French audio
const synth = window.speechSynthesis;
let frenchVoice = null;
let isSpeaking = false;

// Get French voice
function loadFrenchVoice() {
    const voices = synth.getVoices();
    frenchVoice = voices.find(voice => voice.lang.startsWith('fr')) || voices[0];
}

// Load voices when available
if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = loadFrenchVoice;
}
setTimeout(loadFrenchVoice, 100);

// Speak text in French using Azure Neural Voices
async function speak(text, character = 'leo') {
    try {
        // Use Azure Neural voices if available
        if (typeof azureCleanClient !== 'undefined' && azureCleanClient.isReady) {
            // Stop any currently playing audio to prevent overlap
            if (azureCleanClient.currentAudio) {
                console.log('🛑 Stopping previous audio to prevent overlap');
                azureCleanClient.stopCurrentAudio();
            }
            
            // Select voice based on character
            const voice = character === 'leo' 
                ? azureCleanClient.neuralVoices.gentle_male  // Henri (male voice for Léo)
                : azureCleanClient.neuralVoices.child_friendly; // Denise (female voice for Sophie)
            
            console.log(`🎤 Speaking with Azure Neural Voice: ${voice} for ${character}`);
            
            await azureCleanClient.speak(text, {
                voice: voice,
                contentType: 'default'
            });
        } else {
            // Fallback to web speech (should not happen with Azure setup)
            console.warn('⚠️ Azure Neural voices not available, using web speech fallback');
            const synth = window.speechSynthesis;
            synth.cancel();
            
            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'fr-FR';
                utterance.pitch = character === 'leo' ? 0.9 : 1.1;
                utterance.rate = 0.75;
                utterance.volume = 0.9;
                
                if (frenchVoice) {
                    utterance.voice = frenchVoice;
                }
                
                if (text.length > 20) {
                    utterance.text = text.replace(/([.!?])/g, '$1 ');
                }
                
                utterance.onstart = () => { isSpeaking = true; };
                utterance.onend = () => { isSpeaking = false; };
                utterance.onerror = () => { isSpeaking = false; };
                
                synth.speak(utterance);
            }, 100);
        }
    } catch (error) {
        console.error('Speech synthesis failed:', error);
    }
}

// DOM elements
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const questionEl = document.getElementById('question');
const numberDisplay = document.getElementById('number-display');
const equationDisplay = document.getElementById('equation-display');
const visualBlocksSection = document.getElementById('visual-blocks-section');
const tensVisual = document.getElementById('tens-visual');
const onesVisual = document.getElementById('ones-visual');
const tensDropZone = document.getElementById('tens-drop-zone');
const onesDropZone = document.getElementById('ones-drop-zone');
const checkBtn = document.getElementById('check-btn');
const playBtn = document.getElementById('play-btn');
const musicBtn = document.getElementById('music-btn');
const leoSpeech = document.getElementById('leo-speech');
const sophieSpeech = document.getElementById('sophie-speech');
const celebration = document.getElementById('celebration');

// Funny phrases
const leoPhrases = [
    "GOOOAL! Quel tir, Raphael!",
    "Mais c'est Messi! Tu es trop fort!",
    "Barça gagne grâce à toi! Continue!",
    "Quel frappe! Léo est fou de joie!",
    "Comme au Camp Nou! Bravo!"
];

const sophiePhrases = [
    "But magnifique! Visca el Barça!",
    "Passe décisive! Tu es un champion!",
    "Quel contrôle! Tu joues comme Yamal!",
    "Frappe imparable! Incroyable!",
    "Sophie fait la ola pour toi!"
];

const fartJokes = [
    "Prout! Le gardien a loupé le ballon! Essaie encore!",
    "Oh non! Tir à côté! Allez, une nouvelle attaque!",
    "Prout prout! Hors-jeu! Réessaie!",
    "Aïe! Le ballon est sorti! Tu vas y arriver!",
    "Oh là là! Arrêt du gardien! Encore un tir!"
];

const encouragements = [
    "Allez Raphael, c'est parti pour l'attaque!",
    "Encore un petit effort! Tu es dans la surface!",
    "Presque! Le ballon touche le poteau!",
    "Bonne équipe! Barça croit en toi!"
];

// Sound effects (using Web Audio API)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(frequency, duration, type = 'sine') {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playSuccessSound() {
    playSound(523.25, 0.2); // C
    setTimeout(() => playSound(659.25, 0.2), 100); // E
    setTimeout(() => playSound(783.99, 0.3), 200); // G
}

function playErrorSound() {
    playSound(200, 0.3, 'sawtooth');
}

function playFartSound() {
    playSound(100, 0.5, 'sawtooth');
    setTimeout(() => playSound(80, 0.3, 'sawtooth'), 200);
}

function playClickSound() {
    playSound(400, 0.1);
}

// Music
let musicInterval;
const melody = [
    { note: 523.25, duration: 0.3 }, // C
    { note: 587.33, duration: 0.3 }, // D
    { note: 659.25, duration: 0.3 }, // E
    { note: 698.46, duration: 0.3 }, // F
    { note: 783.99, duration: 0.6 }  // G
];

function toggleMusic() {
    if (musicPlaying) {
        clearInterval(musicInterval);
        musicPlaying = false;
        musicBtn.textContent = '🎵 Musique';
    } else {
        let noteIndex = 0;
        musicInterval = setInterval(() => {
            const { note, duration } = melody[noteIndex];
            playSound(note, duration);
            noteIndex = (noteIndex + 1) % melody.length;
        }, 400);
        musicPlaying = true;
        musicBtn.textContent = '🔇 Stop';
    }
}

// Show speech bubble
function showSpeech(character, message, duration = 3000, shouldSpeak = true) {
    const speechEl = character === 'leo' ? leoSpeech : sophieSpeech;
    speechEl.textContent = message;
    speechEl.style.display = 'block';
    
    // Speak the message in French using Azure Neural Voices
    if (shouldSpeak) {
        speak(message, character); // Pass character to select appropriate voice
    }
    
    setTimeout(() => {
        speechEl.style.display = 'none';
    }, duration);
}

// Create confetti
function createConfetti() {
    const emojis = ['🎉', '⭐', '💛', '⚡', '🛡️', '🎊', '✨'];
    for (let i = 0; i < 30; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
            celebration.appendChild(confetti);
            
            setTimeout(() => confetti.remove(), 3000);
        }, i * 50);
    }
}

// Generate visual blocks
function generateVisualBlocks() {
    tensVisual.innerHTML = '';
    onesVisual.innerHTML = '';
    
    // Show the visual blocks section
    visualBlocksSection.style.display = 'block';
    
    // Create tens blocks
    for (let i = 0; i < correctTens; i++) {
        setTimeout(() => {
            const block = document.createElement('div');
            block.className = 'visual-block';
            block.textContent = '🟦';
            tensVisual.appendChild(block);
        }, i * 100);
    }
    
    // Create ones blocks
    for (let i = 0; i < correctOnes; i++) {
        setTimeout(() => {
            const block = document.createElement('div');
            block.className = 'visual-block';
            block.textContent = '🍬';
            onesVisual.appendChild(block);
        }, (correctTens * 100) + (i * 100));
    }
}

// Update equation display
function updateEquationDisplay() {
    if (userTensAnswer !== null && userOnesAnswer !== null) {
        // Both digits placed - show equation
        equationDisplay.style.display = 'block';
        let equationText = `${currentNumber} = `;
        if (userTensAnswer > 0 && userOnesAnswer > 0) {
            equationText += `${userTensAnswer} dizaine${userTensAnswer > 1 ? 's' : ''} + ${userOnesAnswer} unité${userOnesAnswer > 1 ? 's' : ''}`;
        } else if (userTensAnswer > 0) {
            equationText += `${userTensAnswer} dizaine${userTensAnswer > 1 ? 's' : ''}`;
        } else {
            equationText += `${userOnesAnswer} unité${userOnesAnswer > 1 ? 's' : ''}`;
        }
        equationDisplay.textContent = equationText;
    } else {
        equationDisplay.style.display = 'none';
    }
}

// Start new round
// Start new round with AI-generated problems and progress tracking
async function startNewRound() {
    playClickSound();
    
    // Track that user started a new round
    const startTime = Date.now();
    
    try {
        // Generate AI problem or use fallback
        const problem = await openAIClient.generateAdaptiveProblem();
        
        if (problem && problem.number) {
            currentNumber = problem.number;
            correctTens = problem.tens || Math.floor(currentNumber / 10);
            correctOnes = problem.ones || (currentNumber % 10);
            
            // Update question with AI-generated story if available
            if (problem.story) {
                questionEl.textContent = problem.story + ` Décompose ${currentNumber}!`;
            } else {
                questionEl.textContent = `Glisse les chiffres de ${currentNumber} dans les bonnes boîtes!`;
            }
        } else {
            // Fallback to original logic
            const maxNumber = Math.min(30 + (level * 15), 99);
            currentNumber = Math.floor(Math.random() * maxNumber) + 1;
            correctTens = Math.floor(currentNumber / 10);
            correctOnes = currentNumber % 10;
            questionEl.textContent = `Glisse les chiffres de ${currentNumber} dans les bonnes boîtes!`;
        }
    } catch (error) {
        console.error('Error generating AI problem:', error);
        // Fallback to original logic
        const maxNumber = Math.min(30 + (level * 15), 99);
        currentNumber = Math.floor(Math.random() * maxNumber) + 1;
        correctTens = Math.floor(currentNumber / 10);
        correctOnes = currentNumber % 10;
        questionEl.textContent = `Glisse les chiffres de ${currentNumber} dans les bonnes boîtes!`;
    }
    
    // Create draggable digits
    numberDisplay.innerHTML = '';
    const numStr = currentNumber.toString().padStart(2, '0');
    
    numStr.split('').forEach((digit, index) => {
        const digitEl = document.createElement('div');
        digitEl.className = 'draggable-digit';
        digitEl.textContent = digit;
        digitEl.draggable = true;
        digitEl.dataset.digit = digit;
        digitEl.dataset.position = index === 0 ? 'tens' : 'ones';
        
        digitEl.addEventListener('dragstart', handleDigitDragStart);
        digitEl.addEventListener('dragend', handleDigitDragEnd);
        digitEl.addEventListener('click', () => handleDigitClick(digitEl));
        
        numberDisplay.appendChild(digitEl);
    });
    
    // Add voice input buttons to drop zones
    addVoiceInputButtons();
    
    // Reset drop zones
    tensDropZone.innerHTML = '<span class="placeholder">?</span>';
    onesDropZone.innerHTML = '<span class="placeholder">?</span>';
    userTensAnswer = null;
    userOnesAnswer = null;
    
    // Hide equation and visual blocks
    equationDisplay.style.display = 'none';
    visualBlocksSection.style.display = 'none';
    tensVisual.innerHTML = '';
    onesVisual.innerHTML = '';
    
    // Store round start time for progress tracking
    window.roundStartTime = startTime;
    
    // Speak the question
    setTimeout(() => {
        speak(questionEl.textContent, 'leo'); // Use Léo's voice for questions
    }, 500);
}

// Drag handlers for digits
function handleDigitDragStart(e) {
    draggedDigit = e.target;
    e.target.style.opacity = '0.5';
    playClickSound();
}

function handleDigitDragEnd(e) {
    e.target.style.opacity = '1';
    draggedDigit = null;
}

// Click handler for digits (easier for kids)
function handleDigitClick(digitEl) {
    playClickSound();
    
    // If digit is in number display, try to place it in tens first, then ones
    if (digitEl.parentElement === numberDisplay) {
        if (userTensAnswer === null) {
            // Place in tens
            tensDropZone.innerHTML = '';
            const newDigit = document.createElement('div');
            newDigit.className = 'placed-digit';
            newDigit.textContent = digitEl.dataset.digit;
            newDigit.addEventListener('click', () => handlePlacedDigitClick(newDigit, 'tens'));
            tensDropZone.appendChild(newDigit);
            userTensAnswer = parseInt(digitEl.dataset.digit);
            digitEl.remove();
            updateEquationDisplay();
        } else if (userOnesAnswer === null) {
            // Place in ones
            onesDropZone.innerHTML = '';
            const newDigit = document.createElement('div');
            newDigit.className = 'placed-digit';
            newDigit.textContent = digitEl.dataset.digit;
            newDigit.addEventListener('click', () => handlePlacedDigitClick(newDigit, 'ones'));
            onesDropZone.appendChild(newDigit);
            userOnesAnswer = parseInt(digitEl.dataset.digit);
            digitEl.remove();
            updateEquationDisplay();
        }
    }
    
    // Auto-check when both are filled
    if (userTensAnswer !== null && userOnesAnswer !== null) {
        setTimeout(checkAnswer, 500);
    }
}

// Click handler for placed digits (to remove them)
function handlePlacedDigitClick(digitEl, zone) {
    playClickSound();
    
    // Return digit to number display
    const returnedDigit = document.createElement('div');
    returnedDigit.className = 'draggable-digit';
    returnedDigit.textContent = digitEl.textContent;
    returnedDigit.draggable = true;
    returnedDigit.dataset.digit = digitEl.textContent;
    returnedDigit.addEventListener('dragstart', handleDigitDragStart);
    returnedDigit.addEventListener('dragend', handleDigitDragEnd);
    returnedDigit.addEventListener('click', () => handleDigitClick(returnedDigit));
    numberDisplay.appendChild(returnedDigit);
    
    // Clear the zone
    if (zone === 'tens') {
        tensDropZone.innerHTML = '<span class="placeholder">?</span>';
        userTensAnswer = null;
    } else {
        onesDropZone.innerHTML = '<span class="placeholder">?</span>';
        userOnesAnswer = null;
    }
    
    digitEl.remove();
    updateEquationDisplay();
}

// Drag over handler
function handleDragOver(e) {
    e.preventDefault();
}

// Drop handler
function handleDrop(e) {
    e.preventDefault();
    if (!draggedDigit) return;
    
    const dropZone = e.target.closest('.digit-drop-zone');
    if (!dropZone) return;
    
    const zoneType = dropZone.dataset.type;
    
    // Place the digit
    dropZone.innerHTML = '';
    const newDigit = document.createElement('div');
    newDigit.className = 'placed-digit';
    newDigit.textContent = draggedDigit.dataset.digit;
    newDigit.addEventListener('click', () => handlePlacedDigitClick(newDigit, zoneType));
    dropZone.appendChild(newDigit);
    
    if (zoneType === 'tens') {
        userTensAnswer = parseInt(draggedDigit.dataset.digit);
    } else {
        userOnesAnswer = parseInt(draggedDigit.dataset.digit);
    }
    
    draggedDigit.remove();
    playClickSound();
    updateEquationDisplay();
    
    // Auto-check when both are filled
    if (userTensAnswer !== null && userOnesAnswer !== null) {
        setTimeout(checkAnswer, 500);
    }
}

// Setup drop zones
[tensDropZone, onesDropZone].forEach(zone => {
    zone.addEventListener('dragover', handleDragOver);
    zone.addEventListener('drop', handleDrop);
});

// Check answer
function checkAnswer() {
    if (userTensAnswer === null || userOnesAnswer === null) {
        return; // Not ready to check
    }
    
    playClickSound();
    
    if (userTensAnswer === correctTens && userOnesAnswer === correctOnes) {
        // Correct answer!
        playSuccessSound();
        score += 10 * level;
        scoreEl.textContent = score;
        
        // Show the visual blocks as confirmation
        generateVisualBlocks();
        
        createConfetti();
        
        const character = Math.random() > 0.5 ? 'leo' : 'sophie';
        const phrases = character === 'leo' ? leoPhrases : sophiePhrases;
        showSpeech(character, phrases[Math.floor(Math.random() * phrases.length)], 3000);
        
        // Level up every 5 correct answers
        if (score % 50 === 0) {
            level++;
            levelEl.textContent = level;
            const levelMsg = `Niveau ${level}! Tu es incroyable!`;
            showSpeech('sophie', levelMsg, 3000);
        }
        
        setTimeout(startNewRound, 3000);
    } else {
        // Wrong answer - show supportive feedback
        generateVisualBlocks();
        
        playClickSound();
        
        showSpeech('leo', '👏 Bien essayé! Comptons ensemble!', 3000);
        
        // Now explain the correct answer
        setTimeout(() => {
            let explanation = '';
            
            if (correctTens === 0) {
                explanation = `Regarde! ${currentNumber} c'est ${correctOnes} unité${correctOnes > 1 ? 's' : ''} seulement. Il n'y a pas de dizaine!`;
            } else if (correctOnes === 0) {
                explanation = `Regarde! ${currentNumber} c'est ${correctTens} dizaine${correctTens > 1 ? 's' : ''} exactement. Il n'y a pas d'unité!`;
            } else {
                explanation = `Regarde! ${currentNumber} c'est ${correctTens} dizaine${correctTens > 1 ? 's' : ''} de 10, plus ${correctOnes} unité${correctOnes > 1 ? 's' : ''}!`;
            }
            
            // Add visual explanation
            if (correctTens > 0 && correctOnes > 0) {
                explanation += ` ${correctTens} fois 10 égale ${correctTens * 10}, plus ${correctOnes} égale ${currentNumber}!`;
            }
            
            showSpeech('sophie', explanation, 6000);
        }, 3500);
        
        // Move to next round after explanation
        setTimeout(startNewRound, 10000);
    }
}

// Event listeners
playBtn.addEventListener('click', startNewRound);
checkBtn.addEventListener('click', checkAnswer);
musicBtn.addEventListener('click', toggleMusic);

// Welcome message
setTimeout(() => {
    showSpeech('leo', 'Salut! Clique sur JOUER pour commencer!', 4000);
}, 500);

setTimeout(() => {
    showSpeech('sophie', 'Prêt à apprendre les dizaines et unités?', 4000);
}, 5000);

// Add voice input buttons to drop zones
function addVoiceInputButtons() {
    // Add voice button for tens
    const tensVoiceBtn = speechToTextClient.createVoiceButton('tens-voice-input');
    tensVoiceBtn.style.position = 'absolute';
    tensVoiceBtn.style.top = '10px';
    tensVoiceBtn.style.right = '10px';
    tensDropZone.style.position = 'relative';
    tensDropZone.appendChild(tensVoiceBtn);
    
    // Add voice button for ones
    const onesVoiceBtn = speechToTextClient.createVoiceButton('ones-voice-input');
    onesVoiceBtn.style.position = 'absolute';
    onesVoiceBtn.style.top = '10px';
    onesVoiceBtn.style.right = '10px';
    onesDropZone.style.position = 'relative';
    onesDropZone.appendChild(onesVoiceBtn);
    
    // Listen for speech recognition results
    document.addEventListener('speechRecognized', handleVoiceInput);
}

// Handle voice input results
function handleVoiceInput(event) {
    const recognizedText = event.detail.text;
    const number = speechToTextClient.convertFrenchNumbersToDigits(recognizedText);
    
    if (number) {
        const digit = parseInt(number);
        
        // Determine which drop zone to fill based on context
        if (userTensAnswer === null && digit <= 9) {
            // Fill tens first
            userTensAnswer = digit;
            tensDropZone.innerHTML = `<span class="placed-digit" data-digit="${digit}">${digit}</span>`;
            updateEquationDisplay();
        } else if (userOnesAnswer === null && digit <= 9) {
            // Fill ones
            userOnesAnswer = digit;
            onesDropZone.innerHTML = `<span class="placed-digit" data-digit="${digit}">${digit}</span>`;
            updateEquationDisplay();
        }
        
        // Auto-check when both are filled
        if (userTensAnswer !== null && userOnesAnswer !== null) {
            setTimeout(checkAnswer, 1000);
        }
    }
}

// Enhanced checkAnswer with progress tracking
const originalCheckAnswer = checkAnswer;
checkAnswer = async function() {
    const startTime = window.roundStartTime || Date.now();
    const timeSpent = Date.now() - startTime;
    const isCorrect = userTensAnswer === correctTens && userOnesAnswer === correctOnes;
    
    // Save progress to Cosmos DB
    await cosmosClient.saveProgress('dizaines-unites', {
        score: isCorrect ? 10 : 0,
        level: level,
        correct: isCorrect,
        timeSpent: timeSpent,
        attempts: 1,
        details: {
            number: currentNumber,
            correctTens: correctTens,
            correctOnes: correctOnes,
            userTens: userTensAnswer,
            userOnes: userOnesAnswer
        }
    });
    
    // Check for achievements
    if (isCorrect) {
        const stats = await cosmosClient.getStats();
        
        // First correct answer achievement
        if (stats.correctAnswers === 1) {
            await cosmosClient.saveAchievement({
                name: 'Premier Succès',
                description: 'Première bonne réponse !',
                points: 20
            });
        }
        
        // Speed achievement (under 10 seconds)
        if (timeSpent < 10000) {
            await cosmosClient.saveAchievement({
                name: 'Éclair',
                description: 'Réponse en moins de 10 secondes !',
                points: 15
            });
        }
        
        // Accuracy achievement (10 correct in a row)
        const recentProgress = await cosmosClient.getProgress('dizaines-unites');
        const recent10 = recentProgress.slice(0, 10);
        if (recent10.length === 10 && recent10.every(p => p.correct)) {
            await cosmosClient.saveAchievement({
                name: 'Expert',
                description: '10 bonnes réponses d\'affilée !',
                points: 50
            });
        }
    }
    
    // Call original checkAnswer function
    return originalCheckAnswer();
};

// Display achievements
function showAchievements() {
    const achievements = cosmosClient.getAchievements();
    if (achievements.length > 0) {
        const achievementsList = achievements.map(a => 
            `🏆 ${a.achievement}: ${a.description} (+${a.points} points)`
        ).join('\n');
        
        alert(`Tes réussites:\n\n${achievementsList}`);
    } else {
        alert('Pas encore de réussites. Continue à jouer !');
    }
}

// Add achievements button to the interface
const achievementsBtn = document.createElement('button');
achievementsBtn.textContent = '🏆 Réussites';
achievementsBtn.className = 'btn btn-achievements';
achievementsBtn.style.cssText = `
    background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
    color: #333;
    border: none;
    padding: 10px 20px;
    border-radius: 15px;
    font-weight: bold;
    cursor: pointer;
    margin: 10px;
`;
achievementsBtn.addEventListener('click', showAchievements);

// Add the button to the buttons container
const buttonsContainer = document.querySelector('.buttons');
if (buttonsContainer) {
    buttonsContainer.appendChild(achievementsBtn);
}

console.log('🚀 Phase 1 features loaded: AI Problems + Speech-to-Text + Progress Tracking');