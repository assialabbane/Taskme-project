const Task = require('../models/Task');
const User = require('../models/User');

/**
 * Service pour l'aide à la sélection des auditeurs.
 * Utilise un algorithme basé sur les compétences, l'équité et l'historique.
 */
const selectionService = {
    async findBestAuditors(taskId) {
        const task = await Task.findById(taskId);
        if (!task) throw new Error('Task not found');

        const requiredSpecialties = task.specialites || [];
        const allowedGrades = task.grades || [];
        const requiredPlaces = task.places || 1;

        // Récupérer les candidats potentiels (auditeurs uniquement)
        const candidates = await User.find({ role: 'user', active: { $ne: false } });

        const scoredCandidates = [];
        const stats = { total: candidates.length, rejectedSpecialty: 0, rejectedGrade: 0, rejectedOverlap: 0 };

        for (const user of candidates) {
            // 1. Spécialité
            if (requiredSpecialties.length > 0) {
                const userSpecs = (user.specialites || []).map(s => s.toLowerCase());
                const reqSpecs = requiredSpecialties.map(s => s.toLowerCase());
                const hasSpecialty = reqSpecs.some(s => userSpecs.includes(s));
                if (!hasSpecialty) {
                    stats.rejectedSpecialty++;
                    continue;
                }
            }

            // 2. Grade
            if (allowedGrades.length > 0) {
                if (!allowedGrades.includes(user.grade)) {
                    stats.rejectedGrade++;
                    continue;
                }
            }

            // 3. Disponibilité
            const isOverlap = await this.checkOverlap(user._id, task.startDate, task.endDate);
            if (isOverlap) {
                stats.rejectedOverlap++;
                continue;
            }

            // 4. Équité Rémunération
            const remuneratedCount = await Task.countDocuments({
                assignedTo: user._id,
                remuneration: true,
                taskStatus: { $ne: 'refusée' }
            });
            const equityScore = (100 - (remuneratedCount * 20));

            // 5. Tour de rôle / Ancienneté
            const seniorityYears = user.anciennete ?
                (new Date() - new Date(user.anciennete)) / (1000 * 60 * 60 * 24 * 365.25) : 0;
            const seniorityScore = seniorityYears * 5;

            // 6. Profil Match
            let profileBonus = 0;
            const profileKeywords = [...(user.diplomes || []), ...(user.formations || [])];
            profileKeywords.forEach(kw => {
                if (task.description && task.description.toLowerCase().includes(kw.toLowerCase())) {
                    profileBonus += 5;
                }
            });

            const finalScore = equityScore + seniorityScore + profileBonus;
            scoredCandidates.push({
                user,
                score: finalScore,
                justification: `Score: ${finalScore.toFixed(0)} [Éq: ${equityScore}, Anc: +${seniorityScore.toFixed(0)}, Prof: +${profileBonus}]`
            });
        }

        if (scoredCandidates.length === 0) {
            return {
                users: [],
                justification: `Aucun candidat trouvé sur les ${stats.total} auditeurs analysés. Motifs d'exclusion : Spécialité (${stats.rejectedSpecialty}), Grade (${stats.rejectedGrade}), Conflit de calendrier (${stats.rejectedOverlap}).`
            };
        }

        scoredCandidates.sort((a, b) => b.score - a.score);
        const bestChoices = scoredCandidates.slice(0, requiredPlaces);

        const globalJustification = bestChoices.length > 1
            ? `Sélection de ${bestChoices.length} auditeurs. Rapports: ` + bestChoices.map(c => `${c.user.username}(${c.justification})`).join(' ; ')
            : bestChoices[0].justification;

        return {
            users: bestChoices.map(c => c.user),
            justification: globalJustification
        };
    },

    async checkOverlap(userId, startDate, endDate) {
        const conflictingTask = await Task.findOne({
            assignedTo: userId,
            taskStatus: { $in: ['distribuée', 'acceptée', 'en délégation'] },
            $or: [
                { startDate: { $lt: endDate }, endDate: { $gt: startDate } }
            ]
        });
        return !!conflictingTask;
    }
};

module.exports = selectionService;
