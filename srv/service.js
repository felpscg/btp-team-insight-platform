const cds = require('@sap/cds');

module.exports = (srv) => {
    
    srv.on('getEnumsConfig',  async (req)  => {
        const mEnums = {};
    const oDefinitions = cds.model.definitions;

    for (const [sName, oDef] of Object.entries(oDefinitions)) {
        if (oDef.kind === 'type' && oDef.enum) {
            const sShortName = sName.split('.').pop();
            mEnums[sShortName] = {};

            for (const [sKey, oEnumVal] of Object.entries(oDef.enum)) {
                // Ignora as chaves de anotação que o próprio CAP cria dentro de oDef.enum (ex: "FIB1@title")
                if (sKey.includes('@')) continue;

                const vVal = (oEnumVal !== null && typeof oEnumVal === 'object' && oEnumVal.val !== undefined)
                    ? oEnumVal.val
                    : oEnumVal;

                // O CAP armazena o @title como "<chave>@title" dentro de oDef.enum
                const sTitle = oDef.enum[`${sKey}@title`] || (oEnumVal && oEnumVal['@title']) || sKey;

                mEnums[sShortName][sKey] = typeof vVal === 'number'
                    ? `${vVal} - ${sTitle}`
                    : sTitle;
            }
        }
    }

    return JSON.stringify(mEnums);
    });
//   const { Users } = this.entities;  
};