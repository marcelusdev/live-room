$(".plus-flex").on("click", function(){ //Adicionamos um evento de clique na class de mais opções

  const menu = $(".temas-plus ul"); //Armazenamos na constante menu a ul dos temas ocultos
  const icon = $(this).find("i"); //Armazenamos o ícone de arrow na constante icon

  //1° fadeToggle usamos para caso o elemento estiver visível dê um fadeOut e caso oculto um fadeIn
  /*2° stop(true, true) é um método que gerencia a fila de animações (limpar fila de animações, pular para o final), ou seja em caso de muitos 
  cliques, sem esse método acumularia muitas animações de fade, e para evitar usa-se o stop, onde ele pula a animação corrente para o final dela
  e inicia a última selecionada*/ 
  menu.stop(true, true).fadeToggle(150);

  //E usamos o método toggleCLass onde caso não haja a class rotacionado, ele adiciona e se tiver remove, que é a class de rotação da arrow
  icon.toggleClass("rotacionado"); 
});


/*Criamos uma variável que irá armazenar qual tema estará ativo.
Inicialmente ela recebe null, indicando que nenhum tema foi clicado ainda, mesmo que logo após na chamada da função o primeiro item esteja 
selecionado, porém é bom manter assim, para boas práticas
Essa variável fica fora de funções para que possa ser acessada por todo o script (eventos de clique e função organizarTemas).*/
let temaAtivo = null;

// Função central de ativação (REGRA DE NEGÓCIO)
function ativarTema(elemento){

  //Aqui o null está atrelado a mudança de estado, que é o próprio parâmetro da função ativarTema
  temaAtivo = elemento;

  //1- Transformamos o elemento em query, 
  //2- Com o método closest buscamos o ancestral mais próximo do temas-single que será uma li
  //3 E com length para verificar se o objeto existe, pois caso fosse zero seria false, e 1 será true, sem o length seria true independente
  if($(elemento).closest(".temas-single").length){

    const left = $(elemento).position().left; //Com isso armazenamos a posição horizontal do elemento, a partir da sua esquerda 
    const width = $(elemento).width(); //E aqui a sua largura

    $(".indicator").css({ //Estilizamos via CSS dinamicamente
      left: left, //Com a posição inicial do elementi
      width: width //E sua largura
    });

    $(".temas-plus li").css("background", ""); //E limpamos o background-color do menu oculto, caso algum item esteja selecionado

  } else { //Caso contrário, ou seja esteja no menu-oculto

    $(".indicator").css({ //Via CSS dinâmico
      width: 0 //Removemos a largura do elemento
    });

    $(".temas-plus li").css("background", ""); //Limpamos o background color, caso algum elemento do menu oculto esteja selecionado
    $(elemento).css("background", "#FC5600"); //E colocamos o background color no elemento que esteja selecionado

  }
}

//Eventos de clique (apenas chamam as funções)
$(document).on("click", ".temas-single li, .temas-plus li", function(){
  ativarTema(this);

  const tema = $(this).text().trim(); //Armazenamos na constante o valor em si do tema clicado e removendo espaços

  if(tema === "Recentes"){ //Se o tema clicado por recentes

    carregarSalasRecentes(); //Executa a função que carrega as salas de acordo com a mais recente criada

  } else { //Caso contrário

    filtrarSalas(tema); //Executa a função que exibe as salas de acordo com o tema clicado

  }

});

//Guardar ordem original
$(".temas-single li").each(function(index){ 
  $(this).attr("data-index", index);
});

