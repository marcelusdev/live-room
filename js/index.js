$("#sala-senha").on("input", function(){ //Aplicamos uma mudança no input

//Pegamos o valor dentro do input e usamos o método replace que substitui partes de uma string (o que procurar, o que irá substituir)
///\D/g é uma expressão regular onde:
//\D = letras, símbolos e espços
//g = global, ou seja é aplicada em toda a string
//E susbtitui por uma string vazia, onde existirão apenas números, ou seja, sem símbolos, letras e etc, apenas número para criar a senha
  this.value = this.value.replace(/\D/g, "");
  
   //Limita a 4 caracteres
    this.value = this.value.slice(0, 4);//Usamos o método slice, que limita entre o primeiro índice (0) e para no último que não é incluído (4)
  });

$(".switch input").on("change", function(){ //Aqui aplicamos uma função no change, que é a mudança de estado do checked

  if($(this).is(":checked")){ //Se o checkbox específico estiver sido marcado
    $("#sala-senha, .sala-senha").show().attr("required", true); //Mostra o campo de input para criar a senha e atribui o required obrigatório
    $(".sala-senha").css('display','block'); //E um display block para posicionar o elemento corretamente

  } else { // Caso contrário, ou seja, a checkbox não estiver marcada

    $("#sala-senha, .sala-senha").hide().removeAttr("required").val(""); // Oculta o input da senha e remove o required para não impedir o submit
  }

});

//Evento para selecionar uma arquivo de imagemn
$("#imagem-sala").on("change", function(){ //Selecionamos o elemento do input type file que dispara um evento quando o uma imagem é selecionada

  /*Armazenamos dentro da constante um elemento nativo do input file (this) que é o .files, que é uma coleção de arquivos, por isso o [0] para
  se referir apenas primeiro arquivo selecionado e não o array como um todo*/
	const file = this.files[0];

	if(!file) return; //Caso o file n exista (undefined, null, etc) da um return para evitar o proseguimento do código

  //Aqui a criamos uma url temporária para a imagem, apenas para o user visualizar as dimensões que sua imagem terá no painel principal de salas
	const imageURL = URL.createObjectURL(file); 

  //E por fim renderizamos a imagem na class preview-sala
	$("#preview-sala") //Selecionamos a class onde a imagem será renderizada
		.attr("src", imageURL) //Chamamos o atributo src e adicionamos a url que acabamos de criar da imagem
		.show(); //E o .show para remover o display none que tem no elemento, por padrão

});

$(document).on("click", ".campo-quantidade button", function(){ //Adicionamos uma função de clique no botão de quantidade de usuários

  if($(this).hasClass("botao-ativo")){ //Se o botão já tiver a classe botão-ativo, ou seja o botão estiver selecionado

    $(this).removeClass("botao-ativo"); //Remove a class do background
    $("#quantidade").val(""); //E zera seu valor, para não validar no submit

    return; //E dá um return para que não prossiga o código
  }

  //Remove a class botao-ativo que refere-se ao background color, caso esteja ativo em outro botão  
  $(".campo-quantidade button").removeClass("botao-ativo"); 

  // Adiciona a class (background-color) somente no botão clicado (this)
  $(this).addClass("botao-ativo");

  const valor = $(this).text().trim(); //Colocamos o botão dentro de um var, pegando seu texto la dentro e removendo os espaços

  $("#quantidade").val(valor); //Atribuimos o valor dentro do botão, no input quantidade para fins de validação do form
});

$("#tema").on("change", function(){ //Aplicamos uma função em uma alteração de estado no campo select

  if($(this).val() === "outro"){ //Caso o valor/value de option dentro do select seja outro
    $(".outro-tema").show().attr("required", true); //Aparece um input para digitar o nome do tema
  } else { //Caso contrário, seja qualquer outra opção de categoria
    $(".outro-tema").hide().removeAttr("required").val(""); //Esconde o input
  }

});

