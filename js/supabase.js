/*CONFIGURAÇÃO PÚBLICA DO FRONTEND:

A URL do Supabase, a chave anon e o Project ID do ScaleDrone são
  intencionalmente públicos, pois são informações projetadas para uso
  em aplicações frontend.
*/

const supabaseUrl = "https://wulwenlxdhpawmudawsu.supabase.co"; //Endereço do servidor onde os dados serão hospedados

//Chave de permissão para uso do backend
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1bHdlbmx4ZGhwYXdtdWRhd3N1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxNTU1MzQsImV4cCI6MjA5MDczMTUzNH0.HTmwpggUj8SPWk37R581BgtdUa83tmOErUFhwOxQfYY";

//Aqui criamos a conexão com o banco de dados da supabase através de uma API
//Sendo supabaseUrl o endereço do banco de dados
//E o supabaseKey a chave de acesso que permite a hospedagem do banco
const client = supabase.createClient(supabaseUrl, supabaseKey); 
