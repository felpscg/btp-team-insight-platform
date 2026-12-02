const cds = require('@sap/cds');

module.exports = (srv) => {
    const { Tasks, UserSkills } = srv.entities;

    // Preenche datas reais de início e conclusão ao mudar status da tarefa (RF03 / RF05)
    srv.before('UPDATE', 'Tasks', async (req) => {
        if (req.data.status === undefined) return;

        const oCurrent = await SELECT.one.from(Tasks).where({ ID: req.data.ID });
        if (!oCurrent) return;

        const sNow = new Date().toISOString();

        // 3 = Em Andamento
        if (req.data.status === 3 && !oCurrent.startedAt && !req.data.startedAt) {
            req.data.startedAt = sNow;
        }

        // 6 = Concluído
        if (req.data.status === 6 && oCurrent.status !== 6 && !req.data.completedAt) {
            req.data.completedAt = sNow;
            if (!oCurrent.startedAt && !req.data.startedAt) {
                req.data.startedAt = oCurrent.createdAt || sNow;
            }
        }
    });

    // Salva o nível anterior automaticamente quando a proficiência é atualizada (RF07)
    srv.before('UPDATE', 'UserSkills', async (req) => {
        if (req.data.proficiency === undefined) return;

        const oCurrent = await SELECT.one.from(UserSkills).where({ ID: req.data.ID });
        if (oCurrent && oCurrent.proficiency !== req.data.proficiency) {
            req.data.previousProficiency = oCurrent.proficiency;
            req.data.lastUpdated = new Date().toISOString().slice(0, 10);
        }
    });

    // Retorna os enums e seus @title configurados no modelo CDS
    srv.on('getEnumsConfig', async (req) => {
        const mEnums = {};
        const oDefinitions = cds.model.definitions;

        for (const [sName, oDef] of Object.entries(oDefinitions)) {
            if (oDef.kind === 'type' && oDef.enum) {
                const sShortName = sName.split('.').pop();
                mEnums[sShortName] = {};

                for (const [sKey, oEnumVal] of Object.entries(oDef.enum)) {
                    // Ignora chaves de anotação geradas pelo CAP (ex: "FIB1@title")
                    if (sKey.includes('@')) continue;

                    const vVal = (oEnumVal !== null && typeof oEnumVal === 'object' && oEnumVal.val !== undefined)
                        ? oEnumVal.val
                        : oEnumVal;

                    const sTitle = oDef.enum[`${sKey}@title`] || (oEnumVal && oEnumVal['@title']) || sKey;

                    mEnums[sShortName][sKey] = typeof vVal === 'number'
                        ? `${vVal} - ${sTitle}`
                        : sTitle;
                }
            }
        }

        return JSON.stringify(mEnums);
    });
};