function organizarTemas(){ //Criando a função organizarTemas

  // Devolver itens movidos anteriormente
  $(".overflow-item") //Seleciona a class overflow-item que se refere aos elementos do menu oculto
    .removeClass("overflow-item") //Remove a class overflow-item 
    .appendTo(".temas-single"); //E move para o final (appendTo) da li do temas-single

/**OBS: INSERIMOS DINAMICAMENTE A CLASS overflow-item POIS EXISTEM TEMAS QUE JÁ SÃO ORIGINALMENTE DO MENU OCULTO, E ELES JAMAIS RETORNARÃO PARA
O MENU DE TEMAS PRINCIPAIS, ENTÃO É PRECISO ESSA CLASS PARA REMOVER/ADICIONAR APENAS OS TEMAS QUE ERAM DO MENU PRINCIPAL, POIS CASO CONTRÁRIO
TODOS OS ELEMENTOS ENTRARIAM NA LÓGICA DE ADIÇÃO/REMOÇÃO*/ 

  // Limpar backgrounds
  //Limpa qualquer chance dos itens do menu principal herdaram algum background-color dos itens vindos do menu-oculto
  $(".temas-single li").css("background", ""); 

  // Restaurar ordem original

  //Usamos o método de ordenação de elementos sort, tendo como parâmetros a e b, e qual deles virá primeiro
  $(".temas-single li").sort(function(a,b){ 

    //Logo abaixo resolvemos a questão de qual elemento virá primeiro com a subtração de a - b indexados aos elementos do menu principal
    //Ou seja  $(a).data("index") - $(b).data("index") será organizado sempre do menor index ao maior index
    return $(a).data("index") - $(b).data("index"); 

  }).appendTo(".temas-single"); //E por fim movemos os elementos no DOM para sua posição do menu principal de forma ordenada

  var firstTop = $(".temas-single li").first().position().top; //Armazena na varíavel a posicão vertical (top) do primeiro item do menu principal

  $(".temas-single li").each(function(){ //Percorre cada item da lista do menu principal

    //Caso o elemento da lista esteja verticalmente abaixo do que o primeiro elemento, ou seja, ao redimensionar a janela, quebre linha
    if($(this).position().top > firstTop){ 

      $(this) //Esse mesmo elemento
        .addClass("overflow-item") //Terá a class overflow-item adicionada, que é a class do menu-oculto
        .appendTo(".temas-plus ul"); //E será de fato movida no DOM para o menu oculto

    }

  });

  // Atualizar visual do item ativo
  if(temaAtivo){ //Verifica se algum item foi clicado, pois por padrão está null, assim a verificação evita bugs

    //1° - Aqui verificamos com o método closest, se o elemento selecionado está dentro do menu principal
    //2° - E o length verifica quantidade, se for = 0 é false, se for = 1 true
    if($(temaAtivo).closest(".temas-single").length){ 

      const left = $(temaAtivo).position().left; //Armazena novamente a posição horizontal do elemento, a partir do ponto inicial a esquerda
      const width = $(temaAtivo).width(); //Armazena a largura do elemento

      $(".indicator").css({ //Estiliza via css as proporções do elemento
        left: left, //Com seu ponto na horizontal
        width: width //E sua largura
      });

      $(".temas-plus li").css("background", ""); //E limpa o background do menu oculto, caso algum item esteja selecionado lá

    }else{ //Caso contrário, ou seja, o elemento ativo não esteja no menu principal

      $(".indicator").css({ //Estiliza dinamicamente via css
        width: 0 //Removendo a largura do elemento
      });

      $(".temas-plus li").css("background", ""); //Limpando o background de menu oculto, caso algum elemento esteja selecionado anteriormente

      $(temaAtivo).css("background", "#FC5600"); //Estiliza via css com o background color, o elemento selecionado

    }
  }
}

$(document).ready(function(){ //Quando o DOM estiver totalmente carregado

  organizarTemas(); //Executa a função de organizar temas

  ativarTema($(".temas-single li").first()[0]); //Ativar primeiro item automaticamente

  $(window).on("resize", function(){ //Quando a janela for redimensionada, ou seja, houver quebra de linhas e mudanças de posições

    organizarTemas(); //Executa as função

  });

});

//FUNCIONALIDADES TOGGLE PARA APARECER/FECHAR OS FORMS

$(".header h1").on("click", function(){ //Caso clique no botão de criar sala

  $(".overlay").fadeIn(200); //Da um fade in no elemento de escurecimento do fundo

  $(".sala-config").fadeIn(200); //Un fade in no formulario de criar sala
  
   $("html, body").animate({ //Faz um scroll para deixar a pagina no topo
    scrollTop: 0
  });

});

$("#close-form").on("click", function(){ //Caso clique no botão de fechar no topo do form

  $(".overlay").fadeOut(200); //Da um fadeout no escurecimento de fundo

  $(".sala-config").fadeOut(200); //E um fadeout no form

});

$(document).on("click", ".entrar", function(){ //Caso clique no botão de entrar sala

  $(".overlay").fadeIn(200);  //Da um fade in no elemento de escurecimento do fundo

  $(".sala-login").fadeIn(200); //Un fade in no formulario de id para entrar, e se necessario a senha

 $("html, body").animate({ //Faz um scroll para deixar a pagina no topo
    scrollTop: 0
  });
  
  $("body").css("overflow", "hidden"); //Desliga o scroll para manter o foco do user no form

});

$("#close-form-2").on("click", function(){ //Caso clique no botão de fechar no topo do form

  $(".overlay").fadeOut(200); //Da um fadeout no escurecimento de fundo

  $(".sala-login").fadeOut(200); //E um fadeout no form

  $("body").css("overflow", "auto"); //E devolve o controle ao scroll

  $("#nick2")
    .val("")
    .attr("placeholder", "Crie um Id")
    .removeClass("input-erro");


  $("#sala-senha-2")
    .val("")
    .attr("placeholder", "Digite a senha")
    .removeClass("input-erro");



});