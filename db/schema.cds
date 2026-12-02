namespace teaminsight;

using {
    cuid,
    managed,
    sap.common.CodeList
} from '@sap/cds/common';

// ==========================
// ENUMS E TIPOS
// ==========================

type GenderType        : Integer enum {
    Male = 1   @title: 'Masculino';
    Female = 2 @title: 'Feminino';
    Other = 3 @title: 'Outro';
}

type ProjectStatus     : Integer enum {
    Planned = 1   @title: 'Planejado';
    Active = 2    @title: 'Ativo';
    Completed = 3 @title: 'Concluído';
    Suspended = 4 @title: 'Suspenso';
    Canceled = 5 @title: 'Cancelado';
}

type FibonacciLevel    : Integer enum {
    FIB1 = 1  @title: 'Muito Baixo';
    FIB2 = 2  @title: 'Baixo';
    FIB3 = 3  @title: 'Médio';
    FIB4 = 5  @title: 'Alto';
    FIB5 = 8  @title: 'Muito Alto';
    FIB6 = 13 @title: 'Extremamente Alto';
    FIB7 = 21 @title: 'Incrível';
}

type CalendarEventType : Integer enum {
    Birthday = 1     @title: 'Aniversário';
    CompanyAnniv = 2 @title: 'Aniversário da Empresa';
    Evaluation = 3   @title: 'Avaliação';
    Recognition = 4  @title: 'Reconhecimento';
    Event = 5 @title: 'Evento';
}

type FeedbackType      : String enum {
    Positive = 'POSITIVE';
    Constructive = 'CONSTRUCTIVE';
    Anonymous = 'ANONYMOUS';
}

type QuestionType      : String enum {
    Rating = 'RATING'; // Escala numérica 1-5
    Boolean = 'BOOLEAN'; // Sim/Não
    Text = 'TEXT'; // Resposta aberta
}


// ==========================
// PESSOAS E HIERARQUIA
// ==========================

entity Users : cuid, managed {
    name       : String(100)                @title: 'Nome Completo';
    email      : String(150)                @title: 'E-mail';
    documentId : String(20)                 @title: 'Documento (CPF)'  @assert.format: '^[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}$';
    birthDate  : Date                       @title: 'Data de Nascimento';
    hireDate   : Date                       @title: 'Data de Contratação';
    gender     : GenderType                 @title: 'Gênero';
    phone      : String(20)                 @title: 'Telefone';

    role       : Association to Roles       @title: 'Função / Cargo';
    seniority  : Association to Seniorities @title: 'Senioridade';
    manager    : Association to Users       @title: 'Gestor Direto';

    isActive   : Boolean default true       @title: 'Usuário Ativo?';

    // Relacionamentos inversos
    skills     : Composition of many UserSkills
                     on skills.user = $self
                                            @title: 'Competências';
}

entity Roles : cuid, managed {
    name        : String(50) @title: 'Nome da Função';
    description : String     @title: 'Descrição do Cargo';
}

entity Seniorities : cuid, managed {
    name  : String(50) @title: 'Nível (Ex: Júnior, Pleno)';
    level : FibonacciLevel    @title: 'Peso Numérico';
}


// ==========================
// TIMES E PROJETOS
// ==========================

entity AreaTeams : cuid, managed {
    description : String(50) @assert.unique @title: 'Área de Atuação (Ex: Engenharia, Marketing)';
}

entity Teams : cuid, managed {
    name        : String(100)              @title: 'Nome da Equipe'  @assert.unique;
    description : String(100)              @title: 'Descrição';
    area        : Association to AreaTeams @title: 'Área';
    leader      : Association to Users     @title: 'Líder da Equipe';

    members     : Composition of many TeamMembers
                      on members.team = $self
                                           @title: 'Membros';
    surveys     : Association to many Surveys
                      on surveys.team = $self;
}

entity TeamMembers : cuid, managed {
    user     : Association to Users @title: 'Colaborador';
    team     : Association to Teams @title: 'Equipe';
    joinedAt : Date                 @title: 'Data de Entrada';
    leftAt   : Date                 @title: 'Data de Saída';
}

entity Projects : cuid, managed {
    name        : String(100)             @title: 'Nome do Projeto'  @assert.unique;
    description : String                  @title: 'Descrição';
    status      : ProjectStatus default 1 @title: 'Status do Projeto';
    startDate   : Date                    @title: 'Data de Início';
    endDate     : Date                    @title: 'Data de Término';
    owner       : Association to Users    @title: 'Responsável (Owner)';
    team        : Association to Teams    @title: 'Equipe Alocada';

    allocations : Composition of many Allocations
                      on allocations.project = $self
                                          @title: 'Alocações';
    tasks       : Composition of many Tasks
                      on tasks.project = $self
                                          @title: 'Tarefas do Projeto';
}

entity Allocations : cuid, managed {
    user          : Association to Users    @title: 'Colaborador';
    project       : Association to Projects @title: 'Projeto';
    roleInProject : String(50)              @title: 'Papel no Projeto';
    startDate     : Date                    @title: 'Início da Alocação';
    endDate       : Date                    @title: 'Fim da Alocação';
}


// ==========================
// HABILIDADES
// ==========================

type SkillCategory : String(20) enum {
    HardSkill = 'HARD_SKILL' @title: 'Hard Skill (Técnica)';
    SoftSkill = 'SOFT_SKILL' @title: 'Soft Skill (Comportamental)';
    Language  = 'LANGUAGE'   @title: 'Idioma';
    Domain    = 'DOMAIN'     @title: 'Negócio / Processo';
}

entity Skills : cuid, managed {
    name        : String(100)   @title: 'Nome da Competência';
    category    : SkillCategory @title: 'Categoria';
    description : String(255)   @title: 'Descrição Detalhada';
}

