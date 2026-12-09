// Tirs au But - Multiplications (CE1) - FC Barcelona themed
// Tables 2, 5, 10, 3, 4 - 10 tirs par match

(function() {
    'use strict';

    // ---- Speech (browser built-in) ----
    let frenchVoice = null;
    function loadVoice() {
        const voices = window.speechSynthesis.getVoices();
        frenchVoice = voices.find(v => v.lang === 'fr-FR') || null;
    }
    if (window.speechSynthesis) {
        loadVoice();
        window.speechSynthesis.onvoiceschanged = loadVoice;
    }

    function speak(text) {
        try {
            const synth = window.speechSynthesis;
            if (!synth) return;
            synth.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'fr-FR';
            u.pitch = 1.2;
            u.rate = 0.6;
            u.volume = 0.9;
            if (frenchVoice) u.voice = frenchVoice;
            synth.speak(u);
        } catch (e) { /* speech unavailable */ }
    }

    // ---- Game state ----
    const TABLES = [2, 5, 10, 3, 4];
    const QUESTIONS_PER_MATCH = 10;

    let currentTable = null;
    let questions = [];
    let questionIndex = 0;
    let goals = 0;
    let streak = 0;
    let locked = false;

    // ---- DOM ----
    const el = id => document.getElementById(id);
    const questionEl = el('question');
    const commentaryEl = el('commentary');
    const goalsEl = el('goals');
    const progressEl = el('progress-fill');
    const tableTitleEl = el('table-title');
    const ballEl = el('ball');
    const keeperEl = el('keeper');
    const stadiumEl = document.querySelector('.stadium');
    const answerBtns = [el('ans0'), el('ans1'), el('ans2')];

    // ---- Questions ----
    function buildQuestions(table) {
        const qs = [];
        const used = new Set();
        while (qs.length < QUESTIONS_PER_MATCH) {
            const b = 1 + Math.floor(Math.random() * 10);
            const key = b;
            if (used.has(key)) continue;
            used.add(key);
            qs.push({ a: table, b: b, answer: table * b });
        }
        return qs;
    }

    function makeChoices(q) {
        const correct = q.answer;
        const choices = new Set([correct]);
        while (choices.size < 3) {
            // plausible wrong answers: off by one table row or off by table
            let wrong;
            const r = Math.random();
            if (r < 0.4 && correct - q.a > 0) wrong = correct - q.a;
            else if (r < 0.7) wrong = correct + q.a;
            else wrong = correct + 1 + Math.floor(Math.random() * 3);
            if (wrong !== correct && wrong > 0) choices.add(wrong);
        }
        return Array.from(choices).sort(() => Math.random() - 0.5);
    }

    // ---- Flow ----
    function startMatch(table) {
        currentTable = table;
        questions = buildQuestions(table);
        questionIndex = 0;
        goals = 0;
        streak = 0;
        goalsEl.textContent = '0';
        tableTitleEl.textContent = 'Table de ' + table;
        document.querySelectorAll('.table-btn').forEach(b =>
            b.classList.toggle('selected', Number(b.dataset.table) === table));
        commentaryEl.textContent = 'Coup d\'envoi! La table de ' + table + ', c\'est parti! ⚽';
        speak('Coup d\'envoi! La table de ' + table + '. C\'est parti!');
        nextQuestion();
    }

    function nextQuestion() {
        locked = false;
        answerBtns.forEach(b => { b.className = 'answer-btn'; b.disabled = false; });
        ballEl.className = 'ball';
        keeperEl.className = 'goalkeeper';

        if (questionIndex >= questions.length) {
            endMatch();
            return;
        }

        const q = questions[questionIndex];
        const choices = makeChoices(q);
        questionEl.textContent = q.a + ' × ' + q.b + ' = ?';
        answerBtns.forEach((btn, i) => {
            btn.textContent = choices[i];
            btn.dataset.correct = choices[i] === q.answer ? '1' : '0';
        });
        progressEl.style.width = (questionIndex / questions.length * 100) + '%';
        speak(q.a + ' fois ' + q.b + ', ça fait combien?');
    }

    function onAnswer(btn) {
        if (locked) return;
        locked = true;
        answerBtns.forEach(b => b.disabled = true);
        const q = questions[questionIndex];
        const isCorrect = btn.dataset.correct === '1';

        if (isCorrect) {
            goals++;
            streak++;
            goalsEl.textContent = goals;
            btn.classList.add('correct');
            // Goal!
            ballEl.classList.add('shoot');
            stadiumEl.classList.add('goal-celebration');
            setTimeout(() => stadiumEl.classList.remove('goal-celebration'), 2000);

            const phrases = streak >= 3 ?
                ['Un triplé! Incroyable, Raphael!'] :
                ['GOOOAL! Quel tir!', 'Mais c\'est Lamine Yamal!', 'But magnifique! Visca el Barça!', 'Pénéty réussi! Bravo!'];
            const msg = phrases[Math.floor(Math.random() * phrases.length)];
            commentaryEl.textContent = '⚽ ' + msg;
            speak('But! ' + q.a + ' fois ' + q.b + ' égale ' + q.answer);
        } else {
            streak = 0;
            btn.classList.add('wrong');
            // Keeper save
            const side = Math.random() < 0.5 ? 'save-left' : 'save-right';
            ballEl.classList.add(side);
            keeperEl.classList.add(side === 'save-left' ? 'dive-left' : 'dive-right');
            // highlight correct answer
            answerBtns.forEach(b => { if (b.dataset.correct === '1') b.classList.add('correct'); });
            commentaryEl.textContent = '🧤 Arrêt du gardien! ' + q.a + ' × ' + q.b + ' = ' + q.answer + '. Allez, la revanche!';
            speak('Raté. ' + q.a + ' fois ' + q.b + ' égale ' + q.answer + '. Essaie encore!');
        }

        // Track locally
        if (window.cosmosClient) {
            cosmosClient.saveProgress('multiplications', {
                score: isCorrect ? 10 : 0,
                correct: isCorrect,
                attempts: 1,
                details: { table: currentTable, question: q.a + 'x' + q.b, answer: q.answer }
            });
        }

        setTimeout(() => {
            questionIndex++;
            nextQuestion();
        }, isCorrect ? 1800 : 3000);
    }

    function endMatch() {
        progressEl.style.width = '100%';
        const perfect = goals === questions.length;
        let msg;
        if (perfect) {
            msg = '🏆 MATCH PARFAIT! ' + goals + ' buts sur ' + questions.length + '! Tu es le champion, Raphael! Visca!';
            ballEl.classList.add('shoot');
        } else if (goals >= questions.length * 0.7) {
            msg = '👏 Belle victoire! ' + goals + ' buts sur ' + questions.length + '! Comme le Barça!';
        } else if (goals >= questions.length * 0.5) {
            msg = '👍 Match nul! ' + goals + ' buts sur ' + questions.length + '. Entraîne-toi encore!';
        } else {
            msg = '💪 Défaite... ' + goals + ' buts sur ' + questions.length + '. Les grands champions s\'entraînent! Choisis une autre table!';
        }
        commentaryEl.textContent = msg;
        speak(perfect ? 'Match parfait! Tu es le champion!' :
              goals >= questions.length * 0.5 ? 'Belle victoire!' : 'Continue à t\'entraîner!');

        if (window.cosmosClient) {
            cosmosClient.trackGameSession('multiplications', {
                table: currentTable,
                goals: goals,
                totalQuestions: questions.length,
                correct: goals
            });
        }
    }

    // ---- Wire up ----
    document.querySelectorAll('.table-btn').forEach(btn => {
        btn.addEventListener('click', () => startMatch(Number(btn.dataset.table)));
    });
    answerBtns.forEach(btn => btn.addEventListener('click', () => onAnswer(btn)));
})();
