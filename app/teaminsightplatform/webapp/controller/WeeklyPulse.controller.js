sap.ui.define([
    "com/teaminsightplatform/controller/baseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/m/TextArea",
    "sap/m/RatingIndicator",
    "sap/m/SegmentedButton",
    "sap/m/SegmentedButtonItem",
    "sap/m/RadioButtonGroup",
    "sap/m/RadioButton"
], function (
    BaseController,
    JSONModel,
    MessageToast,
    MessageBox,
    VBox,
    Label,
    TextArea,
    RatingIndicator,
    SegmentedButton,
    SegmentedButtonItem,
    RadioButtonGroup,
    RadioButton
) {
    "use strict";

    return BaseController.extend("com.teaminsightplatform.controller.WeeklyPulse", {

        onInit: function () {
            const oPulseModel = new JSONModel({
                busy: false,
                selectedTab: "pulse",
                currentUserId: "",
                currentUserName: "",
                selectedSurveyId: "",
                surveys: [],
                activeSurvey: null,
                checkin: {
                    mood: "5",
                    comment: ""
                },
                answers: {}, // Mapa { [questionId]: { answerValue: Int|null, answerText: String|null } }
                newFeedback: {
                    employee_ID: "",
                    type: "POSITIVE",
                    content: ""
                }
            });

            this.setModel(oPulseModel, "pulse");

            const oRouter = this.getRouter("RouteWeeklyPulse");
            if (oRouter) {
                oRouter.attachPatternMatched(this._onRouteMatched, this);
            } else {
                this._loadSurveys();
            }
        },

        _onRouteMatched: function () {
            this._loadSurveys();
        },

        _loadSurveys: function () {
            const oModel = this.getModel(); // mainService (OData V2)
            const oPulseModel = this.getModel("pulse");

            oPulseModel.setProperty("/busy", true);

            oModel.read("/Surveys", {
                urlParameters: {
                    "$expand": "questions,questions/options,team"
                },
                success: (oData) => {
                    const aSurveys = oData.results || [];
                    oPulseModel.setProperty("/surveys", aSurveys);
                    oPulseModel.setProperty("/busy", false);

                    if (aSurveys.length > 0) {
                        const oFirstSurvey = aSurveys[0];
                        oPulseModel.setProperty("/selectedSurveyId", oFirstSurvey.ID);
                        this._setActiveSurvey(oFirstSurvey);
                    } else {
                        this._renderQuestions([]);
                    }
                },
                error: (oError) => {
                    console.error("Erro ao carregar pesquisas:", oError);
                    oPulseModel.setProperty("/busy", false);
                    MessageBox.error("Não foi possível carregar as pesquisas semanais.");
                }
            });
        },

        onUserChange: function (oEvent) {
            const oSelectedItem = oEvent.getParameter("selectedItem");
            const oPulseModel = this.getModel("pulse");
            oPulseModel.setProperty("/currentUserName", oSelectedItem ? oSelectedItem.getText() : "");
        },

        onSurveyChange: function (oEvent) {
            const sSurveyId = oEvent.getParameter("selectedItem").getKey();
            const oPulseModel = this.getModel("pulse");
            const aSurveys = oPulseModel.getProperty("/surveys") || [];
            const oSelected = aSurveys.find(s => s.ID === sSurveyId);

            if (oSelected) {
                this._setActiveSurvey(oSelected);
            }
        },

        onTabSelect: function (oEvent) {
            const sKey = oEvent.getParameter("key");
            this.getModel("pulse").setProperty("/selectedTab", sKey);
        },

        _setActiveSurvey: function (oSurvey) {
            const oPulseModel = this.getModel("pulse");
            oPulseModel.setProperty("/activeSurvey", oSurvey);
            oPulseModel.setProperty("/answers", {});

            // OData V2 encapsula associações expandidas em .results
            const aQuestions = (oSurvey.questions && oSurvey.questions.results) || oSurvey.questions || [];
            this._renderQuestions(aQuestions);
        },

        _renderQuestions: function (aQuestions) {
            const oContainer = this.byId("dynamicQuestionsContainer");
            const oPulseModel = this.getModel("pulse");
            oContainer.destroyItems();

            if (!aQuestions.length) {
                oContainer.addItem(new sap.m.IllustratedMessage({
                    title: "Nenhuma pergunta cadastrada nesta pesquisa",
                    description: "Cadastre perguntas na entidade Questions vinculadas a esta pesquisa."
                }));
                return;
            }

            aQuestions.forEach((oQuestion, iIndex) => {
                const sQId = oQuestion.ID;
                const aOptions = (oQuestion.options && oQuestion.options.results) || oQuestion.options || [];

                // Inicializa o slot de resposta no modelo
                oPulseModel.setProperty("/answers/" + sQId, {
                    answerValue: null,
                    answerText: ""
                });

                const oCardBox = new VBox({
                    class: "sapUiMediumMarginBottom"
                });

                oCardBox.addItem(new Label({
                    text: `${iIndex + 1}. ${oQuestion.text}`,
                    design: "Bold",
                    required: true,
                    wrapping: true,
                    class: "sapUiTinyMarginBottom"
                }));

                let oInputControl;

                // Caso a pergunta tenha opções customizadas (QuestionOptions)
                if (aOptions.length > 0) {
                    const oRadioGroup = new RadioButtonGroup({
                        columns: 1,
                        selectedIndex: -1,
                        select: (oEvent) => {
                            const iSel = oEvent.getParameter("selectedIndex");
                            const oOpt = aOptions[iSel];
                            if (oOpt) {
                                oPulseModel.setProperty(`/answers/${sQId}/answerValue`, oOpt.value);
                                oPulseModel.setProperty(`/answers/${sQId}/answerText`, oOpt.label);
                            }
                        }
                    });

                    aOptions.forEach((oOpt) => {
                        oRadioGroup.addButton(new RadioButton({ text: oOpt.label }));
                    });

                    oInputControl = oRadioGroup;
                } else {
                    // Renderização pelo QuestionType (RATING, BOOLEAN, TEXT)
                    switch (oQuestion.type) {
                        case "RATING":
                            oInputControl = new RatingIndicator({
                                maxValue: 5,
                                iconSize: "2rem",
                                value: 0,
                                change: (oEvent) => {
                                    const iVal = oEvent.getParameter("value");
                                    oPulseModel.setProperty(`/answers/${sQId}/answerValue`, Math.round(iVal));
                                }
                            });
                            break;

                        case "BOOLEAN":
                            oInputControl = new SegmentedButton({
                                selectedKey: "",
                                selectionChange: (oEvent) => {
                                    const sKey = oEvent.getParameter("item").getKey();
                                    oPulseModel.setProperty(`/answers/${sQId}/answerValue`, parseInt(sKey, 10));
                                    oPulseModel.setProperty(`/answers/${sQId}/answerText`, sKey === "1" ? "Sim" : "Não");
                                },
                                items: [
                                    new SegmentedButtonItem({ key: "1", icon: "sap-icon://accept", text: "Sim" }),
                                    new SegmentedButtonItem({ key: "0", icon: "sap-icon://decline", text: "Não" })
                                ]
                            });
                            break;

                        case "TEXT":
                        default:
                            oInputControl = new TextArea({
                                width: "100%",
                                rows: 3,
                                maxLength: 500,
                                placeholder: "Escreva sua resposta...",
                                liveChange: (oEvent) => {
                                    oPulseModel.setProperty(`/answers/${sQId}/answerText`, oEvent.getParameter("value"));
                                }
                            });
                            break;
                    }
                }

                oCardBox.addItem(oInputControl);
                oContainer.addItem(oCardBox);
            });
        },

        onSubmitWeeklyPulse: function () {
            const oModel = this.getModel();
            const oPulseModel = this.getModel("pulse");
            const oData = oPulseModel.getData();

            if (!oData.currentUserId) {
                MessageBox.warning("Selecione quem está respondendo no topo da página antes de enviar.");
                return;
            }

            const oActiveSurvey = oData.activeSurvey;
            const aQuestions = (oActiveSurvey && oActiveSurvey.questions && oActiveSurvey.questions.results)
                || (oActiveSurvey && oActiveSurvey.questions)
                || [];

            // Valida se todas as perguntas da semana foram respondidas
            const bMissingAnswer = aQuestions.some((q) => {
                const oAns = oData.answers[q.ID];
                if (!oAns) return true;
                if (q.type === "TEXT" && (!q.options || !q.options.results || q.options.results.length === 0)) {
                    return !oAns.answerText || !oAns.answerText.trim();
                }
                return oAns.answerValue === null || oAns.answerValue === undefined;
            });

            if (bMissingAnswer) {
                MessageBox.warning("Por favor, responda todas as perguntas da semana antes de concluir.");
                return;
            }

            const fnCreatePromise = (sEntitySet, oPayload) => {
                return new Promise((resolve, reject) => {
                    oModel.create(sEntitySet, oPayload, {
                        success: resolve,
                        error: reject
                    });
                });
            };

            const aRequests = [];

            // 1. Grava o Check-in de Humor (TeamCheckins) se a pesquisa estiver vinculada a um time
            if (oActiveSurvey && oActiveSurvey.team_ID) {
                aRequests.push(fnCreatePromise("/TeamCheckins", {
                    team_ID: oActiveSurvey.team_ID,
                    user_ID: oData.currentUserId,
                    mood: parseInt(oData.checkin.mood, 10),
                    comment: oData.checkin.comment || null,
                    checkinDate: new Date()
                }));
            }

            // 2. Grava cada resposta em /Responses
            aQuestions.forEach((q) => {
                const oAns = oData.answers[q.ID];
                aRequests.push(fnCreatePromise("/Responses", {
                    survey_ID: oActiveSurvey.ID,
                    question_ID: q.ID,
                    employee_ID: oData.currentUserId,
                    answerValue: oAns.answerValue,
                    answerText: oAns.answerText || null
                }));
            });

            oPulseModel.setProperty("/busy", true);

            Promise.all(aRequests)
                .then(() => {
                    oPulseModel.setProperty("/busy", false);
                    MessageBox.success("Obrigado! Seu check-in e respostas da semana foram registrados.");
                    this.onResetPulse();
                })
                .catch((oErr) => {
                    console.error("Erro ao salvar pulso semanal:", oErr);
                    oPulseModel.setProperty("/busy", false);
                    MessageBox.error("Ocorreu um erro ao salvar suas respostas.");
                });
        },

        onResetPulse: function () {
            const oPulseModel = this.getModel("pulse");
            oPulseModel.setProperty("/checkin", { mood: "5", comment: "" });
            const oActiveSurvey = oPulseModel.getProperty("/activeSurvey");
            if (oActiveSurvey) {
                this._setActiveSurvey(oActiveSurvey);
            }
        },

        onSendFeedback: function () {
            const oModel = this.getModel();
            const oPulseModel = this.getModel("pulse");
            const oData = oPulseModel.getData();
            const oFb = oData.newFeedback;

            if (!oFb.employee_ID || !oFb.content || !oFb.content.trim()) {
                MessageBox.warning("Selecione o colega e escreva a mensagem do feedback.");
                return;
            }

            const sSender = oFb.type === "ANONYMOUS"
                ? "Anônimo"
                : (oData.currentUserName || "Colaborador");

            oPulseModel.setProperty("/busy", true);

            oModel.create("/Feedbacks", {
                employee_ID: oFb.employee_ID,
                sender: sSender,
                content: oFb.content.trim(),
                type: oFb.type
            }, {
                success: () => {
                    oPulseModel.setProperty("/busy", false);
                    oPulseModel.setProperty("/newFeedback", {
                        employee_ID: "",
                        type: "POSITIVE",
                        content: ""
                    });
                    MessageToast.show("Feedback enviado com sucesso!");
                    this.byId("feedbackFeedList").getBinding("items").refresh();
                },
                error: (oErr) => {
                    console.error("Erro ao enviar feedback:", oErr);
                    oPulseModel.setProperty("/busy", false);
                    MessageBox.error("Erro ao enviar feedback.");
                }
            });
        }
    });
});