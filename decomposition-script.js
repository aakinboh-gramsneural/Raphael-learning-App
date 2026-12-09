// Now using Azure Neural Voices via azure-clean-client.js

// Speech synthesis using Azure Neural Voices
async function speak(text) {
    try {
        // Use Azure Neural voices if available
        if (typeof azureCleanClient !== 'undefined' && azureCleanClient.isReady) {
            await azureCleanClient.speak(text, {
                voice: azureCleanClient.neuralVoices.child_friendly,
                contentType: 'default'
            });
        } else {
            // Fallback to web speech (should not happen with Azure setup)
            console.log('Azure Neural voices not available, using web speech fallback');
            const synth = window.speechSynthesis;
            synth.cancel();
            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'fr-FR';
                utterance.pitch = 1.4;
                utterance.rate = 0.5;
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

function playPop() {
    playSound(600, 0.1);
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
const numBtns = document.querySelectorAll('.btn-num');
const candyPool = document.getElementById('candy-pool');
const leftZone = document.getElementById('left-zone');
const rightZone = document.getElementById('right-zone');
const leftCount = document.getElementById('left-count');
const rightCount = document.getElementById('right-count');
const treeTotal = document.getElementById('tree-total');
const treeLeft = document.getElementById('tree-left');
const treeRight = document.getElementById('tree-right');
const treeCandiesTop = document.getElementById('tree-candies-top');
const treeCandiesLeft = document.getElementById('tree-candies-left');
const treeCandiesRight = document.getElementById('tree-candies-right');
const leftNum = document.getElementById('left-num');
const rightNum = document.getElementById('right-num');
const totalNum = document.getElementById('total-num');
const discNum = document.getElementById('disc-num');
const discGrid = document.getElementById('discoveries-grid');
const speech = document.getElementById('speech');
const resetBtn = document.getElementById('reset-btn');
const newBtn = document.getElementById('new-btn');
const backBtn = document.getElementById('back-btn');

// Game state
let currentNum = 5;
let leftTotal = 0;
let rightTotal = 0;
let discoveries = new Set();
let draggedCandy = null;
let score = 0;

// DOM elements
const scoreEl = document.getElementById('score');

// Activity switching
const activityBtns = document.querySelectorAll('.activity-btn');
const activityContents = document.querySelectorAll('.activity-content');

activityBtns.forEach((btn, index) => {
    btn.addEventListener('click', () => {
        playPop();
        activityBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const activity = btn.dataset.activity;
        
        activityContents.forEach(content => {
            content.classList.add('hidden');
        });
        
        const targetActivity = document.getElementById(`${activity}-activity`);
        if (targetActivity) {
            targetActivity.classList.remove('hidden');
        }
        
        initActivity(activity);
    });
});

function initActivity(activity) {
    switch(activity) {
        case 'partager':
            initPartagerActivity();
            break;
        case 'ajouter':
            initAjouterActivity();
            break;
        case 'enlever':
            initEnleverActivity();
            break;
        case 'histoires':
            initHistoiresActivity();
            break;
    }
}

function initPartagerActivity() {
    // Initialize the original decomposition game
    speak('Choisis un nombre à partager!');
}

// Show speech
function showSpeech(text, dur = 4000, isSuccess = null) {
    speech.textContent = text;
    speech.classList.add('show');
    
    // Add success or error styling
    speech.classList.remove('success', 'error');
    if (isSuccess === true) {
        speech.classList.add('success');
    } else if (isSuccess === false) {
        speech.classList.add('error');
    }
    
    speak(text);
    setTimeout(() => {
        speech.classList.remove('show', 'success', 'error');
    }, dur);
}

// Select number
numBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        playPop();
        numBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentNum = parseInt(btn.dataset.num);
        treeTotal.textContent = currentNum;
        totalNum.textContent = currentNum;
        discNum.textContent = currentNum;
        discoveries.clear();
        discGrid.innerHTML = '';
        resetGame();
        showSpeech(`Super! On va décomposer le nombre ${currentNum}!`);
    });
});

// Create candies
function createCandies() {
    candyPool.innerHTML = '';
    leftZone.innerHTML = '';
    rightZone.innerHTML = '';
    leftTotal = 0;
    rightTotal = 0;
    
    // Create all candies in the pool
    for (let i = 0; i < currentNum; i++) {
        const candy = document.createElement('div');
        candy.className = 'candy';
        candy.textContent = '🍬';
        candy.draggable = true;
        candy.dataset.id = i;
        
        // Drag events
        candy.addEventListener('dragstart', handleDragStart);
        candy.addEventListener('dragend', handleDragEnd);
        
        // Click/tap alternative for easier interaction
        candy.addEventListener('click', handleCandyClick);
        
        candyPool.appendChild(candy);
    }
    
    updateDisplay();
}

