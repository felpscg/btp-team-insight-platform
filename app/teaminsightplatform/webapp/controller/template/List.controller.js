
sap.ui.define(["sap/ui/core/mvc/Controller",
    "com/teaminsightplatform/controller/baseController",
    "sap/uxap/ObjectPageLayout",
    "sap/uxap/ObjectPageSection",
    "sap/uxap/ObjectPageSubSection",
    "sap/ui/core/BusyIndicator",
    "sap/ui/comp/smarttable/SmartTable"
], (Controller, BaseController, ObjectPageLayout, ObjectPageSection, ObjectPageSubSection, BusyIndicator, SmartTable) => {
    "use strict";

    return BaseController.extend("com.teaminsightplatform.controller.template.List", {
        onInit() {
            try {

                this.getRouter("RouteList").attachPatternMatched(
                    this._onRouteMatched,
                    this
                );
            } catch (error) {
                console.error("Error attaching route matched event:", error);
            }
        },

        _onRouteMatched(oEvent) {
            this.oContentModel = this.getModel("contentPage");
            var oModelAction = this.getModel("actionService");
            var oModelMain = this.getModel(); // mainService

            this.oContentModel.setProperty("/busy", true);
            var oArgs = oEvent.getParameter("arguments");
            let sIdTile = JSON.parse(atob(oArgs['?query'].idRoute));

            const fnReadOData = (oTargetModel, sPath) => {
                return new Promise((resolve, reject) => {
                    oTargetModel.read(sPath, {
                        success: (oData) => resolve(oData),
                        error: (oError) => reject(oError)
                    });
                });
            };

            // Carrega tiles (actionService) e enums (mainService) em paralelo
            Promise.all([
                fnReadOData(oModelAction, "/getTilesConfig"),
                fnReadOData(oModelMain, "/getEnumsConfig")
            ]).then(([oTilesData, oEnumsData]) => {
                const oParsedTiles = JSON.parse(oTilesData.getTilesConfig);
                const oParsedEnums = JSON.parse(oEnumsData.getEnumsConfig);

                // Guarda o dicionário de labels dos Enums no controller para formatar as colunas
                this._mEnumLabels = {};
                Object.values(oParsedEnums).forEach((oEnumGroup) => {
                    Object.entries(oEnumGroup).forEach(([sKey, sLabel]) => {
                        const bIsFallback = sLabel === sKey || sLabel.endsWith(" - " + sKey);
                        if (!this._mEnumLabels[sKey] || !bIsFallback) {
                            this._mEnumLabels[sKey] = sLabel;
                        }
                    });
                });

                this.oTilesModelReq = new sap.ui.model.json.JSONModel(oParsedTiles);
                this.setModel(this.oTilesModelReq, "tela");
                this.oTilesModel = this.getModel("tela");

                let aTiles = this.oTilesModel.getData().tiles;
                this.oContentModel.setProperty("/content/", aTiles[sIdTile.idRoute]);

                this.onContentChange(aTiles[sIdTile.idRoute]);
                this.oContentModel.setProperty("/busy", false);
            }).catch((oError) => {
                console.error("Error loading configuration:", oError);
                this.oContentModel.setProperty("/busy", false);
            });
        },

        onContentChange(oTileContent) {
            var oContainer = this.getView().byId("dynamicTableContainer");
            if (oContainer) {
                oContainer.destroyItems();
            }

            var oMetaModel = this.getModel().getMetaModel();

            oMetaModel.loaded().then(() => {
                const aFields = oTileContent.initiallyVisibleFields.split(",").map(f => f.trim());
                const aExpandFields = [];
                const aSelectTextFields = [];

                const oEntitySet = oMetaModel.getODataEntitySet(oTileContent.entity);
                const oEntityType = oEntitySet ? oMetaModel.getODataEntityType(oEntitySet.entityType) : null;

                if (oEntityType) {
                    aFields.forEach((sField) => {
                        // 1. Coleta associações para $expand (ex: "role_ID" -> "role")
                        if (sField.endsWith("_ID")) {
                            aExpandFields.push(sField.slice(0, -3));
                        }

                        // 2. Coleta caminhos de @Common.Text para garantir o retorno no OData V2
                        const oProp = oMetaModel.getODataProperty(oEntityType, sField);
                        const oCommonText = oProp && oProp["com.sap.vocabularies.Common.v1.Text"];
                        if (oCommonText && oCommonText.Path) {
                            aSelectTextFields.push(oCommonText.Path);
                        }
                    });
                }

                // Helper executado assim que a SmartTable cria o template de linha (ColumnListItem)
                const fnApplyEnumFormatters = (oInnerTable) => {
                    if (!oEntityType || !oInnerTable) return;
                    const oBindingInfo = oInnerTable.getBindingInfo("items");
                    if (!oBindingInfo || !oBindingInfo.template) return;

                    const oTemplate = oBindingInfo.template;
                    if (oTemplate.data("enumsApplied")) return; // Evita reaplicar no mesmo template
                    oTemplate.data("enumsApplied", true);

                    const aCells = oTemplate.getCells();

                    oInnerTable.getColumns().forEach((oColumn, iIndex) => {
                        const oP13nData = oColumn.data("p13nData");
                        if (!oP13nData || !oP13nData.columnKey) return;

                        const sColKey = oP13nData.columnKey;
                        const oProp = oMetaModel.getODataProperty(oEntityType, sColKey);
                        const aAllowed = oProp && oProp["Org.OData.Validation.V1.AllowedValues"];

                        if (aAllowed && aAllowed.length > 0 && aCells[iIndex]) {
                            const oFormattedText = new sap.m.Text({
                                text: {
                                    path: sColKey,
                                    formatter: (vVal) => {
                                        if (vVal === null || vVal === undefined) return "";
                                        const oMatch = aAllowed.find(item => {
                                            const raw = item.Value.Int !== undefined ? item.Value.Int : item.Value.String;
                                            return String(raw) === String(vVal);
                                        });
                                        if (!oMatch) return vVal;
                                        const sSym = oMatch["Org.OData.Core.V1.SymbolicName"] && oMatch["Org.OData.Core.V1.SymbolicName"].String;
                                        return (this._mEnumLabels && sSym && this._mEnumLabels[sSym]) || sSym || vVal;
                                    }
                                }
                            });

                            // Substitui a célula da coluna Enum mantendo o alinhamento exato das colunas
                            oTemplate.removeCell(iIndex);
                            oTemplate.insertCell(oFormattedText, iIndex);
                        }
                    });
                };

                var oActionButton = new sap.m.Button({
                    text: "Criar Novo",
                    icon: "sap-icon://add",
                    type: "Emphasized",
                    press: function () {
                        this.onCreatePress();
                    }.bind(this)
                });

                var oCustomToolbar = new sap.m.OverflowToolbar({
                    content: [
                        new sap.m.ToolbarSpacer(),
                        oActionButton
                    ]
                });

                var oSmartTable = new SmartTable({
                    entitySet: oTileContent.entity,
                    tableType: "ResponsiveTable",
                    enableExport: true,
                    useVariantManagement: true,
                    useTablePersonalisation: true,
                    header: oTileContent.title,
                    initiallyVisibleFields: oTileContent.initiallyVisibleFields,
                    requestAtLeastFields: aSelectTextFields.join(","),
                    persistencyKey: "SmartTable_" + oTileContent.entity,
                    showRowCount: true,
                    enableAutoBinding: true,
                    busyIndicatorDelay: 0,
                    customToolbar: oCustomToolbar,
                    initialise: function (oEvent) {
                        var oInnerTable = oEvent.getSource().getTable();
                        // Dispara logo após a SmartTable montar o template e antes de clonar as linhas
                        oInnerTable.attachUpdateStarted(function () {
                            fnApplyEnumFormatters(oInnerTable);
                        });
                    },
                    beforeRebindTable: function (oEvent) {
                        var mBindingParams = oEvent.getParameter("bindingParams");
                        if (aExpandFields.length > 0) {
                            mBindingParams.parameters["expand"] = aExpandFields.join(",");
                        }
                    }
                });

                oContainer.addItem(oSmartTable);
            });
        },
        onCreatePress() {
            this.oContentModel = this.getModel("contentPage");
            let sRoute = "RouteForm";
            let sIdRoute = btoa(JSON.stringify({ "idRoute": this.oContentModel.getProperty("/content/idKey") }));
            if (sRoute && sRoute !== "Not Found") {
                console.log("Navigating to route:", sRoute);

                this.oContentModel.setProperty("/busy", true);
                this._navTo("RouteForm", sRoute, ({
                    query: {
                        idRoute: sIdRoute
                    }
                }));
            } else {
                console.error("Route not found for the Route ID");
            }
            // const oFindTile = (new Set(this.getModel("tiles").getData().tiles));
            // const oFindRoute = (new Set(this.getModel("tiles").getData().type)).has(oFindTile);
            // this.getModel("tiles").getData().tiles.forEach((oTileRef) => {
            //     if (oTileRef.label === sTileTitle) {
            //         console.log("Navigating to route:", oTileRef.route);
            //         this._navTo("RouteView", oTileRef.route);
            //     }
            // });
        },
    });
});