function resetUI(){ //Criamos uma função para resetar o UI de alguns elementos que não resetam nativamente após o .reset do submit
  $(".campo-quantidade button").removeClass("botao-ativo"); //Remove a class do background do botão
  $("#sala-senha, .sala-senha").hide(); //Esconde o input da senha da sala privada
  $(".outro-tema").hide(); //Esconde também o input do outro tema
  $(".erro-quantidade").hide(); //Limpa as mensagens de erro do campo quantidade, caso estejam visíveis
  $(".erro-senha").hide(); //Limpa as mensagens de erro do campo senha, caso estejam visíveis
}


$("#form-criar-sala").on("submit", async function(e){ //Função de submit do form, que é assíncrona por aguardar resposta do banco de dados (await)

e.preventDefault(); //Previne o comportamento padrão que é a atualização da página, que pode ocorrer antes da resposta do banco de dados
 
// PEGAMOS VALORES DO FORM E ATRIBUIMOS ÀS CONSTANTES
const nome = $("#nome").val().trim();
const nick = $("#nick").val().trim();
let tema = $("#tema").val(); //OBS: COMO O TEMA DO SELECT PODE SER ALTERADO PARA OUTRO TEMA NO INPUT, USAMOS LET, PARA QUE SEU VALOR SE ALTERE
const outroTema = $("#outro-tema").val().trim();
const arquivoImagem = $("#imagem-sala")[0].files[0];
let imagemUrl = null;
const quantidade = $("#quantidade").val();
const privado = $("input[name='privado']").is(":checked");
const senha = $("#sala-senha").val().trim();

let temErro = false; //Criamos uma variável para verificar se o valor dos campos de nome e nick estão vazios


if (!nome) { //Se o campo nome estiver vazio ou seja !nome

  $("#nome") //Chamamos o próprio campo 
    .val("") //Limpa o campo para vazio (caso o user tenha apenas digita espaço la dentro)
    .attr("placeholder", "Preencha o nome da sala") //Chama o atributo placeholder, e coloca o aviso para preencher la dentro
    .addClass("input-erro"); //E adiciona uma class de css para estilo

  temErro = true; //E a variável de erro, se torna verdadeira
}

if (!nick) { //Mesma funcionalidade para o campo de nick

  $("#nick")
    .val("")
    .attr("placeholder", "Informe seu id")
    .addClass("input-erro");

  temErro = true;
}

 if (tema === "outro" && !outroTema) { //E a mesma para caso o select seja outro tema e tenha que ser preenchido manualmente e esteja vazio

  $("#outro-tema")
    .val("")
    .attr("placeholder", "Informe seu id")
    .addClass("input-erro");

  temErro = true;
}  

// REGRA DO TEMA
  if(tema === "outro"){ //Se select do tema for outro
    tema = outroTema; //O valor do select tema, passa a ser o campo de input que será o outro tema 
  }

  // VALIDAÇÃO QUANTIDADE
  if(!quantidade){ //Se não houver nenhuma quantidade selecionada
    $(".erro-quantidade").show(); //Exibe a mensagem de erro para escolher uma quantidade
     //E da um return no submit, evitando que o form seja enviado
  } else{
      $(".erro-quantidade").hide(); //Exibe a mensagem de erro para escolher uma quantidade
  }

  // 🔴 VALIDAÇÃO SENHA
if (privado && senha.length !== 4) { //Se a sala for marcado como privada e quantidade de caracteres seja diferente de 4

  $(".erro-senha").show(); //Exiba a mensagem de erro

} else { //Caso contrário, ou seja, tenha 4 caracteres

  $(".erro-senha").hide(); //Esconde a mensagem derro

}

if (temErro) return; //Caso a variavel de erro dos campos seja true, ou seja, os campos estejam vazios, dê um return e n permita criação da sala

if (privado && senha.length !== 4) { //Caso a sala seja privada, porém não tenha uma senha de 4 dígitos 
  return; // Dê um return também
}

if(!quantidade){ //Se não houver nenhuma quantidade selecionada
    return; //Dê um return também
}

if (arquivoImagem) { //Caso exista uma imagem

  //Renomeamos o arquivo com o timestamp para que cada nome salvo seja único
  const nomeArquivo = `${Date.now()}-${arquivoImagem.name}`; //Usamos date.now, retornando a data do arquivo + nome em si da imagem

  const { error: uploadError } = await client.storage //Aqui começa o upload para o bucket
    .from("salas-profile") //Enviando para o buckets salas-profile
    .upload(nomeArquivo, arquivoImagem); //Fazendo o upload do nome do arquivo e o file em si, para o bucket

  if (uploadError) { //Caso haja algum erro de upload para o bucket

    console.error("Erro ao enviar imagem:", uploadError); //Exibe a mensagem de erro no console, juntamente com o erro em si
    alert("Erro ao enviar imagem"); //E um alert de que houve um erro ao enviar a imagem
    return; //E um return para interromper o submit
  }

  //Pegando nome da url da imagem no bucket do supabase
  const { data: urlData } = client.storage //Procuramos o nome da url pública da imagem com urlData
    .from("salas-profile") //Selecionamos o bucket que é o salas profile
    .getPublicUrl(nomeArquivo); //Usamos o getPublicUrl para pegar o arquivo em si

    imagemUrl = urlData.publicUrl; //Agora a imagemUrl que começava com valor null, passa a ter como valor, a url pública salva no bucket

}


// DADOS
  const dadosSala = { //Criamos um objeto Javascript que será enviado ao backend
    //Na esquerda ficam os nomes no banco da dados
    //E na direita o nome da variável no js
    nome: nome,
    nick: nick,
    tema: tema,
    quantidade: Number(quantidade),
    users_online: 0,
    imagem: imagemUrl,
    privado: privado,
    senha: privado ? senha : null //Aqui é um operador ternário, caso a sala seja privada, o valor será senha, se não for será null, nulo
  };


  //INSERT
  const { data, error } = await client //Armazenamos na constante data e error, que será a resposta do banco
  .from("salas") //Trabalhamos o banco de dados chamado salas
  .insert([dadosSala]) //E inserimos os dados vindos do objeto dadosSala
  .select("*"); // E o select devolverá um array com objetos da sala

  if(error){ //Caso dê erro na criação
    console.log("❌ ERRO:", error); //Exibe no console a mensagem de erro, e o erro em si
    alert("Erro ao criar sala"); //Alert de teste com a mensagem de erro (não irá para faze final)
    return; //Dá um return para não prosseguir o código
  }

  // 👇 AGORA ISSO FUNCIONA
  const salaId = data[0].id; //Criamos a constante id que será gerada pelo banco Supase

  alert("Sala criada com sucesso!"); //O alert de deste confirmando que a sala foi criada

  $("#form-criar-sala")[0].reset(); //Chamamos o form com o elemento puro [0] visto que o reset é um método DOM puro e não há respaldo no jQuery
  resetUI(); //E a função de limpar os elementos que não são limpos automaticamente pelo reset

  // 👇 REDIRECT
  window.location.href = `sala.html?id=${salaId}`; //Redirecionamos o usuário para a sala criada, colocando o id criado pelo banco dentro da url
});

