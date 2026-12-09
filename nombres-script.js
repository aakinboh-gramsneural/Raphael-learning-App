// Nombres et Quantités Game Script
// Now using Azure Neural Voices via azure-clean-client.js
// Enhanced with Anonymous Progress Tracking

// Game state tracking
let gameSession = {
    startTime: null,
    currentActivity: 'count',
    currentSubActivity: '',
    attempts: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    mistakes: [],
    hintsUsed: 0,
    voiceInteractions: 0,
    difficulty: 'beginner'
};

// Initialize game session
function initGameSession(activity, subActivity = '') {
    gameSession = {
        startTime: Date.now(),
        currentActivity: activity,
        currentSubActivity: subActivity,
        attempts: 0,
        correctAnswers: 0,
        totalQuestions: 0,
        mistakes: [],
        hintsUsed: 0,
        voiceInteractions: 0,
        difficulty: 'beginner'
    };
    console.log('🎮 Game session started:', activity, subActivity);
}

// Track game completion
async function trackGameCompletion(score, isCorrect = true) {
    const timeSpent = Math.round((Date.now() - gameSession.startTime) / 1000);
    
    const sessionData = {
        score: score,
        maxScore: 100,
        timeSpent: timeSpent,
        attempts: gameSession.attempts,
        difficulty: gameSession.difficulty,
        correct: isCorrect,
        subActivity: gameSession.currentSubActivity,
        correctAnswers: gameSession.correctAnswers,
        totalQuestions: gameSession.totalQuestions,
        mistakes: gameSession.mistakes,
        hintsUsed: gameSession.hintsUsed,
        voiceInteractions: gameSession.voiceInteractions,
        learningInsights: {
            conceptsLearned: isCorrect ? [gameSession.currentActivity] : [],
            conceptsStruggled: !isCorrect ? [gameSession.currentActivity] : [],
            recommendedNext: getRecommendedNext(gameSession.currentActivity, isCorrect)
        }
    };
    
    // Track with enhanced Cosmos client
    if (typeof cosmosClient !== 'undefined') {
        await cosmosClient.trackGameSession(gameSession.currentActivity, sessionData);
    }
    
    console.log('📊 Game completion tracked:', sessionData);
}

// Get recommended next activity
function getRecommendedNext(currentActivity, wasSuccessful) {
    const recommendations = {
        'count': wasSuccessful ? ['tens-units', 'recognize'] : ['count'],
        'tens-units': wasSuccessful ? ['recognize', 'quantity'] : ['count'],
        'recognize': wasSuccessful ? ['compare', 'quantity'] : ['count'],
        'quantity': wasSuccessful ? ['compare', 'ranger'] : ['recognize'],
        'compare': wasSuccessful ? ['ranger'] : ['quantity'],
        'ranger': wasSuccessful ? ['tens-units'] : ['compare']
    };
    
    return recommendations[currentActivity] || [];
}

// Speech synthesis using Azure Neural Voices
async function speak(text) {
    // Track voice interaction
    if (gameSession) {
        gameSession.voiceInteractions++;
    }
    
    try {
        // Use Azure Neural voices if available
        if (typeof azureCleanClient !== 'undefined') {
            // Stop any currently playing audio to prevent overlap
            if (azureCleanClient.currentAudio) {
                console.log('🛑 Stopping previous audio to prevent overlap');
                azureCleanClient.stopCurrentAudio();
            }
            
            // Wait a bit for Azure client to initialize if needed
            let retries = 0;
            while (!azureCleanClient.isReady && retries < 10) {
                console.log('⏳ Waiting for Azure client to be ready...');
                await new Promise(resolve => setTimeout(resolve, 500));
                retries++;
            }
            
            if (azureCleanClient.isReady) {
                await azureCleanClient.speak(text, {
                    voice: azureCleanClient.neuralVoices.child_friendly,
                    contentType: 'default'
                });
                console.log('✅ Azure Neural Voice speech completed');
                return;
            } else {
                console.warn('⚠️ Azure client not ready after waiting');
            }
        }
        
        // Fallback to web speech (should not happen with Azure setup)
        console.log('🔄 Azure Neural voices not available, using web speech fallback');
        const synth = window.speechSynthesis;
        synth.cancel();
        setTimeout(() => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'fr-FR';
            utterance.pitch = 1.4;
            utterance.rate = 0.5;
            utterance.volume = 0.9;
            
            if (frenchVoice) utterance.voice = frenchVoice;
            
            if (text.length > 20) {
                utterance.text = text.replace(/([.!?])/g, '$1 ');
            }
            
            synth.speak(utterance);
        }, 100);
    } catch (error) {
        console.error('❌ Speech synthesis failed:', error);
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
    const emojis = ['🎉', '⭐', '🍬', '✨', '🌟'];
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
let currentActivity = 'count';

// Show feedback
async function showFeedback(message, isSuccess = true) {
    feedbackEl.textContent = message;
    feedbackEl.className = 'feedback show ' + (isSuccess ? 'success' : 'error');
    
    // Wait for speech to complete before continuing
    await speak(message);
    
    setTimeout(() => {
        feedbackEl.classList.remove('show');
    }, 2000);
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
        currentActivity = activity;
        
        activityContents.forEach(content => content.classList.add('hidden'));
        document.getElementById(`${activity}-activity`).classList.remove('hidden');
        
        // Initialize the activity
        initActivity(activity);
    });
});

