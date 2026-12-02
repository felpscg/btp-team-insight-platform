service userService {
// Retorna o JSON como uma string ou um objeto customizado
    function getTilesConfig() returns String;
    entity return {
    key mail: String;
    data : String
}
  action UserControll (UserEmail : String) returns return;


}