async function limparSalasVazias() { //Função para limpar salas "vazias" depois q estão um tempo inativas

//New Date - Será o novo tempo definido
//Date.now - Pegamos o tempo atual (em milissegundos) menos o tempo definido de espera
// toISOString - e convertemos para o formato do banco
const limite = new Date(Date.now() - 1000000).toISOString(); 

const { data: salas, error } = await client //Aqui requisitamos o banco
  .from("salas") //Tabela salas
  .select("*") //Com o select que devolverá o array com os dados
  .in("users_online", [0, 1]) //Filtrando apenas salas que tenham entre 0 e 1 usuarios onlines
  .lt("last_activity", limite); //E o last then (lt), método que filtre a last_activity maior que o tempo limite definido

  //Tratamento de erro
  if (error) { 
    console.error("Erro ao limpar salas vazias:", error);
    return;
  }

  for (const sala of salas) { //Percorre cada sala encontrada

     //Requisitamos o banco de dados para acessar as mensagens
     /*E como dessa vez precisamos percorrer o array de mensagens de cada sala, para verificar se algumas dessas mensagens há imagens, usamos o
     data: mensagens, e o error para tratamento de erro padrão*/
    const { data: mensagens, error: erroMensagens } = await client
      .from("mensagens") //Requisitando a tabela mensagens
      .select("*") //Retornando o array com o select
      .eq("sala_id", sala.id); //Equiparando a sala id com a do banco

    if (erroMensagens) { //Tratamento de erro caso falhe em buscar as mensagens
      console.error("Erro ao buscar mensagens:", erroMensagens);
      continue; //Caso falhe continue para a próxima sala
    }

    let erroAoRemoverImagem = false; //Colocamos uma variável inicial false, que é caso haja eventual erro ao remover imagem no loop

    for (const mensagem of mensagens) { //Percorremos o array de mensagens

      if (mensagem.imagem_url) { //Caso a mensagem seja uma imagem
      
//Fazemos novamente o método para dividir a string da URL em um array, e o pop() retorna o último elemento do array, que é o endereço da imagem
          const nomeArquivo = mensagem.imagem_url.split("/").pop(); 

          const { error: erroImagemChat } = await client.storage //Aqui por fim requisitamos o storage de imagens

          .from("chat-imagens") //Na tabela de imagens do chat
          .remove([nomeArquivo]); //E remove a imagem em si

         if (erroImagemChat) { //Em caso de erro ao remover a imagem do chat

          console.error("Erro ao remover imagem do chat:", erroImagemChat); //Exibe o erro no console

//E mudamos para true a constante de erro ao remover a imagem, evitando o fluxo do codigo que seria excluir a sala, ate excluir a imagem do banco
          erroAoRemoverImagem = true; 
        }
     }
  
    }

    if (erroAoRemoverImagem) { //E aqui colocamos uma condicional fora do loop de mensagens, para que se caso em erro de remover imagenm
      continue; //Continue para a próxima sala, sem deletar a sala em que houve o erro em apagar a imagem do banco
    }

    const { error: erroDeleteMensagens } = await client //Requisitamos o banco de dados
      .from("mensagens") //Na tabela de mensagens
      .delete() //E por fim a deletamos
      .eq("sala_id", sala.id); //Equiparando a sala id com a do banco

    if (erroDeleteMensagens) {  //Tratamento de erro caso falhe em deletar as mensagens do banco
      console.error("Erro ao excluir mensagens:", erroDeleteMensagens); //Exibe o erro no console
      continue; //Continue para a próxima sala, sem deletar a sala em que houve o erro em apagar as mensagens do banco
    }


    if (sala.imagem) { // Se a sala possuir uma imagem


// Extrai apenas o nome do arquivo da URL e salva na const nomeArquivo
//Primeiro pegamos a string sala.imagem (https://abc123.supabase.co/storage/v1/object/public/salas-profile/1749603923401-foto.png)
//E usamos o método split que a separa em várias partes e o "/" da própria string é o separador ("https:","abc123.supabase.co","storage", etc)
/*Agora transformada em array, usamos o método pop, que remove e retorna exatamente o último elemento do array, que é exatamente o caminho da
imagem, visto que o método do remove no storage, não aceita URL pública, então pegamos apenas o caminho da imagem (1749603923401-foto.png*)*/
      const nomeArquivo = sala.imagem.split("/").pop();

      // Remove a imagem do bucket
      const { error: erroImagem } = await client.storage //Fazemos uma requisição no storage do supabase
        .from("salas-profile") //Na pasta de salas-profile (imagens de perfil das salas)
        .remove([nomeArquivo]); //Removendo o caminho da imagem em questão (ex: 1749603923401-foto.png*)
//OBS: O .remove aqui está como "([])", pois o método espera receber um array, ainda que seja (nesse caso) apenas um, que é a imagem de perfil 

      // Se der erro ao remover a imagem (ex: não havia imagem) pula para a próxima sala que esteja inativa
      if (erroImagem) {
        console.error("Erro ao remover imagem:", erroImagem);
        continue; //Método continue "ignora" o erro e prossegue no fluxo do código
      }

    }
  
     // Exclui a sala do banco
    const { error: erroDelete } = await client //Aqui requisitamos  o banco
      .from("salas") //Na tabela salas
      .delete() //Com o método delete
      .eq("id", sala.id); //Equiparando o id da url com o id da sala no banco

    // Tratamento de erro ao excluir a sala
    if (erroDelete) { 
      console.error("Erro ao excluir sala:", erroDelete);
    }

  }

}