function initActivity(activity) {
    // Initialize game session tracking
    initGameSession('nombres-quantites', activity);
    
    switch(activity) {
        case 'count':
            initCountActivity();
            break;
        case 'tens-units':
            initTensUnitsActivity();
            break;
        case 'recognize':
            initRecognizeActivity();
            break;
        case 'quantity':
            initQuantityActivity();
            break;
        case 'compare':
            initCompareActivity();
            break;
        case 'ranger':
            initRangerActivity();
            break;
    }
}

// ===== ACTIVITY 1: COMPTER 0-100 =====
let correctCount = 0;
const objectsContainer = document.getElementById('objects-container');
const countInput = document.getElementById('count-input');
const decreaseBtn = document.getElementById('decrease-btn');
const increaseBtn = document.getElementById('increase-btn');
const verifyCountBtn = document.getElementById('verify-count');

const emojis = ['🍬', '⭐', '🎈', '🎁', '🍎', '🌸', '🦋', '🐝'];

// French names for each emoji
const emojiNames = {
    '🍬': 'bonbons',
    '⭐': 'étoiles',
    '🎈': 'ballons',
    '🎁': 'cadeaux',
    '🍎': 'pommes',
    '🌸': 'fleurs',
    '🦋': 'papillons',
    '🐝': 'abeilles'
};

let currentEmoji = '';

function initCountActivity() {
    correctCount = Math.floor(Math.random() * 20) + 1;
    objectsContainer.innerHTML = '';
    countInput.value = 0;
    
    currentEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    // Update the question text with the specific object name
    const activityTitle = document.querySelector('#count-activity h2');
    if (activityTitle) {
        const objectName = emojiNames[currentEmoji];
        activityTitle.textContent = `Compte les ${objectName}!`;
    }
    
    for (let i = 0; i < correctCount; i++) {
        setTimeout(() => {
            const obj = document.createElement('div');
            obj.className = 'object-item';
            obj.textContent = currentEmoji;
            objectsContainer.appendChild(obj);
        }, i * 50);
    }
    
    // Speak the instruction with the specific object name
    setTimeout(() => {
        const objectName = emojiNames[currentEmoji];
        speak(`Compte les ${objectName}!`, 'leo');
    }, correctCount * 50 + 200);
}

decreaseBtn.addEventListener('click', () => {
    playClick();
    const val = parseInt(countInput.value) || 0;
    if (val > 0) countInput.value = val - 1;
});

increaseBtn.addEventListener('click', () => {
    playClick();
    const val = parseInt(countInput.value) || 0;
    if (val < 100) countInput.value = val + 1;
});

verifyCountBtn.addEventListener('click', async () => {
    const userAnswer = parseInt(countInput.value) || 0;
    gameSession.attempts++;
    gameSession.totalQuestions++;
    
    if (userAnswer === correctCount) {
        gameSession.correctAnswers++;
        playSuccess();
        createConfetti();
        
        // Wait for feedback speech to complete
        await showFeedback(`Bravo! Il y a bien ${correctCount} objets!`);
        updateScore(10);
        
        // Track successful completion
        await trackGameCompletion(100, true);
        
        // Wait a bit longer before next question (after speech is done)
        setTimeout(initCountActivity, 1500);
    } else {
        // Track mistake
        gameSession.mistakes.push({
            question: `Combien d'objets?`,
            userAnswer: userAnswer,
            correctAnswer: correctCount,
            timestamp: new Date().toISOString()
        });
        
        await showFeedback(`Essaie encore! Compte bien tous les objets.`, false);
        
        // Track failed attempt (don't end session yet)
        if (gameSession.attempts >= 3) {
            await trackGameCompletion(0, false);
        }
    }
});

// ===== ACTIVITY 1b: DIZAINES ET UNITÉS =====
let targetTotalTU = 0;
let currentTens = 0;
let currentUnits = 0;
const looseObjects = document.getElementById('loose-objects');
const tensBoxes = document.getElementById('tens-boxes');
const unitsBox = document.getElementById('units-box');
const tensCountDisplay = document.getElementById('tens-count-display');
const unitsCountDisplay = document.getElementById('units-count-display');
const totalDisplay = document.getElementById('total-display');
const verifyTensUnitsBtn = document.getElementById('verify-tens-units');

