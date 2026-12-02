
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
            var oModel = this.getModel("actionService");
            this.oContentModel.setProperty("/busy", true);
            var oArgs = oEvent.getParameter("arguments");
            console.log("Arguments from route:", atob(oArgs['?query'].idRoute));
            oModel.read("/getTilesConfig", {
                success: (oData) => {
                    console.log("Tiles configuration loaded successfully");
                    console.log(JSON.parse(oData.getTilesConfig));
                    this.oTilesModelReq = new sap.ui.model.json.JSONModel(JSON.parse(oData.getTilesConfig));
                    this.setModel(this.oTilesModelReq, "tela");
                    this.oTilesModel = this.getModel("tela");
                    console.log("Tiles model loaded successfully");
                    this.oTilesModel.setData(JSON.parse(oData.getTilesConfig));
                    this.oContentModel.setProperty("/busy", false);


                    let aTiles = this.oTilesModel.getData().tiles;
                    let sIdTile = JSON.parse(atob(oArgs['?query'].idRoute));
                    console.log("Tile ID:", sIdTile.idRoute);
                    console.log("Tile Content:", aTiles[sIdTile.idRoute]);
                    this.oContentModel.setProperty("/content/", aTiles[sIdTile.idRoute]);
                    console.log("Content model updated with tile content:", this.oContentModel.getData());
                    this.onContentChange(aTiles[sIdTile.idRoute]);
                    this.oContentModel.setProperty("/busy", false);


                    // try {
                    //     this.onSectionChange();
                    //     this.getRouter("RouteList").attachPatternMatched(
                    //         this._onRouteMatched,
                    //         this
                    //     );
                    // } catch (error) {
                    //     console.error("Error attaching route matched event:", error);
                    // }
                },
                error: (oError) => {
                    console.error("Error loading tiles configuration:", oError);
                }
            });



        },
        onContentChange(oTileContent) {
            console.log("Criando fragmentos internos");
            var oContainer = this.getView().byId("dynamicTableContainer");
            var oContainerHor = this.getView().byId("dynamicTableContainerHBox");
            var oCalendar = this.getView().byId("calendar");
            // 1. Limpa qualquer tabela renderizada anteriormente
            // oContainer.destroyItems();
            if (oContainer) {
                oContainer.destroyItems();
            }

            // 2. Instancia a nova tabela com a entidade atual
            console.log(oTileContent.initiallyVisibleFields);
            var oActionButton = new sap.m.Button({
                text: "Criar Novo",
                icon: "sap-icon://add",
                type: "Emphasized",
                press: function (oEvent) {
                    // Lógica que será executada ao clicar
                    sap.m.MessageToast.show("Botão clicado para a entidade: " + oTileContent.entity);
                    this.onCreatePress();
                }.bind(this) // O .bind(this) garante que você tenha acesso ao Controller dentro do press
            });

            // 2. Cria a barra de ferramentas (Toolbar) e adiciona um espaçador e o botão
            var oCustomToolbar = new sap.m.OverflowToolbar({
                content: [
                    new sap.m.ToolbarSpacer(), // Empurra o botão para o lado direito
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
                persistencyKey: "ID",
                showRowCount: true,
                enableAutoBinding: true,
                busyIndicatorDelay: 0,
                customToolbar: oCustomToolbar // Adiciona a barra de ferramentas personalizada
            });
            // if(oTileContent.entity === "CalendarEvents") {
            //     var oCalendar = new sap.ui.unified.Calendar({
            //         id: "calendar",
            //         width: "100%",
            //         height: "100%"
            //     });
            //     oContainerHor.addItem(oCalendar);
            // }
            // 3. Adiciona a tabela dinamicamente na página
            oContainer.addItem(oSmartTable);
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
