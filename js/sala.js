// Pegar ID da URL PARA IDENTIFICAR A SALA

//new URLSearchParams = é um método JavaScript que transforma a string da URL, em objeto javascript, será usada para resgatar o id da sala
//window.location.search = Pega a URL do navegador com o window.location, e o que vier depois do ? através do .search, onde ficará o id da sala
//Tudo isso armazenado na constante urlParams
const urlParams = new URLSearchParams(window.location.search);

//Pegamos o id da sala, que está dentro da url, que resgatamos pelo URLSearchParams, onde transforma o id em objeto
//*OBS: Usamos o parseInt para transformar a string "id" em number, para que passe na verificação com o banco de dados que também é number 
const salaId = parseInt(urlParams.get("id"));

//O nick do user será o que ele cria no form da sala, caso entre de alguma forma sem preencher, virá como Anônimo
const meuNick = localStorage.getItem(`nick-${salaId}`) || "Anônimo"; 

// Segurança básica
if (!salaId) { //Caso não haja o id da sala na URL
  alert("Sala não encontrada!"); //Emite um alert que a sala não foi encontrada
  window.location.href = "index.html"; //Redireciona de volta para a página inicial
}

// Função pra carregar sala
async function carregarSala() { //Aqui criamos uma função assíncrona de requisição com o banco de dados, permitindo o await

  const { data, error } = await client //Armazenamos na constante data e error, que será a resposta do banco
    .from("salas") //Trabalhamos com o banco de dados chamado salas
    .select("*") //Pega todas as colunas/objetos do array
    .eq("id", salaId) //Usamos o método eq. (equals) para igualar o id vindo do banco sendo igual ao id vindo da URL
    .single(); //Por se tratar de apenas uma sala usamos o single, para remover o array e enviar o objeto diretamente

    /*RESUMO MENTAL:
    “Vai no banco Supabase, na tabela salas, pega todos os dados da sala cujo id é igual ao id que veio da URL, e me devolve essa sala como 
    um objeto:"
    EX:
        id: 26
        nome: "MARCELO"
        privado:false
        quantidade: 3
        senha: null
        tema: "games"
    */

  if (error) { //Em caso de erro
    console.log("❌ ERRO AO BUSCAR SALA:", error); //Exibe mensagem de erro ao buscar salar, juntamente do erro em si
    alert("Erro ao carregar sala"); //E um alert do erro de carregamento da sala
    return; //E um return que interrompe o prosseguimento do código
  }

  // 👉 aqui depois vamos renderizar na tela
}

// ==============================
// 🚀 INIT - FUNÇÕES DO SISTEMA
// ==============================

carregarSala();
carregarMensagens();
configurarEventos();
configurarRealtime();


// ==============================
// 🎯 EVENTOS
// ==============================

function configurarEventos() {

  // Enviar mensagem
  //Função de clique no botão de enviar mensagem
  //E a função enviarMensagem sendo passada como referência, ou seja, ela não será executada imediatamente, mas sim no momento do clique
  $("#btn-enviar").on("click", enviarMensagem); 

  // Enter para enviar
  $("#input-msg").on("keydown", function (e) { //Chama o input de mensagem, que escuta quando uma tecla é pressionada e armazenando os dados (e)
    if (e.key === "Enter") { //Se a tecla pressionada for Enter
      $("#btn-enviar").click(); //Jogamos para a função de clique do botão de enviar mensagem, seguindo toda a lógica já pronta
    }
  });

//COLAGEM DE IMAGEM
  //Aqui o input de mensagem "escuta" quando algo é colado no, caso imagem
  //E executa uma função de callback handlePasteImagem
  $("#input-msg").on("paste", handlePasteImagem); 


//UPLOAD VIA FILE
  //Aqui o mesmo acontece caso o usuario escolha uma imagem via input file, que é verificado através do disparo através do método change
  $("#input-img").on("change", handleSelectImagem);

}


// ==============================
// 📤 ENVIAR TEXTO
// ==============================

async function enviarMensagem() { //Iniciamos criando uma função assíncrona, podendo assim usar await para aguardar na resposta

  const texto = $("#input-msg").val().trim(); //Armazenamos na constante o valor dentro do input com o val() do input, e o (trim) remove espaços
  if (!texto) return; //Caso não haja nada digitado dentro do input, da um return e interrompe o prosseguimento do código

  //Usamos o destructuring para extrair diretamente da requisição o erro e tratá-lo
  //E o await client para aguardar a requisição do banco
  const { error } = await client 

    .from("mensagens") //Buscamos na tabela de mensagens do banco
    .insert([{ //E inserimos
      sala_id: salaId, //O id da sala
      usuario: meuNick, //O nome do usuário (*ALTERAR P USUARIO REAL)
      mensagem: texto, //Mensagem do usuario que é texto
      imagem_url: null //E a imagem, que por padrão é nula
    }]);

  if (error) { //Em caso de erro
    console.log("❌ ERRO:", error); //Exibe no console a mensagem de erro com o motivo
    return; //E da um return para interromper o código
  }

  $("#input-msg").val(""); //Limpa o campo de mensagem para UI

}