function initTensUnitsActivity() {
    targetTotalTU = Math.floor(Math.random() * 50) + 10; // 10-59
    currentTens = 0;
    currentUnits = 0;
    
    looseObjects.innerHTML = '';
    tensBoxes.innerHTML = '';
    unitsBox.innerHTML = '';
    
    // Create stars
    for (let i = 0; i < targetTotalTU; i++) {
        const star = document.createElement('div');
        star.className = 'draggable-star';
        star.textContent = '⭐';
        star.draggable = true;
        star.dataset.id = i;
        star.addEventListener('dragstart', handleStarDragStart);
        star.addEventListener('click', () => autoPlaceStar(star));
        looseObjects.appendChild(star);
    }
    
    // Create ten-boxes (max 9 for up to 90)
    for (let i = 0; i < 9; i++) {
        const box = document.createElement('div');
        box.className = 'ten-box';
        box.dataset.boxId = i;
        box.dataset.count = 0;
        
        const label = document.createElement('div');
        label.className = 'ten-box-label';
        label.textContent = '0/10';
        box.appendChild(label);
        
        box.addEventListener('dragover', handleDragOver);
        box.addEventListener('drop', (e) => handleStarDrop(e, 'tens'));
        box.addEventListener('dragenter', () => box.classList.add('drag-over'));
        box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
        
        tensBoxes.appendChild(box);
    }
    
    // Setup units box
    unitsBox.addEventListener('dragover', handleDragOver);
    unitsBox.addEventListener('drop', (e) => handleStarDrop(e, 'units'));
    unitsBox.addEventListener('dragenter', () => unitsBox.classList.add('drag-over'));
    unitsBox.addEventListener('dragleave', () => unitsBox.classList.remove('drag-over'));
    
    updateTensUnitsDisplay();
    // Only speak when user starts interacting, not on page load
    // speak(`Groupe les ${targetTotalTU} étoiles par 10!`);
}

let draggedStar = null;