entity UserSkills : cuid, managed {
    user        : Association to Users  @title: 'Colaborador';
    skill       : Association to Skills @title: 'Competência';
    proficiency : FibonacciLevel        @title: 'Nível de Proficiência';
    lastUpdated : Date                  @title: 'Última Atualização';
}


// ==========================
// TAREFAS E WORKFLOW (AGILE)
// ==========================

entity TaskStatuses : cuid, managed {
    code  : String(20) @title: 'Código do Status';
    label : String(50) @title: 'Nome (Ex: Em Andamento)';
    order : Integer    @title: 'Ordem de Exibição';
}

entity TaskTags : cuid, managed {
    name  : String(50) @title: 'Nome da Tag';
    color : String(10) @title: 'Cor (Hexadecimal/Tema)';
}

entity Tasks : cuid, managed {
    title       : String(150)                 @title: 'Título da Tarefa';
    description : String                      @title: 'Descrição Detalhada';
    status      : Association to TaskStatuses @title: 'Status Atual';
    priority    : FibonacciLevel              @title: 'Prioridade';
    complexity  : FibonacciLevel              @title: 'Complexidade (Pontos)';
    dueDate     : DateTime                    @title: 'Prazo de Entrega';
    project     : Association to Projects     @title: 'Projeto Relacionado';
    assignedTo  : Association to Users        @title: 'Atribuído Para';

    // Composições
    comments    : Composition of many TaskComments
                      on comments.task = $self
                                              @title: 'Comentários';
    tags        : Composition of many TaskTagMap
                      on tags.task = $self
                                              @title: 'Tags Vinculadas';
    history     : Composition of many TaskStatusHistory
                      on history.task = $self
                                              @title: 'Histórico de Alterações';
}

entity TaskComments : cuid, managed {
    task    : Association to Tasks @title: 'Tarefa';
    author  : Association to Users @title: 'Autor do Comentário';
    comment : String               @title: 'Comentário';
}

entity TaskTagMap : cuid, managed {
    task : Association to Tasks    @title: 'Tarefa';
    tag  : Association to TaskTags @title: 'Tag';
}

entity TaskStatusHistory : cuid, managed {
    task       : Association to Tasks        @title: 'Tarefa Modificada';
    fromStatus : Association to TaskStatuses @title: 'Status Anterior';
    toStatus   : Association to TaskStatuses @title: 'Novo Status';
    changedBy  : Association to Users        @title: 'Alterado Por';
}


// ==========================
// CLIMA, CALENDÁRIO E FEEDBACKS
// ==========================

entity TeamCheckins : cuid, managed {
    team        : Association to Teams @title: 'Equipe';
    user        : Association to Users @title: 'Colaborador';
    mood        : FibonacciLevel       @title: 'Nível de Humor (1 a 21)';
    comment     : String               @title: 'Comentário Opcional';
    checkinDate : Date                 @title: 'Data do Check-in';
}

entity TeamMoodWeekly {
    key teamID       : UUID          @title: 'ID da Equipe';
    key weekStart    : Date          @title: 'Semana de Referência';
        avgMood      : Decimal(3, 2) @title: 'Média de Humor';
        totalEntries : Integer       @title: 'Total de Respostas';
}

entity CalendarEvents : cuid, managed {
    eventType   : CalendarEventType       @title: 'Tipo de Evento';
    title       : String(200)             @title: 'Título do Evento';
    description : String(1000)            @title: 'Descrição';
    startDate   : Date                    @title: 'Data de Início';
    endDate     : Date                    @title: 'Data de Término';

    user        : Association to Users    @title: 'Colaborador Relacionado';
    project     : Association to Projects @title: 'Projeto Relacionado';
    notes       : String(1000)            @title: 'Observações Internas';
}

entity Surveys : cuid, managed {
    title       : String(100)          @title: 'Título da Pesquisa';
    description : String(255)          @title: 'Descrição Detalhada';
    startDate   : Date                 @title: 'Data de Início';
    endDate     : Date                 @title: 'Data de Término';
    team        : Association to Teams @title: 'Equipe Alvo';
    questions   : Composition of many Questions
                      on questions.survey = $self
                                       @title: 'Perguntas';
    responses   : Composition of many Responses
                      on responses.survey = $self
                                       @title: 'Respostas Recebidas';
}

entity Questions : cuid, managed {
    survey  : Association to Surveys @title: 'Pesquisa Relacionada';
    text    : String(255)            @title: 'Texto da Pergunta';
    type    : QuestionType           @title: 'Tipo de Pergunta';
    options : Composition of many QuestionOptions
                  on options.question = $self
                                     @title: 'Opções de Resposta';
}

entity QuestionOptions : cuid {
    question : Association to Questions @title: 'Pergunta Associada';
    label    : String(100)              @title: 'Rótulo de Exibição';
    value    : Integer                  @title: 'Valor Numérico';
}

entity Responses : cuid, managed {
    survey      : Association to Surveys   @title: 'Pesquisa';
    question    : Association to Questions @title: 'Pergunta Respondida';
    employee    : Association to Users     @title: 'Colaborador (Respondedor)';
    answerText  : String(500)              @title: 'Resposta em Texto (Dissertativa)';
    answerValue : Integer                  @title: 'Valor da Resposta (Escala)';
}

entity Feedbacks : cuid, managed {
    employee : Association to Users @title: 'Colaborador Avaliado';
    sender   : String(100)          @title: 'Remetente (Autor do Feedback)';
    content  : String(500)          @title: 'Conteúdo do Feedback';
    type     : FeedbackType         @title: 'Tipo de Feedback';
}