// ==============================
// 🧠 RENDER
// ==============================

function renderMensagem(msg) { //Criamos a função renderMensagem, com o msg como objeto da mensagem para acesso aos seus dados

  let conteudo = ""; //Inicializa conteudo com uma variável vazia, podendo ser imagem ou texto

  if (msg.imagem_url) { //Caso a mensagem seja em formato de imagem

    //Obedece esse formato html com tag img
    conteudo = ` 
      <img src="${msg.imagem_url}" 
        class="chat-img"
        style="max-width:200px; border-radius:8px; display:block" />
    `;

  } else { //Caso contrário, não seja em formato de imagem
    conteudo = `<p>${msg.mensagem}</p>`; //Obedece um formato html com tag de parágrafo
  }

  //Aqui criamos um bloco html individual, que irá acoplar cada mensagem renderizada na tela
  const html = `
    <div class="msg" data-id="${msg.id}">
      <strong>${msg.usuario}:</strong>
      ${conteudo}
    </div>
  `;

  $("#mensagens").append(html); //Adicionamos toda lógica de renderização de mensagens, no final ho html do elemento mensagens

   //SE FOR IMAGEM
  if (msg.imagem_url) { //Caso o formato da mensagem seja um imagem

    const ultimaImagem = $("#mensagens .chat-img").last(); //Capturamos o última imagem renderizada no chat, atavés da class .chat-img.()last

    ultimaImagem.on("load", function () { //Esperamos essa mesma imagem ser carregada, através do método load

      scrollMensagens(); //E só então a função de scroll ao final do chat é executada, evitando assim q execute antes q a imagem seja carregada

    });

  } else { //Caso contrário, ou seja, o formato seja texto

    scrollMensagens(); //Execute a função normalmente

  }

}

function scrollMensagens() { //Criamos uma função para manipular o scroll quando chegam novas mensagens
  const container = $("#mensagens"); //Selecionamos o container de mensagens 

  //Usamos scrollTop que é a função que define a posição vertical do scroll
  //Usamos o container[0] para acessar o elemento html DOM real, pois o scrollHeight não é Jquery, e sim propriedade DOM
  //E o scrollHeight é todo conteúdo do container, inclusive o que não aparece
  //Com isso o scrollTop leva o scroll até o final de todo conteúdo a cada nova mensagem
  container.scrollTop(container[0].scrollHeight); 
}


// ==============================
// 📚 HISTÓRICO
// ==============================

async function carregarMensagens() { //Função de carregamento das mensagens do banco, e por envolver requição no banco, será assíncrona

  const { data, error } = await client //Novamente já extraímos os dados e o erro como resposta da requisição, via destructuring
    .from("mensagens") //Acessando a tabela mensagens
    .select("*") //Pegando todas as colunas
    .eq("sala_id", salaId) //Usamos o método eq. (equals) para igualar o id vindo do banco sendo igual ao id vindo da URL, para ser a mesma sala
    .order("created_at", { ascending: true }); //Faz uma ordenação das mensagens, a partir da mais antiga até a mais nova

  if (error) { //Em caso de erro
    console.log("Erro ao carregar mensagens:", error); //Exibe mensagem de erro no console, e o erro em si
    return; //E da um return, para evitar prosseguimento do código
  }

  $("#mensagens").html(""); //Limpa todas as mensagens atuais para evitar duplicações das mesmas mensagens

  //Basicamente com uma requição no banco, retorna um array, onde cada mensagem salva no banco é renderizada uma por uma na tela
  //Ou seja carregarMensagens() carrega tudo de uma só vez
  //E a renderMensagem() adiciona uma por vez
  data.forEach(renderMensagem); 

}


// ==============================
// ⚡ REALTIME
// ==============================

function configurarRealtime() { //Função responsável por ativar as mensagens em tempo real

  client //Chamamos o banco
    .channel("chat-sala-" + salaId) //Onde haverá um canal de comunicação em tempo real com cada chat-sala de determinado id, escutando eventos

    // INSERT
    .on("postgres_changes", { //Escuta mudanças no banco
      event: "INSERT", //Mudanças como uma nova linha adicionada
      schema: "public", //Schema é uma pasta dentro do banco, que por padrão é public
      table: "mensagens" //Escuta as mudanças na tabela de mensagens
      //RESUMO: O canal em questão ouve eventos de novas mensagens no banco
    }, (payload) => { //Payload é a função que roda quando o evento ocorre, trazendo um objeto com os dados das novas mensagens

      const novaMsg = payload.new; //payload.new são as novas mensagens, que são armazenadas dentro da const novaMsg

      //Aqui fazemos uma verificação importantíssima onde verifca se a nova mensagem escutada, é da mesma sala em questão
      //OBS: Como o supabase envia eventos de todas salas, precisamos filtrar a sala correta para fazer a renderização e evitar bugs
      if (novaMsg.sala_id !== salaId) return;

      renderMensagem(novaMsg); //E por fim, renderiza a nova mensagem na tela

    })

    // DELETE
    .on("postgres_changes", { //Agora um novo listener, sendo de Delete
      event: "DELETE", //Evento de Delete
      schema: "public", //Pasta public
      table: "mensagens" //Da tabela de mensagens
    }, (payload) => { //E o payload novamente, que serão as mensagens deletadas

      const msgDeletada = payload.old; //As mensagens deletadas são armazenadas nas constantes

      //Se a mensagem deletada não existir com o id válido da um return
      //o ? é usado para verificar se de fato a mensagem em si existe, e caso de undefined, não quebra o código
      if (!msgDeletada?.id) return;

      //Busca a mensagem pelo data-id e por fim a exclui
      removerMensagem(msgDeletada.id);

    })

    .subscribe((status) => { //E por fim, usamos o subscribe para ativar o canal com o real time, tendo como parâmetro, o status da conexão
    });

}