function handleStarDragStart(e) {
    draggedStar = e.target;
    e.target.classList.add('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleStarDrop(e, type) {
    e.preventDefault();
    if (!draggedStar) return;
    
    draggedStar.classList.remove('dragging');
    
    if (type === 'tens') {
        const box = e.target.closest('.ten-box');
        if (!box) return;
        
        const currentCount = parseInt(box.dataset.count);
        if (currentCount < 10) {
            const star = document.createElement('div');
            star.className = 'star-in-box';
            star.textContent = '⭐';
            star.addEventListener('click', () => removeStarFromBox(star, box, 'tens'));
            box.insertBefore(star, box.querySelector('.ten-box-label'));
            
            box.dataset.count = currentCount + 1;
            box.querySelector('.ten-box-label').textContent = `${currentCount + 1}/10`;
            
            if (currentCount + 1 === 10) {
                box.classList.add('full');
                currentTens++;
            }
            
            draggedStar.remove();
            playClick();
            updateTensUnitsDisplay();
        }
    } else if (type === 'units') {
        const star = document.createElement('div');
        star.className = 'star-in-box';
        star.textContent = '⭐';
        star.addEventListener('click', () => removeStarFromBox(star, unitsBox, 'units'));
        unitsBox.appendChild(star);
        
        currentUnits++;
        draggedStar.remove();
        playClick();
        updateTensUnitsDisplay();
    }
    
    draggedStar = null;
}

function autoPlaceStar(star) {
    playClick();
    
    // Try to place in an incomplete ten-box first
    const boxes = Array.from(tensBoxes.querySelectorAll('.ten-box'));
    const incompleteBox = boxes.find(box => parseInt(box.dataset.count) < 10);
    
    if (incompleteBox) {
        const currentCount = parseInt(incompleteBox.dataset.count);
        const newStar = document.createElement('div');
        newStar.className = 'star-in-box';
        newStar.textContent = '⭐';
        newStar.addEventListener('click', () => removeStarFromBox(newStar, incompleteBox, 'tens'));
        incompleteBox.insertBefore(newStar, incompleteBox.querySelector('.ten-box-label'));
        
        incompleteBox.dataset.count = currentCount + 1;
        incompleteBox.querySelector('.ten-box-label').textContent = `${currentCount + 1}/10`;
        
        if (currentCount + 1 === 10) {
            incompleteBox.classList.add('full');
            currentTens++;
        }
        
        star.remove();
        updateTensUnitsDisplay();
    } else {
        // Place in units
        const newStar = document.createElement('div');
        newStar.className = 'star-in-box';
        newStar.textContent = '⭐';
        newStar.addEventListener('click', () => removeStarFromBox(newStar, unitsBox, 'units'));
        unitsBox.appendChild(newStar);
        
        currentUnits++;
        star.remove();
        updateTensUnitsDisplay();
    }
}

function removeStarFromBox(star, container, type) {
    playClick();
    
    if (type === 'tens') {
        const box = container;
        const currentCount = parseInt(box.dataset.count);
        box.dataset.count = currentCount - 1;
        box.querySelector('.ten-box-label').textContent = `${currentCount - 1}/10`;
        
        if (currentCount === 10) {
            box.classList.remove('full');
            currentTens--;
        }
    } else {
        currentUnits--;
    }
    
    // Return star to loose objects
    const newStar = document.createElement('div');
    newStar.className = 'draggable-star';
    newStar.textContent = '⭐';
    newStar.draggable = true;
    newStar.addEventListener('dragstart', handleStarDragStart);
    newStar.addEventListener('click', () => autoPlaceStar(newStar));
    looseObjects.appendChild(newStar);
    
    star.remove();
    updateTensUnitsDisplay();
}

function updateTensUnitsDisplay() {
    tensCountDisplay.textContent = currentTens;
    unitsCountDisplay.textContent = currentUnits;
    totalDisplay.textContent = (currentTens * 10) + currentUnits;
}

verifyTensUnitsBtn.addEventListener('click', async () => {
    const userTotal = (currentTens * 10) + currentUnits;
    const remaining = looseObjects.querySelectorAll('.draggable-star').length;
    
    gameSession.attempts++;
    gameSession.totalQuestions++;
    
    if (remaining > 0) {
        showFeedback(`Il reste encore des étoiles à grouper!`, false);
        gameSession.hintsUsed++;
    } else if (userTotal === targetTotalTU) {
        gameSession.correctAnswers++;
        playSuccess();
        createConfetti();
        showFeedback(`Parfait! ${targetTotalTU} = ${currentTens} dizaines + ${currentUnits} unités!`);
        updateScore(15);
        
        // Track successful completion
        await trackGameCompletion(100, true);
        
        setTimeout(initTensUnitsActivity, 3000);
    } else {
        // Track mistake
        gameSession.mistakes.push({
            question: `Groupe ${targetTotalTU} étoiles`,
            userAnswer: userTotal,
            correctAnswer: targetTotalTU,
            timestamp: new Date().toISOString()
        });
        
        showFeedback(`Vérifie tes groupes!`, false);
        
        if (gameSession.attempts >= 3) {
            await trackGameCompletion(0, false);
        }
    }
});

// ===== ACTIVITY 2: RECONNAÎTRE LES NOMBRES =====
let targetNumber = 0;
const listenBtn = document.getElementById('listen-btn');
const numberShown = document.getElementById('number-shown');
const numberChoices = document.getElementById('number-choices');

function initRecognizeActivity() {
    targetNumber = Math.floor(Math.random() * 100) + 1;
    
    // Always hide the number initially
    numberShown.textContent = '?';
    listenBtn.style.display = 'inline-block';
    
    // Automatically speak the number when activity starts (removed for page load)
    // setTimeout(() => {
    //     speak(`Écoute bien! Le nombre est ${targetNumber}`);
    // }, 500);
    
    // Generate choices
    const choices = [targetNumber];
    while (choices.length < 6) {
        const num = Math.floor(Math.random() * 100) + 1;
        if (!choices.includes(num)) choices.push(num);
    }
    
    // Shuffle
    choices.sort(() => Math.random() - 0.5);
    
    numberChoices.innerHTML = '';
    choices.forEach(num => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = num;
        btn.addEventListener('click', () => checkRecognize(num, btn));
        numberChoices.appendChild(btn);
    });
}

listenBtn.addEventListener('click', () => {
    playClick();
    speak(`Le nombre est ${targetNumber}`);
});

function checkRecognize(num, btn) {
    if (num === targetNumber) {
        playSuccess();
        btn.classList.add('correct');
        // Show the number after correct answer
        numberShown.textContent = targetNumber;
        listenBtn.style.display = 'none';
        showFeedback(`Excellent! C'est bien ${targetNumber}!`);
        updateScore(10);
        setTimeout(initRecognizeActivity, 3000);
    } else {
        btn.classList.add('incorrect');
        showFeedback(`Non, essaie encore!`, false);
        setTimeout(() => btn.classList.remove('incorrect'), 1000);
    }
}

// ===== ACTIVITY 3: QUANTITÉ =====
let targetQuantity = 0;
let currentQuantity = 0;
let currentQuantityEmoji = '';
const targetNumberEl = document.getElementById('target-number');
const objectsPool = document.getElementById('objects-pool');
const quantityDropZone = document.getElementById('quantity-drop-zone');
const currentCountEl = document.getElementById('current-count');