//FUNÇÃO PARA LIMPAR TODAS AS SALAS APÓS 24 HORAS ATIVAS

async function limparSalasAntigas() { //Função para limpar as salas

  const limite = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(); // Define o limite de 24 horas atrás


  // Busca salas criadas antes do limite
  const { data: salasAntigas, error } = await client //Fazendo a requisição assincrona no supabase
    .from("salas") //Tabela salas
    .select("*") //Todo o array
    .lt("created_at", limite); //Filtrando apenas salas que tenham sido criadashá 24 horas


  // Tratamento de erro ao buscar salas
  if (error) {

    console.error("Erro ao buscar salas antigas:", error); //Exibe o erro 
    return; //Interrompe o codigo prosseguir caso de erro

  }

  // Percorre cada sala antiga encontrada
  for (const sala of salasAntigas) {


    // Primeiro busca as mensagens da sala
    const { data: mensagens, error: erroMensagens } = await client
      .from("mensagens")
      .select("*")
      .eq("sala_id", sala.id);



    // Caso dê erro ao buscar mensagens
    if (erroMensagens) {

      console.error("Erro ao buscar mensagens:", erroMensagens); //Exibe o erro
      continue; //E prossegue para a próxima sala

    }

    let erroAoRemoverImagem = false; //Variavel inicial onde não houve erro de remoção de imagem



    for (const mensagem of mensagens) { // Percorre as mensagens para remover imagens do chat

      if (mensagem.imagem_url) { //Caso seja imagem

//Fazemos novamente o método para dividir a string da URL em um array, e o pop() retorna o último elemento do array, que é o endereço da imagem
        const nomeArquivo = mensagem.imagem_url.split("/").pop(); 

        //Faz requisição no storage e remove o arquivo
        const { error: erroImagemChat } = await client.storage
          .from("chat-imagens")
          .remove([nomeArquivo]);

        if (erroImagemChat) { //Tratamento de erro

          console.error(
            "Erro ao remover imagem do chat:",
            erroImagemChat
          );

          erroAoRemoverImagem = true; //E muda a constante para verdadeira em que houve erro de remover imagem

        }

      }

    }



    // Se alguma imagem falhou ao remover, não apaga a sala
    if (erroAoRemoverImagem) {

      continue;

    }



    // Agora remove as mensagens do banco
    const { error: erroDeleteMensagens } = await client
      .from("mensagens")
      .delete()
      .eq("sala_id", sala.id);



    if (erroDeleteMensagens) { //Tratamento de erro

      console.error(
        "Erro ao excluir mensagens:",
        erroDeleteMensagens
      );

      continue;

    }



    // Remove imagem de perfil da sala
    if (sala.imagem) {

      //Novamente o método para capturar o arquivo
      const nomeArquivo = sala.imagem.split("/").pop();


      //Remoção da imagem de perfil da sala do banco
      const { error: erroImagemSala } = await client.storage
        .from("salas-profile")
        .remove([nomeArquivo]);



      if (erroImagemSala) { //Tratamento de erro

        console.error(
          "Erro ao remover imagem da sala:",
          erroImagemSala
        );

        continue;

      }

    }



    // Por fim remove a sala do banco
    const { error: erroDeleteSala } = await client
      .from("salas")
      .delete()
      .eq("id", sala.id);



    if (erroDeleteSala) {

      console.error(
        "Erro ao excluir sala:",
        erroDeleteSala
      );

    } else {
    
    }


  }


}

