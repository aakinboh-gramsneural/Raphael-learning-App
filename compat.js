// compat.js - Local progress tracking (replaces Azure Cosmos DB)
// Saves progress and achievements to localStorage. No cloud, no account.
(function() {
    'use strict';

    const KEY = 'raphael-progress';
    const ACH_KEY = 'raphael-achievements';

    function load(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // Storage full or unavailable - tracking is best-effort
        }
    }

    window.cosmosClient = {
        // Save a single progress event
        async saveProgress(activity, data) {
            const all = load(KEY, {});
            if (!all[activity]) all[activity] = [];
            all[activity].unshift({
                correct: !!data.correct,
                score: data.score || 0,
                timeSpent: data.timeSpent || 0,
                details: data.details || {},
                date: Date.now()
            });
            // Keep last 100 events per activity
            all[activity] = all[activity].slice(0, 100);
            save(KEY, all);
        },

        // Get recent progress events for an activity (newest first)
        async getProgress(activity) {
            const all = load(KEY, {});
            return all[activity] || [];
        },

        // Aggregate stats
        async getStats() {
            const all = load(KEY, {});
            let correctAnswers = 0;
            let total = 0;
            Object.values(all).forEach(events => {
                events.forEach(e => {
                    total++;
                    if (e.correct) correctAnswers++;
                });
            });
            return { correctAnswers, totalAttempts: total };
        },

        // Save an achievement (deduplicated by name)
        async saveAchievement(ach) {
            const list = load(ACH_KEY, []);
            if (list.some(a => a.name === ach.name)) return;
            list.push({
                name: ach.name,
                achievement: ach.name,
                description: ach.description || '',
                points: ach.points || 0,
                date: Date.now()
            });
            save(ACH_KEY, list);
        },

        // Synchronous achievements read
        getAchievements() {
            return load(ACH_KEY, []);
        },

        // Session tracking (used by nombres-quantites)
        async trackGameSession(activity, sessionData) {
            const sessions = load('raphael-sessions', []);
            sessions.unshift({ activity, data: sessionData, date: Date.now() });
            save('raphael-sessions', sessions.slice(0, 50));
        }
    };
})();