function initQuantityActivity() {
    targetQuantity = Math.floor(Math.random() * 20) + 1;
    currentQuantity = 0;
    targetNumberEl.textContent = targetQuantity;
    currentCountEl.textContent = 0;
    
    objectsPool.innerHTML = '';
    quantityDropZone.innerHTML = '<p>Glisse les objets ici</p>';
    
    currentQuantityEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    // Update the instruction with the specific object name
    const quantityInstruction = document.querySelector('#quantity-activity p');
    if (quantityInstruction && quantityInstruction.textContent.includes('Glisse')) {
        const objectName = emojiNames[currentQuantityEmoji];
        quantityInstruction.textContent = `Glisse ${targetQuantity} ${objectName} dans la boîte!`;
    }
    
    // Speak the instruction
    setTimeout(() => {
        const objectName = emojiNames[currentQuantityEmoji];
        speak(`Glisse ${targetQuantity} ${objectName} dans la boîte!`, 'sophie');
    }, 500);
    
    // Create 30 objects in pool
    for (let i = 0; i < 30; i++) {
        const obj = document.createElement('div');
        obj.className = 'draggable-object';
        obj.textContent = currentQuantityEmoji;
        obj.draggable = true;
        obj.addEventListener('dragstart', handleDragStart);
        obj.addEventListener('click', () => moveToDropZone(obj));
        objectsPool.appendChild(obj);
    }
    
    // Only speak when user starts interacting, not on page load
    // speak(`Fais ${targetQuantity} objets!`);
}

let draggedObject = null;

function handleDragStart(e) {
    draggedObject = e.target;
    e.target.style.opacity = '0.5';
}

function moveToDropZone(obj) {
    playClick();
    if (obj.parentElement === objectsPool) {
        quantityDropZone.appendChild(obj);
        quantityDropZone.classList.add('has-items');
        currentQuantity++;
    } else {
        objectsPool.appendChild(obj);
        currentQuantity--;
        if (currentQuantity === 0) {
            quantityDropZone.classList.remove('has-items');
        }
    }
    currentCountEl.textContent = currentQuantity;
    checkQuantity();
}

quantityDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    quantityDropZone.classList.add('drag-over');
});

quantityDropZone.addEventListener('dragleave', () => {
    quantityDropZone.classList.remove('drag-over');
});

quantityDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    quantityDropZone.classList.remove('drag-over');
    
    if (draggedObject && draggedObject.parentElement === objectsPool) {
        quantityDropZone.appendChild(draggedObject);
        quantityDropZone.classList.add('has-items');
        draggedObject.style.opacity = '1';
        currentQuantity++;
        currentCountEl.textContent = currentQuantity;
        checkQuantity();
    }
    draggedObject = null;
});

async function checkQuantity() {
    if (currentQuantity === targetQuantity) {
        playSuccess();
        createConfetti();
        await showFeedback(`Parfait! Tu as fait ${targetQuantity} objets!`);
        updateScore(10);
        setTimeout(initQuantityActivity, 1500);
    }
}

// ===== ACTIVITY 4: COMPARER =====
let leftAmount = 0;
let rightAmount = 0;
let correctAnswer = '';
const leftCandies = document.getElementById('left-candies');
const rightCandies = document.getElementById('right-candies');
const leftCountEl = document.getElementById('left-count');
const rightCountEl = document.getElementById('right-count');
const compareBtns = document.querySelectorAll('.compare-btn');
const nextCompareBtn = document.getElementById('next-compare');

function initCompareActivity() {
    leftAmount = Math.floor(Math.random() * 15) + 1;
    rightAmount = Math.floor(Math.random() * 15) + 1;
    
    // Determine correct answer
    if (leftAmount > rightAmount) correctAnswer = 'left';
    else if (leftAmount < rightAmount) correctAnswer = 'right';
    else correctAnswer = 'equal';
    
    // Display candies
    leftCandies.innerHTML = '';
    rightCandies.innerHTML = '';
    
    for (let i = 0; i < leftAmount; i++) {
        const candy = document.createElement('div');
        candy.className = 'candy-item';
        candy.textContent = '🍬';
        leftCandies.appendChild(candy);
    }
    
    for (let i = 0; i < rightAmount; i++) {
        const candy = document.createElement('div');
        candy.className = 'candy-item';
        candy.textContent = '🍬';
        rightCandies.appendChild(candy);
    }
    
    leftCountEl.textContent = leftAmount;
    rightCountEl.textContent = rightAmount;
    
    // Only speak when user starts interacting, not on page load
    // speak(`Qui a le plus de bonbons?`);
}

compareBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
        playClick();
        const answer = btn.dataset.answer;
        
        if (answer === correctAnswer) {
            playSuccess();
            createConfetti();
            let message = '';
            if (answer === 'left') message = `Bravo! Léo a plus de bonbons! ${leftAmount} est plus grand que ${rightAmount}!`;
            else if (answer === 'right') message = `Bravo! Sophie a plus de bonbons! ${rightAmount} est plus grand que ${leftAmount}!`;
            else message = `Bravo! Ils ont autant de bonbons! ${leftAmount} égale ${rightAmount}!`;
            
            await showFeedback(message);
            updateScore(10);
            setTimeout(initCompareActivity, 1500);
        } else {
            await showFeedback(`Essaie encore! Compte bien les bonbons.`, false);
        }
    });
});

nextCompareBtn.addEventListener('click', () => {
    playClick();
    initCompareActivity();
});

// Initialize first activity (removed automatic speech)
// Activities will only speak when user interacts with them
// ===== RANGER LES NOMBRES ACTIVITY =====
let orderingProblem = {
    numbers: [],
    correctOrder: [],
    currentOrder: [],
    questionType: null, // 'before', 'after', or null
    questionNumber: 0,
    questionAnswer: 0
};

const draggableNumbers = document.getElementById('draggable-numbers');
const dropZones = document.getElementById('drop-zones');
const verifyOrderingBtn = document.getElementById('verify-ordering');
const newOrderingBtn = document.getElementById('new-ordering');
const orderingListen = document.getElementById('ordering-listen');
const orderingInstruction = document.getElementById('ordering-instruction');
const numberQuestions = document.getElementById('number-questions');
const questionText = document.getElementById('question-text');
const questionChoices = document.getElementById('question-choices');

let draggedNumber = null;

function initRangerActivity() {
    generateOrderingProblem();
    // Only speak when user starts interacting, not on page load
    // speak('Range les nombres du plus petit au plus grand!');
}

function generateOrderingProblem() {
    // Generate 3-5 random numbers between 0-20
    const count = Math.floor(Math.random() * 3) + 3; // 3-5 numbers
    const allNumbers = [];
    
    // Create a set of unique numbers
    while (allNumbers.length < count) {
        const num = Math.floor(Math.random() * 21); // 0-20
        if (!allNumbers.includes(num)) {
            allNumbers.push(num);
        }
    }
    
    // Store correct order and shuffle for display
    orderingProblem.correctOrder = [...allNumbers].sort((a, b) => a - b);
    orderingProblem.numbers = [...allNumbers].sort(() => Math.random() - 0.5); // shuffle
    orderingProblem.currentOrder = new Array(count).fill(undefined); // Initialize with proper length
    
    console.log('🎲 New ordering problem:');
    console.log('  Numbers to sort:', orderingProblem.numbers);
    console.log('  Correct order:', orderingProblem.correctOrder);
    
    // Update instruction
    if (orderingInstruction) {
        orderingInstruction.textContent = 'Glisse les nombres pour les ranger du plus petit au plus grand !';
    }
    
    // Create draggable numbers
    createDraggableNumbers();
    
    // Create drop zones
    createDropZones();
    
    // Hide questions initially
    if (numberQuestions) numberQuestions.classList.add('hidden');
    
    // Clear feedback
    clearFeedback();
}

function createDraggableNumbers() {
    if (!draggableNumbers) return;
    
    draggableNumbers.innerHTML = '';
    
    orderingProblem.numbers.forEach((num, index) => {
        const numberElement = document.createElement('div');
        numberElement.className = 'draggable-number';
        numberElement.textContent = num;
        numberElement.draggable = true;
        numberElement.dataset.number = num;
        
        // Drag events
        numberElement.addEventListener('dragstart', handleNumberDragStart);
        numberElement.addEventListener('dragend', handleNumberDragEnd);
        
        // Click alternative for easier interaction
        numberElement.addEventListener('click', handleNumberClick);
        
        draggableNumbers.appendChild(numberElement);
    });
}

function createDropZones() {
    if (!dropZones) return;
    
    dropZones.innerHTML = '';
    
    for (let i = 0; i < orderingProblem.numbers.length; i++) {
        const zone = document.createElement('div');
        zone.className = 'drop-zone';
        zone.dataset.position = i;
        zone.textContent = '?';
        
        // Drop events
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('dragenter', handleDragEnter);
        zone.addEventListener('dragleave', handleDragLeave);
        zone.addEventListener('drop', handleNumberDrop);
        
        dropZones.appendChild(zone);
    }
}

// Click-based interaction (easier for young children)
let selectedNumber = null;