async function carregarSalas(){ //Criamos uma função que terá como a base, os dados preenchidos na criação de uma sala, salva no banco de dados

  await limparSalasVazias(); //Função de limpar salas vazias

   await limparSalasAntigas(); //Limpar salas apos 24 horas ativas

  const { data, error } = await client //Salvamos na consta os dados e/ou possível erro de requisição no banco de dados
    .from("salas") //Chamamos a tabela de salas
    .select("*"); //E o select devolvendo o array com os dados

  if(error){ //Em caso de erro na requisição

    console.error("Erro ao carregar salas:", error); //Exibe mensagem de erro no console, com o erro em si
    return; //E da um return interrompendo o prosseguimento do código

  }


salasCarregadas = data; //Com isso a memoria do navegador irá armazenar todas as salas salvas no banco

salasCarregadas.sort(function(a, b){

  return new Date(b.created_at) - new Date(a.created_at);

});

renderizarSalas(salasCarregadas); //Chama a função renderizar salas, tendo como parâmetro os dados do banco de dados

}

function renderizarSalas(salas){ //Função para renderizar o card que cada sala criada e ativa

  const containerPrincipal = $(".sala-single-container"); //Contante para armazenar o container que mantérá cada sala gerada

  containerPrincipal.empty(); //Aqui limpamos todas as salas antes de renderizar, caso haja a filtragem por temas

  salas.forEach(function(sala){ //Aqui percorremos um loop onde cada sala (forEach)

    let iconesUsuarios = ""; //Onde os ícones de usuários se iniciam vazios, para depois renderizar

    //Aqui iniciamos o loop onde o i que inicia em 0
    //Caso usuário entre na sala users_online, que recebe o valor através do members.length, incrementa o valor (i++)
    for(let i = 0; i < sala.users_online; i++){ 

      //E com isso adiciona o ícone de usuário ativo, através da concatenação (+='') deles na string já existente
      iconesUsuarios += `
        <i class="fa-solid fa-user user-on"></i> 
      `;

    }

    // Vagas restantes
    const vagasRestantes = //Aqui a constante para armazenar usuários restantes, que são quantos faltam para lotar a sala
      sala.quantidade - sala.users_online; //Que é justante a quantidade total disponível menos quantidade de usuários logados, sobrando o resto

      
    //Aqui iniciamos o loop onde o i que inicia em 0
    //Caso ainda tenha disponibilidade de usuarios p entrar na sala incrementa em 1 no valor (i++)
    //EX: Caso uma sala de 4 vagas disponíveis, tenha 2 ocupadas e duas disponíveis, irá incrementar em 2 
    for(let i = 0; i < vagasRestantes; i++){ 

      //Com isso incrementando os ícones de users vazios, através da concatenação (+='') deles na string já existente
      iconesUsuarios += `
        <i class="fa-regular fa-user user-off"></i>
      `;

    }

    let statusSala = ""; //Colocamos o status da sala dentro dentro de uma variável vazia inicialmente para manipula-la dinamicamente
    let botaoEntrar = ""; //O mesmo é feito com o botão de entrar, pois caso a sala esteja cheia, ele estará oculto



  if(sala.privado){ //Aqui fazemos uma pequena verificação se caso a sala for privada, exibe a mensagem e o icone de cadeado

    statusSala = `
      <span class="priv">
        Privada
        <i class="fa-solid fa-lock lock"></i>
      </span>
    `;

  }else{ //E caso contrário, ou seja, for pública exibe a mensagem e o icone de cadeado aberto

    statusSala = `
      <span class="pub">
        Pública
        <i class="fa-solid fa-lock-open open"></i>
      </span>
    `;

  }

  //Colocamos uma condição onde caso a quantidade de usuarios seja maior ou igual a quantidade permitida, irá exibir o aviso de sala cheia
  if (sala.users_online >= sala.quantidade) { 

  botaoEntrar = `
    <p class="sala-cheia">Sala Cheia</p>
  `;

} else { //Mas caso contrário, ou seja, a sala ainda estiver disponível para entrar, exibe o botão de entrar na sala

  botaoEntrar = `
    <button class="entrar" data-id="${sala.id}">
      Entrar na Sala
    </button>
  `;

}

      //E aqui construímos dinamicamente o card de cada sala, de acordo com as informações fornecida do banco de dados
      const html = `
      
        <article class="sala-single">

          <div class="sala-img">
            <label class="upload-area">

              <img src="${sala.imagem || 'img/logo-sala.jpeg'}" alt="">

            </label>
          </div>

          <div class="sala-legenda">

            <p class="sala-nome">${sala.nome}</p>

            <p class="sala-tema">${sala.tema}</p>

            <span class="sala-quantidade">
              ${sala.users_online}/${sala.quantidade}
            </span>

            ${iconesUsuarios}
    
            <br>

            ${statusSala}

            <br>

            ${botaoEntrar}

          </div>

        </article>

      `;

      containerPrincipal.append(html); //E colocamos o card dentro do container

    });  

  }

  const temasPadrao = [ //Aqui criamos uma array com todos os temas padrões para fazer a verificação caso seja um tema que não seja um desses
  "alimentacao",
  "ciencia",
  "educacao",
  "games",
  "viagem",
  "cinema",
  "esportes",
  "musica",
  "tecnologia",
  "geek",
  "saude",
  "religiao",
  "fitness",
];

  /*Aqui criamos a função para filtrar as salas de acordo com o tema clicado, por isso ele como parâmetro, vindo diretamente do nav.js que cuida
  de armazenar cada tema clicado (this) na constante tema, que usamos aqui*/
  function filtrarSalas(tema){ 

    /*Como os métodos de normalize, replace e etc, não alteram uma string atual, mas sim devolvem uma nova, precisamos alterar o valor antigo 
    por um novo, com tema (antigo) = tema (novo)*/
    tema = tema 
      .normalize("NFD") //Função para separar cada caracter um do outro
      .replace(/[\u0300-\u036f]/g, "") //Para nessa linha remover todos os caracteres de acento
      .toLowerCase(); //Transformando tudo em minúsculo

    //OBS: Tudo isso para que os temas clicados sejam igualmente escritos iguais ao banco de dados, que são todos sem acentos e minúsculos

    //Com isso criamos uma constante que vai retornar salas do array salasCarregadas que atenda o método de filtragem (filter)
    const salasFiltradas = salasCarregadas.filter(function(sala){ 

      if(tema === "outro"){ //Se tema clicado, seja Outro

        return !temasPadrao.includes(sala.tema); //Retorna apenas salas que não estejam previstas naquele array criado com os temas padrões

      } 


      return sala.tema === tema; //Retornando apenas salas em que o tema do array (sala.tema) seja o mesmo clicado no menu (tema)

    });

    renderizarSalas(salasFiltradas); //Com isso renderizando a função de renderizarSalas tendo como parâmetro as salas das filtragem

  }

