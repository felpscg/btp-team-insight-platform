sap.ui.define(["sap/ui/core/mvc/Controller",
    "com/teaminsightplatform/controller/baseController",
    "sap/uxap/ObjectPageLayout",
    "sap/uxap/ObjectPageSection",
    "sap/uxap/ObjectPageSubSection",
    "sap/ui/core/BusyIndicator",
    "sap/ui/unified/ColorPickerPopover"
], (Controller, BaseController, ObjectPageLayout, ObjectPageSection, ObjectPageSubSection, BusyIndicator, ColorPickerPopover) => {
    "use strict";

    return BaseController.extend("com.teaminsightplatform.controller.template.Form", {
        onInit() {
            try {

                this.getRouter("RouteForm").attachPatternMatched(
                    this._onRouteMatched,
                    this
                );
            } catch (error) {
                console.error("Error attaching route matched event:", error);
            }
        },

        _onRouteMatched(oEvent) {
            console.log(this);
            // this.getRouter("main").attachPatternMatched(this._onObjectMatched, this);
            this.oContentModel = this.getModel("contentPage");
            this.oTilesModel = this.getModel("tiles");
            console.log("Route matched RouteForm");
            console.log(this.getModel("contentPage").getData());
            // console.log(this.getModel("tiles").getData());
            this.onContentChange(oEvent);

        },
        onContentChange(oEvent) {
            this.oContentModel = this.getModel("contentPage");
            var oModel = this.getModel("actionService");
            var oModelMain = this.getModel(); // mainService
            var oMetaModel = oModelMain.getMetaModel();

            this.oContentModel.setProperty("/busy", true);
            var oArgs = oEvent.getParameter("arguments");
            let sIdTile = JSON.parse(atob(oArgs['?query'].idRoute));

            // Helper recebe o model específico como primeiro parâmetro
            const fnReadOData = (oTargetModel, sPath) => {
                return new Promise((resolve, reject) => {
                    oTargetModel.read(sPath, {
                        success: (oData) => resolve(oData),
                        error: (oError) => reject(oError)
                    });
                });
            };

            // Chama cada endpoint no seu respectivo ODataModel
            Promise.all([
                fnReadOData(oModel, "/getTilesConfig"),
                fnReadOData(oModelMain, "/getEnumsConfig")
            ]).then(([oTilesData, oEnumsData]) => {
                const oParsedTiles = JSON.parse(oTilesData.getTilesConfig);
                const oParsedEnums = JSON.parse(oEnumsData.getEnumsConfig);

                const mEnumLabels = Object.assign({}, ...Object.values(oParsedEnums));

                this.oTilesModelReq = new sap.ui.model.json.JSONModel(oParsedTiles);
                this.setModel(this.oTilesModelReq, "tela");
                this.oTilesModel = this.getModel("tela");

                let aTiles = this.oTilesModel.getData().tiles;
                this.oContentModel.setProperty("/content", aTiles[sIdTile.idRoute]);
                this.oContentModel.setProperty("/formData", {});

                this.onCreateContent(oModel, oMetaModel, mEnumLabels);
                this.oContentModel.setProperty("/busy", false);
            }).catch((oError) => {
                console.error("Erro ao carregar configurações da tela:", oError);
                this.oContentModel.setProperty("/busy", false);
            });
        },
        onCreateContent(oModel, oMetaModel, mEnumLabels) {
            var oContainer = this.getView().byId("dynamicFormContainer");
            const oContent = this.oContentModel.getProperty("/content");
            let aFields = oContent.initiallyVisibleFields.split(",");

            oContainer.removeAllItems();

            oMetaModel.loaded().then(() => {
                var oEntitySet = oMetaModel.getODataEntitySet(oContent.entity);
                var oEntityType = oEntitySet ? oMetaModel.getODataEntityType(oEntitySet.entityType) : null;

                if (!oEntityType) {
                    console.error("EntityType não encontrado no metadata para:", oContent.entity);
                    return;
                }

                var aColumnsMetadata = aFields.map(function (sFieldName) {
                    var sCleanField = sFieldName.trim();
                    var oProperty = oMetaModel.getODataProperty(oEntityType, sCleanField);

                    if (!oProperty) {
                        console.warn("Propriedade não encontrada no EntityType:", sCleanField);
                        return {
                            name: sCleanField,
                            type: "Edm.String",
                            label: sCleanField,
                            allowedValues: []
                        };
                    }
                    var sTargetEntitySet = null;
                    if (sCleanField.endsWith("_ID") && oEntityType.navigationProperty) {
                        var sNavName = sCleanField.slice(0, -3); // "role_ID" -> "role"
                        var oNavProp = oEntityType.navigationProperty.find(function (nav) {
                            return nav.name === sNavName;
                        });

                        if (oNavProp) {
                            // Descobre o EntitySet de destino (ex: "Roles", "Seniorities", "Users")
                            var oAssocEnd = oMetaModel.getODataAssociationEnd(oEntityType, sNavName);
                            if (oAssocEnd) {
                                var oTargetEntityType = oMetaModel.getODataEntityType(oAssocEnd.type);
                                var oContainer = oMetaModel.getODataEntityContainer();
                                var oTargetSet = oContainer.entitySet.find(function (es) {
                                    return es.entityType === oTargetEntityType.namespace + "." + oTargetEntityType.name;
                                });
                                sTargetEntitySet = oTargetSet ? oTargetSet.name : null;
                            }
                        }
                    }
                    // Lê os valores permitidos (Enums do CDS)
                    var aAllowedValues = [];
                    var oValidationValues = oProperty["Org.OData.Validation.V1.AllowedValues"];
                    if (oValidationValues && Array.isArray(oValidationValues)) {
                        aAllowedValues = oValidationValues.map(function (oVal) {
                            var sSymbolic = oVal["Org.OData.Core.V1.SymbolicName"]
                                ? oVal["Org.OData.Core.V1.SymbolicName"].String
                                : "";
                            var vRawValue = oVal.Value.Int !== undefined ? oVal.Value.Int : oVal.Value.String;

                            return {
                                key: String(vRawValue),
                                text: mEnumLabels[sSymbolic] || sSymbolic || String(vRawValue)
                            };
                        });
                    }

                    // Lê regex do @assert.format (ex: CPF)
                    var sPattern = oProperty["Org.OData.Validation.V1.Pattern"]
                        ? oProperty["Org.OData.Validation.V1.Pattern"].String
                        : null;

                    return {
                        name: oProperty.name,
                        type: oProperty.type,
                        simpleType: oProperty.type.replace("Edm.", "").toLowerCase(),
                        label: oProperty["com.sap.vocabularies.Common.v1.Label"]
                            ? oProperty["com.sap.vocabularies.Common.v1.Label"].String
                            : oProperty.name,
                        maxLength: oProperty.maxLength ? parseInt(oProperty.maxLength, 10) : null,
                        displayFormat: oProperty["sap:display-format"] || null,
                        pattern: sPattern,
                        allowedValues: aAllowedValues,
                        targetEntitySet: sTargetEntitySet // <--- Guarda "Roles", "Seniorities" ou "Users"
                    };
                });

                aColumnsMetadata.forEach((oColumn) => {
                    let oField;
                    let sBindingPath = "{contentPage>/formData/" + oColumn.name + "}";
                    console.log(oColumn);
                    // 1. Enums (FibonacciLevel, ProjectStatus, GenderType, etc.)
                    if (oColumn.targetEntitySet) {
                        // Mapeia qual campo exibir como texto principal (todas as suas entidades usam 'name', 'title' ou 'label')
                        oField = new sap.m.ComboBox({
                            selectedKey: sBindingPath,
                            width: "100%",
                            placeholder: "Selecione " + oColumn.label,
                            items: {
                                path: "/" + oColumn.targetEntitySet, // Lê direto de /Roles, /Seniorities ou /Users
                                template: new sap.ui.core.ListItem({
                                    key: "{ID}",
                                    text: "{name}" // Se houver entidades sem 'name' (ex: Tasks/TaskStatuses), pode usar formatter ou '{= ${name} || ${title} || ${label} }'
                                })
                            }
                        });
                    }
                    else if (oColumn.allowedValues && oColumn.allowedValues.length > 0) {
                        // Inicializa com a primeira opção selecionada no model para não ir undefined
                        this.oContentModel.setProperty("/formData/" + oColumn.name, oColumn.allowedValues[0].key);

                        oField = new sap.m.Select({
                            selectedKey: sBindingPath,
                            width: "100%",
                            items: oColumn.allowedValues.map((oItem) => new sap.ui.core.Item({
                                key: oItem.key,
                                text: oItem.text
                            }))
                        });
                    } else {
                        // 2. Tipos primitivos OData
                        switch (oColumn.type) {
                            case "Edm.Boolean":
                                this.oContentModel.setProperty("/formData/" + oColumn.name, false);
                                oField = new sap.m.CheckBox({
                                    selected: sBindingPath,
                                    text: oColumn.label
                                });
                                break;

                            case "Edm.Int32":
                            case "Edm.Decimal":
                                oField = new sap.m.Input({
                                    type: "Number",
                                    value: sBindingPath,
                                    placeholder: oColumn.label
                                });
                                break;

                            case "Edm.DateTime":
                                oField = new sap.m.DatePicker({
                                    value: sBindingPath,
                                    placeholder: oColumn.label,
                                    displayFormat: "dd/MM/yyyy",
                                    valueFormat: "yyyy-MM-dd'T'HH:mm:ss"
                                });
                                break;

                            case "Edm.DateTimeOffset":
                                oField = new sap.m.DateTimePicker({
                                    value: sBindingPath,
                                    placeholder: oColumn.label
                                });
                                break;
                            case "Edm.Binary":
                            case "Edm.Stream":
                                oField = new sap.ui.unified.FileUploader({
                                    id: this.createId("dynamicFileUploader"),
                                    width: "100%",
                                    placeholder: "Selecione um arquivo (PDF, DOCX...)",
                                    change: (oEvent) => {
                                        const aFiles = oEvent.getParameter("files");
                                        if (aFiles && aFiles.length > 0) {
                                            this._selectedUploadFile = aFiles[0];
                                            this.oContentModel.setProperty("/formData/fileName", aFiles[0].name);
                                        }
                                    }
                                });
                                break;
                            case "Edm.String":
                            default:

                                if (oColumn.name === "color") {
                                    // Inicializa com uma cor padrão válida para não quebrar o ColorPicker
                                    this.oContentModel.setProperty("/formData/" + oColumn.name, "#0A6ED1");

                                    const oColorPopover = new ColorPickerPopover({
                                        colorString: sBindingPath,
                                        mode: "HSL", // ou "Simplified" para paleta enxuta
                                        displayMode: "Simplified",
                                        change: (oEvent) => {
                                            // O ColorPicker retorna rgb(...) ou #hex; convertemos/garantimos o formato Hex (#RRGGBB)
                                            const sColor = oEvent.getParameter("colorString");
                                            const sHex = this._toHexColor(sColor);
                                            this.oContentModel.setProperty("/formData/" + oColumn.name, sHex);
                                        }
                                    });

                                    oField = new sap.m.Input({
                                        value: sBindingPath,
                                        placeholder: "#000000",
                                        maxLength: 7,
                                        showValueHelp: true,
                                        valueHelpIconSrc: "sap-icon://palette",
                                        valueHelpRequest: (oEvent) => {
                                            oColorPopover.openBy(oEvent.getSource());
                                        }
                                    });
                                } else if (oColumn.maxLength && oColumn.maxLength > 255) {
    oField = new sap.m.TextArea({
        value: sBindingPath,
        placeholder: oColumn.label,
        maxLength: oColumn.maxLength,
        rows: 4,
        width: "100%"
    });
} else {
                                    oField = new sap.m.Input({
                                        value: sBindingPath,
                                        placeholder: oColumn.label,
                                        maxLength: oColumn.maxLength || 0
                                    });

                                    if (oColumn.pattern) {
                                        const oRegex = new RegExp(oColumn.pattern);
                                        oField.attachLiveChange(function (oEvent) {
                                            const sVal = oEvent.getParameter("value");
                                            const oInput = oEvent.getSource();
                                            if (sVal && !oRegex.test(sVal)) {
                                                oInput.setValueState("Error");
                                                oInput.setValueStateText("Formato inválido. Ex: 000.000.000-00");
                                            } else {
                                                oInput.setValueState("None");
                                            }
                                        });
                                    }
                                }
                                break;
                        }
                    }

                    if (oColumn.type !== "Edm.Boolean") {
                        oContainer.addItem(new sap.m.Label({ text: oColumn.label }));
                    }
                    oContainer.addItem(oField);
                });
            });
        },
        _toHexColor: function (sColor) {
            if (!sColor) return "#000000";
            if (sColor.startsWith("#")) return sColor.toUpperCase();
            const aRgb = sColor.match(/\d+/g);
            if (!aRgb || aRgb.length < 3) return sColor.slice(0, 10);
            return "#" + aRgb.slice(0, 3).map(x => parseInt(x, 10).toString(16).padStart(2, "0")).join("").toUpperCase();
        },
        onSave: function () {
            const oModelMain = this.getModel(); // mainService (OData V2)
            const oContent = this.oContentModel.getProperty("/content");
            const oRawData = this.oContentModel.getProperty("/formData") || {};
            const oContainer = this.getView().byId("dynamicFormContainer");

            // 1. Verifica se algum Input dinâmico está com erro de validação (ex: CPF inválido)
            const bHasError = oContainer.getItems().some((oControl) => {
                return oControl.getValueState && oControl.getValueState() === "Error";
            });

            if (bHasError) {
                sap.m.MessageBox.error("Corrija os campos inválidos antes de salvar.");
                return;
            }

            // 2. Clona os dados e converte strings numéricas para Integer/Decimal usando o MetaModel
            const oPayload = Object.assign({}, oRawData);
            const oMetaModel = oModelMain.getMetaModel();
            const oEntitySet = oMetaModel.getODataEntitySet(oContent.entity);
            const oEntityType = oEntitySet ? oMetaModel.getODataEntityType(oEntitySet.entityType) : null;

            if (oEntityType) {
                Object.keys(oPayload).forEach((sKey) => {
                    const oProp = oMetaModel.getODataProperty(oEntityType, sKey);
                    if (!oProp) return;

                    if (oProp.type === "Edm.Int32" && oPayload[sKey] !== "" && oPayload[sKey] !== null) {
                        oPayload[sKey] = parseInt(oPayload[sKey], 10);
                    } else if (oProp.type === "Edm.Decimal" && oPayload[sKey] !== "" && oPayload[sKey] !== null) {
                        oPayload[sKey] = parseFloat(oPayload[sKey]);
                    }
                });
            }

            // 3. Envia o POST para a entidade dinâmica (ex: "/Tasks", "/Users", "/Roles")
            this.oContentModel.setProperty("/busy", true);

            oModelMain.create("/" + oContent.entity, oPayload, {
                success: () => {
                    this.oContentModel.setProperty("/busy", false);
                    sap.m.MessageToast.show("Registro salvo com sucesso!");
                    this.onCancel(); // Volta para a lista ou limpa o formulário
                },
                error: (oError) => {
                    this.oContentModel.setProperty("/busy", false);
                    let sMsg = "Erro ao salvar o registro.";
                    try {
                        sMsg = JSON.parse(oError.responseText).error.message.value;
                    } catch (e) { /* mantém mensagem padrão */ }
                    sap.m.MessageBox.error(sMsg);
                }
            });
        },

        onCancel: function () {
            this.oContentModel.setProperty("/formData", {});
            // Navega de volta para a tela anterior (List)
            window.history.go(-1);
        }
    });
});