function handleNumberClick(e) {
    const numberElement = e.target;
    
    if (selectedNumber) {
        // Deselect previous
        selectedNumber.classList.remove('selected');
    }
    
    if (selectedNumber === numberElement) {
        // Deselect if clicking the same number
        selectedNumber = null;
        return;
    }
    
    // Select new number
    selectedNumber = numberElement;
    numberElement.classList.add('selected');
    
    // Highlight available drop zones
    const emptyZones = document.querySelectorAll('.drop-zone:not(.filled)');
    emptyZones.forEach(zone => zone.classList.add('available'));
    
    // Add click listeners to drop zones
    emptyZones.forEach(zone => {
        zone.addEventListener('click', handleZoneClick);
    });
}

function handleZoneClick(e) {
    if (!selectedNumber) return;
    
    const zone = e.target;
    const number = parseInt(selectedNumber.dataset.number);
    const position = parseInt(zone.dataset.position);
    
    // Place number in zone
    zone.textContent = number;
    zone.classList.add('filled');
    zone.classList.remove('available');
    zone.dataset.number = number; // Store number in zone for rearranging
    
    // Remove number from pool
    selectedNumber.remove();
    selectedNumber = null;
    
    // Update current order
    orderingProblem.currentOrder[position] = number;
    
    // Remove click listeners and highlights
    document.querySelectorAll('.drop-zone').forEach(z => {
        z.classList.remove('available');
        z.removeEventListener('click', handleZoneClick);
    });
    
    // Make filled zones clickable for rearranging
    zone.addEventListener('click', handleFilledZoneClick);
    
    playPop();
    
    // Check if all numbers are placed
    if (orderingProblem.currentOrder.filter(n => n !== undefined).length === orderingProblem.numbers.length) {
        setTimeout(() => {
            if (verifyOrderingBtn) verifyOrderingBtn.style.animation = 'bounce 1s ease-in-out';
            setTimeout(() => {
                if (verifyOrderingBtn) verifyOrderingBtn.style.animation = '';
            }, 1000);
        }, 500);
    }
}

// Handle clicking on filled zones to rearrange
function handleFilledZoneClick(e) {
    const zone = e.currentTarget;
    
    // If a number is already selected, swap them
    if (selectedNumber && selectedNumber.classList.contains('drop-zone')) {
        const fromZone = selectedNumber;
        const toZone = zone;
        
        const fromPos = parseInt(fromZone.dataset.position);
        const toPos = parseInt(toZone.dataset.position);
        const fromNum = parseInt(fromZone.dataset.number);
        const toNum = parseInt(toZone.dataset.number);
        
        // Swap the numbers
        fromZone.textContent = toNum;
        fromZone.dataset.number = toNum;
        toZone.textContent = fromNum;
        toZone.dataset.number = fromNum;
        
        // Update order array
        orderingProblem.currentOrder[fromPos] = toNum;
        orderingProblem.currentOrder[toPos] = fromNum;
        
        // Clear selection
        fromZone.classList.remove('selected');
        selectedNumber = null;
        
        playPop();
    } else {
        // Select this zone for swapping
        document.querySelectorAll('.drop-zone').forEach(z => z.classList.remove('selected'));
        zone.classList.add('selected');
        selectedNumber = zone;
        playClick();
    }
}

// Drag and drop handlers
function handleNumberDragStart(e) {
    draggedNumber = e.target;
    e.target.classList.add('dragging');
    playPop();
}

function handleNumberDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedNumber = null;
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDragEnter(e) {
    if (e.target.classList.contains('drop-zone') && !e.target.classList.contains('filled')) {
        e.target.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    if (e.target.classList.contains('drop-zone')) {
        e.target.classList.remove('drag-over');
    }
}

function handleNumberDrop(e) {
    e.preventDefault();
    if (!e.target.classList.contains('drop-zone') || !draggedNumber || e.target.classList.contains('filled')) return;
    
    e.target.classList.remove('drag-over');
    
    const number = parseInt(draggedNumber.dataset.number);
    const position = parseInt(e.target.dataset.position);
    
    // Place number in zone
    e.target.textContent = number;
    e.target.classList.add('filled');
    e.target.dataset.number = number; // Store number for rearranging
    
    // Remove number from pool
    draggedNumber.remove();
    
    // Update current order
    orderingProblem.currentOrder[position] = number;
    
    // Make filled zone clickable for rearranging
    e.target.addEventListener('click', handleFilledZoneClick);
    
    playPop();
}

function checkOrdering() {
    // Get the placed numbers in order (filtering out empty slots)
    const placedNumbers = orderingProblem.currentOrder.filter(n => n !== undefined && n !== null);
    
    console.log('🔍 Checking order:');
    console.log('  Placed:', placedNumbers);
    console.log('  Correct:', orderingProblem.correctOrder);
    console.log('  Current order array:', orderingProblem.currentOrder);
    
    if (placedNumbers.length !== orderingProblem.numbers.length) {
        showFeedback('Place tous les nombres d\'abord!', false);
        return false;
    }
    
    // Check if correctly ordered - compare the actual values in sequence
    const isCorrect = placedNumbers.every((num, index) => {
        const matches = num === orderingProblem.correctOrder[index];
        console.log(`  Position ${index}: ${num} === ${orderingProblem.correctOrder[index]} ? ${matches}`);
        return matches;
    });
    
    console.log('  Result:', isCorrect ? '✅ CORRECT' : '❌ WRONG');
    
    if (isCorrect) {
        playSuccess();
        createConfetti();
        
        // Update score
        score += 15;
        updateScore();
        
        showFeedback('🎉 Parfait! Les nombres sont bien rangés!', true);
        speak('Excellent! Les nombres sont bien rangés du plus petit au plus grand!');
        
        // Show bonus question after success
        setTimeout(() => {
            generateBonusQuestion();
        }, 2000);
        
        return true;
    } else {
        showFeedback('🤔 Pas tout à fait! Essaie encore.', false);
        speak('Regarde bien les nombres. Lequel est le plus petit?');
        return false;
    }
}

function generateBonusQuestion() {
    if (!numberQuestions || !questionText || !questionChoices) return;
    
    // Choose a number from the current set for the question
    const availableNumbers = orderingProblem.correctOrder;
    const questionTypes = [];
    
    // Add "before" questions for numbers > 0
    availableNumbers.forEach(num => {
        if (num > 0) questionTypes.push({ type: 'before', number: num, answer: num - 1 });
    });
    
    // Add "after" questions for numbers < 20
    availableNumbers.forEach(num => {
        if (num < 20) questionTypes.push({ type: 'after', number: num, answer: num + 1 });
    });
    
    if (questionTypes.length === 0) return;
    
    const question = questionTypes[Math.floor(Math.random() * questionTypes.length)];
    
    orderingProblem.questionType = question.type;
    orderingProblem.questionNumber = question.number;
    orderingProblem.questionAnswer = question.answer;
    
    // Update question text
    if (question.type === 'before') {
        questionText.textContent = `Quel nombre vient avant ${question.number} ?`;
    } else {
        questionText.textContent = `Quel nombre vient après ${question.number} ?`;
    }
    
    // Create answer choices
    questionChoices.innerHTML = '';
    const choices = [question.answer];
    
    // Add 2-3 wrong answers
    while (choices.length < 4) {
        const wrongAnswer = Math.floor(Math.random() * 21);
        if (!choices.includes(wrongAnswer) && wrongAnswer >= 0 && wrongAnswer <= 20) {
            choices.push(wrongAnswer);
        }
    }
    
    // Shuffle choices
    choices.sort(() => Math.random() - 0.5);
    
    choices.forEach(choice => {
        const button = document.createElement('button');
        button.className = 'choice-btn';
        button.textContent = choice;
        button.addEventListener('click', () => handleQuestionAnswer(choice));
        questionChoices.appendChild(button);
    });
    
    // Show questions
    numberQuestions.classList.remove('hidden');
    speak(questionText.textContent);
}

function handleQuestionAnswer(selectedAnswer) {
    const isCorrect = selectedAnswer === orderingProblem.questionAnswer;
    
    // Highlight the selected answer
    const buttons = questionChoices.querySelectorAll('.choice-btn');
    buttons.forEach(btn => {
        if (parseInt(btn.textContent) === selectedAnswer) {
            btn.classList.add(isCorrect ? 'correct' : 'incorrect');
        } else if (parseInt(btn.textContent) === orderingProblem.questionAnswer) {
            btn.classList.add('correct');
        }
        btn.disabled = true;
    });
    
    if (isCorrect) {
        playSuccess();
        score += 10;
        updateScore();
        showFeedback('🌟 Bravo pour la question bonus!', true);
        speak('Parfait! Tu connais bien les nombres!');
    } else {
        showFeedback(`La bonne réponse était ${orderingProblem.questionAnswer}`, false);
        speak(`La bonne réponse était ${orderingProblem.questionAnswer}`);
    }
    
    // Auto-generate new problem after delay
    setTimeout(() => {
        generateOrderingProblem();
    }, 3000);
}

// Event listeners
if (verifyOrderingBtn) {
    verifyOrderingBtn.addEventListener('click', () => {
        playClick();
        checkOrdering();
    });
}

if (newOrderingBtn) {
    newOrderingBtn.addEventListener('click', () => {
        playClick();
        generateOrderingProblem();
    });
}

if (orderingListen) {
    orderingListen.addEventListener('click', () => {
        playClick();
        speak('Range les nombres du plus petit au plus grand!');
    });
}