function carregarSalasRecentes(){ //Criamos a função para carregar as salas recentes

  const salasRecentes = [...salasCarregadas]; //Literalmente copiamos o array de salasCarregadas atraves do spread operator (...)

  salasRecentes.sort(function(a, b){ //Copiado o array, o alteramos para uma ordenação específica através do método sort, onde é a 1° e b a 2°

//OBS: TODA SALA CRIADA NO BANCO TEM UM ATRIBUTO O CREATED_AT QUE REFERE-SE A DATA DE CRIAÇÃO, VIRANDO UM OBJETO DATE, POSSIBILITANDO COMPARAÇÃO
    return new Date(b.created_at) - new Date(a.created_at); //Com isso retorna a ordem em que a ultima sala criada (b) aparece primeiro 

  });

  renderizarSalas(salasRecentes); //Com isso executamos a função de renderizar salas, so que agora pela filtragem das últimas criadas

}

  let salaSelecionada = null; //Criamos uma variavel global para a sala selecionada, inicialmente como null

  let salasCarregadas = []; // Armazena todas as salas carregadas do banco

  $(document).on("click", ".entrar", async function(){ //Caso usuário clique no botão de entrar na sala, no card


    const salaId = $(this).data("id"); //Armazenamos o id da sala na constante, através do atributo data-id

    const { data, error } = await client //Iniciamos a requisição dos dados da sala no banco de dados
      .from("salas") //Na tabela sala
      .select("*") //Select devolvendo o array com os dados
      .eq("id", salaId) //E fazendo a filtragem correta, equiparando o id da sala clicada com o id da sala salva no banco
      .single(); //Como a requisição irá devolver apenas um objeto, usamos o método single para devolver um objeto diretamente ao invés do array

    if(error){ //Caso dê erro na requisição

      console.error("Erro ao buscar sala:", error); //Exibe no console a mensagem de erro, e o mesmo em si
      return; //E da um return interrompendo o fluxo do código

    }

    salaSelecionada = data; //E a variável global, passa a ter uma valor, que são os próprio dados da sala, onde usaremos o data + atributo

      if(data.privado){ //Caso a sala seja privada, ou seja, true

      $(".campo-privado").show(); //Irá exibir o campo de digitar a senha

    }else{ //Caso contrário, ou seja a sala seja pública, logo data.privado = false

      $(".campo-privado").hide(); //Esconde o campo de digitar senha

    }

    $(".sala-login").fadeIn(); //E por fim damos um fadeIn no form, para preencher o campo de id, e caso necessário a senha da sala 

});