// Click handler for candies (easier for kids than drag)
let clickMode = null; // 'left' or 'right' or null
function handleCandyClick(e) {
    const candy = e.target;
    
    // Cycle through: pool -> left -> right -> pool
    if (candy.parentElement === candyPool) {
        // Move to left box
        const newCandy = document.createElement('div');
        newCandy.className = 'candy-in-box';
        newCandy.textContent = '🍬';
        newCandy.addEventListener('click', handleCandyClick);
        leftZone.appendChild(newCandy);
        candy.remove();
        leftTotal++;
        playPop();
    } else if (candy.parentElement === leftZone) {
        // Move to right box
        const newCandy = document.createElement('div');
        newCandy.className = 'candy-in-box';
        newCandy.textContent = '🍬';
        newCandy.addEventListener('click', handleCandyClick);
        rightZone.appendChild(newCandy);
        candy.remove();
        leftTotal--;
        rightTotal++;
        playPop();
    } else if (candy.parentElement === rightZone) {
        // Move back to pool
        const newCandy = document.createElement('div');
        newCandy.className = 'candy';
        newCandy.textContent = '🍬';
        newCandy.draggable = true;
        newCandy.addEventListener('dragstart', handleDragStart);
        newCandy.addEventListener('dragend', handleDragEnd);
        newCandy.addEventListener('click', handleCandyClick);
        candyPool.appendChild(newCandy);
        candy.remove();
        rightTotal--;
        playPop();
    }
    
    updateDisplay();
    checkCompletion();
}

