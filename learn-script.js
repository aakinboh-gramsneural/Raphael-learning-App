// Now using Azure Neural Voices via azure-clean-client.js

// Speech synthesis using Azure Neural Voices
async function speak(text, pitch = 1.4, rate = 0.5) {
    try {
        // Use Azure Neural voices if available
        if (typeof azureCleanClient !== 'undefined' && azureCleanClient.isReady) {
            await azureCleanClient.speak(text, {
                voice: azureCleanClient.neuralVoices.child_friendly,
                contentType: 'instruction'
            });
        } else {
            // Fallback to web speech (should not happen with Azure setup)
            console.log('Azure Neural voices not available, using web speech fallback');
            const synth = window.speechSynthesis;
            synth.cancel();
            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'fr-FR';
                utterance.pitch = Math.min(2.0, pitch);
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

// DOM elements
const stepTitle = document.getElementById('step-title');
const stepContent = document.getElementById('step-content');
const visualArea = document.getElementById('visual-area');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const stepIndicator = document.getElementById('step-indicator');
const speechBubble = document.getElementById('speech-bubble');
const backBtn = document.getElementById('back-btn');

// Current step
let currentStep = 0;

// Lesson steps
const lessons = [
    {
        title: "Bienvenue! 🎉",
        content: "Salut! Aujourd'hui, on va apprendre les dizaines et les unités ensemble!",
        speech: "Salut! Aujourd'hui, on va apprendre les dizaines et les unités ensemble!",
        visual: () => {
            visualArea.innerHTML = '<div class="number-display-big">🎓</div>';
        }
    },
    {
        title: "C'est quoi une unité? 🤔",
        content: "Une unité, c'est un seul objet. Les unités vont de 1 à 9.",
        speech: "Une unité, c'est un seul objet. Les unités vont de 1 à 9.",
        visual: () => {
            visualArea.innerHTML = '<div class="interactive-counter"><div class="counter-display">5</div><div class="counter-blocks" id="unit-blocks"></div></div>';
            const container = document.getElementById('unit-blocks');
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    const block = document.createElement('div');
                    block.className = 'learn-block learn-block-one';
                    block.textContent = '1';
                    container.appendChild(block);
                }, i * 300);
            }
            setTimeout(() => {
                showSpeech("Compte avec moi: 1, 2, 3, 4, 5 unités!");
            }, 1800);
        }
    },
    {
        title: "Comptons jusqu'à 10! 🔢",
        content: "Quand on a 10 unités, on peut faire un groupe spécial!",
        speech: "Quand on a 10 unités, on peut faire un groupe spécial!",
        visual: () => {
            visualArea.innerHTML = '<div class="interactive-counter"><div class="counter-display">10</div><div class="counter-blocks" id="ten-blocks"></div></div>';
            const container = document.getElementById('ten-blocks');
            for (let i = 0; i < 10; i++) {
                setTimeout(() => {
                    const block = document.createElement('div');
                    block.className = 'learn-block learn-block-one';
                    block.textContent = '1';
                    container.appendChild(block);
                }, i * 250);
            }
            setTimeout(() => {
                showSpeech("Regarde! 10 petits blocs de 1!");
            }, 2800);
        }
    },
    {
        title: "La Dizaine Magique! ✨",
        content: "10 unités ensemble font 1 DIZAINE! C'est magique!",
        speech: "10 unités ensemble font 1 dizaine! C'est magique!",
        visual: () => {
            visualArea.innerHTML = '<div class="interactive-counter"><div class="counter-display">1 Dizaine = 10</div><div class="counter-blocks" id="magic-blocks"></div></div>';
            const container = document.getElementById('magic-blocks');
            
            // Show transformation
            setTimeout(() => {
                const block = document.createElement('div');
                block.className = 'learn-block learn-block-ten';
                block.textContent = '10';
                block.style.width = '120px';
                block.style.height = '120px';
                block.style.fontSize = '2.5em';
                container.appendChild(block);
                showSpeech("Pouf! 10 unités deviennent 1 grosse dizaine!");
            }, 500);
        }
    },
    {
        title: "Exemple: Le nombre 23 🎯",
        content: "Maintenant, regardons le nombre 23!",
        speech: "Maintenant, regardons le nombre 23!",
        visual: () => {
            visualArea.innerHTML = '<div class="number-display-big">23</div>';
            setTimeout(() => {
                showSpeech("23, c'est un nombre avec des dizaines ET des unités!");
            }, 1000);
        }
    },
    {
        title: "23 = 2 Dizaines + 3 Unités 🎨",
        content: "Le nombre 23, c'est 2 dizaines (20) plus 3 unités!",
        speech: "Le nombre 23, c'est 2 dizaines de 10, plus 3 unités!",
        visual: () => {
            visualArea.innerHTML = `
                <div class="blocks-display">
                    <div class="block-group">
                        <div class="block-group-title">Dizaines</div>
                        <div class="blocks-row" id="tens-area"></div>
                    </div>
                    <div class="block-group">
                        <div class="block-group-title">Unités</div>
                        <div class="blocks-row" id="ones-area"></div>
                    </div>
                </div>
            `;
            
            const tensArea = document.getElementById('tens-area');
            const onesArea = document.getElementById('ones-area');
            
            // Add 2 tens
            for (let i = 0; i < 2; i++) {
                setTimeout(() => {
                    const block = document.createElement('div');
                    block.className = 'learn-block learn-block-ten';
                    block.textContent = '10';
                    tensArea.appendChild(block);
                }, i * 400);
            }
            
            // Add 3 ones
            setTimeout(() => {
                for (let i = 0; i < 3; i++) {
                    setTimeout(() => {
                        const block = document.createElement('div');
                        block.className = 'learn-block learn-block-one';
                        block.textContent = '1';
                        onesArea.appendChild(block);
                    }, i * 400);
                }
            }, 1000);
            
            setTimeout(() => {
                showSpeech("2 dizaines de 10, plus 3 unités égale 23!");
            }, 2500);
        }
    },
    {
        title: "Le Calcul! 🧮",
        content: "2 dizaines = 2 × 10 = 20. Puis on ajoute 3 unités: 20 + 3 = 23!",
        speech: "2 fois 10 égale 20. Plus 3 égale 23! C'est facile!",
        visual: () => {
            visualArea.innerHTML = `
                <div class="equation">
                    2 × 10 = 20<br>
                    20 + 3 = 23<br>
                    ✓
                </div>
            `;
            setTimeout(() => {
                showSpeech("Maintenant tu sais tout! Tu es prêt pour le jeu!");
            }, 1000);
        }
    }
];

