using { MainService } from './service';

// ==========================
// PESSOAS E HIERARQUIA
// ==========================

annotate MainService.Users with {
    role_ID      @Common.Text: role.name      @Common.TextArrangement: #TextOnly;
    seniority_ID @Common.Text: seniority.name @Common.TextArrangement: #TextOnly;
    manager_ID   @Common.Text: manager.name   @Common.TextArrangement: #TextOnly;
};

// ==========================
// TIMES E PROJETOS
// ==========================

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

// ==========================
// HABILIDADES
// ==========================

annotate MainService.UserSkills with {
    user_ID  @Common.Text: user.name  @Common.TextArrangement: #TextOnly;
    skill_ID @Common.Text: skill.name @Common.TextArrangement: #TextOnly;
};

// ==========================
// TAREFAS E WORKFLOW (AGILE)
// ==========================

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

// ==========================
// CLIMA, CALENDÁRIO E FEEDBACKS
// ==========================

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