function removerMensagem(id) { //Função para remover mensagem, usando id do banco de dados para identificar
  $(`.msg[data-id="${id}"]`).remove(); //Com isso acessamos dinamicamente o html da mensagem em si, e usamos o método remove, para excluí-la
}


// ==============================
// 🖼️ IMAGENS
// ==============================

async function uploadImagem(file) { //Função para carregar arquivos de imagem vindo de colagem ou input

  //Constante para nomear arquivo baseado no tempo em millisegundos (desde 1970 até hoje kk) + .png que é o formato da imagem
  //Isso serve para que não haja mesmas nomeações de imagens
  const fileName = Date.now() + ".png"; 

  const { error } = await client.storage //Fazemos uma requisição no banco, mais especificamente ao sistema de arquivos (storage)
    .from("chat-imagens") //Na pasta chat-imagens
    .upload(fileName, file); //E lá fazemos o upload da imagen

  if (error) { ///Em caso de erro
    console.log("Erro upload:", error); //Exibimos o erro no console
    return; //E da um return na função
  }

  const { data: publicUrl } = client.storage //Requisitamos novamente o storage do banco 
    .from("chat-imagens") //Na pasta chat-imagens 
    .getPublicUrl(fileName); //E geramos uma URL publica da imagem, para que seja visível quando for carregada no chat

  await client.from("mensagens").insert([{ //Com isso fazemos uma nova requisição (insert) no banco, que no caso é a própria url gerada da imagem
    sala_id: salaId, //Identificando a sala
    usuario: "Teste", //Usuarui
    mensagem: null, //Mensagem de texto que será nula nesse caso, por se tratar de url de imagem
    imagem_url: publicUrl.publicUrl //E a própria url da imagem que geramos
  }]);

}


// ==============================
// 📋 HANDLERS DE IMAGEM
// ==============================

async function handlePasteImagem(e) { //Função de colar imagem, usando para (e) para acessar as propriedades da colagem

  //Salvamos na constante items, todos os itens colados, podendo eles ser imagem ou texto
  //Devido ao uso do jquery que não entrega o evento real propriamente, usamos o e.originalEvent.clipboardData para entregar o evento real  
  //E o e.clipboardData é do própria javascript puro, que entrega o evento real de colagem
  //Esse fallback (||) serve para suprir necessidades com ou sem Jquery, outros navegadores e etc
  const items = (e.originalEvent.clipboardData || e.clipboardData).items; 

  for (let item of items) { //Como o usuário pode colar várias coisas, criamos um loop na constante items, para verificar 

    //Quando o usuário cola uma imgem o padrão verificável é sempre image/png - image/jpeg e etc, por isso iremos fazer uma verificação na string
   if (item.type.startsWith("image/")) { //Se o item.type começar com "image/" entra no if, pois realmente se trata de uma imagem

      const file = item.getAsFile(); //Converte o item colado em file, para que a API do banco identifique a imagem, e possa fazer o upload

      await uploadImagem(file); //Usamos o await para aguardar a resposta do banco em fazer o upload da imagem, através da função
    }
  }

}

async function handleSelectImagem(e) { //Já essa função, diferente do método de colagem, é executada através do input file, com evento change (e)

  //File é o elemento que dispara o evento change que no caso é <input type="file" id="input-img">
  // E o target.files é a lista de arquivos que retornará dependendo da quantidade de arquivos selecionados
  const files = e.target.files;

  //Fazemos uma verificação se files não existe (!files) e se não há nenhum selecionado (=== 0), caso seja, dá return e interrompe a função
  if (!files || files.length === 0) return;

  for (let file of files) {  //Aqui fazemos um loop onde file é exatamente cada arquivo verificado dentro da lista constante files

    await uploadImagem(file); //E por fim executa a função de upload das imagens selecionadas, usando a função com await, da requisição no banco

  }

  $(e.target).val(""); // Reset input file, para que novos arquivos possam ser processados posteriormente

}