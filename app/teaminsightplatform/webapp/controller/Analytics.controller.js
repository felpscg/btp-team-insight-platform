sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/routing/History",
    "sap/m/MessageToast"
], function (Controller, JSONModel, History, MessageToast) {
    "use strict";

    const PROJECT_STATUS_MAP = {
        1: "Planejado",
        2: "Ativo",
        3: "Concluído",
        4: "Suspenso",
        5: "Cancelado"
    };

    const TASK_STATUS_MAP = {
        1: "Backlog",
        2: "A Fazer",
        3: "Em Andamento",
        4: "Em Revisão",
        5: "Bloqueado",
        6: "Concluído",
        7: "Cancelado"
    };

    const SKILL_CATEGORY_MAP = {
        HARD_SKILL: "Hard Skill",
        SOFT_SKILL: "Soft Skill",
        LANGUAGE: "Idioma",
        DOMAIN: "Domínio de Negócio"
    };

    return Controller.extend("com.teaminsightplatform.controller.Analytics", {

        onInit: function () {
            this._rawData = {
                projects: [],
                tasks: [],
                teams: [],
                checkins: [],
                goals: [],
                userSkills: [],
                techMetrics: []
            };

            const oAnalyticsModel = new JSONModel({
                filters: {
                    projectId: "ALL",
                    techProjectId: "ALL",
                    techPeriod: "LATEST",
                    teamId: "ALL",
                    skillUserId: "ALL",
                    skillCategory: "ALL"
                },
                projectOptions: [{ ID: "ALL", label: "Todos os Projetos" }],
                techPeriodOptions: [
                    { key: "LATEST", text: "Última Medição por Projeto" },
                    { key: "ALL", text: "Todos os Períodos" }
                ],
                teamOptions: [{ ID: "ALL", name: "Todas as Equipes" }],
                userOptions: [{ ID: "ALL", name: "Todos os Colaboradores" }],
                consolidated: {
                    totalProjects: 0,
                    activeProjects: 0,
                    onTimeRate: 0,
                    avgLeadTimeDays: "0.0",
                    activeTeams: 0,
                    avgMood: "0.0",
                    avgGoalsPct: 0,
                    evolvedSkillsCount: 0,
                    totalSkillsCount: 0,
                    skillEvolutionRate: 0,
                    projectsByStatus: [],
                    tasksByStatus: []
                },
                projectsTab: {
                    totalTasks: 0,
                    completedTasks: 0,
                    onTimePct: 0,
                    avgLeadTimeDays: "0.0",
                    delayedOrBlocked: 0,
                    monthlyDeliveries: []
                },
                technicalTab: {
                    testCoveragePct: 0,
                    testCoverageTarget: 80,
                    testCoverageState: "None",
                    buildOnTimePct: 0,
                    buildTargetPct: 85,
                    buildState: "None",
                    stabilityPct: 0,
                    stabilityState: "None",
                    rows: []
                },
                teamsTab: {
                    activeTeams: 0,
                    totalMembers: 0,
                    avgMood: "0.0",
                    achievedPct: 0,
                    goalsChart: []
                },
                skillsTab: {
                    rows: []
                }
            });

            oAnalyticsModel.setSizeLimit(1000);
            this.getView().setModel(oAnalyticsModel, "analytics");
            this._configureVizFrames();

            const oODataModel = this.getOwnerComponent().getModel();
            if (oODataModel && oODataModel.metadataLoaded) {
                oODataModel.metadataLoaded().then(() => {
                    this._loadAllData(false);
                });
            } else {
                this._loadAllData(false);
            }
        },

        onNavBack: function () {
            const sPreviousHash = History.getInstance().getPreviousHash();
            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getOwnerComponent().getRouter().navTo("RouteMain", {}, true);
            }
        },

        onRefresh: function () {
            this._loadAllData(true);
        },

        onTabSelect: function () {
            const oModel = this.getView().getModel("analytics");
            if (oModel) {
                oModel.refresh(true);
            }
        },

        _configureVizFrames: function () {
            const aVizIds = [
                "vizConsolidatedProjects",
                "vizConsolidatedTasks",
                "vizMonthlyDeliveries",
                "vizTeamGoals"
            ];

            aVizIds.forEach((sId) => {
                const oViz = this.byId(sId);
                if (oViz) {
                    oViz.setVizProperties({
                        title: { visible: false },
                        plotArea: {
                            dataLabel: { visible: true }
                        },
                        legend: {
                            visible: true
                        }
                    });
                }
            });
        },

        _readEntitySet: function (sPath, sExpand) {
            const oModel = this.getOwnerComponent().getModel();
            const mParams = sExpand ? { "$expand": sExpand } : {};

            return new Promise((resolve, reject) => {
                oModel.read(sPath, {
                    urlParameters: mParams,
                    success: (oData) => resolve(oData.results || oData || []),
                    error: (oErr) => reject(oErr)
                });
            });
        },

        _loadAllData: async function (bShowToast) {
            this.getView().setBusy(true);
            try {
                const aRequests = [
                    { key: "projects", label: "Projects", promise: this._readEntitySet("/Projects", "owner,team") },
                    { key: "tasks", label: "Tasks", promise: this._readEntitySet("/Tasks", "project,assignedTo") },
                    { key: "teams", label: "Teams", promise: this._readEntitySet("/Teams", "area,leader,members") },
                    { key: "checkins", label: "TeamCheckins", promise: this._readEntitySet("/TeamCheckins", "team,user") },
                    { key: "goals", label: "TeamGoals", promise: this._readEntitySet("/TeamGoals", "team") },
                    { key: "userSkills", label: "UserSkills", promise: this._readEntitySet("/UserSkills", "user,skill") },
                    { key: "techMetrics", label: "TechnicalMetrics", promise: this._readEntitySet("/TechnicalMetrics", "project") }
                ];

                const aResults = await Promise.allSettled(aRequests.map((r) => r.promise));
                const aFailedEntities = [];

                aResults.forEach((oRes, idx) => {
                    const oReq = aRequests[idx];
                    if (oRes.status === "fulfilled") {
                        this._rawData[oReq.key] = oRes.value;
                    } else {
                        this._rawData[oReq.key] = [];
                        aFailedEntities.push(oReq.label);
                        console.error(`[Analytics] Falha ao carregar /${oReq.label}:`, oRes.reason);
                    }
                });

                this._buildFilterOptions();
                this._recalculateAll();

                const oModel = this.getView().getModel("analytics");
                oModel.refresh(true);

                if (aFailedEntities.length > 0) {
                    MessageToast.show(`Aviso: falha ao carregar ${aFailedEntities.join(", ")}. Veja o console.`);
                } else if (bShowToast) {
                    MessageToast.show("Indicadores atualizados com sucesso.");
                }
            } finally {
                this.getView().setBusy(false);
            }
        },

        _buildFilterOptions: function () {
            const oModel = this.getView().getModel("analytics");
            const { projects, teams, userSkills, techMetrics } = this._rawData;

            const aProjectOptions = [{ ID: "ALL", label: "Todos os Projetos" }].concat(
                projects.map((p) => ({
                    ID: p.ID,
                    label: p.code ? `${p.code} - ${p.name}` : p.name
                }))
            );

            const aTeamOptions = [{ ID: "ALL", name: "Todas as Equipes" }].concat(
                teams.map((t) => ({ ID: t.ID, name: t.name }))
            );

            const mUsers = new Map();
            userSkills.forEach((us) => {
                if (us.user && us.user.ID) {
                    mUsers.set(us.user.ID, us.user.name);
                }
            });
            const aUserOptions = [{ ID: "ALL", name: "Todos os Colaboradores" }].concat(
                Array.from(mUsers.entries()).map(([ID, name]) => ({ ID, name }))
            );

            const aPeriods = Array.from(new Set(techMetrics.map((m) => m.referencePeriod).filter(Boolean)));
            const aTechPeriodOptions = [
                { key: "LATEST", text: "Última Medição por Projeto" },
                { key: "ALL", text: "Todos os Períodos" }
            ].concat(aPeriods.map((sP) => ({ key: sP, text: sP })));

            oModel.setProperty("/projectOptions", aProjectOptions);
            oModel.setProperty("/teamOptions", aTeamOptions);
            oModel.setProperty("/userOptions", aUserOptions);
            oModel.setProperty("/techPeriodOptions", aTechPeriodOptions);
        },

        _recalculateAll: function () {
            this._updateProjectsTab();
            this._updateTechnicalTab();
            this._updateTeamsTab();
            this._updateSkillsTab();
            this._updateConsolidatedTab();
        },

        onProjectFilterChange: function () {
            this._updateProjectsTab();
            this.getView().getModel("analytics").refresh(true);
        },

        onTechFilterChange: function () {
            this._updateTechnicalTab();
            this.getView().getModel("analytics").refresh(true);
        },

        onTeamFilterChange: function () {
            this._updateTeamsTab();
            this.getView().getModel("analytics").refresh(true);
        },

        onSkillFilterChange: function () {
            this._updateSkillsTab();
            this.getView().getModel("analytics").refresh(true);
        },

        /* ========================================================= */
        /* CÁLCULOS ABA 2: PROJETOS & PRAZOS (RF03 / RF05)           */
        /* ========================================================= */
        _updateProjectsTab: function () {
            const oModel = this.getView().getModel("analytics");
            const sProjectId = oModel.getProperty("/filters/projectId");
            const aTasks = this._rawData.tasks.filter((t) =>
                sProjectId === "ALL" || t.project_ID === sProjectId
            );

            const aCompleted = aTasks.filter((t) => Number(t.status) === 6);
            let iOnTime = 0;
            let fTotalLeadDays = 0;
            let iLeadSamples = 0;
            const mMonthly = {};

            aCompleted.forEach((t) => {
                const dEnd = t.completedAt ? new Date(t.completedAt) : (t.modifiedAt ? new Date(t.modifiedAt) : null);
                const dStart = t.startedAt ? new Date(t.startedAt) : (t.createdAt ? new Date(t.createdAt) : null);
                const dDue = t.dueDate ? new Date(t.dueDate) : null;

                const bOnTime = !dDue || !dEnd || dEnd <= dDue;
                if (bOnTime) {
                    iOnTime++;
                }

                if (dStart && dEnd && dEnd >= dStart) {
                    const fDays = (dEnd - dStart) / (1000 * 60 * 60 * 24);
                    fTotalLeadDays += fDays;
                    iLeadSamples++;
                }

                if (dEnd && !isNaN(dEnd.getTime())) {
                    const sMonthKey = `${dEnd.getFullYear()}-${String(dEnd.getMonth() + 1).padStart(2, "0")}`;
                    if (!mMonthly[sMonthKey]) {
                        mMonthly[sMonthKey] = { month: sMonthKey, onTime: 0, late: 0 };
                    }
                    if (bOnTime) {
                        mMonthly[sMonthKey].onTime++;
                    } else {
                        mMonthly[sMonthKey].late++;
                    }
                }
            });

            const now = new Date();
            const iDelayedOrBlocked = aTasks.filter((t) => {
                const iStatus = Number(t.status);
                if (iStatus === 5) return true;
                if (iStatus !== 6 && iStatus !== 7 && t.dueDate) {
                    return new Date(t.dueDate) < now;
                }
                return false;
            }).length;

            const aMonthlyDeliveries = Object.keys(mMonthly)
                .sort()
                .map((k) => mMonthly[k]);

            oModel.setProperty("/projectsTab", {
                totalTasks: aTasks.length,
                completedTasks: aCompleted.length,
                onTimePct: aCompleted.length ? Math.round((iOnTime / aCompleted.length) * 100) : 100,
                avgLeadTimeDays: iLeadSamples ? (fTotalLeadDays / iLeadSamples).toFixed(1) : "0.0",
                delayedOrBlocked: iDelayedOrBlocked,
                monthlyDeliveries: aMonthlyDeliveries
            });
        },

        /* ========================================================= */
        /* CÁLCULOS ABA 3: DESEMPENHO TÉCNICO (RF04)                 */
        /* ========================================================= */
        _updateTechnicalTab: function () {
            const oModel = this.getView().getModel("analytics");
            const sProjectId = oModel.getProperty("/filters/techProjectId");
            const sPeriod = oModel.getProperty("/filters/techPeriod");

            let aFiltered = this._rawData.techMetrics.filter((m) =>
                sProjectId === "ALL" || m.project_ID === sProjectId
            );

            if (sPeriod === "LATEST") {
                const mLatestByProject = {};
                aFiltered.forEach((m) => {
                    const sExistingDate = mLatestByProject[m.project_ID]?.periodDate || "";
                    if (!mLatestByProject[m.project_ID] || (m.periodDate || "") >= sExistingDate) {
                        mLatestByProject[m.project_ID] = m;
                    }
                });
                aFiltered = Object.values(mLatestByProject);
            } else if (sPeriod !== "ALL") {
                aFiltered = aFiltered.filter((m) => m.referencePeriod === sPeriod);
            }

            const n = aFiltered.length;
            const avg = (fn) => n ? Number((aFiltered.reduce((acc, item) => acc + Number(fn(item) || 0), 0) / n).toFixed(1)) : 0;

            const fCov = avg((m) => m.testCoveragePct);
            const fCovTarget = avg((m) => m.testCoverageTarget || 80);
            const fBuild = avg((m) => m.buildOnTimePct);
            const fBuildTarget = avg((m) => m.buildTargetPct || 85);
            const fStab = avg((m) => m.stabilityPct);

            const aRows = aFiltered.map((m) => ({
                projectName: m.project ? m.project.name : "-",
                projectCode: m.project ? (m.project.code || "") : "",
                referencePeriod: m.referencePeriod,
                testCoveragePct: Number(m.testCoveragePct || 0),
                testCoverageTarget: Number(m.testCoverageTarget || 80),
                buildOnTimePct: Number(m.buildOnTimePct || 0),
                buildTargetPct: Number(m.buildTargetPct || 85),
                stabilityPct: Number(m.stabilityPct || 0),
                prodDefectsCount: Number(m.prodDefectsCount || 0),
                prodDefectsMax: Number(m.prodDefectsMax || 5),
                avgBuildMinutes: Number(m.avgBuildMinutes || 0),
                maxBuildMinutes: Number(m.maxBuildMinutes || 5)
            }));

            oModel.setProperty("/technicalTab", {
                testCoveragePct: fCov,
                testCoverageTarget: fCovTarget,
                testCoverageState: fCov >= fCovTarget ? "Success" : "Warning",
                buildOnTimePct: fBuild,
                buildTargetPct: fBuildTarget,
                buildState: fBuild >= fBuildTarget ? "Success" : "Warning",
                stabilityPct: fStab,
                stabilityState: fStab >= 90 ? "Success" : "Warning",
                rows: aRows
            });
        },

        /* ========================================================= */
        /* CÁLCULOS ABA 4: EQUIPES & METAS (RF06 / RF09)             */
        /* ========================================================= */
        _updateTeamsTab: function () {
            const oModel = this.getView().getModel("analytics");
            const sTeamId = oModel.getProperty("/filters/teamId");

            const aTeams = this._rawData.teams.filter((t) =>
                sTeamId === "ALL" || t.ID === sTeamId
            );
            const aActiveTeams = aTeams.filter((t) => t.isActive !== false);

            let iMembers = 0;
            aActiveTeams.forEach((t) => {
                const aMembers = (t.members && t.members.results) ? t.members.results : (t.members || []);
                iMembers += aMembers.filter((m) => !m.leftAt).length;
            });

            const aCheckins = this._rawData.checkins.filter((c) =>
                sTeamId === "ALL" || c.team_ID === sTeamId
            );
            const fAvgMood = aCheckins.length
                ? (aCheckins.reduce((acc, c) => acc + Number(c.mood || 0), 0) / aCheckins.length).toFixed(1)
                : "0.0";

            const aGoals = this._rawData.goals
                .filter((g) => sTeamId === "ALL" || g.team_ID === sTeamId)
                .sort((a, b) => (a.periodDate || "").localeCompare(b.periodDate || ""));

            const iTotalTarget = aGoals.reduce((acc, g) => acc + Number(g.targetDeliveries || 0), 0);
            const iTotalActual = aGoals.reduce((acc, g) => acc + Number(g.actualDeliveries || 0), 0);
            const iAchievedPct = iTotalTarget ? Math.round((iTotalActual / iTotalTarget) * 100) : 0;

            const aGoalsChart = aGoals.map((g) => ({
                periodLabel: sTeamId === "ALL" && g.team ? `${g.period} (${g.team.name})` : g.period,
                targetDeliveries: Number(g.targetDeliveries || 0),
                actualDeliveries: Number(g.actualDeliveries || 0)
            }));

            oModel.setProperty("/teamsTab", {
                activeTeams: aActiveTeams.length,
                totalMembers: iMembers,
                avgMood: fAvgMood,
                achievedPct: iAchievedPct,
                goalsChart: aGoalsChart
            });
        },

        /* ========================================================= */
        /* CÁLCULOS ABA 5: COMPETÊNCIAS & PDI (RF07)                 */
        /* ========================================================= */
        _updateSkillsTab: function () {
            const oModel = this.getView().getModel("analytics");
            const sUserId = oModel.getProperty("/filters/skillUserId") || "ALL";
            const sCategory = oModel.getProperty("/filters/skillCategory") || "ALL";

            const aFiltered = this._rawData.userSkills.filter((us) => {
                const bUser = sUserId === "ALL" || us.user_ID === sUserId;
                const sSkillCat = us.skill ? us.skill.category : "";
                const bCat = sCategory === "ALL" || sSkillCat === sCategory;
                return bUser && bCat;
            });

            const aRows = aFiltered.map((us) => {
                const iCurr = Number(us.proficiency || 0);
                const iPrev = us.previousProficiency !== null && us.previousProficiency !== undefined
                    ? Number(us.previousProficiency)
                    : iCurr;
                const iDiff = iCurr - iPrev;

                let sDeltaText = "Estável (0)";
                let sDeltaState = "None";
                let sDeltaIcon = "sap-icon://less";

                if (iDiff > 0) {
                    sDeltaText = `+${iDiff} pts`;
                    sDeltaState = "Success";
                    sDeltaIcon = "sap-icon://trend-up";
                } else if (iDiff < 0) {
                    sDeltaText = `${iDiff} pts`;
                    sDeltaState = "Error";
                    sDeltaIcon = "sap-icon://trend-down";
                }

                return {
                    userName: us.user ? us.user.name : "-",
                    skillName: us.skill ? us.skill.name : "-",
                    categoryLabel: us.skill ? (SKILL_CATEGORY_MAP[us.skill.category] || us.skill.category) : "-",
                    previousProficiency: iPrev,
                    proficiency: iCurr,
                    deltaText: sDeltaText,
                    deltaState: sDeltaState,
                    deltaIcon: sDeltaIcon,
                    lastUpdated: us.lastUpdated || "-"
                };
            });

            oModel.setProperty("/skillsTab/rows", aRows);
        },

        /* ========================================================= */
        /* CÁLCULOS ABA 1: VISÃO CONSOLIDADA (RF18)                  */
        /* ========================================================= */
        _updateConsolidatedTab: function () {
            const oModel = this.getView().getModel("analytics");
            const { projects, tasks, userSkills } = this._rawData;

            const iActiveProjects = projects.filter((p) => Number(p.status) === 2).length;

            const mProjStatus = {};
            projects.forEach((p) => {
                const sLabel = PROJECT_STATUS_MAP[p.status] || "Outro";
                mProjStatus[sLabel] = (mProjStatus[sLabel] || 0) + 1;
            });
            const aProjectsByStatus = Object.entries(mProjStatus).map(([status, count]) => ({ status, count }));

            const mTaskStatus = {};
            tasks.forEach((t) => {
                const sLabel = TASK_STATUS_MAP[t.status] || "Outro";
                mTaskStatus[sLabel] = (mTaskStatus[sLabel] || 0) + 1;
            });
            const aTasksByStatus = Object.entries(mTaskStatus).map(([status, count]) => ({ status, count }));

            const iTotalSkills = userSkills.length;
            const iEvolved = userSkills.filter((us) =>
                us.previousProficiency !== null &&
                us.previousProficiency !== undefined &&
                Number(us.proficiency) > Number(us.previousProficiency)
            ).length;

            oModel.setProperty("/consolidated", {
                totalProjects: projects.length,
                activeProjects: iActiveProjects,
                onTimeRate: oModel.getProperty("/projectsTab/onTimePct") || 0,
                avgLeadTimeDays: oModel.getProperty("/projectsTab/avgLeadTimeDays") || "0.0",
                activeTeams: oModel.getProperty("/teamsTab/activeTeams") || 0,
                avgMood: oModel.getProperty("/teamsTab/avgMood") || "0.0",
                avgGoalsPct: oModel.getProperty("/teamsTab/achievedPct") || 0,
                evolvedSkillsCount: iEvolved,
                totalSkillsCount: iTotalSkills,
                skillEvolutionRate: iTotalSkills ? Math.round((iEvolved / iTotalSkills) * 100) : 0,
                projectsByStatus: aProjectsByStatus,
                tasksByStatus: aTasksByStatus
            });
        }
    });
});