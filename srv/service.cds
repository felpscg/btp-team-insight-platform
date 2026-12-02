using teaminsight from '../db/schema'; // Importando o namespace unificado
using { cuid, managed } from '@sap/cds/common';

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
    entity QuestionOptions   as projection on teaminsight.QuestionOptions;
    entity Responses         as projection on teaminsight.Responses;
    entity Feedbacks         as projection on teaminsight.Feedbacks;


// ==========================
    // BOAS PRÁTICAS E METAS DE TIME 
    // ==========================
    entity Guidelines       as projection on teaminsight.Guidelines;
    entity TechnicalMetrics as projection on teaminsight.TechnicalMetrics;
    entity TeamGoals        as projection on teaminsight.TeamGoals;
}

// ==============================================================================
// ANOTAÇÕES GLOBAIS DE UI (Oculta das SmartTables e Filtros em TODAS as entidades)
// ==============================================================================

annotate cuid with {
    ID @UI.Hidden;
};

annotate managed with {
    createdAt  @UI.Hidden;
    createdBy  @UI.Hidden;
    modifiedAt @UI.Hidden;
    modifiedBy @UI.Hidden;
};

// ==============================================================================
// ANOTAÇÕES DE TEXTO PARA ASSOCIAÇÕES (Exibe nomes em vez de UUIDs na SmartTable)
// ==============================================================================

annotate MainService.Users with {
    role_ID      @Common.Text: role.name      @Common.TextArrangement: #TextOnly;
    seniority_ID @Common.Text: seniority.name @Common.TextArrangement: #TextOnly;
    manager_ID   @Common.Text: manager.name   @Common.TextArrangement: #TextOnly;
};

annotate MainService.Teams with {
    area_ID   @Common.Text: area.description @Common.TextArrangement: #TextOnly;
    leader_ID @Common.Text: leader.name      @Common.TextArrangement: #TextOnly;
};

annotate MainService.TeamMembers with {
    user_ID @Common.Text: user.name @Common.TextArrangement: #TextOnly;
    team_ID @Common.Text: team.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.Projects with {
    owner_ID @Common.Text: owner.name @Common.TextArrangement: #TextOnly;
    team_ID  @Common.Text: team.name  @Common.TextArrangement: #TextOnly;
};

annotate MainService.Allocations with {
    user_ID    @Common.Text: user.name    @Common.TextArrangement: #TextOnly;
    project_ID @Common.Text: project.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.UserSkills with {
    user_ID  @Common.Text: user.name  @Common.TextArrangement: #TextOnly;
    skill_ID @Common.Text: skill.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.Tasks with {
    status_ID     @Common.Text: status.label    @Common.TextArrangement: #TextOnly;
    project_ID    @Common.Text: project.name    @Common.TextArrangement: #TextOnly;
    assignedTo_ID @Common.Text: assignedTo.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.TaskComments with {
    task_ID   @Common.Text: task.title  @Common.TextArrangement: #TextOnly;
    author_ID @Common.Text: author.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.TaskTagMap with {
    task_ID @Common.Text: task.title @Common.TextArrangement: #TextOnly;
    tag_ID  @Common.Text: tag.name   @Common.TextArrangement: #TextOnly;
};

annotate MainService.TaskStatusHistory with {
    task_ID       @Common.Text: task.title       @Common.TextArrangement: #TextOnly;
    fromStatus_ID @Common.Text: fromStatus.label @Common.TextArrangement: #TextOnly;
    toStatus_ID   @Common.Text: toStatus.label   @Common.TextArrangement: #TextOnly;
    changedBy_ID  @Common.Text: changedBy.name   @Common.TextArrangement: #TextOnly;
};

annotate MainService.TeamCheckins with {
    team_ID @Common.Text: team.name @Common.TextArrangement: #TextOnly;
    user_ID @Common.Text: user.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.CalendarEvents with {
    user_ID    @Common.Text: user.name    @Common.TextArrangement: #TextOnly;
    project_ID @Common.Text: project.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.Surveys with {
    team_ID @Common.Text: team.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.Questions with {
    survey_ID @Common.Text: survey.title @Common.TextArrangement: #TextOnly;
};

annotate MainService.QuestionOptions with {
    question_ID @Common.Text: question.text @Common.TextArrangement: #TextOnly;
};

annotate MainService.Responses with {
    survey_ID   @Common.Text: survey.title  @Common.TextArrangement: #TextOnly;
    question_ID @Common.Text: question.text @Common.TextArrangement: #TextOnly;
    employee_ID @Common.Text: employee.name @Common.TextArrangement: #TextOnly;
};

annotate MainService.Feedbacks with {
    employee_ID @Common.Text: employee.name @Common.TextArrangement: #TextOnly;
};



// using teaminsight from '../db/schema'; // Importando o namespace unificado

// service MainService {
    
// function getEnumsConfig() returns String;
//     // ==========================
//     // PESSOAS E HIERARQUIA
//     // ==========================
//     entity Users             as projection on teaminsight.Users;
//     entity Roles             as projection on teaminsight.Roles;
//     entity Seniorities       as projection on teaminsight.Seniorities;

//     // ==========================
//     // TIMES E PROJETOS
//     // ==========================
//     entity AreaTeams         as projection on teaminsight.AreaTeams;
//     entity Teams             as projection on teaminsight.Teams;
//     entity TeamMembers       as projection on teaminsight.TeamMembers;
//     entity Projects          as projection on teaminsight.Projects;
//     entity Allocations       as projection on teaminsight.Allocations;

//     // ==========================
//     // HABILIDADES
//     // ==========================
//     entity Skills            as projection on teaminsight.Skills;
//     entity UserSkills        as projection on teaminsight.UserSkills;

//     // ==========================
//     // TAREFAS E WORKFLOW (AGILE)
//     // ==========================
//     entity TaskStatuses      as projection on teaminsight.TaskStatuses;
//     entity TaskTags          as projection on teaminsight.TaskTags;
//     entity Tasks             as projection on teaminsight.Tasks;
//     entity TaskComments      as projection on teaminsight.TaskComments;
//     entity TaskTagMap        as projection on teaminsight.TaskTagMap;
//     entity TaskStatusHistory as projection on teaminsight.TaskStatusHistory;

//     // ==========================
//     // CLIMA, CALENDÁRIO E FEEDBACKS
//     // ==========================
//     entity TeamCheckins      as projection on teaminsight.TeamCheckins;
//     entity TeamMoodWeekly    as projection on teaminsight.TeamMoodWeekly;
//     entity CalendarEvents    as projection on teaminsight.CalendarEvents;
    
//     // Antigas entidades do "teamculture" (agora unificadas)
//     entity Surveys           as projection on teaminsight.Surveys;
//     entity Questions         as projection on teaminsight.Questions;
//     entity QuestionOptions   as projection on teaminsight.QuestionOptions; // Faltava esta
//     entity Responses         as projection on teaminsight.Responses;
//     entity Feedbacks         as projection on teaminsight.Feedbacks;
// }

// // ==============================================================================
// // ANOTAÇÕES GLOBAIS DE UI (Oculta das SmartTables e Filtros em TODAS as entidades)
// // ==============================================================================

// using { cuid, managed } from '@sap/cds/common';

// annotate cuid with {
//     ID @UI.Hidden;
// };

// annotate managed with {
//     createdAt  @UI.Hidden;
//     createdBy  @UI.Hidden;
//     modifiedAt @UI.Hidden;
//     modifiedBy @UI.Hidden;
// };

