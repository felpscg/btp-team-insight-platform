using teaminsight from '../db/schema'; // Importando o namespace unificado

service MainService {
    
function getEnumsConfig() returns String;
    // ==========================
    // PESSOAS E HIERARQUIA
    // ==========================
    entity Users             as projection on teaminsight.Users;
    entity Roles             as projection on teaminsight.Roles;
    entity Seniorities       as projection on teaminsight.Seniorities;

    // ==========================
    // TIMES E PROJETOS
    // ==========================
    entity AreaTeams         as projection on teaminsight.AreaTeams;
    entity Teams             as projection on teaminsight.Teams;
    entity TeamMembers       as projection on teaminsight.TeamMembers;
    entity Projects          as projection on teaminsight.Projects;
    entity Allocations       as projection on teaminsight.Allocations;

    // ==========================
    // HABILIDADES
    // ==========================
    entity Skills            as projection on teaminsight.Skills;
    entity UserSkills        as projection on teaminsight.UserSkills;

    // ==========================
    // TAREFAS E WORKFLOW (AGILE)
    // ==========================
    entity TaskStatuses      as projection on teaminsight.TaskStatuses;
    entity TaskTags          as projection on teaminsight.TaskTags;
    entity Tasks             as projection on teaminsight.Tasks;
    entity TaskComments      as projection on teaminsight.TaskComments;
    entity TaskTagMap        as projection on teaminsight.TaskTagMap;
    entity TaskStatusHistory as projection on teaminsight.TaskStatusHistory;

    // ==========================
    // CLIMA, CALENDÁRIO E FEEDBACKS
    // ==========================
    entity TeamCheckins      as projection on teaminsight.TeamCheckins;
    entity TeamMoodWeekly    as projection on teaminsight.TeamMoodWeekly;
    entity CalendarEvents    as projection on teaminsight.CalendarEvents;
    
    // Antigas entidades do "teamculture" (agora unificadas)
    entity Surveys           as projection on teaminsight.Surveys;
    entity Questions         as projection on teaminsight.Questions;
    entity QuestionOptions   as projection on teaminsight.QuestionOptions; // Faltava esta
    entity Responses         as projection on teaminsight.Responses;
    entity Feedbacks         as projection on teaminsight.Feedbacks;
}
// ==============================================================================
// ANOTAÇÕES GLOBAIS DE UI (Oculta das SmartTables e Filtros em TODAS as entidades)
// ==============================================================================

using { cuid, managed } from '@sap/cds/common';

annotate cuid with {
    ID @UI.Hidden;
};

annotate managed with {
    createdAt  @UI.Hidden;
    createdBy  @UI.Hidden;
    modifiedAt @UI.Hidden;
    modifiedBy @UI.Hidden;
};