// Lire (Reading) App Script
// Now using Azure Neural Voices via azure-clean-client.js

// Speech synthesis using Azure Neural Voices
async function speak(text, rate = 0.5) {
    try {
        // Use Azure Neural voices if available
        if (typeof azureCleanClient !== 'undefined') {
            // Wait a bit for Azure client to initialize if needed
            let retries = 0;
            while (!azureCleanClient.isReady && retries < 10) {
                console.log('⏳ Waiting for Azure client to be ready...');
                await new Promise(resolve => setTimeout(resolve, 500));
                retries++;
            }
            
            if (azureCleanClient.isReady) {
                await azureCleanClient.speak(text, {
                    voice: azureCleanClient.neuralVoices.storyteller,
                    contentType: 'instruction'
                });
                console.log('✅ Azure Neural Voice speech completed');
                return;
            } else {
                console.warn('⚠️ Azure client not ready after waiting');
            }
        } else {
            // Fallback to web speech (should not happen with Azure setup)
            console.log('Azure Neural voices not available, using web speech fallback');
            const synth = window.speechSynthesis;
            synth.cancel();
            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'fr-FR';
                utterance.pitch = 1.4;
                utterance.rate = Math.max(0.3, rate);
                utterance.volume = 0.9;
                
                if (text.length > 20) {
                    utterance.text = text.replace(/([.!?])/g, '$1 ');
                }
                
                synth.speak(utterance);
            }, 100);
        }
    } catch (error) {
        console.error('Speech synthesis failed:', error);
    }
}

// Sound effects
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, dur) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + dur);
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + dur);
}

function playSuccess() {
    playSound(523, 0.2);
    setTimeout(() => playSound(659, 0.2), 100);
    setTimeout(() => playSound(784, 0.3), 200);
}

function playClick() {
    playSound(400, 0.1);
}

function createConfetti() {
    const cel = document.getElementById('celebration');
    const emojis = ['🎉', '⭐', '📖', '✨', '🌟'];
    for (let i = 0; i < 30; i++) {
        setTimeout(() => {
            const conf = document.createElement('div');
            conf.className = 'confetti';
            conf.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            conf.style.left = Math.random() * 100 + '%';
            conf.style.animationDuration = (Math.random() * 2 + 2) + 's';
            cel.appendChild(conf);
            setTimeout(() => conf.remove(), 3000);
        }, i * 40);
    }
}

// DOM elements
const scoreEl = document.getElementById('score');
const feedbackEl = document.getElementById('feedback');
const activityBtns = document.querySelectorAll('.activity-btn');
const activityContents = document.querySelectorAll('.activity-content');

// Game state
let score = 0;

// Show feedback
function showFeedback(message, isSuccess = true) {
    feedbackEl.textContent = message;
    feedbackEl.className = 'feedback show ' + (isSuccess ? 'success' : 'error');
    speak(message);
    setTimeout(() => {
        feedbackEl.classList.remove('show');
    }, 3000);
}

// Update score
function updateScore(points) {
    score += points;
    scoreEl.textContent = score;
}

// Activity switching
activityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        playClick();
        activityBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const activity = btn.dataset.activity;
        
        activityContents.forEach(content => content.classList.add('hidden'));
        document.getElementById(`${activity}-activity`).classList.remove('hidden');
        
        initActivity(activity);
    });
});

function initActivity(activity) {
    switch(activity) {
        case 'letters':
            initLettersActivity();
            break;
        case 'syllables':
            initSyllablesActivity();
            break;
        case 'words':
            initWordsActivity();
            break;
        case 'sentences':
            initSentencesActivity();
            break;
    }
}

// ===== LETTERS ACTIVITY =====
const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
let currentLetter = '';
const currentLetterEl = document.getElementById('current-letter');
const playLetterSoundBtn = document.getElementById('play-letter-sound');
const letterChoices = document.getElementById('letter-choices');

