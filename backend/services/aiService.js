const Task = require('../models/Task');
const User = require('../models/User');
const dayjs = require('dayjs');

/**
 * Service pour l'affectation Automatisée (IA).
 * Effectue une analyse plus profonde incluant l'historique et la compatibilité sémantique.
 */
const aiService = {
    async findBestCandidatesIA(taskId) {
        const task = await Task.findById(taskId).populate('assignedTo');
        if (!task) throw new Error('Task not found');

        const candidates = await User.find({ role: 'user', active: { $ne: false } });
        const scoredCandidates = [];
        const stats = { total: candidates.length, rejectedSpecialty: 0, rejectedGrade: 0, rejectedOverlap: 0 };

        for (const user of candidates) {
            console.log(`AI Check: ${user.username} | Specs: ${user.specialites} | Grade: ${user.grade}`);

            // 1. Filtres Stricts (Spécialité, Grade, Chevauchement)
            if (task.specialites.length > 0) {
                const userSpecs = (user.specialites || []).map(s => s.toLowerCase());
                const reqSpecs = (task.specialites || []).map(s => s.toLowerCase());
                if (!reqSpecs.some(s => userSpecs.includes(s))) {
                    stats.rejectedSpecialty++;
                    continue;
                }
            }
            if (task.grades.length > 0) {
                if (!task.grades.includes(user.grade)) {
                    stats.rejectedGrade++;
                    continue;
                }
            }

            const isOverlap = await this.checkOverlap(user._id, task.startDate, task.endDate);
            if (isOverlap) {
                stats.rejectedOverlap++;
                continue;
            }

            let score = 50; // Score de base
            let reasons = [];

            // ... (rest of logic)
            // Note: I'm keeping the scoring logic the same, just adding diagnostics for the 'continue' cases.
            // (Previous turn truncated the middle, I'll restore it properly)
            const userHistory = await Task.find({
                assignedTo: user._id,
                taskStatus: { $in: ['acceptée', 'terminée'] }
            });

            const sameDirectionCount = userHistory.filter(t => t.direction === task.direction).length;
            if (sameDirectionCount > 0) {
                score -= sameDirectionCount * 10;
                reasons.push(`Déjà affecté à la ligne ${task.direction} (${sameDirectionCount} fois)`);
            }

            const taskKeywords = task.taskName.toLowerCase().split(' ');
            let sameSubjectFound = false;
            userHistory.forEach(pastTask => {
                if (taskKeywords.some(kw => pastTask.taskName.toLowerCase().includes(kw) && kw.length > 3)) {
                    sameSubjectFound = true;
                }
            });
            if (sameSubjectFound) {
                score -= 20;
                reasons.push("Historique sur sujet similaire détecté");
            }

            let matchCount = 0;
            const descriptors = (task.description + ' ' + task.taskName).toLowerCase();
            [...(user.diplomes || []), ...(user.formations || [])].forEach(keyword => {
                if (descriptors.includes(keyword.toLowerCase())) {
                    matchCount++;
                }
            });

            if (matchCount > 0) {
                score += matchCount * 15;
                reasons.push(`Forte compatibilité profil (${matchCount} mots-clés correspondants)`);
            }

            const remuneratedCount = await Task.countDocuments({
                assignedTo: user._id,
                remuneration: true,
                taskStatus: { $ne: 'refusée' }
            });
            score -= remuneratedCount * 5;

            scoredCandidates.push({
                user,
                score,
                reasons: reasons.length > 0 ? reasons.join('. ') : "Profil compatible."
            });
        }

        if (scoredCandidates.length === 0) {
            return {
                users: [],
                justification: `Diagnostic IA : Aucun candidat idéal identifié sur ${stats.total} auditeurs. Raisons de rejet : Spécialité (${stats.rejectedSpecialty}), Grade (${stats.rejectedGrade}), Chevauchement de dates (${stats.rejectedOverlap}).`
            };
        }

        // Tri par score décroissant
        scoredCandidates.sort((a, b) => b.score - a.score);

        const selection = scoredCandidates.slice(0, task.places || 1);

        return {
            users: selection.map(s => s.user),
            justification: "Analyse IA : " + selection.map(s => `${s.user.username} (${s.reasons})`).join(' | ')
        };
    },

    async checkOverlap(userId, startDate, endDate) {
        console.log(`[CheckOverlap] Checking user ${userId} for dates ${startDate} - ${endDate}`);
        const exists = await Task.exists({
            assignedTo: userId,
            taskStatus: { $in: ['distribuée', 'acceptée', 'en délégation'] },
            $or: [
                { startDate: { $lt: endDate }, endDate: { $gt: startDate } }
            ]
        });
        console.log(`[CheckOverlap] Result for ${userId}: ${exists ? 'OVERLAP' : 'FREE'}`);
        return exists;
    }
};

module.exports = aiService;
