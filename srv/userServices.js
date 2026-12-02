module.exports = (srv) => {
    srv.on('getTilesConfig', async (req) => {
       // Exemplo: Lendo diretamente (pode usar require se for um JSON estático)
        const myJson = require('./utils/hierarchiesTiles.json');
        console.log("Tiles configuration loaded successfully");
        console.log(myJson);
        // Retorna o JSON como uma string ou um objeto customizado
        // Se houver filtros na requisição OData, você pode processá-los aqui,
        // mas o CAP fará o filtro básico em memória se você apenas retornar o array.
        return JSON.stringify(myJson);
    });
}