function initLettersActivity() {
    currentLetter = letters[Math.floor(Math.random() * letters.length)];
    currentLetterEl.textContent = currentLetter;
    
    // Generate choices
    const choices = [currentLetter];
    while (choices.length < 6) {
        const letter = letters[Math.floor(Math.random() * letters.length)];
        if (!choices.includes(letter)) choices.push(letter);
    }
    
    // Shuffle
    choices.sort(() => Math.random() - 0.5);
    
    letterChoices.innerHTML = '';
    choices.forEach(letter => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = letter;
        btn.addEventListener('click', () => checkLetter(letter, btn));
        letterChoices.appendChild(btn);
    });
    
    // Auto-play sound
    setTimeout(() => speak(currentLetter, 0.6), 500);
}

playLetterSoundBtn.addEventListener('click', () => {
    playClick();
    speak(currentLetter, 0.6);
});

function checkLetter(letter, btn) {
    if (letter === currentLetter) {
        playSuccess();
        btn.classList.add('correct');
        showFeedback(`Bravo! C'est bien ${currentLetter}!`);
        updateScore(10);
        setTimeout(initLettersActivity, 2000);
    } else {
        btn.classList.add('incorrect');
        showFeedback(`Essaie encore!`, false);
        setTimeout(() => btn.classList.remove('incorrect'), 1000);
    }
}

// ===== SYLLABLES ACTIVITY =====
const syllables = [
    'BA', 'BE', 'BI', 'BO', 'BU',
    'CA', 'CE', 'CI', 'CO', 'CU',
    'DA', 'DE', 'DI', 'DO', 'DU',
    'FA', 'FE', 'FI', 'FO', 'FU',
    'LA', 'LE', 'LI', 'LO', 'LU',
    'MA', 'ME', 'MI', 'MO', 'MU',
    'PA', 'PE', 'PI', 'PO', 'PU',
    'RA', 'RE', 'RI', 'RO', 'RU',
    'SA', 'SE', 'SI', 'SO', 'SU',
    'TA', 'TE', 'TI', 'TO', 'TU'
];
let currentSyllable = '';
const currentSyllableEl = document.getElementById('current-syllable');
const playSyllableSoundBtn = document.getElementById('play-syllable-sound');
const syllableChoices = document.getElementById('syllable-choices');

function initSyllablesActivity() {
    currentSyllable = syllables[Math.floor(Math.random() * syllables.length)];
    currentSyllableEl.textContent = currentSyllable;
    
    // Generate choices
    const choices = [currentSyllable];
    while (choices.length < 6) {
        const syllable = syllables[Math.floor(Math.random() * syllables.length)];
        if (!choices.includes(syllable)) choices.push(syllable);
    }
    
    // Shuffle
    choices.sort(() => Math.random() - 0.5);
    
    syllableChoices.innerHTML = '';
    choices.forEach(syllable => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = syllable;
        btn.addEventListener('click', () => checkSyllable(syllable, btn));
        syllableChoices.appendChild(btn);
    });
    
    // Auto-play sound
    setTimeout(() => speak(currentSyllable, 0.6), 500);
}

playSyllableSoundBtn.addEventListener('click', () => {
    playClick();
    speak(currentSyllable, 0.6);
});

function checkSyllable(syllable, btn) {
    if (syllable === currentSyllable) {
        playSuccess();
        btn.classList.add('correct');
        showFeedback(`Excellent! C'est ${currentSyllable}!`);
        updateScore(10);
        setTimeout(initSyllablesActivity, 2000);
    } else {
        btn.classList.add('incorrect');
        showFeedback(`Essaie encore!`, false);
        setTimeout(() => btn.classList.remove('incorrect'), 1000);
    }
}

// ===== WORDS ACTIVITY =====
const words = [
    { word: 'CHAT', emoji: '🐱' },
    { word: 'CHIEN', emoji: '🐶' },
    { word: 'MAISON', emoji: '🏠' },
    { word: 'SOLEIL', emoji: '☀️' },
    { word: 'LUNE', emoji: '🌙' },
    { word: 'ARBRE', emoji: '🌳' },
    { word: 'FLEUR', emoji: '🌸' },
    { word: 'POMME', emoji: '🍎' },
    { word: 'BALLON', emoji: '⚽' },
    { word: 'VOITURE', emoji: '🚗' },
    { word: 'LIVRE', emoji: '📖' },
    { word: 'ÉTOILE', emoji: '⭐' }
];
let currentWord = null;
const wordImageEl = document.getElementById('word-image');
const playWordSoundBtn = document.getElementById('play-word-sound');
const wordChoices = document.getElementById('word-choices');