$("#form-entrar-sala").on("submit", function(e){ //Função de submit quando o usuário de fato preenche o id, e caso necessário, a sennha

  e.preventDefault(); ///Evita o comportamento padrão de atualizar a página

  const nick = $("#nick2").val().trim(); //Aqui salvamos o valor do campo id na constante

  const senhaDigitada = $("#sala-senha-2").val().trim(); //Aqui salvamos o campo de senha

  // Nick obrigatório
  if(!nick){ //Caso o campo de id não seja preenchido

  //Adicionamos uma mensagem de erro no placeholder
  $("#nick2")
    .val("")
    .attr("placeholder", "Informe seu id")
    .addClass("input-erro");

    return; //E interrompemos o fluxo do codigo

  }

  // Validação da senha
  if(salaSelecionada.privado){ //Caso a sala seja privada

    if(senhaDigitada !== salaSelecionada.senha){ //E o valor digitado no campo de senha não seja igual ao que foi criado no banco de dados

    $("#sala-senha-2")
    .val("")
    .attr("placeholder", "Senha Incorreta")
    .addClass("input-erro");
      return; //E da um return interrompendo o submit

    }

  }

  window.location.href = `sala.html?id=${salaSelecionada.id}`;

  //E depois limpamos os campos para UX
  $("#nick2")
  .val("")
  .attr("placeholder", "Crie um Id")
  .removeClass("input-erro");

  $("#sala-senha-2")
   .val("")
  .attr("placeholder", "Digite a senha")
  .removeClass("input-erro");

  localStorage.setItem(`nick-${salaSelecionada.id}`, nick);  

});

carregarSalas(); //E por fim chamamos a função de carregar salas