// Drag handlers
function handleDragStart(e) {
    draggedCandy = e.target;
    e.target.classList.add('dragging');
    playPop();
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedCandy = null;
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDragEnter(e) {
    if (e.target.classList.contains('drop-zone')) {
        e.target.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    if (e.target.classList.contains('drop-zone')) {
        e.target.classList.remove('drag-over');
    }
}

function handleDrop(e) {
    e.preventDefault();
    if (!e.target.classList.contains('drop-zone') || !draggedCandy) return;
    
    e.target.classList.remove('drag-over');
    
    const candy = document.createElement('div');
    candy.className = 'candy-in-box';
    candy.textContent = '🍬';
    e.target.appendChild(candy);
    
    draggedCandy.remove();
    playPop();
    
    if (e.target.id === 'left-zone') leftTotal++;
    else rightTotal++;
    
    updateDisplay();
    checkCompletion();
}

// Setup drop zones
[leftZone, rightZone].forEach(zone => {
    zone.addEventListener('dragover', handleDragOver);
    zone.addEventListener('dragenter', handleDragEnter);
    zone.addEventListener('dragleave', handleDragLeave);
    zone.addEventListener('drop', handleDrop);
});

// Update display
function updateDisplay() {
    leftCount.textContent = leftTotal;
    rightCount.textContent = rightTotal;
    
    // Check if all candies are placed
    const remaining = currentNum - leftTotal - rightTotal;
    
    if (remaining === 0) {
        // All candies placed - show complete numbers (including 0)
        treeLeft.textContent = leftTotal;
        treeRight.textContent = rightTotal;
        leftNum.textContent = leftTotal;
        rightNum.textContent = rightTotal;
    } else {
        // Still candies in pool - show ?
        treeLeft.textContent = leftTotal || '?';
        treeRight.textContent = rightTotal || '?';
        leftNum.textContent = leftTotal || '?';
        rightNum.textContent = rightTotal || '?';
    }
    
    // Update tree candies
    treeCandiesTop.textContent = '🍬'.repeat(currentNum);
    treeCandiesLeft.textContent = '🍬'.repeat(leftTotal);
    treeCandiesRight.textContent = '🍬'.repeat(rightTotal);
}

// Check completion
function checkCompletion() {
    const remaining = currentNum - leftTotal - rightTotal;
    
    if (remaining === 0) {
        const decomp = `${leftTotal}+${rightTotal}`;
        
        if (!discoveries.has(decomp)) {
            discoveries.add(decomp);
            playSuccess();
            createConfetti();
            
            // Update score
            score += 10;
            if (scoreEl) scoreEl.textContent = score;
            
            const speech = `Bravo! ${leftTotal} plus ${rightTotal} égale ${currentNum}!`;
            showSpeech(speech, 5000, true); // true = success (green)
            
            addDiscovery(leftTotal, rightTotal);
        }
    }
}

// Add discovery
function addDiscovery(left, right) {
    const card = document.createElement('div');
    card.className = 'discovery-card';
    
    const eq = document.createElement('div');
    eq.className = 'discovery-equation';
    eq.textContent = `${left} + ${right} = ${currentNum}`;
    
    const vis = document.createElement('div');
    vis.className = 'discovery-visual';
    vis.textContent = '🍬'.repeat(left) + ' + ' + '🍬'.repeat(right);
    
    card.appendChild(eq);
    card.appendChild(vis);
    discGrid.appendChild(card);
}

// Reset - just reset candies, keep discoveries
resetBtn.addEventListener('click', () => {
    console.log('Reset button clicked');
    playPop();
    
    // Just reset the candies, KEEP discoveries
    createCandies();
    showSpeech('Essaie une autre façon de partager!', 3000);
});

// New game - clear everything including discoveries
newBtn.addEventListener('click', () => {
    console.log('New button clicked');
    playPop();
    
    // Clear discoveries
    discoveries.clear();
    discGrid.innerHTML = '';
    
    // Reset the candies
    createCandies();
    showSpeech('Nouveau défi! Trouve toutes les décompositions!', 3000);
});

function resetGame() {
    createCandies();
}

// Initialize
createCandies();
setTimeout(() => {
    showSpeech('Bienvenue! Glisse les bonbons dans les boîtes!', 5000);
}, 500);
// ===== AJOUTER ACTIVITY (Enhanced Visual Learning) =====
let additionProblem = { a: 0, b: 0, answer: 0 };
const firstObjects = document.getElementById('first-objects');
const secondObjects = document.getElementById('second-objects');
const totalObjects = document.getElementById('total-objects');
const firstCount = document.getElementById('first-count');
const secondCount = document.getElementById('second-count');
const additionAnswer = document.getElementById('addition-answer');
const verifyAdditionBtn = document.getElementById('verify-addition');
const newAdditionBtn = document.getElementById('new-addition');
const eqFirst = document.getElementById('eq-first');
const eqSecond = document.getElementById('eq-second');
const eqTotal = document.getElementById('eq-total');
const problemText = document.getElementById('problem-text');
const visualFeedback = document.getElementById('visual-feedback');

// Interactive counting buttons
const countFirstBtn = document.getElementById('count-first');
const countSecondBtn = document.getElementById('count-second');
const countAllBtn = document.getElementById('count-all');

const emojis = ['🍎', '⭐', '🎈', '🍬', '🌸', '🦋', '🐝', '🍓', '🌻', '🎁'];

function initAjouterActivity() {
    generateAdditionProblem();
    speak('Compte tous les objets pour trouver le total!');
}

function generateAdditionProblem() {
    additionProblem.a = Math.floor(Math.random() * 6) + 1; // 1-6
    additionProblem.b = Math.floor(Math.random() * 6) + 1; // 1-6
    additionProblem.answer = additionProblem.a + additionProblem.b;
    
    // Update counts
    if (firstCount) firstCount.textContent = additionProblem.a;
    if (secondCount) secondCount.textContent = additionProblem.b;
    
    // Update equation
    if (eqFirst) eqFirst.textContent = additionProblem.a;
    if (eqSecond) eqSecond.textContent = additionProblem.b;
    if (eqTotal) eqTotal.textContent = '?';
    
    // Clear answer and feedback
    if (additionAnswer) additionAnswer.value = '';
    if (visualFeedback) {
        visualFeedback.textContent = '';
        visualFeedback.className = 'visual-feedback';
    }
    
    // Choose random emoji for this problem
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    // Create first group objects
    if (firstObjects) {
        firstObjects.innerHTML = '';
        for (let i = 0; i < additionProblem.a; i++) {
            setTimeout(() => {
                const obj = document.createElement('div');
                obj.className = 'object-item';
                obj.textContent = emoji;
                obj.addEventListener('click', () => highlightObject(obj));
                firstObjects.appendChild(obj);
            }, i * 200);
        }
    }
    
    // Create second group objects
    if (secondObjects) {
        secondObjects.innerHTML = '';
        for (let i = 0; i < additionProblem.b; i++) {
            setTimeout(() => {
                const obj = document.createElement('div');
                obj.className = 'object-item';
                obj.textContent = emoji;
                obj.addEventListener('click', () => highlightObject(obj));
                secondObjects.appendChild(obj);
            }, (additionProblem.a + i) * 200);
        }
    }
    
    // Clear total display
    if (totalObjects) totalObjects.innerHTML = '';
    
    // Update problem text
    if (problemText) {
        problemText.textContent = `Compte tous les ${emoji}!`;
    }
}

function highlightObject(obj) {
    obj.classList.add('counting');
    playClick();
    setTimeout(() => {
        obj.classList.remove('counting');
    }, 600);
}

// Interactive counting functions
if (countFirstBtn) {
    countFirstBtn.addEventListener('click', () => {
        playClick();
        countGroup(firstObjects, 'premier');
        speak(`Le premier groupe a ${additionProblem.a} objets!`);
    });
}

if (countSecondBtn) {
    countSecondBtn.addEventListener('click', () => {
        playClick();
        countGroup(secondObjects, 'deuxième');
        speak(`Le deuxième groupe a ${additionProblem.b} objets!`);
    });
}

if (countAllBtn) {
    countAllBtn.addEventListener('click', () => {
        playClick();
        showAllObjects();
        speak(`En tout, il y a ${additionProblem.answer} objets!`);
    });
}

function countGroup(container, groupName) {
    if (!container) return;
    const objects = container.querySelectorAll('.object-item');
    objects.forEach((obj, index) => {
        setTimeout(() => {
            highlightObject(obj);
        }, index * 300);
    });
}

function showAllObjects() {
    if (!totalObjects || !firstObjects) return;
    
    // Clear total display first
    totalObjects.innerHTML = '';
    
    // Get the emoji from first group
    const firstObj = firstObjects.querySelector('.object-item');
    const emoji = firstObj ? firstObj.textContent : '🍎';
    
    // Show all objects in total display
    for (let i = 0; i < additionProblem.answer; i++) {
        setTimeout(() => {
            const obj = document.createElement('div');
            obj.className = 'object-item';
            obj.textContent = emoji;
            totalObjects.appendChild(obj);
            
            // Highlight as they appear
            highlightObject(obj);
        }, i * 150);
    }
    
    // Update equation
    setTimeout(() => {
        if (eqTotal) eqTotal.textContent = additionProblem.answer;
    }, additionProblem.answer * 150 + 500);
}

if (verifyAdditionBtn) {
    verifyAdditionBtn.addEventListener('click', () => {
        const userAnswer = parseInt(additionAnswer.value);
        
        if (userAnswer === additionProblem.answer) {
            playSuccess();
            createConfetti();
            
            // Update score
            score += 15;
            if (scoreEl) scoreEl.textContent = score;
            
            // Show success feedback
            if (visualFeedback) {
                visualFeedback.textContent = `🎉 Bravo! ${additionProblem.a} + ${additionProblem.b} = ${additionProblem.answer}!`;
                visualFeedback.className = 'visual-feedback success';
            }
            
            // Show all objects in total
            showAllObjects();
            
            const speech = `Excellent! ${additionProblem.a} plus ${additionProblem.b} égale ${additionProblem.answer}!`;
            showSpeech(speech, 3000, true); // true = success (green)
            
            setTimeout(generateAdditionProblem, 4000);
        } else {
            // Show error feedback
            if (visualFeedback) {
                visualFeedback.textContent = `🤔 Essaie encore! Compte bien tous les objets.`;
                visualFeedback.className = 'visual-feedback error';
            }
            showSpeech('Compte encore une fois tous les objets!', 2000, false); // false = error (red)
            
            // Highlight counting buttons
            setTimeout(() => {
                if (countFirstBtn) countFirstBtn.style.animation = 'bounce 0.6s ease-in-out';
                if (countSecondBtn) countSecondBtn.style.animation = 'bounce 0.6s ease-in-out';
                if (countAllBtn) countAllBtn.style.animation = 'bounce 0.6s ease-in-out';
                
                setTimeout(() => {
                    if (countFirstBtn) countFirstBtn.style.animation = '';
                    if (countSecondBtn) countSecondBtn.style.animation = '';
                    if (countAllBtn) countAllBtn.style.animation = '';
                }, 600);
            }, 500);
        }
    });
}

if (newAdditionBtn) {
    newAdditionBtn.addEventListener('click', () => {
        playClick();
        generateAdditionProblem();
    });
}

// ===== ENLEVER ACTIVITY (Enhanced Visual Learning) =====
let subtractionProblem = { start: 0, remove: 0, answer: 0 };
const startObjects = document.getElementById('start-objects');
const removeObjects = document.getElementById('remove-objects');
const remainingObjects = document.getElementById('remaining-objects');
const demoObjects = document.getElementById('demo-objects');
const startCountDisplay = document.getElementById('start-count-display');
const removeCountDisplay = document.getElementById('remove-count-display');
const remainingCountDisplay = document.getElementById('remaining-count-display');
const subtractionAnswer = document.getElementById('subtraction-answer');
const verifySubtractionBtn = document.getElementById('verify-subtraction');
const newSubtractionBtn = document.getElementById('new-subtraction');
const subtractionProblemText = document.getElementById('subtraction-problem-text');
const subtractionFeedback = document.getElementById('subtraction-feedback');
const eqStart = document.getElementById('eq-start');
const eqRemove = document.getElementById('eq-remove');
const eqResult = document.getElementById('eq-result');

// Interactive counting buttons for subtraction
const countStartBtn = document.getElementById('count-start');
const countRemoveBtn = document.getElementById('count-remove');
const countRemainingBtn = document.getElementById('count-remaining');
const showRemovalBtn = document.getElementById('show-removal');

function initEnleverActivity() {
    generateSubtractionProblem();
    speak('Enlève des objets et compte ce qui reste!');
}

function generateSubtractionProblem() {
    subtractionProblem.start = Math.floor(Math.random() * 8) + 3; // 3-10
    subtractionProblem.remove = Math.floor(Math.random() * (subtractionProblem.start - 1)) + 1; // 1 to start-1
    subtractionProblem.answer = subtractionProblem.start - subtractionProblem.remove;
    
    // Update counts
    if (startCountDisplay) startCountDisplay.textContent = subtractionProblem.start;
    if (removeCountDisplay) removeCountDisplay.textContent = subtractionProblem.remove;
    if (remainingCountDisplay) remainingCountDisplay.textContent = '?';
    
    // Update equation
    if (eqStart) eqStart.textContent = subtractionProblem.start;
    if (eqRemove) eqRemove.textContent = subtractionProblem.remove;
    if (eqResult) eqResult.textContent = '?';
    
    // Clear answer and feedback
    if (subtractionAnswer) subtractionAnswer.value = '';
    if (subtractionFeedback) {
        subtractionFeedback.textContent = '';
        subtractionFeedback.className = 'visual-feedback';
    }
    
    // Choose random emoji for this problem
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    // Create starting objects
    if (startObjects) {
        startObjects.innerHTML = '';
        for (let i = 0; i < subtractionProblem.start; i++) {
            setTimeout(() => {
                const obj = document.createElement('div');
                obj.className = 'object-item';
                obj.textContent = emoji;
                obj.addEventListener('click', () => highlightObject(obj));
                startObjects.appendChild(obj);
            }, i * 150);
        }
    }
    
    // Create objects to remove (crossed out)
    if (removeObjects) {
        removeObjects.innerHTML = '';
        for (let i = 0; i < subtractionProblem.remove; i++) {
            setTimeout(() => {
                const obj = document.createElement('div');
                obj.className = 'object-item crossed-out';
                obj.textContent = emoji;
                obj.addEventListener('click', () => highlightObject(obj));
                removeObjects.appendChild(obj);
            }, (subtractionProblem.start + i) * 150);
        }
    }
    
    // Clear remaining objects and demo
    if (remainingObjects) remainingObjects.innerHTML = '';
    if (demoObjects) demoObjects.innerHTML = '';
    
    // Update problem text
    if (subtractionProblemText) {
        subtractionProblemText.textContent = `Enlève ${subtractionProblem.remove} ${emoji} des ${subtractionProblem.start} ${emoji}!`;
    }
}

function showRemainingObjects() {
    if (!remainingObjects || !startObjects) return;
    
    // Clear remaining display first
    remainingObjects.innerHTML = '';
    
    // Get the emoji from start objects
    const firstObj = startObjects.querySelector('.object-item');
    const emoji = firstObj ? firstObj.textContent : '🍎';
    
    // Show remaining objects
    for (let i = 0; i < subtractionProblem.answer; i++) {
        setTimeout(() => {
            const obj = document.createElement('div');
            obj.className = 'object-item';
            obj.textContent = emoji;
            remainingObjects.appendChild(obj);
            
            // Highlight as they appear
            highlightObject(obj);
        }, i * 200);
    }
    
    // Update count display
    setTimeout(() => {
        if (remainingCountDisplay) remainingCountDisplay.textContent = subtractionProblem.answer;
        if (eqResult) eqResult.textContent = subtractionProblem.answer;
    }, subtractionProblem.answer * 200 + 300);
}

function demonstrateRemoval() {
    if (!demoObjects || !startObjects) return;
    
    // Clear demo area
    demoObjects.innerHTML = '';
    
    // Get the emoji
    const firstObj = startObjects.querySelector('.object-item');
    const emoji = firstObj ? firstObj.textContent : '🍎';
    
    // Create all starting objects in demo
    const allObjects = [];
    for (let i = 0; i < subtractionProblem.start; i++) {
        const obj = document.createElement('div');
        obj.className = 'object-item demo-object';
        obj.textContent = emoji;
        demoObjects.appendChild(obj);
        allObjects.push(obj);
    }
    
    // Animate removal
    setTimeout(() => {
        speak(`On commence avec ${subtractionProblem.start} objets`);
        
        // Highlight all objects first
        allObjects.forEach((obj, index) => {
            setTimeout(() => highlightObject(obj), index * 100);
        });
        
        // Then cross out the ones to remove
        setTimeout(() => {
            speak(`On enlève ${subtractionProblem.remove} objets`);
            for (let i = 0; i < subtractionProblem.remove; i++) {
                setTimeout(() => {
                    allObjects[i].classList.add('crossed-out', 'removing');
                    playPop();
                }, i * 400);
            }
            
            // Finally highlight what remains
            setTimeout(() => {
                speak(`Il reste ${subtractionProblem.answer} objets`);
                for (let i = subtractionProblem.remove; i < subtractionProblem.start; i++) {
                    setTimeout(() => {
                        allObjects[i].classList.add('remaining-highlight');
                        highlightObject(allObjects[i]);
                    }, (i - subtractionProblem.remove) * 200);
                }
            }, subtractionProblem.remove * 400 + 500);
            
        }, subtractionProblem.start * 100 + 1000);
        
    }, 500);
}

// Interactive counting functions for subtraction
if (countStartBtn) {
    countStartBtn.addEventListener('click', () => {
        playClick();
        countGroup(startObjects, 'début');
        speak(`Au début, il y a ${subtractionProblem.start} objets!`);
    });
}

if (countRemoveBtn) {
    countRemoveBtn.addEventListener('click', () => {
        playClick();
        countGroup(removeObjects, 'à enlever');
        speak(`On enlève ${subtractionProblem.remove} objets!`);
    });
}

if (countRemainingBtn) {
    countRemainingBtn.addEventListener('click', () => {
        playClick();
        if (remainingObjects.children.length === 0) {
            showRemainingObjects();
        } else {
            countGroup(remainingObjects, 'qui restent');
        }
        speak(`Il reste ${subtractionProblem.answer} objets!`);
    });
}

if (showRemovalBtn) {
    showRemovalBtn.addEventListener('click', () => {
        playClick();
        demonstrateRemoval();
    });
}

if (verifySubtractionBtn) {
    verifySubtractionBtn.addEventListener('click', () => {
        const userAnswer = parseInt(subtractionAnswer.value);
        
        if (userAnswer === subtractionProblem.answer) {
            playSuccess();
            createConfetti();
            
            // Update score
            score += 15;
            if (scoreEl) scoreEl.textContent = score;
            
            // Show success feedback
            if (subtractionFeedback) {
                subtractionFeedback.textContent = `🎉 Excellent! ${subtractionProblem.start} - ${subtractionProblem.remove} = ${subtractionProblem.answer}!`;
                subtractionFeedback.className = 'visual-feedback success';
            }
            
            // Show remaining objects
            showRemainingObjects();
            
            const speech = `Parfait! ${subtractionProblem.start} moins ${subtractionProblem.remove} égale ${subtractionProblem.answer}!`;
            showSpeech(speech, 3000, true); // true = success (green)
            
            setTimeout(generateSubtractionProblem, 4000);
        } else {
            // Show error feedback
            if (subtractionFeedback) {
                subtractionFeedback.textContent = `🤔 Essaie encore! Compte bien ce qui reste après avoir enlevé.`;
                subtractionFeedback.className = 'visual-feedback error';
            }
            showSpeech('Compte encore ce qui reste après avoir enlevé!', 2000, false); // false = error (red)
            
            // Highlight counting buttons
            setTimeout(() => {
                if (countStartBtn) countStartBtn.style.animation = 'bounce 0.6s ease-in-out';
                if (countRemoveBtn) countRemoveBtn.style.animation = 'bounce 0.6s ease-in-out';
                if (countRemainingBtn) countRemainingBtn.style.animation = 'bounce 0.6s ease-in-out';
                if (showRemovalBtn) showRemovalBtn.style.animation = 'bounce 0.6s ease-in-out';
                
                setTimeout(() => {
                    if (countStartBtn) countStartBtn.style.animation = '';
                    if (countRemoveBtn) countRemoveBtn.style.animation = '';
                    if (countRemainingBtn) countRemainingBtn.style.animation = '';
                    if (showRemovalBtn) showRemovalBtn.style.animation = '';
                }, 600);
            }, 500);
        }
    });
}

if (newSubtractionBtn) {
    newSubtractionBtn.addEventListener('click', () => {
        playClick();
        generateSubtractionProblem();
    });
}
// Initialize the first activity on page load
document.addEventListener('DOMContentLoaded', () => {
    initPartagerActivity();
});
// ===== HISTOIRES DE CALCUL ACTIVITY =====
let storyProblem = { 
    type: 'addition', // 'addition' or 'subtraction'
    initial: 0, 
    change: 0, 
    result: 0,
    character: '',
    object: '',
    emoji: '',
    story: ''
};

const storyText = document.getElementById('story-text');
const storyListen = document.getElementById('story-listen');
const storyCharacter = document.getElementById('story-character');
const characterName = document.getElementById('character-name');
const initialObjects = document.getElementById('initial-objects');
const changeObjects = document.getElementById('change-objects');
const resultObjects = document.getElementById('result-objects');
const storyAnswer = document.getElementById('story-answer');
const actionSymbol = document.getElementById('action-symbol');
const actionText = document.getElementById('action-text');
const changeLabel = document.getElementById('change-label');
const showStoryBtn = document.getElementById('show-story');
const verifyStoryBtn = document.getElementById('verify-story');
const newStoryBtn = document.getElementById('new-story');
const storyFeedback = document.getElementById('story-feedback');

// Story templates
const storyTemplates = {
    addition: [
        {
            template: "{character} a {initial} {object}. Il en reçoit {change}. Combien en a-t-il maintenant ?",
            actionText: "Il en reçoit",
            changeLabel: "Il reçoit:"
        },
        {
            template: "{character} trouve {initial} {object}. Elle en trouve {change} de plus. Combien en a-t-elle en tout ?",
            actionText: "Elle en trouve",
            changeLabel: "En plus:"
        },
        {
            template: "Il y a {initial} {object} sur la table. Maman en ajoute {change}. Combien y en a-t-il maintenant ?",
            actionText: "Maman en ajoute",
            changeLabel: "Ajoutés:",
            character: "Maman",
            characterEmoji: "👩"
        }
    ],
    subtraction: [
        {
            template: "{character} a {initial} {object}. Il en mange {change}. Combien en reste-t-il ?",
            actionText: "Il en mange",
            changeLabel: "Il mange:"
        },
        {
            template: "{character} a {initial} {object}. Elle en donne {change} à son ami. Combien lui en reste-t-il ?",
            actionText: "Elle en donne",
            changeLabel: "Elle donne:"
        },
        {
            template: "Il y a {initial} {object} dans le panier. Papa en prend {change}. Combien en reste-t-il ?",
            actionText: "Papa en prend",
            changeLabel: "Pris:",
            character: "Papa",
            characterEmoji: "👨"
        }
    ]
};

const characters = [
    { name: "Léo", emoji: "👦" },
    { name: "Emma", emoji: "👧" },
    { name: "Tom", emoji: "👦" },
    { name: "Lila", emoji: "👧" }
];

const objects = [
    { name: "bonbons", emoji: "🍬" },
    { name: "pommes", emoji: "🍎" },
    { name: "ballons", emoji: "🎈" },
    { name: "fleurs", emoji: "🌸" },
    { name: "étoiles", emoji: "⭐" },
    { name: "biscuits", emoji: "🍪" }
];

function initHistoiresActivity() {
    generateStoryProblem();
    speak('Écoute bien cette histoire de calcul!');
}

function generateStoryProblem() {
    // Choose addition or subtraction randomly
    storyProblem.type = Math.random() < 0.5 ? 'addition' : 'subtraction';
    
    // Generate numbers based on type
    if (storyProblem.type === 'addition') {
        storyProblem.initial = Math.floor(Math.random() * 6) + 1; // 1-6
        storyProblem.change = Math.floor(Math.random() * 5) + 1; // 1-5
        storyProblem.result = storyProblem.initial + storyProblem.change;
    } else {
        storyProblem.initial = Math.floor(Math.random() * 8) + 3; // 3-10
        storyProblem.change = Math.floor(Math.random() * (storyProblem.initial - 1)) + 1; // 1 to initial-1
        storyProblem.result = storyProblem.initial - storyProblem.change;
    }
    
    // Choose random character and object
    const character = characters[Math.floor(Math.random() * characters.length)];
    const object = objects[Math.floor(Math.random() * objects.length)];
    
    storyProblem.character = character.name;
    storyProblem.object = object.name;
    storyProblem.emoji = object.emoji;
    
    // Choose random template
    const templates = storyTemplates[storyProblem.type];
    const template = templates[Math.floor(Math.random() * templates.length)];
    
    // Generate story text
    storyProblem.story = template.template
        .replace('{character}', template.character || storyProblem.character)
        .replace('{initial}', storyProblem.initial)
        .replace('{change}', storyProblem.change)
        .replace('{object}', storyProblem.object);
    
    // Update UI
    if (storyText) storyText.textContent = storyProblem.story;
    if (characterName) characterName.textContent = template.character || storyProblem.character;
    if (storyCharacter) {
        const avatar = storyCharacter.querySelector('.character-avatar');
        if (avatar) avatar.textContent = template.characterEmoji || character.emoji;
    }
    
    // Update action elements
    if (actionSymbol) actionSymbol.textContent = storyProblem.type === 'addition' ? '➕' : '➖';
    if (actionText) actionText.textContent = template.actionText;
    if (changeLabel) changeLabel.textContent = template.changeLabel;
    
    // Clear previous objects and answer
    if (initialObjects) initialObjects.innerHTML = '';
    if (changeObjects) changeObjects.innerHTML = '';
    if (resultObjects) resultObjects.innerHTML = '';
    if (storyAnswer) storyAnswer.value = '';
    if (storyFeedback) {
        storyFeedback.textContent = '';
        storyFeedback.className = 'visual-feedback';
    }
    
    // Create initial objects
    createStoryObjects(initialObjects, storyProblem.initial, storyProblem.emoji);
    
    // Create change objects
    if (storyProblem.type === 'addition') {
        createStoryObjects(changeObjects, storyProblem.change, storyProblem.emoji);
    } else {
        createStoryObjects(changeObjects, storyProblem.change, storyProblem.emoji, true); // crossed out
    }
}

function createStoryObjects(container, count, emoji, crossedOut = false) {
    if (!container) return;
    
    for (let i = 0; i < count; i++) {
        setTimeout(() => {
            const obj = document.createElement('div');
            obj.className = crossedOut ? 'object-item crossed-out' : 'object-item';
            obj.textContent = emoji;
            obj.addEventListener('click', () => highlightObject(obj));
            container.appendChild(obj);
        }, i * 200);
    }
}

function showStoryVisualization() {
    if (!resultObjects) return;
    
    // Clear result objects first
    resultObjects.innerHTML = '';
    
    // Show result objects based on story type
    for (let i = 0; i < storyProblem.result; i++) {
        setTimeout(() => {
            const obj = document.createElement('div');
            obj.className = 'object-item';
            obj.textContent = storyProblem.emoji;
            resultObjects.appendChild(obj);
            highlightObject(obj);
        }, i * 200);
    }
}

// Event listeners for story activity
if (storyListen) {
    storyListen.addEventListener('click', () => {
        playClick();
        speak(storyProblem.story);
    });
}

if (showStoryBtn) {
    showStoryBtn.addEventListener('click', () => {
        playClick();
        showStoryVisualization();
        const explanation = storyProblem.type === 'addition' 
            ? `${storyProblem.initial} plus ${storyProblem.change} égale ${storyProblem.result}!`
            : `${storyProblem.initial} moins ${storyProblem.change} égale ${storyProblem.result}!`;
        setTimeout(() => speak(explanation), 1000);
    });
}

if (verifyStoryBtn) {
    verifyStoryBtn.addEventListener('click', () => {
        const userAnswer = parseInt(storyAnswer.value);
        
        if (userAnswer === storyProblem.result) {
            playSuccess();
            createConfetti();
            
            // Update score
            score += 20; // Higher score for word problems
            if (scoreEl) scoreEl.textContent = score;
            
            // Show success feedback
            if (storyFeedback) {
                storyFeedback.textContent = `🎉 Bravo! La réponse est ${storyProblem.result}!`;
                storyFeedback.className = 'visual-feedback success';
            }
            
            // Show result visualization
            showStoryVisualization();
            
            const speech = `Excellent! La réponse est ${storyProblem.result}!`;
            showSpeech(speech, 3000, true); // true = success (green)
            
            setTimeout(generateStoryProblem, 4000);
        } else {
            // Show error feedback
            if (storyFeedback) {
                storyFeedback.textContent = `🤔 Réfléchis encore! Relis bien l'histoire.`;
                storyFeedback.className = 'visual-feedback error';
            }
            showSpeech('Relis bien l\'histoire et compte les objets!', 2000, false); // false = error (red)
            
            // Highlight the listen button
            setTimeout(() => {
                if (storyListen) storyListen.style.animation = 'bounce 0.6s ease-in-out';
                if (showStoryBtn) showStoryBtn.style.animation = 'bounce 0.6s ease-in-out';
                
                setTimeout(() => {
                    if (storyListen) storyListen.style.animation = '';
                    if (showStoryBtn) showStoryBtn.style.animation = '';
                }, 600);
            }, 500);
        }
    });
}

if (newStoryBtn) {
    newStoryBtn.addEventListener('click', () => {
        playClick();
        generateStoryProblem();
    });
}