// Show speech bubble
function showSpeech(text) {
    speechBubble.textContent = text;
    speechBubble.classList.add('show');
    speak(text, 1, 0.7); // Slower, gentler
    
    setTimeout(() => {
        speechBubble.classList.remove('show');
    }, 4000);
}

// Load step
function loadStep(stepIndex) {
    const lesson = lessons[stepIndex];
    
    stepTitle.textContent = lesson.title;
    stepContent.textContent = lesson.content;
    visualArea.innerHTML = '';
    
    // Update navigation
    prevBtn.disabled = stepIndex === 0;
    nextBtn.textContent = stepIndex === lessons.length - 1 ? 'Jouer! 🎮' : 'Suivant ▶';
    stepIndicator.textContent = `Étape ${stepIndex + 1} / ${lessons.length}`;
    
    // Load visual
    setTimeout(() => {
        lesson.visual();
    }, 300);
    
    // Speak
    setTimeout(() => {
        speak(lesson.speech, 1, 0.7); // Slower, gentler
    }, 500);
}

// Navigation
prevBtn.addEventListener('click', () => {
    if (currentStep > 0) {
        currentStep--;
        loadStep(currentStep);
    }
});

nextBtn.addEventListener('click', () => {
    if (currentStep < lessons.length - 1) {
        currentStep++;
        loadStep(currentStep);
    } else {
        // Go back to game
        window.location.href = 'index.html';
    }
});

backBtn.addEventListener('click', () => {
    window.location.href = 'index.html';
});

// Load first step
loadStep(0);