function initWordsActivity() {
    currentWord = words[Math.floor(Math.random() * words.length)];
    wordImageEl.textContent = currentWord.emoji;
    
    // Generate choices
    const choices = [currentWord];
    while (choices.length < 4) {
        const word = words[Math.floor(Math.random() * words.length)];
        if (!choices.includes(word)) choices.push(word);
    }
    
    // Shuffle
    choices.sort(() => Math.random() - 0.5);
    
    wordChoices.innerHTML = '';
    choices.forEach(wordObj => {
        const btn = document.createElement('button');
        btn.className = 'word-choice-btn';
        btn.textContent = wordObj.word;
        btn.addEventListener('click', () => checkWord(wordObj, btn));
        wordChoices.appendChild(btn);
    });
    
    // Auto-play sound
    setTimeout(() => speak(currentWord.word, 0.7), 500);
}

playWordSoundBtn.addEventListener('click', () => {
    playClick();
    speak(currentWord.word, 0.7);
});

function checkWord(wordObj, btn) {
    if (wordObj.word === currentWord.word) {
        playSuccess();
        createConfetti();
        btn.classList.add('correct');
        showFeedback(`Super! C'est bien ${currentWord.word}!`);
        updateScore(15);
        setTimeout(initWordsActivity, 3000);
    } else {
        btn.classList.add('incorrect');
        showFeedback(`Essaie encore!`, false);
        setTimeout(() => btn.classList.remove('incorrect'), 1000);
    }
}

// ===== SENTENCES ACTIVITY =====
const sentences = [
    { text: 'Le chat est ___', answer: 'mignon', choices: ['mignon', 'grand', 'rouge'] },
    { text: 'Le soleil est ___', answer: 'jaune', choices: ['jaune', 'bleu', 'noir'] },
    { text: 'La pomme est ___', answer: 'rouge', choices: ['rouge', 'verte', 'bleue'] },
    { text: 'Le chien est ___', answer: 'gentil', choices: ['gentil', 'petit', 'grand'] },
    { text: 'La maison est ___', answer: 'grande', choices: ['grande', 'petite', 'jolie'] },
    { text: 'L\'arbre est ___', answer: 'vert', choices: ['vert', 'rouge', 'bleu'] },
    { text: 'La lune est ___', answer: 'ronde', choices: ['ronde', 'carrée', 'longue'] },
    { text: 'Le ballon est ___', answer: 'rond', choices: ['rond', 'carré', 'long'] }
];
let currentSentence = null;
const sentenceTextEl = document.getElementById('sentence-text');
const playSentenceSoundBtn = document.getElementById('play-sentence-sound');
const sentenceChoices = document.getElementById('sentence-choices');

function initSentencesActivity() {
    currentSentence = sentences[Math.floor(Math.random() * sentences.length)];
    sentenceTextEl.textContent = currentSentence.text;
    
    // Shuffle choices
    const choices = [...currentSentence.choices].sort(() => Math.random() - 0.5);
    
    sentenceChoices.innerHTML = '';
    choices.forEach(choice => {
        const btn = document.createElement('button');
        btn.className = 'word-choice-btn';
        btn.textContent = choice;
        btn.addEventListener('click', () => checkSentence(choice, btn));
        sentenceChoices.appendChild(btn);
    });
    
    // Auto-play sound
    setTimeout(() => speak(currentSentence.text.replace('___', ''), 0.75), 500);
}

playSentenceSoundBtn.addEventListener('click', () => {
    playClick();
    speak(currentSentence.text.replace('___', ''), 0.75);
});

function checkSentence(choice, btn) {
    if (choice === currentSentence.answer) {
        playSuccess();
        createConfetti();
        btn.classList.add('correct');
        const completeSentence = currentSentence.text.replace('___', choice);
        sentenceTextEl.textContent = completeSentence;
        showFeedback(`Parfait! ${completeSentence}!`);
        updateScore(20);
        setTimeout(initSentencesActivity, 4000);
    } else {
        btn.classList.add('incorrect');
        showFeedback(`Essaie encore!`, false);
        setTimeout(() => btn.classList.remove('incorrect'), 1000);
    }
}

// Initialize first activity
initLettersActivity();
